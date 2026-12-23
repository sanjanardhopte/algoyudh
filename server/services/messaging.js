import crypto from 'node:crypto';
import { getIo } from './io.js';
import { active, canSee } from '../state/rooms.js';
import { snapshot } from './snapshot.js';

export function emitTo(player, event, data) {
  if (player.online && player.socketId) getIo().to(player.socketId).emit(event, data);
}

export function pushState(room) {
  for (const player of room.players.values()) emitTo(player, 'state', snapshot(room, player));
}

export function sendMessage(room, message) {
  for (const player of active(room)) {
    if (canSee(message, player)) emitTo(player, 'chat', message);
  }
}

export function addSystem(room, text, kind) {
  const message = {
    id: crypto.randomUUID(),
    system: true,
    from: '',
    fromId: null,
    to: null,
    toId: null,
    text,
    at: Date.now(),
    reactions: {}
  };
  room.messages.push(message);
  if (room.messages.length > 100) room.messages.shift();
  sendMessage(room, message);
  for (const player of active(room)) emitTo(player, 'notice', { kind, text });
}