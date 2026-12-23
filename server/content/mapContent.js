const STUBS = {
  python: '# read input with input(), then print the answer\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
  java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n    }\n}\n'
};

const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1);

export function mapProblem(p) {
  const visible = p.visible_tests.map((t) => ({ input: t.input, expectedOutput: t.expected_output, isHidden: false }));
  const hidden = p.hidden_tests.map((t) => ({ input: t.input, expectedOutput: t.expected_output, isHidden: true }));
  return {
    externalId: p.id,
    slug: p.id.toLowerCase(),
    title: p.title,
    difficulty: cap(p.difficulty),
    topic: p.topic,
    description: p.statement,
    inputFormat: p.input_format,
    outputFormat: p.output_format,
    constraints: p.constraints,
    timeComplexity: p.time_complexity,
    spaceComplexity: p.space_complexity,
    hints: p.hints ?? [],
    explanation: p.explanation,
    solutions: p.solutions,
    sampleInput: visible[0].input.trimEnd(),
    sampleOutput: visible[0].expectedOutput,
    starterCode: STUBS,
    testCases: [...visible, ...hidden]
  };
}

export function mapQuestion(q) {
  const base = { explanation: q.explanation ?? '' };
  switch (q.type) {
    case 'mcq':
      return { ...base, type: 'mcq', prompt: q.question, options: q.options, answerIndex: q.answer };
    case 'true_false':
      return { ...base, type: 'truefalse', prompt: q.question, options: q.options, answerIndex: q.answer };
    case 'predict_output':
      return { ...base, type: 'predict', prompt: q.question, code: q.code, options: q.options, answerIndex: q.answer };
    case 'fill_blank':
      return { ...base, type: 'fillblank', prompt: q.question, code: q.code, answers: q.accepted_answers };
    case 'fix_code':
      return {
        type: 'fixcode',
        prompt: `${q.question} What does the corrected program print?`,
        code: q.buggy_code,
        answers: [q.expected_output],
        explanation: `${q.explanation ?? ''}\n\nCorrected code:\n${q.corrected_code}`.trim()
      };
    case 'order_statements':
      return {
        ...base,
        type: 'order',
        prompt: q.question,
        items: q.correct_order.map((i) => q.statements[i])
      };
    default:
      throw new Error(`unknown question type: ${q.type} (${q.id})`);
  }
}

const GROUPS = [
  { slug: 'python-essentials-1', title: 'Python Essentials I', category: 'Python', pick: (q) => q.subject === 'Python', part: [0, 7] },
  { slug: 'python-essentials-2', title: 'Python Essentials II', category: 'Python', pick: (q) => q.subject === 'Python', part: [7, 14] },
  { slug: 'java-deep-dive', title: 'Java Deep Dive', category: 'Java', pick: (q) => q.subject === 'Java' },
  { slug: 'cpp-essentials', title: 'C++ Essentials', category: 'C++', pick: (q) => q.subject === 'C++' },
  { slug: 'dsa-and-algorithms', title: 'DSA and Algorithms', category: 'DSA', pick: (q) => ['DSA', 'Algorithms'].includes(q.subject) },
  { slug: 'dbms-essentials', title: 'DBMS Essentials', category: 'DBMS', pick: (q) => q.subject === 'DBMS' },
  { slug: 'computer-networks', title: 'Computer Networks', category: 'Computer Networks', pick: (q) => q.subject === 'Computer Networks' },
  {
    slug: 'cs-fundamentals-mix',
    title: 'CS Fundamentals Mix',
    category: 'Programming Fundamentals',
    pick: (q) => ['Operating Systems', 'Security', 'Software Engineering', 'OOP', 'Git'].includes(q.subject)
  }
];

export function buildQuizzes(questions) {
  const used = new Set();
  const quizzes = GROUPS.map((g) => {
    let chosen = questions.filter(g.pick);
    if (g.part) chosen = chosen.slice(...g.part);
    chosen.forEach((q) => used.add(q.id));

    const mapped = chosen.map(mapQuestion);
    const levels = chosen.map((q) => q.difficulty);
    const order = ['easy', 'medium', 'hard'];
    const difficulty = order[Math.round(levels.reduce((s, l) => s + order.indexOf(l), 0) / levels.length)];

    return {
      slug: g.slug,
      title: g.title,
      category: g.category,
      difficulty: cap(difficulty),
      description: `${mapped.length} questions: ${[...new Set(chosen.map((q) => q.subject))].join(', ')}.`,
      questions: mapped,
      questionCount: mapped.length,
      types: [...new Set(mapped.map((m) => m.type))],
      sourceIds: chosen.map((q) => q.id)
    };
  });
  const missing = questions.filter((q) => !used.has(q.id)).map((q) => q.id);
  if (missing.length) throw new Error(`questions not placed in any quiz: ${missing.join(', ')}`);
  return quizzes;
}
