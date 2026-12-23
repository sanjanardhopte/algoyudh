export const rooms = new Map();

export const newRoom = (id, visibility = 'private', code = null) => ({
  id,
  visibility,
  code,
  phase: 'lobby',
  round: 0,
  hostId: null,
  players: new Map(),
  problem: null,
  usedProblems: [],
  startAt: null,
  endedMs: null,
  result: null,
  endVote: null,
  messages: [],
  goTimer: null,
  capTimer: null,
  cleanup: null
});

export const members = (room) => [...room.players.values()].filter((p) => p.accepted);
export const active = (room) => members(room).filter((p) => !p.left);
export const hostOf = (room) => [...room.players.values()].find((p) => p.id === room.hostId);
export const anyOnline = (room) => [...room.players.values()].some((p) => p.online);
export const canSee = (message, player) =>
  !message.toId || message.toId === player.id || message.fromId === player.id;