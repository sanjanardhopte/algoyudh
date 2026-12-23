import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createQuizRoom, newQuizPlayer, removeQuizRoom } from './state.js';
import { closeQuestion, startError, submitAnswer } from './engine.js';
import { leaderboard, quizAnalysis, quizSnapshot } from './snapshot.js';

mongoose.set('bufferCommands', false);

const quiz = {
  _id: '64b000000000000000000001',
  title: 'Test',
  category: 'Python',
  questions: [
    { type: 'mcq', prompt: 'p', options: ['a', 'b', 'c', 'd'], answerIndex: 1, explanation: 'e' },
    { type: 'output', prompt: 'p', answers: ['4'], explanation: 'e' },
    { type: 'order', prompt: 'p', items: ['x', 'y', 'z'], explanation: 'e' }
  ]
};

const created = [];
after(() => created.forEach(removeQuizRoom));

function setup(index = 0, agoMs = 6000) {
  const room = createQuizRoom(quiz, 'private');
  created.push(room);
  const a = newQuizPlayer({ key: 'a', name: 'A', accepted: true });
  const b = newQuizPlayer({ key: 'b', name: 'B', accepted: true });
  room.players.set('a', a);
  room.players.set('b', b);
  room.hostId = a.id;
  room.phase = 'question';
  room.qIndex = index;
  room.qStartAt = Date.now() - agoMs;
  room.qEndsAt = Date.now() + 20000;
  room.deadline = Date.now() + 600000;
  return { room, a, b };
}

test('a correct answer after 6 seconds scores exactly 940', () => {
  const { room, a } = setup();
  const result = submitAnswer(room, a, 0, 1);
  assert.equal(result.correct, true);
  assert.equal(result.points, 940);
  assert.equal(a.score, 940);
});

test('a wrong answer scores zero and resets the streak', () => {
  const { room, a } = setup();
  a.streak = 3;
  const result = submitAnswer(room, a, 0, 2);
  assert.equal(result.points, 0);
  assert.equal(a.streak, 0);
  assert.equal(a.incorrect, 1);
});

test('only one answer per question', () => {
  const { room, a } = setup();
  submitAnswer(room, a, 0, 1);
  assert.match(submitAnswer(room, a, 0, 1).error, /already/);
  assert.equal(a.score, 940);
});

test('late, stale and malformed answers are rejected', () => {
  const { room, a } = setup();
  assert.match(submitAnswer(room, a, 5, 1).error, /closed/);
  assert.match(submitAnswer(room, a, 0, 9).error, /invalid/);
  assert.match(submitAnswer(room, a, 0, 'x').error, /invalid/);
  room.qEndsAt = Date.now() - 1;
  assert.match(submitAnswer(room, a, 0, 1).error, /time is up/);
  assert.equal(a.score, 0);
});

test('text answers ignore extra whitespace', () => {
  const { room, a } = setup(1);
  assert.equal(submitAnswer(room, a, 1, '  4 ').correct, true);
});

test('order answers must be the exact sequence', () => {
  const first = setup(2);
  assert.equal(submitAnswer(first.room, first.a, 2, [0, 1, 2]).correct, true);
  const second = setup(2);
  assert.equal(submitAnswer(second.room, second.a, 2, [1, 0, 2]).correct, false);
  assert.match(submitAnswer(second.room, second.b, 2, [0, 0, 2]).error, /invalid/);
});

test('unanswered questions score zero', () => {
  const { room, a, b } = setup();
  submitAnswer(room, a, 0, 1);
  b.streak = 2;
  closeQuestion(room);
  assert.equal(b.score, 0);
  assert.equal(b.unanswered, 1);
  assert.equal(b.streak, 0);
  assert.equal(room.reveal.results[b.id].points, 0);
});

test('ties are broken by total response time on correct answers', () => {
  const { room, a, b } = setup();
  room.phase = 'reveal';
  a.score = b.score = 1000;
  a.correctMs = 9000;
  b.correctMs = 4000;
  assert.equal(leaderboard(room)[0].name, 'B');
});

test('answers are never sent to players during a question', () => {
  const { room, a } = setup();
  const snap = quizSnapshot(room, a);
  assert.equal(snap.reveal, null);
  assert.equal('answerIndex' in snap.question, false);
  assert.equal('answers' in snap.question, false);
});

test('start rules: host only, no duplicates, readiness', () => {
  const { room, a, b } = setup();
  room.phase = 'lobby';
  a.online = true;
  b.online = true;
  assert.match(startError(room, b), /only the host/);
  assert.match(startError(room, a), /ready/);
  b.ready = true;
  assert.equal(startError(room, a), null);
  room.phase = 'countdown';
  assert.match(startError(room, a), /already started/);
});

test('a host alone can start the quiz', () => {
  const { room, a, b } = setup();
  room.phase = 'lobby';
  a.online = true;
  room.players.delete('b');
  assert.equal(startError(room, a), null);
});

test('analysis records answers and the reveal leaks nothing', () => {
  const { room, a, b } = setup();
  submitAnswer(room, a, 0, 1);
  closeQuestion(room);
  assert.equal('given' in room.reveal.results[a.id], false);
  assert.deepEqual(room.reveal.stats, { correct: 1, wrong: 0, none: 1 });

  const mine = quizAnalysis(room, a).rows[0];
  assert.equal(mine.status, 'correct');
  assert.equal(mine.points, 940);
  assert.equal(mine.yourAnswer, 'b');
  assert.equal(quizAnalysis(room, b).rows[0].status, 'none');
});