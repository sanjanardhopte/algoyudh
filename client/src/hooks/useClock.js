import { useEffect, useState } from 'react';

export function useClock(startAt) {
  const [, setTick] = useState(0);
  const active = startAt !== null;

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(id);
  }, [active]);

  return active ? Date.now() - startAt : null;
}