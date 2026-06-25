import type { Match, MatchDetail, Group, GroupEntry, Team, GroupMatch } from '../types';
import { ptName } from '../utils/teamNames';

export function normalizeMatch(event: Record<string, unknown>): Match {
  const comp = (event.competitions as Record<string, unknown>[])?.[0] ?? {};
  const competitors = ((comp.competitors as Record<string, unknown>[]) ?? []).map((c) => {
    const team = c.team as Record<string, unknown>;
    const raw = String(team?.displayName ?? '');
    return {
      id: String(team?.id ?? ''),
      displayName: ptName(raw),
      abbreviation: String(team?.abbreviation ?? ''),
      logo: String(team?.logo ?? ''),
      score: c.score !== undefined ? String(c.score) : undefined,
    };
  }) as [Team, Team];

  const rawStatus = event.status as Record<string, unknown>;
  const rawType = (rawStatus?.type ?? {}) as Record<string, unknown>;
  const groups = ((comp.groups as Record<string, unknown>)?.name as string) ?? undefined;

  return {
    id: String(event.id),
    date: event.date as string,
    name: event.name as string,
    shortName: event.shortName as string,
    competitors,
    status: {
      clock: (rawStatus?.displayClock ?? rawStatus?.clock) as string | undefined,
      period: rawStatus?.period as number | undefined,
      type: {
        id: String(rawType?.id ?? ''),
        name: String(rawType?.name ?? ''),
        state: (rawType?.state as 'pre' | 'in' | 'post') ?? 'pre',
        completed: Boolean(rawType?.completed),
        description: String(rawType?.description ?? ''),
        detail: String(rawType?.detail ?? ''),
        shortDetail: String(rawType?.shortDetail ?? ''),
      },
    },
    groups,
  };
}

export async function fetchMatches(): Promise<Match[]> {
  const res = await fetch('/api/matches');
  if (!res.ok) throw new Error('Failed to fetch matches');
  const data = await res.json();
  const events = (data.events ?? []) as Record<string, unknown>[];
  const seen = new Set<string>();
  const unique: Match[] = [];
  for (const e of events) {
    const id = String(e.id);
    if (!seen.has(id)) { seen.add(id); unique.push(normalizeMatch(e)); }
  }
  return unique;
}

export async function fetchMatchesByDate(dateStr: string): Promise<Match[]> {
  try {
    const res = await fetch(`/api/matches?date=${dateStr}`);
    if (!res.ok) return [];
    const data = await res.json();
    const events = (data.events ?? []) as Record<string, unknown>[];
    return events.map(normalizeMatch);
  } catch {
    return [];
  }
}

export async function fetchMatchDetail(id: string): Promise<MatchDetail> {
  const res = await fetch(`/api/match/${id}`);
  if (!res.ok) throw new Error('Failed to fetch match detail');
  const data = await res.json();

  const teams: Team[] = (data.teams ?? []).map((t: Record<string, unknown>) => ({
    id: String(t.id ?? ''),
    displayName: ptName(String(t.displayName ?? '')),
    abbreviation: String(t.abbreviation ?? ''),
    logo: String(t.logo ?? ''),
    score: data.scores?.[String(t.id ?? '')] as string | undefined,
  }));

  const homeTeam = teams[0] ?? { id: '', displayName: '?', abbreviation: '?', logo: '' };
  const awayTeam = teams[1] ?? { id: '', displayName: '?', abbreviation: '?', logo: '' };

  const rawStatus = data.status ?? {};
  return {
    id: data.id,
    date: data.date as string | undefined,
    homeTeam,
    awayTeam,
    groupName: data.groupName as string | undefined,
    status: {
      clock: (rawStatus.displayClock ?? rawStatus.clock) as string | undefined,
      type: rawStatus.type,
    },
    goals: data.goals ?? [],
    cards: data.cards ?? [],
    subs: data.subs ?? [],
  };
}

// ─── Group matches (for H2H tiebreaker) ─────────────────────────────────────

