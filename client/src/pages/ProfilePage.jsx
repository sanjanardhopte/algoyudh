import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { AVATARS } from '../lib/avatars.js';
import Avatar from '../components/Avatar.jsx';

export default function ProfilePage() {
  const { user, logout, logoutEverywhere, setAvatar } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch('/api/me/profile');

  async function out(everywhere) {
    await (everywhere ? logoutEverywhere() : logout());
    navigate('/');
  }

  if (error) return <p className="fail">{error}</p>;
  if (loading || !data) return <div className="skeleton" style={{ height: 240 }} />;

  const { stats, achievements, recent } = data;
  const cards = [
    ['Games played', stats.games],
    ['Coding wins', stats.coding.wins],
    ['Coding losses', stats.coding.losses],
    ['Coding win rate', `${stats.coding.winRate}%`],
    ['Quiz wins', stats.quiz.wins],
    ['Quiz points', stats.quiz.points],
    ['Quiz accuracy', `${stats.quiz.accuracy}%`],
    ['Win streak', `${stats.streak} (best ${stats.bestStreak})`]
  ];

  return (
    <>
      <section className="profile-head card">
        <Avatar emoji={user.avatar} size={84} />
        <div className="grow">
          <h1>{data.user.username}</h1>
          <p className="muted">{data.user.email}</p>
          <p className="muted small">
            Joined {new Date(data.user.createdAt).toLocaleDateString()} · Last login{' '}
            {data.user.lastLoginAt ? new Date(data.user.lastLoginAt).toLocaleString() : '-'}
          </p>
        </div>
        <div className="controls">
          <button className="ghost" onClick={() => out(false)}>
            Log out
          </button>
          <button className="ghost danger" onClick={() => out(true)}>
            Log out everywhere
          </button>
        </div>
      </section>

      <h2 className="sec-title">Choose your avatar</h2>
      <div className="avatar-picks">
        {AVATARS.map((emoji) => (
          <button key={emoji} className={emoji === user.avatar ? 'pick on' : 'pick ghost'} onClick={() => setAvatar(emoji)}>
            {emoji}
          </button>
        ))}
      </div>

      <h2 className="sec-title">Statistics</h2>
      <div className="stat-cards">
        {cards.map(([label, value]) => (
          <div className="stat-box" key={label}>
            <strong>{value}</strong>
            <span className="muted">{label}</span>
          </div>
        ))}
      </div>

      <h2 className="sec-title">Achievements</h2>
      <div className="badge-grid">
        {achievements.map((a) => (
          <div className={a.earnedAt ? 'badge-card' : 'badge-card locked'} key={a.key}>
            <span className="badge-icon">{a.icon}</span>
            <strong>{a.title}</strong>
            <span className="muted small">{a.description}</span>
            {a.earnedAt && <span className="small">Earned {new Date(a.earnedAt).toLocaleDateString()}</span>}
          </div>
        ))}
      </div>

      <h2 className="sec-title">Recent activity</h2>
      {recent.length === 0 && <div className="empty">Nothing yet. Play a game!</div>}
      <div className="live-list">
        {recent.map((a) => (
          <div className="activity-row" key={a.id}>
            <div className="grow">
              <strong>{a.title}</strong>
              <div className="muted small">{new Date(a.at).toLocaleString()}</div>
            </div>
            <span className={a.outcome === 'win' ? 'result win' : 'result'}>{a.outcome === 'win' ? 'Win' : 'Loss'}</span>
          </div>
        ))}
      </div>
    </>
  );
}