import {
  computeDivisionStats,
  computeInitialEconomy,
  getAntiTankTechLevel,
  getCountryWhiteDotCityIds,
  getTankTechLevel,
  type LandDivisionType,
} from '../data/strategyData';
import type {
  CountryData,
  GeneratedVoronoiWorld,
  VoronoiProvince,
} from './provinceGenerator';

export type DivisionType = LandDivisionType;

export interface DivisionUnit {
  id: string;
  countryId: string;
  countryColor: string;
  type: DivisionType;
  modelLevel: number; // 1..4 infantry/tank, 1..3 antitank
  provinceId: number;
  // Active march state (HOI4-style province-to-province movement)
  targetProvinceId: number | null;
  path: number[]; // Ordered queue of province IDs starting AFTER current province
  stepProgress: number; // 0..1 interpolation toward path[0]
  // Visual world coordinates (interpolated smoothly)
  x: number;
  y: number;
  facing: 1 | -1;
  // Dynamic stats computed from unit tier + side buff techs
  attack: number;
  defense: number;
  speed: number;
  hp: number; // 0..maxHp
  maxHp: number;
  org: number; // 0..100
  vsTankBonusPct: number;
  trenchDefBonusPct: number;
  vsTankDefBonusPct: number;
  urbanPenaltyReduction: boolean;
  // Retreat & exhaustion balance
  retreatCount: number; // 0..MAX_RETREATS; resets after 10 peaceful days with HP > 70
  exhaustedDaysLeft: number; // >0 => defense & speed reduced by 50%
  daysSinceCombat: number; // Tracks peaceful recovery days
  inCombat: boolean; // Locked on hex while actively fighting
  isRetreating: boolean; // Locked on auto-retreat route to safe rear hex
  retreatDestProvinceId: number | null;
  noSupply?: boolean; // True when Military funding = 0 (or deficit + zero equipment): 0 HP regen, -50% speed
  cutOffFromPort?: boolean; // True when landed division lacks a coastal port city & land link to homeland (0% supply: 0 regen, -50% speed, -35% atk/def)
  embarkedOnSquadronId?: string | null; // Non-null while carried at sea by a Transport or Battleship squadron
}

/**
 * Central guard enforcing that divisions in active combat or retreat cannot
 * receive movement/attack orders from player, multiplayer client, or AI.
 */
export function canIssueDivisionOrder(
  unit: DivisionUnit
): { allowed: boolean; reason: 'in_combat' | 'retreating' | null } {
  if (unit.inCombat) return { allowed: false, reason: 'in_combat' };
  if (unit.isRetreating) return { allowed: false, reason: 'retreating' };
  return { allowed: true, reason: null };
}

/**
 * Builds a land adjacency graph among a country's Voronoi provinces using
 * Delaunay triangle edges (two provinces sharing a Voronoi border edge are adjacent!).
 * Filters out huge sea-gap jumps so divisions can only walk along connected territory.
 */
export function buildCountryAdjacency(country: CountryData): Map<number, number[]> {
  const adj = new Map<number, Set<number>>();
  const provs = country.provinces;
  for (const p of provs) adj.set(p.id, new Set());

  const { triangles } = country.delaunay;
  const maxStepDist = Math.max(48, Math.min(240, Math.sqrt(country.totalArea) * 0.42));

  const link = (i: number, j: number) => {
    const a = provs[i];
    const b = provs[j];
    if (!a || !b || a.id === b.id) return;
    const dx = a.seedX - b.seedX;
    const dy = a.seedY - b.seedY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxStepDist) return;
    adj.get(a.id)?.add(b.id);
    adj.get(b.id)?.add(a.id);
  };

  for (let t = 0; t < triangles.length; t += 3) {
    const i0 = triangles[t];
    const i1 = triangles[t + 1];
    const i2 = triangles[t + 2];
    link(i0, i1);
    link(i1, i2);
    link(i2, i0);
  }

  const out = new Map<number, number[]>();
  for (const [k, set] of adj) out.set(k, [...set]);
  return out;
}

/**
 * Helper to check if a province belongs to the moving country or any allied country.
 */
export function isCountrySelfOrAllied(
  ownerCountryId: string,
  moverCountryId: string,
  alliedIds?: ReadonlySet<string>
): boolean {
  if (ownerCountryId === moverCountryId) return true;
  return alliedIds ? alliedIds.has(ownerCountryId) : false;
}

