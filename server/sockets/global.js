import { z } from 'zod';
import ChatMessage from '../models/ChatMessage.js';
import { getIo } from '../services/io.js';

const ROOM = 'global-chat';
const sendSchema = z.strictObject({ text: z.string().trim().min(1).max(300) });

const view = (m) => ({
  id: String(m._id),
  userId: m.userId,
  username: m.username,
  avatar: m.avatar,
  text: m.text,
  at: new Date(m.createdAt).getTime()
});
const online = () => getIo().sockets.adapter.rooms.get(ROOM)?.size ?? 0;

export function registerGlobal(socket) {
  socket.on('global:join', async (_payload, ack) => {
    try {
      socket.join(ROOM);
      const history = await ChatMessage.find().sort({ createdAt: -1 }).limit(50).lean();
      if (typeof ack === 'function') ack({ history: history.reverse().map(view), online: online() });
      getIo().to(ROOM).emit('global:online', online());
    } catch (err) {
      console.error('global join error:', err);
    }
  });

  socket.on('global:send', async (payload) => {
    try {
      const user = socket.data.user;
      const parsed = sendSchema.safeParse(payload);
      if (!user || !parsed.success || !socket.rooms.has(ROOM)) return;
      if (Date.now() - (socket.data.lastGlobal ?? 0) < 800) return;
      socket.data.lastGlobal = Date.now();

      const doc = await ChatMessage.create({
        userId: user.id,
        username: user.username,
        avatar: user.avatar,
        text: parsed.data.text
      });
      getIo().to(ROOM).emit('global:message', view(doc));
    } catch (err) {
      console.error('global send error:', err);
    }
  });

  socket.on('disconnect', () => getIo().to(ROOM).emit('global:online', online()));
}