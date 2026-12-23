const ROW = 70;

export default function LiveBoard({ rows, selfId }) {
  return (
    <div className="qz-board" style={{ height: rows.length * ROW }}>
      {rows.map((r) => (
        <div
          key={r.id}
          className={`qz-row${r.id === selfId ? ' me' : ''}${r.left ? ' gone' : ''}`}
          style={{ transform: `translateY(${(r.rank - 1) * ROW}px)`, height: ROW - 8 }}
        >
          <div className="qz-row-top">
            <span className="rank">{r.rank}</span>
            <span className="grow name">
              {r.name}
              {r.answered && <span className="tick"> ✔</span>}
            </span>
            <strong>{r.score}</strong>
          </div>
          <div className="qz-row-sub muted">
            ✓{r.correct} ✗{r.incorrect} · {r.accuracy}% · {r.avgMs == null ? '-' : `${(r.avgMs / 1000).toFixed(1)}s`}
            {r.streak > 0 && ` · 🔥${r.streak}`}
          </div>
        </div>
      ))}
    </div>
  );
}