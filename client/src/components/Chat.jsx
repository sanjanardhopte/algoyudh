import { useEffect, useRef, useState } from 'react';

const EMOJIS = ['😀', '😂', '🔥', '👏', '🤯', '😅', '💪', '🎉', '👍', '❤️', '😎', '🤔', '😭', '🙌', '💀', '🚀'];
const REACTIONS = ['👍', '😂', '🔥', '👏', '❤️'];
const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat({ messages, players, selfId, onSend, onReact }) {
  const [text, setText] = useState('');
  const [to, setTo] = useState('');
  const [picker, setPicker] = useState(false);
  const endRef = useRef(null);

  const others = players.filter((p) => p.id !== selfId);
  const target = others.some((p) => p.id === to) ? to : '';

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  function send(event) {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim(), target);
    setText('');
    setPicker(false);
  }

  return (
    <div className="chat">
      <h3>Chat</h3>
      <div className="chat-log">
        {messages.length === 0 && <span className="muted">No messages yet.</span>}
        {messages.map((m) =>
          m.system ? (
            <div key={m.id} className="msg system muted">
              {m.text} <span className="time">{time(m.at)}</span>
            </div>
          ) : (
            <div key={m.id} className={m.toId ? 'msg private' : 'msg'}>
              <div>
                <strong>{m.from}</strong>
                {m.toId && <span className="muted"> → {m.to} (private)</span>}
                <span className="muted time">{time(m.at)}</span>
              </div>
              <div>{m.text}</div>
              <div className="reactions">
                {Object.entries(m.reactions)
                  .filter(([, ids]) => ids.length > 0)
                  .map(([emoji, ids]) => (
                    <button
                      type="button"
                      key={emoji}
                      className={ids.includes(selfId) ? 'chip on' : 'chip'}
                      onClick={() => onReact(m.id, emoji)}
                    >
                      {emoji} {ids.length}
                    </button>
                  ))}
                <span className="react-add">
                  {REACTIONS.map((emoji) => (
                    <button type="button" key={emoji} className="chip" onClick={() => onReact(m.id, emoji)}>
                      {emoji}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      {picker && (
        <div className="emoji-row">
          {EMOJIS.map((emoji) => (
            <button
              type="button"
              className="ghost emoji"
              key={emoji}
              onClick={() => setText((t) => t + emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form className="chat-form" onSubmit={send}>
        <select value={target} onChange={(e) => setTo(e.target.value)}>
          <option value="">Everyone</option>
          {others.map((p) => (
            <option key={p.id} value={p.id}>
              {p.online ? '●' : '○'} {p.name} (private)
            </option>
          ))}
        </select>
        <button type="button" className="ghost emoji" onClick={() => setPicker((open) => !open)}>
          😀
        </button>
        <input
          value={text}
          maxLength={300}
          placeholder="Message"
          onChange={(e) => setText(e.target.value)}
        />
        <button>Send</button>
      </form>
    </div>
  );
}