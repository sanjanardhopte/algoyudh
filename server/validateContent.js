import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAgainstTestCases, runnerMode } from './runner.js';
import { mapProblem } from './content/mapContent.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'content');
const read = (name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
const flag = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

const onlyLang = flag('lang');
const onlyId = flag('id');
const languages = ['python', 'cpp', 'java'].filter((l) => !onlyLang || l === onlyLang);

const raw = [...read('coding-problems.json'), ...read('coding-problems-2.json')].filter((p) => !onlyId || p.id === onlyId);
console.log(`Validating ${raw.length} problems x ${languages.length} languages with runner: ${runnerMode}`);

let failures = 0;
for (const p of raw) {
  const { testCases } = mapProblem(p);
  for (const language of languages) {
    const out = await runAgainstTestCases({ language, code: p.solutions[language], testCases });
    if (out.compileError) {
      failures += 1;
      console.log(`${p.id} ${language.padEnd(6)} FAIL  ${out.compileError.split('\n')[0]}`);
      continue;
    }
    const bad = out.results.filter((r) => !r.passed).map((r) => `#${r.testIndex}${r.hidden ? 'h' : ''}${r.stderr ? ` (${r.stderr.split('\n')[0]})` : ''}`);
    if (bad.length) failures += 1;
    const slowest = Math.max(...out.results.map((r) => r.timeMs));
    console.log(`${p.id} ${language.padEnd(6)} ${bad.length ? `FAIL  ${bad.join(' ')}` : 'ok   '} slowest ${slowest}ms`);
  }
}
console.log(failures ? `\n${failures} combination(s) FAILED` : '\nAll reference solutions passed every test.');
process.exit(failures ? 1 : 0);
