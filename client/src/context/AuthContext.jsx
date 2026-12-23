import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, post, setAccessToken, setRefresher } from '../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

let inflight = null;
function refreshOnce() {
  inflight ??= post('/api/auth/refresh').finally(() => {
    inflight = null;
  });
  return inflight;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const timer = useRef(null);
  const refreshRef = useRef(null);

  const apply = useCallback((data) => {
    setAccessToken(data?.token ?? null);
    setUser(data?.user ?? null);
    clearTimeout(timer.current);
    if (data?.token) timer.current = setTimeout(() => refreshRef.current?.(), 10 * 60 * 1000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await refreshOnce());
      return true;
    } catch (err) {
      if (err.status === 401) apply(null);
      return false;
    }
  }, [apply]);
  refreshRef.current = refresh;

  useEffect(() => {
    setRefresher(refresh);
    refresh().finally(() => setReady(true));
    return () => clearTimeout(timer.current);
  }, [refresh]);

  const value = useMemo(
    () => ({
      user,
      ready,
      async login(identifier, password) {
        const data = await post('/api/auth/login', { identifier, password });
        apply(data);
        return data.user;
      },
      async register(username, email, password, captcha) {
        const data = await post('/api/auth/register', { username, email, password, captcha });
        apply(data);
        return data.user;
      },
      async logout() {
        await post('/api/auth/logout').catch(() => {});
        apply(null);
      },
      async logoutEverywhere() {
        await post('/api/auth/logout-all').catch(() => {});
        apply(null);
      },
      async setAvatar(avatar) {
        const data = await api('/api/auth/avatar', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatar })
        });
        apply(data);
      }
    }),
    [user, ready, apply]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}