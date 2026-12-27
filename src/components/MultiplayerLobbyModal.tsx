import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Globe,
  Loader2,
  Play,
  Search,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import type { Language } from '../data/content';
import { COUNTRY_META } from '../data/countries';
import {
  MP_MAX_PLAYERS,
  MultiplayerSession,
  normalizeRoomCode,
  type LobbyState,
} from '../services/multiplayerService';
import type { PlayerProfile } from '../services/profileService';
import { playConfirmTone, playSubtleClick } from '../utils/sound';
import { CountryFlag } from './CountryFlag';

interface MultiplayerLobbyModalProps {
  open: boolean;
  profile: PlayerProfile;
  language: Language;
  soundEnabled: boolean;
  session: MultiplayerSession | null;
  lobbyState: LobbyState | null;
  onSessionCreated: (session: MultiplayerSession) => void;
  onLeaveSession: () => void;
  onClose: () => void;
}

export function MultiplayerLobbyModal({
  open,
  profile,
  language,
  soundEnabled,
  session,
  lobbyState,
  onSessionCreated,
  onLeaveSession,
  onClose,
}: MultiplayerLobbyModalProps) {
  const uk = language === 'uk';
  const [joinCode, setJoinCode] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<'host' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const countryList = useMemo(() => {
    const entries = Object.entries(COUNTRY_META).map(([id, meta]) => ({ id, meta }));
    entries.sort((a, b) => a.meta[language].localeCompare(b.meta[language]));
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (c) =>
        c.meta.uk.toLowerCase().includes(q) ||
        c.meta.en.toLowerCase().includes(q) ||
        c.meta.code.toLowerCase().includes(q)
    );
  }, [language, search]);

  if (!open) return null;

  const selfPlayer = lobbyState?.players.find((p) => p.playerId === profile.playerId) ?? null;
  const isHost = session?.role === 'host';

  const takenByOther = new Map<string, string>();
  if (lobbyState) {
    for (const p of lobbyState.players) {
      if (p.countryId && p.playerId !== profile.playerId) {
        takenByOther.set(p.countryId, p.nickname);
      }
    }
  }

  const handleCreateHost = async () => {
    setBusy('host');
    setError(null);
    try {
      const created = await MultiplayerSession.createHost(profile, {
        onError: (msg) => setError(msg),
      });
      playConfirmTone(soundEnabled);
      onSessionCreated(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : uk
            ? 'Не вдалося створити P2P-кімнату'
            : 'Failed to create P2P room'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRoomCode(joinCode);
    if (norm.length < 7) {
      setError(uk ? 'Введіть код формату DC-XXXX' : 'Enter a valid code like DC-XXXX');
      return;
    }
    setBusy('join');
    setError(null);
    try {
      const joined = await MultiplayerSession.joinByCode(norm, profile, {
        onError: (msg) => setError(msg),
      });
      playConfirmTone(soundEnabled);
      onSessionCreated(joined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : uk
            ? 'Не вдалося підключитися за кодом'
            : 'Failed to join room'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleCopyCode = async () => {
    if (!lobbyState) return;
    try {
      await navigator.clipboard.writeText(lobbyState.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const canHostStart =
    isHost && !!selfPlayer?.countryId && (lobbyState?.players.length ?? 0) >= 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090e]/82 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-[900px] flex-col rounded-[16px] border-2 border-[#c9a15a]/65 bg-gradient-to-b from-[#17202b] to-[#0d131a] p-5 text-[#ece8df] shadow-2xl sm:p-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a15a]/60 bg-[#c9a15a]/15 text-[#e5c27b]">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2eee5]">
                {uk ? 'Мультиплеєр (P2P WebRTC)' : 'Multiplayer (P2P WebRTC)'}
              </h2>
              <p className="text-xs text-[#9aa6b6]">
                {uk
                  ? `До ${MP_MAX_PLAYERS} живих гравців · інші країни заповнюють боти`
                  : `Up to ${MP_MAX_PLAYERS} live players · remaining nations filled by AI`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              if (session) onLeaveSession();
              onClose();
            }}
            aria-label="Close"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-[#b5c0ce] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-[10px] border border-[#f87171]/60 bg-[#5e1f1f]/75 px-3 py-2 text-xs font-semibold text-[#ffd6d6]">
            {error}
          </div>
        )}

        {/* Mode Selection (No active session) */}
        {!session || !lobbyState ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Host Card */}
            <div className="flex flex-col justify-between rounded-[14px] border border-[#c9a15a]/45 bg-[#121923]/90 p-5">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[#e5c27b]">
                  <Crown className="h-5 w-5" />
                  <h3 className="font-display text-xl font-bold">
                    {uk ? 'Створити лобі (Хост)' : 'Create Lobby (Host)'}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-[#a8b4c4]">
                  {uk
                    ? 'Генерує короткий код кімнати DC-XXXX. Ви керуєте швидкістю часу (1x, 2x, 3x, пауза) та синхронізуєте стан світу для всіх учасників.'
                    : 'Generates a short DC-XXXX room code. You control game speed (1x, 2x, 3x, pause) and sync world state for all players.'}
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  void handleCreateHost();
                }}
                className="mt-5 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#c9a15a] px-5 text-xs font-bold tracking-[0.12em] text-[#0b0f14] uppercase shadow hover:bg-[#e0bb76] disabled:opacity-55"
              >
                {busy === 'host' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wifi className="h-4 w-4" />
                )}
                <span>{uk ? 'Створити кімнату' : 'Create Room'}</span>
              </button>
            </div>

            {/* Join Card */}
            <form
              onSubmit={handleJoin}
              className="flex flex-col justify-between rounded-[14px] border border-white/15 bg-[#121923]/90 p-5"
            >
              <div>
                <div className="mb-2 flex items-center gap-2 text-[#8dc7ff]">
                  <Users className="h-5 w-5" />
                  <h3 className="font-display text-xl font-bold">
                    {uk ? 'Приєднатися за кодом' : 'Join by Code'}
                  </h3>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-[#a8b4c4]">
                  {uk
                    ? 'Введіть код кімнати від хоста, оберіть вільну країну та натисніть «Готовий».'
                    : 'Enter the host room code, pick any free country, and press Ready.'}
                </p>
                <input
                  type="text"
                  maxLength={7}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    if (error) setError(null);
                  }}
                  placeholder="DC-XXXX"
                  className="w-full rounded-[10px] border-2 border-[#303d4f] bg-[#0b1017] px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.22em] text-white uppercase outline-none focus:border-[#8dc7ff]"
                />
              </div>
              <button
                type="submit"
                disabled={busy !== null}
                className="mt-5 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#8dc7ff]/50 bg-[#23394f] px-5 text-xs font-bold tracking-[0.12em] text-[#e6f3ff] uppercase shadow hover:bg-[#2d4864] disabled:opacity-55"
              >
                {busy === 'join' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                <span>{uk ? 'Підключитися' : 'Connect'}</span>
              </button>
            </form>
          </div>
        ) : (
          /* Active Lobby View */
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-[290px_1fr]">
            {/* Left: Room Code + Connected Players */}
            <div className="flex min-h-0 flex-col gap-3 rounded-[14px] border border-white/10 bg-[#101720]/90 p-3.5">
              <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#c9a15a]/50 bg-[#c9a15a]/10 px-3 py-2">
                <div>
                  <div className="text-[10px] font-bold tracking-widest text-[#c9a15a] uppercase">
                    {uk ? 'Код кімнати' : 'Room Code'}
                  </div>
                  <div className="font-mono text-xl font-bold tracking-[0.18em] text-white">
                    {lobbyState.roomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#c9a15a]/40 bg-[#1b2430] px-2.5 text-[11px] font-bold text-[#e5c27b] hover:bg-[#253142]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'OK' : uk ? 'Коп.' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-[#a8b4c4]">
                <span>{uk ? 'Гравці' : 'Players'}</span>
                <span className="font-mono text-[#e5c27b]">
                  {lobbyState.players.length}/{lobbyState.maxPlayers}
                </span>
              </div>

              <div className="max-h-[270px] flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {lobbyState.players.map((p) => {
                  const meta = p.countryId ? COUNTRY_META[p.countryId] : null;
                  return (
                    <div
                      key={p.playerId}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-white/10 bg-[#18222e]/90 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                          {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-[#f5c542]" />}
                          <span className="truncate">{p.nickname}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[#9aa6b6]">
                          {meta ? (
                            <>
                              <CountryFlag
                                code={meta.code}
                                fallbackColor={meta.color}
                                className="h-3 w-4 rounded-[2px]"
                              />
                              <span className="truncate">{meta[language]}</span>
                            </>
                          ) : (
                            <span>{uk ? 'Обирає країну…' : 'Choosing…'}</span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.ready
                            ? 'bg-[#255436] text-[#9bf5a2]'
                            : 'bg-[#2c3440] text-[#9aa6b6]'
                        }`}
                      >
                        {p.ready ? (uk ? 'Готовий' : 'Ready') : uk ? 'Очік.' : 'Wait'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Action Controls */}
              <div className="space-y-2 border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  disabled={!selfPlayer?.countryId}
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    session.updateSelfLobby(
                      selfPlayer?.countryId ?? null,
                      !(selfPlayer?.ready ?? false)
                    );
                  }}
                  className={`flex w-full min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border text-xs font-bold uppercase transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                    selfPlayer?.ready
                      ? 'border-[#78df82] bg-[#2a5436] text-[#e6ffea]'
                      : 'border-[#c9a15a]/55 bg-[#232f3e] text-white hover:bg-[#2c3b4d]'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {selfPlayer?.ready
                      ? uk
                        ? 'Готовий (натисніть для відміни)'
                        : 'Ready (click to cancel)'
                      : uk
                        ? 'Готовий'
                        : 'Ready'}
                  </span>
                </button>

                {isHost && (
                  <button
                    type="button"
                    disabled={!canHostStart}
                    onClick={() => {
                      playConfirmTone(soundEnabled);
                      session.hostStartGame();
                    }}
                    className="flex w-full min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#c9a15a] text-xs font-bold tracking-[0.12em] text-[#0b0f14] uppercase shadow hover:bg-[#e0bb76] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{uk ? 'Почати партію' : 'Start Match'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onLeaveSession();
                  }}
                  className="w-full cursor-pointer rounded-[8px] border border-white/10 py-1.5 text-[11px] font-semibold text-[#9aa6b6] hover:bg-white/5 hover:text-white"
                >
                  {uk ? 'Вийти з лобі' : 'Leave Lobby'}
                </button>
              </div>
            </div>

            {/* Right: Country Selection Grid */}
            <div className="flex min-h-0 flex-col rounded-[14px] border border-white/10 bg-[#101720]/90 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#e5c27b] uppercase">
                  {uk ? 'Оберіть вільну країну' : 'Pick a Free Country'}
                </span>
                <div className="relative w-full max-w-[220px]">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8996a8]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={uk ? 'Пошук країни…' : 'Search country…'}
                    className="w-full rounded-lg border border-[#2c394a] bg-[#0a0f15] py-1.5 pr-2.5 pl-8 text-xs text-white outline-none focus:border-[#c9a15a]"
                  />
                </div>
              </div>

              <div className="grid max-h-[370px] flex-1 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {countryList.map(({ id, meta }) => {
                  const isMine = selfPlayer?.countryId === id;
                  const takenNick = takenByOther.get(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!!takenNick}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        session.updateSelfLobby(id, selfPlayer?.ready ?? false);
                      }}
                      className={`flex cursor-pointer items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                        isMine
                          ? 'border-[#ffe169] bg-[#3b331d] text-white'
                          : takenNick
                            ? 'border-white/10 bg-[#141920] text-[#7c8796]'
                            : 'border-white/10 bg-[#17212e] text-[#e6ecf4] hover:border-[#c9a15a]/55 hover:bg-[#1e2b3c]'
                      }`}
                    >
                      <CountryFlag
                        code={meta.code}
                        fallbackColor={meta.color}
                        className="h-4 w-6 shrink-0 rounded-[2px]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{meta[language]}</div>
                        {takenNick && (
                          <div className="truncate text-[10px] text-[#f59e0b]">{takenNick}</div>
                        )}
                      </div>
                      {isMine && <Check className="h-3.5 w-3.5 shrink-0 text-[#ffe169]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
