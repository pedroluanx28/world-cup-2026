import type { Match } from '../../types';
import LiveMatchesSection from '../LiveSection/LiveMatchesSection';

interface Props {
  liveMatches: Match[];
  recentMatches: Match[];
  upcomingMatches: Match[];
  onMatchClick: (id: string) => void;
}

function formatDateTime(dateStr: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(dateStr));
}

function MatchCard({
  match,
  variant,
  onClick,
}: {
  match: Match;
  variant: 'recent' | 'upcoming';
  onClick: () => void;
}) {
  const home = match.competitors[0];
  const away = match.competitors[1];

  return (
    <button
      onClick={onClick}
      className="w-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#c9a227]/40 rounded-xl p-4 transition-all text-left group"
    >
      {/* Meta row */}
      <div className="flex items-center justify-between mb-3">
        {match.groups ? (
          <span className="text-[10px] text-gray-500 uppercase tracking-wider">{match.groups}</span>
        ) : (
          <span />
        )}
        {variant === 'upcoming' ? (
          <span className="text-[11px] text-[#c9a227] font-semibold">{formatDateTime(match.date)}</span>
        ) : (
          <span className="text-[10px] text-gray-500">
            {match.status.type.shortDetail || 'Encerrado'}
          </span>
        )}
      </div>

      {/* Teams + score */}
      <div className="flex items-center gap-3">
        {/* Home team */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {home.logo ? (
            <img src={home.logo} alt={home.abbreviation} className="w-8 h-8 object-contain flex-shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0" />
          )}
          <span className="text-sm font-semibold truncate text-white">{home.displayName}</span>
        </div>

        {/* Score or vs */}
        <div className="flex-shrink-0 text-center min-w-[56px]">
          {variant === 'recent' ? (
            <span className="text-lg font-black tabular-nums text-[#c9a227]">
              {home.score ?? '0'} – {away.score ?? '0'}
            </span>
          ) : (
            <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">vs</span>
          )}
        </div>

        {/* Away team */}
        <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
          <span className="text-sm font-semibold truncate text-white text-right">{away.displayName}</span>
          {away.logo ? (
            <img src={away.logo} alt={away.abbreviation} className="w-8 h-8 object-contain flex-shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0" />
          )}
        </div>
      </div>

      <div className="mt-2 text-[10px] text-gray-600 group-hover:text-gray-500 transition-colors text-right">
        Ver detalhes →
      </div>
    </button>
  );
}

function SectionEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white/3 border border-white/8 rounded-xl p-6 text-center text-gray-500 text-sm">
      {children}
    </div>
  );
}

export default function HomeTab({ liveMatches, recentMatches, upcomingMatches, onMatchClick }: Props) {
  return (
    <div className="space-y-10">
      {/* ── Ao Vivo ── */}
      {liveMatches.length > 0 && (
        <section>
          <h2 className="text-white font-black text-xl mb-4 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse inline-block" />
            Jogos ao Vivo
          </h2>
          <LiveMatchesSection liveMatches={liveMatches} />
        </section>
      )}

      {/* ── Jogos Encerrados ── */}
      <section>
        <h2 className="text-white font-black text-xl mb-4">
          ⏱ Jogos Encerrados{' '}
          <span className="text-gray-500 font-normal text-sm">(Últimas 24 horas)</span>
        </h2>
        {recentMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {recentMatches.map((m) => (
              <MatchCard key={m.id} match={m} variant="recent" onClick={() => onMatchClick(m.id)} />
            ))}
          </div>
        ) : (
          <SectionEmpty>Nenhum jogo encerrado nas últimas 24 horas.</SectionEmpty>
        )}
      </section>

      {/* ── Próximos Jogos ── */}
      <section>
        <h2 className="text-white font-black text-xl mb-4">
          📅 Próximos Jogos{' '}
          <span className="text-gray-500 font-normal text-sm">(Próximas 24 horas)</span>
        </h2>
        {upcomingMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {upcomingMatches.map((m) => (
              <MatchCard key={m.id} match={m} variant="upcoming" onClick={() => onMatchClick(m.id)} />
            ))}
          </div>
        ) : (
          <SectionEmpty>Nenhum jogo programado para as próximas 24 horas.</SectionEmpty>
        )}
      </section>
    </div>
  );
}
