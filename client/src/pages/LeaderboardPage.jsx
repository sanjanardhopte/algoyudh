import { useState } from 'react';
import { useFetch } from '../hooks/useFetch.js';
import Avatar from '../components/Avatar.jsx';

export default function LeaderboardPage() {
  const [tab, setTab] = useState('quiz');
  const board = useFetch('/api/leaderboard');
  const games = useFetch('/api/quiz/leaderboard');

  const rows =
    tab === 'quiz'
      ? (board.data?.quiz ?? []).map((p) => ({ key: p.username, avatar: p.avatar, name: p.username, main: `${p.points} pts`, sub: `${p.wins} wins · ${p.played} played` }))
      : tab === 'coding'
        ? (board.data?.coding ?? []).map((p) => ({ key: p.username, avatar: p.avatar, name: p.username, main: `${p.wins} wins`, sub: `${p.played} played` }))
        : (games.data ?? []).map((g) => ({ key: g._id, avatar: '🏅', name: g.name, main: `${g.score} pts`, sub: g.quizTitle }));

  const loading = tab === 'games' ? games.loading && !games.data : board.loading && !board.data;

  return (
    <>
      <h1>Leaderboard</h1>
      <p className="subtitle">Real results from finished games.</p>
      <div className="tabbar">
        {[['quiz', 'Quiz points'], ['coding', 'Coding wins'], ['games', 'Best single quiz games']].map(([key, label]) => (
          <button key={key} className={tab === key ? '' : 'ghost'} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      <div className="card">
        {loading && <div className="skeleton" style={{ height: 120 }} />}
        {!loading && rows.length === 0 && <div className="empty">Nobody is ranked here yet. Be the first.</div>}
        {rows.map((r, i) => (
          <div className="lb-row" key={r.key}>
            <span className="rank">{i + 1}</span>
            <Avatar emoji={r.avatar} size={34} />
            <span className="grow">
              <strong>{r.name}</strong>
              <div className="muted small">{r.sub}</div>
            </span>
            <strong>{r.main}</strong>
          </div>
        ))}
      </div>
    </>
  );
}