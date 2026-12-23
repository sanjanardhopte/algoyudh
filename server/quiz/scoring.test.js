import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreFor } from './scoring.js';

test('scoring follows 1000 - 10 x seconds', () => {
  const cases = [[1000, 990], [3000, 970], [6000, 940], [6900, 940], [10000, 900], [20000, 800], [30000, 700], [60000, 400], [100000, 0], [150000, 0]];
  for (const [ms, points] of cases) assert.equal(scoreFor(ms), points, `${ms} ms`);
});