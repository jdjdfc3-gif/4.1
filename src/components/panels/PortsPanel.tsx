import { useState } from 'react';
import {
  Anchor,
  ArrowUp,
  Crosshair,
  Shield,
  Ship,
  Swords,
  Users,
} from 'lucide-react';
import type { Language } from '../../data/content';
import {
  formatMoney,
  getFleetSummary,
  NAVAL_CLASS_LABELS,
  SHIP_PROJECTS,
  simulateNavalEngagement,
  type CountryEconomyState,
  type NavalClass,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';
import { PanelShell } from './PanelShell';

interface PortsPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onUpgradePort: () => void;
  onBuildShip: (
    shipId: string,
    name: { en: string; uk: string },
    cost: number,
    days: number,
    upkeep: number
  ) => void;
  onShoreBombard?: (shipsCount: number) => void;
  onDeploySquadron?: (selection: Array<{ id: string; count: number }>) => void;
  dockedPortName?: string | null;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

function NavalCounterTriangle({ uk }: { uk: boolean }) {
  return (
    <div className="mt-3 rounded-[12px] border border-[#181f29]/70 bg-[#2b3340]/90 p-2">
      <div className="mb-1 text-center font-mono text-[10px] font-bold tracking-wider text-[#ffe170] uppercase">
        {uk ? 'Замкнене коло флоту' : 'Naval Counter Loop'}
      </div>
      <svg viewBox="0 0 180 124" className="mx-auto w-full max-w-[176px]" aria-hidden="true">
        <defs>
          <marker id="navArrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,1 L7,4 L0,7 z" fill="#7be884" />
          </marker>
        </defs>
        {/* Destroyer -> Submarine */}
        <line x1="78" y1="26" x2="42" y2="82" stroke="#7be884" strokeWidth="2" markerEnd="url(#navArrow)" />
        {/* Submarine -> Battleship */}
        <line x1="60" y1="98" x2="120" y2="98" stroke="#7be884" strokeWidth="2" markerEnd="url(#navArrow)" />
        {/* Battleship -> Destroyer */}
        <line x1="138" y1="82" x2="102" y2="26" stroke="#7be884" strokeWidth="2" markerEnd="url(#navArrow)" />

        {/* Nodes */}
        <rect x="52" y="4" width="76" height="22" rx="6" fill="#253b57" stroke="#60a5fa" strokeWidth="1.5" />
        <text x="90" y="18.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
          {uk ? 'Есмінець' : 'Destroyer'}
        </text>

        <rect x="2" y="88" width="70" height="22" rx="6" fill="#3a2f59" stroke="#a78bfa" strokeWidth="1.5" />
        <text x="37" y="102.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
          {uk ? 'Субмарина' : 'Submarine'}
        </text>

        <rect x="108" y="88" width="70" height="22" rx="6" fill="#523b1e" stroke="#f59e0b" strokeWidth="1.5" />
        <text x="143" y="102.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="700">
          {uk ? 'Лінкор' : 'Battleship'}
        </text>

        <text x="46" y="54" textAnchor="middle" fill="#8ef096" fontSize="7.5" fontWeight="700">
          {uk ? 'бʼє' : 'beats'}
        </text>
        <text x="90" y="119" textAnchor="middle" fill="#8ef096" fontSize="7.5" fontWeight="700">
          {uk ? 'бʼє' : 'beats'}
        </text>
        <text x="134" y="54" textAnchor="middle" fill="#8ef096" fontSize="7.5" fontWeight="700">
          {uk ? 'бʼє' : 'beats'}
        </text>
      </svg>

      <div className="mt-1.5 space-y-1 text-[10px] leading-snug text-white/80">
        <div className="rounded bg-[#1f2630]/80 px-2 py-1">
          <span className="font-bold text-[#cbd5e1]">{uk ? 'Транспорт:' : 'Transport:'}</span>{' '}
          {uk ? 'тільки перевезення дивізій (ескорт — Есмінець).' : 'carries divisions only (escorted by DD).'}
        </div>
        <div className="rounded bg-[#1f2630]/80 px-2 py-1">
          <span className="font-bold text-[#f59e0b]">{uk ? 'Лінкор:' : 'Battleship:'}</span>{' '}
          {uk ? 'вміщує 1 див. + обстрілює берегову клітину.' : 'carries 1 div + bombards coastal tiles.'}
        </div>
      </div>
    </div>
  );
}

export function PortsPanel({
  economy,
  language,
  soundEnabled,
  onUpgradePort,
  onBuildShip,
  onShoreBombard,
  onDeploySquadron,
  dockedPortName,
  onClose,
}: PortsPanelProps) {
  const uk = language === 'uk';
  const [simPlayerClass, setSimPlayerClass] = useState<NavalClass>('destroyer');
  const [simEnemyClass, setSimEnemyClass] = useState<NavalClass>('submarine');
  const [selectedCounts, setSelectedCounts] = useState<Record<string, number>>({});

  const totalSelectedToDeploy = Object.entries(selectedCounts).reduce((sum, [id, cnt]) => {
    const owned = economy.dockedShips.find((s) => s.id === id)?.count ?? 0;
    return sum + Math.min(cnt, owned);
  }, 0);

  const toggleShipSelect = (shipId: string, maxOwned: number) => {
    setSelectedCounts((prev) => {
      const curr = prev[shipId] ?? 0;
      if (curr > 0) {
        const next = { ...prev };
        delete next[shipId];
        return next;
      }
      return { ...prev, [shipId]: Math.min(1, maxOwned) };
    });
  };

  const adjustShipSelect = (shipId: string, delta: number, maxOwned: number) => {
    setSelectedCounts((prev) => {
      const nextVal = Math.max(0, Math.min(maxOwned, (prev[shipId] ?? 0) + delta));
      if (nextVal === 0) {
        const next = { ...prev };
        delete next[shipId];
        return next;
      }
      return { ...prev, [shipId]: nextVal };
    });
  };

  const handleDeployClick = () => {
    if (!onDeploySquadron || totalSelectedToDeploy === 0) return;
    const payload = Object.entries(selectedCounts)
      .map(([id, cnt]) => {
        const owned = economy.dockedShips.find((s) => s.id === id)?.count ?? 0;
        return { id, count: Math.min(cnt, owned) };
      })
      .filter((item) => item.count > 0);
    if (payload.length === 0) return;
    onDeploySquadron(payload);
    setSelectedCounts({});
  };

  const upgradeCost = 5500 * Math.max(1, economy.portLevel);
  const canUpgrade = economy.isCoastal && economy.portLevel < 6 && economy.treasury >= upgradeCost;
  const completed = new Set(economy.completedTechs);
  const fleet = getFleetSummary(economy.dockedShips);
  const simResult = simulateNavalEngagement(simPlayerClass, simEnemyClass, 1, 1);

  return (
    <PanelShell
      title={uk ? 'Порти і флот' : 'Ports & Navy'}
      icon={<Anchor className="h-6 w-6 text-[#4da6ff]" />}
      helpText={
        uk
          ? 'Замкнене коло: Есмінець > Субмарина > Лінкор > Есмінець. Транспорти перевозять лише дивізії під ескортом есмінців. Лінкор несе 1 дивізію та може бити по сусідній береговій клітині.'
          : 'Counter cycle: Destroyer > Submarine > Battleship > Destroyer. Transports carry divisions only and need Destroyer escorts. Battleships hold 1 division and bombard adjacent coastal tiles.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[1060px]"
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[224px_1fr]">
        {/* Left Overall Summary & Naval Counter Loop */}
        <div className="rounded-[16px] border border-[#181f29]/55 bg-[#404854]/68 p-2.5">
          <div className="rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#6f7886] px-3 py-2.5 text-center shadow">
            <div
              className="font-display text-base font-bold text-white"
              style={{ textShadow: OUTLINE }}
            >
              {economy.isCoastal
                ? uk
                  ? `Усі порти (${economy.portCount})`
                  : `All Ports (${economy.portCount})`
                : uk
                  ? 'Порти відсутні'
                  : 'No Sea Ports'}
            </div>
          </div>

          {economy.isCoastal && (
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-center">
              <div className="rounded-[9px] border border-[#161c24] bg-[#2e3642] px-2 py-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-white/70">
                  <Users className="h-3 w-3 text-[#cbd5e1]" />
                  {uk ? 'Десант' : 'Carry'}
                </div>
                <div className="font-mono text-sm font-bold text-white">
                  {fleet.transportCapacity} {uk ? 'див.' : 'div'}
                </div>
              </div>
              <div className="rounded-[9px] border border-[#161c24] bg-[#2e3642] px-2 py-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-white/70">
                  <Shield className="h-3 w-3 text-[#60a5fa]" />
                  {uk ? 'Ескорт' : 'Escort'}
                </div>
                <div
                  className={`font-mono text-sm font-bold ${
                    fleet.counts.transport === 0
                      ? 'text-white/60'
                      : fleet.escortSafetyPct >= 100
                        ? 'text-[#8ef096]'
                        : 'text-[#ff9c8a]'
                  }`}
                >
                  {fleet.counts.transport === 0 ? '—' : `${fleet.escortSafetyPct}%`}
                </div>
              </div>
            </div>
          )}

          <NavalCounterTriangle uk={uk} />
        </div>

        {/* Right Port Operations Panel */}
        <div className="flex flex-col rounded-[16px] border border-[#181f29]/55 bg-[#48505d]/72 p-4">
          {!economy.isCoastal ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
              <Anchor className="mb-3 h-12 w-12 text-white/35" />
              <h3
                className="font-display text-2xl font-bold text-white"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Немає виходу до моря' : 'Landlocked Nation'}
              </h3>
              <p className="mt-2 max-w-md text-sm font-medium text-white/80">
                {uk
                  ? 'Держава не має морського узбережжя для розгортання портів та будівництва кораблів.'
                  : 'This nation has no coastline for ports or naval construction.'}
              </p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h3
                  className="font-display text-[25px] leading-none font-bold"
                  style={{ textShadow: OUTLINE }}
                >
                  <span className="text-white">
                    {uk ? 'Морські порти держави' : 'National Ports'}
                  </span>
                  <span className="text-white/60"> - </span>
                  <span className="text-[#ffe170]">
                    {uk ? `Рівень ${economy.portLevel}/6` : `Level ${economy.portLevel}/6 Port`}
                  </span>
                </h3>

                {/* 6-segment level bar */}
                <div className="mx-auto mt-2.5 grid max-w-[440px] grid-cols-6 gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((seg) => (
                    <span
                      key={seg}
                      className={`h-3 rounded-full border-2 border-[#161c24] ${
                        seg <= economy.portLevel ? 'bg-[#ffe066]' : 'bg-[#2a313c]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-[1.25fr_0.85fr_1fr]">
                {/* Projects */}
                <div>
                  <h4
                    className="mb-2 text-center font-display text-lg font-bold text-white"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Проєкти' : 'Projects'}
                  </h4>
                  <div className="max-h-[290px] space-y-2 overflow-y-auto pr-1 [scrollbar-color:#262f3b_transparent] [scrollbar-width:thin]">
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onUpgradePort();
                      }}
                      className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#697485] to-[#4e5766] px-3 text-left shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <span
                        className="text-xs font-bold text-white"
                        style={{ textShadow: OUTLINE }}
                      >
                        {economy.portLevel >= 6
                          ? uk
                            ? 'Макс. рівень портів'
                            : 'Max Port Level'
                          : uk
                            ? 'Покращити порти: '
                            : 'Upgrade Ports: '}
                        {economy.portLevel < 6 && (
                          <span className="text-[#ffe169]">{formatMoney(upgradeCost)}</span>
                        )}
                      </span>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-[#161c24] bg-[#ffd43b] text-[#221a09]">
                        <ArrowUp className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    </button>

                    {SHIP_PROJECTS.map((ship) => {
                      const unlocked = completed.has(ship.id);
                      const affordable = unlocked && economy.treasury >= ship.cost;
                      const meta = NAVAL_CLASS_LABELS[ship.navalClass];
                      return (
                        <button
                          key={ship.id}
                          type="button"
                          disabled={!affordable}
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onBuildShip(ship.id, ship.name, ship.cost, ship.days, ship.upkeep);
                          }}
                          className={`flex w-full items-start justify-between gap-2 rounded-[12px] border-2 border-[#161c24] px-3 py-2 text-left transition-all ${
                            unlocked
                              ? affordable
                                ? 'cursor-pointer bg-gradient-to-b from-[#6c7f91] to-[#4f6070] hover:brightness-110'
                                : 'cursor-not-allowed bg-[#4d5663] opacity-75'
                              : 'cursor-not-allowed bg-[#4a515d]/85 opacity-85'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="truncate text-[13px] leading-tight font-bold text-white"
                                style={{ textShadow: OUTLINE }}
                              >
                                {ship.name[language]}
                              </span>
                              <span
                                className="shrink-0 rounded px-1.5 py-[1px] font-mono text-[9px] font-bold text-[#141820]"
                                style={{ backgroundColor: meta.color }}
                              >
                                {uk ? meta.shortUk : meta.shortEn}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[10px] font-semibold text-white/80">
                              {ship.role[language]}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[11px] font-bold">
                              <span className={unlocked ? 'text-[#8ef096]' : 'text-[#ffe169]'}>
                                {unlocked
                                  ? formatMoney(ship.cost)
                                  : uk
                                    ? 'Потрібне дослідження'
                                    : 'Research required'}
                              </span>
                              {unlocked && (
                                <span className="text-white/60">
                                  {ship.days} {uk ? 'дн.' : 'd'}
                                </span>
                              )}
                            </div>
                          </div>
                          <Ship
                            className={`mt-1 h-5 w-5 shrink-0 ${
                              unlocked ? 'text-[#b8e2ff]' : 'text-white/45'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Build Queue */}
                <div>
                  <h4
                    className="mb-2 text-center font-display text-lg font-bold text-[#ffe5bf]"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Черга' : 'Queue'}
                  </h4>
                  <div className="space-y-2">
                    {economy.shipQueue.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-white/20 px-3 py-6 text-center text-xs font-semibold text-white/65">
                        {uk ? 'Черга порожня' : 'No ships building'}
                      </div>
                    ) : (
                      economy.shipQueue.map((item, idx) => (
                        <div
                          key={`${item.id}-${idx}`}
                          className="flex items-center justify-between rounded-[12px] border-2 border-[#161c24] bg-[#3f4754] px-3 py-2 text-xs font-bold text-white"
                        >
                          <span className="truncate pr-2">{item.name[language]}</span>
                          <span className="shrink-0 text-[#ffe169]">
                            {item.daysLeft} {uk ? 'дн.' : 'd'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Docked Ships + Shore Bombardment */}
                <div className="flex flex-col justify-between">
                  <div>
                    <h4
                      className="mb-2 text-center font-display text-lg font-bold text-[#b8e2ff]"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Кораблі в портах' : 'Docked Ships'}
                    </h4>
                    {dockedPortName && (
                      <div className="mb-1.5 rounded-[8px] border border-[#38bdf8]/40 bg-[#1a3248]/85 px-2 py-1 text-center text-[10px] font-bold text-[#bae6fd]">
                        {uk
                          ? `⚓ Останнє швартування: ${dockedPortName} (кораблі відремонтовані)`
                          : `⚓ Last docked: ${dockedPortName} (ships repaired)`}
                      </div>
                    )}
                    <div className="max-h-[185px] space-y-2 overflow-y-auto pr-1 [scrollbar-color:#262f3b_transparent] [scrollbar-width:thin]">
                      {economy.dockedShips.length === 0 ? (
                        <div className="rounded-[12px] border border-dashed border-white/20 px-3 py-5 text-center text-xs font-semibold text-white/65">
                          {uk ? 'Немає кораблів' : 'No docked ships'}
                        </div>
                      ) : (
                        economy.dockedShips.map((ship) => {
                          const spec = SHIP_PROJECTS.find((p) => p.id === ship.id);
                          const meta = spec ? NAVAL_CLASS_LABELS[spec.navalClass] : null;
                          const picked = Math.min(selectedCounts[ship.id] ?? 0, ship.count);
                          const isPicked = picked > 0;
                          return (
                            <div
                              key={ship.id}
                              onClick={() => toggleShipSelect(ship.id, ship.count)}
                              className={`cursor-pointer rounded-[12px] border-2 px-3 py-2 text-xs font-bold text-white transition-colors ${
                                isPicked
                                  ? 'border-[#ffe066] bg-[#364d68]'
                                  : 'border-[#161c24] bg-[#3f4754] hover:bg-[#495363]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex min-w-0 items-center gap-1.5 truncate">
                                  <input
                                    type="checkbox"
                                    checked={isPicked}
                                    onChange={() => {}}
                                    aria-label={ship.name[language]}
                                    className="h-3.5 w-3.5 accent-[#ffe066]"
                                  />
                                  <span className="truncate">{ship.name[language]}</span>
                                </span>
                                <span className="shrink-0 text-[#8ef096]">x{ship.count}</span>
                              </div>
                              {spec && meta && (
                                <div className="mt-0.5 flex items-center justify-between text-[10px] text-white/75">
                                  <span style={{ color: meta.color }}>
                                    {meta[language]}
                                  </span>
                                  {spec.divisionCapacity > 0 && (
                                    <span>
                                      {spec.divisionCapacity * ship.count} {uk ? 'див.' : 'div'}
                                      {spec.canShoreBombard ? ' · 🎯' : ''}
                                    </span>
                                  )}
                                </div>
                              )}
                              {isPicked && ship.count > 1 && (
                                <div
                                  className="mt-1.5 flex items-center justify-between rounded bg-[#222c38] px-2 py-1 text-[10px]"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="text-white/75">
                                    {uk ? 'В ескадру:' : 'In squadron:'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => adjustShipSelect(ship.id, -1, ship.count)}
                                      className="h-5 w-5 cursor-pointer rounded bg-[#465162] font-bold text-white hover:bg-[#5b697e]"
                                    >
                                      -
                                    </button>
                                    <span className="min-w-[16px] text-center font-mono text-[#ffe066]">
                                      {picked}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustShipSelect(ship.id, 1, ship.count)}
                                      className="h-5 w-5 cursor-pointer rounded bg-[#465162] font-bold text-white hover:bg-[#5b697e]"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Multi-Ship Squadron Launch + Shore Bombardment */}
                  <div className="mt-3 space-y-2">
                    <button
                      type="button"
                      disabled={totalSelectedToDeploy === 0 || !onDeploySquadron}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        handleDeployClick();
                      }}
                      className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] border-2 border-[#161c24] bg-gradient-to-b from-[#3d7fb8] to-[#275882] px-3 text-xs font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Ship className="h-4 w-4 text-[#b8e2ff]" />
                      <span>
                        {uk
                          ? `Випустити ескадру (${totalSelectedToDeploy})`
                          : `Deploy Squadron (${totalSelectedToDeploy})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={fleet.shoreBombardShips === 0 || !onShoreBombard}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onShoreBombard?.(fleet.shoreBombardShips);
                      }}
                      className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] border-2 border-[#161c24] bg-gradient-to-b from-[#a86a2f] to-[#78481d] px-3 text-xs font-bold text-[#ffe9b5] shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Crosshair className="h-4 w-4 text-[#ffd45c]" />
                      <span>
                        {uk
                          ? `Береговий обстріл (${fleet.shoreBombardShips})`
                          : `Shore Bombardment (${fleet.shoreBombardShips})`}
                      </span>
                    </button>
                    <div className="text-center text-[10px] font-semibold text-white/65">
                      {uk
                        ? 'Оберіть кораблі → «Випустити». Клікніть по своєму портовому місту (ЛКМ/ПКМ), щоб завести ескадру назад у порт.'
                        : 'Select ships → Deploy. Click an own port city (LMB/RMB) to dock a sea squadron back into harbor.'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Compact Interactive Naval Counter Matchup Check */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#161c24] bg-[#2f3745]/90 px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#ffe170]">
                  <Swords className="h-4 w-4" />
                  <span>{uk ? 'Перевірка бою:' : 'Matchup check:'}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={simPlayerClass}
                    onChange={(e) => setSimPlayerClass(e.target.value as NavalClass)}
                    aria-label={uk ? 'Ваш корабель' : 'Your ship'}
                    className="rounded-lg border border-[#161c24] bg-[#454f61] px-2 py-1 text-xs font-bold text-white focus:outline-none"
                  >
                    <option value="destroyer">{uk ? 'Есмінець' : 'Destroyer'}</option>
                    <option value="submarine">{uk ? 'Субмарина' : 'Submarine'}</option>
                    <option value="battleship">{uk ? 'Лінкор' : 'Battleship'}</option>
                    <option value="transport">{uk ? 'Транспорт' : 'Transport'}</option>
                  </select>
                  <span className="font-mono text-white/60">vs</span>
                  <select
                    value={simEnemyClass}
                    onChange={(e) => setSimEnemyClass(e.target.value as NavalClass)}
                    aria-label={uk ? 'Корабель ворога' : 'Enemy ship'}
                    className="rounded-lg border border-[#161c24] bg-[#454f61] px-2 py-1 text-xs font-bold text-white focus:outline-none"
                  >
                    <option value="submarine">{uk ? 'Субмарина' : 'Submarine'}</option>
                    <option value="battleship">{uk ? 'Лінкор' : 'Battleship'}</option>
                    <option value="destroyer">{uk ? 'Есмінець' : 'Destroyer'}</option>
                    <option value="transport">{uk ? 'Транспорт' : 'Transport'}</option>
                  </select>
                  <span
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold ${
                      simResult.winner === 'attacker'
                        ? 'bg-[#2c5234] text-[#9bf5a2]'
                        : simResult.winner === 'defender'
                          ? 'bg-[#5c2c2c] text-[#ffa3a3]'
                          : 'bg-[#464d59] text-white/85'
                    }`}
                  >
                    {simResult.winner === 'attacker'
                      ? uk
                        ? `Перемога (${simResult.multiplier.toFixed(1)}x)`
                        : `Advantage (${simResult.multiplier.toFixed(1)}x)`
                      : simResult.winner === 'defender'
                        ? uk
                          ? `Поразка (${simResult.multiplier.toFixed(2)}x)`
                          : `Disadvantage (${simResult.multiplier.toFixed(2)}x)`
                        : uk
                          ? 'Рівний бій (1.0x)'
                          : 'Even (1.0x)'}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PanelShell>
  );
}
