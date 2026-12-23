import { useState } from 'react';
import Captcha, { captchaEnabled } from '../components/Captcha.jsx';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const safeNext = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/');

export default function LoginPage({ initial = 'login' }) {
  const { user, ready, login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [mode, setMode] = useState(initial);
  const [form, setForm] = useState({ username: '', email: '', identifier: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  if (ready && user) return <Navigate to={next} replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(form.identifier, form.password);
      else await register(form.username, form.email, form.password, captcha);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        {params.get('next') && <p className="muted small">Log in to continue. We will take you right back.</p>}

        <div className="tabbar">
          <button type="button" className={mode === 'login' ? '' : 'ghost'} onClick={() => setMode('login')}>
            Log in
          </button>
          <button type="button" className={mode === 'register' ? '' : 'ghost'} onClick={() => setMode('register')}>
            Sign up
          </button>
        </div>

        {mode === 'register' && (
          <>
            <input placeholder="Username" maxLength={20} autoComplete="username" value={form.username} onChange={set('username')} />
            <input placeholder="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
            <Captcha onToken={setCaptcha} />
          </>
        )}
        {mode === 'login' && (
          <input placeholder="Username or email" autoComplete="username" value={form.identifier} onChange={set('identifier')} />
        )}
        <input
          placeholder="Password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={form.password}
          onChange={set('password')}
        />

        {error && <p className="fail">{error}</p>}
        <button disabled={busy || (mode === 'register' && captchaEnabled && !captcha)}>
            {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
        <Link to="/">Continue browsing</Link>
      </form>
    </div>
  );
}