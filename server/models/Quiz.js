import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['mcq', 'truefalse', 'output', 'fillline', 'fixbug', 'order', 'predict', 'fixcode', 'fillblank'], required: true },
    prompt: { type: String, required: true },
    code: { type: String, default: '' },
    options: { type: [String], default: [] },
    answerIndex: { type: Number, default: 0 },
    answers: { type: [String], default: [] },
    items: { type: [String], default: [] },
    explanation: { type: String, default: '' }
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    questionCount: { type: Number, default: 0 },
    types: { type: [String], default: [] },
    plays: { type: Number, default: 0 },
    ownerId: { type: String, default: null },
    questions: { type: [questionSchema], required: true }
  },
  { timestamps: true }
);

quizSchema.index({ category: 1 });

export default mongoose.model('Quiz', quizSchema);