import { useState } from 'react';
import type { Match } from '../../types';

interface Props {
  liveMatches: Match[];
  onMatchClick: (id: string) => void;
}

export default function GroupLivePopup({ liveMatches, onMatchClick }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (liveMatches.length === 0 || dismissed) return null;

  return (
    <div className="fixed right-4 top-20 z-40 w-64 bg-[#0d4a26] border border-red-500/50 rounded-2xl shadow-2xl shadow-red-900/30 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-red-500/10 border-b border-red-500/30">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
          <span className="text-red-400 font-bold text-xs uppercase tracking-wider">
            Ao Vivo — Grupos
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="text-gray-400 hover:text-white text-xs px-1"
            aria-label="Minimizar"
          >
            {collapsed ? '▲' : '▼'}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="text-gray-400 hover:text-white text-xs px-1"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="divide-y divide-white/10 max-h-80 overflow-y-auto">
          {liveMatches.map((match) => {
            const home = match.competitors[0];
            const away = match.competitors[1];
            return (
              <button
                key={match.id}
                onClick={() => onMatchClick(match.id)}
                className="w-full px-4 py-3 text-left hover:bg-white/5 transition-colors"
              >
                {match.groups && (
                  <div className="text-[10px] text-gray-500 uppercase mb-1">{match.groups}</div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <TeamMini team={home} />
                  <div className="text-center flex-shrink-0">
                    <div className="text-lg font-black text-[#c9a227] leading-none">
                      {home.score ?? '0'} – {away.score ?? '0'}
                    </div>
                    {match.status.clock && (
                      <div className="text-[10px] text-red-400 mt-0.5">
                        {match.status.clock}'
                      </div>
                    )}
                  </div>
                  <TeamMini team={away} right />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TeamMini({
  team,
  right,
}: {
  team: { logo: string; abbreviation: string; displayName: string };
  right?: boolean;
}) {
  return (
    <div className={`flex items-center gap-1.5 flex-1 ${right ? 'flex-row-reverse' : ''}`}>
      {team.logo ? (
        <img src={team.logo} alt={team.abbreviation} className="w-7 h-7 object-contain flex-shrink-0" />
      ) : (
        <div className="w-7 h-7 rounded-full bg-white/10 flex-shrink-0" />
      )}
      <span className="text-xs font-semibold truncate">{team.abbreviation}</span>
    </div>
  );
}
