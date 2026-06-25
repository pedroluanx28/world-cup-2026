import axios from 'axios';

const ESPN_BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world';

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

function getCached(key: string): unknown | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: unknown, ttlMs: number) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export async function fetchScoreboard(date: string) {
  const key = `scoreboard:${date}`;
  const cached = getCached(key);
  if (cached) return cached;

  const { data } = await axios.get(`${ESPN_BASE}/scoreboard`, {
    params: { dates: date },
    timeout: 10000,
  });

  const events: unknown[] = data.events ?? [];
  const hasLive = (events as Array<{ status?: { type?: { state?: string } } }>).some(
    (e) => e.status?.type?.state === 'in'
  );
  const ttl = hasLive ? 30_000 : 300_000;
  setCached(key, data, ttl);
  return data;
}

export async function fetchMatchDetail(eventId: string) {
  const key = `detail:${eventId}`;
  const cached = getCached(key);
  if (cached) return cached;

  const { data } = await axios.get(`${ESPN_BASE}/summary`, {
    params: { event: eventId },
    timeout: 10000,
  });

  const isCompleted = data.header?.competitions?.[0]?.status?.type?.completed === true;
  const ttl = isCompleted ? 600_000 : 30_000;
  setCached(key, data, ttl);
  return data;
}

export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}
