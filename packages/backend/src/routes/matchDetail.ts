import { Router } from 'express';
import { fetchMatchDetail } from '../services/espn.js';

const router = Router();

router.get('/:id', async (req, res) => {
  try {
    const raw = await fetchMatchDetail(req.params.id) as Record<string, unknown>;

    const bs = raw.boxscore as Record<string, unknown>;
    const bsTeams = (bs?.teams as Record<string, unknown>[]) ?? [];
    const teams = bsTeams.map((t) => {
      const team = t.team as Record<string, unknown>;
      return {
        id: String(team?.id ?? ''),
        displayName: String(team?.displayName ?? ''),
        abbreviation: String(team?.abbreviation ?? ''),
        logo: String(team?.logo ?? ''),
      };
    });

    const header = raw.header as Record<string, unknown>;
    const comp = ((header?.competitions as unknown[]) ?? [])[0] as Record<string, unknown> ?? {};
    const compCompetitors = (comp.competitors as Record<string, unknown>[]) ?? [];
    const scores: Record<string, string> = {};
    for (const c of compCompetitors) {
      const teamId = String((c.team as Record<string, unknown>)?.id ?? '');
      scores[teamId] = String(c.score ?? '');
    }

    // Group name
    const groupsObj = comp.groups as Record<string, unknown> | undefined;
    const groupName = groupsObj?.name ? String(groupsObj.name) : undefined;

    const rawStatus = comp.status as Record<string, unknown>;
    const rawType = (rawStatus?.type ?? {}) as Record<string, unknown>;

    const keyEvents = (raw.keyEvents as Record<string, unknown>[]) ?? [];
    const goals: unknown[] = [];
    const cards: unknown[] = [];
    const subs: unknown[] = [];

    for (const ke of keyEvents) {
      const typeObj = (ke.type ?? {}) as Record<string, unknown>;
      const typeSlug = String(typeObj.type ?? '');
      const athletes = (ke.participants as Record<string, unknown>[]) ?? [];
      const firstName = (athletes[0]?.athlete as Record<string, unknown>)?.displayName as string ?? '';
      const secondName = (athletes[1]?.athlete as Record<string, unknown>)?.displayName as string ?? '';
      const teamName = (ke.team as Record<string, unknown>)?.displayName as string ?? '';
      const clock = (ke.clock as Record<string, unknown>)?.displayValue as string ?? '';

      if (ke.scoringPlay === true) {
        const isOwn = typeSlug.includes('own-goal');
        const isPk = typeSlug.includes('penalty') || typeSlug.includes('shootout');
        goals.push({ athleteName: firstName, teamName, clock, type: isOwn ? 'ownGoal' : isPk ? 'penalty' : 'goal' });
      } else if (typeSlug.includes('red-card') || typeSlug.includes('yellow-red')) {
        cards.push({ athleteName: firstName, teamName, clock, type: typeSlug.includes('yellow-red') ? 'yellowRedCard' : 'redCard' });
      } else if (typeSlug === 'substitution') {
        subs.push({ playerOn: firstName, playerOff: secondName, teamName, clock });
      }
    }

    res.json({
      id: String(header?.id ?? req.params.id),
      date: comp.date as string | undefined,
      teams,
      scores,
      groupName,
      status: {
        clock: rawStatus?.clock as string | undefined,
        displayClock: rawStatus?.displayClock as string | undefined,
        type: {
          id: String(rawType.id ?? ''),
          name: String(rawType.name ?? ''),
          state: (rawType.state as string) ?? 'post',
          completed: Boolean(rawType.completed),
          description: String(rawType.description ?? ''),
          detail: String(rawType.detail ?? ''),
          shortDetail: String(rawType.shortDetail ?? ''),
        },
      },
      goals,
      cards,
      subs,
    });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to fetch match detail' });
  }
});

export default router;
