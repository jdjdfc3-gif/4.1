import { Coins, Factory, Plane, Shield, Ship, Star, X } from 'lucide-react';
import {
  getCityInfrastructure,
  getCityPopulationK,
  type MajorCity,
} from '../../data/cities';
import type { Language } from '../../data/content';
import {
  CITY_DEFENSE_FLAT_COST,
  formatMoney,
  getCitySlotLimits,
  getNextFactoryBuildCost,
  PORT_BUILD_COST,
  type CountryEconomyState,
} from '../../data/strategyData';
import {
  AIRFIELD_BUILD_COST,
  MAX_AIRFIELD_LEVEL,
} from '../../game/airforceSystem';
import { playSubtleClick } from '../../utils/sound';

interface CityPanelProps {
  provinceId: number;
  city: MajorCity;
  ownerName: string;
  isOwnCity: boolean;
  isCoastalCity?: boolean;
  isCutOffNoPort?: boolean;
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onBuildFactory: (provinceId: number) => void;
  onBuildDefense: (provinceId: number) => void;
  onBuildAirport: (provinceId: number) => void;
  onBuildPort?: (provinceId: number) => void;
  onOpenPorts: () => void;
  onOpenAirforce: (provinceId: number) => void;
  onClose: () => void;
}

const OUTLINE =
  '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 4px 10px rgba(0,0,0,0.6)';

const OUTLINE_SM =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 4px rgba(0,0,0,0.65)';

