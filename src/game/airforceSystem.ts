export type AircraftClass = 'fighter' | 'cas' | 'bomber';

export const MAX_AIRFIELD_LEVEL = 9;
export const BASE_AIRFIELD_LEVEL_CAP = 3; // Research Airfield I/II lifts cap by +3 each -> 6, 9
export const INITIAL_BUILT_AIRFIELD_LEVEL = 2; // Newly built airport immediately starts at 2/9
export const AIRCRAFT_CAPACITY_PER_LEVEL = 10; // 2/9 -> 20, 3/9 -> 30, ..., 9/9 -> 90
export const AIRFIELD_RANGE_PCT_PER_LEVEL = 12; // +12% range per level
export const BASE_AIRFIELD_RANGE_KM = 280;
export const BASE_AIRCRAFT_PER_FACTORY = 0.125; // 1 factory = 0.125 aircraft/day
export const AIRFIELD_BUILD_COST = 14000; // Initial cost to build a Level 2/9 airport
export const NUCLEAR_RADIUM_COST = 15; // Radium charge required per Bomber 2 nuclear drop

/**
 * Hidden internal aircraft stats (NEVER displayed as raw HP in player UI).
 * - Fighter 1/2: 100/145 HP, attack 28/42 — clears enemy aircraft from region sky.
 * - CAS 1/2: 120/170 HP, +25%/+40% land attack buff when sky is clear of enemy Fighters.
 * - Bomber 1/2: 180/250 HP — destroys bunkers & factories; Bomber 2 can drop Nuclear Bomb.
 */
export const AIRCRAFT_HIDDEN_STATS: Record<
  AircraftClass,
  {
    hpByTier: [number, number];
    atkByTier: [number, number];
    casLandAttackBuffPctByTier: [number, number];
    bunkerDamagePerDay: [number, number];
    factoryDamageChance: [number, number];
    canDropNukeTier: number;
  }
> = {
  fighter: {
    hpByTier: [100, 145],
    atkByTier: [28, 42],
    casLandAttackBuffPctByTier: [0, 0],
    bunkerDamagePerDay: [0, 0],
    factoryDamageChance: [0, 0],
    canDropNukeTier: 99,
  },
  cas: {
    hpByTier: [120, 170],
    atkByTier: [10, 14],
    casLandAttackBuffPctByTier: [25, 40],
    bunkerDamagePerDay: [0, 0],
    factoryDamageChance: [0, 0],
    canDropNukeTier: 99,
  },
  bomber: {
    hpByTier: [180, 250],
    atkByTier: [14, 18],
    casLandAttackBuffPctByTier: [0, 0],
    bunkerDamagePerDay: [1, 1],
    factoryDamageChance: [0.22, 0.45],
    canDropNukeTier: 2, // Bomber 2 only
  },
};

export interface AirSquadronGroup {
  id: string;
  countryId: string;
  countryColor: string;
  airfieldProvinceId: number;
  originX: number;
  originY: number;
  targetProvinceId: number;
  targetLabel: string;
  regionProvinceIds: number[]; // ~6 contiguous hexes
  x: number;
  y: number;
  planeId: string;
  aircraftClass: AircraftClass;
  tier: 1 | 2;
  count: number;
  damagePool: number; // Hidden damage accumulator toward losing 1 plane
  inCombat: boolean;
  skyBlocked: boolean; // True when hostile Fighters contest the same region
  returning: boolean;
  returnProgress: number; // 0..1
  nukeOrder?: boolean;
  nukeDropped?: boolean;
}

export function getAircraftClassAndTier(planeId: string): {
  aircraftClass: AircraftClass;
  tier: 1 | 2;
} {
  if (planeId.startsWith('air_cas_')) {
    return { aircraftClass: 'cas', tier: planeId.endsWith('_2') ? 2 : 1 };
  }
  if (planeId.startsWith('air_bmb_')) {
    return { aircraftClass: 'bomber', tier: planeId.endsWith('_2') ? 2 : 1 };
  }
  return { aircraftClass: 'fighter', tier: planeId.endsWith('_2') ? 2 : 1 };
}

