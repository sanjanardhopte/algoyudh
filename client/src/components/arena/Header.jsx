import ThemeSwitch from '../ThemeSwitch.jsx';

export default function Header({
  title, round, clockText, muted, onToggleMute, theme, setTheme,
  showInvite, onCopy, leaveLabel, onLeave
}) {
  return (
    <header className="arena-header">
      <strong className="brand">
        AlgoYudh · {title}
        {round > 0 && <span className="muted"> · Round {round}</span>}
      </strong>
      <div className="row">
        <span className="clock">{clockText}</span>
        <button className="ghost icon" onClick={onToggleMute} aria-label="Toggle sound">
          {muted ? '🔇' : '🔊'}
        </button>
        <ThemeSwitch theme={theme} setTheme={setTheme} />
        {showInvite && <button onClick={onCopy}>Copy Invite Link</button>}
        <button className="ghost danger" onClick={onLeave}>
          {leaveLabel}
        </button>
      </div>
    </header>
  );
}