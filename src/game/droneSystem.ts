import type { GeneratedVoronoiWorld } from '../map/provinceGenerator';
import { getProvinceById } from '../map/divisionMovement';

export type DroneType = 'fpv' | 'interceptor' | 'bomber';

export interface DroneCounts {
  fpv: number;
  interceptor: number;
  bomber: number;
}

export interface DroneLevels {
  fpv: number; // 1..3
  interceptor: number; // 1..3
  bomber: number; // 1..3
}

/**
 * Hidden internal stats (NEVER displayed as raw HP/damage numbers in player UI).
 * Exact 3-tier progression & Rock-Paper-Scissors multipliers:
 *   Interceptor > FPV > Heavy Bomber/EW > Interceptor
 */
export const DRONE_HIDDEN_STATS: Record<
  DroneType,
  {
    hpByLevel: [number, number, number];
    atkByLevel: [number, number, number];
    multVs: Record<DroneType, number>;
  }
> = {
  fpv: {
    hpByLevel: [20, 28, 38],
    atkByLevel: [6, 8.5, 11.5],
    multVs: {
      fpv: 1.0,
      interceptor: 0.5, // weak vs AA interceptors
      bomber: 3.0, // swarms & rams heavy bombers
    },
  },
  interceptor: {
    hpByLevel: [35, 48, 65],
    atkByLevel: [8, 11, 15],
    multVs: {
      fpv: 3.5, // one-shots FPVs out of the sky
      interceptor: 1.0,
      bomber: 0.5, // jammed/weak vs heavy EW bombers
    },
  },
  bomber: {
    hpByLevel: [65, 88, 115],
    atkByLevel: [10, 14, 19],
    multVs: {
      fpv: 0.6, // vulnerable to mass FPVs
      interceptor: 2.5, // EW jams & destroys interceptors
      bomber: 1.0,
    },
  },
};

export interface DroneGroup {
  id: string;
  countryId: string;
  countryColor: string;
  launcherTileKey: string;
  originX: number;
  originY: number;
  targetProvinceId: number;
  targetLabel: string;
  regionProvinceIds: number[]; // ~6 contiguous hexes
  x: number;
  y: number;
  counts: DroneCounts;
  levels: DroneLevels;
  // Hidden damage accumulator toward destroying the next single drone of each type
  damagePool: DroneCounts;
  // Counts clear-sky duty days; consumes 1 FPV every 2 days
  fpvDutyDayCounter: number;
  inCombat: boolean;
  returning: boolean;
  returnProgress: number; // 0..1
}

export function getTotalDroneCount(c: DroneCounts): number {
  return Math.max(0, Math.floor(c.fpv) + Math.floor(c.interceptor) + Math.floor(c.bomber));
}

export function getDroneTypeUnlockedLevel(completedTechs: string[], type: DroneType): number {
  const done = new Set(completedTechs);
  if (type === 'fpv') {
    if (done.has('air_fpv_3')) return 3;
    if (done.has('air_fpv_2')) return 2;
    if (done.has('air_fpv_1')) return 1;
    return 0;
  }
  if (type === 'interceptor') {
    if (done.has('air_int_3')) return 3;
    if (done.has('air_int_2')) return 2;
    if (done.has('air_int_1')) return 1;
    return 0;
  }
  if (done.has('air_ewb_3')) return 3;
  if (done.has('air_ewb_2')) return 2;
  if (done.has('air_ewb_1')) return 1;
  return 0;
}

export function getDroneTypeTechLevel(completedTechs: string[], type: DroneType): number {
  return Math.max(1, getDroneTypeUnlockedLevel(completedTechs, type));
}

/**
 * Selects a contiguous regional cluster of ~6 hexes centered on `centerProvinceId`.
 */
export function getDroneRegionCluster(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  centerProvinceId: number,
  targetSize = 6
): number[] {
  const start = getProvinceById(world, centerProvinceId);
  if (!start) return [centerProvinceId];

  const visited = new Set<number>([centerProvinceId]);
  const result: number[] = [centerProvinceId];
  const queue: number[] = [centerProvinceId];

  while (queue.length > 0 && result.length < targetSize) {
    const cur = queue.shift()!;
    const neighbors = worldAdj.get(cur) ?? [];
    // Sort neighbors by distance to center for a compact round ~6-hex region
    const sorted = [...neighbors].sort((aId, bId) => {
      const a = getProvinceById(world, aId);
      const b = getProvinceById(world, bId);
      if (!a || !b) return 0;
      const da = Math.hypot(a.seedX - start.seedX, a.seedY - start.seedY);
      const db = Math.hypot(b.seedX - start.seedX, b.seedY - start.seedY);
      return da - db;
    });

    for (const nId of sorted) {
      if (visited.has(nId)) continue;
      visited.add(nId);
      result.push(nId);
      queue.push(nId);
      if (result.length >= targetSize) break;
    }
  }

  return result;
}

