import { runAgainstTestCases as local } from './runner.local.js';
import { runAgainstTestCases as docker, cleanupStrays as cleanup } from './runner.docker.js';

export const runnerMode = (process.env.RUNNER ?? 'docker').toLowerCase();

if (runnerMode === 'local' && process.env.NODE_ENV === 'production' && process.env.ALLOW_LOCAL_RUNNER !== '1') {
  throw new Error('RUNNER=local runs submitted code directly on this machine and is blocked in production');
}

const off = async () => ({
  passedAll: false,
  compileError: 'Code execution is disabled on this server.',
  results: [],
  totalTimeMs: 0,
  maxMemoryKb: 0
});

export const runAgainstTestCases = { local, off }[runnerMode] ?? docker;
export const cleanupStrays = runnerMode === 'docker' ? cleanup : async () => {};
