import { useEffect, useState } from 'react';
import { mmss, TYPE_LABELS } from '../../lib/quizMeta.js';
import { addHistory, addRecent } from '../../lib/quizLocal.js';
import { sounds, useMute } from '../../lib/sound.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useToast } from '../../hooks/useToast.jsx';
import { useConfirm } from '../../hooks/useConfirm.jsx';
import { useNow } from '../../hooks/useNow.js';
import { useQuizSocket } from '../../hooks/useQuizSocket.js';
import Notice from '../../components/Notice.jsx';
import ThemeSwitch from '../../components/ThemeSwitch.jsx';
import { Confetti } from '../../components/fx.jsx';
import LiveBoard from '../../components/quiz/LiveBoard.jsx';
import QuestionView from '../../components/quiz/QuestionView.jsx';
import ScorePop from '../../components/quiz/ScorePop.jsx';
import QuizLobby from '../../components/quiz/QuizLobby.jsx';
import FinalResults from '../../components/quiz/FinalResults.jsx';
import RevealCard from '../../components/quiz/RevealCard.jsx';

export default function QuizArena({ roomId, playerName }) {
  const [theme, setTheme] = useTheme();
  const [toast, showToast] = useToast();
  const [confirmDialog, ask] = useConfirm();
  const [muted, toggleMute] = useMute();
  const { state, clock, gone, popup, error, emit, answer, leave } = useQuizSocket({ roomId, playerName, showToast });
  const [dismissed, setDismissed] = useState(0);
  const now = useNow(100);

  const phase = state?.phase;
  const myRow = state?.board.find((r) => r.id === state.you);
  const secsToStart = clock.startsAt ? Math.ceil((clock.startsAt - now) / 1000) : 0;
  const qLeft = clock.questionEndsAt ? Math.ceil((clock.questionEndsAt - now) / 1000) : 0;

  useEffect(() => {
    if (phase === 'countdown' && secsToStart > 0) sounds.tick();
  }, [secsToStart, phase]);

  useEffect(() => {
    if (phase === 'question' && qLeft > 0 && qLeft <= 5) sounds.tick();
  }, [qLeft, phase]);

  useEffect(() => {
    if (phase === 'question' && state.qIndex === 0) sounds.go();
  }, [phase, state?.qIndex]);

  useEffect(() => {
    if (state?.accepted) {
      addRecent({ quizId: state.quiz.id, title: state.quiz.title, category: state.quiz.category, at: Date.now() });
    }
  }, [state?.accepted]);

  useEffect(() => {
    if (phase !== 'finished' || !myRow) return;
    addHistory({
      roomId, title: state.quiz.title, score: myRow.score, rank: myRow.rank, players: state.board.length, at: Date.now()
    });
    if (myRow.rank === 1 && myRow.score > 0) sounds.win();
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
              ask({ title: 'Cancel your join request?', text: "Are you sure you don't want to join this quiz?", danger: true }, leave)
            }
          >
            Back to home
          </button>
        </Notice>
        {confirmDialog}
      </>
    );
  }

  const { question, mine, reveal, quiz } = state;
  const showPop = popup && popup.id !== dismissed;
  const winnerBurst = phase === 'finished' && myRow?.rank === 1 && myRow.score > 0;
  const pct = clock.questionTotalMs ? Math.max(0, ((clock.questionEndsAt - now) / clock.questionTotalMs) * 100) : 0;
  const goFlash = phase === 'question' && state.qIndex === 0 && clock.questionStartedAt && now - clock.questionStartedAt < 900;

  const copy = (text, message) =>
    navigator.clipboard.writeText(text).then(() => showToast(message), () => showToast('Copy failed'));

  function leaveClick() {
    if (phase === 'finished') return leave();
    ask({ title: 'Leave the quiz?', text: 'You will not be able to rejoin this room.', danger: true }, leave);
  }

  return (
    <div className="qz-page">
      <header className="arena-header">
        <strong className="brand">
          Quiz · {quiz.title}
          {question && <span className="muted"> · Q {state.qIndex + 1}/{quiz.count}</span>}
        </strong>
        <div className="row">
          {state.overallLeftMs != null && <span className="clock">⏱ {mmss(clock.overallEndsAt - now)}</span>}
          <button className="ghost icon" onClick={toggleMute} aria-label="Toggle sound">
            {muted ? '🔇' : '🔊'}
          </button>
          <ThemeSwitch theme={theme} setTheme={setTheme} />
          <button className="ghost danger" onClick={leaveClick}>
            {phase === 'finished' ? 'Exit' : 'Leave'}
          </button>
        </div>
      </header>

      {phase === 'lobby' && (
        <QuizLobby
          state={state}
          emit={emit}
          onCopyLink={() => copy(window.location.href, 'Invite link copied')}
          onCopyCode={() => copy(state.code, 'Room code copied')}
        />
      )}

      {phase === 'countdown' && (
        <div className="qz-countdown">
          <p className="word">{secsToStart > 3 ? 'READY' : 'STEADY'}</p>
          <p className="num" key={secsToStart}>{Math.max(1, secsToStart)}</p>
        </div>
      )}

      {(phase === 'question' || phase === 'reveal') && question && (
        <div className="qz-body">
          <main className="qz-main">
            {phase === 'question' && (
              <div className="qz-timer">
                <div className={`fill${qLeft <= 5 ? ' low' : ''}`} style={{ width: `${pct}%` }} />
              </div>
            )}
            <div className="qz-meta">
              <span className="pill">{TYPE_LABELS[question.type]}</span>
              {phase === 'question' && <span className="qz-left">{Math.max(0, qLeft)}s</span>}
            </div>

            <QuestionView
              key={question.index}
              question={question}
              locked={phase !== 'question' || mine?.answered}
              reveal={reveal}
              onAnswer={(value) => answer(question.index, value)}
            />

            {phase === 'question' && mine?.answered && (
              <p className="muted">Answer locked in. Waiting for the others...</p>
            )}

            {phase === 'reveal' && reveal && (
              <RevealCard question={question} mine={mine} reveal={reveal} row={myRow} />
            )}
          </main>

          <aside className="qz-side">
            <h3>Leaderboard</h3>
            <LiveBoard rows={state.board} selfId={state.you} />
          </aside>
        </div>
      )}

      {phase === 'finished' && <FinalResults state={state} onExit={leave} />}

      {goFlash && <div className="qz-go">GO!</div>}
      {showPop && <ScorePop popup={popup} onDone={() => setDismissed(popup.id)} />}
      <Confetti fire={popup?.correct ? popup.id : 0} />
      <Confetti fire={winnerBurst ? 1 : 0} />
      {confirmDialog}
      {toast}
    </div>
  );
}