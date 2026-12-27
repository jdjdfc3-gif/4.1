export interface PlayerProfile {
  playerId: string;
  nickname: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  streakDays: number;
  lastLoginDate: string;
  bestStreak: number;
}

export type StreakTierId = 'spark' | 'flame' | 'plasma' | 'epic' | 'legendary';

export interface StreakTierInfo {
  id: StreakTierId;
  minDays: number;
  maxDays: number | null;
  labelUk: string;
  labelEn: string;
  rangeLabel: string;
  accentHex: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  badgeTextClass: string;
  glowColor: string;
}

export const STREAK_TIERS: StreakTierInfo[] = [
  {
    id: 'spark',
    minDays: 1,
    maxDays: 2,
    labelUk: 'Іскра',
    labelEn: 'Spark',
    rangeLabel: '1–2',
    accentHex: '#ff9233',
    badgeBgClass: 'bg-[#ff9233]/12',
    badgeBorderClass: 'border-[#ff9233]/45',
    badgeTextClass: 'text-[#ffb266]',
    glowColor: 'rgba(255, 146, 51, 0.35)',
  },
  {
    id: 'flame',
    minDays: 3,
    maxDays: 6,
    labelUk: "Полум'я",
    labelEn: 'Flame',
    rangeLabel: '3–6',
    accentHex: '#ffb81c',
    badgeBgClass: 'bg-[#ffb81c]/14',
    badgeBorderClass: 'border-[#ffb81c]/55',
    badgeTextClass: 'text-[#ffd466]',
    glowColor: 'rgba(255, 184, 28, 0.42)',
  },
  {
    id: 'plasma',
    minDays: 7,
    maxDays: 13,
    labelUk: 'Гарячий плазмовий вогник',
    labelEn: 'Plasma Flame',
    rangeLabel: '7–13',
    accentHex: '#38bdf8',
    badgeBgClass: 'bg-[#38bdf8]/14',
    badgeBorderClass: 'border-[#38bdf8]/60',
    badgeTextClass: 'text-[#7dd3fc]',
    glowColor: 'rgba(56, 189, 248, 0.5)',
  },
  {
    id: 'epic',
    minDays: 14,
    maxDays: 29,
    labelUk: 'Епічний вогник',
    labelEn: 'Epic Flame',
    rangeLabel: '14–29',
    accentHex: '#c084fc',
    badgeBgClass: 'bg-[#a855f7]/16',
    badgeBorderClass: 'border-[#c084fc]/65',
    badgeTextClass: 'text-[#e9d5ff]',
    glowColor: 'rgba(192, 132, 252, 0.56)',
  },
  {
    id: 'legendary',
    minDays: 30,
    maxDays: null,
    labelUk: 'Легендарна серія командира',
    labelEn: 'Legendary Commander Streak',
    rangeLabel: '30+',
    accentHex: '#fbbf24',
    badgeBgClass: 'bg-gradient-to-r from-[#f59e0b]/20 via-[#ec4899]/20 to-[#38bdf8]/20',
    badgeBorderClass: 'border-[#fbbf24]/80',
    badgeTextClass: 'text-[#fde68a]',
    glowColor: 'rgba(251, 191, 36, 0.65)',
  },
];

interface ElectronProfileBridge {
  // New generic userData file bridge (`profile.json`)
  saveData?: (filename: string, data: unknown) => Promise<void> | void;
  loadData?: <T = unknown>(filename: string) => Promise<T | null> | T | null;
  // Legacy profile-specific bridge fallback
  readProfile?: () => Promise<Partial<PlayerProfile> | null> | Partial<PlayerProfile> | null;
  writeProfile?: (profile: PlayerProfile) => Promise<void> | void;
  getProfilePath?: () => Promise<string> | string;
}

declare global {
  interface Window {
    electronAPI?: ElectronProfileBridge;
    profileBridge?: ElectronProfileBridge;
  }
}

