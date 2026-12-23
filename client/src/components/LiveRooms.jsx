import { useFetch } from '../hooks/useFetch.js';
import RoomCard from './RoomCard.jsx';

export default function LiveRooms({ path, onJoin, emptyText, limit }) {
  const { data, loading } = useFetch(path, { every: 5000 });

  if (loading && !data) {
    return (
      <div className="room-grid">
        <div className="skeleton room-skel" />
        <div className="skeleton room-skel" />
      </div>
    );
  }

  const rooms = (data ?? []).slice(0, limit);
  if (rooms.length === 0) return <div className="empty">{emptyText}</div>;

  return (
    <div className="room-grid">
      {rooms.map((room) => (
        <RoomCard key={room.roomId} room={room} onJoin={onJoin} />
      ))}
    </div>
  );
}