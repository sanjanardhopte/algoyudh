export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
export const SOCKET_URL = API_URL || undefined;

let accessToken = null;
let refresher = null;

export const setAccessToken = (token) => {
  accessToken = token;
};
export const setRefresher = (fn) => {
  refresher = fn;
};
export const socketAuth = (cb) => cb({ token: accessToken });

export async function api(path, options = {}) {
  const { retried, ...init } = options;
  const headers = { ...(init.headers ?? {}) };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'include' });

  if (res.status === 401 && refresher && !retried && !path.startsWith('/api/auth/') && (await refresher())) {
    return api(path, { ...options, retried: true });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || 'request failed'), { status: res.status });
  return data;
}

export const post = (path, body = {}) =>
  api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export function getPlayerKey() {
  let key = sessionStorage.getItem('playerKey');
  if (!key) {
    key = crypto.randomUUID();
    sessionStorage.setItem('playerKey', key);
  }
  return key;
}

export function forgetRoom(roomId) {
  sessionStorage.removeItem(`enter:${roomId}`);
}