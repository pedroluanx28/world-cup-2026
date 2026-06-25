import { useEffect, useRef, useState } from 'react';
import type { Match, MatchDetail } from '../types';
import { fetchMatchDetail } from '../services/api';

export function useLiveMatchDetails(liveMatches: Match[]) {
  const [details, setDetails] = useState<Record<string, MatchDetail>>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const ids = liveMatches.map((m) => m.id).join(',');

  useEffect(() => {
    if (liveMatches.length === 0) return;

    async function fetchAll() {
      const results = await Promise.allSettled(
        liveMatches.map((m) => fetchMatchDetail(m.id))
      );
      setDetails((prev) => {
        const next = { ...prev };
        results.forEach((r, i) => {
          if (r.status === 'fulfilled') next[liveMatches[i].id] = r.value;
        });
        return next;
      });
    }

    fetchAll();
    intervalRef.current = setInterval(fetchAll, 10_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  return details;
}
