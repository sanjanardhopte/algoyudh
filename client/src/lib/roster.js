export function deriveRoster(state) {
  const roster = state.players.filter((p) => p.accepted);
  const present = roster.filter((p) => !p.left);
  return {
    roster,
    present,
    pending: state.players.filter((p) => !p.accepted),
    me: roster.find((p) => p.id === state.you),
    isHost: state.hostId === state.you,
    online: present.filter((p) => p.online)
  };
}