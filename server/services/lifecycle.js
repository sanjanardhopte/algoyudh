import { CLEANUP_MS } from '../config.js';
import { rooms, anyOnline } from '../state/rooms.js';
import { emitTo } from './messaging.js';

export function clearTimers(room) {
  clearTimeout(room.goTimer);
  clearTimeout(room.capTimer);
  clearTimeout(room.cleanup);
  clearTimeout(room.endVote?.timer);
  for (const player of room.players.values()) clearTimeout(player.leaveTimer);
}

export function closeRoom(room, title, text) {
  for (const player of room.players.values()) emitTo(player, 'closed', { title, text });
  clearTimers(room);
  rooms.delete(room.id);
}

export function scheduleCleanup(room) {
  if (anyOnline(room)) return;
  clearTimeout(room.cleanup);
  room.cleanup = setTimeout(() => {
    if (anyOnline(room)) return;
    clearTimers(room);
    rooms.delete(room.id);
  }, CLEANUP_MS);
}