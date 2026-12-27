import { useState } from 'react';
import { Cog, Coins, Factory, Package, Plane, Rocket, Settings, ShoppingBag } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  AIRCRAFT_PROJECTS,
  BASE_AIRCRAFT_PER_FACTORY,
  BASE_MISSILE_PER_FACTORY,
  DRONE_MIN_FACTORIES,
  getEconomyBreakdown,
  getUnlockedMissileTiers,
  MISSILE_SPECS,
  type CountryEconomyState,
  type MissileTier,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';
import { PanelShell } from './PanelShell';

interface ProductionPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onChangeFactorySplit: (militaryFactories: number) => void;
  onChangeDroneFactories: (droneFactories: number) => void;
  onChangeAircraftFactories: (aircraftFactories: number) => void;
  onSelectProductionAircraft: (planeId: string) => void;
  onChangeMissileFactories: (missileFactories: number) => void;
  onSelectProductionMissileTier: (tier: MissileTier) => void;
  onClose: () => void;
}

type ProdFilter = 'all' | 'economy' | 'army' | 'drones' | 'aviation' | 'missiles';

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

export function ProductionPanel({
  economy,
  language,
  soundEnabled,
  onChangeFactorySplit,
  onChangeDroneFactories,
  onChangeAircraftFactories,
  onSelectProductionAircraft,
  onChangeMissileFactories,
  onSelectProductionMissileTier,
  onClose,
}: ProductionPanelProps) {
  const [filter, setFilter] = useState<ProdFilter>('all');
  const uk = language === 'uk';
  const breakdown = getEconomyBreakdown(economy);
  const droneFactories = economy.droneFactories ?? 0;
  const aircraftFactories = economy.aircraftFactories ?? 0;
  const missileFactories = economy.missileFactories ?? 0;
  const droneStock = economy.droneStock ?? 0;
  const droneInfo = breakdown.droneInfra;
  const completedSet = new Set(economy.completedTechs);
  const unlockedAircraft = AIRCRAFT_PROJECTS.filter((p) => completedSet.has(p.id));
  const selectedAircraftId =
    economy.selectedProductionAircraftId &&
    unlockedAircraft.some((p) => p.id === economy.selectedProductionAircraftId)
      ? economy.selectedProductionAircraftId
      : unlockedAircraft[0]?.id ?? null;
  const aircraftStockTotal = Object.values(economy.aircraftStockById ?? {}).reduce(
    (s, n) => s + Math.floor(n),
    0
  );
  const activeAircraftFrac = selectedAircraftId
    ? (economy.aircraftStockById?.[selectedAircraftId] ?? 0)
    : 0;

  const unlockedMissileTiers = getUnlockedMissileTiers(economy.completedTechs);
  const missileStock = economy.missileStockByTier ?? { 1: 0, 2: 0, 3: 0 };
  const selectedMissileTier: MissileTier | null =
    economy.selectedProductionMissileTier &&
    unlockedMissileTiers.includes(economy.selectedProductionMissileTier)
      ? economy.selectedProductionMissileTier
      : unlockedMissileTiers[0] ?? null;
  const missileStockTotal =
    Math.floor(missileStock[1] ?? 0) +
    Math.floor(missileStock[2] ?? 0) +
    Math.floor(missileStock[3] ?? 0);
  const activeMissileFrac = selectedMissileTier ? (missileStock[selectedMissileTier] ?? 0) : 0;

  const consumerPct =
    economy.totalFactories > 0
      ? Math.round((economy.consumerFactories / economy.totalFactories) * 100)
      : 0;
  const dronePct =
    economy.totalFactories > 0
      ? Math.round((droneFactories / economy.totalFactories) * 100)
      : 0;
  const aviationPct =
    economy.totalFactories > 0
      ? Math.round((aircraftFactories / economy.totalFactories) * 100)
      : 0;
  const missilePct =
    economy.totalFactories > 0
      ? Math.round((missileFactories / economy.totalFactories) * 100)
      : 0;
  const stockPct = Math.min(100, Math.round((economy.infantryEquipmentStock / 25) * 100));
  const droneStockPct = Math.min(100, Math.round((droneStock / 30) * 100));
  const activeAircraftPct = Math.min(100, Math.round((activeAircraftFrac - Math.floor(activeAircraftFrac)) * 100));
  const activeMissilePct = Math.min(100, Math.round((activeMissileFrac - Math.floor(activeMissileFrac)) * 100));

  return (
    <PanelShell
      title={uk ? 'Виробництво' : 'Production'}
      icon={<Settings className="h-6 w-6 text-[#f5c542]" />}
      helpText={
        uk
          ? 'Розподіляйте заводи між цивільними товарами (податки) та військовим спорядженням.'
          : 'Balance factories between consumer goods (tax income) and military equipment.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[960px]"
    >
      {/* Filter Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            ['all', uk ? 'Усе' : 'All', null],
            ['economy', uk ? 'Економіка' : 'Economy', '#f5c542'],
            ['army', uk ? 'Армія' : 'Army', '#84cc62'],
            ['drones', uk ? 'Дрони' : 'Drones', '#6fa8dc'],
            ['aviation', uk ? 'Авіація' : 'Aviation', '#c4b5fd'],
            ['missiles', uk ? 'Ракети' : 'Missiles', '#f87171'],
          ] as const
        ).map(([id, label, dot]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              setFilter(id);
            }}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-bold shadow transition-all ${
              filter === id
                ? 'border-[#161c24] bg-gradient-to-b from-[#a0aab9] to-[#737e8d] text-white'
                : 'border-[#161c24] bg-gradient-to-b from-[#6e7785] to-[#4f5764] text-white/85 hover:brightness-105'
            }`}
            style={{ textShadow: OUTLINE }}
          >
            {dot && <span className="h-3 w-3 rounded-full border border-[#161c24]" style={{ backgroundColor: dot }} />}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Main Split: Left cards + Right Industry summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_275px]">
        <div className="space-y-3.5">
          {(filter === 'all' || filter === 'economy') && (
            <div className="rounded-[18px] border-2 border-[#161c24] bg-gradient-to-r from-[#8f7f51]/92 to-[#605d54]/92 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-[#7a683e] shadow-inner">
                    <ShoppingBag className="h-7 w-7 text-[#ffe6a3]" />
                  </div>
                  <div>
                    <h3
                      className="font-display text-2xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Споживчі товари' : 'Consumer Goods'}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#8ef096]">
                      <span>+{breakdown.taxIncome}</span>
                      <Coins className="h-4 w-4 text-[#ffd43b]" />
                      <span>{uk ? 'на день' : 'a day'}</span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-white/90">
                      {uk ? 'Податки для державної скарбниці' : 'Taxes for your nation'}
                    </p>
                  </div>
                </div>

                <div className="min-w-[160px] flex-1 max-w-[240px]">
                  <div className="mb-1.5 flex items-center justify-end gap-1.5 text-base font-bold text-white">
                    <Factory className="h-4 w-4 text-[#ff8b78]" />
                    <span className="tabular-nums">{economy.consumerFactories}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, economy.totalFactories - droneFactories - aircraftFactories - missileFactories)}
                    value={economy.consumerFactories}
                    onChange={(e) => {
                      const nextConsumer = Number(e.target.value);
                      onChangeFactorySplit(
                        Math.max(
                          0,
                          economy.totalFactories - droneFactories - aircraftFactories - missileFactories - nextConsumer
                        )
                      );
                    }}
                    className="h-2.5 w-full cursor-pointer accent-[#f5c542]"
                    aria-label={uk ? 'Цивільні заводи' : 'Consumer factories'}
                  />
                </div>
              </div>
            </div>
          )}

          {(filter === 'all' || filter === 'army') && (
            <div className="rounded-[18px] border-2 border-[#161c24] bg-gradient-to-r from-[#5a6c4e]/92 to-[#4c5548]/92 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-[#4e6143] shadow-inner">
                    <Package className="h-7 w-7 text-[#c8f0a8]" />
                  </div>
                  <div>
                    <h3
                      className="font-display text-2xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Спорядження піхоти' : 'Infantry Equipment'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold">
                      <span className="text-[#9bf5a2]">
                        +{breakdown.equipmentDaily} {uk ? 'на день' : 'a day'}
                      </span>
                      {breakdown.milFactoryUpkeep > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#ff9f9f]">
                          -{breakdown.milFactoryUpkeep}
                          <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="min-w-[160px] flex-1 max-w-[240px]">
                  <div className="mb-1.5 flex items-center justify-end gap-1.5 text-base font-bold text-white">
                    <Factory className="h-4 w-4 text-[#ff8b78]" />
                    <span className="tabular-nums">{economy.militaryFactories}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, economy.totalFactories - droneFactories - aircraftFactories - missileFactories)}
                    value={economy.militaryFactories}
                    onChange={(e) => onChangeFactorySplit(Number(e.target.value))}
                    className="h-2.5 w-full cursor-pointer accent-[#84cc62]"
                    aria-label={uk ? 'Військові заводи' : 'Military factories'}
                  />
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2.5">
                <Package className="h-5 w-5 shrink-0 text-[#f5d073]" />
                <div className="relative h-6 flex-1 overflow-hidden rounded-full border-2 border-[#161c24] bg-[#2a3038]">
                  <div
                    className={`h-full transition-all ${
                      breakdown.isArmyUnsupplied
                        ? 'bg-gradient-to-r from-[#b91c1c] to-[#ef4444]'
                        : 'bg-gradient-to-r from-[#6ca156] to-[#87bd68]'
                    }`}
                    style={{ width: `${stockPct}%` }}
                  />
                  <span
                    className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums"
                    style={{ textShadow: OUTLINE }}
                  >
                    {economy.infantryEquipmentStock.toFixed(1)} {uk ? 'на складі' : 'in stock'}
                  </span>
                </div>
              </div>

              {breakdown.isArmyUnsupplied && (
                <div className="mt-3 rounded-[10px] border border-[#f87171]/85 bg-[#5e1f1f]/90 px-3 py-2 text-xs font-bold text-[#ffd6d6]">
                  {uk
                    ? '⚠ Без постачання (0%): регенерація HP армії = 0, швидкість усіх дивізій -50%!'
                    : '⚠ No Supply (0%): Army HP regen = 0, movement speed reduced by -50%!'}
                </div>
              )}
            </div>
          )}

          {(filter === 'all' || filter === 'drones') && (
            <div className="rounded-[18px] border-2 border-[#161c24] bg-gradient-to-r from-[#4b5d6c]/92 to-[#424b54]/92 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-[#3d4d59] shadow-inner">
                    <Cog className="h-7 w-7 text-[#c7dff5]" />
                  </div>
                  <div>
                    <h3
                      className="font-display text-2xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Збірка дронів (Цехи)' : 'Drone Assembly'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold">
                      <span className={droneInfo.isProducing ? 'text-[#9bf5a2]' : 'text-[#ffd466]'}>
                        +{breakdown.dronesDaily.toFixed(1)} {uk ? 'на день' : 'a day'}
                      </span>
                      <span className="text-xs text-white/75">
                        {uk
                          ? `мін. ${DRONE_MIN_FACTORIES} зав. · цехи: ${droneInfo.workshopsCount} (×${droneInfo.workshopMult.toFixed(2)})`
                          : `min ${DRONE_MIN_FACTORIES} fact. · workshops: ${droneInfo.workshopsCount} (×${droneInfo.workshopMult.toFixed(2)})`}
                      </span>
                    </div>
                    {!droneInfo.hasMinFactories && droneFactories > 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-[#ff9c9c]">
                        {uk
                          ? `Потрібно щонайменше ${DRONE_MIN_FACTORIES} заводів для старту збірки.`
                          : `Allocate at least ${DRONE_MIN_FACTORIES} factories to start assembly.`}
                      </p>
                    )}
                    {droneInfo.workshopsCount === 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-[#ffd466]">
                        {uk
                          ? 'Побудуйте «Цех для дронів» на будь-якій клітинці.'
                          : 'Build a Drone Workshop on any owned tile.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="min-w-[160px] flex-1 max-w-[240px]">
                  <div className="mb-1.5 flex items-center justify-end gap-1.5 text-base font-bold text-white">
                    <Factory className="h-4 w-4 text-[#7fb7e8]" />
                    <span className="tabular-nums">{droneFactories}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={economy.totalFactories}
                    value={droneFactories}
                    onChange={(e) => onChangeDroneFactories(Number(e.target.value))}
                    className="h-2.5 w-full cursor-pointer accent-[#6fa8dc]"
                    aria-label={uk ? 'Заводи для дронів' : 'Drone factories'}
                  />
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2.5">
                <Cog className="h-5 w-5 shrink-0 text-[#b7d3ec]" />
                <div className="relative h-6 flex-1 overflow-hidden rounded-full border-2 border-[#161c24] bg-[#2a3038]">
                  <div
                    className="h-full bg-gradient-to-r from-[#5a8db8] to-[#7fb7e8] transition-all"
                    style={{ width: `${droneStockPct}%` }}
                  />
                  <span
                    className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums"
                    style={{ textShadow: OUTLINE }}
                  >
                    {droneStock.toFixed(1)} {uk ? 'дронів на складі' : 'drones in stock'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {(filter === 'all' || filter === 'aviation') && (
            <div className="rounded-[18px] border-2 border-[#161c24] bg-gradient-to-r from-[#564f6d]/92 to-[#434052]/92 p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-[#484061] shadow-inner">
                    <Plane className="h-7 w-7 text-[#d8ccff]" />
                  </div>
                  <div>
                    <h3
                      className="font-display text-2xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Авіація (Виробництво літаків)' : 'Aviation (Aircraft Assembly)'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold">
                      <span className={unlockedAircraft.length > 0 && aircraftFactories > 0 ? 'text-[#9bf5a2]' : 'text-[#ffd466]'}>
                        +{breakdown.aircraftDaily.toFixed(3)} {uk ? 'літ./день' : 'planes/day'}
                      </span>
                      <span className="text-xs text-white/75">
                        {uk
                          ? `1 зав. = ${BASE_AIRCRAFT_PER_FACTORY}/день · на базах: ${aircraftStockTotal}`
                          : `1 fact. = ${BASE_AIRCRAFT_PER_FACTORY}/day · ready: ${aircraftStockTotal}`}
                      </span>
                    </div>
                    {unlockedAircraft.length === 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-[#ffd466]">
                        {uk
                          ? 'Дослідіть літаки у вкладці «Дослідження → Авіація».'
                          : 'Research aircraft under Research → Air Force.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="min-w-[160px] flex-1 max-w-[240px]">
                  <div className="mb-1.5 flex items-center justify-end gap-1.5 text-base font-bold text-white">
                    <Factory className="h-4 w-4 text-[#c4b5fd]" />
                    <span className="tabular-nums">{aircraftFactories}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, economy.totalFactories - droneFactories - missileFactories)}
                    value={aircraftFactories}
                    onChange={(e) => onChangeAircraftFactories(Number(e.target.value))}
                    className="h-2.5 w-full cursor-pointer accent-[#c4b5fd]"
                    aria-label={uk ? 'Заводи для авіації' : 'Aviation factories'}
                  />
                </div>
              </div>

              {unlockedAircraft.length > 0 && (
                <>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {unlockedAircraft.map((p) => {
                      const active = p.id === selectedAircraftId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onSelectProductionAircraft(p.id);
                          }}
                          className={`cursor-pointer rounded-[9px] border px-2.5 py-1 text-[11px] font-bold transition-all ${
                            active
                              ? 'border-[#ffe066] bg-[#695a8f] text-white'
                              : 'border-[#161c24] bg-[#363145] text-white/75 hover:brightness-110'
                          }`}
                        >
                          {p.name[language]} ({Math.floor(economy.aircraftStockById?.[p.id] ?? 0)})
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <Plane className="h-5 w-5 shrink-0 text-[#c4b5fd]" />
                    <div className="relative h-6 flex-1 overflow-hidden rounded-full border-2 border-[#161c24] bg-[#2a3038]">
                      <div
                        className="h-full bg-gradient-to-r from-[#7c6aa8] to-[#b8a3ee] transition-all"
                        style={{ width: `${activeAircraftPct}%` }}
                      />
                      <span
                        className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums"
                        style={{ textShadow: OUTLINE }}
                      >
                        {uk ? 'Прогрес наступного літака' : 'Next aircraft progress'}: {activeAircraftPct}%
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Ballistic Missiles Production Card (1 factory = 0.1 missile/day) */}
          {(filter === 'all' || filter === 'missiles') && (
            <div className="rounded-[18px] border-2 border-[#161c24] bg-gradient-to-b from-[#664e50] to-[#4f3c3e] p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-[#663638] shadow-inner">
                    <Rocket className="h-7 w-7 text-[#ff9f9f]" />
                  </div>
                  <div>
                    <h3
                      className="font-display text-2xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Балістичні ракети' : 'Ballistic Missiles'}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold">
                      <span className={unlockedMissileTiers.length > 0 && missileFactories > 0 ? 'text-[#9bf5a2]' : 'text-[#ffd466]'}>
                        +{breakdown.missileDaily.toFixed(2)} {uk ? 'рак./день' : 'missiles/day'}
                      </span>
                      <span className="text-xs text-white/75">
                        {uk
                          ? `1 зав. = ${BASE_MISSILE_PER_FACTORY}/день · на складі: ${missileStockTotal}`
                          : `1 fact. = ${BASE_MISSILE_PER_FACTORY}/day · stockpile: ${missileStockTotal}`}
                      </span>
                    </div>
                    {unlockedMissileTiers.length === 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-[#ffd466]">
                        {uk
                          ? 'Дослідіть ракети у вкладці «Дослідження → Авіація → ППО II → Ракети».'
                          : 'Research missiles under Research → Air Force → Anti-Air II → Missiles.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="min-w-[160px] flex-1 max-w-[240px]">
                  <div className="mb-1.5 flex items-center justify-end gap-1.5 text-base font-bold text-white">
                    <Factory className="h-4 w-4 text-[#f87171]" />
                    <span className="tabular-nums">{missileFactories}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, economy.totalFactories - droneFactories - aircraftFactories)}
                    value={missileFactories}
                    onChange={(e) => onChangeMissileFactories(Number(e.target.value))}
                    className="h-2.5 w-full cursor-pointer accent-[#f87171]"
                    aria-label={uk ? 'Заводи для балістичних ракет' : 'Ballistic missile factories'}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {([1, 2, 3] as MissileTier[]).map((tier) => {
                  const spec = MISSILE_SPECS[tier];
                  const unlocked = unlockedMissileTiers.includes(tier);
                  const active = selectedMissileTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? uk
                            ? `Дальність ${spec.rangeKm} км · Точковий удар по 1 квадрату: -${spec.centerDmgPct}% HP (мін. 5 HP)`
                            : `Range ${spec.rangeKm} km · Single-hex strike: -${spec.centerDmgPct}% HP (min 5 HP)`
                          : uk
                            ? `Потрібне дослідження «Ракети ${tier === 1 ? 'I' : tier === 2 ? 'II' : 'III'}»`
                            : `Requires research «Missiles ${tier === 1 ? 'I' : tier === 2 ? 'II' : 'III'}»`
                      }
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onSelectProductionMissileTier(tier);
                      }}
                      className={`cursor-pointer rounded-[9px] border px-2.5 py-1 text-[11px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                        active
                          ? 'border-[#ffe066] bg-[#9b3d42] text-white'
                          : 'border-[#161c24] bg-[#452e31] text-white/80 hover:brightness-110'
                      }`}
                    >
                      {uk ? `Рівень ${tier}` : `Tier ${tier}`} ({Math.floor(missileStock[tier] ?? 0)})
                    </button>
                  );
                })}
              </div>

              {selectedMissileTier && (
                <div className="mt-2.5 flex items-center gap-2.5">
                  <Rocket className="h-5 w-5 shrink-0 text-[#f87171]" />
                  <div className="relative h-6 flex-1 overflow-hidden rounded-full border-2 border-[#161c24] bg-[#2a3038]">
                    <div
                      className="h-full bg-gradient-to-r from-[#b8444a] to-[#f07178] transition-all"
                      style={{ width: `${activeMissilePct}%` }}
                    />
                    <span
                      className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white tabular-nums"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk
                        ? `Прогрес ракети ${selectedMissileTier}-го рівня`
                        : `Tier ${selectedMissileTier} missile progress`}
                      : {activeMissilePct}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Industry Summary */}
        <aside className="flex flex-col justify-between rounded-[18px] border-2 border-[#161c24] bg-[#454d58]/90 p-4 shadow-lg">
          <div>
            <h3
              className="border-b border-white/15 pb-1.5 font-display text-xl font-bold text-[#ffd45c]"
              style={{ textShadow: OUTLINE }}
            >
              {uk ? 'Промисловість' : 'Industry'}
            </h3>

            <dl className="mt-2.5 space-y-1.5 text-sm font-bold text-white">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#f5c542]" />
                  <span>{uk ? 'Цивільні' : 'Consumer'}</span>
                </dt>
                <dd className="tabular-nums">{economy.consumerFactories}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2">
                  <Factory className="h-4 w-4 text-[#ff8b78]" />
                  <span>{uk ? 'Військові' : 'Military'}</span>
                </dt>
                <dd className="tabular-nums">{economy.militaryFactories}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2">
                  <Cog className="h-4 w-4 text-[#7fb7e8]" />
                  <span>{uk ? 'Дрони' : 'Drones'}</span>
                </dt>
                <dd className="tabular-nums">{droneFactories}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2">
                  <Plane className="h-4 w-4 text-[#c4b5fd]" />
                  <span>{uk ? 'Авіація' : 'Aviation'}</span>
                </dt>
                <dd className="tabular-nums">{aircraftFactories}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2">
                  <Rocket className="h-4 w-4 text-[#f87171]" />
                  <span>{uk ? 'Ракети' : 'Missiles'}</span>
                </dt>
                <dd className="tabular-nums">{missileFactories}</dd>
              </div>
            </dl>

            <div className="mt-3 flex h-3.5 overflow-hidden rounded-full border-2 border-[#161c24] bg-[#2a3038]">
              <div className="h-full bg-[#e6c052]" style={{ width: `${consumerPct}%` }} />
              <div className="h-full bg-[#6fa8dc]" style={{ width: `${dronePct}%` }} />
              <div className="h-full bg-[#b8a3ee]" style={{ width: `${aviationPct}%` }} />
              <div className="h-full bg-[#f87171]" style={{ width: `${missilePct}%` }} />
              <div className="h-full flex-1 bg-[#84b862]" />
            </div>

            <div
              className={`mt-2 text-xs font-bold ${
                breakdown.isArmyUnsupplied ? 'text-[#ff8f8f]' : 'text-[#8ef096]'
              }`}
            >
              {breakdown.isArmyUnsupplied
                ? uk
                  ? 'Без постачання (0%) · -50% рух'
                  : 'No Supply (0%) · -50% speed'
                : uk
                  ? 'Усі заводи працюють'
                  : 'All factories at work'}
            </div>

            <h4
              className="mt-5 font-display text-lg font-bold text-white"
              style={{ textShadow: OUTLINE }}
            >
              {uk ? 'Скарбниця, на день' : 'Treasury, a day'}
            </h4>

            <dl className="mt-2 space-y-1 text-sm font-bold">
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'Податки' : 'Taxes'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#8ef096] tabular-nums">
                  +{breakdown.taxIncome} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'Військові' : 'Military'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#ff9393] tabular-nums">
                  -{breakdown.militaryUpkeep} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
              <div className="flex items-center justify-between pl-2 text-[11px] font-semibold text-white/65">
                <dt>{uk ? 'Дивізії / Заводи' : 'Troops / Factories'}</dt>
                <dd className="tabular-nums">
                  -{breakdown.divisionUpkeep} / -{breakdown.milFactoryUpkeep}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'Флот' : 'Navy'}</dt>
                <dd className="inline-flex items-center gap-1 text-white/85 tabular-nums">
                  {breakdown.navyUpkeep > 0 ? `-${breakdown.navyUpkeep}` : '0'}{' '}
                  <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
            </dl>
            {breakdown.civilWarCollapse && (
              <div className="mt-3 rounded-[10px] border border-[#f87171]/80 bg-[#5e1f1f]/85 px-2.5 py-2 text-[11px] font-bold text-[#ffd2d2]">
                {uk
                  ? '⚠ Громадянська війна: колапс економіки (×3 менше податків і виробництва)!'
                  : '⚠ Civil War: Economic collapse (3x less taxes & production)!'}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between rounded-[12px] border-2 border-[#161c24] bg-[#4c5b50] px-3.5 py-2.5">
            <span
              className="font-display text-xl font-bold text-white"
              style={{ textShadow: OUTLINE }}
            >
              {uk ? 'Прибуток' : 'Profit'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-display text-xl font-bold tabular-nums ${
                breakdown.profit >= 0 ? 'text-[#8ef096]' : 'text-[#ff9393]'
              }`}
              style={{ textShadow: OUTLINE }}
            >
              {breakdown.profit >= 0 ? `+${breakdown.profit}` : breakdown.profit}
              <Coins className="h-4 w-4 text-[#ffd43b]" />
            </span>
          </div>
        </aside>
      </div>
    </PanelShell>
  );
}
