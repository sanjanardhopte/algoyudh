import mongoose from 'mongoose';

const counter = { type: Number, default: 0 };

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true },
    usernameLower: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: '🦊' },
    lastLoginAt: Date,
    codingStreak: counter,
    bestCodingStreak: counter,
    stats: {
      coding: { played: counter, wins: counter },
      quiz: { played: counter, wins: counter, points: counter, correct: counter, answered: counter }
    },
    achievements: [new mongoose.Schema({ key: String, at: Date }, { _id: false })],
    failedLogins: { type: Number, default: 0 }, lockedUntil: Date,
  },
  { timestamps: true }
);

userSchema.index({ 'stats.quiz.points': -1 });
userSchema.index({ 'stats.coding.wins': -1 });

export default mongoose.model('User', userSchema);