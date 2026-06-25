import { useEffect, useRef, useState } from 'react';
import { fetchMatchesByDate, fetchMatchDetail } from '../../services/api';
import type { Team, MatchDetail } from '../../types';
import { getLiveLabel, isHalftime } from '../../utils/matchStatus';

// Official FIFA 2026 Round of 32 schedule (UTC times from ESPN)
export const R32_SCHEDULE: Record<string, { date: string; venue: string; city: string }> = {
  M73: { date: '2026-06-29T20:30:00Z', venue: 'Gillette Stadium',                    city: 'Foxborough, MA · EUA'       },
  M74: { date: '2026-06-30T21:00:00Z', venue: 'MetLife Stadium',                     city: 'East Rutherford, NJ · EUA'  },
  M75: { date: '2026-06-28T19:00:00Z', venue: 'SoFi Stadium',                        city: 'Inglewood, CA · EUA'        },
  M76: { date: '2026-06-30T01:00:00Z', venue: 'Estadio BBVA',                        city: 'Guadalupe · México'         },
  M77: { date: '2026-07-02T23:00:00Z', venue: 'BMO Field',                           city: 'Toronto · Canadá'           },
  M78: { date: '2026-07-02T19:00:00Z', venue: 'SoFi Stadium',                        city: 'Inglewood, CA · EUA'        },
  M79: { date: '2026-07-02T00:00:00Z', venue: "Levi's Stadium",                      city: 'Santa Clara, CA · EUA'      },
  M80: { date: '2026-07-01T20:00:00Z', venue: 'Lumen Field',                         city: 'Seattle, WA · EUA'          },
  M81: { date: '2026-06-29T17:00:00Z', venue: 'NRG Stadium',                         city: 'Houston, TX · EUA'          },
  M82: { date: '2026-06-30T17:00:00Z', venue: 'AT&T Stadium',                        city: 'Arlington, TX · EUA'        },
  M83: { date: '2026-07-01T01:00:00Z', venue: 'Estadio Banorte',                     city: 'Cidade do México · México'  },
  M84: { date: '2026-07-01T16:00:00Z', venue: 'Mercedes-Benz Stadium',               city: 'Atlanta, GA · EUA'          },
  M85: { date: '2026-07-03T22:00:00Z', venue: 'Hard Rock Stadium',                   city: 'Miami Gardens, FL · EUA'    },
  M86: { date: '2026-07-03T18:00:00Z', venue: 'AT&T Stadium',                        city: 'Arlington, TX · EUA'        },
  M87: { date: '2026-07-03T03:00:00Z', venue: 'BC Place',                            city: 'Vancouver · Canadá'         },
  M88: { date: '2026-07-04T01:30:00Z', venue: 'GEHA Field at Arrowhead Stadium',     city: 'Kansas City, MO · EUA'      },
};

function utcDateStr(iso: string) {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const dateStr = d.toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
  const timeStr = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
  return { dateStr: dateStr.charAt(0).toUpperCase() + dateStr.slice(1), timeStr };
}

interface Props {
  matchCode: string;
  seed1Label: string;
  seed2Label: string;
  seed1Team?: Team;
  seed2Team?: Team;
  onClose: () => void;
}

function TeamPreview({ team, label }: { team?: Team; label: string }) {
  const displayLabel = label.startsWith('3rd') || label === '3rd' ? '3° Colocado' : label;
  return (
    <div className="flex flex-col items-center gap-2 w-20">
      {team?.logo ? (
        <img
          src={team.logo} alt={team.displayName}
          className="w-14 h-14 object-contain"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center text-2xl">?</div>
      )}
      <span className="text-xs font-bold text-center leading-tight text-white">
        {team?.displayName ?? displayLabel}
      </span>
      {team && <span className="text-[10px] text-gray-500">{label}</span>}
    </div>
  );
}

