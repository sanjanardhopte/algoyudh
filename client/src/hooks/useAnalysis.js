import { useEffect, useState } from 'react';

export function useAnalysis(fetchAnalysis, kind, round) {
  const [state, setState] = useState({ data: null, error: '' });

  useEffect(() => {
    let current = true;
    setState({ data: null, error: '' });
    fetchAnalysis(kind).then(
      (data) => current && setState({ data, error: '' }),
      (err) => current && setState({ data: null, error: err.message })
    );
    return () => {
      current = false;
    };
  }, [kind, round]);

  return state;
}