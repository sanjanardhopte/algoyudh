import { emitTo } from '../services/messaging.js';
import { answerText, givenText, publicQuestion } from './judge.js';
import { MIN_QUIZ_PLAYERS, qActive, qMembers } from './state.js';

// while a question is open, the board shows the standings from before it,
// so nobody can tell from the scores whether an opponent answered correctly
export function leaderboard(room) {
  const rows = qMembers(room).map((p) => {
    const s = room.phase === 'question' && p.prev ? p.prev : p;
    return {
      id: p.id,
      name: p.name,
      online: p.online,
      left: p.left,
      ready: p.ready,
      score: s.score,
      correct: s.correct,
      incorrect: s.incorrect,
      unanswered: s.unanswered,
      accuracy: room.closed ? Math.round((100 * s.correct) / room.closed) : 0,
      avgMs: s.answered ? Math.round(s.answeredMs / s.answered) : null,
      streak: s.streak,
      bestStreak: s.bestStreak,
      correctMs: s.correctMs,
      answered: room.phase === 'question' && room.answers.has(p.id)
    };
  });

  rows.sort((a, b) => b.score - a.score || a.correctMs - b.correctMs || a.name.localeCompare(b.name));
  rows.forEach((row, i) => {
    row.rank = i + 1;
  });
  return rows;
}

export function quizSnapshot(room, viewer) {
  const now = Date.now();
  const base = {
    minPlayers: MIN_QUIZ_PLAYERS,
    phase: room.phase,
    you: viewer.id,
    accepted: viewer.accepted,
    hostId: room.hostId,
    visibility: room.visibility,
    settings: room.settings,
    qIndex: room.qIndex,
    quiz: {
      id: room.quiz.id,
      title: room.quiz.title,
      category: room.quiz.category,
      count: room.quiz.questions.length
    }
  };

  if (!viewer.accepted) {
    return { ...base, code: null, board: [], pending: [], clock: null, overallLeftMs: null, question: null, mine: null, reveal: null };
  }

  let clock = null;
  if (room.phase === 'countdown') clock = { startsInMs: Math.max(0, room.startAt - now) };
  if (room.phase === 'question') {
    clock = {
      msLeft: Math.max(0, room.qEndsAt - now),
      totalMs: room.qEndsAt - room.qStartAt,
      elapsedMs: now - room.qStartAt
    };
  }

  const open = room.phase === 'question' || room.phase === 'reveal';
  const answer = room.answers.get(viewer.id);

  return {
    ...base,
    code: room.code,
    board: leaderboard(room),
    pending:
      viewer.id === room.hostId
        ? [...room.players.values()].filter((p) => !p.accepted).map((p) => ({ id: p.id, name: p.name }))
        : [],
    clock,
    overallLeftMs: open ? Math.max(0, room.deadline - now) : null,
    question: open
      ? publicQuestion(room.quiz.questions[room.qIndex], room.qIndex, room.shuffles[room.qIndex])
      : null,
        mine: open
      ? answer
        ? {
            answered: true,
            correct: answer.correct,
            points: answer.points,
            ms: answer.ms,
            given: givenText(room.quiz.questions[room.qIndex], answer.given)
          }
        : { answered: false }
      : null,
    analysis: room.phase === 'finished' ? quizAnalysis(room, viewer) : null,
    reveal: room.phase === 'reveal' ? room.reveal : null
  };
}

export function pushQuizState(room) {
  for (const player of room.players.values()) emitTo(player, 'quiz:state', quizSnapshot(room, player));
}

export function addNotice(room, text, kind) {
  for (const player of qActive(room)) emitTo(player, 'quiz:notice', { kind, text });
}

export function quizAnalysis(room, viewer) {
  const asked = room.quiz.questions.slice(0, room.closed);
  const rows = asked.map((q, i) => {
    const entry = viewer.log.find((l) => l.q === i);
    return {
      index: i,
      type: q.type,
      prompt: q.prompt,
      code: q.code || '',
      yourAnswer: entry?.answered ? givenText(q, entry.given) : null,
      correctAnswer: answerText(q),
      status: !entry?.answered ? 'none' : entry.correct ? 'correct' : 'wrong',
      points: entry?.points ?? 0,
      ms: entry?.ms ?? null,
      explanation: q.explanation ?? ''
    };
  });
  const players = qMembers(room).map((p) => ({
    id: p.id,
    perQuestion: asked.map((_, i) => p.log.find((l) => l.q === i)?.points ?? 0)
  }));
  return { rows, players, totalMs: rows.reduce((sum, r) => sum + (r.ms ?? 0), 0) };
}