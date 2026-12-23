import { useState } from 'react';

export default function LobbyPanel({ isHost, pending, me, canStart, emit, code, visibility }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <>
      <h3>Lobby</h3>
      <span className="pill">{visibility === 'public' ? 'Public room' : 'Private room'}</span>
      {code && (
        <div className="code-chip">
          <span className="muted small">Room code</span>
          <strong>{code}</strong>
          <button className="ghost" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
      <p className="muted" style={{ margin: '6px 0 12px' }}>
        Share the invite link or code (max 4 players). The host starts once everyone is ready.
      </p>

      {isHost &&
        pending.map((p) => (
          <div className="request" key={p.id}>
            <span>{p.name} wants to join</span>
            <span className="row">
              <button onClick={() => emit('respond-join', { playerId: p.id, accept: true })}>Accept</button>
              <button className="ghost" onClick={() => emit('respond-join', { playerId: p.id, accept: false })}>
                Decline
              </button>
            </span>
          </div>
        ))}

      {isHost ? (
        <button disabled={!canStart} onClick={() => emit('start-race')}>
          Start race
        </button>
      ) : (
        <button onClick={() => emit('set-ready', { ready: !me?.ready })}>
          {me?.ready ? 'Not ready' : "I'm ready"}
        </button>
      )}
    </>
  );
}