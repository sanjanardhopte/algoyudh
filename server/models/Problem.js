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
    externalId: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    topic: { type: String, default: '' },
    description: { type: String, required: true },
    inputFormat: { type: String, default: '' },
    outputFormat: { type: String, default: '' },
    constraints: { type: String, default: '' },
    timeComplexity: { type: String, default: '' },
    spaceComplexity: { type: String, default: '' },
    hints: { type: [String], default: [] },
    explanation: { type: String, default: '' },
    // server only: never copy these into a response sent to players
    solutions: { python: String, cpp: String, java: String },
    sampleInput: { type: String, default: '' },
    sampleOutput: { type: String, default: '' },
    starterCode: {
      python: { type: String, default: '' },
      cpp: { type: String, default: '' },
      java: { type: String, default: '' }
    },
    testCases: { type: [testCaseSchema], required: true }
  },
  { timestamps: true }
);

export default mongoose.model('Problem', problemSchema);
