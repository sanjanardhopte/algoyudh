import crypto from 'node:crypto';

export const QUIZ_MAX_PLAYERS = 4;
export const MIN_QUIZ_PLAYERS = 1;
export const quizRooms = new Map();
export const codes = new Map();

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMPTY_ROOM_MS = 10 * 60 * 1000;

function makeCode() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 6; i++) code += ALPHABET[crypto.randomInt(ALPHABET.length)];
    if (!codes.has(code)) return code;
  }
}

function shuffledIds(count) {
  const ids = [...Array(count).keys()];
  do {
    for (let i = count - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  } while (count > 1 && ids.every((id, i) => id === i));
  return ids;
}

export function removeQuizRoom(room) {
  clearTimeout(room.goTimer);
  clearTimeout(room.qTimer);
  clearTimeout(room.cleanup);
  clearTimeout(room.expire);
  for (const player of room.players.values()) clearTimeout(player.leaveTimer);
  quizRooms.delete(room.id);
  codes.delete(room.code);
}

export function createQuizRoom(quiz, visibility) {
  const room = {
    id: crypto.randomUUID(),
    code: makeCode(),
    visibility,
    quizId: quiz._id,
    quiz: {
      id: String(quiz._id),
      title: quiz.title,
      category: quiz.category,
      questions: quiz.questions
    },
    shuffles: quiz.questions.map((q) => (q.type === 'order' ? shuffledIds(q.items.length) : null)),
    hostId: null,
    players: new Map(),
    phase: 'lobby',
    settings: { overallMin: 10, questionSec: 20 },
    startAt: null,
    deadline: null,
    qIndex: -1,
    qStartAt: null,
    qEndsAt: null,
    answers: new Map(),
    reveal: null,
    closed: 0,
    goTimer: null,
    qTimer: null,
    cleanup: null,
    expire: null
  };

  room.expire = setTimeout(() => {
    if (!room.hostId) removeQuizRoom(room);
  }, EMPTY_ROOM_MS);
  room.expire.unref?.();

  quizRooms.set(room.id, room);
  codes.set(room.code, room.id);
  return room;
}

export function newQuizPlayer({ key, name, socketId = null, accepted = false, userId = null }) {
  return {
    id: crypto.randomUUID(),
    key,
    userId,
    name,
    accepted,
    left: false,
    ready: false,
    online: Boolean(socketId),
    socketId,
    leaveTimer: null,
    score: 0,
    correct: 0,
    incorrect: 0,
    unanswered: 0,
    answered: 0,
    answeredMs: 0,
    correctMs: 0,
    streak: 0,
    bestStreak: 0,
    log: [],
    prev: null
  };
}

export const qMembers = (room) => [...room.players.values()].filter((p) => p.accepted);
export const qActive = (room) => qMembers(room).filter((p) => !p.left);
export const qHost = (room) => [...room.players.values()].find((p) => p.id === room.hostId);