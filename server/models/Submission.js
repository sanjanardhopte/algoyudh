import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    round: { type: Number, default: 1 },
    playerId: { type: String, default: '' },
    playerName: { type: String, required: true },
    language: { type: String, enum: ['python', 'cpp', 'java'], required: true },
    code: { type: String, required: true },
    passedAll: { type: Boolean, required: true },
    passedCount: { type: Number, required: true },
    totalCount: { type: Number, required: true },
    totalTimeMs: { type: Number, required: true },
    testTimesMs: { type: [Number], default: [] },
    maxMemoryKb: { type: Number, default: 0 },
    elapsedMs: { type: Number, default: 0 }
  },
  { timestamps: true }
);

submissionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

export default mongoose.model('Submission', submissionSchema);