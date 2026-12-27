import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Pencil,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type { Language } from '../data/content';
import {
  NICKNAME_MAX_LEN,
  NICKNAME_MIN_LEN,
  STREAK_TIERS,
  formatStreakDaysEn,
  formatStreakDaysUk,
  getStreakTier,
  getWinRate,
  validateNickname,
  type PlayerProfile,
} from '../services/profileService';
import { playConfirmTone, playSubtleClick } from '../utils/sound';
import { StreakFlame } from './StreakFlame';

interface ProfileModalProps {
  open: boolean;
  required: boolean;
  profile: PlayerProfile;
  language: Language;
  soundEnabled: boolean;
  onSave: (nickname: string) => Promise<void> | void;
  onClose?: () => void;
}

export function ProfileModal({
  open,
  required,
  profile,
  language,
  soundEnabled,
  onSave,
  onClose,
}: ProfileModalProps) {
  const uk = language === 'uk';
  const [draft, setDraft] = useState(profile.nickname);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingNick, setEditingNick] = useState(required);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(profile.nickname);
      setError(null);
      setEditingNick(required || !profile.nickname.trim());
      setCopiedId(false);
    }
  }, [open, profile.nickname, required]);

  if (!open) return null;

  const check = validateNickname(draft);
  const totalFinished = profile.wins + profile.losses;
  const winRate = getWinRate(profile.wins, profile.losses);
  const winRateLabel = Number.isInteger(winRate) ? `${winRate}%` : `${winRate.toFixed(1)}%`;
  const winSharePct = totalFinished > 0 ? (profile.wins / totalFinished) * 100 : 0;
  const lossSharePct = totalFinished > 0 ? (profile.losses / totalFinished) * 100 : 0;
  const streakDays = Math.max(1, profile.streakDays || 1);
  const bestStreak = Math.max(streakDays, profile.bestStreak || 1);
  const tier = getStreakTier(streakDays);
  const currentTierIndex = STREAK_TIERS.findIndex((t) => t.id === tier.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!check.valid) {
      setError(uk ? check.errorUk ?? 'Некоректний нікнейм' : check.errorEn ?? 'Invalid nickname');
      return;
    }
    setSaving(true);
    try {
      await onSave(check.value);
      playConfirmTone(soundEnabled);
      setEditingNick(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : uk ? 'Помилка збереження' : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyId = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.playerId);
      }
      playSubtleClick(soundEnabled);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // Ignore clipboard permission errors inside restricted iframes
    }
  };

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#06090e]/82 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!required && onClose) {
          playSubtleClick(soundEnabled);
          onClose();
        }
      }}
    >
      <div
        className="panel-enter relative w-full max-w-[520px] overflow-hidden rounded-[18px] border border-[#c9a15a]/65 bg-gradient-to-b from-[#16202c] via-[#111822] to-[#0c1118] text-[#ece8df] shadow-[0_24px_70px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top brass accent line */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#c9a15a] to-transparent"
        />

        <div className="p-6">
          {/* Header: Commander Name, Edit Button & ID */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#c9a15a]/60 bg-[#c9a15a]/14 text-[#e5c27b] shadow-inner">
                <User className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-2xl font-bold tracking-wide text-[#f2eee5]">
                    {required
                      ? uk
                        ? 'Створення профілю'
                        : 'Create Commander'
                      : profile.nickname || (uk ? 'Командир' : 'Commander')}
                  </h2>
                  {!required && !editingNick && (
                    <button
                      type="button"
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        setDraft(profile.nickname);
                        setError(null);
                        setEditingNick(true);
                      }}
                      title={uk ? 'Редагувати нікнейм' : 'Edit nickname'}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#c9a15a]/35 bg-[#c9a15a]/10 text-[#e5c27b] transition-colors hover:border-[#c9a15a] hover:bg-[#c9a15a]/20"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-[#8f9caf]">
                    ID: <span className="text-[#c8d1de]">{profile.playerId}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-[#9aa6b6] transition-colors hover:bg-white/10 hover:text-white"
                    title={uk ? 'Копіювати ID' : 'Copy ID'}
                  >
                    {copiedId ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-[#3ee089]" />
                        <span className="text-[#3ee089]">{uk ? 'Скопійовано' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        <span>{uk ? 'Копія' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {!required && onClose && (
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onClose();
                }}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-[#b5c0ce] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Inline Nickname Editor (shown on first creation or when editing) */}
          {editingNick && (
            <form
              onSubmit={handleSubmit}
              className="mt-4 rounded-xl border border-[#c9a15a]/40 bg-[#0b1017]/90 p-3.5"
            >
              <label
                htmlFor="dc-nickname-input"
                className="mb-1.5 block text-[11px] font-bold tracking-[0.12em] text-[#c9a15a] uppercase"
              >
                {uk
                  ? `Нікнейм (${NICKNAME_MIN_LEN}–${NICKNAME_MAX_LEN} символів)`
                  : `Nickname (${NICKNAME_MIN_LEN}–${NICKNAME_MAX_LEN} chars)`}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="dc-nickname-input"
                  type="text"
                  autoFocus
                  maxLength={NICKNAME_MAX_LEN}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={uk ? 'Напр. CommanderUA' : 'e.g. Commander'}
                  className="min-w-0 flex-1 rounded-lg border border-[#303d4f] bg-[#101722] px-3 py-2 text-sm font-semibold text-white outline-none transition-colors focus:border-[#c9a15a]"
                />
                <div className="flex items-center justify-end gap-2">
                  {!required && (
                    <button
                      type="button"
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        setDraft(profile.nickname);
                        setError(null);
                        setEditingNick(false);
                      }}
                      className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-[#b8c3d1] hover:bg-white/10"
                    >
                      {uk ? 'Скасувати' : 'Cancel'}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!check.valid || saving}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c9a15a] px-4 py-2 text-xs font-bold tracking-wider text-[#0b0f14] uppercase shadow hover:bg-[#e0bb76] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>
                      {saving
                        ? uk
                          ? 'Збереження…'
                          : 'Saving…'
                        : required
                          ? uk
                            ? 'Створити'
                            : 'Create'
                          : uk
                            ? 'Зберегти'
                            : 'Save'}
                    </span>
                  </button>
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className={error ? 'font-semibold text-[#ff8787]' : 'text-[#8996a8]'}>
                  {error ??
                    (uk
                      ? 'Відображається в головному меню, грі та мультиплеєрі.'
                      : 'Displayed in the main menu, HUD, and multiplayer lobbies.')}
                </span>
                <span className="font-mono text-[#9aa6b6] tabular-nums">
                  {draft.trim().length}/{NICKNAME_MAX_LEN}
                </span>
              </div>
            </form>
          )}

          {/* Daily Streak Showcase */}
          <div
            className="mt-5 overflow-hidden rounded-2xl border p-4"
            style={{
              borderColor: `${tier.accentHex}55`,
              background: `radial-gradient(ellipse 85% 90% at 15% 50%, ${tier.glowColor.replace(/[\d.]+\)$/, '0.16)')} 0%, rgba(11,16,23,0.92) 68%)`,
            }}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#090d13]/75 shadow-inner">
                <StreakFlame days={streakDays} size="lg" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider uppercase ${tier.badgeBgClass} ${tier.badgeBorderClass} ${tier.badgeTextClass}`}
                  >
                    {uk ? tier.labelUk : tier.labelEn}
                  </span>
                </div>

                <div className="mt-1.5 font-display text-2xl font-bold tracking-wide text-[#f7f3eb] tabular-nums sm:text-[26px]">
                  {uk ? formatStreakDaysUk(streakDays) : formatStreakDaysEn(streakDays)}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#a5b2c2]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#e5c27b]">
                    <Trophy className="h-3.5 w-3.5" />
                    {uk ? `Рекорд серії: ${bestStreak} дн.` : `Best streak: ${bestStreak}d`}
                  </span>
                  {profile.lastLoginDate && (
                    <span className="font-mono text-[10.5px] text-[#7f8ea3]">
                      {uk ? `Візит: ${profile.lastLoginDate}` : `Last: ${profile.lastLoginDate}`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 5-Stage Evolution Strip */}
            <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-white/10 pt-3">
              {STREAK_TIERS.map((stage, idx) => {
                const active = idx === currentTierIndex;
                const unlocked = idx <= currentTierIndex;
                return (
                  <div
                    key={stage.id}
                    className={`flex flex-col items-center rounded-lg border px-1 py-1.5 text-center transition-all ${
                      active
                        ? `${stage.badgeBgClass} ${stage.badgeBorderClass}`
                        : unlocked
                          ? 'border-white/15 bg-white/[0.04]'
                          : 'border-white/5 bg-black/20 opacity-45'
                    }`}
                  >
                    <StreakFlame days={stage.minDays} size="xs" />
                    <span className="mt-1 font-mono text-[10px] font-bold text-[#e5eaf0] tabular-nums">
                      {stage.rangeLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Win Rate Bar */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#0b1017]/80 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold tracking-[0.12em] text-[#9aa6b6] uppercase">
                {uk ? 'Вінрейт (Win Rate)' : 'Win Rate'}
              </span>
              <span className="font-display text-2xl font-bold text-[#f2eee5] tabular-nums">
                {winRateLabel}
              </span>
            </div>

            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#1a2330] ring-1 ring-white/5">
              {totalFinished > 0 ? (
                <>
                  <div
                    className="h-full bg-gradient-to-r from-[#22c55e] to-[#4ade80] transition-all duration-500"
                    style={{ width: `${winSharePct}%` }}
                  />
                  <div
                    className="h-full bg-gradient-to-r from-[#ef4444] to-[#f87171] transition-all duration-500"
                    style={{ width: `${lossSharePct}%` }}
                  />
                </>
              ) : (
                <div className="h-full w-full bg-[#243040]" />
              )}
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-[#8593a6]">
              <span>
                {totalFinished === 0
                  ? uk
                    ? 'Завершених партій ще немає — перемагайте для статистики!'
                    : 'No finished campaigns yet — complete a war to track Win Rate.'
                  : uk
                    ? `Розрахунок: ${profile.wins} / ${totalFinished} завершених партій`
                    : `Formula: ${profile.wins} / ${totalFinished} completed matches`}
              </span>
              <span className="font-mono text-[#7c8a9d] tabular-nums">
                {totalFinished > 0 ? `${Math.round(winSharePct)}% / ${Math.round(lossSharePct)}%` : '0%'}
              </span>
            </div>
          </div>

          {/* Exact Wins / Losses / Total Games Cards */}
          <div className="mt-3.5 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/[0.08] p-3 text-center">
              <div className="text-[10.5px] font-bold tracking-[0.1em] text-[#86efac] uppercase">
                {uk ? 'Перемоги' : 'Wins'}
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[#3ee089] tabular-nums">
                {profile.wins}
              </div>
            </div>

            <div className="rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/[0.08] p-3 text-center">
              <div className="text-[10.5px] font-bold tracking-[0.1em] text-[#fca5a5] uppercase">
                {uk ? 'Поразки' : 'Losses'}
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[#ff6b6b] tabular-nums">
                {profile.losses}
              </div>
            </div>

            <div className="rounded-xl border border-[#c9a15a]/35 bg-[#c9a15a]/[0.07] p-3 text-center">
              <div className="text-[10.5px] font-bold tracking-[0.1em] text-[#e5c27b] uppercase">
                {uk ? 'Партій' : 'Matches'}
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[#f2eee5] tabular-nums">
                {totalFinished}
              </div>
            </div>
          </div>

          {/* Footer Meta */}
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-[#7f8ea3]">
            <span>
              {uk
                ? 'Дані збережено у userData/profile.json'
                : 'Stored locally in userData/profile.json'}
            </span>
            {profile.gamesPlayed > totalFinished && (
              <span className="font-mono tabular-nums">
                {uk ? `Запусків: ${profile.gamesPlayed}` : `Starts: ${profile.gamesPlayed}`}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
