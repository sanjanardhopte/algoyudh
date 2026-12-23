import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useFetch(path, { every = 0, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: '', loading: true });

  useEffect(() => {
    if (!enabled || !path) return;
    let alive = true;
    const load = () =>
      api(path).then(
        (data) => alive && setState({ data, error: '', loading: false }),
        (err) => alive && setState((s) => ({ data: s.data, error: err.message, loading: false }))
      );
    setState((s) => ({ ...s, loading: true }));
    load();
    const id = every ? setInterval(load, every) : null;
    return () => {
      alive = false;
      if (id) clearInterval(id);
    };
  }, [path, every, enabled]);

  return state;
}