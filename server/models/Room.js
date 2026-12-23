import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema(
  { name: String, status: String, solvedAtMs: Number },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    visibility: { type: String, enum: ['public', 'private'], default: 'private' },
    code: { type: String, unique: true, sparse: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', default: null },
    status: { type: String, enum: ['waiting', 'active', 'finished'], default: 'waiting' },
    outcome: { type: String, default: null },
    winner: { type: String, default: null },
    winningTimeMs: { type: Number, default: null },
    results: { type: [resultSchema], default: [] }
  },
  { timestamps: true }
);

roomSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

export default mongoose.model('Room', roomSchema);