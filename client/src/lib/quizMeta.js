export const CATEGORIES = ['Python', 'Java', 'C++', 'JavaScript', 'DSA', 'SQL', 'DBMS', 'Algorithms', 'Programming Fundamentals', 'Computer Networks'];
export const TYPE_LABELS = {
  mcq: 'Multiple choice',
  truefalse: 'True / False',
  output: 'Predict the output',
  fillline: 'Fill the missing line',
  fixbug: 'Find and fix the error',
  order: 'Arrange in order',
  predict: 'Predict the output',
  fixcode: 'Fix the code',
  fillblank: 'Fill in the blank'
};
export const SHAPES = ['▲', '◆', '●', '■'];
export const OVERALL = [10, 20, 30];
export const QUESTION_SECONDS = [10, 15, 20, 30, 45, 60];

export const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const hueFor = (category) => ((CATEGORIES.indexOf(category) + 1) * 37) % 360;