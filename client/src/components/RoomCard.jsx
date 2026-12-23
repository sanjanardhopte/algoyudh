export default function RoomCard({ room, onJoin }) {
  return (
    <div className="room-card">
      <div className="room-top">
        <strong>{room.title}</strong>
        <span className="status">Open</span>
      </div>
      <div className="muted small">
        Host: {room.host}
        {room.category && ` · ${room.category}`}
      </div>
      <div className="slots">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < room.players ? 'slot-dot on' : 'slot-dot'} />
        ))}
        <span className="muted small">
          {room.players}/4 · {room.slots} open
        </span>
      </div>
      <button onClick={() => onJoin(room)}>Join room</button>
    </div>
  );
}