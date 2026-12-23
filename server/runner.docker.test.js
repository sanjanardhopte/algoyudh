import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { runAgainstTestCases } from './runner.docker.js';

const up = spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0;
const t = (name, fn) => test(name, { skip: !up && 'docker is not running', timeout: 120000 }, fn);

const sum = [
  { input: '3 5\n', expectedOutput: '8', isHidden: false },
  { input: '-4 10\n', expectedOutput: '6', isHidden: true }
];
const judge = (language, code, cases = sum) => runAgainstTestCases({ language, code, testCases: cases });
const one = (expected) => [{ input: '', expectedOutput: expected, isHidden: false }];

after(() => {
  if (!up) return;
  const left = execFileSync('docker', ['ps', '-aq', '--filter', 'name=algoyudh-']).toString().trim();
  assert.equal(left, '', 'containers were left behind');
});

t('python accepts a correct solution', async () => {
  const r = await judge('python', 'a, b = map(int, input().split())\nprint(a + b)\n');
  assert.equal(r.passedAll, true);
});

t('c++ compiles and accepts a correct solution', async () => {
  const r = await judge('cpp', '#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a+b;}\n');
  assert.equal(r.passedAll, true);
});

t('java compiles and accepts a correct solution', async () => {
  const r = await judge('java', 'import java.util.*;\npublic class Main{public static void main(String[] x){Scanner s=new Scanner(System.in);System.out.println(s.nextInt()+s.nextInt());}}\n');
  assert.equal(r.passedAll, true);
});

t('wrong answers fail', async () => {
  const r = await judge('python', 'print(0)\n');
  assert.equal(r.passedAll, false);
});

t('compile errors are reported', async () => {
  const r = await judge('cpp', 'int main( {');
  assert.equal(r.passedAll, false);
  assert.ok(r.compileError);
});

t('runtime errors fail the test', async () => {
  const r = await judge('python', 'raise Exception("boom")\n');
  assert.equal(r.passedAll, false);
});

t('hidden tests never leak output or stderr', async () => {
  const r = await judge('python', 'import sys\nprint(input(), file=sys.stderr)\nprint(0)\n');
  const hidden = r.results.find((x) => x.hidden);
  assert.equal(hidden.stdout, '');
  assert.equal(hidden.stderr, '');
});

t('infinite loops are killed', async () => {
  const started = Date.now();
  const r = await judge('python', 'while True:\n    pass\n', one('x'));
  assert.equal(r.passedAll, false);
  assert.match(r.results[0].stderr, /time limit/);
  assert.ok(Date.now() - started < 30000);
});

t('memory exhaustion is contained', async () => {
  const r = await judge('python', 'x = bytearray(1024 * 1024 * 1024)\nprint(1)\n', one('1'));
  assert.equal(r.passedAll, false);
  assert.match(r.results[0].stderr, /limit/);
});

t('fork bombs are contained', async () => {
  const r = await judge('python', 'import os\nwhile True:\n    try:\n        os.fork()\n    except OSError:\n        pass\n', one('x'));
  assert.equal(r.passedAll, false);
});

t('output floods are cut off', async () => {
  const r = await judge('python', 'while True:\n    print("x" * 1000)\n', one('x'));
  assert.equal(r.passedAll, false);
});

t('there is no network access', async () => {
  const code = 'import socket\ntry:\n    socket.create_connection(("1.1.1.1", 53), timeout=2)\n    print("open")\nexcept OSError:\n    print("blocked")\n';
  assert.equal((await judge('python', code, one('blocked'))).passedAll, true);
});

t('host files are not visible', async () => {
  const code = 'import os\nprint(os.path.exists("/mnt/c"))\n';
  assert.equal((await judge('python', code, one('False'))).passedAll, true);
});

t('simultaneous submissions all finish', async () => {
  const code = 'a, b = map(int, input().split())\nprint(a + b)\n';
  const all = await Promise.all([1, 2, 3, 4].map(() => judge('python', code)));
  assert.ok(all.every((r) => r.passedAll));
});