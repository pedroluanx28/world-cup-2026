import { useState } from 'react';
import BracketView from './components/Bracket/BracketView';
import HomeTab from './components/Home/HomeTab';
import MatchModal from './components/MatchModal/MatchModal';
import GroupStandings from './components/GroupStandings/GroupStandings';
import { useLiveMatches } from './hooks/useLiveMatches';
import { useMatchHistory } from './hooks/useMatchHistory';
import { useUpcomingMatches } from './hooks/useUpcomingMatches';

const KNOCKOUT_START = new Date('2026-07-04T00:00:00Z');

type Tab = 'home' | 'bracket' | 'groups';

export default function App() {
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const { matches, liveMatches, loading } = useLiveMatches();
  const recentMatches = useMatchHistory(matches);
  const upcomingMatches = useUpcomingMatches(matches);
  const isKnockout = new Date() >= KNOCKOUT_START;

  return (
    <div className="min-h-screen flex flex-col bg-pitch">
      {/* ── Header ── */}
      <header className="flex-shrink-0 bg-black/50 border-b border-[#c9a227]/30 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚽</span>
            <div>
              <h1 className="text-lg font-black text-white leading-none">Copa do Mundo 2026</h1>
              <p className="text-[#c9a227] text-[10px] font-medium">Simulador Mata-Mata</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-black/30 rounded-xl p-1">
            <TabButton active={activeTab === 'home'} onClick={() => setActiveTab('home')}>
              🏠 Home
            </TabButton>
            <TabButton active={activeTab === 'bracket'} onClick={() => setActiveTab('bracket')}>
              🏆 Mata-Mata
            </TabButton>
            <TabButton active={activeTab === 'groups'} onClick={() => setActiveTab('groups')}>
              👥 Fase de Grupos
            </TabButton>
          </div>

          <div className="flex items-center gap-2">
            <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              isKnockout
                ? 'bg-[#c9a227]/20 text-[#c9a227] border border-[#c9a227]/50'
                : 'bg-blue-500/20 text-blue-300 border border-blue-500/50'
            }`}>
              {isKnockout ? 'Mata-Mata' : 'Grupos'}
            </div>

            {liveMatches.length > 0 && (
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                {liveMatches.length} ao vivo
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-4 py-6">
        {/* ── Home Tab ── */}
        {activeTab === 'home' && (
          <HomeTab
            liveMatches={liveMatches}
            recentMatches={recentMatches}
            upcomingMatches={upcomingMatches}
            onMatchClick={setSelectedMatchId}
          />
        )}

        {/* ── Bracket Tab ── */}
        {activeTab === 'bracket' && (
          <>
            {!isKnockout && (
              <div className="mb-6 bg-blue-900/30 border border-blue-500/30 rounded-2xl p-5 text-center">
                <p className="text-blue-300 font-semibold text-base mb-1">
                  ⏳ A fase mata-mata ainda não começou
                </p>
                <p className="text-gray-400 text-sm">
                  Fase de grupos em andamento. Mata-mata começa em{' '}
                  <span className="text-[#c9a227] font-bold">4 de julho de 2026</span>.{' '}
                  Os confrontos abaixo são <span className="text-[#c9a227]">projetados</span> com base na classificação atual.
                </p>
              </div>
            )}

            <section>
              <h2 className="text-white font-black text-xl mb-4 flex items-center gap-2">
                🏆 Chave do Mata-Mata
              </h2>
              {loading ? (
                <div className="text-center py-20 text-gray-400">
                  <div className="text-3xl mb-3">⚽</div>
                  Carregando dados da Copa...
                </div>
              ) : (
                <BracketView onMatchClick={setSelectedMatchId} />
              )}
            </section>
          </>
        )}

        {/* ── Groups Tab ── */}
        {activeTab === 'groups' && <GroupStandings liveMatches={liveMatches} />}
      </main>

      {/* ── Match Modal ── */}
      {selectedMatchId && (
        <MatchModal matchId={selectedMatchId} onClose={() => setSelectedMatchId(null)} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
        active
          ? 'bg-[#c9a227] text-black'
          : 'text-gray-400 hover:text-white hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}
