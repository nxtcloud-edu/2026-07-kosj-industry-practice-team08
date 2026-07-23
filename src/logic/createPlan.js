/**
 * createPlan.js — 사업계획서 초안 생성 (김영진 담당 / SFR-003)
 * ---------------------------------------------------------------------------
 * [이 파일이 무엇인가]
 * 진단 결과를 받아 사업계획서 초안 5개 항목을 만듭니다.
 * 반환 형태는 기존과 동일한 { problem, solution, market, revenue, validation }
 * 문자열 객체이므로, App.jsx의 PlanField 5개와 downloadPlan()을
 * 수정하지 않아도 그대로 동작합니다. (QUR-002)
 *
 * ---------------------------------------------------------------------------
 * [이 파일에서 가장 중요한 규칙]
 * 진단에서 `미충족`·`불명확`으로 판정된 항목은 계획서에서 확정 서술로
 * 바뀌면 안 됩니다.
 *
 * 이전 구현은 입력이 비어 있을 때 기본 문장으로 칸을 채웠습니다.
 *
 *     `${profile.customerProblem || '필요한 창업 정보가 여러 기관에 분산되어...'}`
 *
 * 이렇게 하면 방금 "미충족"으로 판정한 항목이 계획서에서는 완성된 문장으로
 * 나타납니다. 진단 결과가 그 자리에서 무효가 되고, 근거 표기를 차별점으로
 * 내세운 제안서의 주장도 함께 깨집니다.
 *
 * 그래서 여기서는 확인되지 않은 항목에 문장을 만들어 넣지 않고,
 * [확인 필요] 표시와 "무엇을 채워야 하는지"만 남깁니다.
 * ---------------------------------------------------------------------------
 *
 * 사업계획서 어투는 원래 설득형이라 "~할 것으로 기대됩니다" 같은 문장이
 * 들어가기 쉽습니다. 이 파일의 템플릿에 그런 문장이 없는 것은 의도된 것이며,
 * tests/diagnosis.test.mjs가 생성 결과를 자동으로 검사합니다.
 */

import { statusOf } from './createDiagnosis.js';
import { NEEDS_INPUT_MARK } from './language.js';

