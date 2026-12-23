import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { post } from '../../lib/api.js';
import { TYPE_LABELS } from '../../lib/quizMeta.js';

const HEIGHT = { 1: 180, 2: 140, 3: 110 };
const sec = (ms) => (ms == null ? '-' : `${(ms / 1000).toFixed(1)}s`);
const MARK = { correct: '✔', wrong: '✗', none: '–' };

function Performance({ state }) {
  const me = state.board.find((r) => r.id === state.you);
  const { rows, totalMs } = state.analysis;
  const [pick, setPick] = useState(0);
  const row = rows[pick];

  const byType = {};
  for (const r of rows) {
    byType[r.type] ??= { correct: 0, total: 0 };
    byType[r.type].total += 1;
    if (r.status === 'correct') byType[r.type].correct += 1;
  }
  const kinds = Object.entries(byType).map(([type, v]) => ({ type, ...v, rate: v.correct / v.total }));
  const strong = kinds.filter((k) => k.rate >= 0.7);
  const weak = kinds.filter((k) => k.rate < 0.5);

  const stats = [
    ['Total score', me.score], ['Correct', me.correct], ['Incorrect', me.incorrect],
    ['Unanswered', me.unanswered], ['Accuracy', `${me.accuracy}%`],
    ['Avg response', sec(me.avgMs)], ['Total answer time', sec(totalMs)], ['Best streak', me.bestStreak]
  ];

  return (
    <>
      <div className="stats-grid">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <h3>Strong and weak areas</h3>
      <div className="areas">
        <div>
          <strong className="pass">Strong</strong>
          {strong.length === 0 && <p className="muted small">None yet</p>}
          {strong.map((k) => <p key={k.type}>{TYPE_LABELS[k.type]} ({k.correct}/{k.total})</p>)}
        </div>
        <div>
          <strong className="fail">Needs practice</strong>
          {weak.length === 0 && <p className="muted small">Nothing below 50%</p>}
          {weak.map((k) => <p key={k.type}>{TYPE_LABELS[k.type]} ({k.correct}/{k.total})</p>)}
        </div>
      </div>

      <h3>Question by question</h3>
      <div className="q-dots">
        {rows.map((r) => (
          <button key={r.index} className={`q-dot ${r.status}${pick === r.index ? ' on' : ''}`} onClick={() => setPick(r.index)}>
            {r.index + 1}
          </button>
        ))}
      </div>

      {row && (
        <div className={`reveal-card ${row.status === 'correct' ? 'good' : row.status === 'wrong' ? 'bad' : 'none'}`}>
          <span className="pill">{TYPE_LABELS[row.type]}</span>
          <h3>{row.prompt}</h3>
          {row.code && <pre className="qz-code">{row.code}</pre>}
          <p><span className="muted">Your answer: </span>{row.yourAnswer ?? 'No answer'}</p>
          <p><span className="muted">Correct answer: </span><strong>{row.correctAnswer}</strong></p>
          <p className="muted small">{MARK[row.status]} {row.points} points · {sec(row.ms)}</p>
          {row.explanation && <p>{row.explanation}</p>}
        </div>
      )}
    </>
  );
}

function Comparison({ state }) {
  const { board, analysis } = state;
  const podium = [board[1], board[0], board[2]].filter(Boolean);
  const top = Math.max(1, ...board.map((r) => r.score));
  const matrix = Object.fromEntries(analysis.players.map((p) => [p.id, p.perQuestion]));

  return (
    <>
      <div className="podium">
        {podium.map((r) => (
          <div className="pod" key={r.id} style={{ '--h': `${HEIGHT[r.rank] ?? 90}px` }}>
            <div className="pod-name">{r.name}</div>
            <strong>{r.score}</strong>
            <div className="pod-rank">#{r.rank}</div>
          </div>
        ))}
      </div>

      <div className="table-wrap">
        <table className="compare">
          <thead>
            <tr><th>Rank</th><th>Player</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Accuracy</th><th>Avg time</th></tr>
          </thead>
          <tbody>
            {board.map((r) => (
              <tr key={r.id}>
                <td>{r.rank}</td><td>{r.name}{r.left && ' (left)'}</td><td>{r.score}</td>
                <td>{r.correct}</td><td>{r.incorrect}</td><td>{r.accuracy}%</td><td>{sec(r.avgMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Score comparison</h3>
      {board.map((r) => (
        <div className="bar-row" key={r.id}>
          <span className="bar-name">{r.name}</span>
          <div className="bar-track"><div className="bar" style={{ width: `${(100 * r.score) / top}%` }} /></div>
          <span className="bar-value">{r.score}</span>
        </div>
      ))}

      <h3>Points per question</h3>
      <div className="table-wrap">
        <table className="compare">
          <thead>
            <tr><th>Player</th>{analysis.rows.map((r) => <th key={r.index}>Q{r.index + 1}</th>)}</tr>
          </thead>
          <tbody>
            {board.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                {(matrix[r.id] ?? []).map((points, i) => (
                  <td key={i} className={points > 0 ? 'pass' : 'muted'}>{points}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function FinalResults({ state, onExit }) {
  const [tab, setTab] = useState('mine');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const winner = state.board[0];

  async function playAgain() {
    setBusy(true);
    try {
      const { roomId } = await post('/api/quiz/rooms', { quizId: state.quiz.id, visibility: state.visibility });
      sessionStorage.setItem(`qname:${roomId}`, '1');
      window.location.assign(`/quiz/room/${roomId}`);
    } catch {
      setBusy(false);
    }
  }

  return (
    <div className="qz-final">
      <h1>{winner && winner.score > 0 ? `🏆 ${winner.name} wins!` : 'Quiz over'}</h1>
      <p className="subtitle">
        {state.quiz.title} · ranked by total points, ties broken by faster total time on correct answers
      </p>

      <div className="tabbar" style={{ justifyContent: 'center' }}>
        <button className={tab === 'mine' ? '' : 'ghost'} onClick={() => setTab('mine')}>My performance</button>
        <button className={tab === 'compare' ? '' : 'ghost'} onClick={() => setTab('compare')}>Player comparison</button>
      </div>

      <div className="final-body">
        {!state.analysis && <div className="skeleton" style={{ height: 160 }} />}
        {state.analysis && tab === 'mine' && <Performance state={state} />}
        {state.analysis && tab === 'compare' && <Comparison state={state} />}
      </div>

      <div className="controls" style={{ justifyContent: 'center', marginTop: 20 }}>
        <button disabled={busy} onClick={playAgain}>Play again</button>
        <button className="ghost" onClick={() => navigate('/quiz')}>Back to Quiz Arena</button>
        <button className="ghost" onClick={() => navigate('/')}>Home</button>
        <button className="ghost danger" onClick={onExit}>Exit</button>
      </div>
    </div>
  );
}