import { useMemo, useState } from 'react';
import { ArrowUp, Cog, Factory, FlaskConical } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  DRONE_MIN_FACTORIES,
  DRONE_PROJECTS,
  formatCompact,
  getDroneWorkshopTechLevel,
  getEconomyBreakdown,
  TILE_PROJECT_COSTS,
  type CountryEconomyState,
  type DroneProjectSpec,
} from '../../data/strategyData';
import {
  getDroneTypeUnlockedLevel,
  getTotalDroneCount,
  type DroneType,
} from '../../game/droneSystem';
import { playSubtleClick } from '../../utils/sound';
import { DroneModelSvg } from '../DroneModelSvg';
import { PanelShell } from './PanelShell';

interface DroneWorkshopPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  resolveTileLabel?: (tileKey: string) => string;
  onUpgradeWorkshop: (tileKey: string) => void;
  onQueueDrone: (workshopTileKey: string, spec: DroneProjectSpec) => void;
  onOpenProduction: () => void;
  onOpenAirforceTech: () => void;
  onOpenLauncher: () => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

export function DroneWorkshopPanel({
  economy,
  language,
  soundEnabled,
  resolveTileLabel,
  onUpgradeWorkshop,
  onQueueDrone,
  onOpenProduction,
  onOpenAirforceTech,
  onOpenLauncher,
  onClose,
}: DroneWorkshopPanelProps) {
  const uk = language === 'uk';
  const breakdown = getEconomyBreakdown(economy);
  const info = breakdown.droneInfra;
  const maxTechLv = getDroneWorkshopTechLevel(economy.completedTechs);
  const unlockedByType: Record<DroneType, number> = {
    fpv: getDroneTypeUnlockedLevel(economy.completedTechs, 'fpv'),
    interceptor: getDroneTypeUnlockedLevel(economy.completedTechs, 'interceptor'),
    bomber: getDroneTypeUnlockedLevel(economy.completedTechs, 'bomber'),
  };
  const unlockedDroneTechsCount =
    unlockedByType.fpv + unlockedByType.interceptor + unlockedByType.bomber;
  const byType = economy.droneStockByType ?? { fpv: 0, interceptor: 0, bomber: 0 };

  const workshops = useMemo(() => {
    return Object.entries(economy.tileProjects)
      .filter(([, tp]) => (tp.droneWorkshop ?? 0) > 0)
      .map(([tileKey, tp]) => {
        const level = tp.droneWorkshop ?? 0;
        const label = resolveTileLabel ? resolveTileLabel(tileKey) : `#${tileKey}`;
        const queueCount = (economy.droneQueue ?? []).filter((q) => q.workshopTileKey === tileKey).length;
        return { tileKey, level, label, queueCount };
      });
  }, [economy.tileProjects, economy.droneQueue, resolveTileLabel]);

  const [selectedTileKey, setSelectedTileKey] = useState<string | null>(
    workshops[0]?.tileKey ?? null
  );
  const activeWorkshop =
    workshops.find((w) => w.tileKey === selectedTileKey) ?? workshops[0] ?? null;

  const activeQueue = (economy.droneQueue ?? []).filter(
    (q) => !activeWorkshop || q.workshopTileKey === activeWorkshop.tileKey
  );

  const upgradeCost =
    activeWorkshop && activeWorkshop.level < 3
      ? TILE_PROJECT_COSTS.droneWorkshop[activeWorkshop.level]
      : null;
  const canUpgrade =
    !!activeWorkshop &&
    activeWorkshop.level < maxTechLv &&
    upgradeCost !== null &&
    economy.treasury >= upgradeCost;

  const stockRows: Array<{ type: DroneType; label: string; count: number; hint: string }> = [
    {
      type: 'fpv',
      label: uk ? 'FPV-дрони' : 'FPV Drones',
      count: Math.floor(byType.fpv),
      hint: uk ? 'Баф атаки (чисте небо) · 1/2д' : 'Attack buff (clear sky) · 1/2d',
    },
    {
      type: 'interceptor',
      label: uk ? 'Перехоплювачі' : 'Interceptors',
      count: Math.floor(byType.interceptor),
      hint: uk ? 'ППО проти ворожих FPV' : 'AA vs enemy FPVs',
    },
    {
      type: 'bomber',
      label: uk ? 'Важкі РЕБ' : 'Heavy EW',
      count: Math.floor(byType.bomber),
      hint: uk ? 'Глушать ППО · +10% зах.' : 'Counters AA · +10% def',
    },
  ];

  return (
    <PanelShell
      title={uk ? 'Цех для дронів' : 'Drone Workshops'}
      icon={<Cog className="h-6 w-6 text-[#9fd38a]" />}
      helpText={
        uk
          ? 'Оберіть цех зліва та замовляйте 3 класи дронів (FPV, Перехоплювачі, Важкі РЕБ). Після завершення таймера в черзі дрони надходять на склад.'
          : 'Pick a workshop on the left and queue 3 drone classes (FPV, Interceptor, Heavy EW). Completed batches go to stock.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[1080px]"
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[200px_1fr]">
        {/* Left Sidebar: Built Workshops */}
        <aside className="flex flex-col gap-2 rounded-[16px] border-2 border-[#161c24] bg-[#434c58]/85 p-3">
          <div className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
            {uk ? 'Цехи' : 'Workshops'} ({workshops.length})
          </div>

          {workshops.length === 0 ? (
            <div className="rounded-[12px] border border-white/10 bg-[#323943]/80 p-2.5 text-xs font-semibold text-white/70">
              {uk
                ? 'Немає побудованих цехів. Клікніть власну клітинку без міста та збудуйте «Цех для дронів».'
                : 'No workshops built yet. Click any owned tile without a city dot to build one.'}
            </div>
          ) : (
            <div className="max-h-[340px] space-y-1.5 overflow-y-auto pr-0.5">
              {workshops.map((ws) => {
                const isActive = activeWorkshop?.tileKey === ws.tileKey;
                return (
                  <button
                    key={ws.tileKey}
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setSelectedTileKey(ws.tileKey);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 px-2.5 py-2 text-left text-xs font-bold transition-all ${
                      isActive
                        ? 'border-[#ffe169] bg-gradient-to-b from-[#7a8494] to-[#566070] text-white shadow'
                        : 'border-[#161c24] bg-[#4c5563]/85 text-white/85 hover:brightness-110'
                    }`}
                  >
                    <span className="truncate" style={{ textShadow: OUTLINE }}>
                      {ws.label} - {ws.level}
                    </span>
                    <span className="shrink-0 rounded bg-[#2a313b]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#cfe8c4]">
                      {ws.queueCount > 0 ? `${ws.queueCount}x` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-auto space-y-1.5 border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onOpenProduction();
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#161c24] bg-[#4c5d49] px-2.5 py-1.5 text-[11px] font-bold text-[#e6f7df] hover:brightness-110"
            >
              <span className="inline-flex items-center gap-1.5">
                <Factory className="h-3.5 w-3.5 text-[#ffd45c]" />
                {uk ? 'Заводи' : 'Factories'}
              </span>
              <span className={info.hasMinFactories ? 'text-[#9bf5a2]' : 'text-[#ff9c9c]'}>
                {info.allocatedFactories}/{DRONE_MIN_FACTORIES}+
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onOpenAirforceTech();
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#161c24] bg-[#4d596b] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110"
            >
              <span className="inline-flex items-center gap-1.5">
                <FlaskConical className="h-3.5 w-3.5 text-[#79d7ff]" />
                {uk ? 'Дрон-техи' : 'Drone Tech'}
              </span>
              <span className="text-[#ffe169]">
                {maxTechLv}/3 · {unlockedDroneTechsCount}/9
              </span>
            </button>
          </div>
        </aside>

        {/* Main Ports-style 3-Column Workshop Card */}
        <section className="flex min-h-[400px] flex-col rounded-[18px] border-2 border-[#161c24] bg-[#47505d]/90 p-4 shadow-xl">
          <div className="mb-3.5 text-center">
            <h3
              className="font-display text-2xl leading-none font-bold text-white sm:text-[28px]"
              style={{ textShadow: OUTLINE }}
            >
              {activeWorkshop ? (
                <>
                  {activeWorkshop.label}{' '}
                  <span className="text-[#ffe169]">
                    - {uk ? `Рівень ${activeWorkshop.level}/3 Цех` : `Level ${activeWorkshop.level}/3 Workshop`}
                  </span>
                </>
              ) : (
                <span className="text-[#ffe169]">
                  {uk ? 'Цех не вибрано — 0/3' : 'No Workshop Built — 0/3'}
                </span>
              )}
            </h3>

            <div className="mx-auto mt-2 flex max-w-[360px] items-center gap-1 rounded-full border-2 border-[#161c24] bg-[#2a313a] p-1">
              {[1, 2, 3].map((seg) => (
                <div
                  key={seg}
                  className={`h-2.5 flex-1 rounded-full ${
                    (activeWorkshop?.level ?? 0) >= seg ? 'bg-[#ffe169]' : 'bg-[#464f5c]'
                  }`}
                />
              ))}
            </div>

            {activeWorkshop && (
              <div className="mt-1.5 text-[11px] font-bold text-white/80">
                {info.hasMinFactories
                  ? uk
                    ? `Швидкість збірки ×${info.workshopMult.toFixed(2)} · активних заводів: ${info.allocatedFactories}`
                    : `Assembly speed ×${info.workshopMult.toFixed(2)} · active factories: ${info.allocatedFactories}`
                  : uk
                    ? `⚠ Потрібно мінімум ${DRONE_MIN_FACTORIES} простих заводів у Виробництві для старту збірки`
                    : `⚠ Allocate at least ${DRONE_MIN_FACTORIES} regular factories in Production to start assembly`}
              </div>
            )}
          </div>

          <div className="grid flex-1 grid-cols-1 gap-3.5 lg:grid-cols-[1.15fr_0.95fr_1fr]">
            {/* Projects (9 Drone Models — NO HP shown!) */}
            <div className="flex flex-col">
              <h4
                className="mb-2 text-center font-display text-xl font-bold text-[#f7e7b4]"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Проєкти' : 'Projects'}
              </h4>
              <div className="max-h-[320px] flex-1 space-y-1.5 overflow-y-auto pr-1">
                <button
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => {
                    if (!activeWorkshop) return;
                    playSubtleClick(soundEnabled);
                    onUpgradeWorkshop(activeWorkshop.tileKey);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#6b7585] to-[#525b68] px-3 py-2 text-left shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span className="font-display text-sm font-bold text-white" style={{ textShadow: OUTLINE }}>
                    {activeWorkshop && activeWorkshop.level >= 3
                      ? uk
                        ? 'Макс. рівень'
                        : 'Max Level'
                      : uk
                        ? `Апгрейд цеху: ${upgradeCost !== null ? formatCompact(upgradeCost) : '—'}`
                        : `Upgrade Workshop: ${upgradeCost !== null ? formatCompact(upgradeCost) : '—'}`}
                  </span>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-[#161c24] bg-[#eab308] text-[#1a1508]">
                    <ArrowUp className="h-3.5 w-3.5 stroke-[2.8]" />
                  </span>
                </button>

                {DRONE_PROJECTS.map((spec) => {
                  const hasWorkshopLv = (activeWorkshop?.level ?? 0) >= spec.minWorkshopLevel;
                  const hasTechLv = unlockedByType[spec.droneType] >= spec.level;
                  const unlocked = hasWorkshopLv && hasTechLv;
                  const canQueue =
                    unlocked &&
                    !!activeWorkshop &&
                    info.hasMinFactories &&
                    economy.treasury >= spec.cost;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={!canQueue}
                      title={spec.role[language]}
                      onClick={() => {
                        if (!activeWorkshop) return;
                        playSubtleClick(soundEnabled);
                        onQueueDrone(activeWorkshop.tileKey, spec);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#646e7d] to-[#4b5462] px-2.5 py-2 text-left shadow transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display text-[13.5px] leading-tight font-bold text-white" style={{ textShadow: OUTLINE }}>
                          {spec.name[language]} <span className="text-[#a2df8f]">+{spec.batchCount}</span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-bold">
                          <span className={unlocked ? 'text-[#ffd45c]' : 'text-[#86efac]'}>
                            {unlocked
                              ? formatCompact(spec.cost)
                              : !hasTechLv
                                ? uk
                                  ? 'Потрібне дослідження'
                                  : 'Research required'
                                : uk
                                  ? `Цех ${spec.minWorkshopLevel}`
                                  : `Workshop ${spec.minWorkshopLevel}`}
                          </span>
                          <span className="text-white/60"> · {spec.days}d</span>
                        </div>
                      </div>
                      <DroneModelSvg
                        type={spec.droneType}
                        level={spec.level}
                        className={`h-7 w-10 shrink-0 ${!unlocked ? 'opacity-45 grayscale' : ''}`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Build Queue */}
            <div className="flex flex-col border-white/10 lg:border-x lg:px-3">
              <h4
                className="mb-2 text-center font-display text-xl font-bold text-[#ffd5a3]"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Черга збірки' : 'Build Queue'}
              </h4>
              <div className="max-h-[320px] flex-1 space-y-2 overflow-y-auto">
                {activeQueue.length === 0 ? (
                  <div className="flex h-full min-h-[120px] items-center justify-center rounded-[12px] border border-white/10 bg-[#363e49]/45 px-3 text-center text-xs font-semibold text-white/50">
                    {uk ? 'Черга порожня' : 'Queue is empty'}
                  </div>
                ) : (
                  activeQueue.map((item, i) => {
                    const pct = Math.min(
                      100,
                      Math.round(((item.totalDays - item.daysLeft) / Math.max(1, item.totalDays)) * 100)
                    );
                    return (
                      <div
                        key={`${item.id}-${i}`}
                        className="rounded-[12px] border-2 border-[#161c24] bg-[#3f4a56]/90 p-2"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <DroneModelSvg
                            type={item.droneType}
                            level={item.level}
                            className="h-5 w-7 shrink-0"
                          />
                          <span className="truncate text-[11px] font-bold text-white">
                            {item.name[language]} ×{item.count}
                          </span>
                          <span className="shrink-0 font-mono text-[10.5px] font-bold text-[#ffe169]">
                            {Math.max(1, Math.ceil(item.daysLeft))}d
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full border border-[#161c24] bg-[#222830]">
                          <div
                            className="h-full bg-gradient-to-r from-[#78b861] to-[#98e07c] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Ready Drones on Stock (NO HP shown — counts only!) */}
            <div className="flex flex-col">
              <h4
                className="mb-2 text-center font-display text-xl font-bold text-[#ffabab]"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Склад дронів' : 'Stockpile'}
              </h4>
              <div className="flex-1 space-y-2">
                {stockRows.map((row) => (
                  <div
                    key={row.type}
                    className="rounded-[12px] border-2 border-[#161c24] bg-[#3d4652]/90 px-3 py-2 shadow"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <DroneModelSvg
                          type={row.type}
                          level={Math.max(1, unlockedByType[row.type])}
                          className="h-6 w-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-display text-sm leading-tight font-bold text-white" style={{ textShadow: OUTLINE }}>
                            {row.label}
                          </div>
                          <div className="truncate text-[10px] font-semibold text-white/60">
                            {row.hint}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-base font-bold text-[#ffe169] tabular-nums">
                        {row.count}
                      </span>
                    </div>
                  </div>
                ))}

                <div className="text-center text-[11px] font-bold text-white/70">
                  {uk ? 'Всього готових:' : 'Total ready:'}{' '}
                  <span className="text-[#9bf5a2] tabular-nums">{getTotalDroneCount(byType)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onOpenLauncher();
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#6e7b8e] to-[#4f5968] px-3 py-2 text-xs font-bold text-white shadow hover:brightness-110"
                  style={{ textShadow: OUTLINE }}
                >
                  <span>{uk ? 'До пускової установки [G]' : 'Open Launcher [G]'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PanelShell>
  );
}
