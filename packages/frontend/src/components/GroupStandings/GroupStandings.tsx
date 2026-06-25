import { useEffect, useRef, useState } from 'react';
import type { Group, GroupEntry, Match } from '../../types';
import { fetchStandings } from '../../services/api';

interface Props {
  liveMatches: Match[];
}

// ESPN group names can come as "Group A" or "FIFA World Cup 2026 - Group A"
function normalizeGroupName(name: string): string {
  const m = name.match(/Group\s+([A-L])/i);
  return m ? `Group ${m[1].toUpperCase()}` : name;
}

// Project standings by adding current live-match result on top of official standings
function applyLiveProjection(groups: Group[], liveMatches: Match[]): Group[] {
  if (liveMatches.length === 0) return groups;

  // team id → { pts, gd, gf, ga } delta from live games
  const delta = new Map<string, { pts: number; gd: number; gf: number; ga: number }>();
  for (const m of liveMatches) {
    const [home, away] = m.competitors;
    const hs = parseInt(home.score ?? '0');
    const as_ = parseInt(away.score ?? '0');
    const homePts = hs > as_ ? 3 : hs === as_ ? 1 : 0;
    const awayPts = as_ > hs ? 3 : hs === as_ ? 1 : 0;
    delta.set(home.id, { pts: homePts, gd: hs - as_, gf: hs, ga: as_ });
    delta.set(away.id, { pts: awayPts, gd: as_ - hs, gf: as_, ga: hs });
  }

  return groups.map((group) => {
    const entries = group.entries.map((e): GroupEntry & { liveNow?: boolean; projPts?: number } => {
      const d = delta.get(e.team.id);
      if (!d) return e;
      return {
        ...e,
        liveNow: true,
        projPts: e.points + d.pts,
        points: e.points + d.pts,
        goalDiff: e.goalDiff + d.gd,
        goalsFor: e.goalsFor + d.gf,
        goalsAgainst: e.goalsAgainst + d.ga,
        gamesPlayed: e.gamesPlayed + 1,
        wins:   d.pts === 3 ? e.wins   + 1 : e.wins,
        draws:  d.pts === 1 ? e.draws  + 1 : e.draws,
        losses: d.pts === 0 ? e.losses + 1 : e.losses,
      };
    });

    // Re-sort by projected pts → GD → GF
    const sorted = [...entries].sort(
      (a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor
    );
    return { ...group, entries: sorted };
  });
}

function StatusDot({ status }: { status: GroupEntry['status'] }) {
  const colors: Record<string, string> = {
    advancing: 'bg-green-400', maybe: 'bg-yellow-400',
    eliminated: 'bg-red-500', unknown: 'bg-gray-600',
  };
  const titles: Record<string, string> = {
    advancing: 'Classificado', maybe: 'Pode classificar',
    eliminated: 'Eliminado', unknown: '',
  };
  return <span className={`w-2 h-2 rounded-full flex-shrink-0 ${colors[status]}`} title={titles[status]} />;
}

function GroupCard({ group, liveMatches }: { group: Group; liveMatches: Match[] }) {
  const groupNorm = normalizeGroupName(group.name);
  const hasLive = liveMatches.some((m) => m.groups && normalizeGroupName(m.groups) === groupNorm);

  return (
    <div className="bg-[#0d4a26] border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-4 py-2 bg-[#c9a227]/10 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-[#c9a227] font-black text-sm tracking-wider uppercase">{group.name}</h3>
        {hasLive && (
          <span className="flex items-center gap-1 text-red-400 text-[10px] font-bold">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
            ao vivo (proj.)
          </span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-600 border-b border-white/5">
              <th className="text-left pl-4 pr-2 py-2 w-5">#</th>
              <th className="text-left px-2 py-2">Seleção</th>
              <th className="py-2 text-center w-7">J</th>
              <th className="py-2 text-center w-7">V</th>
              <th className="py-2 text-center w-7">E</th>
              <th className="py-2 text-center w-7">D</th>
              <th className="py-2 text-center w-10">SG</th>
              <th className="py-2 text-center w-8 text-white font-bold">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {group.entries.map((entry, i) => {
              const isLive = !!(entry as GroupEntry & { liveNow?: boolean }).liveNow;
              return (
                <tr
                  key={entry.team.id}
                  className={`
                    ${isLive ? 'bg-red-900/15 ring-1 ring-inset ring-red-500/20' : ''}
                    ${!isLive && entry.status === 'advancing' ? 'bg-green-900/10' : ''}
                    ${!isLive && entry.status === 'maybe' ? 'bg-yellow-900/8' : ''}
                    ${!isLive && entry.status === 'eliminated' ? 'opacity-55' : ''}
                  `}
                >
                  <td className="pl-4 pr-2 py-2.5 text-gray-600 font-medium">{i + 1}</td>
                  <td className="px-2 py-2.5">
                    <div className="flex items-center gap-2">
                      {isLive
                        ? <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse flex-shrink-0" />
                        : <StatusDot status={entry.status} />}
                      {entry.team.logo
                        ? <img src={entry.team.logo} alt={entry.team.abbreviation} className="w-5 h-5 object-contain flex-shrink-0" />
                        : <div className="w-5 h-5 rounded-full bg-white/10 flex-shrink-0" />}
                      <span className={`font-medium truncate max-w-[100px] ${i < 2 ? 'text-white' : 'text-gray-300'}`}>
                        {entry.team.displayName}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 text-center text-gray-500">{entry.gamesPlayed}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.wins}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.draws}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.losses}</td>
                  <td className={`py-2.5 text-center font-medium
                    ${entry.goalDiff > 0 ? 'text-green-400' : entry.goalDiff < 0 ? 'text-red-400' : 'text-gray-500'}`}>
                    {entry.goalDiff > 0 ? `+${entry.goalDiff}` : entry.goalDiff}
                  </td>
                  <td className="py-2.5 text-center font-black text-white">
                    {entry.points}
                    {isLive && <span className="text-red-400 text-[9px] font-normal ml-0.5">*</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {hasLive && (
          <div className="px-4 py-1.5 bg-red-950/30 border-t border-red-500/10">
            <p className="text-[10px] text-red-400/70">* pontuação projetada com base no placar atual</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ThirdPlaceRanking({ groups }: { groups: Group[] }) {
  const thirds = groups
    .filter((g) => g.entries.length >= 3)
    .map((g) => ({ group: g.name.replace('Group ', ''), entry: g.entries[2] }))
    .sort((a, b) => {
      const [t1, t2] = [a.entry, b.entry];
      if (t1.points !== t2.points) return t2.points - t1.points;
      if (t1.goalDiff !== t2.goalDiff) return t2.goalDiff - t1.goalDiff;
      if (t1.goalsFor !== t2.goalsFor) return t2.goalsFor - t1.goalsFor;
      return t2.wins - t1.wins;
    });

  if (thirds.length === 0) return null;

  return (
    <div className="bg-[#0d4a26] border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-4 py-2.5 bg-[#c9a227]/10 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-[#c9a227] font-black text-sm tracking-wider uppercase">
          Ranking dos 3°s Colocados
        </h3>
        <span className="text-xs text-gray-500">8 classificam para as oitavas</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-600 border-b border-white/5">
              <th className="text-left pl-4 pr-2 py-2 w-5">#</th>
              <th className="text-left px-2 py-2">Seleção</th>
              <th className="py-2 text-center w-8">Grp</th>
              <th className="py-2 text-center w-7">J</th>
              <th className="py-2 text-center w-7">V</th>
              <th className="py-2 text-center w-7">E</th>
              <th className="py-2 text-center w-7">D</th>
              <th className="py-2 text-center w-10">SG</th>
              <th className="py-2 text-center w-8 text-white font-bold">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {thirds.map(({ group, entry }, i) => {
              const advances = i < 8;
              const isLive = !!(entry as GroupEntry & { liveNow?: boolean }).liveNow;
              return (
                <tr key={entry.team.id} className={`${advances ? 'bg-green-900/10' : 'opacity-50'}`}>
                  <td className="pl-4 pr-2 py-2.5">
                    <span className={`font-black ${advances ? 'text-[#c9a227]' : 'text-gray-600'}`}>{i + 1}</span>
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex items-center gap-2">
                      {entry.team.logo
                        ? <img src={entry.team.logo} alt={entry.team.abbreviation} className="w-5 h-5 object-contain flex-shrink-0" />
                        : <div className="w-5 h-5 rounded-full bg-white/10 flex-shrink-0" />}
                      <span className={`font-medium truncate max-w-[110px] ${advances ? 'text-white' : 'text-gray-500'}`}>
                        {entry.team.displayName}
                      </span>
                      {i === 7 && <span className="ml-1 text-[9px] text-yellow-400 border border-yellow-400/40 px-1 rounded">limite</span>}
                    </div>
                  </td>
                  <td className="py-2.5 text-center text-gray-400 font-bold">{group}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.gamesPlayed}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.wins}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.draws}</td>
                  <td className="py-2.5 text-center text-gray-500">{entry.losses}</td>
                  <td className={`py-2.5 text-center font-medium ${entry.goalDiff > 0 ? 'text-green-400' : entry.goalDiff < 0 ? 'text-red-400' : 'text-gray-500'}`}>
                    {entry.goalDiff > 0 ? `+${entry.goalDiff}` : entry.goalDiff}
                  </td>
                  <td className={`py-2.5 text-center font-black ${advances ? 'text-white' : 'text-gray-600'}`}>
                    {entry.points}
                    {isLive && <span className="text-red-400 text-[9px] font-normal ml-0.5">*</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 bg-black/20 border-t border-white/5">
        <p className="text-[10px] text-gray-600">
          Critérios FIFA: Pontos → Saldo de gols → Gols marcados → Vitórias → Fair play → Ranking FIFA
        </p>
      </div>
    </div>
  );
}

export default function GroupStandings({ liveMatches }: Props) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const g = await fetchStandings();
        setGroups(g);
        setLoading(false);
      } catch {
        setError(true);
        setLoading(false);
      }
    }

    load();
    // Poll standings — when there are live matches, update every 30s
    timerRef.current = setInterval(load, 30_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  if (loading) return <div className="text-center py-20 text-gray-400">⏳ Carregando classificação...</div>;
  if (error) return <div className="text-center py-20 text-red-400">Erro ao carregar. Tente recarregar.</div>;

  // Apply live-score projection on top of official standings
  const projected = applyLiveProjection(groups, liveMatches);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-black text-xl">👥 Fase de Grupos</h2>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400" />Classificado</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400" />Possível</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Eliminado</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projected.map((group) => (
          <GroupCard key={group.name} group={group} liveMatches={liveMatches} />
        ))}
      </div>

      <ThirdPlaceRanking groups={projected} />
    </div>
  );
}
