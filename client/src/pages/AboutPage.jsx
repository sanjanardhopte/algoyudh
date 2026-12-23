export default function AboutPage() {
  return (
    <>
      <h1>About AlgoYudh</h1>
      <p className="lead">
        AlgoYudh is a real-time multiplayer platform for practising programming against friends, built as a learning project.
      </p>

      <div className="two-col">
        <div className="card">
          <h3>Coding Arena</h3>
          <p className="muted">
            Up to four players get the same random problem and race. The first fully accepted submission wins. Runtime and
            memory are shown for learning but never decide the winner.
          </p>
        </div>
        <div className="card">
          <h3>Quiz Arena</h3>
          <p className="muted">
            Every question is worth up to 1000 points: score = 1000 minus 10 for each whole second taken. A correct answer
            after 6 seconds earns 940. Wrong or missing answers earn 0. The server measures the time, never your browser.
          </p>
        </div>
        <div className="card">
          <h3>Fair play</h3>
          <p className="muted">
            The server decides identities, timers, scores and winners. Hidden test cases are never sent to players.
          </p>
        </div>
        <div className="card">
          <h3>Honest limitations</h3>
          <p className="muted">
            Code currently runs with process-level isolation, not yet in Docker. Do not host this publicly until the Docker
            sandbox is switched on.
          </p>
        </div>
      </div>
    </>
  );
}