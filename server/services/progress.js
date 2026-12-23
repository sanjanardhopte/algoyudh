import Activity from '../models/Activity.js';
import User from '../models/User.js';
import { unlocked } from './achievements.js';

// idempotent: the unique index means a result is only counted once per user, room and round
export async function recordResult(userId, entry) {
  if (!userId) return;
  const { kind, roomId, round = 1, ...rest } = entry;

  const saved = await Activity.updateOne(
    { userId, kind, roomId, round },
    { $setOnInsert: rest },
    { upsert: true }
  );
  if (saved.upsertedCount !== 1) return;

  const win = entry.outcome === 'win';
  const inc = { [`stats.${kind}.played`]: 1 };
  if (win) inc[`stats.${kind}.wins`] = 1;
  if (kind === 'quiz') {
    inc['stats.quiz.points'] = entry.score ?? 0;
    inc['stats.quiz.correct'] = entry.correct ?? 0;
    inc['stats.quiz.answered'] = entry.total ?? 0;
  }

  const update = { $inc: inc };
  if (kind === 'coding') {
    if (win) inc.codingStreak = 1;
    else update.$set = { codingStreak: 0 };
  }

  const user = await User.findOneAndUpdate({ _id: userId }, update, { returnDocument: 'after' }).lean();
  if (!user) return;

  if (user.codingStreak > user.bestCodingStreak) {
    await User.updateOne({ _id: userId }, { $set: { bestCodingStreak: user.codingStreak } });
    user.bestCodingStreak = user.codingStreak;
  }

  for (const key of unlocked(user, entry)) {
    await User.updateOne(
      { _id: userId, 'achievements.key': { $ne: key } },
      { $push: { achievements: { key, at: new Date() } } }
    );
  }
}