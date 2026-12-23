import { Router } from 'express';
import Activity from '../models/Activity.js';
import Problem from '../models/Problem.js';
import Quiz from '../models/Quiz.js';
import User from '../models/User.js';
import { CATALOG } from '../services/achievements.js';

const router = Router();

router.get('/stats', async (req, res) => {
  const [players, problems, quizzes, games] = await Promise.all([
    User.countDocuments(),
    Problem.countDocuments(),
    Quiz.countDocuments(),
    Activity.aggregate([{ $group: { _id: { k: '$kind', r: '$roomId', n: '$round' } } }, { $count: 'n' }])
  ]);
  res.json({ players, problems, quizzes, games: games[0]?.n ?? 0 });
});

router.get('/leaderboard', async (req, res) => {
  const pick = 'username avatar stats';
  const [quiz, coding] = await Promise.all([
    User.find({ 'stats.quiz.points': { $gt: 0 } }).sort({ 'stats.quiz.points': -1 }).limit(20).select(pick).lean(),
    User.find({ 'stats.coding.wins': { $gt: 0 } })
      .sort({ 'stats.coding.wins': -1, 'stats.coding.played': 1 })
      .limit(20)
      .select(pick)
      .lean()
  ]);

  res.json({
    quiz: quiz.map((u) => ({ username: u.username, avatar: u.avatar, points: u.stats.quiz.points, wins: u.stats.quiz.wins, played: u.stats.quiz.played })),
    coding: coding.map((u) => ({ username: u.username, avatar: u.avatar, wins: u.stats.coding.wins, played: u.stats.coding.played }))
  });
});

router.get('/achievements', (req, res) => res.json(CATALOG));

export default router;