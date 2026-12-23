import { fmt, mem, msText } from '../../lib/format.js';

const ORDINAL = ['1st', '2nd', '3rd', '4th'];
const STATUS = {
  solved: 'Solved',
  gaveup: 'Gave up',
  left: 'Left',
  coding: 'Did not finish',
  running: 'Did not finish'
};

export function Body({ state, children }) {
  if (state.error) return <p className="fail">{state.error}</p>;
  if (!state.data) return <p className="muted">Loading...</p>;
  return children(state.data);
}

export function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function WinnerCard({ data }) {
  return (
    <div className="winner-card">
      {data.outcome === 'winner' ? (
        <>
          <div className="trophy">🏆</div>
          <h3>{data.winner}</h3>
          <p>Fastest correct submission at {fmt(data.winningTimeMs)}</p>
        </>
      ) : (
        <h3>{data.outcome === 'everyone-left' ? 'Everyone left' : 'Nobody solved it'}</h3>
      )}
      <p className="muted small">
        The winner is decided only by the earliest correct submission recorded by the server. Runtime,
        memory and complexity are informational.
      </p>
    </div>
  );
}

export function RankingList({ rows, selfName }) {
  return rows.map((r, i) => (
    <div className={r.name === selfName ? 'rank-row me' : 'rank-row'} style={{ '--i': i }} key={r.name}>
      <span className="rank">{ORDINAL[i] ?? `${i + 1}th`}</span>
      <span className="grow">
        {r.name}
        {r.name === selfName && ' (you)'}
      </span>
      <span className="muted">{STATUS[r.status] ?? r.status}</span>
      <span>{r.solvedAtMs != null ? fmt(r.solvedAtMs) : '-'}</span>
      <span className="muted">
        {r.passedCount}/{r.totalCount} tests
      </span>
    </div>
  ));
}

export function SubmissionOrder({ order }) {
  if (order.length === 0) return <p className="muted">No submissions.</p>;
  return order.map((o, i) => (
    <div className="muted" key={i}>
      #{i + 1} · {o.name} · {fmt(o.atMs)} · {o.passedCount}/{o.totalCount} ·{' '}
      {o.ok ? '✔ correct' : '✘ incorrect'}
    </div>
  ));
}

export function PerformanceTable({ rows }) {
  const solved = rows.filter((r) => r.solved && r.runtimeMs != null);
  const minRuntime = Math.min(...solved.map((r) => r.runtimeMs));
  const withMemory = solved.filter((r) => r.memoryKb);
  const minMemory = Math.min(...withMemory.map((r) => r.memoryKb));

  return (
    <div className="table-wrap">
      <table className="compare">
        <thead>
          <tr>
            <th>Player</th>
            <th>Tests</th>
            <th>Runtime</th>
            <th>Memory</th>
            <th>Time</th>
            <th>Space</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>
                {r.passedCount}/{r.totalCount}
              </td>
              <td>
                {msText(r.runtimeMs)}
                {r.solved && r.runtimeMs === minRuntime && <span className="badge">fastest</span>}
              </td>
              <td>
                {mem(r.memoryKb)}
                {r.solved && r.memoryKb && r.memoryKb === minMemory && <span className="badge">lowest</span>}
              </td>
              <td>{r.time ?? '-'}</td>
              <td>{r.space ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BarGroup({ title, items, value, label }) {
  if (items.length === 0) return null;
  const max = Math.max(1, ...items.map(value));
  return (
    <>
      <strong className="block">{title}</strong>
      {items.map((r) => (
        <div className="bar-row" key={r.name}>
          <span className="bar-name">{r.name}</span>
          <div className="bar-track">
            <div className="bar" style={{ width: `${(value(r) / max) * 100}%` }} />
          </div>
          <span className="bar-value">{label(r)}</span>
        </div>
      ))}
    </>
  );
}

export function PerformanceBars({ rows }) {
  const solved = rows.filter((r) => r.solved && r.runtimeMs != null);
  return (
    <>
      <BarGroup title="Runtime (solved only)" items={solved} value={(r) => r.runtimeMs} label={(r) => `${r.runtimeMs} ms`} />
      <BarGroup
        title="Memory (solved only)"
        items={solved.filter((r) => r.memoryKb)}
        value={(r) => r.memoryKb}
        label={(r) => mem(r.memoryKb)}
      />
      <p className="muted small">
        Memory is peak usage sampled while the program ran, so it is approximate. Complexity is a static
        estimate.
      </p>
    </>
  );
}