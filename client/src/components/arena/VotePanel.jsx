export default function VotePanel({ vote, isHost, emit }) {
  return (
    <div className="card vote">
      {isHost && vote.status === 'open' && (
        <>
          <p>
            Waiting for approval: {vote.approved}/{vote.total} approved.
          </p>
          <button className="ghost" onClick={() => emit('cancel-end')}>
            Cancel
          </button>
        </>
      )}
      {isHost && vote.status === 'blocked' && (
        <>
          <p>
            Not everyone approved ({vote.approved} yes, {vote.declined} no,{' '}
            {vote.total - vote.approved - vote.declined} no answer).
          </p>
          <div className="controls">
            <button onClick={() => emit('force-end')}>End session anyway</button>
            <button className="ghost" onClick={() => emit('cancel-end')}>
              Keep playing
            </button>
          </div>
          <p className="muted small">
            Ending anyway makes the room read-only. Players press Exit when done reviewing.
          </p>
        </>
      )}
      {!isHost && vote.status === 'open' && vote.myVote === null && (
        <>
          <p>The host wants to end the game.</p>
          <div className="controls">
            <button onClick={() => emit('vote-end', { approve: true })}>Approve</button>
            <button className="ghost" onClick={() => emit('vote-end', { approve: false })}>
              Decline
            </button>
          </div>
        </>
      )}
      {!isHost && vote.status === 'open' && vote.myVote !== null && (
        <p className="muted">You {vote.myVote ? 'approved' : 'declined'}. Waiting for the others...</p>
      )}
      {!isHost && vote.status === 'blocked' && <p className="muted">Waiting for the host to decide...</p>}
    </div>
  );
}