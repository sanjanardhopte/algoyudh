import { Router } from 'express';
import { rateLimit, ipKeyGenerator} from 'express-rate-limit';
import Quiz from '../models/Quiz.js';
import QuizResult from '../models/QuizResult.js';
import { MAX_ROOMS } from '../config.js';
import { QUIZ_MAX_PLAYERS, codes, createQuizRoom, qActive, qHost, quizRooms } from '../quiz/state.js';
import { quizCreateSchema } from '../quiz/validators.js';
import { requireAuth } from '../auth/middleware.js';

const router = Router();
const createLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip)
});
const codeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20 });

router.get('/library', async (req, res) => {
  try {
    res.json(await Quiz.find({}, { questions: 0 }).sort({ title: 1 }).lean());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed to load quizzes' });
  }
});

router.get('/leaderboard', async (req, res) => {
  try {
    res.json(
      await QuizResult.find({ score: { $gt: 0 } })
        .sort({ score: -1 })
        .limit(10)
        .select('name score correct quizTitle createdAt')
        .lean()
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed to load leaderboard' });
  }
});

router.get('/live', (req, res) => {
  const list = [];
  for (const room of quizRooms.values()) {
    const host = qHost(room);
    const count = qActive(room).length;
    if (room.visibility !== 'public' || room.phase !== 'lobby' || !host || count >= QUIZ_MAX_PLAYERS) continue;
    list.push({
      roomId: room.id,
      title: room.quiz.title,
      category: room.quiz.category,
      host: host.name,
      players: count,
      slots: QUIZ_MAX_PLAYERS - count
    });
  }
  res.json(list);
});

router.post('/rooms', requireAuth, createLimiter, async (req, res) => {
  const parsed = quizCreateSchema.safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'invalid request' });
  if (quizRooms.size >= MAX_ROOMS) return res.status(503).json({ error: 'server is busy, try again soon' });

  try {
    const quiz = await Quiz.findById(parsed.data.quizId).lean();
    if (!quiz) return res.status(404).json({ error: 'quiz not found' });
    const room = createQuizRoom(quiz, parsed.data.visibility);
    res.status(201).json({ roomId: room.id, code: room.code });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed to create room' });
  }
});

router.get('/code/:code', requireAuth, codeLimiter, (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = /^[A-Z0-9]{6}$/.test(code) ? quizRooms.get(codes.get(code)) : null;
  if (!room || room.phase !== 'lobby') {
    return res.status(404).json({ error: 'room not found or already started' });
  }
  res.json({ roomId: room.id });
});

router.get('/rooms/:roomId', (req, res) => {
  const room = quizRooms.get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'this quiz room no longer exists' });
  res.json({
    title: room.quiz.title,
    category: room.quiz.category,
    visibility: room.visibility,
    status: room.phase === 'lobby' ? 'open' : 'started'
  });
});

export default router;