function getHiddenUnitHp(type: DroneType, level: number): number {
  const idx = Math.max(0, Math.min(2, level - 1));
  return DRONE_HIDDEN_STATS[type].hpByLevel[idx];
}

function getHiddenUnitAtk(type: DroneType, level: number): number {
  const idx = Math.max(0, Math.min(2, level - 1));
  return DRONE_HIDDEN_STATS[type].atkByLevel[idx];
}

function applyHiddenDamageToGroup(group: DroneGroup, type: DroneType, dmg: number) {
  if (dmg <= 0 || group.counts[type] <= 0) return;
  const unitHp = getHiddenUnitHp(type, group.levels[type]);
  group.damagePool[type] += dmg;
  const lost = Math.floor(group.damagePool[type] / unitHp);
  if (lost > 0) {
    const actualLost = Math.min(group.counts[type], lost);
    group.counts[type] -= actualLost;
    group.damagePool[type] -= actualLost * unitHp;
    if (group.counts[type] <= 0) {
      group.counts[type] = 0;
      group.damagePool[type] = 0;
    }
  }
}

/**
 * Checks whether two drone groups cover overlapping regional hexes.
 */
function groupsShareRegion(a: DroneGroup, b: DroneGroup): boolean {
  if (a.returning || b.returning) return false;
  if (a.targetProvinceId === b.targetProvinceId) return true;
  const setA = new Set(a.regionProvinceIds);
  for (const pid of b.regionProvinceIds) {
    if (setA.has(pid)) return true;
  }
  return false;
}

export interface DroneTickResult {
  groups: DroneGroup[];
  returnedToPlayer: DroneCounts;
}

/**
 * Advances all deployed drone groups by 1 game day:
 * 1) Resolves hidden RPS air combat between hostile groups sharing a region (~6 hexes).
 * 2) When sky is clear (!inCombat), consumes 1 FPV every 2 game days of active duty.
 * 3) Moves returning groups smoothly back to their launcher and refunds remaining drones to stock.
 */
