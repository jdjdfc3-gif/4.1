import type { ReactNode } from 'react';
import { Radiation, Rocket, X } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  formatCompact,
  getDroneLauncherTechLevel,
  getDroneWorkshopTechLevel,
  MISSILE_SPECS,
  TILE_PROJECT_COSTS,
  type CountryEconomyState,
  type MissileTier,
  type ResearchBranch,
  type TileProjectState,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';

interface TileProjectsModalProps {
  tileKey: string;
  tileLabel: string;
  ownerName: string;
  isOwnTile: boolean;
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onBuildProject: (
    tileKey: string,
    type: 'bunkers' | 'missiles' | 'radiumLab' | 'droneWorkshop' | 'droneLauncher'
  ) => void;
  onLaunchMissile?: (tileKey: string, tier: MissileTier) => void;
  onOpenTechBranch: (branch: ResearchBranch) => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 4px rgba(0,0,0,0.65)';

function BunkerIcon() {
  return (
    <svg viewBox="0 0 36 30" className="h-8 w-9 shrink-0" aria-hidden="true">
      <path d="M2 26h32v3H2z" fill="#b99a62" stroke="#181c20" strokeWidth="1.5" />
      <path d="M6 26l2-15h20l2 15H6z" fill="#a8adb4" stroke="#181c20" strokeWidth="2" />
      <path d="M5 11h26l-2-5H7l-2 5z" fill="#cfd4db" stroke="#181c20" strokeWidth="2" />
      <rect x="12" y="15" width="12" height="5" rx="1" fill="#1b2026" />
      <path d="M5 24l6 4M11 24l-6 4M25 24l6 4M31 24l-6 4" stroke="#42321e" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function MissileSiloIcon() {
  return (
    <svg viewBox="0 0 36 34" className="h-8 w-9 shrink-0" aria-hidden="true">
      <polygon points="4,22 10,14 26,14 32,22 26,31 10,31" fill="#6f7782" stroke="#181c20" strokeWidth="2" />
      <ellipse cx="18" cy="22" rx="8" ry="6" fill="#232830" stroke="#181c20" strokeWidth="1.5" />
      <path d="M10 13l11-9 5 5-9 8z" fill="#8b95a3" stroke="#181c20" strokeWidth="1.8" />
      <path d="M18 11c2.2 0 3.6 3.8 3.6 7v7h-7.2v-7c0-3.2 1.4-7 3.6-7z" fill="#f1f4f8" stroke="#181c20" strokeWidth="1.6" />
      <path d="M18 11c1.3 0 2.5 1.8 3.1 4h-6.2c.6-2.2 1.8-4 3.1-4z" fill="#e04343" />
    </svg>
  );
}

function RadiumLabIcon() {
  return (
    <svg viewBox="0 0 36 34" className="h-8 w-9 shrink-0" aria-hidden="true">
      <ellipse cx="18" cy="27" rx="14" ry="5" fill="#7c8794" stroke="#181c20" strokeWidth="1.8" />
      <path d="M21 6h7l1.8 18h-10.6z" fill="#9ea8b6" stroke="#181c20" strokeWidth="1.8" />
      <path d="M22.2 6h4.6l.6 4h-5.8z" fill="#63db6e" />
      <path d="M8 22c0-7 3.2-11 6.5-11s6.5 4 6.5 11v4H8v-4z" fill="#f4e6a6" stroke="#181c20" strokeWidth="1.8" />
      <rect x="18" y="19" width="12" height="9" rx="1.5" fill="#5e7f91" stroke="#181c20" strokeWidth="1.8" />
      <circle cx="24" cy="23.5" r="2.2" fill="#90f095" />
    </svg>
  );
}

function DroneWorkshopIcon() {
  return (
    <svg viewBox="0 0 36 32" className="h-8 w-9 shrink-0" aria-hidden="true">
      {/* Hangar / workshop building */}
      <path d="M4 27V14l7-5 7 5v13H4z" fill="#6b7468" stroke="#181c20" strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="7" y="18" width="8" height="9" fill="#2c3238" stroke="#181c20" strokeWidth="1.2" />
      {/* Realistic quadcopter drone silhouette */}
      <line x1="20" y1="11" x2="32" y2="11" stroke="#181c20" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="23.5" y="9" width="5" height="4" rx="1" fill="#8b9a72" stroke="#181c20" strokeWidth="1.2" />
      <line x1="17.5" y1="8.2" x2="22.5" y2="8.2" stroke="#d5dde6" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="29.5" y1="8.2" x2="34.5" y2="8.2" stroke="#d5dde6" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="20" y1="10.8" x2="20" y2="8.4" stroke="#181c20" strokeWidth="1.4" />
      <line x1="32" y1="10.8" x2="32" y2="8.4" stroke="#181c20" strokeWidth="1.4" />
    </svg>
  );
}

function DroneLauncherIcon() {
  return (
    <svg viewBox="0 0 36 32" className="h-8 w-9 shrink-0" aria-hidden="true">
      {/* Field pad base */}
      <path d="M3 27h30l-2-4H5l-2 4z" fill="#5e646e" stroke="#181c20" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Catapult rail */}
      <line x1="7" y1="23" x2="29" y2="9" stroke="#181c20" strokeWidth="4.4" strokeLinecap="round" />
      <line x1="7" y1="23" x2="29" y2="9" stroke="#9aa391" strokeWidth="2.0" strokeLinecap="round" />
      {/* Support strut */}
      <line x1="18" y1="23" x2="21" y2="14" stroke="#181c20" strokeWidth="2.4" strokeLinecap="round" />
      {/* Fixed-wing strike drone on rail */}
      <g transform="rotate(-33 21 12)">
        <polygon points="15,12 27,10.5 29.5,12 27,13.5" fill="#708057" stroke="#181c20" strokeWidth="1.2" />
        <polygon points="18,12 22,5.5 24,5.5 22,12" fill="#8fa171" stroke="#181c20" strokeWidth="1.0" />
      </g>
    </svg>
  );
}

function FlaskIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
      <path
        d="M9 3h6M10 3v6.2L5.2 18A2.2 2.2 0 0 0 7.1 21h9.8a2.2 2.2 0 0 0 1.9-3L14 9.2V3"
        fill="#eff6ff"
        stroke="#181c20"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M7.6 15h8.8l2 3.6c.4.8-.1 1.6-1 1.6H6.6c-.9 0-1.4-.8-1-1.6L7.6 15z" fill="#38bdf8" />
    </svg>
  );
}

