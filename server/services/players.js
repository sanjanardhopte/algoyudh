import { rooms, active } from '../state/rooms.js';
import { addSystem, pushState } from './messaging.js';
import { closeRoom } from './lifecycle.js';
import { cancelCountdown, checkFinalize, finalize } from './match.js';
import { cancelVote, resolveVote } from './endgame.js';

export function removePlayer(room, player, verb) {
  if (rooms.get(room.id) !== room || player.left) return;
  clearTimeout(player.leaveTimer);
  const wasMember = player.accepted;
  const wasHost = room.hostId === player.id;

  if (room.phase === 'lobby') {
    room.players.delete(player.key);
  } else {
    player.left = true;
    player.ready = false;
    if (player.status === 'coding' || player.status === 'running') player.status = 'left';
  }
  player.online = false;
  player.socketId = null;

  const rest = active(room);
  if (rest.length === 0) {
    finalize(room);
    return closeRoom(room, 'Room closed', 'Everyone has left this room.');
  }

  if (wasMember) addSystem(room, `${player.name} ${verb}`, 'leave');

  if (wasHost) {
    const next = rest.find((p) => p.online) ?? rest[0];
    room.hostId = next.id;
    cancelVote(room);
    addSystem(room, `${next.name} is now the host`, 'info');
  }

  if (room.phase === 'countdown' && rest.filter((p) => p.online).length < 2) cancelCountdown(room);
  if (room.endVote) resolveVote(room);

  if (rooms.get(room.id) !== room) return;
  pushState(room);
  checkFinalize(room);
}