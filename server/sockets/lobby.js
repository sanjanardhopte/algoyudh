import crypto from 'node:crypto';
import Room from '../models/Room.js';
import { MAX_ENTRIES, MAX_PLAYERS, MAX_ROOMS } from '../config.js';
import { rooms, newRoom, active, canSee, hostOf } from '../state/rooms.js';
import { addSystem, emitTo, pushState } from '../services/messaging.js';
import { beginCountdown, pickProblem } from '../services/match.js';
import { joinRoomSchema, readySchema, respondSchema, roomOnlySchema } from '../validators.js';
import { context, fatal } from './context.js';

export function registerLobby(socket) {
  socket.on('join-room', async (payload) => {
    try {
      const parsed = joinRoomSchema.safeParse(payload);
      if (!parsed.success) return fatal(socket, 'invalid join request');

      const user = socket.data.user;
      if (!user) return fatal(socket, 'please log in to play');
      const { roomId } = parsed.data;
      const playerKey = user.id;
      const playerName = user.username;

      let visibility = 'private';
      let code = null;
      if (!rooms.has(roomId)) {
        if (rooms.size >= MAX_ROOMS) return fatal(socket, 'server is busy, try again soon');
        const doc = await Room.findOne({ roomId }).lean();
        if (!doc) return fatal(socket, 'room not found');
        if (doc.status !== 'waiting') return fatal(socket, 'this match has already started or ended');
        visibility = doc.visibility ?? 'private';
        code = doc.code ?? null;
      }
      if (!socket.connected) return;

      const room = rooms.get(roomId) ?? newRoom(roomId, visibility, code);
      rooms.set(roomId, room);
      clearTimeout(room.cleanup);

      let player = room.players.get(playerKey);
      if (player) {
        if (player.left) return fatal(socket, 'you left this room');
        clearTimeout(player.leaveTimer);
        player.online = true;
        player.socketId = socket.id;
      } else {
        if (room.phase !== 'lobby') return fatal(socket, 'the race has already started');
        if (active(room).length >= MAX_PLAYERS) return fatal(socket, 'this room is full');
        if (room.players.size >= MAX_ENTRIES) return fatal(socket, 'this room is full');

        player = {
          id: crypto.randomUUID(),
          key: playerKey,
          userId: user.id,
          name: playerName,
          accepted: !room.hostId,
          left: false,
          ready: false,
          status: 'coding',
          passed: 0,
          total: 0,
          attempts: 0,
          solvedAtMs: null,
          busy: false,
          online: true,
          socketId: socket.id,
          leaveTimer: null
        };
        room.players.set(playerKey, player);
        if (!room.hostId) room.hostId = player.id;

        if (!player.accepted) {
          const host = hostOf(room);
          if (host) emitTo(host, 'notice', { kind: 'join', text: `${playerName} wants to join` });
        }
      }

      socket.data.roomId = roomId;
      socket.data.playerKey = playerKey;

      pushState(room);
      if (player.accepted) {
        emitTo(player, 'chat-history', room.messages.filter((m) => canSee(m, player)));
      }
    } catch (err) {
      console.error('join-room error:', err);
      fatal(socket, 'could not join room');
    }
  });

  socket.on('respond-join', (payload) => {
    const ctx = context(socket, payload, respondSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;
    if (room.phase !== 'lobby' || player.id !== room.hostId) return;

    const target = [...room.players.values()].find((p) => p.id === data.playerId && !p.accepted);
    if (!target) return;

    if (!data.accept) {
      emitTo(target, 'declined', {});
      clearTimeout(target.leaveTimer);
      room.players.delete(target.key);
      return pushState(room);
    }
    if (active(room).length >= MAX_PLAYERS) {
      return emitTo(player, 'room-error', { message: 'the room is full (4 players)' });
    }

    target.accepted = true;
    addSystem(room, `${target.name} joined`, 'join');
    pushState(room);
    emitTo(target, 'chat-history', room.messages.filter((m) => canSee(m, target)));
  });

  socket.on('set-ready', (payload) => {
    const ctx = context(socket, payload, readySchema);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    ctx.player.ready = ctx.data.ready;
    pushState(ctx.room);
  });

  socket.on('start-race', async (payload) => {
    try {
      const ctx = context(socket, payload, roomOnlySchema);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.phase !== 'lobby' || player.id !== room.hostId) return;

      const group = active(room).filter((p) => p.online);
      if (group.length < 2) {
        return socket.emit('room-error', { message: 'you need at least 2 players' });
      }
      if (!group.every((p) => p.id === room.hostId || p.ready)) {
        return socket.emit('room-error', { message: 'everyone must be ready first' });
      }

      const problem = await pickProblem(room);
      if (!problem) return socket.emit('room-error', { message: 'no problems available' });
      if (room.phase !== 'lobby') return;

      for (const p of [...room.players.values()].filter((x) => !x.accepted)) {
        emitTo(p, 'closed', {
          title: 'The race started',
          text: 'The race started before you were accepted.'
        });
        clearTimeout(p.leaveTimer);
        room.players.delete(p.key);
      }

      beginCountdown(room, problem);
    } catch (err) {
      console.error('start-race error:', err);
      socket.emit('room-error', { message: 'could not start the race' });
    }
  });
}