export const PROFILE_STORAGE_KEY = 'deeply-concerned-profile-v1';
export const PROFILE_FILE_NAME = 'profile.json';
export const NICKNAME_MIN_LEN = 3;
export const NICKNAME_MAX_LEN = 16;

type ProfileListener = (profile: PlayerProfile) => void;
const profileListeners = new Set<ProfileListener>();

export function subscribeProfile(listener: ProfileListener): () => void {
  profileListeners.add(listener);
  return () => {
    profileListeners.delete(listener);
  };
}

function notifyProfileListeners(profile: PlayerProfile): void {
  for (const listener of profileListeners) {
    listener(profile);
  }
}

function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `dc_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `dc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKeyUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const ms = Date.UTC(year, month - 1, day, 12, 0, 0);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

export function getCalendarDayDiff(fromDateKey: string, toDateKey: string): number | null {
  const fromMs = parseDateKeyUtcMs(fromDateKey);
  const toMs = parseDateKeyUtcMs(toDateKey);
  if (fromMs === null || toMs === null) return null;
  return Math.round((toMs - fromMs) / 86_400_000);
}

export function getStreakTier(streakDays: number): StreakTierInfo {
  const safeDays = Math.max(1, Math.floor(Number.isFinite(streakDays) ? streakDays : 1));
  if (safeDays >= 30) return STREAK_TIERS[4];
  if (safeDays >= 14) return STREAK_TIERS[3];
  if (safeDays >= 7) return STREAK_TIERS[2];
  if (safeDays >= 3) return STREAK_TIERS[1];
  return STREAK_TIERS[0];
}