export async function fetchGroupMatches(): Promise<GroupMatch[]> {
  try {
    const res = await fetch('/api/group-matches');
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

// ─── FIFA 2026 tiebreaker sort ───────────────────────────────────────────────
// Official criteria (within a group):
// 1. Total points
// 2. H2H points (only among tied teams)
// 3. H2H goal difference (only among tied teams)
// 4. H2H goals scored (only among tied teams)
// 5. Overall goal difference
// 6. Overall goals scored
// 7. Wins
// 8. Fair play / FIFA ranking (beyond available data — trust ESPN's initial order)

interface H2HStats { pts: number; gd: number; gf: number; }

function computeH2H(teamIds: Set<string>, matches: GroupMatch[]): Map<string, H2HStats> {
  const stats = new Map<string, H2HStats>();
  for (const id of teamIds) stats.set(id, { pts: 0, gd: 0, gf: 0 });

  for (const m of matches) {
    if (!teamIds.has(m.homeTeamId) || !teamIds.has(m.awayTeamId)) continue;
    const h = stats.get(m.homeTeamId)!;
    const a = stats.get(m.awayTeamId)!;

    if (m.homeScore > m.awayScore)      h.pts += 3;
    else if (m.homeScore === m.awayScore) { h.pts += 1; a.pts += 1; }
    else                                  a.pts += 3;

    const diff = m.homeScore - m.awayScore;
    h.gd += diff;  a.gd -= diff;
    h.gf += m.homeScore;  a.gf += m.awayScore;
  }
  return stats;
}

function groupByDesc<T>(arr: T[], key: (x: T) => number): T[][] {
  const map = new Map<number, T[]>();
  for (const item of arr) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([, v]) => v);
}

type Phase = 'h2h-pts' | 'h2h-gd' | 'h2h-gf' | 'overall';

function resolveTied(tied: GroupEntry[], groupMatches: GroupMatch[], phase: Phase): GroupEntry[] {
  if (tied.length <= 1) return tied;

  if (phase === 'overall') {
    return [...tied].sort(
      (a, b) =>
        b.goalDiff - a.goalDiff ||
        b.goalsFor - a.goalsFor ||
        b.wins    - a.wins
    );
  }

  // Recompute H2H only for the current tied subset (FIFA rule: Nota above criteria 1-3)
  const ids = new Set(tied.map((e) => e.team.id));
  const h2h = computeH2H(ids, groupMatches);

  const valFn: Record<Phase, (e: GroupEntry) => number> = {
    'h2h-pts': (e) => h2h.get(e.team.id)!.pts,
    'h2h-gd':  (e) => h2h.get(e.team.id)!.gd,
    'h2h-gf':  (e) => h2h.get(e.team.id)!.gf,
    'overall': () => 0,
  };

  const nextPhase: Record<Phase, Phase> = {
    'h2h-pts': 'h2h-gd',
    'h2h-gd':  'h2h-gf',
    'h2h-gf':  'overall',
    'overall': 'overall',
  };

  const result: GroupEntry[] = [];
  for (const subGroup of groupByDesc(tied, valFn[phase])) {
    result.push(...resolveTied(subGroup, groupMatches, nextPhase[phase]));
  }
  return result;
}

function applyFIFASorting(entries: GroupEntry[], groupName: string, allMatches: GroupMatch[]): GroupEntry[] {
  const groupMatches = allMatches.filter((m) => m.group === groupName);
  const result: GroupEntry[] = [];
  for (const subGroup of groupByDesc(entries, (e) => e.points)) {
    result.push(...resolveTied(subGroup, groupMatches, 'h2h-pts'));
  }
  return result;
}

// ─── Standings ───────────────────────────────────────────────────────────────

export async function fetchStandings(): Promise<Group[]> {
  const [standingsRes, groupMatches] = await Promise.all([
    fetch('/api/standings'),
    fetchGroupMatches(),
  ]);
  if (!standingsRes.ok) throw new Error('Failed to fetch standings');
  const data = await standingsRes.json();

  const children = (data.children ?? []) as Record<string, unknown>[];
  return children.map((child): Group => {
    const name = String(child.name ?? '');
    const entries = ((child.standings as Record<string, unknown>)?.entries as Record<string, unknown>[]) ?? [];

    const rawEntries = entries.map((e): GroupEntry => {
      const teamRaw = e.team as Record<string, unknown>;
      const logos = (teamRaw?.logos as Record<string, unknown>[]) ?? [];
      const logo = String((logos[0]?.href as string) ?? teamRaw?.logo ?? '');

      const statsArr = (e.stats as Record<string, unknown>[]) ?? [];
      const getStat = (n: string) => {
        const s = statsArr.find((s) => (s.name as string) === n);
        return Number(s?.value ?? 0);
      };

      const noteColor = String((e.note as Record<string, unknown>)?.color ?? '');
      let status: GroupEntry['status'] = 'unknown';
      if (noteColor === '#81D6AC') status = 'advancing';
      else if (noteColor === '#B5E7CE') status = 'maybe';
      else if (noteColor === '#FF7F84') status = 'eliminated';

      return {
        team: {
          id: String(teamRaw?.id ?? ''),
          displayName: ptName(String(teamRaw?.displayName ?? '')),
          abbreviation: String(teamRaw?.abbreviation ?? ''),
          logo,
        },
        points:       getStat('points'),
        gamesPlayed:  getStat('gamesPlayed'),
        wins:         getStat('wins'),
        draws:        getStat('ties'),
        losses:       getStat('losses'),
        goalsFor:     getStat('pointsFor'),
        goalsAgainst: getStat('pointsAgainst'),
        goalDiff:     getStat('pointDifferential'),
        status,
      };
    });

    return {
      name,
      entries: applyFIFASorting(rawEntries, name, groupMatches),
    };
  });
}
