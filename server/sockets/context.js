import { rooms } from '../state/rooms.js';
import { submitCodeSchema } from '../validators.js';

export const failure = (message) => ({
  passedAll: false,
  compileError: message,
  results: [],
  totalTimeMs: 0
});

export const fatal = (socket, message) => socket.emit('room-error', { message, fatal: true });

export function context(socket, payload, schema) {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return null;
  const { roomId } = parsed.data;
  if (socket.data.roomId !== roomId) return null;

  const room = rooms.get(roomId);
  const player = room?.players.get(socket.data.playerKey);
  if (!player || !player.accepted || player.left || player.socketId !== socket.id) return null;
  return { room, player, data: parsed.data };
}

export function prepareRun(socket, payload, cooldownKey, cooldownMs) {
  const ctx = context(socket, payload, submitCodeSchema);
  if (!ctx) {
    socket.emit('submission-result', failure('invalid submission'));
    return null;
  }
  const { room, player } = ctx;

  const reject = (message) => {
    socket.emit('room-error', { message });
    return null;
  };
  if (room.phase !== 'live') return reject('the race is not live');
  if (player.busy) return reject('a run is already in progress');
  if (player.status !== 'coding') return reject('you are finished with this round');
  if (Date.now() - (player[cooldownKey] ?? 0) < cooldownMs) {
    socket.emit('submission-result', failure('slow down a little'));
    return null;
  }

  player[cooldownKey] = Date.now();
  player.busy = true;
  return ctx;
}