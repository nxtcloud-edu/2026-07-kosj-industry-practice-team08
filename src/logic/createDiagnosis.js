/**
 * createDiagnosis.js — 진단 실행 로직 (김영진 담당 / SFR-001)
 * ---------------------------------------------------------------------------
 * [이 파일이 무엇인가]
 * profile을 받아 5개 축에 대해 `충족 / 불명확 / 미충족`을 판정하고,
 * 판정 근거와 리스크 문장을 함께 만들어 돌려줍니다.
 *
 * [반환 형태를 바꾸지 않은 이유]
 * App.jsx의 DiagnosisResult가 이미 아래 필드를 사용하고 있습니다.
 *   item.id / item.title / item.status / item.statusLabel
 *   item.finding / item.evidence / item.risk
 * 마감 이틀 전에 프론트엔드 렌더링까지 함께 고치면 충돌 위험이 커지므로,
 * 반환 형태는 그대로 두고 내부 판정 방식만 교체했습니다.
 * `uncertain` 한 필드만 새로 추가했으며, 화면에서 쓰지 않아도 무방합니다.
 *
 * [설계 원칙 세 가지]
 * 1. 결정적 — 같은 입력이면 항상 같은 판정이 나옵니다. 규칙 기반을 택한
 *    근거이며, 평가축인 "설명 가능한 추천"에 부합하는 성질입니다. (T-08)
 * 2. 근거 동반 — 모든 판정에 근거가 붙습니다. (SER-002 / QUR-001)
 * 3. 단정 금지 — 문장은 language.js의 생성기를 통해서만 만듭니다.
 *    (SER-003 / COR-001)
 *
 * [LLM으로 교체할 때]
 * 이 파일의 시그니처와 반환 스키마를 그대로 두고 내부만 API 호출로 바꿉니다.
 * criteria.js의 기준은 프롬프트 제약 조건으로 옮깁니다.
 */

import {
  VERDICT, AXES, TARGET_DIMENSIONS, REVENUE_ELEMENTS, MARKET_SIGNALS,
  COMPETITION_SIGNALS, SOLUTION_SIGNALS, PARTICLES, MEANINGLESS_INPUT,
} from './criteria.js';
import { riskSentence, withParticle } from './language.js';

/* ========================================================================
 * 공통 유틸
 * ====================================================================== */

