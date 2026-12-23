import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, post } from '../../lib/api.js';
import { CATEGORIES, hueFor } from '../../lib/quizMeta.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useToast } from '../../hooks/useToast.jsx';
import Modal from '../../components/Modal.jsx';
import LiveRooms from '../../components/LiveRooms.jsx';

function QuizCard({ quiz, onHost }) {
  return (
    <div className="qcard" style={{ '--hue': hueFor(quiz.category) }}>
      <div className="qcard-band">{quiz.category}</div>
      <div className="qcard-body">
        <h3>{quiz.title}</h3>
        <p className="muted small">{quiz.description}</p>
        <p className="muted small">
          {quiz.questionCount} questions · {quiz.difficulty} · {quiz.plays} plays
        </p>
        <button onClick={() => onHost(quiz)}>Host this quiz</button>
      </div>
    </div>
  );
}

function Grid({ quizzes, onHost }) {
  return (
    <div className="qgrid">
      {quizzes.map((q) => (
        <QuizCard key={q._id} quiz={q} onHost={onHost} />
      ))}
    </div>
  );
}

export default function QuizDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [toast, showToast] = useToast();
  const library = useFetch('/api/quiz/library');
  const leaders = useFetch('/api/quiz/leaderboard');
  const mine = useFetch('/api/me/activity?kind=quiz', { enabled: Boolean(user) });
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [code, setCode] = useState('');
  const [hosting, setHosting] = useState(null);

  const needLogin = () => navigate(`/login?next=${encodeURIComponent('/quiz')}`);

  function enter(roomId) {
    sessionStorage.setItem(`qname:${roomId}`, '1');
    navigate(`/quiz/room/${roomId}`);
  }

  async function joinByCode() {
    if (!user) return needLogin();
    try {
      const { roomId } = await api(`/api/quiz/code/${encodeURIComponent(code.trim())}`);
      enter(roomId);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function host(visibility) {
    try {
      const data = await post('/api/quiz/rooms', { quizId: hosting._id, visibility });
      enter(data.roomId);
    } catch (err) {
      showToast(err.message);
      setHosting(null);
    }
  }

  const quizzes = library.data ?? [];
  const needle = query.trim().toLowerCase();
  const shown = quizzes.filter(
    (q) =>
      (category === 'All' || q.category === category) &&
      (!needle || `${q.title} ${q.description}`.toLowerCase().includes(needle))
  );
  const popular = [...quizzes].sort((a, b) => b.plays - a.plays).slice(0, 4);
  const recent = [...quizzes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  const count = (name) => quizzes.filter((q) => q.category === name).length;
  const startHosting = (quiz) => (user ? setHosting(quiz) : needLogin());

  return (
    <div className="dash-inner">
      <div className="dash-hero">
        <h1>Think fast. Score faster.</h1>
        <p>Every question is worth up to 1000 points. Each second costs you 10.</p>
        <div className="join-box">
          <input
            placeholder="Enter room code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && joinByCode()}
          />
          <button disabled={code.length !== 6} onClick={joinByCode}>
            Join
          </button>
        </div>
      </div>

      {!user && (
        <div className="card notice-bar" style={{ marginTop: 16 }}>
          Browse every quiz freely. <Link to="/login?next=/quiz">Log in</Link> to host or join a game.
        </div>
      )}

      <h2>Live public quiz rooms</h2>
      <LiveRooms
        path="/api/quiz/live"
        onJoin={(room) => enter(room.roomId)}
        emptyText="No public quiz rooms are open. Host one below."
      />

      <h2>Find a quiz</h2>
      <input
        className="search"
        placeholder="Search quizzes"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="chips">
        <button className={category === 'All' ? '' : 'ghost'} onClick={() => setCategory('All')}>
          All ({quizzes.length})
        </button>
        {CATEGORIES.map((name) => (
          <button key={name} className={category === name ? '' : 'ghost'} onClick={() => setCategory(name)}>
            {name} ({count(name)})
          </button>
        ))}
      </div>

      {category === 'All' && !needle && popular.length > 0 && (
        <>
          <h2>Popular quizzes</h2>
          <Grid quizzes={popular} onHost={startHosting} />
          <h2>Recently added</h2>
          <Grid quizzes={recent} onHost={startHosting} />
        </>
      )}

      <h2>Discover quizzes</h2>
      {library.loading && !library.data && <div className="skeleton" style={{ height: 160 }} />}
      {library.data && shown.length === 0 && <div className="empty">No quizzes match.</div>}
      <Grid quizzes={shown} onHost={startHosting} />

      <div className="dash-cols">
        <div>
          <h2>My quiz history</h2>
          {!user && <div className="empty">Log in to see the quizzes you have played.</div>}
          {user && (mine.data ?? []).length === 0 && <div className="empty">No finished quizzes yet.</div>}
          <div className="live-list">
            {(mine.data ?? []).slice(0, 8).map((h) => (
              <div className="live-room" key={h.id}>
                <div>
                  <strong>{h.title}</strong>
                  <div className="muted small">
                    #{h.rank} of {h.players} · {new Date(h.at).toLocaleDateString()}
                  </div>
                </div>
                <strong>{h.score}</strong>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2>Best single games</h2>
          {(leaders.data ?? []).length === 0 && <div className="empty">No scores yet. Finish a quiz to appear here.</div>}
          <div className="live-list">
            {(leaders.data ?? []).map((l, i) => (
              <div className="live-room" key={l._id}>
                <div>
                  <strong>
                    {i + 1}. {l.name}
                  </strong>
                  <div className="muted small">{l.quizTitle}</div>
                </div>
                <strong>{l.score}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {hosting && (
        <Modal title={`Host: ${hosting.title}`} onClose={() => setHosting(null)}>
          <p className="muted">Up to 4 players including you. You approve everyone who joins.</p>
          <div className="host-choices">
            <button className="big" onClick={() => host('public')}>
              Public room
              <small>Listed under live rooms. Anyone can request to join.</small>
            </button>
            <button className="big ghost" onClick={() => host('private')}>
              Private room
              <small>Only people with your link or room code can request access.</small>
            </button>
          </div>
        </Modal>
      )}
      {toast}
    </div>
  );
}