import test from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_SECRET ??= 'x'.repeat(40);
const { hashPassword, verifyPassword } = await import('./password.js');
const { signAccess, verifyAccess } = await import('./tokens.js');
const { unlocked } = await import('../services/achievements.js');

test('passwords verify only with the right value', async () => {
  const hash = await hashPassword('correct horse');
  assert.equal(await verifyPassword('correct horse', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});

test('access tokens round-trip and reject tampering', () => {
  const token = signAccess({ _id: 'abc123', username: 'bob', avatar: '🦊' });
  assert.deepEqual(verifyAccess(token), { id: 'abc123', username: 'bob', avatar: '🦊' });
  assert.equal(verifyAccess(token.slice(0, -2) + 'xx'), null);
});

test('achievements unlock from real results', () => {
  const user = {
    stats: { coding: { played: 1, wins: 1 }, quiz: { played: 0, wins: 0 } },
    bestCodingStreak: 1
  };
  const keys = unlocked(user, { kind: 'coding', outcome: 'win', solvedMs: 45000 });
  assert.ok(keys.includes('first_game') && keys.includes('first_win') && keys.includes('fastest_solver'));
  assert.ok(!keys.includes('quiz_master'));
});