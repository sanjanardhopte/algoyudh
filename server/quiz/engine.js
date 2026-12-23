import Quiz from '../models/Quiz.js';
import QuizResult from '../models/QuizResult.js';
import { emitTo } from '../services/messaging.js';
import { check, revealAnswer } from './judge.js';
import { scoreFor } from './scoring.js';
import { addNotice, leaderboard, pushQuizState } from './snapshot.js';
import { MIN_QUIZ_PLAYERS, qActive, qMembers, quizRooms, removeQuizRoom } from './state.js';
import { recordResult } from '../services/progress.js';

const COUNTDOWN_MS = 5000;
const REVEAL_MS = 5000;
const KEEP_RESULTS_MS = 15 * 60 * 1000;

export function closeQuizRoom(room, title, text) {
  for (const player of room.players.values()) emitTo(player, 'quiz:closed', { title, text });
  removeQuizRoom(room);
}

export function beginQuiz(room) {
  for (const p of [...room.players.values()].filter((x) => !x.accepted)) {
    emitTo(p, 'quiz:closed', { title: 'The quiz started', text: 'The quiz started before you were accepted.' });
    clearTimeout(p.leaveTimer);
    room.players.delete(p.key);
  }

  room.phase = 'countdown';
  room.startAt = Date.now() + COUNTDOWN_MS;
  room.deadline = room.startAt + room.settings.overallMin * 60 * 1000;
  room.goTimer = setTimeout(() => openQuestion(room, 0), COUNTDOWN_MS);

  Quiz.updateOne({ _id: room.quizId }, { $inc: { plays: 1 } }).catch((err) =>
    console.error('plays update failed:', err.message)
  );
  pushQuizState(room);
}

function cancelCountdown(room) {
  clearTimeout(room.goTimer);
  room.phase = 'lobby';
  room.startAt = null;
  room.deadline = null;
  for (const player of room.players.values()) player.ready = false;
}

function openQuestion(room, index) {
  for (const p of qMembers(room)) {
    p.prev = {
      score: p.score, correct: p.correct, incorrect: p.incorrect, unanswered: p.unanswered,
      streak: p.streak, bestStreak: p.bestStreak, answered: p.answered,
      answeredMs: p.answeredMs, correctMs: p.correctMs
    };
  }
  room.phase = 'question';
  room.qIndex = index;
  room.qStartAt = Date.now();
  room.qEndsAt = Math.min(room.qStartAt + room.settings.questionSec * 1000, room.deadline);
  room.answers = new Map();
  room.reveal = null;
  room.qTimer = setTimeout(() => closeQuestion(room), room.qEndsAt - room.qStartAt);
  pushQuizState(room);
}

// the score depends only on server timestamps: question start and answer receipt
export function submitAnswer(room, player, qIndex, answer) {
  if (room.phase !== 'question') return { error: 'no question is open' };
  if (qIndex !== room.qIndex) return { error: 'that question is closed' };
  if (room.answers.has(player.id)) return { error: 'you already answered this question' };

  const now = Date.now();
  if (now > room.qEndsAt) return { error: 'time is up' };

  const correct = check(room.quiz.questions[room.qIndex], answer);
  if (correct === null) return { error: 'invalid answer' };

  const elapsedMs = now - room.qStartAt;
  const points = correct ? scoreFor(elapsedMs) : 0;

  player.answered += 1;
  player.answeredMs += elapsedMs;
  player.score += points;
  if (correct) {
    player.correct += 1;
    player.correctMs += elapsedMs;
    player.streak += 1;
    player.bestStreak = Math.max(player.bestStreak, player.streak);
  } else {
    player.incorrect += 1;
    player.streak = 0;
  }
  
  room.answers.set(player.id, { correct, points, answered: true, ms: elapsedMs, given: answer });
  player.log.push({ q: room.qIndex, answered: true, correct, points, ms: elapsedMs, given: answer });
  return { correct, points, total: player.score };
}

