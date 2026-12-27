import { useEffect, useState } from 'react';
import { ArrowUp, Map, Plane, Radiation, ShieldAlert } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  AIRCRAFT_PROJECTS,
  formatMoney,
  type CountryEconomyState,
} from '../../data/strategyData';
import {
  getAirfieldCapacity,
  getAirfieldMaxCapFromTechs,
  getAirfieldRangeBonusPct,
  getAirfieldRangeKm,
  getAirfieldUpgradeCost,
  MAX_AIRFIELD_LEVEL,
  NUCLEAR_RADIUM_COST,
} from '../../game/airforceSystem';
import { playSubtleClick } from '../../utils/sound';
import { PanelShell } from './PanelShell';

interface AirforcePanelProps {
  economy: CountryEconomyState;
  airportProvinceId: number | null;
  airportLabel?: string;
  language: Language;
  soundEnabled: boolean;
  onUpgradeAirfield: (provinceId: number | null) => void;
  onStartAirDeployMode: (
    airfieldProvinceId: number,
    planeId: string,
    count: number,
    rangeKm: number,
    nukeOrder: boolean
  ) => void;
  onOpenAirforceTech: () => void;
  onOpenProduction: () => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

function WingGlyph({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`h-7 w-7 ${flip ? '-scale-x-100' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M5 9.5C9.5 7 15 6.8 21.5 8.2c1.2.3 1.8 1.7.9 2.6-1.4 1.3-3.6 2.1-6.2 2.4h4c1.1 0 1.6 1.3.8 2-1.6 1.4-4 2.2-6.8 2.4h2.5c1 0 1.4 1.2.7 1.9-1.7 1.5-4.7 2.2-8.2 1.6-2.5-.4-4.2-2.1-4.8-4.7-.5-2.1-.1-5.8.6-6.9z"
        fill="#f4f6fa"
        stroke="#18202b"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AirforcePanel({
  economy,
  airportProvinceId,
  airportLabel,
  language,
  soundEnabled,
  onUpgradeAirfield,
  onStartAirDeployMode,
  onOpenAirforceTech,
  onOpenProduction,
  onClose,
}: AirforcePanelProps) {
  const uk = language === 'uk';
  const completed = new Set(economy.completedTechs);
  const unlockedPlanes = AIRCRAFT_PROJECTS.filter((p) => completed.has(p.id));
  const stockById = economy.aircraftStockById ?? {};

  const cityKey = airportProvinceId !== null ? String(airportProvinceId) : null;
  const currentLevel =
    cityKey !== null
      ? Math.max(2, economy.cityBuilds[cityKey]?.airportLevel ?? economy.airfieldLevel ?? 2)
      : Math.max(2, economy.airfieldLevel ?? 2);

  const techCap = getAirfieldMaxCapFromTechs(economy.completedTechs);
  const capacityMax = getAirfieldCapacity(currentLevel);
  const rangeBonusPct = getAirfieldRangeBonusPct(currentLevel);
  const rangeKm = getAirfieldRangeKm(currentLevel);
  const upgradeCost = getAirfieldUpgradeCost(currentLevel);
  const canUpgradeMore = currentLevel < MAX_AIRFIELD_LEVEL;
  const unlockedByTech = currentLevel < techCap;
  const canUpgrade = canUpgradeMore && unlockedByTech && economy.treasury >= upgradeCost;

  const [selectedPlaneId, setSelectedPlaneId] = useState<string>(
    unlockedPlanes[0]?.id ?? ''
  );
  const [deployCount, setDeployCount] = useState<number>(1);
  const [nukeOrder, setNukeOrder] = useState<boolean>(false);

  useEffect(() => {
    if (!unlockedPlanes.some((p) => p.id === selectedPlaneId)) {
      setSelectedPlaneId(unlockedPlanes[0]?.id ?? '');
    }
  }, [unlockedPlanes, selectedPlaneId]);

  const activePlane = unlockedPlanes.find((p) => p.id === selectedPlaneId) ?? unlockedPlanes[0] ?? null;
  const availableCount = activePlane ? Math.floor(stockById[activePlane.id] ?? 0) : 0;
  const remainingCap = Math.max(0, capacityMax - economy.airCapacityUsed);
  const maxDeployable = Math.min(availableCount, remainingCap > 0 ? remainingCap : availableCount);

  useEffect(() => {
    if (maxDeployable <= 0) {
      setDeployCount(1);
    } else if (deployCount > maxDeployable) {
      setDeployCount(maxDeployable);
    } else if (deployCount < 1) {
      setDeployCount(1);
    }
  }, [maxDeployable, deployCount]);

  const hasReactor = Object.values(economy.tileProjects).some((tp) => tp.radiumLab >= 1);
  const canNuke =
    activePlane?.id === 'air_bmb_2' &&
    hasReactor &&
    completed.has('air_nuc_3') &&
    economy.radium >= NUCLEAR_RADIUM_COST;

  useEffect(() => {
    if (!canNuke && nukeOrder) setNukeOrder(false);
  }, [canNuke, nukeOrder]);

  const canDeploy =
    airportProvinceId !== null && !!activePlane && availableCount >= 1 && deployCount >= 1 && maxDeployable >= 1;

  const getRoleLabel = (cls: 'fighter' | 'cas' | 'bomber', tier: 1 | 2) => {
    if (cls === 'fighter') {
      return uk
        ? 'Очищує небо регіону від ворожої авіації'
        : 'Clears hostile aircraft from the region sky';
    }
    if (cls === 'cas') {
      const buff = tier === 2 ? 40 : 25;
      return uk
        ? `+${buff}% до атаки наземних дивізій (коли небо вільне)`
        : `+${buff}% ground attack buff (when sky is clear)`;
    }
    return tier === 2
      ? uk
        ? 'Руйнує бункери/заводи · може скинути ядерну бомбу'
        : 'Destroys bunkers/factories · capable of nuclear strike'
      : uk
        ? 'Руйнує бункери та заводи у регіоні'
        : 'Destroys bunkers and factories in the region';
  };

  return (
    <PanelShell
      title={
        airportLabel
          ? uk
            ? `Аеропорт — ${airportLabel}`
            : `Airport — ${airportLabel}`
          : uk
            ? 'Авіація'
            : 'Airforce'
      }
      icon={<WingGlyph />}
      titleTrailing={<WingGlyph flip />}
      titleCenter
      helpText={
        uk
          ? 'Літаки виробляються у вкладці «Виробництво → Авіація» (1 завод = 0.125/день). Оберіть ескадрилью, кількість повзунком та натисніть «Розгорнути обране».'
          : 'Aircraft are built in Production → Aviation (1 factory = 0.125/day). Select a squadron, pick quantity via slider, and press Deploy Selected.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[960px]"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.55fr_1fr]">
        {/* Left: Squadron Selection + Quantity Slider + Deploy Selected (NO instant buy!) */}
        <div className="flex min-h-[360px] flex-col justify-between gap-3 rounded-[16px] border border-[#181f29]/55 bg-[#464e5a]/68 p-5">
          {unlockedPlanes.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <h3
                className="font-display text-3xl font-bold text-white"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Літаки не досліджено' : 'No Planes Researched'}
              </h3>
              <p className="mt-2 max-w-sm text-sm font-semibold text-white/80">
                {uk
                  ? 'Відкрийте «Дослідження → Авіація», щоб розблокувати винищувачі, штурмовики або бомбардувальники.'
                  : 'Open Research → Air Force to unlock fighters, CAS, or bombers.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onOpenAirforceTech();
                }}
                className="mt-4 cursor-pointer rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#6e8ea8] to-[#4c677d] px-4 py-2 text-xs font-bold text-white shadow hover:brightness-110"
              >
                {uk ? 'Відкрити дослідження' : 'Open Research'}
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-white/80">
                  <span>{uk ? 'Ескадрильї на базі' : 'Squadrons at Base'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      onOpenProduction();
                    }}
                    className="cursor-pointer rounded border border-[#161c24] bg-[#364452] px-2 py-0.5 text-[11px] font-bold text-[#9fd4ff] hover:brightness-110"
                  >
                    {uk ? 'Виробництво →' : 'Production →'}
                  </button>
                </div>

                {unlockedPlanes.map((p) => {
                  const stock = Math.floor(stockById[p.id] ?? 0);
                  const active = activePlane?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        setSelectedPlaneId(p.id);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-4 py-2.5 text-left shadow transition-all ${
                        active
                          ? 'border-[#ffe066] bg-[#5e6a7c]/95'
                          : 'border-[#161c24] bg-[#525b68]/80 hover:brightness-105'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Plane
                          className={`h-6 w-6 shrink-0 ${
                            p.aircraftClass === 'fighter'
                              ? 'text-[#9bd8ff]'
                              : p.aircraftClass === 'cas'
                                ? 'text-[#ffd07f]'
                                : 'text-[#fca5a5]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className="truncate font-display text-lg leading-tight font-bold text-white"
                            style={{ textShadow: OUTLINE }}
                          >
                            {p.name[language]}
                          </div>
                          <div className="truncate text-[11px] font-semibold text-white/75">
                            {getRoleLabel(p.aircraftClass, p.tier)}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div
                          className="font-mono text-lg font-bold text-[#ffe066] tabular-nums"
                          style={{ textShadow: OUTLINE }}
                        >
                          {stock}
                        </div>
                        <div className="text-[10px] font-bold text-white/70">
                          {uk ? 'на базі' : 'ready'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quantity Slider & Optional Nuclear Strike Toggle (Bomber II) */}
              <div className="space-y-3 rounded-[14px] border-2 border-[#161c24] bg-[#363f4b]/90 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span>{uk ? 'Кількість для вильоту' : 'Sortie Quantity'}</span>
                  <span className="font-mono text-sm text-[#ffe066] tabular-nums">
                    {availableCount > 0 ? `${deployCount} / ${maxDeployable}` : '0'}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, maxDeployable)}
                  disabled={maxDeployable <= 0}
                  value={Math.min(deployCount, Math.max(1, maxDeployable))}
                  onChange={(e) => setDeployCount(Number(e.target.value))}
                  className="h-2.5 w-full cursor-pointer accent-[#ffe066] disabled:opacity-45"
                  aria-label={uk ? 'Кількість літаків для вильоту' : 'Aircraft sortie quantity'}
                />
                {availableCount <= 0 && (
                  <p className="text-[11px] font-semibold text-[#ffd466]">
                    {uk
                      ? 'Немає готових літаків. Призначте заводи у «Виробництво → Авіація» (1 завод = 0.125/день).'
                      : 'No planes ready. Assign factories in Production → Aviation (1 factory = 0.125/day).'}
                  </p>
                )}

                {activePlane?.id === 'air_bmb_2' && (
                  <button
                    type="button"
                    disabled={!canNuke}
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setNukeOrder((prev) => !prev);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[10px] border-2 px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      nukeOrder
                        ? 'border-[#78df82] bg-[#35543a] text-[#b4f5ba]'
                        : 'border-[#161c24] bg-[#464e5a] text-white/90 hover:brightness-110'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Radiation className="h-4 w-4 text-[#9bf5a2]" />
                      {uk
                        ? 'Скинути ядерну бомбу'
                        : 'Drop Nuclear Bomb'}
                    </span>
                    <span className="font-mono text-[10.5px]">
                      {canNuke
                        ? nukeOrder
                          ? uk
                            ? 'АКТИВНО'
                            : 'ARMED'
                          : `${NUCLEAR_RADIUM_COST} Ra`
                        : uk
                          ? 'Потрібен реактор + заряд'
                          : 'Need Reactor + Warhead'}
                    </span>
                  </button>
                )}
              </div>

              {/* Bottom Deploy Selected Button */}
              <button
                type="button"
                disabled={!canDeploy}
                onClick={() => {
                  if (!activePlane || airportProvinceId === null) return;
                  playSubtleClick(soundEnabled);
                  onStartAirDeployMode(
                    airportProvinceId,
                    activePlane.id,
                    deployCount,
                    rangeKm,
                    nukeOrder
                  );
                }}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#9aa3b2] to-[#737e8d] px-5 text-base font-bold text-white shadow hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
                style={{ textShadow: OUTLINE }}
              >
                <span>{uk ? 'Розгорнути обране' : 'Deploy Selected'}</span>
                <Map className="h-5 w-5 text-[#ff9f9f]" />
              </button>
            </>
          )}
        </div>

        {/* Right: Specific City Airport Level (2..9) & Gradual +1 Upgrade */}
        <div className="flex flex-col justify-between gap-3">
          <div className="flex min-h-[160px] flex-col items-center justify-center rounded-[16px] border border-[#181f29]/55 bg-[#464e5a]/68 p-4 text-center">
            <Plane className="mb-1 h-10 w-10 text-[#9bd8ff]" />
            <div
              className="font-display text-3xl font-bold text-[#9bf5a2] tabular-nums"
              style={{ textShadow: OUTLINE }}
            >
              {economy.airCapacityUsed} / {capacityMax}
            </div>
            <div className="text-xs font-bold text-white/85">
              {uk ? 'Місткість аеропорту' : 'Airport Capacity'}
            </div>
            <div className="mt-1 font-mono text-[11px] font-bold text-[#ff9c9c]">
              {uk ? `Радіус: ${rangeKm} км (+${rangeBonusPct}%)` : `Range: ${rangeKm} km (+${rangeBonusPct}%)`}
            </div>
          </div>

          <div className="space-y-2.5 text-center">
            <h3
              className="font-display text-2xl leading-none font-bold text-white"
              style={{ textShadow: OUTLINE }}
            >
              {uk
                ? `Рівень ${currentLevel} / ${MAX_AIRFIELD_LEVEL}`
                : `Level ${currentLevel} / ${MAX_AIRFIELD_LEVEL}`}
            </h3>

            {/* 9-segment level bar (segments above tech cap are visibly dimmed/locked) */}
            <div className="grid grid-cols-9 gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((seg) => (
                <span
                  key={seg}
                  title={`Lv. ${seg}`}
                  className={`h-2.5 rounded-full border-2 border-[#161c24] ${
                    seg <= currentLevel
                      ? 'bg-[#ffe066]'
                      : seg <= techCap
                        ? 'bg-[#465161]'
                        : 'bg-[#20252d] opacity-60'
                  }`}
                />
              ))}
            </div>

            <div className="text-[11.5px] font-bold text-white/80">
              {uk
                ? `Стеля технологій: ${techCap}/${MAX_AIRFIELD_LEVEL} · +10 літаків і +12% дальності за рівень`
                : `Tech cap: ${techCap}/${MAX_AIRFIELD_LEVEL} · +10 planes & +12% range per level`}
            </div>

            {!unlockedByTech && canUpgradeMore && (
              <div className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#f5c542]/50 bg-[#4b4228]/80 px-2.5 py-1.5 text-[11px] font-bold text-[#ffe69a]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {uk
                    ? `Дослідіть «Аеродром» (+3 рівні) щоб качати далі`
                    : `Research Airfield (+3 cap) to upgrade further`}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={!canUpgrade}
              onClick={() => {
                playSubtleClick(soundEnabled);
                onUpgradeAirfield(airportProvinceId);
              }}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#6f7886] px-3 text-sm font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
              style={{ textShadow: OUTLINE }}
            >
              <span>
                {!canUpgradeMore
                  ? uk
                    ? 'Макс. рівень (9/9)'
                    : 'Max Level (9/9)'
                  : !unlockedByTech
                    ? uk
                      ? `Заблоковано (${techCap}/9)`
                      : `Locked (${techCap}/9)`
                    : uk
                      ? `+1 Рівень (${currentLevel}→${currentLevel + 1}) · ${formatMoney(upgradeCost)}`
                      : `+1 Level (${currentLevel}→${currentLevel + 1}) · ${formatMoney(upgradeCost)}`}
              </span>
              {canUpgradeMore && unlockedByTech && (
                <span className="flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#161c24] bg-[#ffd43b] text-[#221a09]">
                  <ArrowUp className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onOpenAirforceTech();
              }}
              className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[#161c24] bg-[#3b4757] px-3 text-xs font-bold text-[#9fd4ff] hover:brightness-110"
            >
              {uk
                ? `Технології аеродрому (${techCap}/${MAX_AIRFIELD_LEVEL})`
                : `Airfield Tech Cap (${techCap}/${MAX_AIRFIELD_LEVEL})`}
            </button>
          </div>
        </div>
      </div>
    </PanelShell>
  );
}
