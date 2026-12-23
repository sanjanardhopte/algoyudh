const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? [];
  } catch {
    return [];
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export const recentQuizzes = () => read('recentQuizzes');
export const quizHistory = () => read('quizHistory');

export function addRecent(entry) {
  write('recentQuizzes', [entry, ...read('recentQuizzes').filter((e) => e.quizId !== entry.quizId)].slice(0, 8));
}

export function addHistory(entry) {
  const list = read('quizHistory');
  if (list.some((e) => e.roomId === entry.roomId)) return;
  write('quizHistory', [entry, ...list].slice(0, 30));
}