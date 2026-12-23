import { useAnalysis } from '../../hooks/useAnalysis.js';
import { Body, PerformanceTable, RankingList, SubmissionOrder, WinnerCard } from './parts.jsx';

export default function ResultsOverlay({ fetchAnalysis, round, selfName, onIndividual, onCompare, onHide }) {
  const state = useAnalysis(fetchAnalysis, 'leaderboard', round);

  return (
    <div className="results-overlay">
      <div className="results-card">
        <div className="modal-head">
          <h2>Round {round} results</h2>
          <button className="ghost" onClick={onHide}>
            Hide
          </button>
        </div>

        <div className="modal-body">
          <Body state={state}>
            {(data) => (
              <>
                <WinnerCard data={data} />
                <h3>Final ranking · {data.problemTitle}</h3>
                <RankingList rows={data.rows} selfName={selfName} />
                <h3>Submission order</h3>
                <SubmissionOrder order={data.order} />
                <h3>Runtime, memory and tests (informational)</h3>
                <PerformanceTable rows={data.rows} />
              </>
            )}
          </Body>
        </div>

        <div className="results-actions">
          <button className="big" onClick={onIndividual}>
            Individual Code Analysis
          </button>
          <button className="big" onClick={onCompare}>
            Compare All Players
          </button>
        </div>
      </div>
    </div>
  );
}