import { Anchor, ArrowDownToLine, ArrowUpFromLine, Crosshair, Shield, Ship, Users, X } from 'lucide-react';
import type { Language } from '../data/content';
import { NAVAL_CLASS_LABELS } from '../data/strategyData';
import {
  getSquadronDivisionCapacity,
  type NavalSquadron,
} from '../map/navalSystem';
import { playSubtleClick } from '../utils/sound';

interface NavalSquadronInspectorProps {
  squadron: NavalSquadron;
  countryName: string;
  isPlayerOwned: boolean;
  canEmbarkCount?: number;
  embarkBlockedReason?: string | null;
  canDisembark?: boolean;
  canDockPort?: boolean;
  dockPortName?: string | null;
  inNavalCombat?: boolean;
  language: Language;
  soundEnabled: boolean;
  onEmbark?: (squadronId: string) => void;
  onDisembark?: (squadronId: string) => void;
  onDockInPort?: (squadronId: string) => void;
  onClose: () => void;
}

export function NavalSquadronInspector({
  squadron,
  countryName,
  isPlayerOwned,
  canEmbarkCount = 0,
  embarkBlockedReason = null,
  canDisembark = false,
  canDockPort = false,
  dockPortName = null,
  inNavalCombat = false,
  language,
  soundEnabled,
  onEmbark,
  onDisembark,
  onDockInPort,
  onClose,
}: NavalSquadronInspectorProps) {
  const uk = language === 'uk';
  const hasBattleship = squadron.ships.some((s) => s.canShoreBombard && s.hp > 0);
  const totalHp = squadron.ships.reduce((sum, s) => sum + s.hp, 0);
  const totalMaxHp = squadron.ships.reduce((sum, s) => sum + s.maxHp, 0);
  const capacity = getSquadronDivisionCapacity(squadron);
  const carriedCount = squadron.embarkedDivisionIds?.length ?? 0;

  return (
    <div
      role="dialog"
      aria-label={uk ? 'Склад ескадри' : 'Naval Squadron Composition'}
      className="panel-enter fixed bottom-20 left-1/2 z-40 w-[calc(100vw-28px)] max-w-[390px] -translate-x-1/2 rounded-[18px] border-[3px] border-[#161c24] bg-[#2a3442]/95 p-3.5 text-white shadow-[0_22px_50px_rgba(0,0,0,0.68)] backdrop-blur-sm"
    >
      <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-white/15 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#161c24]"
              style={{ backgroundColor: squadron.countryColor }}
            >
              <Anchor className="h-4 w-4 text-white drop-shadow" />
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-base font-bold leading-tight text-white">
                {uk ? 'Морська ескадра' : 'Naval Squadron'} · {countryName}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/75">
                <span>
                  {uk
                    ? `Кораблів: ${squadron.ships.length} · HP: ${totalHp}/${totalMaxHp}`
                    : `Ships: ${squadron.ships.length} · HP: ${totalHp}/${totalMaxHp}`}
                </span>
                {capacity > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#1d2b3b] px-1.5 py-[1px] font-mono text-[10px] font-bold text-[#8cc8ff]">
                    <Users className="h-3 w-3" />
                    {carriedCount}/{capacity} {uk ? 'див.' : 'div'}
                  </span>
                )}
                {inNavalCombat && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#6b1d1d] px-1.5 py-[1px] font-mono text-[10px] font-bold text-[#fecaca]">
                    {uk ? '⚔ У БОЮ' : '⚔ IN BATTLE'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playSubtleClick(soundEnabled);
            onClose();
          }}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#161c24] bg-[#5c3636] text-white hover:bg-[#7d4444]"
          aria-label={uk ? 'Закрити' : 'Close'}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Individual Ship List with Type & HP */}
      <div className="max-h-[210px] space-y-1.5 overflow-y-auto pr-1 [scrollbar-color:#1c232d_transparent] [scrollbar-width:thin]">
        {squadron.ships.map((ship, idx) => {
          const meta = NAVAL_CLASS_LABELS[ship.navalClass];
          const pct = Math.max(0, Math.min(100, Math.round((ship.hp / Math.max(1, ship.maxHp)) * 100)));
          return (
            <div
              key={`${ship.id}-${idx}`}
              className="rounded-[10px] border border-[#161c24] bg-[#364252] px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Ship className="h-3.5 w-3.5 shrink-0" style={{ color: meta.color }} />
                  <span className="truncate">{ship.name[language]}</span>
                </div>
                <span
                  className="shrink-0 rounded px-1.5 py-[1px] font-mono text-[9.5px] font-bold text-[#141820]"
                  style={{ backgroundColor: meta.color }}
                >
                  {uk ? meta.shortUk : meta.shortEn}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-white/80">
                <span>
                  {meta[language]}
                  {ship.divisionCapacity > 0
                    ? ` · ${uk ? `десант ${ship.divisionCapacity}` : `cap ${ship.divisionCapacity}`}`
                    : ''}
                  {ship.canShoreBombard ? ' · 🎯' : ''}
                </span>
                <span className="font-mono text-[#9bf5a2]">
                  HP {ship.hp}/{ship.maxHp}
                </span>
              </div>

              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full border border-[#141a22] bg-[#1e2630]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: pct > 60 ? '#4ade80' : pct > 30 ? '#facc15' : '#f87171',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Amphibious Transport & Battleship Landing Controls */}
      {isPlayerOwned && (capacity > 0 || canDockPort) && (
        <div className="mt-2.5 space-y-2">
          {capacity > 0 && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={carriedCount >= capacity || canEmbarkCount <= 0 || !onEmbark}
                title={embarkBlockedReason ?? undefined}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onEmbark?.(squadron.id);
                }}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[9px] border-2 px-2 text-[11px] font-bold ${
                  carriedCount < capacity && canEmbarkCount > 0 && onEmbark
                    ? 'cursor-pointer border-[#3b82f6] bg-gradient-to-b from-[#2f66ad] to-[#1e467a] text-white hover:brightness-110'
                    : 'cursor-not-allowed border-[#161c24] bg-[#2a313b] text-white/45'
                }`}
              >
                <ArrowUpFromLine className="h-3.5 w-3.5" />
                <span>{uk ? 'Завантажити' : 'Embark Div'}</span>
              </button>

              <button
                type="button"
                disabled={carriedCount <= 0 || !canDisembark || !onDisembark}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onDisembark?.(squadron.id);
                }}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-[9px] border-2 px-2 text-[11px] font-bold ${
                  carriedCount > 0 && canDisembark && onDisembark
                    ? 'cursor-pointer border-[#f59e0b] bg-gradient-to-b from-[#b87414] to-[#87530d] text-white hover:brightness-110'
                    : 'cursor-not-allowed border-[#161c24] bg-[#2a313b] text-white/45'
                }`}
              >
                <ArrowDownToLine className="h-3.5 w-3.5" />
                <span>{uk ? 'Висадити десант' : 'Disembark'}</span>
              </button>
            </div>
          )}

          {capacity > 0 && carriedCount < capacity && canEmbarkCount <= 0 && embarkBlockedReason && (
            <div className="rounded-[8px] border border-[#f59e0b]/35 bg-[#362b17]/80 px-2.5 py-1 text-[10px] font-semibold text-[#fde68a]">
              {embarkBlockedReason}
            </div>
          )}

          {canDockPort && onDockInPort && (
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onDockInPort(squadron.id);
              }}
              className="inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border-2 border-[#38bdf8] bg-gradient-to-b from-[#23678e] to-[#174663] px-2 text-[11px] font-bold text-white hover:brightness-110"
            >
              <Anchor className="h-3.5 w-3.5 text-[#bae6fd]" />
              <span>
                {dockPortName
                  ? uk
                    ? `Зайти в порт (${dockPortName})`
                    : `Dock in Port (${dockPortName})`
                  : uk
                    ? 'Зайти у власний порт'
                    : 'Dock in Own Port'}
              </span>
            </button>
          )}
        </div>
      )}

      {isPlayerOwned && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-[9px] border border-[#161c24] bg-[#1f2732] px-2.5 py-1.5 text-[10.5px] font-semibold text-white/80">
          {hasBattleship ? (
            <>
              <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" />
              <span>
                {uk
                  ? 'Лінкор активний: несе 1 див. та обстрілює берег до 3 гексів углиб! Висаджуйтеся в порти (білі крапки).'
                  : 'Battleship carries 1 div & bombards up to 3 hexes inland! Land on port cities (white dots) for supply.'}
              </span>
            </>
          ) : (
            <>
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
              <span>
                {uk
                  ? 'Клік по воді — рух · клік по своєму порту — захід у гавань. Посадка дивізії ТІЛЬКИ у власному/союзному порту! Бій стартує при ≥2 ворожих кораблях у радіусі.'
                  : 'Click water to sail · click an own port to dock. Boarding ONLY in own/allied port cities! Auto-battle starts when ≥2 enemy ships enter range.'}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