/**
 * Base upgrade cap is 3/9.
 * Each Airfield research technology raises the city upgrade ceiling by +3 (6/9, then 9/9).
 */
export function getAirfieldMaxCapFromTechs(completedTechs: string[]): number {
  const done = new Set(completedTechs);
  let bonus = 0;
  if (done.has('air_field_1')) bonus += 3;
  if (done.has('air_field_2')) bonus += 3;
  if (done.has('air_field_3')) bonus += 3;
  return Math.min(MAX_AIRFIELD_LEVEL, BASE_AIRFIELD_LEVEL_CAP + bonus);
}

/**
 * Each airport level grants +10 aircraft capacity (2/9 = 20, 3/9 = 30, ..., 9/9 = 90).
 */
export function getAirfieldCapacity(level: number): number {
  return Math.max(0, Math.min(MAX_AIRFIELD_LEVEL, Math.floor(level))) * AIRCRAFT_CAPACITY_PER_LEVEL;
}

/**
 * Each airport level expands that specific city's flight range circle by +12%.
 */
export function getAirfieldRangeBonusPct(level: number): number {
  return Math.max(0, Math.min(MAX_AIRFIELD_LEVEL, Math.floor(level))) * AIRFIELD_RANGE_PCT_PER_LEVEL;
}

export function getAirfieldRangeKm(level: number): number {
  return Math.round(BASE_AIRFIELD_RANGE_KM * (1 + getAirfieldRangeBonusPct(level) / 100));
}

/**
 * Gradual single-level upgrade cost (2->3, 3->4, ..., 8->9).
 */
export function getAirfieldUpgradeCost(currentLevel: number): number {
  return 8000 + Math.max(1, Math.floor(currentLevel)) * 4500;
}

function getHiddenPlaneHp(cls: AircraftClass, tier: 1 | 2): number {
  return AIRCRAFT_HIDDEN_STATS[cls].hpByTier[tier - 1];
}

function getHiddenPlaneAtk(cls: AircraftClass, tier: 1 | 2): number {
  return AIRCRAFT_HIDDEN_STATS[cls].atkByTier[tier - 1];
}

function airGroupsShareRegion(a: AirSquadronGroup, b: AirSquadronGroup): boolean {
  if (a.returning || b.returning) return false;
  if (a.targetProvinceId === b.targetProvinceId) return true;
  const setA = new Set(a.regionProvinceIds);
  for (const pid of b.regionProvinceIds) {
    if (setA.has(pid)) return true;
  }
  return false;
}

export interface BomberStrikeEvent {
  countryId: string;
  targetProvinceId: number;
  regionProvinceIds: number[];
  destroyBunker: boolean;
  damageFactory: boolean;
  dropNuke: boolean;
  squadronId: string;
}

export interface AirTickResult {
  squadrons: AirSquadronGroup[];
  returnedToPlayer: Record<string, number>;
  bomberStrikes: BomberStrikeEvent[];
}

/**
 * Advances all deployed air squadrons by 1 game day:
 * - Resolves hidden-HP sky battles (Fighters clear enemy aircraft from region sky).
 * - Flags `skyBlocked` on CAS squadrons when hostile Fighters operate in the same region.
 * - Generates Bomber strike events against bunkers/factories (and Nuclear drop for Bomber 2).
 * - Moves returning squadrons back to their home airfield and refunds surviving planes to stock.
 */
