import { useAnalysis } from '../../hooks/useAnalysis.js';
import Modal from '../Modal.jsx';
import { Body, PerformanceBars, PerformanceTable, RankingList, SubmissionOrder } from './parts.jsx';

export default function LeaderboardPanel({ fetchAnalysis, round, selfName, onClose }) {
  const state = useAnalysis(fetchAnalysis, 'leaderboard', round);

  return (
    <Modal title="Compare all players" onClose={onClose}>
      <Body state={state}>
        {(data) => (
          <>
            <p className="subtitle">
              {data.problemTitle} · Ranking is decided only by the earliest correct submission.
            </p>
            <h3>Final ranking</h3>
            <RankingList rows={data.rows} selfName={selfName} />
            <h3>Submission order</h3>
            <SubmissionOrder order={data.order} />
            <h3>Performance (informational, does not affect ranking)</h3>
            <PerformanceTable rows={data.rows} />
            <PerformanceBars rows={data.rows} />
          </>
        )}
      </Body>
    </Modal>
  );
}