export function CityPanel({
  provinceId,
  city,
  ownerName,
  isOwnCity,
  isCoastalCity = false,
  isCutOffNoPort = false,
  economy,
  language,
  soundEnabled,
  onBuildFactory,
  onBuildDefense,
  onBuildAirport,
  onBuildPort,
  onOpenPorts,
  onOpenAirforce,
  onClose,
}: CityPanelProps) {
  const uk = language === 'uk';
  const key = String(provinceId);
  const built = economy.cityBuilds[key] ?? {
    factories: city.isCapital
      ? Math.min(5, economy.totalFactories)
      : Math.min(1, Math.max(0, economy.totalFactories - 1)),
    defense: city.isCapital ? 1 : 0,
    airportLevel: city.isCapital ? 2 : 0,
  };

  const { maxFactories, maxDefense } = getCitySlotLimits(
    economy.completedTechs,
    !!city.isCapital,
    built.defense
  );

  const factoryCost = getNextFactoryBuildCost(economy.builtFactoriesCount);
  const defenseCost = CITY_DEFENSE_FLAT_COST; // Always flat price!

  const canBuildFactory =
    isOwnCity && built.factories < maxFactories && economy.treasury >= factoryCost;
  const canBuildDefense =
    isOwnCity && built.defense < maxDefense && economy.treasury >= defenseCost;

  const { hasPort, hasAirport } = getCityInfrastructure(city);
  const effectiveHasPort = hasPort || !!built.portBuilt;
  const canBuildPort =
    isOwnCity && isCoastalCity && !effectiveHasPort && economy.treasury >= PORT_BUILD_COST && !!onBuildPort;
  const airportLevel = built.airportLevel ?? (city.isCapital ? 2 : hasAirport ? 2 : 0);
  const canBuildAirport =
    isOwnCity && airportLevel === 0 && economy.treasury >= AIRFIELD_BUILD_COST;
  const popK = getCityPopulationK(city);

  return (
    <div
      role="dialog"
      aria-label={city[language]}
      className="panel-enter fixed right-[66px] bottom-4 z-30 w-[calc(100vw-82px)] max-w-[330px] rounded-[22px] border-[3px] border-[#161c24] bg-[#4b5463]/92 p-4 shadow-[0_22px_50px_rgba(0,0,0,0.62)] sm:right-[74px]"
    >
      {/* Header matching attached Tirana screenshot */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="truncate font-display text-[36px] leading-[0.95] font-bold tracking-[0.01em] text-white"
            style={{ textShadow: OUTLINE }}
          >
            {city[language]}
          </h2>
          <div
            className="mt-1 font-display text-[19px] leading-none font-bold text-white"
            style={{ textShadow: OUTLINE_SM }}
          >
            {uk ? 'Населення' : 'Population'}: {popK}k
          </div>
          {!isOwnCity && (
            <div className="mt-1 text-[11px] font-bold text-[#ffd580]">{ownerName}</div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {city.isCapital && (
            <span
              title={uk ? 'Столиця' : 'Capital'}
              className="flex h-[48px] w-[48px] items-center justify-center rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6e7786] to-[#4f5866] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_3px_6px_rgba(0,0,0,0.4)]"
            >
              <Star className="h-7 w-7 fill-[#ffd43b] text-[#1a1506] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onClose();
            }}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#161c24] bg-[#8d4343] text-white hover:bg-[#a64f4f]"
          >
            <X className="h-4 w-4 stroke-[2.8]" />
          </button>
        </div>
      </div>

      {/* Cut-off non-port warning: 0% factory efficiency until Port built or land corridor restored */}
      {isOwnCity && isCutOffNoPort && !effectiveHasPort && (
        <div className="mt-2.5 rounded-[12px] border-2 border-[#ef4444]/80 bg-[#5e1f22]/90 px-3 py-1.5 text-[11px] font-bold leading-snug text-[#fecaca]">
          {uk
            ? '⚠ Немає порту й сухопутного коридору! Виробництво заводів зупинено (0%). Побудуйте Порт або пробийте дорогу до країни.'
            : '⚠ No port or land corridor! Factory production halted (0%). Build a Port or reconnect by land.'}
        </div>
      )}

      {/* Factories & Defense Rows matching Tirana screenshot */}
      <div className="mt-3.5 space-y-2.5">
        {/* Factory Row (escalating cost globally!) */}
        <div className="grid grid-cols-[1.08fr_1fr] gap-2.5">
          <div className="flex min-h-[50px] items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6a7382] to-[#525b69] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)]">
            <Factory className="h-6 w-6 shrink-0 text-[#f38b7d]" />
            <span
              className="font-display text-[24px] leading-none font-bold text-white tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {built.factories} /{maxFactories}
            </span>
          </div>

          <button
            type="button"
            disabled={!canBuildFactory}
            onClick={() => {
              playSubtleClick(soundEnabled);
              onBuildFactory(provinceId);
            }}
            title={
              uk
                ? 'Кожен новий побудований завод дорожчає. Місця ростуть від заводів і бункерів.'
                : 'Each new factory costs more. Slots increase with Factory and Bunker upgrades.'
            }
            className="flex min-h-[50px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6a7382] to-[#525b69] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              className="font-display text-[23px] leading-none font-bold text-[#ffd45c] tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {built.factories >= maxFactories ? (uk ? 'МАКС' : 'MAX') : formatMoney(factoryCost)}
            </span>
            {built.factories < maxFactories && (
              <Coins className="h-5 w-5 shrink-0 text-[#ffd43b] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            )}
          </button>
        </div>

        {/* Defense / Bunker Row (FLAT price — never gets more expensive!) */}
        <div className="grid grid-cols-[1.08fr_1fr] gap-2.5">
          <div className="flex min-h-[50px] items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6a7382] to-[#525b69] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)]">
            <Shield className="h-6 w-6 shrink-0 fill-[#b8d4e8]/30 text-[#d8ecf8]" />
            <span
              className="font-display text-[24px] leading-none font-bold text-white tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {built.defense} /{maxDefense}
            </span>
          </div>

          <button
            type="button"
            disabled={!canBuildDefense}
            onClick={() => {
              playSubtleClick(soundEnabled);
              onBuildDefense(provinceId);
            }}
            title={
              uk
                ? 'Ціна бункера фіксована і відкриває +1 місце для заводу.'
                : 'Flat bunker price — also adds +1 factory slot.'
            }
            className="flex min-h-[50px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6a7382] to-[#525b69] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              className="font-display text-[23px] leading-none font-bold text-[#ffd45c] tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {built.defense >= maxDefense ? (uk ? 'МАКС' : 'MAX') : formatMoney(defenseCost)}
            </span>
            {built.defense < maxDefense && (
              <Coins className="h-5 w-5 shrink-0 text-[#ffd43b] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            )}
          </button>
        </div>

        {/* City Hubs: Port and/or Airport on designated white-dot cities */}
        {effectiveHasPort ? (
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onOpenPorts();
            }}
            className="flex min-h-[50px] w-full cursor-pointer items-center justify-start gap-3 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#747e8e] to-[#555e6d] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_3px_6px_rgba(0,0,0,0.38)] transition-all hover:brightness-110 active:translate-y-px"
          >
            <Ship className="h-6 w-6 shrink-0 text-[#dbe6f5]" />
            <span
              className="font-display text-[24px] leading-none font-bold text-white"
              style={{ textShadow: OUTLINE_SM }}
            >
              {uk ? 'Порт (R)' : 'Port (R)'}
            </span>
          </button>
        ) : isOwnCity && isCoastalCity && onBuildPort ? (
          <button
            type="button"
            disabled={!canBuildPort}
            onClick={() => {
              playSubtleClick(soundEnabled);
              onBuildPort(provinceId);
            }}
            title={
              uk
                ? 'Побудувати Порт — відновить 100% виробництва та постачання десанту!'
                : 'Build a Port to restore 100% production efficiency and amphibious supply!'
            }
            className="flex min-h-[50px] w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#436887] to-[#2e4b63] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex items-center gap-2.5">
              <Ship className="h-5 w-5 shrink-0 text-[#bae6fd]" />
              <span
                className="font-display text-[19px] leading-none font-bold text-white"
                style={{ textShadow: OUTLINE_SM }}
              >
                {uk ? 'Побудувати Порт' : 'Build Port'}
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1 font-display text-[18px] leading-none font-bold text-[#ffd45c] tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {formatMoney(PORT_BUILD_COST)}
              <Coins className="h-4 w-4 text-[#ffd43b]" />
            </span>
          </button>
        ) : null}

        {airportLevel > 0 ? (
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onOpenAirforce(provinceId);
            }}
            className="flex min-h-[50px] w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#747e8e] to-[#555e6d] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_3px_6px_rgba(0,0,0,0.38)] transition-all hover:brightness-110 active:translate-y-px"
          >
            <span className="flex items-center gap-3">
              <Plane className="h-6 w-6 shrink-0 text-[#b8e2ff]" />
              <span
                className="font-display text-[22px] leading-none font-bold text-white"
                style={{ textShadow: OUTLINE_SM }}
              >
                {uk ? 'Аеропорт' : 'Airport'}
              </span>
            </span>
            <span
              className="font-mono text-sm font-bold text-[#ffe066] tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {airportLevel}/{MAX_AIRFIELD_LEVEL}
            </span>
          </button>
        ) : (
          <button
            type="button"
            disabled={!canBuildAirport}
            onClick={() => {
              playSubtleClick(soundEnabled);
              onBuildAirport(provinceId);
            }}
            title={
              uk
                ? 'Побудувати аеропорт (одразу 2/9 рівень)'
                : 'Build Airport (starts immediately at Level 2/9)'
            }
            className="flex min-h-[50px] w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6a7382] to-[#525b69] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_3px_6px_rgba(0,0,0,0.35)] transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex items-center gap-2.5">
              <Plane className="h-5 w-5 shrink-0 text-[#b8e2ff]" />
              <span
                className="font-display text-[19px] leading-none font-bold text-white"
                style={{ textShadow: OUTLINE_SM }}
              >
                {uk ? 'Аеропорт (2/9)' : 'Build Airport (2/9)'}
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1 font-display text-[18px] leading-none font-bold text-[#ffd45c] tabular-nums"
              style={{ textShadow: OUTLINE_SM }}
            >
              {formatMoney(AIRFIELD_BUILD_COST)}
              <Coins className="h-4 w-4 text-[#ffd43b]" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
