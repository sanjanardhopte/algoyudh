import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../hooks/useTheme.js';
import { useMute } from '../../lib/sound.js';
import Avatar from '../Avatar.jsx';
import ThemeSwitch from '../ThemeSwitch.jsx';

const LINKS = [
  ['/', 'Home'],
  ['/coding', 'Coding Arena'],
  ['/quiz', 'Quiz Arena'],
  ['/activity', 'Activity'],
  ['/leaderboard', 'Leaderboard'],
  ['/about', 'About']
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useTheme();
  const [muted, toggleMute] = useMute();
  const [menu, setMenu] = useState(false);
  const [drop, setDrop] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dropRef = useRef(null);

  useEffect(() => {
    setMenu(false);
    setDrop(false);
  }, [pathname]);

  useEffect(() => {
    const close = (e) => {
      if (!dropRef.current?.contains(e.target)) setDrop(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  async function signOut() {
    await logout();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="nav-in">
        <Link to="/" className="logo">
          <span className="logo-mark">{'</>'}</span>AlgoYudh
        </Link>

        <nav className={menu ? 'nav-links open' : 'nav-links'}>
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-right">
          <button className="ghost icon" onClick={toggleMute} aria-label="Toggle sound">
            {muted ? '🔇' : '🔊'}
          </button>
          <ThemeSwitch theme={theme} setTheme={setTheme} />

          {user ? (
            <div className="user-menu" ref={dropRef}>
              <button className="ghost avatar-btn" onClick={() => setDrop((d) => !d)}>
                <Avatar emoji={user.avatar} size={28} />
                <span className="nav-name">{user.username}</span>
              </button>
              {drop && (
                <div className="dropdown">
                  <Link to="/profile">Profile</Link>
                  <Link to="/dashboard">Dashboard</Link>
                  <Link to="/settings">Settings</Link>
                  <Link to="/activity">Activity</Link>
                  <button className="ghost" onClick={signOut}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-link ghost">
                Log in
              </Link>
              <Link to="/register" className="btn-link">
                Sign up
              </Link>
            </>
          )}

          <button className="ghost icon burger" onClick={() => setMenu((m) => !m)} aria-label="Menu">
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}