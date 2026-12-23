import { useAnalysis } from '../../hooks/useAnalysis.js';
import { fmt, mem, msText } from '../../lib/format.js';
import Modal from '../Modal.jsx';
import { Body, Stat } from './parts.jsx';

const ICON = { good: '✔', tip: '💡', warn: '⚠' };

export default function IndividualPanel({ fetchAnalysis, round, onClose }) {
  const state = useAnalysis(fetchAnalysis, 'individual', round);

  return (
    <Modal title="My code analysis" onClose={onClose}>
      <Body state={state}>
        {(data) => {
          if (!data.best) {
            return <p className="muted">You made no submissions this round, so there is no code to analyse.</p>;
          }
          const { best, analysis, history } = data;
          const { metrics, complexity, findings, readability } = analysis;

          return (
            <>
              <p className="subtitle">{data.problemTitle}</p>
              <div className="stats-grid">
                <Stat label="Language" value={best.language} />
                <Stat label="Tests" value={`${best.passedCount}/${best.totalCount}`} />
                <Stat label="Runtime" value={msText(best.totalTimeMs)} />
                <Stat label="Memory (approx.)" value={mem(best.maxMemoryKb)} />
                <Stat label="Submitted at" value={fmt(best.elapsedMs)} />
                <Stat label="Readability" value={readability} />
              </div>

              <h3>Complexity (estimate)</h3>
              <div className="stats-grid">
                <Stat label="Time" value={complexity.time} />
                <Stat label="Space" value={complexity.space} />
              </div>
              {complexity.notes.map((note) => (
                <p className="muted small" key={note}>
                  {note}
                </p>
              ))}

              <h3>Style and structure</h3>
              <div className="stats-grid">
                <Stat label="Lines" value={metrics.lines} />
                <Stat label="Code lines" value={metrics.codeLines} />
                <Stat label="Comment lines" value={metrics.commentLines} />
                <Stat label="Avg line length" value={metrics.avgLineLength} />
                <Stat label="Max nesting" value={metrics.maxNesting} />
                <Stat label="Loop depth" value={metrics.loopDepth} />
              </div>

              <h3>Feedback</h3>
              <ul className="findings">
                {findings.length === 0 && <li className="muted">Nothing notable found.</li>}
                {findings.map((f, i) => (
                  <li key={i} className={f.level}>
                    <span>{ICON[f.level]}</span> {f.text}
                  </li>
                ))}
              </ul>
              <p className="muted small">
                This is automated static analysis, not a human review. Treat it as a starting point.
              </p>

              <h3>Your submissions</h3>
              {history.map((h, i) => (
                <div className="muted" key={i}>
                  #{i + 1} · {fmt(h.atMs)} · {h.language} · {h.passedCount}/{h.totalCount} · {h.totalTimeMs} ms
                </div>
              ))}

              <h3>Code analysed</h3>
              <pre>{best.code}</pre>
            </>
          );
        }}
      </Body>
    </Modal>
  );
}