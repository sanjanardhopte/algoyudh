import { members } from '../state/rooms.js';
import { analyzeCode } from '../analyzer.js';

function pickBest(list) {
  return (
    list.find((s) => s.passedAll) ??
    [...list].sort((a, b) => b.passedCount - a.passedCount || a.totalTimeMs - b.totalTimeMs)[0] ??
    null
  );
}

export function individualAnalysis(room, player, subs) {
  const mine = subs.filter((s) => s.playerId === player.id);
  const best = pickBest(mine);
  return {
    problemTitle: room.problem?.title ?? '',
    best: best && {
      language: best.language,
      code: best.code,
      passedAll: best.passedAll,
      passedCount: best.passedCount,
      totalCount: best.totalCount,
      totalTimeMs: best.totalTimeMs,
      maxMemoryKb: best.maxMemoryKb,
      elapsedMs: best.elapsedMs
    },
    analysis: best ? analyzeCode(best.language, best.code) : null,
    history: mine.map((s) => ({
      atMs: s.elapsedMs,
      language: s.language,
      passedCount: s.passedCount,
      totalCount: s.totalCount,
      totalTimeMs: s.totalTimeMs
    }))
  };
}

export function leaderboardAnalysis(room, subs) {
  const rows = members(room).map((p) => {
    const mine = subs.filter((s) => s.playerId === p.id);
    const best = pickBest(mine);
    const complexity = best ? analyzeCode(best.language, best.code).complexity : null;
    return {
      name: p.name,
      status: p.status,
      left: p.left,
      solved: p.status === 'solved',
      solvedAtMs: p.solvedAtMs,
      attempts: mine.length,
      passedCount: best?.passedCount ?? 0,
      totalCount: best?.totalCount ?? room.problem.testCases.length,
      language: best?.language ?? null,
      runtimeMs: best?.totalTimeMs ?? null,
      memoryKb: best?.maxMemoryKb || null,
      time: complexity?.time ?? null,
      space: complexity?.space ?? null
    };
  });

  rows.sort((a, b) => {
    if (a.solved && b.solved) return a.solvedAtMs - b.solvedAtMs;
    if (a.solved) return -1;
    if (b.solved) return 1;
    return b.passedCount - a.passedCount || a.name.localeCompare(b.name);
  });

  const order = [...subs]
    .sort((a, b) => a.elapsedMs - b.elapsedMs)
    .map((s) => ({
      name: s.playerName,
      atMs: s.elapsedMs,
      passedCount: s.passedCount,
      totalCount: s.totalCount,
      ok: s.passedAll
    }));

  return {
    problemTitle: room.problem.title,
    outcome: room.result?.outcome ?? null,
    winner: room.result?.winner ?? null,
    winningTimeMs: room.result?.winningTimeMs ?? null,
    rows,
    order
  };
}