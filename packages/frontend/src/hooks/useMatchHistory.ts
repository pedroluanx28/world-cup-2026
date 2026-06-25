import { useMemo } from 'react';
import type { Match } from '../types';

export function useMatchHistory(matches: Match[]) {
  return useMemo(() => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return matches.filter(
      (m) => m.status.type.state === 'post' && new Date(m.date).getTime() >= cutoff
    );
  }, [matches]);
}
