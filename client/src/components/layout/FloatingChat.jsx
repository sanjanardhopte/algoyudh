import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext.jsx';
import { SOCKET_URL, socketAuth } from '../../lib/api.js';
import { sounds } from '../../lib/sound.js';
import Avatar from '../Avatar.jsx';

const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function FloatingChat() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [online, setOnline] = useState(0);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState('');
  const socketRef = useRef(null);
  const openRef = useRef(open);
  const selfRef = useRef(user?.id);
  const endRef = useRef(null);
  openRef.current = open;
  selfRef.current = user?.id;

  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: socketAuth });
    socketRef.current = socket;

    socket.on('connect', () =>
      socket.emit('global:join', {}, (res) => {
        setMessages(res.history);
        setOnline(res.online);
      })
    );
    socket.on('global:online', setOnline);
    socket.on('global:message', (message) => {
      setMessages((prev) => [...prev.slice(-99), message]);
      if (message.userId === selfRef.current) return;
      sounds.chat();
      if (!openRef.current) setUnread((n) => n + 1);
    });

    return () => socket.disconnect();
  }, [user?.id]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      endRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, messages]);

  function send(event) {
    event.preventDefault();
    if (!text.trim() || !user) return;
    socketRef.current?.emit('global:send', { text: text.trim() });
    setText('');
  }

  return (
    <>
      {open && (
        <section className="fchat" aria-label="Community chat">
          <header className="fchat-head">
            <div>
              <strong>Community chat</strong>
              <div className="muted small">● {online} online</div>
            </div>
            <button className="ghost icon" onClick={() => setOpen(false)} aria-label="Close chat">
              ✕
            </button>
          </header>

          <div className="fchat-log">
            {messages.length === 0 && <div className="muted small">No messages yet. Say hi!</div>}
            {messages.map((m) => (
              <div key={m.id} className={m.userId === user?.id ? 'fmsg mine' : 'fmsg'}>
                <Avatar emoji={m.avatar} size={28} />
                <div>
                  <div className="small">
                    <strong>{m.username}</strong> <span className="muted">{time(m.at)}</span>
                  </div>
                  <div className="fmsg-text">{m.text}</div>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {user ? (
            <form className="fchat-form" onSubmit={send}>
              <input value={text} maxLength={300} placeholder="Message everyone" onChange={(e) => setText(e.target.value)} />
              <button disabled={!text.trim()}>Send</button>
            </form>
          ) : (
            <div className="fchat-guest">
              <Link to="/login">Log in</Link> to join the conversation.
            </div>
          )}
        </section>
      )}

      <button className="fchat-btn" onClick={() => setOpen((o) => !o)} aria-label="Open chat">
        💬
        {unread > 0 && <span className="fchat-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
    </>
  );
}