export function closeQuestion(room) {
  if (room.phase !== 'question') return;
  clearTimeout(room.qTimer);
  const question = room.quiz.questions[room.qIndex];

  room.phase = 'reveal';
  room.closed += 1;
  
  const results = {};
  const stats = { correct: 0, wrong: 0, none: 0 };
  for (const p of qActive(room)) {
    const answer = room.answers.get(p.id);
    if (!answer) {
      p.unanswered += 1;
      p.streak = 0;
      p.log.push({ q: room.qIndex, answered: false, correct: false, points: 0, ms: null, given: null });
      stats.none += 1;
    } else if (answer.correct) stats.correct += 1;
    else stats.wrong += 1;
    results[p.id] = { correct: answer?.correct ?? false, points: answer?.points ?? 0, answered: Boolean(answer) };
  }

  room.reveal = { answer: revealAnswer(question), explanation: question.explanation ?? '', results, stats };
  pushQuizState(room);
  room.qTimer = setTimeout(() => advance(room), REVEAL_MS);
}

export function closeIfAllAnswered(room) {
  if (room.phase !== 'question') return;
  const online = qActive(room).filter((p) => p.online);
  if (online.length > 0 && online.every((p) => room.answers.has(p.id))) closeQuestion(room);
}

function advance(room) {
  if (room.phase !== 'reveal') return;
  const next = room.qIndex + 1;
  if (next >= room.quiz.questions.length || Date.now() >= room.deadline) return finish(room);
  openQuestion(room, next);
}

function finish(room) {
  clearTimeout(room.qTimer);
  clearTimeout(room.goTimer);
  room.phase = 'finished';
  room.reveal = null;

  const board = leaderboard(room);
  QuizResult.insertMany(
    board.map((r) => ({
      roomId: room.id,
      quizId: room.quizId,
      quizTitle: room.quiz.title,
      name: r.name,
      rank: r.rank,
      score: r.score,
      correct: r.correct,
      incorrect: r.incorrect,
      unanswered: r.unanswered,
      accuracy: r.accuracy,
      avgMs: r.avgMs ?? 0,
      bestStreak: r.bestStreak,
      players: board.length
    }))
  ).catch((err) => console.error('save quiz results failed:', err.message));

      const byId = new Map(qMembers(room).map((p) => [p.id, p]));
      for (const r of board) {
        recordResult(byId.get(r.id)?.userId, {
            kind: 'quiz',
            roomId: room.id,
            round: 1,
            title: room.quiz.title,
            outcome: r.rank === 1 && r.score > 0 ? 'win' : 'loss',
            rank: r.rank,
            players: board.length,
            score: r.score,
            correct: r.correct,
            total: room.quiz.questions.length
            }).catch((err) => console.error('record result failed:', err.message));
  }
  pushQuizState(room);
  room.cleanup = setTimeout(() => removeQuizRoom(room), KEEP_RESULTS_MS);
  
}

export function removeQuizPlayer(room, player, verb) {
  if (quizRooms.get(room.id) !== room || player.left) return;
  clearTimeout(player.leaveTimer);
  const wasMember = player.accepted;
  const wasHost = room.hostId === player.id;

  if (room.phase === 'lobby') {
    room.players.delete(player.key);
  } else {
    player.left = true;
    player.ready = false;
  }
  player.online = false;
  player.socketId = null;

  const rest = qActive(room);
  if (rest.length === 0) return closeQuizRoom(room, 'Room closed', 'Everyone has left this quiz.');

  if (wasMember) addNotice(room, `${player.name} ${verb}`, 'leave');
  if (wasHost) {
    const next = rest.find((p) => p.online) ?? rest[0];
    room.hostId = next.id;
    addNotice(room, `${next.name} is now the host`, 'info');
  }
  if (room.phase === 'countdown' && rest.filter((p) => p.online).length < MIN_QUIZ_PLAYERS) cancelCountdown(room);

  pushQuizState(room);
  closeIfAllAnswered(room);
}

export function startError(room, player) {
  if (room.phase !== 'lobby') return 'the quiz has already started';
  if (player.id !== room.hostId) return 'only the host can start the quiz';
  const group = qActive(room).filter((p) => p.online);
  if (group.length < MIN_QUIZ_PLAYERS) return 'waiting for players to join';
  if (!group.every((p) => p.id === room.hostId || p.ready)) return 'everyone must be ready first';
  return null;
}