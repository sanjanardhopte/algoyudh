import mongoose from 'mongoose';

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    isHidden: { type: Boolean, default: false }
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    description: { type: String, required: true },
    sampleInput: { type: String, default: '' },
    sampleOutput: { type: String, default: '' },
    starterCode: {
      python: { type: String, default: '' },
      cpp: { type: String, default: '' }
    },
    testCases: { type: [testCaseSchema], required: true }
  },
  { timestamps: true }
);

export default mongoose.model('Problem', problemSchema);