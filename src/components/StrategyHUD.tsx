import {
  Anchor,
  ArrowLeft,
  Coins,
  Crown,
  Factory,
  FlaskConical,
  Handshake,
  Landmark,
  Music2,
  Newspaper,
  Pause,
  Play,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Language } from '../data/content';
import {
  formatCompact,
  formatGameDate,
  formatMoney,
  getEconomyBreakdown,
  type CountryEconomyState,
  type StrategyPanelId,
} from '../data/strategyData';
import type { CountryData } from '../map/provinceGenerator';
import { playHoverTick, playSubtleClick } from '../utils/sound';
import { CountryFlag } from './CountryFlag';
import { StreakFlame } from './StreakFlame';
import { getStreakTier } from '../services/profileService';

interface StrategyHUDProps {
  country: CountryData | null;
  economy: CountryEconomyState | null;
  language: Language;
  soundEnabled: boolean;
  musicEnabled?: boolean;
  activePanel: StrategyPanelId | null;
  paused: boolean;
  gameSpeed: 1 | 2 | 5;
  hasAffordableFocus: boolean;
  hasFreeLab: boolean;
  unreadNewsCount?: number;
  adminInfiniteMoney?: boolean;
  adminUnlocked?: boolean;
  playerNickname?: string;
  gamesPlayed?: number;
  streakDays?: number;
  wins?: number;
  losses?: number;
  mpRoomCode?: string | null;
  mpPlayerCount?: number;
  onOpenProfile?: () => void;
  onOpenAdmin?: () => void;
  onTogglePanel: (panel: StrategyPanelId) => void;
  onOpenCountrySelect: () => void;
  onOpenInternalState?: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onOpenSettings: () => void;
  onToggleMusic?: () => void;
  onLanguageChange: (language: Language) => void;
  onBackToMenu: () => void;
}

const OUTLINE_SHADOW =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 4px rgba(0,0,0,0.6)';

function HelmetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <path
        d="M4 17c0-6.5 4.4-11 10-11s10 4.5 10 11v1.5c0 1-0.8 1.5-1.8 1.5H5.8C4.8 20 4 19.5 4 18.5V17z"
        fill="#7cb342"
        stroke="#182012"
        strokeWidth="2"
      />
      <path
        d="M3 18.2c4.8 1.2 17.2 1.2 22 0"
        fill="none"
        stroke="#182012"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 12.5c1.3-2.3 3.4-3.6 5.5-3.6"
        fill="none"
        stroke="#b4e07c"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M9.5 20l1.5 3h6l1.5-3"
        fill="none"
        stroke="#513c24"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WingIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <path
        d="M5 9.5C9.5 7 15 6.8 21.5 8.2c1.2.3 1.8 1.7.9 2.6-1.4 1.3-3.6 2.1-6.2 2.4h4c1.1 0 1.6 1.3.8 2-1.6 1.4-4 2.2-6.8 2.4h2.5c1 0 1.4 1.2.7 1.9-1.7 1.5-4.7 2.2-8.2 1.6-2.5-.4-4.2-2.1-4.8-4.7-.5-2.1-.1-5.8.6-6.9z"
        fill="#f4f6fa"
        stroke="#18202b"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 13c3.5-.3 7.5-.8 10.5-1.5M8 16.2c2.8-.1 5.8-.5 8.4-1.1"
        fill="none"
        stroke="#b8c3d4"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StrategyHUD({
  country,
  economy,
  language,
  soundEnabled,
  musicEnabled = true,
  activePanel,
  paused,
  gameSpeed,
  hasAffordableFocus,
  hasFreeLab,
  unreadNewsCount = 0,
  adminInfiniteMoney = false,
  adminUnlocked = false,
  playerNickname,
  gamesPlayed,
  streakDays,
  wins,
  losses,
  mpRoomCode,
  mpPlayerCount,
  onOpenProfile,
  onOpenAdmin,
  onTogglePanel,
  onOpenCountrySelect,
  onOpenInternalState,
  onTogglePause,
  onCycleSpeed,
  onOpenSettings,
  onToggleMusic,
  onLanguageChange,
  onBackToMenu,
}: StrategyHUDProps) {
  const [crownOpen, setCrownOpen] = useState(false);

  const breakdown = economy ? getEconomyBreakdown(economy) : null;
  const dockButtons: Array<{
    id: StrategyPanelId;
    label: string;
    icon: ReactNode;
    alert?: boolean;
    badgeCount?: number;
  }> = [
    {
      id: 'news',
      label: language === 'uk' ? 'Світові новини' : 'World News',
      icon: <Newspaper className="h-6 w-6 text-[#f4ead5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
      badgeCount: unreadNewsCount,
    },
    {
      id: 'diplomacy',
      label: language === 'uk' ? 'Дипломатія' : 'Diplomacy',
      icon: <Handshake className="h-6 w-6 text-[#f5cfa8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
    },
    {
      id: 'government',
      label: language === 'uk' ? 'Уряд' : 'Government',
      icon: <Landmark className="h-6 w-6 text-[#eef1f6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
      alert: hasAffordableFocus,
    },
    {
      id: 'research',
      label: language === 'uk' ? 'Дослідження' : 'Research',
      icon: <FlaskConical className="h-6 w-6 text-[#79d7ff] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
      alert: hasFreeLab,
    },
    {
      id: 'production',
      label: language === 'uk' ? 'Виробництво' : 'Production',
      icon: <Settings className="h-6 w-6 text-[#f5c542] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
    },
    {
      id: 'army',
      label: language === 'uk' ? 'Армія' : 'Army',
      icon: <HelmetIcon className="h-7 w-7" />,
    },
    {
      id: 'ports',
      label: language === 'uk' ? 'Порти і флот' : 'Ports',
      icon: <Anchor className="h-6 w-6 text-[#4da6ff] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />,
    },
    {
      id: 'airforce',
      label: language === 'uk' ? 'Авіація' : 'Airforce',
      icon: <WingIcon className="h-7 w-7" />,
    },
  ];

  return (
    <>
      {/* TOP ECONOMY & COUNTRY BAR (matching Photo 1) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-2.5 pt-2.5 sm:px-4">
        {/* Left Economy Pills */}
        <div className="pointer-events-auto flex flex-wrap items-start gap-1.5 sm:gap-2">
          {/* Treasury */}
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onTogglePanel('production');
            }}
            className="relative flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] transition-transform hover:brightness-105 active:translate-y-px"
          >
            <Coins className="h-5 w-5 text-[#ffd43b] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span
              className="font-display text-[19px] leading-none font-bold tracking-[0.02em] text-[#ffe169] tabular-nums"
              style={{ textShadow: OUTLINE_SHADOW }}
            >
              {economy ? (adminInfiniteMoney ? '∞' : formatMoney(economy.treasury)) : '—'}
            </span>
            {breakdown && (
              <span
                className={`pointer-events-none absolute -bottom-[14px] left-1/2 -translate-x-1/2 rounded-[7px] border border-[#161c24] px-1.5 py-[1px] font-mono text-[10px] leading-none font-bold tabular-nums shadow ${
                  adminInfiniteMoney || breakdown.profit >= 0
                    ? 'bg-[#364d3e] text-[#8ef096]'
                    : 'bg-[#543232] text-[#ff9393]'
                }`}
              >
                {adminInfiniteMoney
                  ? 'ADMIN'
                  : breakdown.profit >= 0
                    ? `+${breakdown.profit}`
                    : breakdown.profit}
              </span>
            )}
          </button>

          {/* Factories */}
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onTogglePanel('production');
            }}
            className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] transition-transform hover:brightness-105 active:translate-y-px"
          >
            <Factory className="h-5 w-5 text-[#ff8773] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span
              className="font-display text-[19px] leading-none font-bold text-[#ffd2cb] tabular-nums"
              style={{ textShadow: OUTLINE_SHADOW }}
            >
              {economy ? economy.totalFactories : '—'}
            </span>
          </button>

          {/* Manpower */}
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onTogglePanel('army');
            }}
            className="relative flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] transition-transform hover:brightness-105 active:translate-y-px"
          >
            <Users className="h-5 w-5 text-[#ffc95e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span
              className="font-display text-[19px] leading-none font-bold text-[#ffe29e] tabular-nums"
              style={{ textShadow: OUTLINE_SHADOW }}
            >
              {economy ? formatCompact(economy.manpower) : '—'}
            </span>
            {breakdown && (
              <span
                className={`pointer-events-none absolute -bottom-[14px] left-1/2 -translate-x-1/2 rounded-[7px] border border-[#161c24] px-1.5 py-[1px] font-mono text-[10px] leading-none font-bold tabular-nums shadow ${
                  breakdown.effectiveDailyManpower > 0
                    ? 'bg-[#364d3e] text-[#8ef096]'
                    : 'bg-[#424036] text-[#ffd580]'
                }`}
              >
                +{breakdown.effectiveDailyManpower}
              </span>
            )}
          </button>

          {/* Political Power */}
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onTogglePanel('government');
            }}
            className="relative flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] transition-transform hover:brightness-105 active:translate-y-px"
          >
            <Landmark className="h-5 w-5 text-[#e6edf8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span
              className="font-display text-[19px] leading-none font-bold text-white tabular-nums"
              style={{ textShadow: OUTLINE_SHADOW }}
            >
              {economy ? Math.floor(economy.politicalPower) : '—'}
            </span>
            {breakdown && (
              <span className="pointer-events-none absolute -bottom-[14px] left-1/2 -translate-x-1/2 rounded-[7px] border border-[#161c24] bg-[#364d3e] px-1.5 py-[1px] font-mono text-[10px] leading-none font-bold text-[#8ef096] tabular-nums shadow">
                +{breakdown.effectiveDailyPP.toFixed(breakdown.effectiveDailyPP % 1 === 0 ? 0 : 1)}
              </span>
            )}
          </button>

          {/* Selected Country Pill with Player Profile badge directly above */}
          <div className="relative flex flex-col items-end">
            {(playerNickname || mpRoomCode) && (
              <div className="mb-1 flex items-center gap-1.5">
                {mpRoomCode && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#8dc7ff]/55 bg-[#12263a]/92 px-2 py-0.5 font-mono text-[10px] font-bold text-[#c7e6ff] shadow">
                    {mpRoomCode}
                    {typeof mpPlayerCount === 'number' ? ` · ${mpPlayerCount}/20` : ''}
                  </span>
                )}
                {playerNickname && (() => {
                  const safeStreak = Math.max(1, streakDays || 1);
                  const tier = getStreakTier(safeStreak);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onOpenProfile?.();
                      }}
                      title={
                        typeof wins === 'number' && typeof losses === 'number'
                          ? language === 'uk'
                            ? `Профіль · ${wins}W / ${losses}L · ${tier.labelUk} (${safeStreak} дн.)`
                            : `Profile · ${wins}W / ${losses}L · ${tier.labelEn} (${safeStreak}d)`
                          : typeof gamesPlayed === 'number'
                            ? language === 'uk'
                              ? `Профіль · Партій: ${gamesPlayed}`
                              : `Profile · Matches: ${gamesPlayed}`
                            : undefined
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#c9a15a]/65 bg-[#151d26]/92 py-0.5 pr-2 pl-2 text-[10.5px] font-bold text-[#f2eee5] shadow transition-colors hover:border-[#ffe169]"
                    >
                      <User className="h-2.5 w-2.5 text-[#e5c27b]" />
                      <span className="max-w-[100px] truncate">{playerNickname}</span>
                      <span className="inline-flex items-center gap-0.5 border-l border-white/15 pl-1.5">
                        <StreakFlame days={safeStreak} size="xs" />
                        <span className={`font-mono text-[10px] tabular-nums ${tier.badgeTextClass}`}>
                          {safeStreak}
                        </span>
                      </span>
                    </button>
                  );
                })()}
              </div>
            )}
            <button
              type="button"
              onMouseEnter={() => playHoverTick(soundEnabled)}
              onClick={() => {
                playSubtleClick(soundEnabled);
                if (country && economy && onOpenInternalState) {
                  onOpenInternalState();
                } else {
                  onOpenCountrySelect();
                }
              }}
              title={
                country && economy
                  ? language === 'uk'
                    ? `Внутрішній стан · Довіра народу: ${Math.round(economy.peopleTrust ?? 78)}%`
                    : `Internal State · Public Trust: ${Math.round(economy.peopleTrust ?? 78)}%`
                  : undefined
              }
              className="relative flex min-h-[42px] max-w-[235px] cursor-pointer items-center gap-2.5 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] transition-all hover:brightness-105 active:translate-y-px"
            >
              <span
                className="truncate font-display text-[19px] leading-none font-bold text-white"
                style={{ textShadow: OUTLINE_SHADOW }}
              >
                {country
                  ? country.meta[language]
                  : language === 'uk'
                    ? 'Оберіть країну'
                    : 'Select a Country'}
              </span>
              {country && (
                <CountryFlag
                  code={country.meta.code}
                  fallbackColor={country.meta.color}
                  isFreeState={country.meta.isFreeState}
                  separatistFlag={country.meta.separatistFlag}
                  formableFlag={country.meta.formableFlag}
                  className="h-[22px] w-[33px] shrink-0 rounded-[4px]"
                />
              )}
              {country && economy && (economy.peopleTrust ?? 78) < 65 && (
                <span
                  className={`pointer-events-none absolute -top-1 -right-1 h-3 w-3 rounded-full border border-[#161c24] shadow ${
                    (economy.peopleTrust ?? 78) < 35 ? 'animate-pulse bg-[#ff5252]' : 'bg-[#facc15]'
                  }`}
                />
              )}
            </button>
          </div>
        </div>

        {/* Right Date & Crown Menu */}
        <div className="pointer-events-auto flex items-center gap-2">
          {adminUnlocked && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onOpenAdmin();
              }}
              className="flex h-[42px] cursor-pointer items-center gap-1 rounded-[12px] border-2 border-[#d4a84f] bg-gradient-to-b from-[#5d4c2c] to-[#3d311b] px-2.5 font-mono text-[11px] font-bold tracking-wider text-[#ffe27a] shadow hover:brightness-110"
            >
              DEV
            </button>
          )}
          {/* Date Bar */}
          {economy && (
            <div className="hidden items-center overflow-hidden rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#9aa3b0] to-[#68717f] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.42)] sm:flex">
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onTogglePause();
                }}
                aria-label={paused ? 'Resume' : 'Pause'}
                className="flex min-h-[40px] cursor-pointer items-center px-2.5 text-white hover:bg-white/10"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 fill-current text-[#8ef096]" />
                ) : (
                  <Pause className="h-3.5 w-3.5 fill-current text-[#ffe169]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onCycleSpeed();
                }}
                className="flex min-h-[40px] cursor-pointer items-center gap-2 border-l border-[#161c24]/45 px-3 hover:bg-white/10"
                title={language === 'uk' ? 'Змінити швидкість' : 'Change speed'}
              >
                <span
                  className="font-display text-[17px] leading-none font-bold whitespace-nowrap text-white tabular-nums"
                  style={{ textShadow: OUTLINE_SHADOW }}
                >
                  {formatGameDate(economy.gameDateDays, language)}
                </span>
                <span className="rounded bg-[#222b36]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ffd45c]">
                  {paused ? 'II' : `${gameSpeed}x`}
                </span>
              </button>
            </div>
          )}

          {/* Crown / Menu Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setCrownOpen((v) => !v);
              }}
              aria-label="Menu"
              className="flex h-[44px] w-[48px] cursor-pointer items-center justify-center rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#7a6042] to-[#4f3d28] text-[#ffd45c] shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_3px_6px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 active:translate-y-px"
            >
              <Crown className="h-5 w-5 fill-[#ffd45c]/30 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
            </button>

            {crownOpen && (
              <div className="absolute top-[52px] right-0 z-50 flex w-[188px] flex-col gap-1 rounded-[14px] border-2 border-[#161c24] bg-[#434c58]/96 p-2 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setCrownOpen(false);
                    onLanguageChange(language === 'uk' ? 'en' : 'uk');
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-[9px] border border-[#161c24]/60 bg-[#626b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#737e8e]"
                >
                  <span>{language === 'uk' ? 'Мова' : 'Language'}</span>
                  <span className="text-[#ffd45c]">{language === 'uk' ? 'UA' : 'EN'}</span>
                </button>
                {onToggleMusic && (
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      onToggleMusic();
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-[9px] border border-[#161c24]/60 bg-[#626b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#737e8e]"
                  >
                    <span className="flex items-center gap-2">
                      <Music2 className="h-3.5 w-3.5 text-[#ffd45c]" />
                      <span>{language === 'uk' ? 'Музика' : 'Music'}</span>
                    </span>
                    <span className={musicEnabled ? 'text-[#8ef096]' : 'text-white/55'}>
                      {musicEnabled
                        ? language === 'uk'
                          ? 'УВІМК'
                          : 'ON'
                        : language === 'uk'
                          ? 'ВИМК'
                          : 'OFF'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCrownOpen(false);
                    onOpenSettings();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-[9px] border border-[#161c24]/60 bg-[#626b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#737e8e]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#ffd45c]" />
                  <span>{language === 'uk' ? 'Налаштування' : 'Settings'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCrownOpen(false);
                    onOpenCountrySelect();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-[9px] border border-[#161c24]/60 bg-[#626b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#737e8e]"
                >
                  <Crown className="h-3.5 w-3.5 text-[#ffd45c]" />
                  <span>{language === 'uk' ? 'Змінити країну' : 'Change country'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCrownOpen(false);
                    onBackToMenu();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-[9px] border border-[#161c24]/60 bg-[#8d4343] px-3 py-2 text-xs font-bold text-white hover:bg-[#a44f4f]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{language === 'uk' ? 'Головне меню' : 'Main menu'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* RIGHT VERTICAL ACTION DOCK (7 buttons matching Photo 1) */}
      {economy && (
        <nav
          aria-label="National controls"
          className="pointer-events-auto fixed right-2.5 bottom-4 z-30 flex flex-col gap-1.5 sm:right-3.5"
        >
          {dockButtons.map((btn) => {
            const isActive = activePanel === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                aria-pressed={isActive}
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onTogglePanel(btn.id);
                }}
                className={`group relative flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-[14px] border-2 transition-all duration-150 active:translate-y-px sm:h-[52px] sm:w-[52px] ${
                  isActive
                    ? 'border-[#ffd45c] bg-gradient-to-b from-[#9aa8bd] to-[#68768a] shadow-[0_0_0_2px_rgba(255,212,92,0.45),0_4px_10px_rgba(0,0,0,0.5)]'
                    : 'border-[#161c24] bg-gradient-to-b from-[#8b94a2] via-[#707987] to-[#575f6d] shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_3px_8px_rgba(0,0,0,0.45)] hover:border-[#cfd8e6] hover:brightness-110'
                }`}
              >
                {btn.icon}
                {typeof btn.badgeCount === 'number' && btn.badgeCount > 0 && !isActive && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-[21px] min-w-[24px] items-center justify-center rounded-full border-2 border-[#161c24] bg-gradient-to-b from-[#ff5a4f] to-[#dc2626] px-1.5 font-mono text-[10px] leading-none font-bold text-white tabular-nums shadow-[0_0_8px_rgba(239,68,68,0.65)]">
                    +{btn.badgeCount > 99 ? '99+' : btn.badgeCount}
                  </span>
                )}
                {btn.alert && !isActive && !(btn.badgeCount && btn.badgeCount > 0) && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 bottom-1 h-2.5 w-2.5 rounded-full border border-[#161c24] bg-[#ef4444]"
                  />
                )}
                <span className="pointer-events-none absolute right-[58px] hidden rounded-[8px] border border-[#161c24] bg-[#2a3340]/95 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-white shadow-lg group-hover:block">
                  {btn.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
}
