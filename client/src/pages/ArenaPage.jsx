import { useEffect, useRef, useState } from 'react';
import { STUBS } from '../lib/constants.js';
import { fmt } from '../lib/format.js';
import { drag } from '../lib/drag.js';
import { deriveRoster } from '../lib/roster.js';
import { sounds, useMute } from '../lib/sound.js';
import { useTheme } from '../hooks/useTheme.js';
import { useToast } from '../hooks/useToast.jsx';
import { useClock } from '../hooks/useClock.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useArenaSocket } from '../hooks/useArenaSocket.js';
import Notice from '../components/Notice.jsx';
import { Confetti } from '../components/fx.jsx';
import Header from '../components/arena/Header.jsx';
import Sidebar from '../components/arena/Sidebar.jsx';
import EditorPane from '../components/arena/EditorPane.jsx';
import ResultsOverlay from '../components/results/ResultsOverlay.jsx';
import IndividualPanel from '../components/results/IndividualPanel.jsx';
import LeaderboardPanel from '../components/results/LeaderboardPanel.jsx';

export default function ArenaPage({ roomId, playerName }) {
  const [theme, setTheme] = useTheme();
  const [toast, showToast] = useToast();
  const [confirmDialog, ask] = useConfirm();
  const [muted, toggleMute] = useMute();
  const arena = useArenaSocket({ roomId, playerName, showToast });
  const { state, gone, messages, result, error, busy, startAt, feedback, emit } = arena;

  const [language, setLanguage] = useState('python');
  const [drafts, setDrafts] = useState(STUBS);
  const [panel, setPanel] = useState(null);
  const [showResults, setShowResults] = useState(true);
  const [burst, setBurst] = useState(0);
  const [sidebarWidth, setSidebarWidth] = useState(380);
  const prevPhase = useRef(null);
  const diff = useClock(startAt);

  const phase = state?.phase;
  const secs = phase === 'countdown' && diff !== null ? Math.max(1, Math.ceil(-diff / 1000)) : 0;

  useEffect(() => {
    if (secs) sounds.tick();
  }, [secs]);

  useEffect(() => {
    const before = prevPhase.current;
    prevPhase.current = phase ?? null;
    if (!before || before === phase) return;

    if (phase === 'live') sounds.go();
    if (phase === 'countdown' && before === 'finished') {
      setDrafts(STUBS);
      setPanel(null);
      setShowResults(true);
      arena.resetRound();
    }
    if (phase === 'finished') {
      setShowResults(true);
      if (state.result?.outcome === 'winner') {
        sounds.win();
        if (state.result.winner === playerName) setBurst((n) => n + 1);
      } else {
        sounds.fail();
      }
    }
    if (phase === 'ended') setShowResults(false);
  }, [phase]);

  if (gone) return <Notice title={gone.title} text={gone.text} />;
  if (!state) return <Notice title="Connecting..." text={error} />;

  if (!state.accepted) {
    return (
      <>
        <Notice title="Waiting for the host" text="The host must accept you before you can enter." showHome={false}>
          <button
            className="ghost"
            onClick={() =>
              ask(
                {
                  title: 'Cancel your join request?',
                  text: "Are you sure you don't want to join this battle?",
                  confirmLabel: 'Confirm',
                  danger: true
                },
                arena.leave
              )
            }
          >
            Back to home
          </button>
        </Notice>
        {confirmDialog}
      </>
    );
  }

  const derived = deriveRoster(state);
  const { me, online } = derived;
  const { problem } = state;
  const live = phase === 'live';
  const over = phase === 'finished' || phase === 'ended';
  const canAct = live && me?.status === 'coding' && !busy;
  const flash = live && diff !== null && diff < 800;
  const clockText = over ? fmt(state.clock?.frozenMs) : fmt(diff ?? 0);
  const canStart = online.length >= 2 && online.every((p) => p.id === state.hostId || p.ready);

  function run(event) {
    arena.begin();
    sounds.submit();
    emit(event, { language, code: drafts[language] });
  }

  function giveUp() {
    ask(
      {
        title: 'Give up this round?',
        text: 'You will not be able to submit again this round.',
        confirmLabel: 'Confirm',
        danger: true
      },
      () => emit('give-up')
    );
  }

  function leave() {
    if (phase === 'ended') return arena.leave();
    ask(
      {
        title: 'Leave the battle?',
        text: 'You will not be able to rejoin this room.',
        confirmLabel: 'Confirm',
        danger: true
      },
      arena.leave
    );
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.href).then(
      () => showToast('Invite link copied'),
      () => showToast('Copy failed, copy the address bar instead')
    );
  }

  const dragSidebar = drag((e) => setSidebarWidth(Math.min(700, Math.max(240, e.clientX))));

  return (
    <div className="arena">
      <Header
        title={problem ? problem.title : 'Room'}
        round={problem ? state.round : 0}
        clockText={clockText}
        muted={muted}
        onToggleMute={toggleMute}
        theme={theme}
        setTheme={setTheme}
        showInvite={phase !== 'ended'}
        onCopy={copyLink}
        leaveLabel={phase === 'ended' ? 'Exit' : 'Leave Battle'}
        onLeave={leave}
      />

      <div className="arena-grid" style={{ gridTemplateColumns: `${sidebarWidth}px 6px minmax(0, 1fr)` }}>
        <Sidebar
          state={state}
          {...derived}
          messages={messages}
          emit={emit}
          onOpen={setPanel}
          resultsHidden={phase === 'finished' && !showResults}
          onShowResults={() => setShowResults(true)}
          canStart={canStart}
          canNewRound={online.length >= 2}
        />

        <div className="divider" onPointerDown={dragSidebar} />

        <EditorPane
          phase={phase}
          live={live}
          flash={flash}
          secs={secs}
          problem={problem}
          theme={theme}
          language={language}
          setLanguage={setLanguage}
          drafts={drafts}
          setDrafts={setDrafts}
          canAct={canAct}
          me={me}
          onRun={run}
          onGiveUp={giveUp}
          result={result}
          error={error}
          feedback={feedback}
        >
          {phase === 'finished' && showResults && (
            <ResultsOverlay
              fetchAnalysis={arena.fetchAnalysis}
              round={state.round}
              selfName={playerName}
              onIndividual={() => setPanel('mine')}
              onCompare={() => setPanel('board')}
              onHide={() => setShowResults(false)}
            />
          )}
        </EditorPane>
      </div>

      {panel === 'mine' && (
        <IndividualPanel fetchAnalysis={arena.fetchAnalysis} round={state.round} onClose={() => setPanel(null)} />
      )}
      {panel === 'board' && (
        <LeaderboardPanel
          fetchAnalysis={arena.fetchAnalysis}
          round={state.round}
          selfName={playerName}
          onClose={() => setPanel(null)}
        />
      )}

      <Confetti fire={burst} />
      {confirmDialog}
      {toast}
    </div>
  );
}