import { useEffect, useState } from 'react';
import { useSocketEvent } from './useSocket';
import type { Match } from '../types';
import { fetchMatches, normalizeMatch } from '../services/api';

export function useLiveMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatches()
      .then(setMatches)
      .finally(() => setLoading(false));
  }, []);

  // Backend broadcasts already-normalized events (using displayClock)
  useSocketEvent<{ events: Match[] }>('live:update', ({ events }) => {
    setMatches((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const live of events) {
        // Events may come pre-normalized from backend, or as raw ESPN events
        const normalized = live.status?.type?.state !== undefined
          ? live  // already normalized
          : normalizeMatch(live as unknown as Record<string, unknown>);
        map.set(normalized.id, normalized);
      }
      return Array.from(map.values());
    });
  });

  const liveMatches = matches.filter((m) => m.status.type.state === 'in');
  return { matches, liveMatches, loading };
}
