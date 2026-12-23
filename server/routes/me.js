import { Router } from 'express';
import Activity from '../models/Activity.js';
import User from '../models/User.js';
import { requireAuth } from '../auth/middleware.js';
import { CATALOG } from '../services/achievements.js';

const router = Router();
router.use(requireAuth);

const view = (a) => ({
  id: String(a._id),
  kind: a.kind,
  title: a.title,
  outcome: a.outcome,
  rank: a.rank,
  players: a.players,
  score: a.score,
  correct: a.correct,
  total: a.total,
  solvedMs: a.solvedMs,
  at: a.createdAt
});

const pct = (part, whole) => (whole ? Math.round((100 * part) / whole) : 0);

router.get('/profile', async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) return res.status(404).json({ error: 'user not found' });

  const { coding, quiz } = user.stats;
  const earned = new Map(user.achievements.map((a) => [a.key, a.at]));
  const recent = await Activity.find({ userId: user._id }).sort({ createdAt: -1 }).limit(5).lean();

  res.json({
    user: {
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    },
    stats: {
      games: coding.played + quiz.played,
      coding: { played: coding.played, wins: coding.wins, losses: coding.played - coding.wins, winRate: pct(coding.wins, coding.played) },
      quiz: { played: quiz.played, wins: quiz.wins, losses: quiz.played - quiz.wins, points: quiz.points, accuracy: pct(quiz.correct, quiz.answered) },
      streak: user.codingStreak,
      bestStreak: user.bestCodingStreak
    },
    achievements: CATALOG.map((a) => ({ ...a, earnedAt: earned.get(a.key) ?? null })),
    recent: recent.map(view)
  });
});

router.get('/activity', async (req, res) => {
  const kind = ['coding', 'quiz'].includes(req.query.kind) ? req.query.kind : null;
  const items = await Activity.find({ userId: req.user.id, ...(kind && { kind }) })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json(items.map(view));
});

export default router;