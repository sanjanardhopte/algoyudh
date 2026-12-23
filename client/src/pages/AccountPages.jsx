import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { AVATARS } from '../lib/avatars.js';
import { useMute } from '../lib/sound.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useTheme } from '../hooks/useTheme.js';
import ThemeSwitch from '../components/ThemeSwitch.jsx';

function useProfile() {
  const { data, error } = useFetch('/api/me/profile');
  const fallback = error
    ? <p className="fail">{error}</p>
    : !data && <div className="skeleton" style={{ height: 200 }} />;
  return { data, fallback };
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, fallback } = useProfile();
  if (fallback) return fallback;
  const { stats, recent } = data;

  return (
    <>
      <h1>Welcome back, {user.username}</h1>
      <div className="stat-cards">
        {[['Games played', stats.games], ['Coding wins', stats.coding.wins],
          ['Quiz points', stats.quiz.points], ['Win streak', stats.streak]].map(([label, value]) => (
          <div className="stat-box" key={label}>
            <strong>{value}</strong>
            <span className="muted">{label}</span>
          </div>
        ))}
      </div>
      <div className="controls" style={{ marginTop: 16 }}>
        <Link className="btn-link" to="/coding">Play coding</Link>
        <Link className="btn-link ghost" to="/quiz">Play quiz</Link>
        <Link className="btn-link ghost" to="/join">Join with a code</Link>
        <Link className="btn-link ghost" to="/achievements">Achievements</Link>
      </div>
      <h2 className="sec-title">Recent games</h2>
      {recent.length === 0 && <div className="empty">No finished games yet.</div>}
      <div className="live-list">
        {recent.map((a) => (
          <div className="activity-row" key={a.id}>
            <div className="grow">
              <strong>{a.title}</strong>
              <div className="muted small">#{a.rank} of {a.players}</div>
            </div>
            <span className={a.outcome === 'win' ? 'result win' : 'result'}>
              {a.outcome === 'win' ? 'Win' : 'Loss'}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export function AchievementsPage() {
  const { data, fallback } = useProfile();
  if (fallback) return fallback;
  const earned = data.achievements.filter((a) => a.earnedAt).length;

  return (
    <>
      <h1>Achievements</h1>
      <p className="subtitle">{earned} of {data.achievements.length} earned</p>
      <div className="badge-grid">
        {data.achievements.map((a) => (
          <div className={a.earnedAt ? 'badge-card' : 'badge-card locked'} key={a.key}>
            <span className="badge-icon">{a.icon}</span>
            <strong>{a.title}</strong>
            <span className="muted small">{a.description}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [game, setGame] = useState('coding');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  async function join(event) {
    event.preventDefault();
    setError('');
    try {
      const base = game === 'coding' ? '/api/rooms' : '/api/quiz';
      const { roomId } = await api(`${base}/code/${encodeURIComponent(code)}`);
      sessionStorage.setItem(`${game === 'coding' ? 'enter' : 'qname'}:${roomId}`, '1');
      navigate(`/${game}/room/${roomId}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card auth-card" style={{ margin: '40px auto' }} onSubmit={join}>
      <h2>Join a room</h2>
      <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game">
        <option value="coding">Coding race</option>
        <option value="quiz">Quiz</option>
      </select>
      <input placeholder="Room code" aria-label="Room code" maxLength={6} value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())} />
      {error && <p className="fail">{error}</p>}
      <button disabled={code.length !== 6}>Request to join</button>
    </form>
  );
}

export function SettingsPage() {
  const { user, setAvatar, logoutEverywhere } = useAuth();
  const [theme, setTheme] = useTheme();
  const [muted, toggleMute] = useMute();
  const navigate = useNavigate();

  return (
    <>
      <h1>Settings</h1>
      <div className="two-col">
        <div className="card">
          <h3>Avatar</h3>
          <div className="avatar-picks">
            {AVATARS.map((emoji) => (
              <button key={emoji} className={emoji === user.avatar ? 'pick on' : 'pick ghost'}
                onClick={() => setAvatar(emoji)}>{emoji}</button>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Appearance and sound</h3>
          <div className="controls">
            <ThemeSwitch theme={theme} setTheme={setTheme} />
            <button className="ghost" onClick={toggleMute}>{muted ? 'Turn sound on' : 'Turn sound off'}</button>
          </div>
          <h3>Security</h3>
          <button className="ghost danger"
            onClick={async () => { await logoutEverywhere(); navigate('/'); }}>
            Log out everywhere
          </button>
        </div>
      </div>
    </>
  );
}