export function formatStreakDaysUk(days: number): string {
  const abs = Math.abs(Math.floor(days));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${abs} днів поспіль`;
  if (mod10 === 1) return `${abs} день поспіль`;
  if (mod10 >= 2 && mod10 <= 4) return `${abs} дні поспіль`;
  return `${abs} днів поспіль`;
}

export function formatStreakDaysEn(days: number): string {
  const abs = Math.abs(Math.floor(days));
  return abs === 1 ? '1 day in a row' : `${abs} days in a row`;
}

export function getWinRate(wins: number, losses: number): number {
  const safeWins = Math.max(0, Math.floor(Number.isFinite(wins) ? wins : 0));
  const safeLosses = Math.max(0, Math.floor(Number.isFinite(losses) ? losses : 0));
  const total = safeWins + safeLosses;
  if (total === 0) return 0;
  return Math.round((safeWins / total) * 1000) / 10;
}

export function sanitizeNickname(raw: string): string {
  return raw.replace(/[\r\n\t<>]/g, '').replace(/\s+/g, ' ').trim();
}

export function validateNickname(
  raw: string
): { valid: boolean; value: string; errorUk?: string; errorEn?: string } {
  const cleaned = sanitizeNickname(raw);
  if (cleaned.length < NICKNAME_MIN_LEN) {
    return {
      valid: false,
      value: cleaned,
      errorUk: `Мінімум ${NICKNAME_MIN_LEN} символи`,
      errorEn: `Minimum ${NICKNAME_MIN_LEN} characters`,
    };
  }
  if (cleaned.length > NICKNAME_MAX_LEN) {
    return {
      valid: false,
      value: cleaned,
      errorUk: `Максимум ${NICKNAME_MAX_LEN} символів`,
      errorEn: `Maximum ${NICKNAME_MAX_LEN} characters`,
    };
  }
  return { valid: true, value: cleaned };
}

function getElectronBridge(): ElectronProfileBridge | null {
  if (typeof window === 'undefined') return null;
  return window.electronAPI ?? window.profileBridge ?? null;
}

function toNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function normalizeProfile(raw: Partial<PlayerProfile> | null | undefined): PlayerProfile {
  const validNick =
    typeof raw?.nickname === 'string' && sanitizeNickname(raw.nickname).length >= NICKNAME_MIN_LEN
      ? sanitizeNickname(raw.nickname).slice(0, NICKNAME_MAX_LEN)
      : '';
  const wins = toNonNegativeInt(raw?.wins, 0);
  const losses = toNonNegativeInt(raw?.losses, 0);
  const rawGamesPlayed = toNonNegativeInt(raw?.gamesPlayed, 0);
  const rawStreakDays = toNonNegativeInt(raw?.streakDays, 0);
  const lastLoginDate =
    typeof raw?.lastLoginDate === 'string' && parseDateKeyUtcMs(raw.lastLoginDate) !== null
      ? raw.lastLoginDate.trim()
      : '';
  const streakDays = lastLoginDate ? Math.max(1, rawStreakDays) : Math.max(0, rawStreakDays);
  const bestStreak = Math.max(toNonNegativeInt(raw?.bestStreak, 0), streakDays);

  return {
    playerId:
      typeof raw?.playerId === 'string' && raw.playerId.trim().length > 0
        ? raw.playerId.trim()
        : generatePlayerId(),
    nickname: validNick,
    gamesPlayed: Math.max(rawGamesPlayed, wins + losses),
    wins,
    losses,
    streakDays,
    lastLoginDate,
    bestStreak,
  };
}

/**
 * Evaluates and updates the daily login streak based on local calendar date (`YYYY-MM-DD`).
 */
export function applyDailyStreak(
  rawProfile: PlayerProfile,
  todayKey: string = getTodayDateKey()
): { profile: PlayerProfile; changed: boolean } {
  const profile = normalizeProfile(rawProfile);

  if (!profile.lastLoginDate) {
    const nextStreak = Math.max(1, profile.streakDays);
    return {
      profile: {
        ...profile,
        streakDays: nextStreak,
        lastLoginDate: todayKey,
        bestStreak: Math.max(profile.bestStreak, nextStreak),
      },
      changed: true,
    };
  }

  const diffDays = getCalendarDayDiff(profile.lastLoginDate, todayKey);
  if (diffDays === null) {
    return {
      profile: {
        ...profile,
        streakDays: 1,
        lastLoginDate: todayKey,
        bestStreak: Math.max(profile.bestStreak, 1),
      },
      changed: true,
    };
  }

  // Already logged in today (or local clock shifted backward) — keep current streak untouched.
  if (diffDays <= 0) {
    const ensuredBest = Math.max(profile.bestStreak, profile.streakDays);
    if (ensuredBest !== profile.bestStreak) {
      return { profile: { ...profile, bestStreak: ensuredBest }, changed: true };
    }
    return { profile, changed: false };
  }

  // Consecutive day!
  if (diffDays === 1) {
    const nextStreak = Math.max(1, profile.streakDays) + 1;
    return {
      profile: {
        ...profile,
        streakDays: nextStreak,
        lastLoginDate: todayKey,
        bestStreak: Math.max(profile.bestStreak, nextStreak),
      },
      changed: true,
    };
  }

  // Missed more than 1 day — reset streak to 1 while preserving bestStreak record.
  return {
    profile: {
      ...profile,
      streakDays: 1,
      lastLoginDate: todayKey,
      bestStreak: Math.max(profile.bestStreak, 1),
    },
    changed: true,
  };
}

function readLocalStorageRaw(): Partial<PlayerProfile> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PlayerProfile>;
  } catch {
    return null;
  }
}

function writeLocalStorage(profile: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors
  }
}

async function readElectronProfile(): Promise<Partial<PlayerProfile> | null> {
  const bridge = getElectronBridge();
  if (!bridge) return null;
  try {
    if (bridge.loadData) {
      const data = await bridge.loadData<Partial<PlayerProfile>>(PROFILE_FILE_NAME);
      if (data && typeof data === 'object') return data;
    }
  } catch {
    // Try legacy readProfile fallback below
  }
  try {
    if (bridge.readProfile) {
      const data = await bridge.readProfile();
      if (data && typeof data === 'object') return data;
    }
  } catch {
    // Fall back to localStorage
  }
  return null;
}

async function writeElectronProfile(profile: PlayerProfile): Promise<void> {
  const bridge = getElectronBridge();
  if (!bridge) return;
  if (bridge.saveData) {
    try {
      await bridge.saveData(PROFILE_FILE_NAME, profile);
      return;
    } catch {
      // Fall back to legacy writeProfile if available
    }
  }
  if (bridge.writeProfile) {
    try {
      await bridge.writeProfile(profile);
    } catch {
      // Keep localStorage copy even if IPC write fails
    }
  }
}

/**
 * Loads profile synchronously from localStorage for instant initial render
 * (with current daily streak calculated so UI never flashes stale data).
 */
export function loadProfileSync(): PlayerProfile {
  if (typeof window === 'undefined') {
    return normalizeProfile(null);
  }
  const normalized = normalizeProfile(readLocalStorageRaw());
  return applyDailyStreak(normalized).profile;
}

/**
 * Loads profile from Electron userData (`profile.json`) when available,
 * updates daily login streak for today (`YYYY-MM-DD`), and persists updates.
 */
export async function loadProfile(): Promise<PlayerProfile> {
  const electronData = await readElectronProfile();
  const base = normalizeProfile(electronData ?? readLocalStorageRaw());
  const { profile: updated, changed } = applyDailyStreak(base);

  if (electronData || changed) {
    writeLocalStorage(updated);
  }
  if (changed) {
    await writeElectronProfile(updated);
  }
  notifyProfileListeners(updated);
  return updated;
}

/**
 * Persists profile to Electron userData (`profile.json`) via `window.electronAPI.saveData`
 * and mirrors to `localStorage` for browser preview / reliability.
 */
export async function saveProfile(profile: PlayerProfile): Promise<PlayerProfile> {
  const normalized = normalizeProfile(profile);
  if (typeof window !== 'undefined') {
    writeLocalStorage(normalized);
    await writeElectronProfile(normalized);
  }
  notifyProfileListeners(normalized);
  return normalized;
}

export async function updateProfileNickname(
  current: PlayerProfile,
  rawNickname: string
): Promise<PlayerProfile> {
  const check = validateNickname(rawNickname);
  if (!check.valid) {
    throw new Error(check.errorEn ?? 'Invalid nickname');
  }
  return saveProfile({
    ...current,
    nickname: check.value,
  });
}

export async function incrementGamesPlayed(current: PlayerProfile): Promise<PlayerProfile> {
  return saveProfile({
    ...current,
    gamesPlayed: current.gamesPlayed + 1,
  });
}

/**
 * Records a player victory (e.g. forced capitulation of enemy capital)
 * and immediately persists `profile.json`.
 */
export async function recordGameWin(current?: PlayerProfile): Promise<PlayerProfile> {
  const base = normalizeProfile(current ?? readLocalStorageRaw());
  const nextWins = base.wins + 1;
  return saveProfile({
    ...base,
    wins: nextWins,
    gamesPlayed: Math.max(base.gamesPlayed, nextWins + base.losses),
  });
}

/**
 * Records a player defeat / capitulation and immediately persists `profile.json`.
 */
export async function recordGameLoss(current?: PlayerProfile): Promise<PlayerProfile> {
  const base = normalizeProfile(current ?? readLocalStorageRaw());
  const nextLosses = base.losses + 1;
  return saveProfile({
    ...base,
    losses: nextLosses,
    gamesPlayed: Math.max(base.gamesPlayed, base.wins + nextLosses),
  });
}

export function isProfileComplete(profile: PlayerProfile): boolean {
  return sanitizeNickname(profile.nickname).length >= NICKNAME_MIN_LEN;
}