export default function BracketInfoModal({
  matchCode, seed1Label, seed2Label, seed1Team, seed2Team, onClose,
}: Props) {
  const schedule = R32_SCHEDULE[matchCode];
  const [espnMatchId, setEspnMatchId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lookupRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Try to find the ESPN event ID for this slot by searching the scoreboard date
  useEffect(() => {
    if (!schedule) return;

    async function lookup() {
      const matches = await fetchMatchesByDate(utcDateStr(schedule.date));
      const found = matches.find((m) => {
        const abbrs = m.competitors.map((c) => c.abbreviation);
        return (
          (seed1Team && abbrs.includes(seed1Team.abbreviation)) ||
          (seed2Team && abbrs.includes(seed2Team.abbreviation))
        );
      });
      if (found) {
        setEspnMatchId(found.id);
        if (lookupRef.current) {
          clearInterval(lookupRef.current);
          lookupRef.current = null;
        }
      }
    }

    lookup();
    // Retry lookup every minute in case ESPN adds the event later
    lookupRef.current = setInterval(lookup, 60_000);
    return () => {
      if (lookupRef.current) clearInterval(lookupRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchCode]);

  // Poll match detail when we have an ESPN ID
  useEffect(() => {
    if (!espnMatchId) return;
    let stopped = false;

    async function load() {
      try {
        const d = await fetchMatchDetail(espnMatchId!);
        if (stopped) return;
        setDetail(d);
        if (d.status.type.state === 'post' && timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } catch {
        // ignore
      }
    }

    load();
    timerRef.current = setInterval(load, 10_000);
    return () => {
      stopped = true;
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    };
  }, [espnMatchId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const state = detail?.status.type.state ?? 'pre';
  const isLive = state === 'in';
  const isDone = state === 'post';
  const showLiveData = (isLive || isDone) && detail;

  const { dateStr, timeStr } = schedule
    ? formatDate(schedule.date)
    : { dateStr: 'A confirmar', timeStr: '' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#0d4a26] border border-[#c9a227]/30 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="px-5 py-3 bg-[#c9a227]/10 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[#c9a227] font-black text-sm uppercase tracking-widest">{matchCode}</span>
            <span className="text-gray-500 text-xs">· 32 Avos de Final</span>
            {isLive && detail && (() => {
              const ht = isHalftime(detail.status);
              const label = getLiveLabel(detail.status);
              return (
                <span className="flex items-center gap-1 ml-1">
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${ht ? 'bg-yellow-400' : 'bg-red-500'}`} />
                  <span className={`text-[10px] font-bold ${ht ? 'text-yellow-400' : 'text-red-400'}`}>
                    {label}
                  </span>
                </span>
              );
            })()}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors text-lg leading-none">
            ✕
          </button>
        </div>

        {showLiveData ? (
          /* ── Live / finished view ── */
          <>
            <div className="px-5 py-5 border-b border-white/10">
              <div className="flex items-center justify-center gap-4">
                <div className="flex flex-col items-center gap-2 w-20">
                  {detail.homeTeam.logo
                    ? <img src={detail.homeTeam.logo} alt={detail.homeTeam.abbreviation} className="w-14 h-14 object-contain" />
                    : <div className="w-14 h-14 rounded-full bg-white/10" />}
                  <span className="text-xs font-bold text-center leading-tight">{detail.homeTeam.displayName}</span>
                </div>

                <div className="text-center flex-shrink-0">
                  <div className="text-3xl font-black text-[#c9a227] tabular-nums">
                    {detail.homeTeam.score ?? '–'} : {detail.awayTeam.score ?? '–'}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {detail.status.type.shortDetail || detail.status.type.description}
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2 w-20">
                  {detail.awayTeam.logo
                    ? <img src={detail.awayTeam.logo} alt={detail.awayTeam.abbreviation} className="w-14 h-14 object-contain" />
                    : <div className="w-14 h-14 rounded-full bg-white/10" />}
                  <span className="text-xs font-bold text-center leading-tight">{detail.awayTeam.displayName}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-5 space-y-5">
              {detail.goals.length > 0 ? (
                <div>
                  <h3 className="text-[#c9a227] font-bold text-xs uppercase tracking-wider mb-3">⚽ Gols</h3>
                  <ul className="space-y-2">
                    {detail.goals.map((g, i) => (
                      <li key={i} className="flex items-center justify-between text-sm gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="font-semibold">{g.athleteName || 'Desconhecido'}</span>
                          {g.type === 'ownGoal' && <span className="text-red-400 text-xs">(contra)</span>}
                          {g.type === 'penalty' && <span className="text-yellow-400 text-xs">(pen.)</span>}
                        </span>
                        <span className="text-gray-400 text-xs whitespace-nowrap">{g.clock} · {g.teamName}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">Nenhum gol registrado ainda.</p>
              )}

              {detail.cards.length > 0 && (
                <div>
                  <h3 className="text-red-400 font-bold text-xs uppercase tracking-wider mb-3">🟥 Cartões Vermelhos</h3>
                  <ul className="space-y-2">
                    {detail.cards.map((c, i) => (
                      <li key={i} className="flex items-center justify-between text-sm gap-2">
                        <span className="font-semibold">{c.athleteName}</span>
                        <span className="text-gray-400 text-xs whitespace-nowrap">{c.clock} · {c.teamName}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.subs.length > 0 && (
                <div>
                  <h3 className="text-gray-400 font-bold text-xs uppercase tracking-wider mb-3">Substituições</h3>
                  <ul className="space-y-1.5">
                    {detail.subs.map((s, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                        <span className="text-green-400 font-bold">↑</span>
                        <span>{s.playerOn}</span>
                        <span className="text-red-400 font-bold">↓</span>
                        <span className="text-gray-500">{s.playerOff}</span>
                        <span className="ml-auto text-gray-600 text-xs whitespace-nowrap">{s.clock} · {s.teamName}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        ) : (
          /* ── Pre-game view ── */
          <>
            <div className="px-5 py-6 flex items-center justify-center gap-4">
              <TeamPreview team={seed1Team} label={seed1Label} />
              <div className="flex flex-col items-center gap-1 px-2">
                <span className="text-[#c9a227] font-black text-xl">VS</span>
                {(!seed1Team || !seed2Team) && (
                  <span className="text-gray-600 text-[9px] text-center leading-tight">a definir</span>
                )}
              </div>
              <TeamPreview team={seed2Team} label={seed2Label} />
            </div>

            {schedule ? (
              <div className="px-5 pb-5 space-y-3 border-t border-white/10 pt-4">
                <div className="flex items-start gap-3">
                  <span className="text-lg flex-shrink-0">📅</span>
                  <div>
                    <div className="text-white font-semibold text-sm">{dateStr}</div>
                    <div className="text-[#c9a227] font-black text-lg">
                      {timeStr}{' '}
                      <span className="text-gray-400 font-normal text-xs">(horário de Brasília)</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-lg flex-shrink-0">🏟️</span>
                  <div>
                    <div className="text-white font-semibold text-sm">{schedule.venue}</div>
                    <div className="text-gray-400 text-xs">{schedule.city}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-5 pb-5 text-center text-gray-500 text-sm">Horário a confirmar</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
