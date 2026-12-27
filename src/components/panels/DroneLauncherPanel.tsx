import { useMemo, useState } from 'react';
import { ArrowUp, FlaskConical, Minus, Plus, Radio, Undo2 } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  DRONE_LAUNCHER_SPECS,
  formatCompact,
  getDroneLauncherTechLevel,
  TILE_PROJECT_COSTS,
  type CountryEconomyState,
} from '../../data/strategyData';
import {
  getTotalDroneCount,
  type DroneCounts,
  type DroneGroup,
  type DroneType,
} from '../../game/droneSystem';
import { playSubtleClick } from '../../utils/sound';
import { DroneModelSvg } from '../DroneModelSvg';
import { PanelShell } from './PanelShell';

interface DroneLauncherPanelProps {
  economy: CountryEconomyState;
  playerDroneGroups: DroneGroup[];
  language: Language;
  soundEnabled: boolean;
  resolveTileLabel?: (tileKey: string) => string;
  onUpgradeLauncher: (tileKey: string) => void;
  onStartDeployMode: (launcherTileKey: string, counts: DroneCounts, rangeKm: number) => void;
  onRecallAllIdleGroups: () => void;
  onOpenAirforceTech: () => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

function FoldedMapIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 24" className={className} aria-hidden="true">
      <polygon points="2,4 9,2 9,20 2,22" fill="#e6c367" stroke="#161a1e" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="9,2 17,4 17,22 9,20" fill="#a8d5ef" stroke="#161a1e" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="17,4 24,2 24,20 17,22" fill="#d98780" stroke="#161a1e" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 12c2.5-1.5 5.5 1.5 8 0" fill="none" stroke="#161a1e" strokeWidth="1.2" strokeDasharray="2 1.5" />
    </svg>
  );
}

