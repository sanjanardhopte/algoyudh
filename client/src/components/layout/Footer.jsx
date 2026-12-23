import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} AlgoYudh</span>
      <span>
        <Link to="/coding">Coding Arena</Link> · <Link to="/quiz">Quiz Arena</Link> ·{' '}
        <Link to="/leaderboard">Leaderboard</Link> · <Link to="/about">About</Link>
      </span>
    </footer>
  );
}