import { useEffect, useRef, useState } from 'react';
import { fetchMatchDetail } from '../../services/api';
import type { MatchDetail } from '../../types';
import { getLiveLabel, isHalftime } from '../../utils/matchStatus';

function formatMatchDate(iso: string) {
  const d = new Date(iso);
  const dateStr = d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
  const timeStr = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
  return {
    dateStr: dateStr.charAt(0).toUpperCase() + dateStr.slice(1),
    timeStr,
  };
}

interface Props {
  matchId: string;
  onClose: () => void;
}

export default function MatchModal({ matchId, onClose }: Props) {
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let stopped = false;

    async function load() {
      try {
        const d = await fetchMatchDetail(matchId);
        if (stopped) return;
        setDetail(d);
        setLoading(false);
        // Stop polling once game is finished
        if (d.status.type.state === 'post' && timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } catch {
        if (!stopped) {
          setError(true);
          setLoading(false);
        }
      }
    }

    load();
    timerRef.current = setInterval(load, 10_000);

    return () => {
      stopped = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [matchId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#0d4a26] border border-[#c9a227]/30 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        {loading && (
          <div className="p-12 text-center">
            <div className="text-3xl mb-3 animate-spin">⚽</div>
            <p className="text-gray-400">Carregando detalhes...</p>
          </div>
        )}
        {error && (
          <div className="p-10 text-center">
            <p className="text-red-400 mb-4">Erro ao carregar detalhes do jogo.</p>
            <button className="text-[#c9a227] underline" onClick={onClose}>Fechar</button>
          </div>
        )}
        {detail && (
          <>
            {/* Header */}
            <div className="p-5 border-b border-white/10">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  {detail.status.type.state === 'in' && (() => {
                    const ht = isHalftime(detail.status);
                    const label = getLiveLabel(detail.status);
                    return (
                      <>
                        <span className={`w-2 h-2 rounded-full animate-pulse ${ht ? 'bg-yellow-400' : 'bg-red-500'}`} />
                        <span className={`font-bold text-xs uppercase tracking-wider ${ht ? 'text-yellow-400' : 'text-red-400'}`}>
                          {label}
                        </span>
                      </>
                    );
                  })()}
                  {detail.status.type.state === 'post' && (
                    <span className="text-gray-500 text-xs">Encerrado</span>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-white transition-colors text-lg leading-none"
                >
                  ✕
                </button>
              </div>

              {detail.groupName && (
                <div className="flex justify-center mb-3">
                  <span className="bg-[#c9a227]/15 border border-[#c9a227]/30 text-[#c9a227] text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                    {detail.groupName}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-center gap-4">
                <TeamCard team={detail.homeTeam} />
                <div className="text-center flex-shrink-0">
                  {detail.status.type.state === 'pre' ? (
                    detail.date ? (() => {
                      const { dateStr, timeStr } = formatMatchDate(detail.date);
                      return (
                        <div className="flex flex-col items-center gap-1">
                          <div className="text-[11px] text-gray-400 leading-tight">{dateStr}</div>
                          <div className="text-xl font-black text-[#c9a227]">{timeStr}</div>
                          <div className="text-[10px] text-gray-500">(horário de Brasília)</div>
                        </div>
                      );
                    })() : (
                      <div className="text-xs text-gray-400">A confirmar</div>
                    )
                  ) : (
                    <div className="text-3xl font-black text-[#c9a227] tabular-nums">
                      {detail.homeTeam.score ?? '–'} : {detail.awayTeam.score ?? '–'}
                    </div>
                  )}
                </div>
                <TeamCard team={detail.awayTeam} />
              </div>
            </div>

            {/* Body */}
            {detail.status.type.state !== 'pre' && (
              <div className="p-5 space-y-5">
                {detail.goals.length > 0 ? (
                  <div>
                    <h3 className="text-[#c9a227] font-bold text-xs uppercase tracking-wider mb-3">
                      ⚽ Gols
                    </h3>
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
                    <h3 className="text-red-400 font-bold text-xs uppercase tracking-wider mb-3">
                      🟥 Cartões Vermelhos
                    </h3>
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
                    <h3 className="text-gray-400 font-bold text-xs uppercase tracking-wider mb-3">
                      Substituições
                    </h3>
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
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TeamCard({ team }: { team: { displayName: string; logo: string } }) {
  return (
    <div className="flex flex-col items-center gap-2 min-w-[70px]">
      {team.logo ? (
        <img
          src={team.logo}
          alt={team.displayName}
          className="w-12 h-12 object-contain"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-xl">⚽</div>
      )}
      <span className="text-xs text-center font-semibold leading-tight max-w-[70px]">{team.displayName}</span>
    </div>
  );
}
