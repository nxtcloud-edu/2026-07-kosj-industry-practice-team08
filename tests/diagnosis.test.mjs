/**
 * diagnosis.test.mjs — 진단·계획서 로직 자동 검증 (기준서 4장 대응)
 * ---------------------------------------------------------------------------
 * [실행]
 *   npm test        (node --test tests/*.test.mjs)
 *
 * 외부 테스트 라이브러리를 쓰지 않고 Node 내장 test runner만 사용합니다.
 * 마감 직전에 의존성을 추가하면 설치 문제로 시간을 잃을 수 있어
 * 추가 패키지 없이 돌아가도록 구성했습니다. (Node 20 이상)
 *
 * 화면 조작이 필요한 항목(T-03 긴 입력, T-06 새로고침, T-07 로그아웃)은
 * docs/manual-test-checklist.md에서 수동으로 확인합니다.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createDiagnosis } from '../src/logic/createDiagnosis.js';
import { createPlan } from '../src/logic/createPlan.js';
import { lintText, NEEDS_INPUT_MARK } from '../src/logic/language.js';
import { DEMO_PROFILE, DEMO_EXPECTED, MEANINGLESS_PROFILE } from '../src/logic/demoFixture.js';

/** App.jsx의 요약 집계와 같은 방식으로 판정 개수를 셉니다. */
function summarize(diagnosis) {
  return diagnosis.reduce((acc, item) => {
    acc[item.status] += 1;
    return acc;
  }, { met: 0, unclear: 0, unmet: 0 });
}

/* ---------------------------------------------------------------------
 * App.jsx와의 계약 검증
 * 프론트엔드가 사용하는 필드가 빠지면 화면이 깨집니다.
 * 로직을 교체한 뒤 가장 먼저 확인해야 할 항목입니다.
 * ------------------------------------------------------------------- */
test('App.jsx가 사용하는 필드가 모두 존재한다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  assert.equal(d.length, 5);
  for (const item of d) {
    for (const key of ['id', 'title', 'status', 'statusLabel', 'finding', 'evidence', 'risk']) {
      assert.ok(key in item, `${item.id}에 ${key} 누락`);
    }
    // status는 CSS 클래스명으로도 쓰이므로 값이 고정되어야 합니다
    assert.ok(['met', 'unclear', 'unmet'].includes(item.status));
    // App.jsx가 `item.risk &&`로 조건부 렌더링하므로 null이 아니라 ''이어야 합니다
    assert.equal(typeof item.risk, 'string');
  }
});

test('계획서가 PlanField 5개 항목을 모두 문자열로 반환한다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  const plan = createPlan(DEMO_PROFILE, d);
  for (const key of ['problem', 'solution', 'market', 'revenue', 'validation']) {
    assert.equal(typeof plan[key], 'string', `${key}가 문자열이 아님`);
    assert.ok(plan[key].length > 0, `${key}가 비어 있음`);
  }
});

/* ---------------------------------------------------------------------
 * T-01 · 전 항목 공란
 * 발표 중 누군가 빈칸 상태로 버튼을 누를 수 있습니다.
 * ------------------------------------------------------------------- */
test('T-01 빈 입력에서도 오류 없이 전 항목 미충족으로 처리된다', () => {
  const d = createDiagnosis({});
  assert.deepEqual(summarize(d), { met: 0, unclear: 0, unmet: 5 });
  for (const item of d) {
    assert.ok(item.evidence.length > 0, `${item.title} 근거 누락`);
    assert.ok(item.risk.startsWith('이 항목이 검증되지 않으면'),
      `${item.title} 리스크 문장 구조 위반`);
  }
});

/* ---------------------------------------------------------------------
 * T-02 · 일부 필드만 입력
 * ------------------------------------------------------------------- */
test('T-02 일부 필드만 입력해도 축별로 정상 분기된다', () => {
  const d = createDiagnosis({ targetCustomer: '1인 가구 반려동물 보호자' });
  assert.equal(d.find((i) => i.id === 'target').status, 'met');
  assert.equal(d.find((i) => i.id === 'revenue').status, 'unmet');
});

/* ---------------------------------------------------------------------
 * 회귀 검증 — 글자 수만 채운 입력
 * 이전 로직은 같은 글자를 규정 길이만큼 반복해도 전 항목이 충족이었습니다.
 * 판정이 내용이 아니라 분량으로 결정되면 "설명 가능한 추천"이라는
 * 평가축과 어긋나므로, 이 입력이 충족으로 처리되지 않아야 합니다.
 * ------------------------------------------------------------------- */
test('내용 없는 반복 문자 입력은 충족으로 처리되지 않는다', () => {
  const d = createDiagnosis(MEANINGLESS_PROFILE);
  assert.equal(summarize(d).met, 0, '내용 없는 입력에서 충족 판정이 발생');
});

/* ---------------------------------------------------------------------
 * 시연 입력 분포 검증 (기준서 3.3)
 * 이 테스트가 깨지면 발표 시연의 설득력이 달라지므로 먼저 확인합니다.
 * ------------------------------------------------------------------- */
