import type { Match, Team } from '../../types';
import { getLiveLabel, isHalftime } from '../../utils/matchStatus';

interface Props {
  matchCode?: string;
  match: Match | null;
  seed1Label: string;
  seed2Label: string;
  seed1Team?: Team;
  seed2Team?: Team;
  projected?: boolean;
  onClick: (id: string) => void;
  onSlotClick?: (matchCode: string) => void;
}

const MATCH_H = 74; // px — fixed card height

export default function BracketMatch({
  matchCode,
  match,
  seed1Label,
  seed2Label,
  seed1Team,
  seed2Team,
  projected,
  onClick,
  onSlotClick,
}: Props) {
  const isLive = match?.status.type.state === 'in';
  const isDone = match?.status.type.state === 'post';
  const home = match?.competitors[0];
  const away = match?.competitors[1];
  const homeTeam = home ?? seed1Team;
  const awayTeam = away ?? seed2Team;
  const homeWon = isDone && home && away && Number(home.score) > Number(away.score);
  const awayWon = isDone && home && away && Number(away.score) > Number(home.score);

  const isClickable = !!(match || (onSlotClick && matchCode));

  function handleClick() {
    if (match) onClick(match.id);
    else if (onSlotClick && matchCode) onSlotClick(matchCode);
  }

  return (
    <div
      className={`relative rounded-xl overflow-hidden transition-all duration-200 w-[175px] flex-shrink-0 flex flex-col justify-center
        ${isClickable ? 'cursor-pointer hover:scale-[1.04] hover:shadow-xl' : 'cursor-default'}
        ${isLive
          ? 'border border-red-500 shadow-red-500/20 shadow-md bg-[#0d4a26]'
          : projected
            ? 'border border-dashed border-[#c9a227]/35 bg-[#0a3d1f]'
            : 'border border-white/8 bg-[#0c4422]'
        }`}
      style={{ height: MATCH_H }}
      onClick={handleClick}
    >
      {/* Match code tag */}
      {matchCode && (
        <span className="absolute top-0.5 left-2 text-[8px] text-gray-700 font-mono">{matchCode}</span>
      )}

      {/* Live indicator */}
      {isLive && match && (() => {
        const ht = isHalftime(match.status);
        const label = getLiveLabel(match.status);
        return (
          <div className="absolute top-1 right-2 flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${ht ? 'bg-yellow-400' : 'bg-red-500'}`} />
            <span className={`text-[9px] font-bold ${ht ? 'text-yellow-400' : 'text-red-400'}`}>
              {label}
            </span>
          </div>
        );
      })()}

      {/* Projected indicator */}
      {projected && !isLive && !match && (
        <span className="absolute top-0.5 right-1.5 text-[7px] text-[#c9a227]/50">proj.</span>
      )}

      <TeamRow
        logo={homeTeam?.logo}
        name={homeTeam ? (homeTeam.abbreviation || homeTeam.displayName) : seed1Label}
        score={home?.score}
        isWinner={!!homeWon}
        isDone={isDone}
        hasTeam={!!homeTeam}
      />
      <div className="h-px bg-white/10" />
      <TeamRow
        logo={awayTeam?.logo}
        name={awayTeam ? (awayTeam.abbreviation || awayTeam.displayName) : seed2Label}
        score={away?.score}
        isWinner={!!awayWon}
        isDone={isDone}
        hasTeam={!!awayTeam}
      />
    </div>
  );
}

function TeamRow({
  logo,
  name,
  score,
  isWinner,
  isDone,
  hasTeam,
}: {
  logo?: string;
  name: string;
  score?: string;
  isWinner: boolean;
  isDone: boolean;
  hasTeam: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 px-2.5 py-2 ${isWinner ? 'bg-[#c9a227]/10' : ''}`}>
      {logo ? (
        <img
          src={logo}
          alt={name}
          className="w-5 h-5 object-contain flex-shrink-0"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
      ) : (
        <div className={`w-5 h-5 rounded-full flex-shrink-0 ${hasTeam ? 'bg-white/15' : 'bg-white/5'}`} />
      )}
      <span
        className={`text-[11px] flex-1 truncate font-medium leading-tight
          ${!hasTeam ? 'text-gray-600 italic' : isWinner ? 'text-[#c9a227] font-bold' : 'text-white'}`}
      >
        {name}
      </span>
      {score !== undefined && (
        <span
          className={`text-sm font-black min-w-[14px] text-right
            ${isDone ? (isWinner ? 'text-[#c9a227]' : 'text-gray-500') : 'text-white'}`}
        >
          {score}
        </span>
      )}
    </div>
  );
}
