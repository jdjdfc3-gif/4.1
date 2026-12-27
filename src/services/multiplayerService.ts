import Peer, { type DataConnection } from 'peerjs';
import type { ActiveWar } from '../data/strategyData';
import type { DroneCounts, DroneGroup } from '../game/droneSystem';
import type { ActiveBattle } from '../map/combatSystem';
import type { DivisionUnit } from '../map/divisionMovement';
import type { PlayerProfile } from './profileService';

export const MP_MAX_PLAYERS = 20;
const ROOM_PEER_PREFIX = 'dc-p2p-room-';
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export type MpRole = 'host' | 'client';
export type MpSpeed = 0 | 1 | 2 | 3; // 0 = paused

export interface LobbyPlayer {
  playerId: string;
  peerId: string;
  nickname: string;
  countryId: string | null;
  ready: boolean;
  isHost: boolean;
}

export interface LobbyState {
  roomCode: string;
  status: 'lobby' | 'started';
  speed: MpSpeed;
  paused: boolean;
  maxPlayers: number;
  players: LobbyPlayer[];
}

export interface MpProvinceOwnerPatch {
  provinceId: number;
  countryId: string;
  color: string;
}

export interface MpWorldSnapshot {
  day: number;
  speed: MpSpeed;
  paused: boolean;
  divisions: DivisionUnit[];
  battles: ActiveBattle[];
  droneGroups: DroneGroup[];
  wars: ActiveWar[];
  provincePatches: MpProvinceOwnerPatch[];
  timestamp: number;
}

export type MpClientOrder =
  | {
      kind: 'move_division';
      divisionId: string;
      targetProvinceId: number;
    }
  | {
      kind: 'build_city';
      provinceId: number;
      building: 'factory' | 'defense';
    }
  | {
      kind: 'build_tile_project';
      tileKey: string;
      project: 'bunker' | 'airfield' | 'missileSilo' | 'droneWorkshop' | 'droneLauncher';
    }
  | {
      kind: 'diplomacy_action';
      targetCountryId: string;
      action: 'declare_war' | 'peace' | 'alliance';
    }
  | {
      kind: 'deploy_drone_group';
      launcherTileKey: string;
      targetProvinceId: number;
      counts: DroneCounts;
    }
  | {
      kind: 'recall_drones';
      groupId?: string | null;
    }
  | {
      kind: 'set_factory_split';
      militaryFactories: number;
    }
  | {
      kind: 'set_drone_factories';
      droneFactories: number;
    };

export type MpMessage =
  | {
      type: 'hello';
      playerId: string;
      nickname: string;
    }
  | {
      type: 'lobby_update_self';
      countryId: string | null;
      ready: boolean;
    }
  | {
      type: 'lobby_state';
      state: LobbyState;
    }
  | {
      type: 'lobby_error';
      code: 'room_full' | 'country_taken' | 'invalid_order';
      message: string;
    }
  | {
      type: 'game_start';
      state: LobbyState;
    }
  | {
      type: 'speed_change';
      speed: MpSpeed;
      paused: boolean;
    }
  | {
      type: 'world_snapshot';
      snapshot: MpWorldSnapshot;
    }
  | {
      type: 'client_order';
      orderId: string;
      fromPlayerId: string;
      countryId: string;
      order: MpClientOrder;
    }
  | {
      type: 'notice';
      text: string;
    };

export interface MpCallbacks {
  onLobbyState?: (state: LobbyState) => void;
  onGameStart?: (state: LobbyState) => void;
  onWorldSnapshot?: (snapshot: MpWorldSnapshot) => void;
  onSpeedChange?: (speed: MpSpeed, paused: boolean) => void;
  onClientOrder?: (
    fromPlayerId: string,
    countryId: string,
    order: MpClientOrder,
    orderId: string
  ) => void;
  onNotice?: (text: string) => void;
  onError?: (message: string) => void;
  onDisconnect?: () => void;
}

export function generateRoomCode(): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return `DC-${suffix}`;
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
  if (cleaned.startsWith('DC-')) return cleaned.slice(0, 7);
  const noDash = cleaned.replace(/-/g, '').replace(/^DC/, '');
  return `DC-${noDash.slice(0, 4)}`;
}

