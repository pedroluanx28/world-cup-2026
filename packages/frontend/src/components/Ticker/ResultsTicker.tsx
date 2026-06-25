import type { Match } from '../../types';

interface Props {
  matches: Match[];
  onMatchClick: (id: string) => void;
}

function MatchChip({ match, onClick }: { match: Match; onClick: () => void }) {
  const home = match.competitors[0];
  const away = match.competitors[1];
  const isLive = match.status.type.state === 'in';

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium
        whitespace-nowrap mx-2 transition-colors flex-shrink-0
        ${isLive
          ? 'border-red-500 bg-red-500/10 hover:bg-red-500/20 text-white'
          : 'border-white/15 bg-white/5 hover:bg-white/10 text-gray-200'
        }`}
    >
      {isLive && <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />}
      <span className="flex items-center gap-1">
        {home.logo && <img src={home.logo} alt={home.abbreviation} className="w-4 h-4 object-contain" />}
        <span>{home.abbreviation}</span>
      </span>
      <span className="text-[#c9a227] font-black">{home.score ?? '?'} – {away.score ?? '?'}</span>
      <span className="flex items-center gap-1">
        <span>{away.abbreviation}</span>
        {away.logo && <img src={away.logo} alt={away.abbreviation} className="w-4 h-4 object-contain" />}
      </span>
      {isLive && match.status.clock && (
        <span className="text-red-400">{match.status.clock}'</span>
      )}
    </button>
  );
}

export default function ResultsTicker({ matches, onMatchClick }: Props) {
  if (matches.length === 0) return null;

  // De-duplicate by id
  const unique = matches.filter((m, i, arr) => arr.findIndex(x => x.id === m.id) === i);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-black/85 backdrop-blur border-t border-[#c9a227]/30 h-12 flex items-center overflow-hidden">
      {/* Label hidden on mobile (sm: breakpoint = 640px) */}
      <div className="hidden sm:flex text-[#c9a227] font-bold text-[10px] uppercase tracking-widest px-3 border-r border-[#c9a227]/30 h-full items-center flex-shrink-0 bg-black/40 whitespace-nowrap">
        Últimas 24h
      </div>

      <div className="flex-1 overflow-hidden">
        {/* Seamless loop: one copy, animation goes 0 → -50% */}
        <div
          className="flex items-center"
          style={{
            width: 'max-content',
            animation: `ticker ${Math.max(20, unique.length * 8)}s linear infinite`,
          }}
        >
          {[...unique, ...unique].map((match, i) => (
            <MatchChip
              key={`${match.id}-${i}`}
              match={match}
              onClick={() => onMatchClick(match.id)}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes ticker {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        div[style*="ticker"]:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}
