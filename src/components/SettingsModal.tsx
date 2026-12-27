import { useEffect } from 'react';
import { Music2, Volume2, VolumeX, X } from 'lucide-react';
import {
  UI_COPY,
  type AiDifficulty,
  type ArchiveIntensity,
  type GameSettings,
  type Language,
} from '../data/content';
import { playSubtleClick } from '../utils/sound';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({ open, settings, onUpdate, onClose }: SettingsModalProps) {
  const copy = UI_COPY[settings.language];

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playSubtleClick(settings.soundEnabled);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, settings.soundEnabled]);

  if (!open) return null;

  const setLanguage = (language: Language) => {
    playSubtleClick(settings.soundEnabled);
    onUpdate({ language });
  };

  const setIntensity = (archiveIntensity: ArchiveIntensity) => {
    playSubtleClick(settings.soundEnabled);
    onUpdate({ archiveIntensity });
  };

  const setAiDifficulty = (aiDifficulty: AiDifficulty) => {
    playSubtleClick(settings.soundEnabled);
    onUpdate({ aiDifficulty });
  };

  const toggle = (key: 'showLayer2' | 'motionEnabled' | 'soundEnabled' | 'musicEnabled') => {
    const nextValue = !settings[key];
    playSubtleClick(key === 'soundEnabled' ? nextValue : settings.soundEnabled);
    onUpdate({ [key]: nextValue });
  };

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#06090d]/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={() => {
        playSubtleClick(settings.soundEnabled);
        onClose();
      }}
    >
      <div
        className="panel-enter w-full max-w-[540px] border border-[#c9a15a]/25 bg-[#121820]/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-2xl font-semibold tracking-[0.06em] text-[#ece8df]"
            >
              {copy.settingsTitle}
            </h2>
            <p className="mt-1 text-sm text-[#98a3b3]">{copy.settingsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSubtleClick(settings.soundEnabled);
              onClose();
            }}
            aria-label={copy.close}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/10 text-[#c9c3b6] transition-colors duration-150 hover:border-[#c9a15a]/50 hover:bg-white/5 hover:text-[#ece8df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="divide-y divide-white/8 px-6">
          {/* Language */}
          <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="pr-4">
              <div className="text-sm font-semibold text-[#ece8df]">{copy.languageLabel}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.languageDesc}</div>
            </div>
            <div className="inline-flex shrink-0 border border-white/12 bg-[#0b0f14] p-1">
              <button
                type="button"
                onClick={() => setLanguage('uk')}
                aria-pressed={settings.language === 'uk'}
                className={`min-h-[38px] cursor-pointer px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                  settings.language === 'uk'
                    ? 'bg-[#c9a15a] text-[#0b0f14]'
                    : 'text-[#b5becb] hover:text-[#ece8df]'
                }`}
              >
                {copy.ukrainian}
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={settings.language === 'en'}
                className={`min-h-[38px] cursor-pointer px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                  settings.language === 'en'
                    ? 'bg-[#c9a15a] text-[#0b0f14]'
                    : 'text-[#b5becb] hover:text-[#ece8df]'
                }`}
              >
                {copy.english}
              </button>
            </div>
          </div>

          {/* Bot AI Intelligence */}
          <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="pr-4">
              <div className="text-sm font-semibold text-[#ece8df]">{copy.aiLabel}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.aiDesc}</div>
            </div>
            <div className="inline-flex shrink-0 border border-white/12 bg-[#0b0f14] p-1">
              {(
                [
                  ['weak', copy.aiWeak],
                  ['medium', copy.aiMedium],
                  ['strong', copy.aiStrong],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAiDifficulty(value)}
                  aria-pressed={settings.aiDifficulty === value}
                  className={`min-h-[36px] cursor-pointer px-3 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                    settings.aiDifficulty === value
                      ? value === 'strong'
                        ? 'bg-[#b44c3c] text-[#f8f4ed]'
                        : value === 'medium'
                          ? 'bg-[#c9a15a] text-[#0b0f14]'
                          : 'bg-[#2e4356] text-[#ece8df]'
                      : 'text-[#98a3b3] hover:text-[#ece8df]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Layer 2 Visibility */}
          <div className="flex items-center justify-between gap-4 py-5">
            <div>
              <div className="text-sm font-semibold text-[#ece8df]">{copy.layer2Label}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.layer2Desc}</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('showLayer2')}
              aria-pressed={settings.showLayer2}
              className={`min-h-[38px] min-w-[78px] shrink-0 cursor-pointer border px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                settings.showLayer2
                  ? 'border-[#c9a15a]/70 bg-[#c9a15a]/16 text-[#e8c682]'
                  : 'border-white/15 bg-transparent text-[#98a3b3] hover:text-[#ece8df]'
              }`}
            >
              {settings.showLayer2 ? copy.on : copy.off}
            </button>
          </div>

          {/* Layer 2 Intensity */}
          <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="pr-4">
              <div className="text-sm font-semibold text-[#ece8df]">{copy.intensityLabel}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.intensityDesc}</div>
            </div>
            <div className="inline-flex shrink-0 border border-white/12 bg-[#0b0f14] p-1">
              {(
                [
                  ['subtle', copy.intensitySubtle],
                  ['standard', copy.intensityStandard],
                  ['prominent', copy.intensityProminent],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={!settings.showLayer2}
                  onClick={() => setIntensity(value)}
                  aria-pressed={settings.archiveIntensity === value}
                  className={`min-h-[36px] cursor-pointer px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                    settings.archiveIntensity === value
                      ? 'bg-[#222c3a] text-[#ece8df]'
                      : 'text-[#98a3b3] hover:text-[#ece8df]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Motion & Parallax */}
          <div className="flex items-center justify-between gap-4 py-5">
            <div>
              <div className="text-sm font-semibold text-[#ece8df]">{copy.motionLabel}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.motionDesc}</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('motionEnabled')}
              aria-pressed={settings.motionEnabled}
              className={`min-h-[38px] min-w-[78px] shrink-0 cursor-pointer border px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                settings.motionEnabled
                  ? 'border-[#c9a15a]/70 bg-[#c9a15a]/16 text-[#e8c682]'
                  : 'border-white/15 bg-transparent text-[#98a3b3] hover:text-[#ece8df]'
              }`}
            >
              {settings.motionEnabled ? copy.on : copy.off}
            </button>
          </div>

          {/* Audio */}
          <div className="flex items-center justify-between gap-4 py-5">
            <div>
              <div className="text-sm font-semibold text-[#ece8df]">{copy.soundLabel}</div>
              <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.soundDesc}</div>
            </div>
            <button
              type="button"
              onClick={() => toggle('soundEnabled')}
              aria-pressed={settings.soundEnabled}
              className={`inline-flex min-h-[38px] min-w-[92px] shrink-0 cursor-pointer items-center justify-center gap-2 border px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                settings.soundEnabled
                  ? 'border-[#c9a15a]/70 bg-[#c9a15a]/16 text-[#e8c682]'
                  : 'border-white/15 bg-transparent text-[#98a3b3] hover:text-[#ece8df]'
              }`}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{settings.soundEnabled ? copy.on : copy.off}</span>
            </button>
          </div>

          {/* Adaptive Soundtrack */}
          <div className="flex flex-col gap-3 py-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#ece8df]">{copy.musicLabel}</div>
                <div className="mt-0.5 text-xs text-[#98a3b3]">{copy.musicDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => toggle('musicEnabled')}
                aria-pressed={settings.musicEnabled}
                className={`inline-flex min-h-[38px] min-w-[92px] shrink-0 cursor-pointer items-center justify-center gap-2 border px-4 text-xs font-semibold tracking-[0.04em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a] ${
                  settings.musicEnabled
                    ? 'border-[#c9a15a]/70 bg-[#c9a15a]/16 text-[#e8c682]'
                    : 'border-white/15 bg-transparent text-[#98a3b3] hover:text-[#ece8df]'
                }`}
              >
                <Music2 className="h-3.5 w-3.5" />
                <span>{settings.musicEnabled ? copy.on : copy.off}</span>
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#98a3b3] whitespace-nowrap">
                {copy.musicVolumeLabel}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                disabled={!settings.musicEnabled}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => onUpdate({ musicVolume: Number(e.target.value) / 100 })}
                aria-label={copy.musicVolumeLabel}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded bg-white/15 accent-[#c9a15a] disabled:cursor-not-allowed disabled:opacity-40"
              />
              <span className="w-10 text-right font-mono text-xs text-[#e8c682] tabular-nums">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              playSubtleClick(settings.soundEnabled);
              onClose();
            }}
            className="min-h-[42px] cursor-pointer bg-[#c9a15a] px-6 text-sm font-semibold tracking-[0.03em] text-[#0b0f14] whitespace-nowrap transition-colors duration-150 hover:bg-[#e0bb76] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a15a]"
          >
            {copy.done}
          </button>
        </div>
      </div>
    </div>
  );
}
