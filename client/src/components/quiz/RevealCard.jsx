export default function RevealCard({ question, mine, reveal, row }) {
  const state = !mine?.answered ? 'none' : mine.correct ? 'good' : 'bad';
  const { correct, wrong, none } = reveal.stats;
  const total = Math.max(1, correct + wrong + none);
  const correctText =
    reveal.answer.index != null ? question.options[reveal.answer.index] : reveal.answer.text ?? reveal.answer.order.join(' → ');

  const title = { good: 'Correct!', bad: 'Not quite', none: "Time's up" }[state];
  const icon = { good: '✔', bad: '✗', none: '⏱' }[state];

  return (
    <div className={`reveal-card ${state}`}>
      <div className="reveal-head">
        <span className="reveal-icon">{icon}</span>
        <div>
          <h3>{title}</h3>
          <div className="muted small">
            {mine?.answered ? `Answered in ${(mine.ms / 1000).toFixed(1)}s` : 'No answer submitted'}
          </div>
        </div>
        <strong className="reveal-points">+{mine?.points ?? 0}</strong>
      </div>

      {mine?.answered && !mine.correct && (
        <p>
          <span className="muted">Your answer: </span>
          {mine.given}
        </p>
      )}
      <p>
        <span className="muted">Correct answer: </span>
        <strong>{correctText}</strong>
      </p>
      {reveal.explanation && <p className="muted">{reveal.explanation}</p>}

      <div className="dist">
        <div className="dist-bar">
          <span className="seg good" style={{ width: `${(100 * correct) / total}%` }} />
          <span className="seg bad" style={{ width: `${(100 * wrong) / total}%` }} />
          <span className="seg none" style={{ width: `${(100 * none) / total}%` }} />
        </div>
        <div className="muted small">
          {correct} correct · {wrong} wrong · {none} no answer
          {row && ` · your accuracy ${row.accuracy}%${row.streak > 1 ? ` · 🔥 ${row.streak} in a row` : ''}`}
        </div>
      </div>
      <p className="muted small">Next question coming up...</p>
    </div>
  );
}