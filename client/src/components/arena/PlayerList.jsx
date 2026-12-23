import { fmt } from '../../lib/format.js';

function statusText(player, phase, hostId) {
  if (player.left) return 'left';
  if (phase === 'lobby') return player.id === hostId ? 'host' : player.ready ? 'ready' : 'not ready';
  if (player.status === 'solved') return `solved ${fmt(player.solvedAtMs)}`;
  if (player.status === 'gaveup') return 'gave up';
  if (player.status === 'running') return 'running...';
  return player.total > 0 ? `${player.passed}/${player.total}` : 'coding';
}

export default function PlayerList({ roster, selfId, hostId, phase }) {
  return (
    <>
      <h3 style={{ margin: '18px 0 8px' }}>Players</h3>
      {roster.map((p) => (
        <div className={p.left ? 'player gone' : 'player'} key={p.id}>
          <span>
            <span className={p.online && !p.left ? 'dot on' : 'dot'} /> {p.name}
            {p.id === selfId && ' (you)'}
            {p.id === hostId && !p.left && ' ★'}
          </span>
          <span>{statusText(p, phase, hostId)}</span>
        </div>
      ))}
    </>
  );
}