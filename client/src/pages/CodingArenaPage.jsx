import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, post } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.jsx';
import LiveRooms from '../components/LiveRooms.jsx';

export default function CodingArenaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [toast, showToast] = useToast();
  const [tab, setTab] = useState(params.get('code') ? 'private' : 'public');
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase());
  const [busy, setBusy] = useState(false);
  const autoRef = useRef(false);

  const needLogin = (next) => navigate(`/login?next=${encodeURIComponent(next)}`);

  function enter(roomId) {
    sessionStorage.setItem(`enter:${roomId}`, '1');
    navigate(`/coding/room/${roomId}`);
  }

  async function create(visibility) {
    if (!user) return needLogin(`/coding?create=${visibility}`);
    setBusy(true);
    try {
      const { roomId } = await post('/api/rooms', { visibility });
      enter(roomId);
    } catch (err) {
      showToast(err.message);
      setBusy(false);
    }
  }

  async function joinByCode() {
    if (!user) return needLogin(`/coding?code=${code}`);
    try {
      const { roomId } = await api(`/api/rooms/code/${encodeURIComponent(code.trim())}`);
      enter(roomId);
    } catch (err) {
      showToast(err.message);
    }
  }

  // after logging in from a "create room" click, finish what the visitor started
  useEffect(() => {
    const want = params.get('create');
    if (!want || !user || autoRef.current) return;
    autoRef.current = true;
    setParams({}, { replace: true });
    create(want === 'public' ? 'public' : 'private');
  }, [user]);

  return (
    <>
      <section className="arena-hero coding">
        <span className="game-icon">{'</>'}</span>
        <div>
          <h1>Coding Arena</h1>
          <p className="lead">Challenge your coding skills in real time. Up to 4 players, one problem, fastest correct solution wins.</p>
        </div>
      </section>

      {!user && (
        <div className="card notice-bar">
          You can browse rooms freely. <Link to="/login?next=/coding">Log in</Link> to create or join one.
        </div>
      )}

      <div className="tabbar big">
        <button className={tab === 'public' ? '' : 'ghost'} onClick={() => setTab('public')}>
          🌐 Public rooms
        </button>
        <button className={tab === 'private' ? '' : 'ghost'} onClick={() => setTab('private')}>
          🔒 Private rooms
        </button>
        <span className="grow" />
        <button disabled={busy} onClick={() => create(tab)}>
          {busy ? 'Creating...' : `Create ${tab} room +`}
        </button>
      </div>

      {tab === 'public' && (
        <>
          <h2 className="sec-title">
            <span className="live-dot" /> Live public rooms
          </h2>
          <LiveRooms path="/api/rooms/live" onJoin={(room) => enter(room.roomId)} emptyText="No public rooms are open. Create one and invite friends." />
        </>
      )}

      {tab === 'private' && (
        <div className="two-col">
          <div className="card">
            <h3>Join with a room code</h3>
            <p className="muted">Ask the host for the 6-letter code, or open their invite link.</p>
            <div className="join-box">
              <input
                placeholder="ROOM CODE"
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
          <div className="card">
            <h3>Host a private room</h3>
            <p className="muted">Only people with your code or link can request access. You approve every player.</p>
            <button disabled={busy} onClick={() => create('private')}>
              Create private room
            </button>
          </div>
        </div>
      )}

      <h2 className="sec-title">How it works</h2>
      <section className="steps">
        {[
          ['1', 'Join a room', 'Pick a public room or use a private code.'],
          ['2', 'Wait for players', 'The host approves requests. Chat while you wait.'],
          ['3', 'Start and compete', 'Ready, Steady, GO! Earliest fully accepted solution wins.']
        ].map(([n, title, text]) => (
          <div className="step" key={n}>
            <span className="step-n">{n}</span>
            <strong>{title}</strong>
            <p className="muted">{text}</p>
          </div>
        ))}
      </section>
      {toast}
    </>
  );
}