export function DroneLauncherPanel({
  economy,
  playerDroneGroups,
  language,
  soundEnabled,
  resolveTileLabel,
  onUpgradeLauncher,
  onStartDeployMode,
  onRecallAllIdleGroups,
  onOpenAirforceTech,
  onClose,
}: DroneLauncherPanelProps) {
  const uk = language === 'uk';
  const maxTechLv = getDroneLauncherTechLevel(economy.completedTechs);
  const stock = economy.droneStockByType ?? { fpv: 0, interceptor: 0, bomber: 0 };

  const launchers = useMemo(() => {
    return Object.entries(economy.tileProjects)
      .filter(([, tp]) => (tp.droneLauncher ?? 0) > 0)
      .map(([tileKey, tp]) => {
        const level = tp.droneLauncher ?? 0;
        const effectiveLv = Math.min(3, Math.max(level, maxTechLv));
        const spec = DRONE_LAUNCHER_SPECS[effectiveLv];
        const label = resolveTileLabel ? resolveTileLabel(tileKey) : `#${tileKey}`;
        return { tileKey, level, label, rangeKm: spec.rangeKm, capacity: spec.capacity };
      });
  }, [economy.tileProjects, maxTechLv, resolveTileLabel]);

  const [selectedTileKey, setSelectedTileKey] = useState<string | null>(
    launchers[0]?.tileKey ?? null
  );
  const activeLauncher =
    launchers.find((l) => l.tileKey === selectedTileKey) ?? launchers[0] ?? null;

  const [mix, setMix] = useState<DroneCounts>({ fpv: 0, interceptor: 0, bomber: 0 });
  const totalSelected = getTotalDroneCount(mix);
  const maxCap = activeLauncher?.capacity ?? 0;

  const adjustMix = (type: DroneType, delta: number) => {
    setMix((prev) => {
      const avail = Math.floor(stock[type]);
      const currentTotal = getTotalDroneCount(prev);
      const nextVal = Math.max(0, Math.min(avail, prev[type] + delta));
      const actualDelta = nextVal - prev[type];
      if (actualDelta > 0 && currentTotal + actualDelta > maxCap) return prev;
      return { ...prev, [type]: nextVal };
    });
  };

  const upgradeCost =
    activeLauncher && activeLauncher.level < 3
      ? TILE_PROJECT_COSTS.droneLauncher[activeLauncher.level]
      : null;
  const canUpgrade =
    !!activeLauncher &&
    activeLauncher.level < maxTechLv &&
    upgradeCost !== null &&
    economy.treasury >= upgradeCost;

  const recallableCount = playerDroneGroups.filter((g) => !g.inCombat && !g.returning).length;
  const canEnterDeploy = !!activeLauncher && totalSelected > 0;

  const typeRows: Array<{ type: DroneType; label: string; hint: string }> = [
    {
      type: 'fpv',
      label: uk ? 'FPV-дрони' : 'FPV Strike',
      hint: uk ? 'Баф атаки (чисте небо)' : 'Attack buff (clear sky)',
    },
    {
      type: 'interceptor',
      label: uk ? 'Перехоплювачі' : 'Interceptors',
      hint: uk ? 'ППО проти ворожих FPV' : 'AA vs enemy FPV',
    },
    {
      type: 'bomber',
      label: uk ? 'Важкі РЕБ' : 'Heavy EW',
      hint: uk ? 'Проти ППО · +10% захисту' : 'Counters AA · +10% def',
    },
  ];

  return (
    <PanelShell
      title={uk ? 'Пускова установка дронів' : 'Drone Launchers'}
      icon={<Radio className="h-6 w-6 text-[#f5b062]" />}
      helpText={
        uk
          ? 'Можна змішувати різні типи дронів в одну групу на регіон (~6 гексів). Натисніть «Висадити» — з’явиться червоний радіус. Клавіша P повертає групи поза боєм.'
          : 'Mix drone classes into a single regional group (~6 hexes). Press Deploy Selected for the red range ring. Press P to recall idle groups.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[940px]"
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[210px_1fr]">
        {/* Left Sidebar: Deployed Launchers */}
        <aside className="flex flex-col gap-2 rounded-[16px] border-2 border-[#161c24] bg-[#434c58]/85 p-3">
          <div className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
            {uk ? 'Установки' : 'Launchers'} ({launchers.length})
          </div>

          {launchers.length === 0 ? (
            <div className="rounded-[12px] border border-white/10 bg-[#323943]/80 p-2.5 text-xs font-semibold text-white/70">
              {uk
                ? 'Немає побудованих установок. Вивчіть «Пускові установки» у гілці Авіація та збудуйте її на клітинці.'
                : 'No launchers built yet. Research Drone Launchers in Air Force and place one on a tile.'}
            </div>
          ) : (
            <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-0.5">
              {launchers.map((ln) => {
                const active = activeLauncher?.tileKey === ln.tileKey;
                return (
                  <button
                    key={ln.tileKey}
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setSelectedTileKey(ln.tileKey);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 px-2.5 py-2 text-left text-xs font-bold transition-all ${
                      active
                        ? 'border-[#ffe169] bg-gradient-to-b from-[#7a8494] to-[#566070] text-white shadow'
                        : 'border-[#161c24] bg-[#4c5563]/85 text-white/85 hover:brightness-110'
                    }`}
                  >
                    <span className="truncate" style={{ textShadow: OUTLINE }}>
                      {ln.label} - {ln.level}
                    </span>
                    <span className="shrink-0 rounded bg-[#2a313b]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#f5c896]">
                      {ln.rangeKm}km
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Recall button matching hotkey P */}
          <button
            type="button"
            disabled={recallableCount === 0}
            onClick={() => {
              playSubtleClick(soundEnabled);
              onRecallAllIdleGroups();
            }}
            className="mt-1 flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#161c24] bg-[#5e4d3c] px-2.5 py-1.5 text-[11px] font-bold text-[#ffecd1] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span className="inline-flex items-center gap-1.5">
              <Undo2 className="h-3.5 w-3.5 text-[#f5b062]" />
              {uk ? 'Повернути [P]' : 'Recall [P]'}
            </span>
            <span className="font-mono text-[#ffe169]">{recallableCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onOpenAirforceTech();
            }}
            className="mt-auto flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#161c24] bg-[#4d596b] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110"
          >
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-[#79d7ff]" />
              {uk ? 'Радіус (тех.)' : 'Range Tech'}
            </span>
            <span className="text-[#ffe169]">{maxTechLv}/3</span>
          </button>
        </aside>

        {/* Right Mixed-Group Launcher Controls */}
        <section className="flex min-h-[360px] flex-col rounded-[18px] border-2 border-[#161c24] bg-[#47505d]/90 p-4 shadow-xl">
          <div className="mb-3 text-center">
            <h3
              className="font-display text-2xl leading-none font-bold text-white sm:text-[26px]"
              style={{ textShadow: OUTLINE }}
            >
              {activeLauncher ? (
                <>
                  {activeLauncher.label}{' '}
                  <span className="text-[#ffe169]">
                    - {uk ? `Рівень ${activeLauncher.level}/3` : `Level ${activeLauncher.level}/3`} ·{' '}
                    <span className="text-[#ff9c9c]">{activeLauncher.rangeKm} km</span>
                  </span>
                </>
              ) : (
                <span className="text-[#ffe169]">
                  {uk ? 'Пускову установку не вибрано' : 'No Launcher Selected'}
                </span>
              )}
            </h3>

            <div className="mx-auto mt-2 flex max-w-[320px] items-center gap-1 rounded-full border-2 border-[#161c24] bg-[#2a313a] p-1">
              {[1, 2, 3].map((seg) => (
                <div
                  key={seg}
                  className={`h-2.5 flex-1 rounded-full ${
                    (activeLauncher?.level ?? 0) >= seg ? 'bg-[#f5b062]' : 'bg-[#464f5c]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Upgrade Launcher */}
          {activeLauncher && (
            <button
              type="button"
              disabled={!canUpgrade}
              onClick={() => {
                playSubtleClick(soundEnabled);
                onUpgradeLauncher(activeLauncher.tileKey);
              }}
              className="mb-3 flex w-full cursor-pointer items-center justify-between rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#6b7585] to-[#525b68] px-3.5 py-2 text-xs font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <span style={{ textShadow: OUTLINE }}>
                {activeLauncher.level >= 3
                  ? uk
                    ? 'Максимальний радіус (360 км)'
                    : 'Max Range Reached (360 km)'
                  : uk
                    ? `Апгрейд установки (+радіус): ${upgradeCost !== null ? formatCompact(upgradeCost) : '—'}`
                    : `Upgrade Launcher (+radius): ${upgradeCost !== null ? formatCompact(upgradeCost) : '—'}`}
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-[7px] border border-[#161c24] bg-[#eab308] text-[#1a1508]">
                <ArrowUp className="h-3.5 w-3.5 stroke-[2.8]" />
              </span>
            </button>
          )}

          {/* Mixed Drone Group Composition Picker (NO HP shown!) */}
          <div className="space-y-2 rounded-[14px] border-2 border-[#161c24] bg-[#363f4b]/90 p-3">
            <div className="flex items-center justify-between text-xs font-bold text-white/85">
              <span>{uk ? 'Склад групи дронів (можна змішувати)' : 'Mixed Group Composition'}</span>
              <span className="font-mono text-[#ffe169] tabular-nums">
                {totalSelected} / {maxCap}
              </span>
            </div>

            {typeRows.map((row) => {
              const avail = Math.floor(stock[row.type]);
              const val = mix[row.type];
              return (
                <div
                  key={row.type}
                  className="flex items-center justify-between gap-2 rounded-[11px] border border-[#161c24] bg-[#454f5d]/90 px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <DroneModelSvg
                      type={row.type}
                      level={Math.max(1, maxTechLv)}
                      className="h-6 w-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{row.label}</div>
                      <div className="truncate text-[10px] font-semibold text-white/60">
                        {row.hint} · {uk ? 'склад' : 'stock'}: {avail}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={val <= 0}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        adjustMix(row.type, -1);
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] border border-[#161c24] bg-[#5a6473] text-white hover:brightness-110 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-bold text-[#ffe169] tabular-nums">
                      {val}
                    </span>
                    <button
                      type="button"
                      disabled={val >= avail || totalSelected >= maxCap}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        adjustMix(row.type, 1);
                      }}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] border border-[#161c24] bg-[#5a6473] text-white hover:brightness-110 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom-Center Prominent Deploy Button */}
          <div className="mt-auto flex justify-center pt-4">
            <button
              type="button"
              disabled={!canEnterDeploy}
              onClick={() => {
                if (!activeLauncher || totalSelected <= 0) return;
                playSubtleClick(soundEnabled);
                onStartDeployMode(activeLauncher.tileKey, mix, activeLauncher.rangeKm);
              }}
              className="flex min-h-[52px] min-w-[260px] cursor-pointer items-center justify-center gap-3 rounded-[16px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#9aa3b2] to-[#7c8594] px-7 shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                className="font-display text-[25px] leading-none font-bold tracking-[0.02em] text-white"
                style={{
                  textShadow:
                    '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 3px 6px rgba(0,0,0,0.55)',
                }}
              >
                {uk ? 'Висадити' : 'Deploy Selected'}
              </span>
              <FoldedMapIcon className="h-6 w-7 shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </PanelShell>
  );
}
