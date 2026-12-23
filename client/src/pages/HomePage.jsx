import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import Avatar from '../components/Avatar.jsx';
import LiveRooms from '../components/LiveRooms.jsx';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const stats = useFetch('/api/stats');
  const board = useFetch('/api/leaderboard');
  const badges = useFetch('/api/achievements');

  const joinCoding = (room) => {
    sessionStorage.setItem(`enter:${room.roomId}`, '1');
    navigate(`/coding/room/${room.roomId}`);
  };
  const joinQuiz = (room) => {
    sessionStorage.setItem(`qname:${room.roomId}`, '1');
    navigate(`/quiz/room/${room.roomId}`);
  };

  const s = stats.data;
  const top = board.data?.quiz.slice(0, 5) ?? [];

  return (
    <>
      <section className="hero">
        <div>
          <span className="pill">Multiplayer · Real-time · Free</span>
          <h1>
            Algo<span className="grad">Yudh</span>
          </h1>
          <h2 className="tagline">
            Code. Quiz. <span className="grad">Compete.</span>
          </h2>
          <p className="lead">
            Race friends on real coding problems and battle through live quizzes. Faster correct answers
            score more.
          </p>
          <div className="hero-actions">
            <a href="#games" className="btn-link">
              Explore games
            </a>
            <Link to="/about" className="btn-link ghost">
              Learn more
            </Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orb">
            <span className="code-glyph">{'</>'}</span>
          </div>
          <span className="float f1">🏆</span>
          <span className="float f2">⚡</span>
          <span className="float f3">❓</span>
        </div>
      </section>

      <section className="game-cards" id="games">
        <Link to="/coding" className="game-card coding">
          <span className="game-icon">{'</>'}</span>
          <h3>Coding Arena</h3>
          <p>Up to 4 players get the same problem. The first fully correct solution wins.</p>
          <span className="game-cta">Enter Arena →</span>
        </Link>
        <Link to="/quiz" className="game-card quiz">
          <span className="game-icon">?</span>
          <h3>Quiz Arena</h3>
          <p>Predict outputs, fix bugs and fill in code. Up to 1000 points per question.</p>
          <span className="game-cta">Enter Arena →</span>
        </Link>
      </section>

      <section className="stat-strip">
        {[
          ['Players', s?.players],
          ['Games played', s?.games],
          ['Coding problems', s?.problems],
          ['Quizzes', s?.quizzes]
        ].map(([label, value]) => (
          <div className="stat-box" key={label}>
            {value == null ? <div className="skeleton" style={{ height: 34, width: 60 }} /> : <strong>{value}</strong>}
            <span className="muted">{label}</span>
          </div>
        ))}
      </section>

      <section className="two-col">
        <div>
          <h2 className="sec-title">Live public coding rooms</h2>
          <LiveRooms path="/api/rooms/live" onJoin={joinCoding} emptyText="No public coding rooms right now." limit={3} />
          <h2 className="sec-title">Live public quiz rooms</h2>
          <LiveRooms path="/api/quiz/live" onJoin={joinQuiz} emptyText="No public quiz rooms right now." limit={3} />
        </div>
        <div>
          <h2 className="sec-title">Top quiz players</h2>
          <div className="card">
            {top.length === 0 && <div className="empty">No ranked players yet. Finish a quiz to appear here.</div>}
            {top.map((p, i) => (
              <div className="lb-row" key={p.username}>
                <span className="rank">{i + 1}</span>
                <Avatar emoji={p.avatar} size={30} />
                <span className="grow">{p.username}</span>
                <strong>{p.points}</strong>
              </div>
            ))}
            <Link to="/leaderboard">View full leaderboard →</Link>
          </div>
        </div>
      </section>

      <h2 className="sec-title">How it works</h2>
      <section className="steps">
        {[
          ['1', 'Join or create a room', 'Public rooms are listed. Private rooms use a code or invite link.'],
          ['2', 'Wait for players', 'The host approves players, everyone readies up and you chat while you wait.'],
          ['3', 'Start and compete', 'Ready, Steady, GO! The server keeps time and decides the result.']
        ].map(([n, title, text]) => (
          <div className="step" key={n}>
            <span className="step-n">{n}</span>
            <strong>{title}</strong>
            <p className="muted">{text}</p>
          </div>
        ))}
      </section>

      <h2 className="sec-title">Achievements to unlock</h2>
      <section className="badge-grid">
        {(badges.data ?? []).map((b) => (
          <div className="badge-card" key={b.key}>
            <span className="badge-icon">{b.icon}</span>
            <strong>{b.title}</strong>
            <span className="muted small">{b.description}</span>
          </div>
        ))}
      </section>

      <section className="cta">
        {user ? (
          <>
            <h2>Welcome back, {user.username}</h2>
            <div className="hero-actions">
              <Link to="/coding" className="btn-link">
                Play Coding Arena
              </Link>
              <Link to="/quiz" className="btn-link ghost">
                Play Quiz Arena
              </Link>
            </div>
          </>
        ) : (
          <>
            <h2>Ready to join the battle?</h2>
            <p className="muted">Browse freely. Create an account when you want to play.</p>
            <div className="hero-actions">
              <Link to="/register" className="btn-link">
                Sign up
              </Link>
              <Link to="/login" className="btn-link ghost">
                Log in
              </Link>
            </div>
          </>
        )}
      </section>
    </>
  );
}