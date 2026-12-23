import { GRACE_MS, PENDING_GRACE_MS } from '../config.js';
import { rooms } from '../state/rooms.js';
import { pushState } from '../services/messaging.js';
import { scheduleCleanup } from '../services/lifecycle.js';
import { removePlayer } from '../services/players.js';

export function registerPresence(socket) {
  socket.on('leave-room', (_payload, ack) => {
    const room = rooms.get(socket.data.roomId);
    const player = room?.players.get(socket.data.playerKey);

    if (player && player.socketId === socket.id) {
      socket.leave(room.id);
      socket.data.roomId = null;
      removePlayer(room, player, room.phase === 'ended' ? 'exited' : 'left the battle');
    }
    if (typeof ack === 'function') ack();
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.roomId);
    const player = room?.players.get(socket.data.playerKey);
    if (!player || player.socketId !== socket.id) return;

    player.online = false;
    pushState(room);

    const grace = player.accepted ? GRACE_MS : PENDING_GRACE_MS;
    player.leaveTimer = setTimeout(() => {
      if (!player.online) removePlayer(room, player, 'disconnected');
    }, grace);
    scheduleCleanup(room);
  });
}