import { useEffect, useState } from 'react';
import { useSocketEvent } from './useSocket';
import type { Match } from '../types';
import { fetchMatches, normalizeMatch } from '../services/api';

export function useLiveMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  // Primary: HTTP polling every 10s — works on any hosting including Vercel serverless
  useEffect(() => {
    async function load() {
      try {
        const m = await fetchMatches();
        setMatches(m);
      } finally {
        setLoading(false);
      }
    }

    load();
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, []);

  // Enhancement: Socket.io push — only active when the backend supports WebSockets (e.g. Render/local)
  useSocketEvent<{ events: Match[] }>('live:update', ({ events }) => {
    setMatches((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const live of events) {
        const normalized = live.status?.type?.state !== undefined
          ? live
          : normalizeMatch(live as unknown as Record<string, unknown>);
        map.set(normalized.id, normalized);
      }
      return Array.from(map.values());
    });
  });

  const liveMatches = matches.filter((m) => m.status.type.state === 'in');
  return { matches, liveMatches, loading };
}