function clean(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/** 확인이 필요한 항목을 한 줄로 표시합니다. */
function needs(what) {
  return `${NEEDS_INPUT_MARK} ${what}`;
}

/**
 * 사업계획서 초안을 생성합니다.
 *
 * @param {object} profile   - App.jsx의 profile 객체
 * @param {Array}  diagnosis - createDiagnosis()의 반환값
 * @returns {{problem, solution, market, revenue, validation}} 모두 문자열
 */
export function createPlan(profile = {}, diagnosis = []) {
  const met = (axisId) => statusOf(diagnosis, axisId) === 'met';

  /* ---------------------------------------------------------------
   * 01. 문제 정의
   * 사용자가 입력한 문제 진술을 그대로 옮깁니다.
   * 시스템이 판정하는 대상이 아니라 사용자의 주장이므로 다듬지 않습니다.
   * ------------------------------------------------------------- */
  const problem = clean(profile.customerProblem)
    ? [
      met('target')
        ? `대상 고객은 ${clean(profile.targetCustomer)}이다.`
        : needs('대상 고객을 인구통계·상황·행동 중 둘 이상의 기준으로 한정해 기재.'),
      clean(profile.customerProblem),
    ].join('\n\n')
    : needs('해결하려는 문제를 기재. 어떤 상황에서 누가 무엇 때문에 불편을 겪는지 서술.');

  /* ---------------------------------------------------------------
   * 02. 해결 방법
   * 해결성 판정이 충족일 때만 입력 내용을 초안 문장으로 옮깁니다.
   * ------------------------------------------------------------- */
  const solution = met('solution')
    ? `${clean(profile.ideaTitle) || '본 서비스'}는 ${clean(profile.solution)}\n\n`
      + '결과마다 판정 근거와 불확실성을 함께 표시하고, 조건에 맞지 않는 자원은 제외 사유를 함께 제시한다.'
    : clean(profile.solution)
      ? `${clean(profile.solution)}\n\n`
        + needs('위 내용이 앞의 문제와 어떻게 연결되는지, 사용자가 무엇을 하면 무엇이 일어나는지 서술.')
      : needs('문제를 해소하는 방식과 그 동작 형태를 기재.');

  /* ---------------------------------------------------------------
   * 03. 목표 시장
   * 계획서에서 과장이 가장 들어가기 쉬운 항목입니다.
   * 타깃·시장성·경쟁 세 축의 판정을 각각 확인해 줄 단위로 처리합니다.
   * ------------------------------------------------------------- */
  const marketLines = [];

  marketLines.push(
    met('target')
      ? `초기 목표 시장은 ${clean(profile.region) || '해당 지역'}의 ${clean(profile.targetCustomer)}이다.`
      : needs('초기 목표 시장의 대상 고객을 한정해 기재.'));

  marketLines.push(
    met('market')
      ? '시장 규모: 입력된 수치 근거를 기준으로 기재한다.'
      : needs('시장 규모: 대상 시장의 규모 또는 수요를 출처와 함께 확인해 기재 (예: 통계청, 업종별 실태조사).'));

  marketLines.push(
    met('competition')
      ? `경쟁·대체재: ${clean(profile.competitors)}`
      : needs('경쟁·대체재: 같은 문제를 다루는 기존 서비스와 고객이 현재 쓰는 대체 방식을 이름 단위로 확인해 기재.'));

  marketLines.push(
    '1차 검증에서는 잠재 사용자 인터뷰를 통해 정보 탐색 시간, 가장 어려운 준비 단계, '
    + '추천 근거에 대한 신뢰 요구를 확인한다.');

  const market = marketLines.join('\n\n');

  /* ---------------------------------------------------------------
   * 04. 수익모델
   * 수익모델 판정이 충족이 아니면 추정 수치를 만들어내지 않습니다.
   * 근거 없는 매출 추정은 이 프로젝트가 금지한 과장 서술에 해당합니다.
   * ------------------------------------------------------------- */
  const revenue = met('revenue')
    ? clean(profile.revenueModel)
    : clean(profile.revenueModel)
      ? `${clean(profile.revenueModel)}\n\n`
        + needs('누구에게 과금하는지와 단가·요율 등 과금 방식을 수치로 기재.')
      : needs('수익원, 과금 대상, 과금 방식 세 가지를 기재.');

  /* ---------------------------------------------------------------
   * 05. 실행 가설 및 검증 계획
   * 진단에서 확인되지 않은 항목을 그대로 검증 우선순위로 옮깁니다.
   * 진단 결과가 계획서에서 실제로 쓰이는 지점이며,
   * 발표에서 진단→계획서 연결을 설명할 때 보여줄 부분입니다.
   * ------------------------------------------------------------- */
  const unverified = diagnosis.filter((item) => item.status !== 'met');
  const validation = [
    '가설 1: 근거가 표시된 진단과 자원 추천은 예비창업자의 준비 시간을 줄인다.',
    '가설 2: 제외 사유를 함께 제공하면 추천 결과에 대한 신뢰도가 달라진다.',
    'MVP에서는 과업 완료 시간, 추천 이해도, 계획서 초안 수정량을 측정한다.',
    unverified.length > 0
      ? `진단에서 확인되지 않아 우선 검증이 필요한 항목: ${unverified.map((i) => i.title).join(', ')}`
      : '진단 5개 항목이 모두 확인되었으므로, 다음 단계는 입력 근거의 출처를 실제 자료로 대조하는 것이다.',
  ].join('\n\n');

  return { problem, solution, market, revenue, validation };
}

export default createPlan;
