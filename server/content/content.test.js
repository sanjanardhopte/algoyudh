import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildQuizzes, mapProblem } from './mapContent.js';
import { check, kindOf } from '../quiz/judge.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const load = (name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
const present = ['coding-problems.json', 'coding-problems-2.json', 'quiz-questions.json', 'quiz-questions-2.json'].every((f) =>
  existsSync(path.join(dir, f))
);
const t = (name, fn) => test(name, { skip: !present && 'content JSON files are not in server/content' }, fn);

const problems = () => [...load('coding-problems.json'), ...load('coding-problems-2.json')];
const questions = () => [...load('quiz-questions.json'), ...load('quiz-questions-2.json')];

t('every problem has samples, hidden tests and a unique id', () => {
  const list = problems().map(mapProblem);
  assert.equal(new Set(list.map((p) => p.externalId)).size, list.length);
  for (const p of list) {
    assert.ok(p.testCases.some((c) => !c.isHidden), p.title);
    assert.ok(p.testCases.filter((c) => c.isHidden).length >= 5, p.title);
    assert.ok(p.solutions.python && p.solutions.cpp && p.solutions.java, p.title);
  }
});

t('reference solutions never appear in starter code', () => {
  for (const p of problems().map(mapProblem)) {
    for (const [lang, code] of Object.entries(p.solutions)) {
      assert.notEqual(p.starterCode[lang], code, p.title);
      assert.ok(p.starterCode[lang].length < 250, p.title);
    }
  }
});

t('every quiz question maps to a valid question that accepts its own answer', () => {
  const quizzes = buildQuizzes(questions());
  assert.equal(quizzes.flatMap((q) => q.questions).length, 60);
  for (const quiz of quizzes) {
    for (const q of quiz.questions) {
      const kind = kindOf(q.type);
      if (kind === 'choice') {
        assert.ok(q.options.length >= 2 && q.options.length <= 6, q.prompt);
        assert.equal(check(q, q.answerIndex), true, q.prompt);
        assert.equal(check(q, (q.answerIndex + 1) % q.options.length), false, q.prompt);
      } else if (kind === 'text') {
        assert.ok(q.answers.length >= 1 && q.answers.every((a) => a.length > 0 && a.length <= 200), q.prompt);
        assert.equal(check(q, q.answers[0]), true, q.prompt);
      } else {
        assert.ok(q.items.length >= 2 && q.items.length <= 10, q.prompt);
        assert.equal(check(q, q.items.map((_, i) => i)), true, q.prompt);
      }
    }
  }
});

t('quizzes use every question exactly once', () => {
  const ids = buildQuizzes(questions()).flatMap((q) => q.sourceIds);
  assert.equal(ids.length, new Set(ids).size);
  assert.equal(ids.length, 60);
});