function roomCodeToPeerId(code: string): string {
  return `${ROOM_PEER_PREFIX}${normalizeRoomCode(code).toLowerCase()}`;
}

export class MultiplayerSession {
  public readonly role: MpRole;
  public readonly roomCode: string;
  public readonly selfProfile: PlayerProfile;

  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private clientConns = new Map<string, DataConnection>(); // peerId -> conn
  private players: LobbyPlayer[] = [];
  private status: 'lobby' | 'started' = 'lobby';
  private speed: MpSpeed = 1;
  private paused = true;
  private callbacks: MpCallbacks;
  private processedOrderIds = new Set<string>();
  private disposed = false;

  private constructor(
    role: MpRole,
    roomCode: string,
    profile: PlayerProfile,
    callbacks: MpCallbacks
  ) {
    this.role = role;
    this.roomCode = roomCode;
    this.selfProfile = profile;
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: MpCallbacks) {
    this.callbacks = callbacks;
  }

  public getLobbyState(): LobbyState {
    return {
      roomCode: this.roomCode,
      status: this.status,
      speed: this.speed,
      paused: this.paused,
      maxPlayers: MP_MAX_PLAYERS,
      players: this.players.map((p) => ({ ...p })),
    };
  }

  public getConnectedCount(): number {
    return this.players.length;
  }

  public getTakenCountryIds(): Set<string> {
    const out = new Set<string>();
    for (const p of this.players) {
      if (p.countryId) out.add(p.countryId);
    }
    return out;
  }

  public getPlayerCountryMap(): Map<string, string> {
    const out = new Map<string, string>();
    for (const p of this.players) {
      if (p.countryId) out.set(p.playerId, p.countryId);
    }
    return out;
  }

  /**
   * Creates a PeerJS host room with code `DC-XXXX` (max 20 human players).
   */
  public static async createHost(
    profile: PlayerProfile,
    callbacks: MpCallbacks = {},
    requestedCode?: string
  ): Promise<MultiplayerSession> {
    const roomCode = normalizeRoomCode(requestedCode ?? generateRoomCode());
    const session = new MultiplayerSession('host', roomCode, profile, callbacks);
    const peerId = roomCodeToPeerId(roomCode);

    await new Promise<void>((resolve, reject) => {
      const peer = new Peer(peerId, { debug: 0 });
      session.peer = peer;

      const timer = setTimeout(() => {
        if (session.disposed) return;
        peer.destroy();
        reject(new Error('Host signaling timeout. Check internet connection.'));
      }, 15000);

      peer.once('open', () => {
        clearTimeout(timer);
        session.players = [
          {
            playerId: profile.playerId,
            peerId,
            nickname: profile.nickname || 'Host',
            countryId: null,
            ready: false,
            isHost: true,
          },
        ];
        session.callbacks.onLobbyState?.(session.getLobbyState());
        resolve();
      });

      peer.on('connection', (conn) => {
        session.handleIncomingClient(conn);
      });

      peer.on('error', (err) => {
        clearTimeout(timer);
        const msg = err?.message || 'PeerJS host error';
        session.callbacks.onError?.(msg);
        reject(new Error(msg));
      });

      peer.on('disconnected', () => {
        if (!session.disposed) {
          session.callbacks.onNotice?.('Signaling disconnected — active P2P links stay open.');
        }
      });
    });

    return session;
  }