function normalize(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * 내용이 있는 입력인지 확인합니다.
 *
 * 이전 구현은 글자 수만 봤기 때문에 같은 글자를 반복해도 통과했습니다.
 * 여기서는 서로 다른 글자가 몇 종류인지를 함께 확인해,
 * "ㅁㅁㅁㅁㅁㅁ" 같은 입력을 내용 없는 값으로 처리합니다.
 * 이 확인은 판정 근거로 쓰지 않고, 빈 입력과 같은 취급을 하는 데만 씁니다.
 */
function hasContent(text) {
  const t = normalize(text);
  if (t.length === 0) return false;
  const unique = new Set(t.replace(/\s/g, '')).size;
  return unique >= MEANINGLESS_INPUT.최소고유문자수;
}

/** 사전과 입력을 대조해 포함된 단어를 돌려줍니다. */
function matchedWords(text, words) {
  const t = normalize(text);
  return words.filter((w) => t.includes(w));
}

/**
 * 한국어 토큰을 거칠게 추출합니다.
 * 해결성 축에서 "문제와 해결이 같은 대상을 말하는가"를 볼 때만 씁니다.
 */
function tokenize(text) {
  return normalize(text)
    .split(/[^가-힣A-Za-z0-9]+/)
    .filter((w) => w.length >= 2)
    .map((w) => {
      for (const p of PARTICLES) {
        if (w.length > p.length + 1 && w.endsWith(p)) return w.slice(0, -p.length);
      }
      return w;
    });
}

/**
 * 판정 한 건을 App.jsx가 기대하는 형태로 만듭니다.
 *
 * @param finding  판정 요약 — 화면 본문에 표시
 * @param evidence 판정 근거 — "판정 근거" 줄에 표시 (SER-002)
 * @param risk     리스크 — 충족이면 빈 문자열. App.jsx가 `item.risk &&`로
 *                 조건부 렌더링하므로 null이 아니라 ''이어야 합니다.
 */
function makeItem(axis, verdict, finding, evidence, risk = '') {
  return {
    id: axis.id,
    title: axis.title,
    status: verdict.status,
    statusLabel: verdict.label,
    finding,
    evidence,
    risk: verdict === VERDICT.MET ? '' : risk,
    // 불확실성 표시 대상 여부 (QUR-001). 화면에서 배지로 쓸 수 있습니다.
    uncertain: verdict === VERDICT.UNCLEAR,
  };
}

/* ========================================================================
 * 축별 판정
 * ====================================================================== */

/**
 * ① 시장 문제 근거
 * 충족  : 시장·수요 주제어와 수치가 함께 확인됨
 * 불명확: 주제어는 있으나 수치가 없음
 * 미충족: 시장·수요에 관한 진술이 없음
 *
 * 전용 입력 칸이 없으므로 아이디어 설명과 고객 문제를 함께 봅니다.
 * 시장 근거는 어느 칸에 적혀 있어도 근거로 인정한다는 뜻입니다.
 */
function judgeMarket(profile) {
  const source = [profile.ideaSummary, profile.customerProblem, profile.solution]
    .filter(hasContent).join(' ');

  if (!source) {
    return makeItem(AXES[0], VERDICT.UNMET,
      '현재 입력에서는 대상 시장이나 고객 문제에 관한 진술을 확인할 수 없습니다.',
      '아이디어 설명과 고객 문제 항목에 시장·수요 관련 진술이 없음',
      riskSentence('목표 시장 규모를 뒷받침할 근거 없이 사업계획서를 제출하게 될 수 있습니다.'));
  }

  const topics = matchedWords(source, MARKET_SIGNALS.주제어);
  const hasNumber = MARKET_SIGNALS.수치패턴.test(source);

  if (topics.length > 0 && hasNumber) {
    return makeItem(AXES[0], VERDICT.MET,
      '시장 또는 수요에 관한 진술과 이를 뒷받침하는 수치가 함께 입력되어 있습니다.',
      `시장·수요 관련 진술(${topics.slice(0, 3).join(', ')})과 수치 표기 확인`);
  }
  if (topics.length > 0) {
    return makeItem(AXES[0], VERDICT.UNCLEAR,
      '시장 또는 고객 문제에 대한 단서는 있으나, 규모를 나타내는 수치가 확인되지 않습니다.',
      `시장·수요 관련 진술(${topics.slice(0, 3).join(', ')})은 확인, 수치 표기는 미확인`,
      riskSentence('목표 시장의 크기를 특정하지 못한 채 계획서를 작성하게 될 수 있습니다.'));
  }
  return makeItem(AXES[0], VERDICT.UNMET,
    '입력된 내용에서 시장 규모나 수요에 관한 진술을 확인할 수 없습니다.',
    '시장·수요·규모 등 시장 관련 진술 미확인',
    riskSentence('목표 시장 규모를 뒷받침할 근거 없이 사업계획서를 제출하게 될 수 있습니다.'));
}

/**
 * ② 타깃 고객 명확성
 * 충족  : 고객이 인구통계·상황·행동 중 둘 이상으로 한정됨
 * 불명확: 한정 기준이 하나 이하
 * 미충족: 고객에 관한 진술이 없음
 */
function judgeTarget(profile) {
  if (!hasContent(profile.targetCustomer)) {
    return makeItem(AXES[1], VERDICT.UNMET,
      '핵심 고객이 입력되지 않아 대상 사용자를 특정할 수 없습니다.',
      '핵심 고객 항목 미입력',
      riskSentence('대상이 정해지지 않아 이후 진단과 자원 매칭 결과가 특정 사용자군에 맞지 않을 수 있습니다.'));
  }

  const hit = [];
  for (const [dim, words] of Object.entries(TARGET_DIMENSIONS)) {
    if (matchedWords(profile.targetCustomer, words).length > 0) hit.push(dim);
  }

  if (hit.length >= 2) {
    return makeItem(AXES[1], VERDICT.MET,
      `핵심 고객이 “${normalize(profile.targetCustomer)}”로 입력되어 초기 검증 대상을 정의할 수 있습니다.`,
      `${hit.join('·')} 등 ${hit.length}개 기준으로 고객이 한정됨`);
  }
  return makeItem(AXES[1], VERDICT.UNCLEAR,
    '고객 진술은 있으나 한정 기준이 하나 이하여서 대상 범위가 넓게 남아 있습니다.',
    `${hit.length > 0 ? `${hit.join('·')} 기준만 확인` : '고객을 한정하는 기준 미확인'}`,
    riskSentence('대상 범위가 넓게 남아 지원사업 자격 조건과의 대조가 어려워질 수 있습니다.'));
}

/**
 * ③ 문제–해결 연결성
 * 충족  : 해결 방안에 동작 서술이 있고, 입력한 문제와 공통 어휘가 확인됨
 * 불명확: 둘 중 하나가 확인되지 않음
 * 미충족: 해결 방안이 입력되지 않음
 *
 * "문제와 직접 대응하는가"를 형태소 분석 없이 확인하기 위해
 * 문제 텍스트와 해결 텍스트의 토큰 교집합을 사용합니다.
 */
function judgeSolution(profile) {
  if (!hasContent(profile.solution)) {
    return makeItem(AXES[2], VERDICT.UNMET,
      '해결 방법이 입력되지 않아 아이디어의 작동 방식을 판정할 수 없습니다.',
      '해결 방법 항목 미입력',
      riskSentence('제시한 문제가 어떤 방식으로 해소되는지 설명하지 못한 채 계획서를 작성하게 될 수 있습니다.'));
  }

  const actions = matchedWords(profile.solution, SOLUTION_SIGNALS.동작서술);
  const problemTokens = new Set(tokenize(profile.customerProblem));
  const shared = tokenize(profile.solution).filter((t) => problemTokens.has(t));

  if (actions.length > 0 && shared.length > 0) {
    return makeItem(AXES[2], VERDICT.MET,
      '해결 방법에 동작 방식이 서술되어 있고, 입력한 고객 문제와 같은 대상을 다루고 있습니다.',
      `동작 서술(${actions.slice(0, 3).join(', ')}) 확인, 고객 문제와 ‘${shared[0]}’ 등 공통 어휘 확인`);
  }
  if (actions.length === 0) {
    return makeItem(AXES[2], VERDICT.UNCLEAR,
      '해결 방법은 입력되었으나 어떤 방식으로 동작하는지에 대한 서술이 확인되지 않습니다.',
      '해결 방법에서 동작 방식 서술 미확인',
      riskSentence('무엇을 만들 것인지가 특정되지 않아 개발 범위를 산정하기 어려울 수 있습니다.'));
  }
  return makeItem(AXES[2], VERDICT.UNCLEAR,
    '해결 방법과 입력한 고객 문제 사이에 공통된 대상이 확인되지 않습니다.',
    '고객 문제와 해결 방법 간 공통 어휘 미확인',
    riskSentence('제시한 문제와 다른 문제를 해결하는 계획서가 만들어질 수 있습니다.'));
}

/**
 * ④ 경쟁·대체재 식별
 * 충족  : 기존 서비스나 대체 행동이 구체적으로 지명됨
 * 불명확: 언급은 있으나 지명되지 않음 / "경쟁자가 없다"는 주장
 * 미충족: 경쟁·대체재에 관한 진술이 없음
 *
 * 무경쟁 주장을 충족으로 인정하지 않는 것이 이 축의 핵심입니다.
 */
function judgeCompetition(profile) {
  if (!hasContent(profile.competitors)) {
    return makeItem(AXES[3], VERDICT.UNMET,
      '경쟁 서비스뿐 아니라 고객이 현재 사용하는 대체 방식도 확인되지 않았습니다.',
      '경쟁·대체재 항목 미입력',
      riskSentence('대체재를 확인하지 않으면 차별점이 기능 나열에 머물고 전환 장벽을 놓칠 수 있습니다.'));
  }

  const text = normalize(profile.competitors);

  if (matchedWords(text, COMPETITION_SIGNALS.무경쟁주장).length > 0) {
    return makeItem(AXES[3], VERDICT.UNCLEAR,
      '경쟁 서비스가 없다는 취지로 입력되었으나, 대체재를 확인한 결과가 함께 제시되지 않았습니다.',
      '무경쟁 진술 확인, 대체 행동 조사 결과 미확인',
      riskSentence('대체재를 확인하지 않은 상태로 차별 지점을 설명하게 될 수 있습니다.'));
  }

  const named = COMPETITION_SIGNALS.고유명.some((re) => re.test(text));
  if (named) {
    return makeItem(AXES[3], VERDICT.MET,
      `현재 경쟁 또는 대안으로 “${text}”가 입력되어 비교 기준을 만들 수 있습니다.`,
      '경쟁 서비스 또는 대체 행동이 이름 단위로 확인됨');
  }
  return makeItem(AXES[3], VERDICT.UNCLEAR,
    '경쟁에 대한 언급은 있으나 대상 서비스가 이름 단위로 확인되지 않습니다.',
    '경쟁 관련 진술은 확인, 구체적 대상 미확인',
    riskSentence('심사 과정에서 기존 서비스와의 차이를 묻는 질문에 답할 근거가 부족할 수 있습니다.'));
}

/**
 * ⑤ 수익모델 구체성
 * 충족  : 수익원 + 과금 대상 + 과금 방식 3요소가 모두 서술됨
 * 불명확: 1~2개 요소만 서술됨
 * 미충족: 수익 발생 경로에 관한 진술이 없음
 */
function judgeRevenue(profile) {
  if (!hasContent(profile.revenueModel)) {
    return makeItem(AXES[4], VERDICT.UNMET,
      '수익모델이 입력되지 않아 운영을 지속할 구조를 판정할 수 없습니다.',
      '수익모델 항목 미입력',
      riskSentence('사업계획서의 수익모델 항목을 근거 없이 채우게 될 수 있습니다.'));
  }

  const present = [];
  const missing = [];
  for (const [element, words] of Object.entries(REVENUE_ELEMENTS)) {
    if (matchedWords(profile.revenueModel, words).length > 0) present.push(element);
    else missing.push(element);
  }

  if (missing.length === 0) {
    return makeItem(AXES[4], VERDICT.MET,
      '수익원과 과금 대상, 과금 방식이 함께 입력되어 지불 구조를 검증할 수 있습니다.',
      '수익원·과금 대상·과금 방식 3개 요소 모두 확인');
  }
  return makeItem(AXES[4], VERDICT.UNCLEAR,
    '수익 방식의 방향은 있으나 누가 어떤 단위로 지불하는지가 확인되지 않습니다.',
    `${withParticle(present.join('·') || '해당 요소', '은/는')} 확인, ${withParticle(missing.join('·'), '은/는')} 미확인`,
    riskSentence('수익 추정치를 산출할 근거가 없어 계획서의 재무 항목을 작성하기 어려울 수 있습니다.'));
}

/* ========================================================================
 * 진단 실행
 * ====================================================================== */

const JUDGES = [judgeMarket, judgeTarget, judgeSolution, judgeCompetition, judgeRevenue];

/**
 * 진단을 실행합니다.
 *
 * @param {object} profile - App.jsx의 profile 객체
 * @returns {Array} 판정 항목 배열 (App.jsx가 map으로 렌더링)
 *
 * 총점·등급·순위를 만들지 않는 것이 의도된 설계입니다.
 * 점수를 매기는 순간 "몇 점짜리 아이디어"라는 평가가 되어
 * 단정 표현 금지 원칙과 충돌합니다. 집계는 화면에서 개수로만 합니다.
 */
export function createDiagnosis(profile = {}) {
  const safe = {
    ideaTitle: profile.ideaTitle ?? '',
    ideaSummary: profile.ideaSummary ?? '',
    targetCustomer: profile.targetCustomer ?? '',
    customerProblem: profile.customerProblem ?? '',
    solution: profile.solution ?? '',
    competitors: profile.competitors ?? '',
    revenueModel: profile.revenueModel ?? '',
    region: profile.region ?? '',
    applicantType: profile.applicantType ?? '',
  };
  return JUDGES.map((judge) => judge(safe));
}

/** 특정 축의 판정 상태를 꺼냅니다. (createPlan.js에서 사용) */
export function statusOf(diagnosis, axisId) {
  return diagnosis.find((item) => item.id === axisId)?.status ?? 'unmet';
}

export default createDiagnosis;
