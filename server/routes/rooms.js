import crypto from 'node:crypto';
import { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import Room from '../models/Room.js';
import { MAX_PLAYERS, MAX_ROOMS } from '../config.js';
import { requireAuth } from '../auth/middleware.js';
import { rooms, active, hostOf } from '../state/rooms.js';
import { randomCode } from '../utils/code.js';
import { createRoomSchema, roomOnlySchema } from '../validators.js';

const router = Router();
const createLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip)
});
const codeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20 });

router.post('/', requireAuth, createLimiter, async (req, res) => {
  const parsed = createRoomSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'invalid request' });
  if (rooms.size >= MAX_ROOMS) return res.status(503).json({ error: 'server is busy, try again soon' });

  const visibility = parsed.data.visibility ?? 'private';
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const roomId = crypto.randomUUID();
      const code = randomCode();
      await Room.create({ roomId, code, visibility });
      return res.status(201).json({ roomId, code });
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  res.status(500).json({ error: 'failed to create room' });
});

router.get('/live', (req, res) => {
  const list = [];
  for (const room of rooms.values()) {
    const host = hostOf(room);
    const count = active(room).length;
    if (room.visibility !== 'public' || room.phase !== 'lobby' || !host || count >= MAX_PLAYERS) continue;
    list.push({
      roomId: room.id,
      title: `${host.name}'s race`,
      host: host.name,
      players: count,
      slots: MAX_PLAYERS - count
    });
  }
  res.json(list);
});

router.get('/code/:code', requireAuth, codeLimiter, async (req, res) => {
  const code = req.params.code.toUpperCase();
  const doc = /^[A-Z0-9]{6}$/.test(code) ? await Room.findOne({ code, status: 'waiting' }).lean() : null;
  const live = doc && rooms.get(doc.roomId);
  if (!doc || (live && live.phase !== 'lobby')) {
    return res.status(404).json({ error: 'room not found or already started' });
  }
  res.json({ roomId: doc.roomId });
});

router.get('/:roomId', async (req, res) => {
  const parsed = roomOnlySchema.safeParse({ roomId: req.params.roomId });
  if (!parsed.success) return res.status(404).json({ error: 'room not found' });

  const room = await Room.findOne({ roomId: parsed.data.roomId }).lean();
  if (!room) return res.status(404).json({ error: 'room not found' });
  res.json({ roomId: room.roomId, status: room.status });
});

export default router;
