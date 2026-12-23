import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    quizTitle: { type: String, required: true },
    name: { type: String, required: true },
    rank: Number,
    score: { type: Number, index: true },
    correct: Number,
    incorrect: Number,
    unanswered: Number,
    accuracy: Number,
    avgMs: Number,
    bestStreak: Number,
    players: Number
  },
  { timestamps: true }
);

resultSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 });

export default mongoose.model('QuizResult', resultSchema);