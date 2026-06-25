import type { Match, MatchDetail } from '../../types';
import { useLiveMatchDetails } from '../../hooks/useLiveMatchDetails';
import { getLiveLabel, isHalftime } from '../../utils/matchStatus';

interface Props {
  liveMatches: Match[];
}

export default function LiveMatchesSection({ liveMatches }: Props) {
  const details = useLiveMatchDetails(liveMatches);
  if (liveMatches.length === 0) return null;

  return (
    <div className="bg-red-950/20 border border-red-500/20 rounded-2xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        {liveMatches.map((match) => (
          <LiveMatchCard key={match.id} match={match} detail={details[match.id]} />
        ))}
      </div>
    </div>
  );
}

function LiveMatchCard({ match, detail }: { match: Match; detail?: MatchDetail }) {
  const home = match.competitors[0];
  const away = match.competitors[1];
  const homeGoals = detail?.goals.filter(g => g.teamName === detail.homeTeam.displayName) ?? [];
  const awayGoals = detail?.goals.filter(g => g.teamName === detail.awayTeam.displayName) ?? [];
  const allCards = detail?.cards ?? [];
  const allSubs = detail?.subs ?? [];

  // Prefer detail status (refreshed every 10s) over the socket-pushed match status
  const liveStatus = detail?.status ?? match.status;
  const liveLabel = getLiveLabel(liveStatus);
  const halftime = isHalftime(liveStatus);

  return (
    <div className="p-5 flex flex-col items-center gap-4 text-center">
      {/* Group + status */}
      <div className="flex items-center gap-3 text-xs">
        {match.groups && (
          <span className="bg-white/10 text-gray-300 px-2 py-0.5 rounded-full">{match.groups}</span>
        )}
        <span className={`flex items-center gap-1.5 font-bold ${halftime ? 'text-yellow-400' : 'text-red-400'}`}>
          <span className={`w-2 h-2 rounded-full animate-pulse ${halftime ? 'bg-yellow-400' : 'bg-red-500'}`} />
          {liveLabel}
        </span>
      </div>

      {/* Main scoreboard */}
      <div className="flex items-center justify-center gap-6 w-full max-w-xs mx-auto">
        <TeamBlock team={home} />
        <div className="text-center flex-shrink-0">
          <div className="text-4xl font-black text-white tabular-nums leading-none">
            {home.score ?? '0'} <span className="text-[#c9a227]">–</span> {away.score ?? '0'}
          </div>
          <div className="text-gray-500 text-xs mt-1">placar</div>
        </div>
        <TeamBlock team={away} />
      </div>

      {/* Goals */}
      {detail && detail.goals.length > 0 && (
        <div className="w-full max-w-sm mx-auto space-y-0.5">
          {[
            ...homeGoals.map(g => ({ ...g, side: 'home' as const })),
            ...awayGoals.map(g => ({ ...g, side: 'away' as const })),
          ]
            .sort((a, b) => parseInt(a.clock) - parseInt(b.clock))
            .map((g, i) => (
              <div key={i} className="flex items-center justify-center gap-2 text-xs text-gray-300">
                <span>⚽</span>
                <span className="font-medium">{g.athleteName}</span>
                {g.type === 'ownGoal' && <span className="text-red-400">(CG)</span>}
                {g.type === 'penalty' && <span className="text-yellow-400">(P)</span>}
                <span className="text-gray-500">{g.clock}</span>
              </div>
            ))}
        </div>
      )}

      {/* Red cards */}
      {allCards.length > 0 && (
        <div className="w-full max-w-sm mx-auto space-y-0.5">
          {allCards.map((c, i) => (
            <div key={i} className="flex items-center justify-center gap-2 text-xs text-red-300">
              <span>🟥</span>
              <span className="font-medium">{c.athleteName}</span>
              <span className="text-gray-500">{c.clock} · {c.teamName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Substitutions (max 4) */}
      {allSubs.length > 0 && (
        <div className="w-full max-w-sm mx-auto">
          <div className="text-[10px] text-gray-600 uppercase tracking-wider mb-1">Substituições</div>
          <div className="space-y-0.5">
            {allSubs.slice(0, 4).map((s, i) => (
              <div key={i} className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <span className="text-green-400">↑</span><span>{s.playerOn}</span>
                <span className="text-red-400">↓</span><span>{s.playerOff}</span>
                <span className="text-gray-600">{s.clock}</span>
              </div>
            ))}
            {allSubs.length > 4 && (
              <div className="text-[10px] text-gray-600">+{allSubs.length - 4} mais</div>
            )}
          </div>
        </div>
      )}

      {!detail && (
        <div className="text-gray-600 text-xs">Carregando detalhes...</div>
      )}
    </div>
  );
}

function TeamBlock({ team }: { team: { logo: string; abbreviation: string; displayName: string } }) {
  return (
    <div className="flex flex-col items-center gap-1.5 w-16">
      {team.logo
        ? <img src={team.logo} alt={team.abbreviation} className="w-10 h-10 object-contain" />
        : <div className="w-10 h-10 rounded-full bg-white/10" />}
      <span className="text-xs font-bold text-center leading-tight">{team.abbreviation}</span>
    </div>
  );
}
