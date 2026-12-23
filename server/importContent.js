import './env.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import Quiz from './models/Quiz.js';
import { buildQuizzes, mapProblem } from './content/mapContent.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'content');
const read = (name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));

async function run() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in server/.env');
  await mongoose.connect(process.env.MONGODB_URI);

  const problems = [...read('coding-problems.json'), ...read('coding-problems-2.json')].map(mapProblem);
  const questions = [...read('quiz-questions.json'), ...read('quiz-questions-2.json')];

  // problems you already had (no externalId) win over a new problem with the same title
  const legacy = await Problem.find({ externalId: { $exists: false } }, { title: 1 }).lean();
  const legacyTitles = new Set(legacy.map((p) => p.title.toLowerCase()));

  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const problem of problems) {
    if (legacyTitles.has(problem.title.toLowerCase())) {
      skipped += 1;
      continue;
    }
    const result = await Problem.updateOne({ externalId: problem.externalId }, { $set: problem }, { upsert: true });
    if (result.upsertedCount) added += 1;
    else updated += 1;
  }
  console.log(`Problems: ${added} added, ${updated} updated, ${skipped} skipped (title already exists).`);

  let quizzes = 0;
  for (const { slug, sourceIds, ...fields } of buildQuizzes(questions)) {
    await Quiz.updateOne({ slug }, { $set: fields, $setOnInsert: { plays: 0 } }, { upsert: true });
    quizzes += 1;
  }
  console.log(`Quizzes: ${quizzes} upserted (${questions.length} questions).`);

  console.log(`Totals now: ${await Problem.countDocuments()} problems, ${await Quiz.countDocuments()} quizzes.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});
