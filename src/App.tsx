import { useCallback, useEffect, useState } from 'react';
import { Globe, Play, Settings, User } from 'lucide-react';
import { ArchiveLayer } from './components/ArchiveLayer';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { StreakFlame } from './components/StreakFlame';
import { MultiplayerLobbyModal } from './components/MultiplayerLobbyModal';
import { WorldMapView } from './components/WorldMapView';
import { UI_COPY, type GameSettings, type Language } from './data/content';
import {
  getStreakTier,
  incrementGamesPlayed,
  isProfileComplete,
  loadProfile,
  loadProfileSync,
  subscribeProfile,
  updateProfileNickname,
  type PlayerProfile,
} from './services/profileService';
import type { LobbyState, MultiplayerSession } from './services/multiplayerService';
import { playConfirmTone, playHoverTick, playSubtleClick } from './utils/sound';
import { musicEngine, type MusicMood } from './utils/music';

const STORAGE_KEY = 'deeply-concerned-settings-v1';
const MAP_BG_URL = '/src/assets/images/world_map_warroom_bg_1798235244186.jpg';

const DEFAULT_SETTINGS: GameSettings = {
  language: 'uk',
  showLayer2: true,
  archiveIntensity: 'standard',
  motionEnabled: true,
  soundEnabled: true,
  musicEnabled: true,
  musicVolume: 0.42,
  aiDifficulty: 'medium',
};

function loadInitialSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      language: parsed.language === 'en' ? 'en' : 'uk',
      showLayer2: typeof parsed.showLayer2 === 'boolean' ? parsed.showLayer2 : true,
      archiveIntensity:
        parsed.archiveIntensity === 'subtle' ||
        parsed.archiveIntensity === 'prominent' ||
        parsed.archiveIntensity === 'standard'
          ? parsed.archiveIntensity
          : 'standard',
      motionEnabled: typeof parsed.motionEnabled === 'boolean' ? parsed.motionEnabled : true,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : 0.42,
      aiDifficulty:
        parsed.aiDifficulty === 'weak' ||
        parsed.aiDifficulty === 'strong' ||
        parsed.aiDifficulty === 'medium'
          ? parsed.aiDifficulty
          : 'medium',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [screen, setScreen] = useState<'title' | 'map'>('title');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mapLoadError, setMapLoadError] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfileSync());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileRequired, setProfileRequired] = useState(false);
  const [mpLobbyOpen, setMpLobbyOpen] = useState(false);
  const [mpSession, setMpSession] = useState<MultiplayerSession | null>(null);
  const [mpLobbyState, setMpLobbyState] = useState<LobbyState | null>(null);
  const [gameMusicMood, setGameMusicMood] = useState<'peace' | 'war'>('peace');

  const copy = UI_COPY[settings.language];

  // Load player profile from Electron userData (`profile.json`) or localStorage fallback
  // and keep React state synced with recordGameWin() / recordGameLoss() updates.
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeProfile((updated) => {
      if (active) setProfile(updated);
    });
    void loadProfile().then((loaded) => {
      if (!active) return;
      setProfile(loaded);
      if (!isProfileComplete(loaded)) {
        setProfileRequired(true);
        setProfileModalOpen(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Wire lobby updates when a P2P session is created/joined on the main menu
  useEffect(() => {
    if (!mpSession || screen === 'map') return;
    mpSession.setCallbacks({
      onLobbyState: (st) => setMpLobbyState(st),
      onGameStart: (st) => {
        setMpLobbyState(st);
        setMpLobbyOpen(false);
        setProfile((curr) => {
          void incrementGamesPlayed(curr).then((updated) => setProfile(updated));
          return { ...curr, gamesPlayed: curr.gamesPlayed + 1 };
        });
        setScreen('map');
      },
      onDisconnect: () => {
        setMpSession(null);
        setMpLobbyState(null);
      },
    });
    setMpLobbyState(mpSession.getLobbyState());
  }, [mpSession, screen]);

  // Sync HTML lang attribute and persist settings
  useEffect(() => {
    document.documentElement.lang = settings.language;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Keep adaptive soundtrack synced with screen, war state, and audio settings
  useEffect(() => {
    const mood: MusicMood = screen === 'title' ? 'menu' : gameMusicMood;
    musicEngine.setState({
      enabled: settings.musicEnabled,
      volume: settings.musicVolume,
      mood,
    });
  }, [screen, gameMusicMood, settings.musicEnabled, settings.musicVolume]);

  // Smooth mouse parallax tracking for Layer 1 & Layer 2 on the title screen
  useEffect(() => {
    if (screen !== 'title' || !settings.motionEnabled) {
      setPointer({ x: 0, y: 0 });
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    let rafId = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setPointer({ x: nx, y: ny });
      });
    };

    const handleLeave = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setPointer({ x: 0, y: 0 });
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [screen, settings.motionEnabled]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleQuickLanguage = (language: Language) => {
    if (settings.language === language) return;
    playSubtleClick(settings.soundEnabled);
    updateSettings({ language });
  };

  const handleSaveNickname = async (nickname: string) => {
    const updated = await updateProfileNickname(profile, nickname);
    setProfile(updated);
    setProfileRequired(false);
    setProfileModalOpen(false);
  };

  const handleLeaveMultiplayer = () => {
    mpSession?.dispose();
    setMpSession(null);
    setMpLobbyState(null);
    setMpLobbyOpen(false);
  };

  const layer1Transform = settings.motionEnabled
    ? `translate3d(${(pointer.x * -10).toFixed(1)}px, ${(pointer.y * -8).toFixed(1)}px, 0) scale(1.06)`
    : 'scale(1.02)';

  if (screen === 'map') {
    return (
      <>
        <WorldMapView
          language={settings.language}
          soundEnabled={settings.soundEnabled}
          musicEnabled={settings.musicEnabled}
          aiDifficulty={settings.aiDifficulty}
          profile={profile}
          mpSession={mpSession}
          mpLobbyState={mpLobbyState}
          onOpenProfile={() => {
            setProfileRequired(false);
            setProfileModalOpen(true);
          }}
          onLeaveMultiplayer={handleLeaveMultiplayer}
          onLanguageChange={(language) => updateSettings({ language })}
          onToggleMusic={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
          onMusicMoodChange={setGameMusicMood}
          onOpenSettings={() => setSettingsOpen(true)}
          onBackToMenu={() => {
            handleLeaveMultiplayer();
            setGameMusicMood('peace');
            setScreen('title');
          }}
        />
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
        <ProfileModal
          open={profileModalOpen}
          required={profileRequired}
          profile={profile}
          language={settings.language}
          soundEnabled={settings.soundEnabled}
          onSave={handleSaveNickname}
          onClose={() => setProfileModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden bg-[#0b0f14] text-[#ece8df] ${
        settings.motionEnabled ? '' : 'motion-paused'
      }`}
    >
      {/* Layer 1: Stylized Modern War-Room World Map */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0b0f14]"
      >
        {/* CSS/SVG Fallback if image fails to load */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 70% at 50% 48%, #18212d 0%, #0e141c 58%, #070a0f 100%)',
          }}
        />
        {!mapLoadError ? (
          <img
            src={MAP_BG_URL}
            alt="Stylized geopolitical world map backdrop"
            referrerPolicy="no-referrer"
            onError={() => setMapLoadError(true)}
            style={{ transform: layer1Transform }}
            className="h-full w-full object-cover object-center opacity-90 transition-transform duration-500 ease-out will-change-transform"
          />
        ) : (
          <svg
            viewBox="0 0 1440 810"
            className="h-full w-full opacity-25"
            preserveAspectRatio="xMidYMid slice"
          >
            {Array.from({ length: 13 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 120}
                y1={0}
                x2={i * 120}
                y2={810}
                stroke="#c9a15a"
                strokeWidth="0.6"
                strokeOpacity="0.45"
              />
            ))}
            {Array.from({ length: 9 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1={0}
                y1={i * 100}
                x2={1440}
                y2={i * 100}
                stroke="#c9a15a"
                strokeWidth="0.6"
                strokeOpacity="0.45"
              />
            ))}
            <ellipse
              cx="720"
              cy="405"
              rx="420"
              ry="260"
              fill="none"
              stroke="#c9a15a"
              strokeWidth="0.8"
              strokeOpacity="0.4"
            />
          </svg>
        )}

        {/* Measured vignette & center contrast scrim for legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 42% at 50% 50%, rgba(9, 13, 18, 0.78) 0%, rgba(9, 13, 18, 0.42) 60%, rgba(6, 9, 13, 0.72) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070a0f]/65 via-transparent to-[#070a0f]/80" />

        {/* Subtle slow optical sweep line */}
        {settings.motionEnabled && (
          <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c9a15a]/35 to-transparent" />
        )}

        {/* Delicate archival film grain */}
        <div className="warroom-grain absolute inset-0 opacity-[0.045] mix-blend-overlay" />
      </div>

      {/* Subtle Outer Framing Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-3 z-20 border border-[#c9a15a]/12 sm:inset-5"
      />

      {/* Layer 2: Politician Quotes, International Organizations & Historical Years */}
      <ArchiveLayer
        language={settings.language}
        visible={settings.showLayer2}
        intensity={settings.archiveIntensity}
        motionEnabled={settings.motionEnabled}
        pointer={pointer}
      />

      {/* Top-Left Player Profile Badge with Evolving Daily Streak Flame */}
      {(() => {
        const streakDays = Math.max(1, profile.streakDays || 1);
        const streakTier = getStreakTier(streakDays);
        return (
          <button
            type="button"
            onClick={() => {
              playSubtleClick(settings.soundEnabled);
              setProfileRequired(false);
              setProfileModalOpen(true);
            }}
            className="fixed top-6 left-7 z-30 flex cursor-pointer items-center gap-2.5 rounded-full border border-[#c9a15a]/45 bg-[#0e141c]/86 py-1.5 pr-3.5 pl-2 text-left shadow-lg backdrop-blur-sm transition-all hover:border-[#c9a15a] hover:bg-[#17202b]/95 sm:top-8 sm:left-9"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#c9a15a]/55 bg-[#c9a15a]/15 text-[#e5c27b]">
              <User className="h-4 w-4" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-bold text-[#f2eee5]">
                {isProfileComplete(profile)
                  ? profile.nickname
                  : settings.language === 'uk'
                    ? 'Створити профіль'
                    : 'Set nickname'}
              </span>
              <span className="font-mono text-[10px] text-[#9aa6b6] tabular-nums">
                <span className="text-[#4ade80]">{profile.wins}W</span>
                {' · '}
                <span className="text-[#f87171]">{profile.losses}L</span>
              </span>
            </span>
            <span
              className={`ml-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${streakTier.badgeBgClass} ${streakTier.badgeBorderClass}`}
              title={settings.language === 'uk' ? streakTier.labelUk : streakTier.labelEn}
            >
              <StreakFlame days={streakDays} size="xs" />
              <span
                className={`font-mono text-[11px] font-bold tabular-nums ${streakTier.badgeTextClass}`}
              >
                {streakDays}
              </span>
            </span>
          </button>
        );
      })()}

      {/* Quick Top-Right Language Switcher */}
      <div className="fixed top-6 right-7 z-30 flex items-center gap-2 sm:top-8 sm:right-9">
        <button
          type="button"
          onClick={() => handleQuickLanguage('uk')}
          aria-pressed={settings.language === 'uk'}
          className={`min-h-[36px] cursor-pointer px-2 text-xs font-semibold tracking-[0.14em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
            settings.language === 'uk'
              ? 'text-[#e5c27b]'
              : 'text-[#98a3b3] hover:text-[#ece8df]'
          }`}
        >
          UA
        </button>
        <span aria-hidden="true" className="text-xs text-[#c9a15a]/35">
          /
        </span>
        <button
          type="button"
          onClick={() => handleQuickLanguage('en')}
          aria-pressed={settings.language === 'en'}
          className={`min-h-[36px] cursor-pointer px-2 text-xs font-semibold tracking-[0.14em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
            settings.language === 'en'
              ? 'text-[#e5c27b]'
              : 'text-[#98a3b3] hover:text-[#ece8df]'
          }`}
        >
          EN
        </button>
      </div>

      {/* Central Title Screen Focal Anchor */}
      <main className="relative z-30 flex min-h-screen w-full flex-col items-center justify-center px-6 py-20 text-center">
        <div className="flex max-w-2xl flex-col items-center">
          {/* Minimal Diplomatic Meridian Emblem */}
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="mb-5 h-10 w-10 text-[#c9a15a] opacity-90"
            fill="none"
          >
            <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="1.2" />
            <ellipse cx="24" cy="24" rx="9" ry="18" stroke="currentColor" strokeWidth="1" />
            <line x1="6" y1="24" x2="42" y2="24" stroke="currentColor" strokeWidth="1" />
            <line x1="9" y1="15.5" x2="39" y2="15.5" stroke="currentColor" strokeWidth="0.7" />
            <line x1="9" y1="32.5" x2="39" y2="32.5" stroke="currentColor" strokeWidth="0.7" />
            <circle cx="24" cy="24" r="2.2" fill="currentColor" />
          </svg>

          {/* Quiet Unboxed Era Kicker */}
          <p className="font-mono text-[11.5px] font-medium tracking-[0.22em] text-[#c9a15a] sm:text-xs">
            {copy.kicker}
          </p>

          {/* Game Title */}
          <h1 className="title-emboss mt-4 font-display text-[clamp(3rem,7.2vw,5.75rem)] leading-[0.94] font-semibold tracking-[0.07em] text-[#f2eee5] text-balance">
            DEEPLY CONCERNED
          </h1>

          {/* Symmetrical Brass Hairline Divider */}
          <div aria-hidden="true" className="my-5 flex w-full max-w-[300px] items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c9a15a]/70" />
            <span className="h-1.5 w-1.5 rotate-45 border border-[#c9a15a]/90" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#c9a15a]/70" />
          </div>

          {/* Tagline */}
          <p className="max-w-md text-[15px] leading-relaxed font-normal tracking-[0.02em] text-[#c8cfda] sm:text-base">
            {copy.tagline}
          </p>

          {/* Primary Actions */}
          <div className="mt-9 flex w-full max-w-[300px] flex-col gap-3 sm:max-w-none sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
            <button
              type="button"
              onMouseEnter={() => playHoverTick(settings.soundEnabled)}
              onClick={() => {
                playConfirmTone(settings.soundEnabled);
                if (!isProfileComplete(profile)) {
                  setProfileRequired(true);
                  setProfileModalOpen(true);
                  return;
                }
                setProfile((curr) => {
                  void incrementGamesPlayed(curr).then((updated) => setProfile(updated));
                  return { ...curr, gamesPlayed: curr.gamesPlayed + 1 };
                });
                setScreen('map');
              }}
              className="group inline-flex min-h-[50px] min-w-[172px] shrink-0 cursor-pointer items-center justify-center gap-2.5 bg-[#c9a15a] px-7 text-sm font-bold tracking-[0.14em] text-[#0b0f14] uppercase whitespace-nowrap shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-all duration-150 hover:bg-[#e0bb76] hover:shadow-[0_12px_36px_rgba(201,161,90,0.28)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#e0bb76]"
            >
              <Play className="h-4 w-4 fill-current transition-transform duration-150 group-hover:translate-x-0.5" />
              <span>{copy.play}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => playHoverTick(settings.soundEnabled)}
              onClick={() => {
                playSubtleClick(settings.soundEnabled);
                if (!isProfileComplete(profile)) {
                  setProfileRequired(true);
                  setProfileModalOpen(true);
                  return;
                }
                setMpLobbyOpen(true);
              }}
              className="group inline-flex min-h-[50px] min-w-[186px] shrink-0 cursor-pointer items-center justify-center gap-2.5 border border-[#8dc7ff]/50 bg-[#142333]/82 px-7 text-sm font-semibold tracking-[0.12em] text-[#e6f3ff] uppercase whitespace-nowrap backdrop-blur-[2px] transition-all duration-150 hover:border-[#8dc7ff] hover:bg-[#1c3046]/92 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#8dc7ff]"
            >
              <Globe className="h-4 w-4 text-[#8dc7ff]" />
              <span>{settings.language === 'uk' ? 'Мультиплеєр' : 'Multiplayer'}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => playHoverTick(settings.soundEnabled)}
              onClick={() => {
                playSubtleClick(settings.soundEnabled);
                setSettingsOpen(true);
              }}
              className="group inline-flex min-h-[50px] min-w-[172px] shrink-0 cursor-pointer items-center justify-center gap-2.5 border border-[#e6dfd1]/25 bg-[#0e141c]/70 px-7 text-sm font-semibold tracking-[0.12em] text-[#ece8df] uppercase whitespace-nowrap backdrop-blur-[2px] transition-all duration-150 hover:border-[#c9a15a]/65 hover:bg-[#161f2b]/85 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c9a15a]"
            >
              <Settings className="h-4 w-4 text-[#c9a15a] transition-transform duration-200 group-hover:rotate-45" />
              <span>{copy.settings}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Bottom Layer Key (unboxed, non-intrusive) */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-6 sm:bottom-7">
        <p className="text-center text-[11px] tracking-[0.06em] text-[#8d99aa]/70">
          {copy.layerHint}
        </p>
      </footer>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
      <ProfileModal
        open={profileModalOpen}
        required={profileRequired}
        profile={profile}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        onSave={handleSaveNickname}
        onClose={() => setProfileModalOpen(false)}
      />
      <MultiplayerLobbyModal
        open={mpLobbyOpen}
        profile={profile}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        session={mpSession}
        lobbyState={mpLobbyState}
        onSessionCreated={(sess) => setMpSession(sess)}
        onLeaveSession={handleLeaveMultiplayer}
        onClose={() => setMpLobbyOpen(false)}
      />
    </div>
  );
}
