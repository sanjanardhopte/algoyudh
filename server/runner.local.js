import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const TIME_LIMIT_MS = 3000;
const COMPILE_LIMIT_MS = 10000;
const MAX_OUTPUT_BYTES = 64 * 1024;

function killGroup(pid) {
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {}
}

function runProcess(command, args, { stdin = '', timeoutMs = TIME_LIMIT_MS, cwd }) {
  return new Promise((resolve) => {
    const start = performance.now();
    const child = spawn(command, args, {
      cwd,
      env: { PATH: process.env.PATH },
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const chunks = { stdout: [], stderr: [] };
    const bytes = { stdout: 0, stderr: 0 };
    let timedOut = false;
    let tooMuchOutput = false;
    let peakKb = 0;

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child.pid);
    }, timeoutMs);

    const sampler = setInterval(() => {
      try {
        const match = /VmHWM:\s+(\d+)/.exec(readFileSync(`/proc/${child.pid}/status`, 'utf8'));
        if (match) peakKb = Math.max(peakKb, Number(match[1]));
      } catch {}
    }, 5);

    for (const stream of ['stdout', 'stderr']) {
      child[stream].on('data', (chunk) => {
        bytes[stream] += chunk.length;
        if (bytes[stream] > MAX_OUTPUT_BYTES) {
          tooMuchOutput = true;
          killGroup(child.pid);
          return;
        }
        chunks[stream].push(chunk);
      });
    }

    const finish = (code, error) => {
      clearTimeout(timer);
      clearInterval(sampler);
      let stderr = Buffer.concat(chunks.stderr).toString('utf8');
      let exitCode = code ?? 1;

      if (error) {
        stderr = `execution error: ${error.message}`;
        exitCode = 1;
      } else if (timedOut) {
        stderr = 'time limit exceeded';
        exitCode = 124;
      } else if (tooMuchOutput) {
        stderr = 'output limit exceeded';
        exitCode = 137;
      }

      resolve({
        stdout: Buffer.concat(chunks.stdout).toString('utf8'),
        stderr,
        exitCode,
        timeMs: Math.round(performance.now() - start),
        memoryKb: peakKb
      });
    };

    child.on('error', (error) => finish(1, error));
    child.on('close', (code) => finish(code));
    child.stdin.on('error', () => {});
    child.stdin.end(stdin);
  });
}

const LANGUAGES = {
  python: {
    file: 'solution.py',
    compile: null,
    run: (dir) => ({ command: 'python3', args: [path.join(dir, 'solution.py')] })
  },
  cpp: {
    file: 'solution.cpp',
    compile: (dir) => ({
      command: 'g++',
      args: ['-O2', path.join(dir, 'solution.cpp'), '-o', path.join(dir, 'solution')]
    }),
    run: (dir) => ({ command: path.join(dir, 'solution'), args: [] })
  },
  java: {
    file: 'Main.java',
    compile: (dir) => ({ command: 'javac', args: [path.join(dir, 'Main.java')] }),
    run: (dir) => ({
      command: 'java',
      args: ['-Xmx256m', '-XX:+UseSerialGC', '-cp', dir, 'Main']
    })
  }
};

export async function runAgainstTestCases({ language, code, testCases }) {
  const spec = LANGUAGES[language];
  const dir = path.join(os.tmpdir(), `algoyudh-${crypto.randomUUID()}`);
  await fs.mkdir(dir, { recursive: true });

  try {
    await fs.writeFile(path.join(dir, spec.file), code);

    if (spec.compile) {
      const { command, args } = spec.compile(dir);
      const compile = await runProcess(command, args, { cwd: dir, timeoutMs: COMPILE_LIMIT_MS });
      if (compile.exitCode !== 0) {
        return {
          passedAll: false,
          compileError: compile.stderr || 'compilation failed',
          results: [],
          totalTimeMs: 0,
          maxMemoryKb: 0
        };
      }
    }

    const { command, args } = spec.run(dir);
    const results = [];
    let totalTimeMs = 0;

    for (const [index, testCase] of testCases.entries()) {
      const run = await runProcess(command, args, { stdin: testCase.input, cwd: dir });
      const actual = run.stdout.trim();
      const expected = testCase.expectedOutput.trim();
      const hidden = testCase.isHidden;

      totalTimeMs += run.timeMs;
      results.push({
        testIndex: index + 1,
        passed: run.exitCode === 0 && actual === expected,
        timeMs: run.timeMs,
        memoryKb: run.memoryKb,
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
      maxMemoryKb: Math.max(0, ...results.map((r) => r.memoryKb))
    };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}