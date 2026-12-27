import {
  CheckCircle2,
  Coins,
  FlaskConical,
  Infinity as InfinityIcon,
  Landmark,
  ShieldCheck,
  Ship,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type { Language } from '../data/content';
import { playSubtleClick } from '../utils/sound';

interface AdminMenuModalProps {
  open: boolean;
  language: Language;
  soundEnabled: boolean;
  infiniteMoney: boolean;
  instantResearch: boolean;
  completedTechsCount: number;
  totalTechsCount: number;
  trainingQueueCount: number;
  shipQueueCount: number;
  onToggleInfiniteMoney: () => void;
  onToggleInstantResearch: () => void;
  onUnlockAllTechs: () => void;
  onAddManpower: () => void;
  onAddPoliticalPower: () => void;
  onFinishTrainingQueue: () => void;
  onFinishShipQueue: () => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.65)';

export function AdminMenuModal({
  open,
  language,
  soundEnabled,
  infiniteMoney,
  instantResearch,
  completedTechsCount,
  totalTechsCount,
  trainingQueueCount,
  shipQueueCount,
  onToggleInfiniteMoney,
  onToggleInstantResearch,
  onUnlockAllTechs,
  onAddManpower,
  onAddPoliticalPower,
  onFinishTrainingQueue,
  onFinishShipQueue,
  onClose,
}: AdminMenuModalProps) {
  if (!open) return null;
  const uk = language === 'uk';

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          playSubtleClick(soundEnabled);
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={uk ? 'Адмін-меню' : 'Admin Menu'}
        className="relative w-full max-w-[540px] overflow-hidden rounded-[20px] border-2 border-[#d4a84f] bg-gradient-to-b from-[#313946] via-[#262d38] to-[#1d222b] shadow-[0_22px_60px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,232,163,0.35)]"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b-2 border-[#161c24] bg-gradient-to-b from-[#4f4330] to-[#342c20] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] border-2 border-[#161c24] bg-[#d4a84f] text-[#1c160b] shadow">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <h2
                className="font-display text-2xl leading-none font-bold tracking-[0.03em] text-[#ffe27a]"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Адмін-меню' : 'Admin Menu'}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] font-bold tracking-wider text-white/70">
                CTRL + Q + 1
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onClose();
            }}
            aria-label={uk ? 'Закрити' : 'Close'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#161c24] bg-[#8d4343] text-white shadow hover:bg-[#a84f4f]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* Primary Cheats */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onToggleInfiniteMoney();
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-4 py-3 text-left transition-all ${
                infiniteMoney
                  ? 'border-[#7be884] bg-gradient-to-r from-[#2c4a34] to-[#233a2a] shadow-[inset_0_1px_0_rgba(155,245,162,0.25)]'
                  : 'border-[#161c24] bg-[#363f4d] hover:bg-[#404b5c]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border-2 border-[#161c24] ${
                    infiniteMoney ? 'bg-[#63d471] text-[#112415]' : 'bg-[#262d38] text-[#ffd45c]'
                  }`}
                >
                  {infiniteMoney ? <InfinityIcon className="h-5 w-5" /> : <Coins className="h-5 w-5" />}
                </span>
                <div>
                  <div
                    className="font-display text-lg leading-tight font-bold text-white"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Нескінченні гроші' : 'Infinite Money'}
                  </div>
                  <div className="text-xs font-medium text-white/75">
                    {uk
                      ? 'Казна завжди ∞, витрати не списують кошти'
                      : 'Treasury stays ∞ and purchases never deduct funds'}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-[8px] border border-[#161c24] px-2.5 py-1 font-mono text-xs font-bold ${
                  infiniteMoney ? 'bg-[#63d471] text-[#0e2011]' : 'bg-[#1f252e] text-white/70'
                }`}
              >
                {infiniteMoney ? (uk ? 'УВІМК' : 'ON') : uk ? 'ВИМК' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onToggleInstantResearch();
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-4 py-3 text-left transition-all ${
                instantResearch
                  ? 'border-[#6cd4ff] bg-gradient-to-r from-[#244357] to-[#1e3647] shadow-[inset_0_1px_0_rgba(124,216,255,0.25)]'
                  : 'border-[#161c24] bg-[#363f4d] hover:bg-[#404b5c]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border-2 border-[#161c24] ${
                    instantResearch ? 'bg-[#6cd4ff] text-[#0b2230]' : 'bg-[#262d38] text-[#79d7ff]'
                  }`}
                >
                  <FlaskConical className="h-5 w-5" />
                </span>
                <div>
                  <div
                    className="font-display text-lg leading-tight font-bold text-white"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Дослідження без кулдауна' : 'Instant Research (No Cooldown)'}
                  </div>
                  <div className="text-xs font-medium text-white/75">
                    {uk
                      ? 'Будь-яка технологія миттєво, без вимог і вартості'
                      : 'Research any tech instantly ignoring prerequisites and cost'}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-[8px] border border-[#161c24] px-2.5 py-1 font-mono text-xs font-bold ${
                  instantResearch ? 'bg-[#6cd4ff] text-[#0b2230]' : 'bg-[#1f252e] text-white/70'
                }`}
              >
                {instantResearch ? (uk ? 'УВІМК' : 'ON') : uk ? 'ВИМК' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Quick Actions */}
          <div className="border-t border-white/10 pt-3.5">
            <h3 className="mb-2.5 font-mono text-[11px] font-bold tracking-[0.1em] text-[#ffd45c] uppercase">
              {uk ? 'Швидкі дії' : 'Quick Actions'}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={completedTechsCount >= totalTechsCount}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onUnlockAllTechs();
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#465366] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#7be884]" />
                  {uk ? 'Відкрити всі техн.' : 'Unlock All Techs'}
                </span>
                <span className="font-mono text-[#ffe27a]">
                  {completedTechsCount}/{totalTechsCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onAddManpower();
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#465366] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110"
              >
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#ffc95e]" />
                  {uk ? 'Додати людей' : 'Add Manpower'}
                </span>
                <span className="font-mono text-[#8ef096]">+100k</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onAddPoliticalPower();
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#465366] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110"
              >
                <span className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-[#e6edf8]" />
                  {uk ? 'Політична влада' : 'Political Power'}
                </span>
                <span className="font-mono text-[#8ef096]">+500</span>
              </button>

              <button
                type="button"
                disabled={trainingQueueCount === 0}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onFinishTrainingQueue();
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#465366] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-[#ff9f7f]" />
                  {uk ? 'Завершити дивізії' : 'Finish Divisions'}
                </span>
                <span className="font-mono text-[#ffe27a]">{trainingQueueCount}</span>
              </button>

              <button
                type="button"
                disabled={shipQueueCount === 0}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onFinishShipQueue();
                }}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#465366] px-3 py-2.5 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
              >
                <span className="flex items-center gap-2">
                  <Ship className="h-4 w-4 text-[#7ccfff]" />
                  {uk ? 'Завершити будування кораблів' : 'Finish Ship Construction'}
                </span>
                <span className="font-mono text-[#ffe27a]">{shipQueueCount}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
