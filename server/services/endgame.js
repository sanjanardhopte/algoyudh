import { active } from '../state/rooms.js';
import { addSystem } from './messaging.js';
import { closeRoom } from './lifecycle.js';

export function cancelVote(room) {
  clearTimeout(room.endVote?.timer);
  room.endVote = null;
}

export function resolveVote(room) {
  const vote = room.endVote;
  if (!vote || vote.status !== 'open') return;
  const voters = active(room).filter((p) => p.id !== room.hostId);

  if (voters.some((p) => vote.votes.get(p.id) === false)) {
    vote.status = 'blocked';
    clearTimeout(vote.timer);
    addSystem(room, 'Not everyone approved ending the game.', 'info');
  } else if (voters.every((p) => vote.votes.get(p.id) === true)) {
    closeRoom(room, 'Game ended', 'Everyone approved. The host ended the game.');
  }
}