export function stepDroneGroupsDaily(
  groups: DroneGroup[],
  areAtWar: (aCountryId: string, bCountryId: string) => boolean,
  playerCountryId: string | null
): DroneTickResult {
  const next: DroneGroup[] = groups.map((g) => ({
    ...g,
    counts: { ...g.counts },
    levels: { ...g.levels },
    damagePool: { ...g.damagePool },
    inCombat: false,
  }));
  const returnedToPlayer: DroneCounts = { fpv: 0, interceptor: 0, bomber: 0 };

  // 1. Mark active air battles & accumulate damage
  const dmgQueue = new Map<string, DroneCounts>();
  const ensureDmg = (id: string): DroneCounts => {
    let entry = dmgQueue.get(id);
    if (!entry) {
      entry = { fpv: 0, interceptor: 0, bomber: 0 };
      dmgQueue.set(id, entry);
    }
    return entry;
  };

  for (let i = 0; i < next.length; i++) {
    for (let j = i + 1; j < next.length; j++) {
      const a = next[i];
      const b = next[j];
      if (a.countryId === b.countryId) continue;
      if (!areAtWar(a.countryId, b.countryId)) continue;
      if (!groupsShareRegion(a, b)) continue;
      if (getTotalDroneCount(a.counts) <= 0 || getTotalDroneCount(b.counts) <= 0) continue;

      a.inCombat = true;
      b.inCombat = true;

      // Exchange RPS damage simultaneously (pick highest-value opposing target first per RPS)
      const types: DroneType[] = ['fpv', 'interceptor', 'bomber'];
      for (const atkType of types) {
        const aCnt = a.counts[atkType];
        if (aCnt > 0) {
          const baseAtk = getHiddenUnitAtk(atkType, a.levels[atkType]) * aCnt;
          const bAlive = types.filter((t) => b.counts[t] > 0);
          if (bAlive.length > 0) {
            // Focus best counter target first (e.g. Interceptors prioritize FPV; FPV prioritizes Bomber; Bomber prioritizes Interceptor)
            const target = bAlive.sort(
              (t1, t2) =>
                DRONE_HIDDEN_STATS[atkType].multVs[t2] - DRONE_HIDDEN_STATS[atkType].multVs[t1]
            )[0];
            ensureDmg(b.id)[target] += baseAtk * DRONE_HIDDEN_STATS[atkType].multVs[target];
          }
        }

        const bCnt = b.counts[atkType];
        if (bCnt > 0) {
          const baseAtk = getHiddenUnitAtk(atkType, b.levels[atkType]) * bCnt;
          const aAlive = types.filter((t) => a.counts[t] > 0);
          if (aAlive.length > 0) {
            const target = aAlive.sort(
              (t1, t2) =>
                DRONE_HIDDEN_STATS[atkType].multVs[t2] - DRONE_HIDDEN_STATS[atkType].multVs[t1]
            )[0];
            ensureDmg(a.id)[target] += baseAtk * DRONE_HIDDEN_STATS[atkType].multVs[target];
          }
        }
      }
    }
  }

  for (const g of next) {
    const incoming = dmgQueue.get(g.id);
    if (incoming) {
      applyHiddenDamageToGroup(g, 'fpv', incoming.fpv);
      applyHiddenDamageToGroup(g, 'interceptor', incoming.interceptor);
      applyHiddenDamageToGroup(g, 'bomber', incoming.bomber);
    }
  }

  // 2. Duty consumption & returning movement
  const surviving: DroneGroup[] = [];
  for (const g of next) {
    if (getTotalDroneCount(g.counts) <= 0) continue;

    if (g.returning) {
      g.returnProgress = Math.min(1, g.returnProgress + 0.34);
      g.x = g.x + (g.originX - g.x) * Math.min(1, 0.45);
      g.y = g.y + (g.originY - g.y) * Math.min(1, 0.45);
      if (g.returnProgress >= 1) {
        if (g.countryId === playerCountryId) {
          returnedToPlayer.fpv += g.counts.fpv;
          returnedToPlayer.interceptor += g.counts.interceptor;
          returnedToPlayer.bomber += g.counts.bomber;
        }
        continue;
      }
      surviving.push(g);
      continue;
    }

    // Clear-sky FPV duty rule: 1 FPV consumed every 2 game days
    if (!g.inCombat && g.counts.fpv > 0) {
      g.fpvDutyDayCounter += 1;
      if (g.fpvDutyDayCounter >= 2) {
        g.fpvDutyDayCounter = 0;
        g.counts.fpv = Math.max(0, g.counts.fpv - 1);
      }
    }

    if (getTotalDroneCount(g.counts) > 0) {
      surviving.push(g);
    }
  }

  return { groups: surviving, returnedToPlayer };
}

/**
 * Rule: -2 FPV drones instantly deducted from a friendly group covering a province
 * where an enemy division was just destroyed.
 */
export function consumeFpvOnEnemyKill(
  groups: DroneGroup[],
  provinceId: number,
  friendlyCountryId: string
): DroneGroup[] {
  let remainingCost = 2;
  return groups
    .map((g) => {
      if (remainingCost <= 0 || g.returning || g.inCombat) return g;
      if (g.countryId !== friendlyCountryId) return g;
      if (g.counts.fpv <= 0) return g;
      if (!g.regionProvinceIds.includes(provinceId)) return g;
      const take = Math.min(g.counts.fpv, remainingCost);
      remainingCost -= take;
      return {
        ...g,
        counts: { ...g.counts, fpv: g.counts.fpv - take },
      };
    })
    .filter((g) => getTotalDroneCount(g.counts) > 0);
}

/**
 * Calculates land combat buffs for divisions belonging to `countryId` fighting inside `provinceId`:
 * - Active FPV (ONLY when sky is clear / !inCombat): direct attack bonus (+8%..+35%).
 * - Active Heavy Bomber / EW: +10% defense bonus (+up to +16% with larger wing).
 */
export function getDroneCombatBuffsForProvince(
  groups: DroneGroup[],
  countryId: string,
  provinceId: number
): { attackBonusPct: number; defenseBonusPct: number } {
  let activeFpv = 0;
  let hasBomberEw = false;
  let extraBombers = 0;

  for (const g of groups) {
    if (g.returning || g.countryId !== countryId) continue;
    if (!g.regionProvinceIds.includes(provinceId)) continue;
    if (!g.inCombat && g.counts.fpv > 0) {
      activeFpv += g.counts.fpv;
    }
    if (g.counts.bomber > 0) {
      hasBomberEw = true;
      extraBombers += g.counts.bomber;
    }
  }

  const attackBonusPct = activeFpv > 0 ? Math.min(35, 8 + activeFpv * 3) : 0;
  const defenseBonusPct = hasBomberEw ? Math.min(16, 10 + Math.floor(extraBombers / 2)) : 0;
  return { attackBonusPct, defenseBonusPct };
}
