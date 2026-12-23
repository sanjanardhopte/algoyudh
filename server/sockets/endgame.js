import { VOTE_MS } from '../config.js';
import { rooms, active } from '../state/rooms.js';
import { addSystem, pushState } from '../services/messaging.js';
import { closeRoom } from '../services/lifecycle.js';
import { cancelVote, resolveVote } from '../services/endgame.js';
import { roomOnlySchema, voteSchema } from '../validators.js';
import { context } from './context.js';

export function registerEndgame(socket) {
  socket.on('end-game', (payload) => {
    const ctx = context(socket, payload, roomOnlySchema);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'finished' || player.id !== room.hostId || room.endVote) return;

    const voters = active(room).filter((p) => p.id !== room.hostId);
    if (voters.length === 0) return closeRoom(room, 'Game ended', 'The host ended the game.');

    const vote = { status: 'open', votes: new Map(), timer: null };
    vote.timer = setTimeout(() => {
      if (room.endVote !== vote || vote.status !== 'open') return;
      vote.status = 'blocked';
      addSystem(room, 'Not everyone answered the end-game request.', 'info');
      pushState(room);
    }, VOTE_MS);
    room.endVote = vote;
    addSystem(room, 'The host wants to end the game. Please vote.', 'info');
    pushState(room);
  });

  socket.on('vote-end', (payload) => {
    const ctx = context(socket, payload, voteSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;
    if (!room.endVote || room.endVote.status !== 'open' || player.id === room.hostId) return;

    room.endVote.votes.set(player.id, data.approve);
    resolveVote(room);
    if (rooms.get(room.id) === room) pushState(room);
  });

  socket.on('cancel-end', (payload) => {
    const ctx = context(socket, payload, roomOnlySchema);
    if (!ctx) return;
    const { room, player } = ctx;
    if (player.id !== room.hostId || !room.endVote) return;
    cancelVote(room);
    pushState(room);
  });

  socket.on('force-end', (payload) => {
    const ctx = context(socket, payload, roomOnlySchema);
    if (!ctx) return;
    const { room, player } = ctx;
    if (player.id !== room.hostId || room.endVote?.status !== 'blocked') return;

    cancelVote(room);
    room.phase = 'ended';
    addSystem(room, 'The host ended the session. Code is read-only. Exit when you are done reviewing.', 'info');
    pushState(room);
  });
}