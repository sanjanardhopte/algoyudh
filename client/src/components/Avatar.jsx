export default function Avatar({ emoji = '🦊', size = 32 }) {
  return (
    <span className="avatar" style={{ '--s': `${size}px` }} aria-hidden="true">
      {emoji}
    </span>
  );
}