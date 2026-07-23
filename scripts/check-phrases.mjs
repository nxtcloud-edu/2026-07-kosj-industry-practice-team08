#!/usr/bin/env node
/**
 * check-phrases.mjs — 금지 표현 자동 검사 (기준서 2.2 대응)
 * ---------------------------------------------------------------------------
 * [이 스크립트가 무엇인가]
 * src/ 아래 소스 파일을 훑어 단정·과장·평가 표현이 들어 있는지 찾아냅니다.
 * 요구사항 SER-003 / COR-001을 사람 눈이 아니라 명령 한 줄로 확인하기
 * 위한 도구입니다.
 *
 * [사용법]
 *   node scripts/check-phrases.mjs
 *   npm run check:phrases        (package.json에 등록한 경우)
 *
 * 금지 표현이 하나라도 발견되면 종료 코드 1로 끝납니다.
 * 따라서 나중에 CI를 붙이면 자동 차단으로 쓸 수 있습니다.
 *
 * [오탐에 대하여]
 * 이 스크립트는 주석까지 포함해 검사합니다. 설명 목적으로 금지 단어를
 * 적어야 하는 경우가 있으므로, 줄 끝에 `// allow-phrase` 를 붙이면
 * 해당 줄은 건너뜁니다. 남용하면 검사가 무의미해지므로 주석에만 쓰십시오.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { BANNED_EXPRESSIONS, matchesBanned } from '../src/logic/language.js';

const TARGET_DIRS = ['src/logic'];
const TARGET_EXT = ['.js', '.jsx', '.ts', '.tsx'];
const ALLOW_MARK = 'allow-phrase';

/** 대상 디렉터리를 재귀적으로 훑어 검사할 파일 목록을 만듭니다. */
function collectFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...collectFiles(path));
    else if (TARGET_EXT.includes(extname(name))) out.push(path);
  }
  return out;
}

const findings = [];

for (const dir of TARGET_DIRS) {
  for (const file of collectFiles(dir)) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (line.includes(ALLOW_MARK)) return;
      for (const [category, words] of Object.entries(BANNED_EXPRESSIONS)) {
        for (const word of words) {
          if (matchesBanned(line, word)) {
            findings.push({ file, line: i + 1, category, word: String(word), text: line.trim() });
          }
        }
      }
    });
  }
}

if (findings.length === 0) {
  console.log('금지 표현 검사 통과 — 검출된 항목이 없습니다.');
  process.exit(0);
}

console.log(`금지 표현 ${findings.length}건이 검출되었습니다.\n`);
for (const f of findings) {
  console.log(`  ${f.file}:${f.line}  [${f.category}] "${f.word}"`);
  console.log(`    ${f.text}\n`);
}
console.log('처리 방법: (1) 사실 진술로 교체  (2) 조건절 구조로 교체  (3) 삭제');
process.exit(1);
