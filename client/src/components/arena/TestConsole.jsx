import { useEffect, useState } from 'react';

export default function TestConsole({ problem, result, error, focusKey, height }) {
  const [tab, setTab] = useState('cases');

  useEffect(() => {
    if (focusKey) setTab('results');
  }, [focusKey]);

  const visibleResults = result?.results.filter((r) => !r.hidden) ?? [];
  const passedCount = result?.results.filter((r) => r.passed).length ?? 0;

  return (
    <div className="console" style={{ height }}>
      <div className="tabs">
        <button className={tab === 'cases' ? 'tab on' : 'tab'} onClick={() => setTab('cases')}>
          Test cases
        </button>
        <button className={tab === 'results' ? 'tab on' : 'tab'} onClick={() => setTab('results')}>
          Results
        </button>
        {result && !result.compileError && (
          <span className="muted summary">
            {passedCount}/{result.results.length} passed · {result.totalTimeMs} ms
          </span>
        )}
      </div>

      <div className="console-body">
        {tab === 'cases' && (
          <>
            {!problem && <div className="muted">The test cases appear at GO.</div>}
            {problem?.samples.map((sample, index) => {
              const outcome = visibleResults[index];
              return (
                <div className="case" key={index}>
                  <strong>Case {index + 1}</strong>
                  {outcome && (
                    <span className={outcome.passed ? 'pass' : 'fail'}>
                      {' '}
                      {outcome.passed ? 'PASS' : 'FAIL'} ({outcome.timeMs}ms)
                    </span>
                  )}
                  <pre>{sample.input.trim()}</pre>
                  <div className="muted">Expected output</div>
                  <pre>{sample.expected.trim()}</pre>
                </div>
              );
            })}
          </>
        )}

        {tab === 'results' && (
          <>
            {error && <div className="fail">{error}</div>}
            {!result && !error && <div className="muted">Run the samples or submit to see results here.</div>}
            {result && <div className="muted">{result.practice ? 'Sample run' : 'Submission'}</div>}
            {result?.compileError && <pre className="fail">{result.compileError}</pre>}
            {result?.results.map((r) => (
              <div key={r.testIndex} style={{ marginBottom: 10 }}>
                <span className={r.passed ? 'pass' : 'fail'}>
                  Test #{r.testIndex}
                  {r.hidden ? ' (hidden)' : ''}: {r.passed ? 'PASS' : 'FAIL'} ({r.timeMs}ms)
                </span>
                {!r.hidden && !r.passed && (
                  <div>
                    Got: "{r.stdout}" | Expected: "{r.expected}"
                    {r.stderr && <div className="fail">{r.stderr}</div>}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}