export function TileProjectsModal({
  tileKey,
  tileLabel,
  ownerName,
  isOwnTile,
  economy,
  language,
  soundEnabled,
  onBuildProject,
  onLaunchMissile,
  onOpenTechBranch,
  onClose,
}: TileProjectsModalProps) {
  const uk = language === 'uk';
  const completed = new Set(economy.completedTechs);
  const state: TileProjectState = economy.tileProjects[tileKey] ?? {
    bunkers: 0,
    missiles: 0,
    radiumLab: 0,
    droneWorkshop: 0,
    droneLauncher: 0,
  };

  // Determine unlocked tiers
  const maxBunker = completed.has('ind_bunker_3')
    ? 3
    : completed.has('ind_bunker_2')
      ? 2
      : completed.has('ind_bunker_1')
        ? 1
        : 0;

  const maxMissile = completed.has('air_msl_3')
    ? 3
    : completed.has('air_msl_2')
      ? 2
      : completed.has('air_msl_1')
        ? 1
        : 0;

  // Radium Lab requires Industry II ('ind_fact_2')
  const radiumUnlocked = completed.has('ind_fact_2');
  const maxDroneWorkshop = getDroneWorkshopTechLevel(economy.completedTechs);
  const maxDroneLauncher = getDroneLauncherTechLevel(economy.completedTechs);
  const currentWorkshop = state.droneWorkshop ?? 0;
  const currentLauncher = state.droneLauncher ?? 0;

  const rows: Array<{
    key: 'bunkers' | 'missiles' | 'radiumLab' | 'droneWorkshop' | 'droneLauncher';
    name: string;
    icon: ReactNode;
    current: number;
    maxTotal: number;
    unlockedLevel: number;
    nextCost: number | null;
    techBranch: ResearchBranch;
    reqHint: string;
  }> = [
    {
      key: 'bunkers',
      name:
        state.bunkers > 0
          ? uk
            ? `Бункери (+${state.bunkers >= 3 ? 65 : state.bunkers === 2 ? 40 : 20}%)`
            : `Bunkers (+${state.bunkers >= 3 ? 65 : state.bunkers === 2 ? 40 : 20}%)`
          : uk
            ? 'Бункери'
            : 'Bunkers',
      icon: <BunkerIcon />,
      current: state.bunkers,
      maxTotal: 3,
      unlockedLevel: maxBunker,
      nextCost: state.bunkers < 3 ? TILE_PROJECT_COSTS.bunkers[state.bunkers] : null,
      techBranch: 'industry',
      reqHint: uk
        ? 'Індустрія → Бункери (Рів.1: +20%, Рів.2: +40%, Рів.3: +65% захисту)'
        : 'Industry → Bunkers (Lv.1: +20%, Lv.2: +40%, Lv.3: +65% defense)',
    },
    {
      key: 'missiles',
      name:
        state.missiles > 0
          ? uk
            ? `Пускова установка (Рів. ${state.missiles})`
            : `Missile Launcher (Lv. ${state.missiles})`
          : uk
            ? 'Балістична пускова установка'
            : 'Ballistic Missile Launcher',
      icon: <MissileSiloIcon />,
      current: state.missiles,
      maxTotal: 3,
      unlockedLevel: maxMissile,
      nextCost: state.missiles < 3 ? TILE_PROJECT_COSTS.missiles[state.missiles] : null,
      techBranch: 'airforce',
      reqHint: uk
        ? 'Авіація → ППО II → Ракети (сувора прив’язка рівня установки до рівня ракети)'
        : 'Air Force → Anti-Air II → Missiles (strict launcher-to-missile tier match)',
    },
    {
      key: 'radiumLab',
      name: uk ? 'Ядерний реактор / Радій' : 'Nuclear Reactor / Radium',
      icon: <RadiumLabIcon />,
      current: state.radiumLab,
      maxTotal: 1,
      unlockedLevel: radiumUnlocked ? 1 : 0,
      nextCost: state.radiumLab < 1 ? TILE_PROJECT_COSTS.radiumLab : null,
      techBranch: 'industry',
      reqHint: uk
        ? 'Потрібен 2 рівень заводів · утримання -$450/д'
        : 'Requires Industry Lv.2 · upkeep -$450/d',
    },
    {
      key: 'droneWorkshop',
      name: uk ? 'Цех для дронів' : 'Drone Workshop',
      icon: <DroneWorkshopIcon />,
      current: currentWorkshop,
      maxTotal: 3,
      unlockedLevel: maxDroneWorkshop,
      nextCost:
        currentWorkshop < 3 ? TILE_PROJECT_COSTS.droneWorkshop[currentWorkshop] : null,
      techBranch: 'airforce',
      reqHint: uk
        ? 'Авіація → Цехи дронів (мін. 5 заводів)'
        : 'Air Force → Drone Workshops (min. 5 factories)',
    },
    {
      key: 'droneLauncher',
      name: uk ? 'Пускова установка дронів' : 'Drone Launcher',
      icon: <DroneLauncherIcon />,
      current: currentLauncher,
      maxTotal: 3,
      unlockedLevel: maxDroneLauncher,
      nextCost:
        currentLauncher < 3 ? TILE_PROJECT_COSTS.droneLauncher[currentLauncher] : null,
      techBranch: 'airforce',
      reqHint: uk
        ? 'Авіація → Пускові установки'
        : 'Air Force → Drone Launchers',
    },
  ];

  return (
    <div
      role="dialog"
      aria-label={uk ? 'Проєкти клітини' : 'Tile Projects'}
      className="panel-enter fixed right-[66px] bottom-4 z-30 max-h-[calc(100vh-100px)] w-[calc(100vw-82px)] max-w-[358px] overflow-y-auto rounded-[22px] border-[3px] border-[#161c24] bg-[#4b5463]/92 p-4 shadow-[0_22px_50px_rgba(0,0,0,0.62)] sm:right-[74px]"
    >
      {/* Header matching attached screenshot */}
      <div className="relative mb-3 text-center">
        <h2
          className="font-display text-[32px] leading-none font-bold tracking-[0.02em] text-white"
          style={{
            textShadow:
              '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 5px 12px rgba(0,0,0,0.6)',
          }}
        >
          {uk ? 'Проєкти клітини' : 'Tile Projects'}
        </h2>
        <div className="mt-1 text-[11px] font-bold tracking-[0.03em] text-white/80">
          {ownerName} · {tileLabel}
        </div>
        <button
          type="button"
          onClick={() => {
            playSubtleClick(soundEnabled);
            onClose();
          }}
          aria-label="Close"
          className="absolute top-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#161c24] bg-[#8d4343] text-white hover:bg-[#a64f4f]"
        >
          <X className="h-4 w-4 stroke-[2.8]" />
        </button>
      </div>

      {/* 3 Project Rows matching reference screenshot */}
      <div className="space-y-2.5">
        {rows.map((row) => {
          const isMaxed = row.current >= row.maxTotal;
          const canBuildTier = row.current < row.unlockedLevel;
          const affordable =
            isOwnTile && canBuildTier && row.nextCost !== null && economy.treasury >= row.nextCost;

          return (
            <div key={row.key} className="grid grid-cols-[1fr_1fr] gap-2.5">
              {/* Left Progress Pill */}
              <div
                className="flex min-h-[54px] items-center justify-between gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#66707f] to-[#4e5766] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_3px_6px_rgba(0,0,0,0.35)]"
                title={`${row.name} — ${row.reqHint}`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {row.icon}
                  <span className="truncate text-[10px] leading-tight font-bold text-white/90">
                    {row.name}
                  </span>
                </div>
                <span
                  className="font-display text-[22px] leading-none font-bold text-white tabular-nums"
                  style={{ textShadow: OUTLINE }}
                >
                  {row.current}/{row.maxTotal}
                </span>
              </div>

              {/* Right Action Pill: Tech [flask] OR Build [cost] */}
              {isMaxed ? (
                <div className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-[#78df82] bg-[#3f5944] px-3 text-base font-bold text-[#9bf5a2] shadow">
                  {row.key === 'radiumLab' ? (
                    <>
                      <Radiation className="h-4 w-4" />
                      <span>{uk ? 'Активно' : 'Active'}</span>
                    </>
                  ) : (
                    <span>{uk ? 'Максимум' : 'Max'}</span>
                  )}
                </div>
              ) : !canBuildTier ? (
                <button
                  type="button"
                  title={row.reqHint}
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onOpenTechBranch(row.techBranch);
                  }}
                  className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#7a8494] to-[#5e6878] px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_6px_rgba(0,0,0,0.38)] transition-all hover:brightness-110 active:translate-y-px"
                >
                  <span
                    className="font-display text-[24px] leading-none font-bold text-white"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Тех' : 'Tech'}
                  </span>
                  <FlaskIcon />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onBuildProject(tileKey, row.key);
                  }}
                  className="flex min-h-[54px] cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-[#161c24] bg-gradient-to-b from-[#6fa361] to-[#4b7540] px-2 text-white shadow hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span
                    className="font-display text-[17px] leading-none font-bold"
                    style={{ textShadow: OUTLINE }}
                  >
                    {isOwnTile
                      ? uk
                        ? 'Побудувати'
                        : 'Build'
                      : uk
                        ? 'Чужа земля'
                        : 'Foreign'}
                  </span>
                  {row.nextCost !== null && isOwnTile && (
                    <span className="mt-0.5 font-mono text-[11px] font-bold text-[#ffe169]">
                      {formatCompact(row.nextCost)} 🪙
                    </span>
                  )}
                </button>
              )}
              {row.key === 'missiles' && isOwnTile && state.missiles >= 1 && onLaunchMissile && (() => {
                const tier = Math.min(3, Math.max(1, state.missiles)) as MissileTier;
                const spec = MISSILE_SPECS[tier];
                const readyCount = Math.floor(economy.missileStockByTier?.[tier] ?? 0);
                return (
                  <button
                    type="button"
                    disabled={readyCount < 1}
                    title={
                      uk
                        ? `Запускає ТІЛЬКИ ракети ${tier}-го рівня · Дальність: ${spec.rangeKm} км · Точковий удар по 1 квадрату: -${spec.centerDmgPct}% HP (мін. 5 HP)`
                        : `Fires ONLY Tier ${tier} missiles · Range: ${spec.rangeKm} km · Single-hex strike: -${spec.centerDmgPct}% HP (min 5 HP)`
                    }
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      onLaunchMissile(tileKey, tier);
                    }}
                    className="col-span-2 flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#b8444a] to-[#7d292d] px-3 py-1.5 text-left text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <Rocket className="h-4 w-4 shrink-0 text-[#ffe082]" />
                      {uk
                        ? `Запустити ракету Рів. ${tier}`
                        : `Launch Tier ${tier} Missile`}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#ffe6a3] tabular-nums">
                      {readyCount} шт. · {spec.rangeKm} км
                    </span>
                  </button>
                );
              })()}
            </div>
          );
        })}
      </div>

      {/* Radium status / subtle footer hint */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-[10px] border border-white/12 bg-[#363d48]/75 px-3 py-1.5 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 text-[#9bf5a2]">
          <Radiation className="h-3.5 w-3.5" />
          {uk ? 'Право на радій' : 'Radium Access'}:
        </span>
        <span className={economy.hasRadiumAccess ? 'text-[#8ef096]' : 'text-white/65'}>
          {economy.hasRadiumAccess
            ? uk
              ? `Відкрито (${Math.floor(economy.radium)})`
              : `Unlocked (${Math.floor(economy.radium)})`
            : uk
              ? 'Потрібна лабораторія радію'
              : 'Build Radium Lab'}
        </span>
      </div>
    </div>
  );
}