/**
 * HOI4-style land pathfinding (BFS shortest province chain inside the allowed adjacency graph).
 * Supports routing freely through allied territory via `canTraverse`.
 */
export function findProvincePath(
  adjacency: Map<number, number[]>,
  startId: number,
  goalId: number,
  canTraverse?: (provinceId: number) => boolean
): number[] | null {
  if (startId === goalId) return [];
  if (!adjacency.has(startId) || !adjacency.has(goalId)) return null;

  const queue: number[] = [startId];
  const visited = new Set<number>([startId]);
  const parent = new Map<number, number>();

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adjacency.get(curr) ?? [];
    for (const next of neighbors) {
      if (visited.has(next)) continue;
      // Enforce strict step-by-step adjacency: forbid passing THROUGH blocked enemy/neutral hexes!
      if (next !== goalId && canTraverse && !canTraverse(next)) continue;
      visited.add(next);
      parent.set(next, curr);
      if (next === goalId) {
        const path: number[] = [];
        let node: number | undefined = goalId;
        while (node !== undefined && node !== startId) {
          path.push(node);
          node = parent.get(node);
        }
        path.reverse();
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function createDivisionUnit(
  country: CountryData,
  province: VoronoiProvince,
  type: DivisionType,
  idSuffix?: string,
  completedTechs: string[] = ['army_inf_1']
): DivisionUnit {
  const stats = computeDivisionStats(type, completedTechs);
  return {
    id: `div_${country.id}_${type}_${idSuffix ?? `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`}`,
    countryId: country.id,
    countryColor: country.meta.color,
    type,
    modelLevel: stats.level,
    provinceId: province.id,
    targetProvinceId: null,
    path: [],
    stepProgress: 0,
    x: province.seedX,
    y: province.seedY,
    facing: 1,
    attack: stats.attack,
    defense: stats.defense,
    speed: stats.speed,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    org: 100,
    vsTankBonusPct: stats.vsTankBonusPct,
    trenchDefBonusPct: stats.trenchDefBonusPct,
    vsTankDefBonusPct: stats.vsTankDefBonusPct,
    urbanPenaltyReduction: stats.urbanPenaltyReduction,
    retreatCount: 0,
    exhaustedDaysLeft: 0,
    daysSinceCombat: 0,
    inCombat: false,
    isRetreating: false,
    retreatDestProvinceId: null,
    noSupply: false,
  };
}

/**
 * Upgrades an existing division's model level, stats, maxHp, and side-buff flags
 * immediately when its country completes a main tier or side buff research.
 */
export function syncDivisionTechStats(unit: DivisionUnit, completedTechs: string[]): DivisionUnit {
  const stats = computeDivisionStats(unit.type, completedTechs);
  const oldMax = unit.maxHp || 100;
  const hpBonus = Math.max(0, stats.maxHp - oldMax);
  return {
    ...unit,
    modelLevel: stats.level,
    attack: stats.attack,
    defense: stats.defense,
    speed: stats.speed,
    maxHp: stats.maxHp,
    hp: Math.min(stats.maxHp, unit.hp + hpBonus),
    vsTankBonusPct: stats.vsTankBonusPct,
    trenchDefBonusPct: stats.trenchDefBonusPct,
    vsTankDefBonusPct: stats.vsTankDefBonusPct,
    urbanPenaltyReduction: stats.urbanPenaltyReduction,
  };
}

export function spawnInitialDivisions(
  country: CountryData,
  infantryCount: number,
  tankCount = 0,
  idPrefix = 'div',
  world?: GeneratedVoronoiWorld,
  worldAdj?: Map<number, number[]>,
  completedTechs: string[] = ['army_inf_1'],
  atCount = 0
): DivisionUnit[] {
  const result: DivisionUnit[] = [];
  const totalRequested = infantryCount + atCount + tankCount;
  if (country.provinces.length === 0 || totalRequested <= 0) {
    return result;
  }

  // Strictly enforce max 1 division per 1 hex
  const maxSpawn = Math.min(totalRequested, country.provinces.length);
  const usedProvIds = new Set<number>();
  const provById = new Map<number, VoronoiProvince>();
  for (const p of country.provinces) provById.set(p.id, p);

  const capProv =
    country.provinces.find((p) => p.id === country.capitalProvinceId) ??
    country.provinces.find((p) => p.isCapital) ??
    country.provinces[0];

  const cityIds = getCountryWhiteDotCityIds(country);
  const cityIdSet = new Set<number>(cityIds);

  // Target quotas: 30% capital defense, 50% borders with major/all neighbors, 20% rear white-dot cities
  const capQuota = maxSpawn === 1 ? 1 : Math.max(1, Math.round(maxSpawn * 0.3));
  const reserveQuota = maxSpawn >= 3 ? Math.max(1, Math.round(maxSpawn * 0.2)) : 0;
  const borderQuota = Math.max(0, maxSpawn - capQuota - reserveQuota);

  const chosenCapital: VoronoiProvince[] = [];
  const chosenBorder: VoronoiProvince[] = [];
  const chosenReserve: VoronoiProvince[] = [];

  const claim = (p: VoronoiProvince, bucket: VoronoiProvince[]) => {
    if (usedProvIds.has(p.id) || usedProvIds.size >= maxSpawn) return false;
    usedProvIds.add(p.id);
    bucket.push(p);
    return true;
  };

  // --- ZONE 1 (30%): Capital & immediate free neighboring hexes ---
  claim(capProv, chosenCapital);
  if (chosenCapital.length < capQuota) {
    const capCandidates = new Set<number>();
    if (worldAdj) {
      const queue: number[] = [capProv.id];
      const visited = new Set<number>([capProv.id]);
      while (queue.length > 0 && capCandidates.size < capQuota * 3) {
        const curr = queue.shift()!;
        for (const npId of worldAdj.get(curr) ?? []) {
          if (visited.has(npId) || !provById.has(npId)) continue;
          visited.add(npId);
          capCandidates.add(npId);
          queue.push(npId);
        }
      }
    }
    const sortedCapRing = (capCandidates.size > 0
      ? [...capCandidates].map((id) => provById.get(id)!).filter(Boolean)
      : country.provinces.filter((p) => p.id !== capProv.id)
    ).sort((a, b) => {
      const da = (a.seedX - capProv.seedX) ** 2 + (a.seedY - capProv.seedY) ** 2;
      const db = (b.seedX - capProv.seedX) ** 2 + (b.seedY - capProv.seedY) ** 2;
      return da - db;
    });
    for (const p of sortedCapRing) {
      if (chosenCapital.length >= capQuota) break;
      claim(p, chosenCapital);
    }
  }

  // --- ZONE 2 (50%): Even distribution along ALL borders with neighbors (round-robin by neighbor & angle!) ---
  const bordersByNeighbor = new Map<string, VoronoiProvince[]>();
  const neighborCountrySize = new Map<string, number>();
  if (world) {
    for (const c of world.countries) {
      neighborCountrySize.set(c.id, c.provinceCount);
    }
  }

  if (world && worldAdj) {
    for (const p of country.provinces) {
      if (usedProvIds.has(p.id)) continue;
      const seenNeighborsForHex = new Set<string>();
      for (const npId of worldAdj.get(p.id) ?? []) {
        const np = world.provinces[npId];
        if (!np || np.countryId === country.id) continue;
        if (seenNeighborsForHex.has(np.countryId)) continue;
        seenNeighborsForHex.add(np.countryId);
        const list = bordersByNeighbor.get(np.countryId);
        if (list) list.push(p);
        else bordersByNeighbor.set(np.countryId, [p]);
      }
    }
  }

  if (bordersByNeighbor.size > 0 && borderQuota > 0) {
    // Prioritize larger/major neighbors first (e.g. for RU: UA, FI, PL/Baltics, KZ, CN, etc.),
    // and round-robin so every border front receives units instead of stacking on one edge!
    const orderedNeighborEntries = [...bordersByNeighbor.entries()].sort((a, b) => {
      const sa = neighborCountrySize.get(a[0]) ?? 1;
      const sb = neighborCountrySize.get(b[0]) ?? 1;
      return sb - sa;
    });

    // Sort each neighbor's border hexes by compass angle so consecutive picks spread along the frontier
    for (const [, hexes] of orderedNeighborEntries) {
      hexes.sort(
        (a, b) =>
          Math.atan2(a.seedY - capProv.seedY, a.seedX - capProv.seedX) -
          Math.atan2(b.seedY - capProv.seedY, b.seedX - capProv.seedX)
      );
    }

    // Track already-placed coordinates to favor well-spaced border coverage (greedy max-min distance)
    const minDistSqToChosen = (p: VoronoiProvince, pool: VoronoiProvince[]) => {
      if (pool.length === 0) return Infinity;
      let minD2 = Infinity;
      for (const o of pool) {
        const d2 = (p.seedX - o.seedX) ** 2 + (p.seedY - o.seedY) ** 2;
        if (d2 < minD2) minD2 = d2;
      }
      return minD2;
    };

    let madeProgress = true;
    while (chosenBorder.length < borderQuota && madeProgress) {
      madeProgress = false;
      for (const [, hexes] of orderedNeighborEntries) {
        if (chosenBorder.length >= borderQuota) break;
        const available = hexes.filter((p) => !usedProvIds.has(p.id));
        if (available.length === 0) continue;
        // Pick the hex along this neighbor's border farthest from already-chosen border units
        let bestHex = available[0];
        let bestScore = -1;
        for (const h of available) {
          const score = minDistSqToChosen(h, chosenBorder);
          if (score > bestScore) {
            bestScore = score;
            bestHex = h;
          }
        }
        if (claim(bestHex, chosenBorder)) {
          madeProgress = true;
        }
      }
    }
  } else if (borderQuota > 0) {
    // Island or adjacency-less fallback: divide country perimeter into angular sectors from capital
    const sectors = Math.max(1, borderQuota);
    const bySector: VoronoiProvince[][] = Array.from({ length: sectors }, () => []);
    for (const p of country.provinces) {
      if (usedProvIds.has(p.id)) continue;
      const angle = Math.atan2(p.seedY - capProv.seedY, p.seedX - capProv.seedX) + Math.PI;
      const sectorIdx = Math.min(sectors - 1, Math.floor((angle / (Math.PI * 2)) * sectors));
      bySector[sectorIdx].push(p);
    }
    for (const sec of bySector) {
      sec.sort((a, b) => {
        const da = (a.seedX - capProv.seedX) ** 2 + (a.seedY - capProv.seedY) ** 2;
        const db = (b.seedX - capProv.seedX) ** 2 + (b.seedY - capProv.seedY) ** 2;
        return db - da; // Outer edge first
      });
    }
    let idx = 0;
    while (chosenBorder.length < borderQuota && idx < sectors * 3) {
      const sec = bySector[idx % sectors];
      const next = sec.find((p) => !usedProvIds.has(p.id));
      if (next) claim(next, chosenBorder);
      idx += 1;
    }
  }

  // --- ZONE 3 (20%): Strategic reserve in rear white-dot cities ---
  const rearCities = cityIds
    .map((id) => provById.get(id))
    .filter((p): p is VoronoiProvince => !!p && !usedProvIds.has(p.id));

  while (chosenReserve.length < reserveQuota && rearCities.length > 0) {
    let bestIdx = 0;
    let bestMinD2 = -1;
    const allChosen = [...chosenCapital, ...chosenBorder, ...chosenReserve];
    for (let i = 0; i < rearCities.length; i++) {
      const c = rearCities[i];
      if (usedProvIds.has(c.id)) continue;
      let minD2 = Infinity;
      for (const o of allChosen) {
        const d2 = (c.seedX - o.seedX) ** 2 + (c.seedY - o.seedY) ** 2;
        if (d2 < minD2) minD2 = d2;
      }
      if (minD2 > bestMinD2) {
        bestMinD2 = minD2;
        bestIdx = i;
      }
    }
    const picked = rearCities.splice(bestIdx, 1)[0];
    if (picked) claim(picked, chosenReserve);
  }

  // Fill any remaining quota across the best spaced free hexes (prioritizing white-dot cities, then max-min distance)
  if (usedProvIds.size < maxSpawn) {
    const remaining = country.provinces.filter((p) => !usedProvIds.has(p.id));
    while (usedProvIds.size < maxSpawn && remaining.length > 0) {
      const allChosen = [...chosenCapital, ...chosenBorder, ...chosenReserve];
      let bestIdx = 0;
      let bestScore = -1;
      for (let i = 0; i < remaining.length; i++) {
        const p = remaining[i];
        let minD2 = Infinity;
        for (const o of allChosen) {
          const d2 = (p.seedX - o.seedX) ** 2 + (p.seedY - o.seedY) ** 2;
          if (d2 < minD2) minD2 = d2;
        }
        const cityBoost = cityIdSet.has(p.id) ? 1.5 : 1.0;
        const score = minD2 * cityBoost;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      const next = remaining.splice(bestIdx, 1)[0];
      if (next) claim(next, chosenReserve);
    }
  }

  // STRICT TECH GATE: NEVER spawn tanks or AT for any nation lacking their Lv.1 tech!
  const allowedTankCount = getTankTechLevel(completedTechs) >= 1 ? tankCount : 0;
  const allowedAtCount = getAntiTankTechLevel(completedTechs) >= 1 ? atCount : 0;
  const tankSlotsTarget = Math.min(allowedTankCount, Math.max(0, maxSpawn - 1));
  const atSlotsTarget = Math.min(allowedAtCount, Math.max(0, maxSpawn - tankSlotsTarget - 1));
  const placedSlots: Array<{ prov: VoronoiProvince; zone: 'border' | 'capital' | 'reserve' }> = [
    ...chosenBorder.map((prov) => ({ prov, zone: 'border' as const })),
    ...chosenCapital.map((prov) => ({ prov, zone: 'capital' as const })),
    ...chosenReserve.map((prov) => ({ prov, zone: 'reserve' as const })),
  ];

  let tanksPlaced = 0;
  let atPlaced = 0;
  let infPlaced = 0;
  for (let i = 0; i < placedSlots.length; i++) {
    const { prov, zone } = placedSlots[i];
    const remaining = placedSlots.length - i;
    const shouldBeTank =
      tanksPlaced < tankSlotsTarget &&
      (zone === 'border' ? i % 3 === 0 || remaining <= tankSlotsTarget - tanksPlaced : true);
    const shouldBeAt =
      !shouldBeTank &&
      atPlaced < atSlotsTarget &&
      (zone === 'border' ? i % 3 === 1 || remaining <= atSlotsTarget - atPlaced : true);

    if (shouldBeTank) {
      tanksPlaced += 1;
      result.push(createDivisionUnit(country, prov, 'tank', `${idPrefix}_t_${tanksPlaced}`, completedTechs));
    } else if (shouldBeAt) {
      atPlaced += 1;
      result.push(createDivisionUnit(country, prov, 'antitank', `${idPrefix}_at_${atPlaced}`, completedTechs));
    } else {
      infPlaced += 1;
      result.push(createDivisionUnit(country, prov, 'infantry', `${idPrefix}_i_${infPlaced}`, completedTechs));
    }
  }

  return result;
}

/**
 * Spawns visible armies (infantry + anti-tank + tanks) for every nation in the world.
 */
export function spawnWorldDivisions(
  world: GeneratedVoronoiWorld,
  worldAdj?: Map<number, number[]>
): DivisionUnit[] {
  const all: DivisionUnit[] = [];
  for (let i = 0; i < world.countries.length; i++) {
    const country = world.countries[i];
    const init = computeInitialEconomy(country);
    const units = spawnInitialDivisions(
      country,
      init.divisions,
      init.tankDivisions,
      `w_${country.id}`,
      world,
      worldAdj,
      init.completedTechs,
      init.atDivisions
    );
    for (let u = 0; u < units.length; u++) {
      // Alternate starting facing subtly for natural map presence
      units[u].facing = (i + u) % 2 === 0 ? 1 : -1;
      all.push(units[u]);
    }
  }
  return all;
}

export function getProvinceById(
  world: GeneratedVoronoiWorld,
  provinceId: number
) {
  return world.provinces[provinceId] ?? null;
}

/**
 * Strict occupancy check: returns true if ANY division (excluding an optional unit ID)
 * currently stands on OR is actively retreating into the given province.
 */
export function isProvinceOccupied(
  divisions: DivisionUnit[],
  provinceId: number,
  excludeDivisionId?: string
): boolean {
  for (let i = 0; i < divisions.length; i++) {
    const d = divisions[i];
    if (d.id === excludeDivisionId) continue;
    if (d.provinceId === provinceId) return true;
    if (d.isRetreating && d.retreatDestProvinceId === provinceId) return true;
  }
  return false;
}

/**
 * Finds the nearest unoccupied friendly province starting from `originProvId` via BFS.
 * Guarantees spawns, retreats, and reinforcements NEVER stack 2+ divisions onto the same hex!
 */
export function findNearestFreeFriendlyProvince(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]> | null | undefined,
  divisions: DivisionUnit[],
  originProvId: number,
  countryId: string,
  maxDepth = 5,
  alliedIds?: ReadonlySet<string>
): number | null {
  const occupied = new Set<number>();
  for (let i = 0; i < divisions.length; i++) {
    occupied.add(divisions[i].provinceId);
    if (divisions[i].isRetreating && divisions[i].retreatDestProvinceId !== null) {
      occupied.add(divisions[i].retreatDestProvinceId!);
    }
  }

  const origin = world.provinces[originProvId];
  if (
    origin &&
    isCountrySelfOrAllied(origin.countryId, countryId, alliedIds) &&
    !occupied.has(originProvId)
  ) {
    return originProvId;
  }

  if (worldAdj) {
    const queue: Array<{ id: number; depth: number }> = [{ id: originProvId, depth: 0 }];
    const visited = new Set<number>([originProvId]);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr.depth >= maxDepth) continue;
      const neighbors = worldAdj.get(curr.id) ?? [];
      for (let i = 0; i < neighbors.length; i++) {
        const nid = neighbors[i];
        if (visited.has(nid)) continue;
        visited.add(nid);
        const np = world.provinces[nid];
        if (!np || !isCountrySelfOrAllied(np.countryId, countryId, alliedIds)) continue;
        if (!occupied.has(nid)) return nid;
        queue.push({ id: nid, depth: curr.depth + 1 });
      }
    }
  }

  // Fallback: any free province owned by this country closest to origin
  const refX = origin?.seedX ?? 0;
  const refY = origin?.seedY ?? 0;
  let bestId: number | null = null;
  let bestD2 = Infinity;
  for (let i = 0; i < world.provinces.length; i++) {
    const p = world.provinces[i];
    if (!p || p.countryId !== countryId || occupied.has(p.id)) continue;
    const d2 = (p.seedX - refX) ** 2 + (p.seedY - refY) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestId = p.id;
    }
  }
  return bestId;
}

