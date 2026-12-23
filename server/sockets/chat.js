import crypto from 'node:crypto';
import { CHAT_COOLDOWN_MS } from '../config.js';
import { active, canSee } from '../state/rooms.js';
import { emitTo, sendMessage } from '../services/messaging.js';
import { chatSchema, reactSchema } from '../validators.js';
import { context } from './context.js';

export function registerChat(socket) {
  socket.on('chat', (payload) => {
    const ctx = context(socket, payload, chatSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;

    if (Date.now() - (player.lastChat ?? 0) < CHAT_COOLDOWN_MS) return;
    player.lastChat = Date.now();

    let target = null;
    if (data.to) {
      target = active(room).find((p) => p.id === data.to);
      if (!target || target.id === player.id) return;
    }

    const message = {
      id: crypto.randomUUID(),
      from: player.name,
      fromId: player.id,
      to: target?.name ?? null,
      toId: target?.id ?? null,
      text: data.text,
      at: Date.now(),
      reactions: {}
    };
    room.messages.push(message);
    if (room.messages.length > 100) room.messages.shift();
    sendMessage(room, message);
  });

  socket.on('react', (payload) => {
    const ctx = context(socket, payload, reactSchema);
    if (!ctx) return;
    const { room, player, data } = ctx;

    const message = room.messages.find((m) => m.id === data.messageId);
    if (!message || message.system || !canSee(message, player)) return;

    const ids = message.reactions[data.emoji] ?? [];
    message.reactions[data.emoji] = ids.includes(player.id)
      ? ids.filter((id) => id !== player.id)
      : [...ids, player.id];

    for (const p of active(room)) {
      if (canSee(message, p)) {
        emitTo(p, 'reaction', { messageId: message.id, reactions: message.reactions });
      }
    }
  });
}