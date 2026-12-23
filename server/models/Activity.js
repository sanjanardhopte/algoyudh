import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['coding', 'quiz'], required: true },
    roomId: { type: String, required: true },
    round: { type: Number, default: 1 },
    title: String,
    outcome: { type: String, enum: ['win', 'loss'], required: true },
    rank: Number,
    players: Number,
    score: Number,
    correct: Number,
    total: Number,
    solvedMs: Number
  },
  { timestamps: true }
);

activitySchema.index({ userId: 1, kind: 1, roomId: 1, round: 1 }, { unique: true });
activitySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Activity', activitySchema);