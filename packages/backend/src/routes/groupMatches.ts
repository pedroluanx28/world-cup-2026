import { Router } from 'express';
import axios from 'axios';

const router = Router();

export interface GroupMatch {
  id: string;
  group: string;
  homeTeamId: string;
  homeTeamName: string;
  awayTeamId: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
}

let cache: { data: GroupMatch[]; expiresAt: number } | null = null;

// Build teamId → groupName map from ESPN standings
async function buildTeamGroupMap(): Promise<Map<string, string>> {
  const { data } = await axios.get(
    'https://site.api.espn.com/apis/v2/sports/soccer/fifa.world/standings',
    { params: { season: 2026 }, timeout: 10000 }
  );

  const map = new Map<string, string>();
  for (const child of (data.children ?? []) as Record<string, unknown>[]) {
    const groupName = String(child.name ?? '');
    const entries = (((child.standings as Record<string, unknown>)?.entries) as Record<string, unknown>[]) ?? [];
    for (const e of entries) {
      const teamId = String((e.team as Record<string, unknown>)?.id ?? '');
      if (teamId) map.set(teamId, groupName);
    }
  }
  return map;
}

function dateRange(startYYYYMMDD: string, endYYYYMMDD: string): string[] {
  const result: string[] = [];
  const cur = new Date(
    `${startYYYYMMDD.slice(0, 4)}-${startYYYYMMDD.slice(4, 6)}-${startYYYYMMDD.slice(6, 8)}`
  );
  const end = new Date(
    `${endYYYYMMDD.slice(0, 4)}-${endYYYYMMDD.slice(4, 6)}-${endYYYYMMDD.slice(6, 8)}`
  );
  while (cur <= end) {
    result.push(cur.toISOString().slice(0, 10).replace(/-/g, ''));
    cur.setDate(cur.getDate() + 1);
  }
  return result;
}

async function fetchDayMatches(
  date: string,
  teamGroupMap: Map<string, string>
): Promise<GroupMatch[]> {
  const { data } = await axios.get(
    'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard',
    { params: { dates: date }, timeout: 8000 }
  );

  const matches: GroupMatch[] = [];

  for (const event of (data.events ?? []) as Record<string, unknown>[]) {
    const comp = ((event.competitions as Record<string, unknown>[])?.[0]) as Record<string, unknown> | undefined;
    if (!comp) continue;

    const statusType = (((comp.status as Record<string, unknown>)?.type) as Record<string, unknown>) ?? {};
    if (String(statusType.state ?? '') !== 'post') continue;

    const competitors = (comp.competitors as Record<string, unknown>[]) ?? [];
    const home = competitors.find((c) => (c as Record<string, unknown>).homeAway === 'home') as Record<string, unknown> | undefined;
    const away = competitors.find((c) => (c as Record<string, unknown>).homeAway === 'away') as Record<string, unknown> | undefined;
    if (!home || !away) continue;

    const homeTeam = (home.team as Record<string, unknown>) ?? {};
    const awayTeam = (away.team as Record<string, unknown>) ?? {};
    const homeId = String(homeTeam.id ?? '');
    const awayId = String(awayTeam.id ?? '');

    // Both teams must be in the same group → group stage match
    const homeGroup = teamGroupMap.get(homeId);
    const awayGroup = teamGroupMap.get(awayId);
    if (!homeGroup || homeGroup !== awayGroup) continue;

    matches.push({
      id: String(event.id),
      group: homeGroup,
      homeTeamId: homeId,
      homeTeamName: String(homeTeam.displayName ?? ''),
      awayTeamId: awayId,
      awayTeamName: String(awayTeam.displayName ?? ''),
      homeScore: Number(home.score ?? 0),
      awayScore: Number(away.score ?? 0),
    });
  }

  return matches;
}

router.get('/', async (_req, res) => {
  try {
    if (cache && Date.now() < cache.expiresAt) {
      return res.json(cache.data);
    }

    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const endDate = today < '20260703' ? today : '20260703';
    const dates = dateRange('20260611', endDate);

    const teamGroupMap = await buildTeamGroupMap();
    const results = await Promise.allSettled(
      dates.map((d) => fetchDayMatches(d, teamGroupMap))
    );
    const allMatches = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

    cache = { data: allMatches, expiresAt: Date.now() + 5 * 60_000 };
    res.json(allMatches);
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to fetch group matches' });
  }
});

export default router;
