import { OVERALL, QUESTION_SECONDS } from '../../lib/quizMeta.js';

export default function QuizLobby({ state, emit, onCopyLink, onCopyCode }) {
  const { board, pending, settings, code, visibility, quiz } = state;
  const isHost = state.hostId === state.you;
  const me = board.find((r) => r.id === state.you);
  const present = board.filter((r) => !r.left);
  const online = present.filter((r) => r.online);
  const canStart = online.length >= state.minPlayers && online.every((r) => r.id === state.hostId || r.ready);
  const waiting = present.filter((r) => r.id !== state.hostId && !r.ready).map((r) => r.name);
  const hint = canStart
    ? ''
    : online.length < state.minPlayers
      ? 'Waiting for players to join'
      : `Waiting for ${waiting.join(', ')} to get ready`;

  return (
    <div className="qz-lobby">
      <div className="card">
        <span className="pill">{visibility === 'public' ? 'Public room' : 'Private room'}</span>
        <h2>{quiz.title}</h2>
        <p className="muted">
          {quiz.count} questions · {quiz.category}
        </p>
        <div className="code-box">{code}</div>
        <div className="controls">
          <button onClick={onCopyLink}>Copy invite link</button>
          <button className="ghost" onClick={onCopyCode}>
            Copy code
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Players ({present.length}/4)</h3>
        {present.map((r) => (
          <div className="player" key={r.id}>
            <span>
              <span className={r.online ? 'dot on' : 'dot'} /> {r.name}
              {r.id === state.hostId && ' ★'}
              {r.id === state.you && ' (you)'}
            </span>
            <span className="muted">{r.id === state.hostId ? 'host' : r.ready ? 'ready' : 'not ready'}</span>
          </div>
        ))}
        {isHost &&
          pending.map((p) => (
            <div className="request" key={p.id}>
              <span>{p.name} wants to join</span>
              <span className="row">
                <button onClick={() => emit('respond', { playerId: p.id, accept: true })}>Accept</button>
                <button className="ghost" onClick={() => emit('respond', { playerId: p.id, accept: false })}>
                  Decline
                </button>
              </span>
            </div>
          ))}
      </div>

      <div className="card">
        <h3>Timers</h3>
        {isHost ? (
          <div className="row">
            <label>
              Whole quiz{' '}
              <select
                value={settings.overallMin}
                onChange={(e) => emit('settings', { overallMin: Number(e.target.value), questionSec: settings.questionSec })}
              >
                {OVERALL.map((m) => (
                  <option key={m} value={m}>
                    {m} minutes
                  </option>
                ))}
              </select>
            </label>
            <label>
              Each question{' '}
              <select
                value={settings.questionSec}
                onChange={(e) => emit('settings', { overallMin: settings.overallMin, questionSec: Number(e.target.value) })}
              >
                {QUESTION_SECONDS.map((s) => (
                  <option key={s} value={s}>
                    {s} seconds
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <p className="muted">
            Whole quiz: {settings.overallMin} minutes · Each question: {settings.questionSec} seconds
          </p>
        )}
      </div>

      {isHost ? (
                <>
          <button className="big" disabled={!canStart} onClick={() => emit('start')}>
            Start quiz
          </button>
          {hint && <p className="muted small" style={{ textAlign: 'center' }}>{hint}</p>}
          {pending.length > 0 && <p className="muted small" style={{ textAlign: 'center' }}>Players are waiting for your approval above.</p>}
        </>
      ) : (
        <button className="big" onClick={() => emit('ready', { ready: !me?.ready })}>
          {me?.ready ? 'Not ready' : "I'm ready"}
        </button>
      )}
    </div>
  );
}