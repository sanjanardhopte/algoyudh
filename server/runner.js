import { runAgainstTestCases as local } from './runner.local.js';
import { runAgainstTestCases as docker, cleanupStrays as cleanup } from './runner.docker.js';

export const runnerMode = (process.env.RUNNER ?? 'docker').toLowerCase();
export const runAgainstTestCases = runnerMode === 'local' ? local : docker;
export const cleanupStrays = runnerMode === 'local' ? async () => {} : cleanup;