import { active, members } from '../state/rooms.js';

export function publicProblem(problem) {
  return {
    title: problem.title,
    difficulty: problem.difficulty,
    description: problem.description,
    sampleInput: problem.sampleInput,
    sampleOutput: problem.sampleOutput,
    topic: problem.topic ?? '',
    inputFormat: problem.inputFormat ?? '',
    outputFormat: problem.outputFormat ?? '',
    constraints: problem.constraints ?? '',
    samples: problem.testCases
      .filter((t) => !t.isHidden)
      .map((t) => ({ input: t.input, expected: t.expectedOutput }))
  };
}

function publicPlayer(p) {
  return {
    id: p.id,
    name: p.name,
    online: p.online,
    accepted: p.accepted,
    left: p.left,
    ready: p.ready,
    status: p.status,
    passed: p.passed,
    total: p.total,
    attempts: p.attempts,
    solvedAtMs: p.solvedAtMs
  };
}

function voteView(room, viewer) {
  if (!room.endVote) return null;
  const voters = active(room).filter((p) => p.id !== room.hostId);
  const votes = room.endVote.votes;
  return {
    status: room.endVote.status,
    total: voters.length,
    approved: voters.filter((p) => votes.get(p.id) === true).length,
    declined: voters.filter((p) => votes.get(p.id) === false).length,
    myVote: votes.get(viewer.id) ?? null
  };
}

export function snapshot(room, viewer) {
  const base = {
    phase: room.phase,
    round: room.round,
    you: viewer.id,
    accepted: viewer.accepted,
    hostId: room.hostId
  };
  if (!viewer.accepted) {
    return { ...base, players: [], clock: null, problem: null, result: null, vote: null };
  }

  const diff = room.startAt ? Date.now() - room.startAt : null;
  let clock = null;
  if (room.phase === 'finished' || room.phase === 'ended') clock = { frozenMs: room.endedMs };
  else if (diff !== null) clock = { startsInMs: Math.max(0, -diff), elapsedMs: Math.max(0, diff) };

  const visible = viewer.id === room.hostId ? [...room.players.values()] : members(room);
  const showProblem = room.problem && ['live', 'finished', 'ended'].includes(room.phase);

  return {
    ...base,
    code: room.code,
    visibility: room.visibility,
    players: visible.map(publicPlayer),
    clock,
    problem: showProblem ? publicProblem(room.problem) : null,
    result: room.result,
    vote: voteView(room, viewer)
  };
}