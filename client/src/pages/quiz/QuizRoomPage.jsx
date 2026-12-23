import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useConfirm } from '../../hooks/useConfirm.jsx';
import Avatar from '../../components/Avatar.jsx';
import Notice from '../../components/Notice.jsx';
import QuizArena from './QuizArena.jsx';

export default function QuizRoomPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const flag = `qname:${roomId}`;
  const [confirmDialog, ask] = useConfirm();
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [entered, setEntered] = useState(() => Boolean(sessionStorage.getItem(flag)));

  useEffect(() => {
    api(`/api/quiz/rooms/${roomId}`).then(setRoom).catch((err) => setError(err.message));
  }, [roomId]);

  if (entered) return <QuizArena roomId={roomId} playerName={user.username} />;
  if (error) return <Notice title="Quiz room unavailable" text={error} />;
  if (!room) return <div className="home">Loading...</div>;
  if (room.status !== 'open') return <Notice title="This quiz has already started" text="Ask the host to open a new room." />;

  return (
    <div className="home">
      <h1>Join Quiz</h1>
      <p className="subtitle">
        {room.title} · {room.visibility === 'public' ? 'Public' : 'Private'} room. The host has to accept you.
      </p>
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
            { title: 'Leave this page?', text: "Are you sure you don't want to join this quiz?", danger: true },
            () => navigate('/quiz')
          )
        }
      >
        Back to Quiz Arena
      </button>
      {confirmDialog}
    </div>
  );
}