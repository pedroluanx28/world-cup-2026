import { useMemo } from 'react';
import type { Match } from '../types';

export function useUpcomingMatches(matches: Match[]) {
  return useMemo(() => {
    const now = Date.now();
    const cutoff = now + 24 * 60 * 60 * 1000;
    return matches
      .filter((m) => m.status.type.state === 'pre' && new Date(m.date).getTime() <= cutoff)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [matches]);
}
