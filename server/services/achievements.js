export const CATALOG = [
  { key: 'first_game', title: 'First Game', description: 'Finish your first game.', icon: '🎮' },
  { key: 'first_win', title: 'First Win', description: 'Win a game.', icon: '🥇' },
  { key: 'coding_streak', title: 'Coding Streak', description: 'Win 3 coding races in a row.', icon: '🔥' },
  { key: 'quiz_master', title: 'Quiz Master', description: 'Win 3 quizzes.', icon: '🧠' },
  { key: 'perfect_score', title: 'Perfect Score', description: 'Answer every question in a quiz correctly.', icon: '💯' },
  { key: 'fastest_solver', title: 'Fastest Solver', description: 'Win a coding race in under 60 seconds.', icon: '⚡' },
  { key: 'consistent_learner', title: 'Consistent Learner', description: 'Finish 10 games.', icon: '📚' }
];

export function unlocked(user, entry) {
  const { coding, quiz } = user.stats;
  const played = coding.played + quiz.played;
  const wins = coding.wins + quiz.wins;
  const keys = [];

  if (played >= 1) keys.push('first_game');
  if (wins >= 1) keys.push('first_win');
  if (user.bestCodingStreak >= 3) keys.push('coding_streak');
  if (quiz.wins >= 3) keys.push('quiz_master');
  if (entry.kind === 'quiz' && entry.total > 0 && entry.correct === entry.total) keys.push('perfect_score');
  if (entry.kind === 'coding' && entry.outcome === 'win' && entry.solvedMs != null && entry.solvedMs < 60000) {
    keys.push('fastest_solver');
  }
  if (played >= 10) keys.push('consistent_learner');
  return keys;
}