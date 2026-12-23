import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { fmt } from '../lib/format.js';

export default function ActivityPage() {
  const [kind, setKind] = useState('all');
  const { data, loading, error } = useFetch(`/api/me/activity${kind === 'all' ? '' : `?kind=${kind}`}`);
  const items = data ?? [];

  return (
    <>
      <h1>Activity</h1>
      <p className="subtitle">Your finished games, saved to your account.</p>
      <div className="tabbar">
        {[['all', 'All'], ['coding', 'Coding'], ['quiz', 'Quiz']].map(([key, label]) => (
          <button key={key} className={kind === key ? '' : 'ghost'} onClick={() => setKind(key)}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="fail">{error}</p>}
      {loading && !data && <div className="skeleton" style={{ height: 160 }} />}
      {data && items.length === 0 && (
        <div className="card empty">
          No games yet. <Link to="/coding">Play Coding Arena</Link> or <Link to="/quiz">Quiz Arena</Link>.
        </div>
      )}

      <div className="live-list">
        {items.map((a) => (
          <div className="activity-row" key={a.id}>
            <span className="game-icon small">{a.kind === 'coding' ? '</>' : '?'}</span>
            <div className="grow">
              <strong>{a.title}</strong>
              <div className="muted small">
                {a.kind === 'coding' ? 'Coding race' : 'Quiz'} · {new Date(a.at).toLocaleString()}
              </div>
            </div>
            <div className="muted small right">
              #{a.rank} of {a.players}
              {a.kind === 'quiz' && ` · ${a.score} pts · ${a.correct}/${a.total} correct`}
              {a.kind === 'coding' && a.solvedMs != null && ` · solved in ${fmt(a.solvedMs)}`}
            </div>
            <span className={a.outcome === 'win' ? 'result win' : 'result'}>{a.outcome === 'win' ? 'Win' : 'Loss'}</span>
          </div>
        ))}
      </div>
    </>
  );
}