export function stepAirSquadronsDaily(
  squadrons: AirSquadronGroup[],
  areAtWar: (aCountryId: string, bCountryId: string) => boolean,
  playerCountryId: string | null
): AirTickResult {
  const next: AirSquadronGroup[] = squadrons.map((s) => ({
    ...s,
    inCombat: false,
    skyBlocked: false,
  }));
  const returnedToPlayer: Record<string, number> = {};
  const bomberStrikes: BomberStrikeEvent[] = [];
  const dmgQueue = new Map<string, number>();

  for (let i = 0; i < next.length; i++) {
    for (let j = i + 1; j < next.length; j++) {
      const a = next[i];
      const b = next[j];
      if (a.countryId === b.countryId) continue;
      if (!areAtWar(a.countryId, b.countryId)) continue;
      if (!airGroupsShareRegion(a, b)) continue;
      if (a.count <= 0 || b.count <= 0) continue;

      a.inCombat = true;
      b.inCombat = true;

      if (a.aircraftClass === 'fighter') b.skyBlocked = true;
      if (b.aircraftClass === 'fighter') a.skyBlocked = true;

      const aAtk =
        getHiddenPlaneAtk(a.aircraftClass, a.tier) *
        a.count *
        (a.aircraftClass === 'fighter' ? 1 : 0.35);
      const bAtk =
        getHiddenPlaneAtk(b.aircraftClass, b.tier) *
        b.count *
        (b.aircraftClass === 'fighter' ? 1 : 0.35);

      dmgQueue.set(b.id, (dmgQueue.get(b.id) ?? 0) + aAtk);
      dmgQueue.set(a.id, (dmgQueue.get(a.id) ?? 0) + bAtk);
    }
  }

  for (const s of next) {
    const incoming = dmgQueue.get(s.id) ?? 0;
    if (incoming > 0 && s.count > 0) {
      const hp = getHiddenPlaneHp(s.aircraftClass, s.tier);
      s.damagePool += incoming;
      const lost = Math.floor(s.damagePool / hp);
      if (lost > 0) {
        const actualLost = Math.min(s.count, lost);
        s.count -= actualLost;
        s.damagePool -= actualLost * hp;
        if (s.count <= 0) {
          s.count = 0;
          s.damagePool = 0;
        }
      }
    }
  }

  const surviving: AirSquadronGroup[] = [];
  for (const s of next) {
    if (s.count <= 0) continue;

    if (s.returning) {
      s.returnProgress = Math.min(1, s.returnProgress + 0.35);
      s.x = s.x + (s.originX - s.x) * 0.45;
      s.y = s.y + (s.originY - s.y) * 0.45;
      if (s.returnProgress >= 1) {
        if (s.countryId === playerCountryId) {
          returnedToPlayer[s.planeId] = (returnedToPlayer[s.planeId] ?? 0) + s.count;
        }
        continue;
      }
      surviving.push(s);
      continue;
    }

    // Bombers strike bunkers & factories inside their target region; Bomber 2 can drop Nuclear Bomb
    if (s.aircraftClass === 'bomber' && !s.skyBlocked) {
      const stats = AIRCRAFT_HIDDEN_STATS.bomber;
      const dropNuke = !!(s.nukeOrder && !s.nukeDropped && s.tier >= stats.canDropNukeTier);
      if (dropNuke) {
        s.nukeDropped = true;
        s.nukeOrder = false;
      }
      const destroyBunker = Math.random() < Math.min(0.85, 0.25 + s.count * 0.08);
      const damageFactory = Math.random() < Math.min(0.9, stats.factoryDamageChance[s.tier - 1] * (0.7 + s.count * 0.06));
      if (destroyBunker || damageFactory || dropNuke) {
        bomberStrikes.push({
          countryId: s.countryId,
          targetProvinceId: s.targetProvinceId,
          regionProvinceIds: s.regionProvinceIds,
          destroyBunker,
          damageFactory,
          dropNuke,
          squadronId: s.id,
        });
      }
    }

    surviving.push(s);
  }

  return { squadrons: surviving, returnedToPlayer, bomberStrikes };
}

/**
 * Returns the ground attack buff % from friendly CAS squadrons covering `provinceId`
 * when the sky is NOT blocked by hostile Fighters.
 * CAS 1 = +25%, CAS 2 = +40%.
 */
export function getAirCasAttackBuffForProvince(
  squadrons: AirSquadronGroup[],
  countryId: string,
  provinceId: number
): number {
  let bestBuff = 0;
  for (const s of squadrons) {
    if (s.returning || s.countryId !== countryId) continue;
    if (s.aircraftClass !== 'cas' || s.count <= 0) continue;
    if (s.skyBlocked) continue;
    if (!s.regionProvinceIds.includes(provinceId)) continue;
    const buff = AIRCRAFT_HIDDEN_STATS.cas.casLandAttackBuffPctByTier[s.tier - 1];
    if (buff > bestBuff) bestBuff = buff;
  }
  return bestBuff;
}
