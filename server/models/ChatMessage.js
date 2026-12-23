import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    username: { type: String, required: true },
    avatar: { type: String, default: '🦊' },
    text: { type: String, required: true }
  },
  { timestamps: true }
);

schema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

export default mongoose.model('ChatMessage', schema);