export interface EvacuationResult {
  divisions: DivisionUnit[];
  evacuatedCount: number;
  disbandedCount: number;
}

/**
 * Evacuates all divisions belonging to `countryAId` standing on `countryBId`'s territory
 * (and vice versa) when a military alliance is dissolved.
 * Each stranded division moves to the nearest strictly unoccupied OWN hex of its home country.
 * If no free own hex exists at all, the cut-off division is disbanded (removed).
 */
export function evacuateDivisionsFromFormerAlly(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]> | null | undefined,
  divisions: DivisionUnit[],
  countryAId: string,
  countryBId: string
): EvacuationResult {
  if (!countryAId || !countryBId || countryAId === countryBId) {
    return { divisions, evacuatedCount: 0, disbandedCount: 0 };
  }

  let evacuatedCount = 0;
  let disbandedCount = 0;
  const working: DivisionUnit[] = divisions.map((d) => ({ ...d }));
  const keep: DivisionUnit[] = [];

  for (let i = 0; i < working.length; i++) {
    const div = working[i];
    const isA = div.countryId === countryAId;
    const isB = div.countryId === countryBId;
    if (!isA && !isB) {
      keep.push(div);
      continue;
    }

    const formerAllyId = isA ? countryBId : countryAId;
    const curProv = world.provinces[div.provinceId];
    const standingOnFormerAlly = curProv?.countryId === formerAllyId;

    if (!standingOnFormerAlly) {
      // Clear any queued march orders that cross into the former ally's territory
      const pathHitsFormerAlly = div.path.some((pid) => world.provinces[pid]?.countryId === formerAllyId);
      if (pathHitsFormerAlly) {
        div.path = [];
        div.targetProvinceId = null;
        div.stepProgress = 0;
      }
      keep.push(div);
      continue;
    }

    // Build live occupied snapshot from already-kept + remaining uninspected divisions (excluding this division)
    const others: DivisionUnit[] = [...keep, ...working.slice(i + 1)];
    const freeHomeProvId = findNearestFreeFriendlyProvince(
      world,
      worldAdj,
      others,
      div.provinceId,
      div.countryId,
      8,
      undefined // STRICT own home territory only — never onto former ally!
    );

    if (freeHomeProvId === null) {
      disbandedCount += 1;
      continue;
    }

    const destProv = world.provinces[freeHomeProvId];
    if (!destProv) {
      disbandedCount += 1;
      continue;
    }

    div.provinceId = destProv.id;
    div.x = destProv.seedX;
    div.y = destProv.seedY;
    div.path = [];
    div.targetProvinceId = null;
    div.stepProgress = 0;
    div.inCombat = false;
    div.isRetreating = false;
    div.retreatDestProvinceId = null;
    evacuatedCount += 1;
    keep.push(div);
  }

  return {
    divisions: keep,
    evacuatedCount,
    disbandedCount,
  };
}
