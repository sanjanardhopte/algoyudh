import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const PREFIX = 'algoyudh-';
const TIME_LIMIT_S = 3;
const COMPILE_LIMIT_S = 20;
const WALL_SLACK_MS = 8000;
const MAX_OUTPUT_BYTES = 256 * 1024;
const MAX_CONCURRENT = Number(process.env.DOCKER_CONCURRENCY) || 2;
const MAX_QUEUE = 20;
const UID = process.getuid?.() || 65534;
const GID = process.getgid?.() || 65534;

const SPECS = {
  python: {
    image: 'python:3.12-alpine',
    file: 'solution.py',
    run: ['python', '-B', '/work/solution.py'],
    runMem: '128m'
  },
  cpp: {
    image: 'gcc:14',
    file: 'solution.cpp',
    compile: ['g++', '-O2', '-o', '/work/solution', '/work/solution.cpp'],
    run: ['/work/solution'],
    runMem: '128m',
    compileMem: '512m'
  },
  java: {
    image: 'eclipse-temurin:21-jdk',
    file: 'Main.java',
    compile: ['javac', '-J-Xmx256m', '-d', '/work', '/work/Main.java'],
    run: ['java', '-Xmx160m', '-XX:+UseSerialGC', '-XX:-UsePerfData', '-cp', '/work', 'Main'],
    runMem: '256m',
    compileMem: '512m'
  }
};

let running = 0;
const waiting = [];

async function withSlot(task) {
  if (waiting.length >= MAX_QUEUE) return null;
  while (running >= MAX_CONCURRENT) await new Promise((resolve) => waiting.push(resolve));
  running += 1;
  try {
    return await task();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

function execute({ image, dir, writable, memory, command, limitSec, stdin = '' }) {
  return new Promise((resolve) => {
    const name = `${PREFIX}${crypto.randomUUID()}`;
    const args = [
      'run', '--rm', '-i', '--pull', 'never', '--name', name,
      '--network', 'none',
      '--memory', memory, '--memory-swap', memory,
      '--cpus', '1', '--pids-limit', '128',
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
      '--read-only', '--tmpfs', '/tmp:rw,exec,nosuid,size=64m',
      '--ulimit', 'nofile=256', '--ulimit', 'fsize=33554432',
      '--user', `${UID}:${GID}`, '-e', 'HOME=/tmp',
      '-v', `${dir}:/work${writable ? '' : ':ro'}`, '-w', '/work',
      image, 'timeout', '-s', 'KILL', String(limitSec), ...command
    ];

    const start = performance.now();
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    const chunks = { stdout: [], stderr: [] };
    const bytes = { stdout: 0, stderr: 0 };
    let flooded = false;
    let wallHit = false;
    let settled = false;

    const kill = () => spawn('docker', ['kill', name], { stdio: 'ignore' }).on('error', () => {});
    const timer = setTimeout(() => {
      wallHit = true;
      kill();
    }, limitSec * 1000 + WALL_SLACK_MS);

    for (const stream of ['stdout', 'stderr']) {
      child[stream].on('data', (chunk) => {
        bytes[stream] += chunk.length;
        if (bytes[stream] > MAX_OUTPUT_BYTES) {
          flooded = true;
          kill();
          return;
        }
        chunks[stream].push(chunk);
      });
    }

    const finish = (code, error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      let stderr = Buffer.concat(chunks.stderr)
        .toString('utf8')
        .split('\n')
        .filter((line) => !line.startsWith('WARNING:'))
        .join('\n');
      let exitCode = code ?? 1;

      if (error) {
        stderr = error.code === 'ENOENT' ? 'code runner unavailable: docker not found' : `execution error: ${error.message}`;
        exitCode = 1;
      } else if (flooded) {
        stderr = 'output limit exceeded';
        exitCode = 137;
      } else if (wallHit || exitCode === 124) {
        stderr = 'time limit exceeded';
        exitCode = 124;
      } else if (exitCode === 137) {
        stderr = 'time or memory limit exceeded';
      }

      resolve({
        stdout: Buffer.concat(chunks.stdout).toString('utf8'),
        stderr,
        exitCode,
        timeMs: Math.round(performance.now() - start)
      });
    };

    child.on('error', (error) => finish(1, error));
    child.on('close', (code) => finish(code));
    child.stdin.on('error', () => {});
    child.stdin.end(stdin);
  });
}

const unavailable = (message) => ({
  passedAll: false,
  compileError: message,
  results: [],
  totalTimeMs: 0,
  maxMemoryKb: 0
});

export async function runAgainstTestCases({ language, code, testCases }) {
  const spec = SPECS[language];
  if (!spec) return unavailable('unsupported language');

  const result = await withSlot(async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), PREFIX));
    if (!process.getuid?.()) await fs.chmod(dir, 0o777);

    try {
      await fs.writeFile(path.join(dir, spec.file), code);

      if (spec.compile) {
        const compile = await execute({
          image: spec.image, dir, writable: true, memory: spec.compileMem,
          command: spec.compile, limitSec: COMPILE_LIMIT_S
        });
        if (compile.exitCode !== 0) {
          return unavailable(compile.stderr.trim() || 'compilation failed');
        }
      }

      const results = [];
      let totalTimeMs = 0;
      for (const [index, testCase] of testCases.entries()) {
        const run = await execute({
          image: spec.image, dir, writable: false, memory: spec.runMem,
          command: spec.run, limitSec: TIME_LIMIT_S, stdin: testCase.input
        });
        const actual = run.stdout.trim();
        const expected = testCase.expectedOutput.trim();
        const hidden = testCase.isHidden;

        totalTimeMs += run.timeMs;
        results.push({
          testIndex: index + 1,
          passed: run.exitCode === 0 && actual === expected,
          timeMs: run.timeMs,
          memoryKb: 0,
          hidden,
          stdout: hidden ? '' : actual,
          expected: hidden ? undefined : expected,
          stderr: hidden ? '' : run.stderr
        });
      }

      return {
        passedAll: results.every((r) => r.passed),
        compileError: null,
        results,
        totalTimeMs,
        maxMemoryKb: 0
      };
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  });

  return result ?? unavailable('the judge is busy, try again in a moment');
}

// removes containers left behind if the server crashed mid-run
export async function cleanupStrays() {
  const { stdout } = await exec('docker', ['ps', '-aq', '--filter', `name=${PREFIX}`]);
  const ids = stdout.split('\n').filter(Boolean);
  if (ids.length) await exec('docker', ['rm', '-f', ...ids]);
}