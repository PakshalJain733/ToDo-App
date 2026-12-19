import { useEffect, useState } from 'react';

/**
 * Returns a ticking timestamp (ms) so relative countdowns & overdue labels
 * stay live without forcing unnecessary network refetches.
 */
export function useNow(intervalMs = 30000) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return nowMs;
}
