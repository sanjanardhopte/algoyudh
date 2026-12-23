import Problem from '../models/Problem.js';
import Room from '../models/Room.js';
import { COUNTDOWN_MS, DONE, MAX_MATCH_MS } from '../config.js';
import { active, members } from '../state/rooms.js';
import { pushState } from './messaging.js';
import { scheduleCleanup } from './lifecycle.js';
import { recordResult } from './progress.js';

export function finalize(room) {
  if (room.phase !== 'live') return;
  room.phase = 'finished';
  clearTimeout(room.goTimer);
  clearTimeout(room.capTimer);
  clearTimeout(room.endVote?.timer);
  room.endVote = null;
  room.endedMs = Math.max(0, Date.now() - room.startAt);

  const players = members(room);
  const solved = players.filter((p) => p.status === 'solved').sort((a, b) => a.solvedAtMs - b.solvedAtMs);
  const winner = solved[0];
  const outcome = winner ? 'winner' : players.every((p) => p.left) ? 'everyone-left' : 'no-winner';

  room.result = {
    outcome,
    winner: winner?.name ?? null,
    winningTimeMs: winner?.solvedAtMs ?? null
  };

  Room.updateOne(
    { roomId: room.id },
    {
      $set: {
        status: 'finished',
        outcome,
        winner: room.result.winner,
        winningTimeMs: room.result.winningTimeMs,
        results: players.map((p) => ({
          name: p.name,
          status: DONE.has(p.status) || p.status === 'left' ? p.status : 'timeout',
          solvedAtMs: p.solvedAtMs
        }))
      }
    }
  ).catch((err) => console.error('save result failed:', err.message));

  for (const p of players) {
    const place = solved.indexOf(p);
    recordResult(p.userId, {
      kind: 'coding',
      roomId: room.id,
      round: room.round,
      title: room.problem.title,
      outcome: p === winner ? 'win' : 'loss',
      rank: place >= 0 ? place + 1 : solved.length + 1,
      players: players.length,
      solvedMs: p.solvedAtMs
    }).catch((err) => console.error('record result failed:', err.message));
  }

  pushState(room);
  scheduleCleanup(room);
}

export function checkFinalize(room) {
  if (room.phase !== 'live') return;
  if (active(room).every((p) => DONE.has(p.status))) finalize(room);
}

export function goLive(room) {
  if (room.phase !== 'countdown') return;
  room.phase = 'live';
  room.round += 1;
  room.capTimer = setTimeout(() => finalize(room), MAX_MATCH_MS);
  Room.updateOne(
    { roomId: room.id },
    { $set: { status: 'active', problemId: room.problem._id } }
  ).catch((err) => console.error('save room failed:', err.message));
  pushState(room);
}

export function beginCountdown(room, problem) {
  room.problem = problem;
  room.usedProblems.push(problem._id);
  room.result = null;
  room.endedMs = null;
  room.endVote = null;
  for (const p of active(room)) {
    p.status = 'coding';
    p.passed = 0;
    p.total = 0;
    p.attempts = 0;
    p.solvedAtMs = null;
    p.busy = false;
  }
  room.phase = 'countdown';
  room.startAt = Date.now() + COUNTDOWN_MS;
  room.goTimer = setTimeout(() => goLive(room), COUNTDOWN_MS);
  pushState(room);
}

export function cancelCountdown(room) {
  clearTimeout(room.goTimer);
  room.phase = 'lobby';
  room.startAt = null;
  room.problem = null;
  for (const player of room.players.values()) player.ready = false;
}

export async function pickProblem(room) {
  for (const exclude of [room.usedProblems, []]) {
    const [problem] = await Problem.aggregate([
      { $match: { _id: { $nin: exclude } } },
      { $sample: { size: 1 } }
    ]);
    if (problem) return problem;
  }
  return null;
}