import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfirm } from '../hooks/useConfirm.jsx';
import Avatar from '../components/Avatar.jsx';
import Notice from '../components/Notice.jsx';
import ArenaPage from './ArenaPage.jsx';

export default function JoinPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const flag = `enter:${roomId}`;
  const [confirmDialog, ask] = useConfirm();
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [entered, setEntered] = useState(() => Boolean(sessionStorage.getItem(flag)));

  useEffect(() => {
    api(`/api/rooms/${roomId}`).then(setRoom).catch((err) => setError(err.message));
  }, [roomId]);

  if (entered) return <ArenaPage roomId={roomId} playerName={user.username} />;
  if (error) return <Notice title="Room unavailable" text={error} />;
  if (!room) return <div className="home">Loading...</div>;
  if (room.status === 'finished') return <Notice title="This match has ended" text="Ask the host to create a new room." />;

  return (
    <div className="home">
      <h1>Join Arena</h1>
      <p className="subtitle">The host has to accept you before you can enter.</p>
      <div className="card row">
        <span className="row">
          <Avatar emoji={user.avatar} size={36} />
          <strong>{user.username}</strong>
        </span>
        <button
          onClick={() => {
            sessionStorage.setItem(flag, '1');
            setEntered(true);
          }}
        >
          Request to join
        </button>
      </div>
      <button
        className="ghost"
        onClick={() =>
          ask(
            { title: 'Leave this page?', text: "Are you sure you don't want to join this battle?", danger: true },
            () => navigate('/coding')
          )
        }
      >
        Back to Coding Arena
      </button>
      {confirmDialog}
    </div>
  );
}