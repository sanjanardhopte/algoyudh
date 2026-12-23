import { GRACE_MS, PENDING_GRACE_MS } from '../config.js';
import { emitTo } from '../services/messaging.js';
import { beginQuiz, closeIfAllAnswered, removeQuizPlayer, submitAnswer, startError} from '../quiz/engine.js';
import { addNotice, pushQuizState } from '../quiz/snapshot.js';
import { QUIZ_MAX_PLAYERS, newQuizPlayer, qActive, qHost, quizRooms } from '../quiz/state.js';
import {
  qAnswerSchema, qJoinSchema, qReadySchema, qRespondSchema, qRoomSchema, qSettingsSchema
} from '../quiz/validators.js';

const safe = (name, fn) => async (...args) => {
  try {
    await fn(...args);
  } catch (err) {
    console.error(`quiz ${name} error:`, err);
  }
};

function ctxOf(socket, payload, schema, requireAccepted = true) {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return null;
  const room = quizRooms.get(parsed.data.roomId);
  if (!room || socket.data.quizRoomId !== room.id) return null;
  const player = room.players.get(socket.data.quizKey);
  if (!player || player.left || player.socketId !== socket.id) return null;
  if (requireAccepted && !player.accepted) return null;
  return { room, player, data: parsed.data };
}

export function registerQuiz(socket) {
  const fatal = (message) => socket.emit('quiz:fatal', { message });
  const error = (message) => socket.emit('quiz:error', { message });

  socket.on('quiz:join', safe('join', (payload) => {
    const parsed = qJoinSchema.safeParse(payload);
    if (!parsed.success) return fatal('invalid join request');
    const user = socket.data.user;
    if (!user) return fatal('please log in to play');
    const { roomId } = parsed.data;
    const playerKey = user.id;
    const playerName = user.username;

    const room = quizRooms.get(roomId);
    if (!room) return fatal('this quiz room no longer exists');

    let player = room.players.get(playerKey);
    if (player) {
      if (player.left) return fatal('you left this quiz');
      clearTimeout(player.leaveTimer);
      player.online = true;
      player.socketId = socket.id;
    } else {
      if (room.phase !== 'lobby') return fatal('this quiz has already started');
      if (qActive(room).length >= QUIZ_MAX_PLAYERS || room.players.size >= 8) return fatal('this room is full');
      const taken = [...room.players.values()].some((p) => p.name.toLowerCase() === playerName.toLowerCase());
      if (taken) return fatal('that name is already taken in this room');

      const first = !room.hostId;
      player = newQuizPlayer({ key: playerKey, name: playerName, socketId: socket.id, accepted: first, userId: user.id });
      room.players.set(playerKey, player);
      if (first) {
        room.hostId = player.id;
        clearTimeout(room.expire);
      } else {
        const host = qHost(room);
        if (host) emitTo(host, 'quiz:notice', { kind: 'join', text: `${playerName} wants to join` });
      }
    }

    socket.data.quizRoomId = roomId;
    socket.data.quizKey = playerKey;
    pushQuizState(room);
  }));

  socket.on('quiz:respond', safe('respond', (payload) => {
    const ctx = ctxOf(socket, payload, qRespondSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;
    if (room.phase !== 'lobby' || player.id !== room.hostId) return;

    const target = [...room.players.values()].find((p) => p.id === data.playerId && !p.accepted);
    if (!target) return;

    if (!data.accept) {
      emitTo(target, 'quiz:declined', {});
      clearTimeout(target.leaveTimer);
      room.players.delete(target.key);
      return pushQuizState(room);
    }
    if (qActive(room).length >= QUIZ_MAX_PLAYERS) return error('the room is full (4 players)');

    target.accepted = true;
    addNotice(room, `${target.name} joined`, 'join');
    pushQuizState(room);
  }));

  socket.on('quiz:ready', safe('ready', (payload) => {
    const ctx = ctxOf(socket, payload, qReadySchema);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    ctx.player.ready = ctx.data.ready;
    pushQuizState(ctx.room);
  }));

  socket.on('quiz:settings', safe('settings', (payload) => {
    const ctx = ctxOf(socket, payload, qSettingsSchema);
    if (!ctx || ctx.room.phase !== 'lobby' || ctx.player.id !== ctx.room.hostId) return;
    ctx.room.settings = { overallMin: ctx.data.overallMin, questionSec: ctx.data.questionSec };
    pushQuizState(ctx.room);
  }));

  socket.on('quiz:start', safe('start', (payload) => {
    const ctx = ctxOf(socket, payload, qRoomSchema);
    if (!ctx) return;
    const problem = startError(ctx.room, ctx.player);
    if (problem) return error(problem);
    beginQuiz(ctx.room);
  }));

  socket.on('quiz:answer', safe('answer', (payload) => {
    const ctx = ctxOf(socket, payload, qAnswerSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;

    const result = submitAnswer(room, player, data.qIndex, data.answer);
    if (result.error) return error(result.error);

    emitTo(player, 'quiz:answer-result', result);
    pushQuizState(room);
    closeIfAllAnswered(room);
  }));

  socket.on('quiz:leave', (payload, ack) => {
    try {
      const ctx = ctxOf(socket, payload, qRoomSchema, false);
      if (ctx) {
        const { room, player } = ctx;
        socket.data.quizRoomId = null;
        removeQuizPlayer(room, player, room.phase === 'finished' ? 'exited' : 'left the quiz');
      }
    } catch (err) {
      console.error('quiz leave error:', err);
    }
    if (typeof ack === 'function') ack();
  });

  socket.on('disconnect', () => {
    const room = quizRooms.get(socket.data.quizRoomId);
    const player = room?.players.get(socket.data.quizKey);
    if (!player || player.socketId !== socket.id) return;

    player.online = false;
    pushQuizState(room);
    player.leaveTimer = setTimeout(
      () => {
        if (!player.online) removeQuizPlayer(room, player, 'disconnected');
      },
      player.accepted ? GRACE_MS : PENDING_GRACE_MS
    );
    closeIfAllAnswered(room);
  });
}