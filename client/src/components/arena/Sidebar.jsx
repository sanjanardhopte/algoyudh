import { fmt } from '../../lib/format.js';
import Chat from '../Chat.jsx';
import LobbyPanel from './LobbyPanel.jsx';
import PlayerList from './PlayerList.jsx';
import VotePanel from './VotePanel.jsx';

export default function Sidebar({
  state, roster, pending, present, me, isHost, messages, emit,
  onOpen, resultsHidden, onShowResults, canStart, canNewRound
}) {
  const { phase, problem, vote, hostId } = state;
  const match = state.result;
  const over = phase === 'finished' || phase === 'ended';

  return (
    <aside className="sidebar">
      {over && match && (
        <div className="winner">
          {match.outcome === 'winner' && `🏆 Winner: ${match.winner} (${fmt(match.winningTimeMs)})`}
          {match.outcome === 'no-winner' && 'Round over: nobody solved it'}
          {match.outcome === 'everyone-left' && 'Everyone left the match'}
        </div>
      )}

      {phase === 'ended' && (
        <p className="muted" style={{ marginBottom: 12 }}>
          The host ended the session. The editor is read-only. Press Exit when you finish reviewing.
        </p>
      )}

      {over && (
        <div className="controls">
          <button onClick={() => onOpen('mine')}>My code analysis</button>
          <button className="ghost" onClick={() => onOpen('board')}>
            Leaderboard
          </button>
          {resultsHidden && (
            <button className="ghost" onClick={onShowResults}>
              Show results
            </button>
          )}
        </div>
      )}

      {phase === 'finished' && isHost && !vote && (
        <div className="controls">
          <button disabled={!canNewRound} onClick={() => emit('new-round')}>
            New round
          </button>
          <button className="ghost" onClick={() => emit('end-game')}>
            End game
          </button>
        </div>
      )}

      {phase === 'finished' && vote && <VotePanel vote={vote} isHost={isHost} emit={emit} />}

      {problem && (
        <>
          <h3>Problem</h3>
          <p className="statement">{problem.description}</p>
          {problem.inputFormat && (<><strong>Input</strong><p className="muted">{problem.inputFormat}</p></>)}
          {problem.outputFormat && (<><strong>Output</strong><p className="muted">{problem.outputFormat}</p></>)}
          {problem.constraints && (<><strong>Constraints</strong><pre>{problem.constraints}</pre></>)}
          <strong>Sample Input</strong>
          <pre>{problem.sampleInput}</pre>
          <strong>Sample Output</strong>
          <pre>{problem.sampleOutput}</pre>
        </>
      )}

      {phase === 'lobby' && (
        <LobbyPanel
          isHost={isHost}
          pending={pending}
          me={me}
          canStart={canStart}
          emit={emit}
          code={state.code}
          visibility={state.visibility}
        />
      )}
      {phase === 'countdown' && <p className="muted">The problem appears at GO.</p>}

      <PlayerList roster={roster} selfId={state.you} hostId={hostId} phase={phase} />

      <Chat
        messages={messages}
        players={present}
        selfId={state.you}
        onSend={(text, to) => emit('chat', { text, ...(to ? { to } : {}) })}
        onReact={(messageId, emoji) => emit('react', { messageId, emoji })}
      />
    </aside>
  );
}