test('시연 고정 입력이 목표 판정 분포를 재현한다', () => {
  assert.deepEqual(summarize(createDiagnosis(DEMO_PROFILE)), DEMO_EXPECTED);
});

/* ---------------------------------------------------------------------
 * 무경쟁 주장 처리 (기준서 1.2 ④)
 * 검증되지 않은 사용자 주장을 시스템이 사실로 승인하면 안 됩니다.
 * ------------------------------------------------------------------- */
test('경쟁자가 없다는 주장은 충족으로 인정하지 않는다', () => {
  const d = createDiagnosis({ competitors: '이런 서비스는 아직 경쟁자가 없습니다' });
  assert.equal(d.find((i) => i.id === 'competition').status, 'unclear');
});

/* ---------------------------------------------------------------------
 * T-04 · 진단 결과가 계획서에 모순 없이 반영되는가
 * 이 프로젝트에서 가장 중요한 테스트입니다.
 * ------------------------------------------------------------------- */
test('T-04 미검증 항목은 계획서에서 확정 서술로 바뀌지 않는다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  const plan = createPlan(DEMO_PROFILE, d);

  // 시장성이 미충족이므로 목표 시장 항목에 확인 필요 표시가 있어야 합니다
  assert.ok(plan.market.includes(NEEDS_INPUT_MARK), '목표 시장에 확인 필요 표시 누락');
  // 경쟁도 불명확이므로 입력 내용이 확정 서술로 들어가면 안 됩니다
  assert.ok(plan.market.includes('경쟁·대체재'));
  // 해결성은 충족이므로 확인 필요 표시가 없어야 합니다
  assert.ok(!plan.solution.includes(NEEDS_INPUT_MARK));
});

test('빈 입력에서 계획서가 내용을 지어내지 않는다', () => {
  const d = createDiagnosis({});
  const plan = createPlan({}, d);
  for (const key of ['problem', 'solution', 'market', 'revenue']) {
    assert.ok(plan[key].includes(NEEDS_INPUT_MARK),
      `${key} 항목이 확인 필요 표시 없이 채워짐`);
  }
});

test('진단에서 확인되지 않은 항목이 검증 계획으로 이어진다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  const plan = createPlan(DEMO_PROFILE, d);
  const unverified = d.filter((i) => i.status !== 'met');
  for (const item of unverified) {
    assert.ok(plan.validation.includes(item.title),
      `검증 계획에 ${item.title} 누락`);
  }
});

/* ---------------------------------------------------------------------
 * T-08 · 재현성
 * 규칙 기반 구현을 택한 근거이며, 발표에서 설명할 지점입니다.
 * ------------------------------------------------------------------- */
test('T-08 동일 입력에 동일 판정이 재현된다', () => {
  assert.deepEqual(createDiagnosis(DEMO_PROFILE), createDiagnosis(DEMO_PROFILE));
});

/* ---------------------------------------------------------------------
 * 금지 표현 검사 (SER-003 · COR-001)
 * 소스가 아니라 "실제 생성된 출력"을 검사합니다.
 * 템플릿 조합 과정에서 만들어지는 문장까지 잡기 위해서입니다.
 * ------------------------------------------------------------------- */
test('생성된 진단·계획서 문구에 단정·과장 표현이 없다', () => {
  const cases = [
    {},
    DEMO_PROFILE,
    MEANINGLESS_PROFILE,
    { targetCustomer: '청년', competitors: '경쟁자가 없습니다', revenueModel: '광고' },
  ];

  for (const profile of cases) {
    const d = createDiagnosis(profile);
    const plan = createPlan(profile, d);
    const texts = [
      ...d.map((i) => i.finding),
      ...d.map((i) => i.evidence),
      ...d.map((i) => i.risk).filter(Boolean),
      ...Object.values(plan),
    ];
    for (const t of texts) {
      const found = lintText(t);
      assert.equal(found.length, 0,
        `금지 표현 검출: ${found.map((f) => f.word).join(', ')} → ${t}`);
    }
  }
});

/* ---------------------------------------------------------------------
 * 판정 근거에 글자 수가 노출되지 않는지 확인
 * 이전 구현은 "고객 문제 서술 137자 입력"을 근거로 보여줬습니다.
 * 글자 수는 근거가 아니므로 화면에 나오면 안 됩니다.
 * ------------------------------------------------------------------- */
test('판정 근거에 글자 수 표기가 없다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  for (const item of d) {
    assert.ok(!/\d+\s*자/.test(item.evidence),
      `${item.title} 근거에 글자 수 표기 존재: ${item.evidence}`);
  }
});

/* ---------------------------------------------------------------------
 * 총점·등급이 만들어지지 않는지 확인
 * 점수를 매기면 "몇 점짜리 아이디어"라는 평가가 되어
 * 단정 표현 금지 원칙과 충돌합니다.
 * ------------------------------------------------------------------- */
test('진단 결과에 총점·등급 필드가 존재하지 않는다', () => {
  const d = createDiagnosis(DEMO_PROFILE);
  for (const item of d) {
    for (const key of ['score', 'grade', 'rank', 'total', 'level']) {
      assert.equal(key in item, false, `금지된 필드 존재: ${key}`);
    }
  }
});