  /**
   * Connects to an existing host lobby using its short room code (`DC-XXXX`).
   */
  public static async joinByCode(
    rawRoomCode: string,
    profile: PlayerProfile,
    callbacks: MpCallbacks = {}
  ): Promise<MultiplayerSession> {
    const roomCode = normalizeRoomCode(rawRoomCode);
    const hostPeerId = roomCodeToPeerId(roomCode);
    const session = new MultiplayerSession('client', roomCode, profile, callbacks);

    await new Promise<void>((resolve, reject) => {
      const peer = new Peer({ debug: 0 });
      session.peer = peer;

      const timer = setTimeout(() => {
        if (session.disposed) return;
        peer.destroy();
        reject(new Error(`Room ${roomCode} not found or unreachable.`));
      }, 15000);

      peer.once('open', () => {
        const conn = peer.connect(hostPeerId, { reliable: true });
        session.hostConn = conn;

        conn.once('open', () => {
          clearTimeout(timer);
          session.sendToHost({
            type: 'hello',
            playerId: profile.playerId,
            nickname: profile.nickname || 'Player',
          });
          resolve();
        });

        conn.on('data', (raw) => {
          session.handleMessageFromHost(raw as MpMessage);
        });

        conn.on('close', () => {
          if (!session.disposed) {
            session.callbacks.onDisconnect?.();
          }
        });

        conn.on('error', (err) => {
          clearTimeout(timer);
          const msg = err?.message || 'Connection failed';
          session.callbacks.onError?.(msg);
          reject(new Error(msg));
        });
      });

      peer.on('error', (err) => {
        clearTimeout(timer);
        const msg = err?.message || 'PeerJS client error';
        session.callbacks.onError?.(msg);
        reject(new Error(msg));
      });
    });

    return session;
  }

  private handleIncomingClient(conn: DataConnection) {
    if (this.clientConns.size + 1 >= MP_MAX_PLAYERS) {
      conn.once('open', () => {
        conn.send({
          type: 'lobby_error',
          code: 'room_full',
          message: `Lobby is full (${MP_MAX_PLAYERS}/${MP_MAX_PLAYERS}).`,
        } satisfies MpMessage);
        setTimeout(() => conn.close(), 150);
      });
      return;
    }

    conn.on('open', () => {
      this.clientConns.set(conn.peer, conn);
    });

    conn.on('data', (raw) => {
      this.handleMessageFromClient(conn, raw as MpMessage);
    });

    conn.on('close', () => {
      this.clientConns.delete(conn.peer);
      this.players = this.players.filter((p) => p.peerId !== conn.peer);
      this.broadcastLobbyState();
    });
  }

