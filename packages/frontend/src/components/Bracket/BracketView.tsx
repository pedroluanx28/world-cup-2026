import { useEffect, useRef, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import BracketMatch from './BracketMatch';
import BracketInfoModal from './BracketInfoModal';
import type { Group, Team, BracketMatchDef } from '../../types';
import { fetchStandings } from '../../services/api';

// ─── Official FIFA 2026 Round of 32 bracket ──────────────────────────────────
// Source: Official FIFA 2026 tournament regulations + draw results
//
// Group identities:
//   1E = Germany  |  1D = United States  |  1A = Mexico  |  1J = Argentina
//
// LEFT side (rows 1–8, feeds → Final from left):
//   M73  1E    vs 3ABCDF  ┐→ R16: M89
//   M74  1I    vs 3CDFGH  ┘
//   M75  2A    vs 2B      ┐→ R16: M90
//   M76  1F    vs 2C      ┘
//   M77  2K    vs 2L      ┐→ R16: M91
//   M78  1H    vs 2J      ┘
//   M79  1D    vs 3BEFIJ  ┐→ R16: M92
//   M80  1G    vs 3AEHIJ  ┘
//
// RIGHT side (rows 9–16, feeds → Final from right):
//   M81  1C    vs 2F      ┐→ R16: M93
//   M82  2E    vs 2I      ┘
//   M83  1A    vs 3CEFHI  ┐→ R16: M94
//   M84  1L    vs 3EHIJK  ┘
//   M85  1J    vs 2H      ┐→ R16: M95
//   M86  2D    vs 2G      ┘
//   M87  1B    vs 3EFGIJ  ┐→ R16: M96
//   M88  1K    vs 3DEIJL  ┘
// ─────────────────────────────────────────────────────────────────────────────

const LEFT_R32: BracketMatchDef[] = [
  { matchCode: 'M73', seed1: '1E', seed2: '3rd', thirdSlot: 'M73', r16Code: 'M89' }, // Germany
  { matchCode: 'M74', seed1: '1I', seed2: '3rd', thirdSlot: 'M74', r16Code: 'M89' },
  { matchCode: 'M75', seed1: '2A', seed2: '2B',                     r16Code: 'M90' },
  { matchCode: 'M76', seed1: '1F', seed2: '2C',                     r16Code: 'M90' },
  { matchCode: 'M77', seed1: '2K', seed2: '2L',                     r16Code: 'M91' },
  { matchCode: 'M78', seed1: '1H', seed2: '2J',                     r16Code: 'M91' },
  { matchCode: 'M79', seed1: '1D', seed2: '3rd', thirdSlot: 'M79', r16Code: 'M92' }, // USA
  { matchCode: 'M80', seed1: '1G', seed2: '3rd', thirdSlot: 'M80', r16Code: 'M92' },
];

const RIGHT_R32: BracketMatchDef[] = [
  { matchCode: 'M81', seed1: '1C', seed2: '2F',                     r16Code: 'M93' },
  { matchCode: 'M82', seed1: '2E', seed2: '2I',                     r16Code: 'M93' },
  { matchCode: 'M83', seed1: '1A', seed2: '3rd', thirdSlot: 'M83', r16Code: 'M94' }, // Mexico
  { matchCode: 'M84', seed1: '1L', seed2: '3rd', thirdSlot: 'M84', r16Code: 'M94' },
  { matchCode: 'M85', seed1: '1J', seed2: '2H',                     r16Code: 'M95' }, // Argentina
  { matchCode: 'M86', seed1: '2D', seed2: '2G',                     r16Code: 'M95' },
  { matchCode: 'M87', seed1: '1B', seed2: '3rd', thirdSlot: 'M87', r16Code: 'M96' },
  { matchCode: 'M88', seed1: '1K', seed2: '3rd', thirdSlot: 'M88', r16Code: 'M96' },
];

// ─── Annex C: eligible groups for each 3rd-place slot ────────────────────────
// Source: FIFA 2026 Official Tournament Regulations, Annex C
const ANNEX_C: Record<string, Set<string>> = {
  M73: new Set(['A', 'B', 'C', 'D', 'F']),   // Germany vs 3ABCDF
  M74: new Set(['C', 'D', 'F', 'G', 'H']),   // 1I vs 3CDFGH
  M79: new Set(['B', 'E', 'F', 'I', 'J']),   // USA vs 3BEFIJ
  M80: new Set(['A', 'E', 'H', 'I', 'J']),   // 1G vs 3AEHIJ
  M83: new Set(['C', 'E', 'F', 'H', 'I']),   // Mexico vs 3CEFHI
  M84: new Set(['E', 'H', 'I', 'J', 'K']),   // 1L vs 3EHIJK
  M87: new Set(['E', 'F', 'G', 'I', 'J']),   // 1B vs 3EFGIJ
  M88: new Set(['D', 'E', 'I', 'J', 'L']),   // 1K vs 3DEIJL
};

// ─── Annex C solver (backtracking bipartite matching) ────────────────────────
function solveAnnexC(qualifyingGroups: string[]): Record<string, string> {
  const slots = Object.keys(ANNEX_C);
  const assignment: Record<string, string> = {};

  function backtrack(remaining: string[], slotIdx: number): boolean {
    if (slotIdx === slots.length) return remaining.length === 0;
    const slot = slots[slotIdx];
    for (const group of remaining) {
      if (ANNEX_C[slot].has(group)) {
        assignment[slot] = group;
        if (backtrack(remaining.filter((g) => g !== group), slotIdx + 1)) return true;
        delete assignment[slot];
      }
    }
    return false;
  }

  backtrack(qualifyingGroups, 0);
  return assignment;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function letterOf(groupName: string): string {
  return groupName.replace('Group ', '').trim();
}

type RankMap = Record<string, Team[]>;

function buildRankMap(groups: Group[]): RankMap {
  const map: RankMap = {};
  for (const g of groups) {
    map[letterOf(g.name)] = g.entries.map((e) => e.team);
  }
  return map;
}

function getTeam(seed: string, rankMap: RankMap): Team | undefined {
  const m = seed.match(/^([12])([A-L])$/);
  if (!m) return undefined;
  return rankMap[m[2]]?.[Number(m[1]) - 1];
}

function rankThirds(groups: Group[]): Array<{ group: string; entry: Group['entries'][0] }> {
  return groups
    .filter((g) => g.entries.length >= 3)
    .map((g) => ({ group: letterOf(g.name), entry: g.entries[2] }))
    .sort((a, b) => {
      const [t1, t2] = [a.entry, b.entry];
      return (
        t2.points   - t1.points   ||
        t2.goalDiff - t1.goalDiff ||
        t2.goalsFor - t1.goalsFor ||
        t2.wins     - t1.wins
      );
    });
}

// ─── Layout constants ─────────────────────────────────────────────────────────
const SLOT_H  = 88;
const TOTAL_H = 8 * SLOT_H; // 704 px

// ─── Sub-components ───────────────────────────────────────────────────────────
type SlotDef = {
  def: BracketMatchDef;
  seed1Team?: Team;
  seed2Team?: Team;
  projected: boolean;
};

function R32Column({
  label,
  slots,
  onMatchClick,
  onSlotClick,
}: {
  label: string;
  slots: SlotDef[];
  onMatchClick: (id: string) => void;
  onSlotClick: (matchCode: string, slot: SlotDef) => void;
}) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-[#c9a227] font-bold text-[9px] uppercase tracking-widest mb-2 whitespace-nowrap">
        {label}
      </span>
      <div className="flex flex-col justify-around" style={{ height: TOTAL_H }}>
        {slots.map((s, i) => (
          <BracketMatch
            key={i}
            matchCode={s.def.matchCode}
            match={null}
            seed1Label={s.def.seed1}
            seed2Label={s.def.seed2}
            seed1Team={s.seed1Team}
            seed2Team={s.seed2Team}
            projected={s.projected}
            onClick={onMatchClick}
            onSlotClick={(mc) => onSlotClick(mc, s)}
          />
        ))}
      </div>
    </div>
  );
}

function EmptyColumn({ label, rows }: { label: string; rows: number }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-[#c9a227] font-bold text-[9px] uppercase tracking-widest mb-2 whitespace-nowrap">
        {label}
      </span>
      <div className="flex flex-col justify-around" style={{ height: TOTAL_H }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="w-[175px] border border-dashed border-white/10 rounded-xl flex items-center justify-center"
            style={{ height: 74 }}
          >
            <span className="text-gray-700 text-[10px]">a definir</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
interface Props {
  onMatchClick: (id: string) => void;
}

export default function BracketView({ onMatchClick }: Props) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [exporting, setExporting] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SlotDef & { matchCode: string } | null>(null);
  const bracketContentRef = useRef<HTMLDivElement>(null);

  async function exportPDF() {
    if (!bracketContentRef.current || exporting) return;
    setExporting(true);
    try {
      const el = bracketContentRef.current;
      const canvas = await html2canvas(el, {
        backgroundColor: '#0a2a14',
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const img = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const ratio = Math.min(pw / canvas.width, ph / canvas.height);
      const iw = canvas.width * ratio;
      const ih = canvas.height * ratio;
      pdf.addImage(img, 'PNG', (pw - iw) / 2, (ph - ih) / 2, iw, ih);
      pdf.save('copa-2026-mata-mata.pdf');
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    fetchStandings().then(setGroups).catch(() => {});
  }, []);

  const rankMap = buildRankMap(groups);
  const sortedThirds = rankThirds(groups);
  const top8Thirds = sortedThirds.slice(0, 8);
  const top8Groups = top8Thirds.map((t) => t.group);
  const annexAssignment = top8Groups.length === 8 ? solveAnnexC(top8Groups) : {};

  function buildSlots(defs: BracketMatchDef[]): SlotDef[] {
    return defs.map((def) => {
      const seed1Team = getTeam(def.seed1, rankMap);
      let seed2Team = getTeam(def.seed2, rankMap);

      if (def.thirdSlot && !seed2Team) {
        const assignedGroup = annexAssignment[def.thirdSlot];
        if (assignedGroup) {
          const found = sortedThirds.find((t) => t.group === assignedGroup);
          if (found) seed2Team = found.entry.team;
        }
      }

      return { def, seed1Team, seed2Team, projected: !!(seed1Team || seed2Team) };
    });
  }

  const leftSlots  = buildSlots(LEFT_R32);
  const rightSlots = buildSlots(RIGHT_R32);

  return (
    <div className="w-full">
      <TransformWrapper
        initialScale={0.72}
        minScale={0.25}
        maxScale={2.5}
        wheel={{ step: 0.07, activationKeys: ['Control'] }}
        pinch={{ step: 5 }}
        limitToBounds={false}
        centerOnInit
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            {/* Controls */}
            <div className="flex gap-2 mb-4 justify-center flex-wrap items-center">
              <button
                onClick={() => zoomIn()}
                className="bg-[#c9a227]/20 hover:bg-[#c9a227]/40 text-[#c9a227] font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
              >
                + Zoom
              </button>
              <button
                onClick={() => zoomOut()}
                className="bg-[#c9a227]/20 hover:bg-[#c9a227]/40 text-[#c9a227] font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
              >
                − Zoom
              </button>
              <button
                onClick={() => resetTransform()}
                className="bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
              >
                Reset
              </button>
              <button
                onClick={exportPDF}
                disabled={exporting}
                className="bg-[#c9a227]/20 hover:bg-[#c9a227]/40 disabled:opacity-50 text-[#c9a227] font-bold px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5"
              >
                {exporting ? (
                  <>
                    <span className="animate-spin inline-block">⏳</span> Gerando…
                  </>
                ) : (
                  <>📄 Exportar PDF</>
                )}
              </button>
              <div className="flex items-center gap-3 text-[10px] text-gray-500 ml-2">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-px border-t border-dashed border-[#c9a227]/50 inline-block" />
                  Projetado
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-red-500 rounded-full" />
                  Ao vivo
                </span>
              </div>
            </div>

            <TransformComponent
              wrapperStyle={{ width: '100%', overflow: 'hidden' }}
              contentStyle={{ cursor: 'grab', userSelect: 'none', padding: '12px 8px' }}
            >
              <div ref={bracketContentRef} className="flex items-center gap-4">

                {/* ══ LEFT (rows 1–8) ══ */}
                <R32Column label="32 Avos" slots={leftSlots} onMatchClick={onMatchClick} onSlotClick={(mc, s) => setSelectedSlot({ ...s, matchCode: mc })} />
                <EmptyColumn label="16 Avos" rows={4} />
                <EmptyColumn label="Quartas" rows={2} />
                <EmptyColumn label="Semis"   rows={1} />

                {/* ══ CENTER ══ */}
                <div
                  className="flex flex-col items-center justify-center gap-8 flex-shrink-0"
                  style={{ height: TOTAL_H }}
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[#c9a227] font-black text-xs uppercase tracking-widest">
                      🏆 Final
                    </span>
                    <div
                      className="w-[175px] border border-dashed border-[#c9a227]/30 rounded-xl flex items-center justify-center"
                      style={{ height: 74 }}
                    >
                      <span className="text-gray-600 text-[10px]">Final</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-gray-500 font-bold text-[9px] uppercase tracking-widest">
                      3º Lugar
                    </span>
                    <div
                      className="w-[175px] border border-dashed border-white/10 rounded-xl flex items-center justify-center"
                      style={{ height: 74 }}
                    >
                      <span className="text-gray-700 text-[10px]">3º lugar</span>
                    </div>
                  </div>
                </div>

                {/* ══ RIGHT (rows 9–16) ══ */}
                <EmptyColumn label="Semis"   rows={1} />
                <EmptyColumn label="Quartas" rows={2} />
                <EmptyColumn label="16 Avos" rows={4} />
                <R32Column label="32 Avos" slots={rightSlots} onMatchClick={onMatchClick} onSlotClick={(mc, s) => setSelectedSlot({ ...s, matchCode: mc })} />

              </div>
            </TransformComponent>
          </>
        )}
      </TransformWrapper>

      {/* Match info modal for upcoming R32 matches */}
      {selectedSlot && (
        <BracketInfoModal
          matchCode={selectedSlot.matchCode}
          seed1Label={selectedSlot.def.seed1}
          seed2Label={selectedSlot.def.seed2}
          seed1Team={selectedSlot.seed1Team}
          seed2Team={selectedSlot.seed2Team}
          onClose={() => setSelectedSlot(null)}
        />
      )}
    </div>
  );
}
