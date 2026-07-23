/**
 * language.js — 출력 문구 규칙 (기준서 2장 대응)
 * ---------------------------------------------------------------------------
 * [이 파일이 무엇인가]
 * 사용자에게 보이는 문장을 만드는 규칙과, 금지 표현이 섞이지 않았는지
 * 검사하는 함수를 모아둔 파일입니다.
 *
 * [왜 필요한가]
 * 요구사항 SER-003 / COR-001은 단정·과장 표현을 금지합니다. 이 프로젝트의
 * 차별화 주장이 "정직한 진단"이므로, 출력 문구 한 줄만 어겨도 제안서 전체의
 * 신뢰도가 떨어집니다. 문장을 코드 여기저기서 문자열로 만들면 통제가
 * 불가능하므로, 문장 생성기를 한 곳에 모으고 자동 검사까지 붙였습니다.
 */

/**
 * 금지 표현 목록 (기준서 2.1).
 * 유형별로 나눈 이유는 검출 시 "왜 금지인지"를 함께 보여주기 위해서입니다.
 */
export const BANNED_EXPRESSIONS = {
  '성공 암시': ['유망', '성공 가능성', '경쟁력 있는', '시장성이 좋', '충분히 가능', // allow-phrase
    '기대되는', '전망이 밝'], // allow-phrase
  '평가·공감': ['훌륭', '좋은 아이디어', '흥미로운', '인상적', '잘 잡으셨', // allow-phrase
    '멋진', '탁월'], // allow-phrase
  '단정': ['확실히', '반드시', '분명히', '틀림없이', '당연히'], // allow-phrase
  '과장': ['획기적', '혁신적', '최초의', '유일한', '압도적', '초격차'], // allow-phrase
  '근거 없는 수식': ['큰 시장', '빠르게 성장하는', '폭발적', '방대한 수요'], // allow-phrase
  '리스크 등급어': ['리스크 높', '리스크 중', '리스크 낮', '위험도 상', '위험도 중', // allow-phrase
    '위험도 하', '위험도 높', '점수는', // allow-phrase
    // 아래 항목은 다른 낱말의 일부로도 나타나므로, 앞에 한글이 붙지 않은 경우만 // allow-phrase
    // 검출하도록 정규식으로 지정합니다. 문자열 대신 정규식을 넣어도 됩니다.
    /(?<![가-힣])별점/], // allow-phrase
};

/**
 * 문자열에 금지 표현이 있는지 검사합니다.
 * 반환값은 검출된 항목 배열이며, 비어 있으면 통과입니다.
 *
 * 진단·계획서 생성 직후 개발 모드에서 호출해 두면, 템플릿을 수정하다가
 * 금지 표현이 들어가는 상황을 즉시 잡을 수 있습니다.
 */
export function lintText(text) {
  if (!text) return [];
  const found = [];
  for (const [category, words] of Object.entries(BANNED_EXPRESSIONS)) {
    for (const word of words) {
      if (matchesBanned(text, word)) found.push({ category, word: String(word) });
    }
  }
  return found;
}

/**
 * 금지 표현 한 건이 문자열에 나타나는지 확인합니다.
 * 사전 항목은 문자열 또는 정규식일 수 있습니다.
 * 한국어는 단어 경계가 없어 부분 문자열 오탐이 생기므로
 * (예: 등급어가 다른 낱말 안에 걸림) 필요한 항목만 정규식으로 지정합니다.
 */
export function matchesBanned(text, entry) {
  return entry instanceof RegExp ? entry.test(text) : text.includes(entry);
}

/**
 * 근거 문장 생성기 (기준서 2.3).
 * 규칙: 입력에서 확인된 사실만 서술하고, 평가어를 붙이지 않습니다.
 *
 *   권장) 타깃이 '1인 가구 반려동물 보호자'로 입력되어 ... 한정되어 있습니다.
 *   지양) 타깃 설정이 명확해서 좋습니다.
 *
 * 주어를 '입력'에 두는 것이 핵심입니다. 주어가 '아이디어'가 되는 순간
 * 문장이 아이디어에 대한 평가로 읽히기 시작합니다.
 */
export function evidenceSentence(fact) {
  return `${fact}`;
}

/**
 * 리스크 문장 생성기 (기준서 2.3).
 * 예외 없이 "조건절 + 구체적 결과" 구조를 따르며, 등급어를 쓰지 않습니다.
 * 제안서 2-1장이 "리스크는 등급이 아니라 이 항목이 검증되지 않으면 발생
 * 가능한 구체적 문제로 표현한다"고 명시한 부분의 구현입니다.
 */
export function riskSentence(consequence) {
  return `이 항목이 검증되지 않으면, ${consequence}`;
}

/**
 * 미확인 사항 안내 문장 생성기.
 * "부족하다"가 아니라 "무엇이 확인되지 않았는지"를 특정합니다.
 */
export function gapSentence(missing) {
  return `${missing} 입력값만으로는 확인할 수 없습니다.`;
}

/**
 * 한국어 조사를 받침 유무에 맞게 붙입니다.
 *
 * 판정 근거 문장은 사전에서 꺼낸 단어를 문장에 끼워 넣는 방식이라
 * "과금대상이(가)"처럼 조사가 어색해지기 쉽습니다. 사용자에게 그대로
 * 노출되는 문장이므로 받침을 계산해 하나만 출력합니다.
 *
 *   withParticle('과금대상', '이/가') → '과금대상이'
 *   withParticle('과금방식', '은/는') → '과금방식은'
 */
export function withParticle(word, pair) {
  const [withBatchim, withoutBatchim] = pair.split('/');
  const last = String(word).trim().slice(-1);
  const code = last.charCodeAt(0);
  // 한글 음절 영역(가~힣)이 아니면 받침 없는 형태를 기본으로 사용합니다.
  if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) {
    return `${word}${withoutBatchim}`;
  }
  const hasBatchim = (code - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? withBatchim : withoutBatchim}`;
}

/**
 * 계획서 초안에서 미검증 항목을 표시할 때 쓰는 마커.
 * 진단에서 충족되지 않은 항목이 계획서에서 확정 서술로 바뀌면
 * 진단 결과 자체가 무효화되므로, 확정 문장 대신 이 마커를 넣습니다.
 */
export const NEEDS_INPUT_MARK = '[확인 필요]';