  private handleMessageFromClient(conn: DataConnection, msg: MpMessage) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'hello') {
      const existing = this.players.find((p) => p.playerId === msg.playerId);
      if (existing) {
        existing.peerId = conn.peer;
        existing.nickname = String(msg.nickname || 'Player').slice(0, 16);
      } else {
        if (this.players.length >= MP_MAX_PLAYERS) {
          conn.send({
            type: 'lobby_error',
            code: 'room_full',
            message: `Lobby is full (${MP_MAX_PLAYERS}/${MP_MAX_PLAYERS}).`,
          } satisfies MpMessage);
          conn.close();
          return;
        }
        this.players.push({
          playerId: msg.playerId,
          peerId: conn.peer,
          nickname: String(msg.nickname || 'Player').slice(0, 16),
          countryId: null,
          ready: false,
          isHost: false,
        });
      }
      this.broadcastLobbyState();
      return;
    }

    if (msg.type === 'lobby_update_self') {
      const player = this.players.find((p) => p.peerId === conn.peer);
      if (!player) return;

      if (msg.countryId !== null) {
        const conflict = this.players.some(
          (other) => other.playerId !== player.playerId && other.countryId === msg.countryId
        );
        if (conflict) {
          conn.send({
            type: 'lobby_error',
            code: 'country_taken',
            message: 'Country already selected by another player.',
          } satisfies MpMessage);
          return;
        }
      }

      player.countryId = msg.countryId;
      player.ready = !!msg.ready && !!player.countryId;
      this.broadcastLobbyState();
      return;
    }

    if (msg.type === 'client_order') {
      // Idempotency guard against duplicate P2P retries
      if (!msg.orderId || this.processedOrderIds.has(msg.orderId)) return;
      this.processedOrderIds.add(msg.orderId);
      if (this.processedOrderIds.size > 1200) {
        const first = this.processedOrderIds.values().next().value;
        if (first) this.processedOrderIds.delete(first);
      }
      const sender = this.players.find((p) => p.peerId === conn.peer);
      if (!sender || !sender.countryId || sender.countryId !== msg.countryId) return;
      this.callbacks.onClientOrder?.(sender.playerId, sender.countryId, msg.order, msg.orderId);
    }
  }

  private handleMessageFromHost(msg: MpMessage) {
    if (!msg || typeof msg !== 'object') return;

    switch (msg.type) {
      case 'lobby_state':
        this.status = msg.state.status;
        this.speed = msg.state.speed;
        this.paused = msg.state.paused;
        this.players = msg.state.players;
        this.callbacks.onLobbyState?.(msg.state);
        break;
      case 'game_start':
        this.status = 'started';
        this.speed = msg.state.speed;
        this.paused = msg.state.paused;
        this.players = msg.state.players;
        this.callbacks.onGameStart?.(msg.state);
        break;
      case 'speed_change':
        this.speed = msg.speed;
        this.paused = msg.paused;
        this.callbacks.onSpeedChange?.(msg.speed, msg.paused);
        break;
      case 'world_snapshot':
        this.speed = msg.snapshot.speed;
        this.paused = msg.snapshot.paused;
        this.callbacks.onWorldSnapshot?.(msg.snapshot);
        break;
      case 'lobby_error':
        this.callbacks.onError?.(msg.message);
        break;
      case 'notice':
        this.callbacks.onNotice?.(msg.text);
        break;
    }
  }

  public updateSelfLobby(countryId: string | null, ready: boolean) {
    if (this.role === 'host') {
      const self = this.players.find((p) => p.isHost);
      if (!self) return;
      if (countryId !== null) {
        const conflict = this.players.some(
          (other) => !other.isHost && other.countryId === countryId
        );
        if (conflict) {
          this.callbacks.onError?.('Country already selected by another player.');
          return;
        }
      }
      self.countryId = countryId;
      self.ready = !!ready && !!countryId;
      this.broadcastLobbyState();
    } else {
      this.sendToHost({
        type: 'lobby_update_self',
        countryId,
        ready,
      });
    }
  }

  public hostStartGame() {
    if (this.role !== 'host') return;
    this.status = 'started';
    this.paused = false;
    this.speed = 1;
    const state = this.getLobbyState();
    this.callbacks.onGameStart?.(state);
    this.broadcast({ type: 'game_start', state });
  }

  public hostSetSpeed(speed: MpSpeed, paused: boolean) {
    if (this.role !== 'host') return;
    this.speed = speed;
    this.paused = paused;
    this.callbacks.onSpeedChange?.(speed, paused);
    this.broadcast({ type: 'speed_change', speed, paused });
  }

  public hostBroadcastSnapshot(snapshot: MpWorldSnapshot) {
    if (this.role !== 'host' || this.clientConns.size === 0) return;
    this.broadcast({ type: 'world_snapshot', snapshot });
  }

  public hostBroadcastNotice(text: string) {
    if (this.role !== 'host') return;
    this.broadcast({ type: 'notice', text });
  }

  public clientSendOrder(countryId: string, order: MpClientOrder) {
    if (this.role !== 'client') return;
    const orderId = `${this.selfProfile.playerId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.sendToHost({
      type: 'client_order',
      orderId,
      fromPlayerId: this.selfProfile.playerId,
      countryId,
      order,
    });
  }

  private broadcastLobbyState() {
    const state = this.getLobbyState();
    this.callbacks.onLobbyState?.(state);
    this.broadcast({ type: 'lobby_state', state });
  }

  private broadcast(msg: MpMessage) {
    for (const conn of this.clientConns.values()) {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // Skip broken peer connection
        }
      }
    }
  }

  private sendToHost(msg: MpMessage) {
    if (this.hostConn?.open) {
      try {
        this.hostConn.send(msg);
      } catch {
        // Ignore closed socket
      }
    }
  }

  public dispose() {
    this.disposed = true;
    try {
      this.hostConn?.close();
    } catch {
      // Ignore
    }
    for (const conn of this.clientConns.values()) {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    }
    this.clientConns.clear();
    try {
      this.peer?.destroy();
    } catch {
      // Ignore
    }
    this.peer = null;
  }
}
