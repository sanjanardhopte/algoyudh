export default function Gate({ phase, flash, secs }) {
  if (phase !== 'lobby' && phase !== 'countdown' && !flash) return null;

  return (
    <div className={`gate${flash ? ' go' : ''}`}>
      {phase === 'lobby' && (
        <>
          <h2>Waiting in the lobby</h2>
          <p className="muted">Accept players, get everyone ready, then the host starts.</p>
        </>
      )}
      {phase === 'countdown' && (
        <>
          <p className="gate-word">{secs > 3 ? 'Ready' : 'Steady'}</p>
          <p className="gate-count" key={secs}>
            {secs}
          </p>
        </>
      )}
      {flash && <p className="gate-go">GO!</p>}
    </div>
  );
}