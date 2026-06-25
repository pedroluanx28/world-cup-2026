import { Server } from 'socket.io';
import { fetchScoreboard, formatDate } from './espn.js';

// Normalize a raw ESPN event into a serializable "match" object the frontend expects
function normalizeEvent(event: Record<string, unknown>) {
  const comp = (event.competitions as Record<string, unknown>[])?.[0] ?? {};
  const rawStatus = event.status as Record<string, unknown>;
  const rawType = (rawStatus?.type ?? {}) as Record<string, unknown>;
  const competitors = ((comp.competitors as Record<string, unknown>[]) ?? []).map((c) => {
    const team = c.team as Record<string, unknown>;
    return {
      id: String(team?.id ?? ''),
      displayName: String(team?.displayName ?? ''),
      abbreviation: String(team?.abbreviation ?? ''),
      logo: String(team?.logo ?? ''),
      score: c.score !== undefined ? String(c.score) : undefined,
    };
  });
  const groups = ((comp.groups as Record<string, unknown>)?.name as string) ?? undefined;
  return {
    id: String(event.id),
    date: event.date as string,
    name: event.name as string,
    shortName: event.shortName as string,
    competitors,
    groups,
    status: {
      // Use displayClock (e.g. "67'") NOT clock (which is raw seconds)
      clock: rawStatus?.displayClock as string | undefined,
      period: rawStatus?.period as number | undefined,
      type: {
        id: String(rawType?.id ?? ''),
        name: String(rawType?.name ?? ''),
        state: (rawType?.state as string) ?? 'pre',
        completed: Boolean(rawType?.completed),
        description: String(rawType?.description ?? ''),
        detail: String(rawType?.detail ?? ''),
        shortDetail: String(rawType?.shortDetail ?? ''),
      },
    },
  };
}

export function startLivePoller(io: Server) {
  async function poll() {
    const today = formatDate(new Date());
    try {
      const data = await fetchScoreboard(today);
      const events: unknown[] = data.events ?? [];
      const liveRaw = (events as Array<{ status?: { type?: { state?: string } } }>).filter(
        (e) => e.status?.type?.state === 'in'
      );
      if (liveRaw.length > 0) {
        const normalized = (liveRaw as Record<string, unknown>[]).map(normalizeEvent);
        io.emit('live:update', { events: normalized });
      }
    } catch {
      // silent
    }
  }

  poll();
  setInterval(poll, 10_000);
}
