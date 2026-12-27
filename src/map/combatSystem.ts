import type { Language } from '../data/content';
import {
  TRUCE_DURATION_DAYS,
  type ActiveTruce,
  type ActiveWar,
} from '../data/strategyData';
import type { DivisionUnit } from './divisionMovement';
import type { CountryData, GeneratedVoronoiWorld } from './provinceGenerator';
import { getDroneCombatBuffsForProvince, type DroneGroup } from '../game/droneSystem';
import { getAirCasAttackBuffForProvince, type AirSquadronGroup } from '../game/airforceSystem';

export const MAX_RETREATS = 2;
export const RETREAT_EXHAUSTION_DAYS = 6;
export const RETREAT_RECOVERY_DAYS = 10;
export const RETREAT_RECOVERY_HP = 70;

export interface ActiveBattle {
  id: string;
  defenderProvinceId: number;
  defenderCountryId: string;
  defenderIds: string[];
  attackerCountryId: string;
  attackerIds: string[];
  attackerProvinceIds: number[];
  flankDirections: number;
  flankBonusPct: number;
  encirclementDefPenaltyPct: number;
  winProbabilityPct: number;
  isEncircled: boolean;
  daysActive: number;
}

export interface ProvinceCaptureEvent {
  provinceId: number;
  oldOwnerCountryId: string;
  newOwnerCountryId: string;
  newOwnerColor: string;
  victoriousAttackerIds: string[];
}

export interface CombatEventNotice {
  type: 'battle_start' | 'flank' | 'retreat' | 'encircled_kill' | 'capture';
  message: string;
  provinceId: number;
}

export interface CombatTickResult {
  divisions: DivisionUnit[];
  battles: ActiveBattle[];
  captures: ProvinceCaptureEvent[];
  notices: CombatEventNotice[];
}

/**
 * Checks whether two countries are currently in an active war.
 */
export function areCountriesAtWar(
  wars: ActiveWar[],
  countryA: string,
  countryB: string
): boolean {
  if (countryA === countryB) return false;
  for (const w of wars) {
    if (w.status !== 'active') continue;
    if (
      (w.aggressorId === countryA && w.defenderId === countryB) ||
      (w.defenderId === countryA && w.aggressorId === countryB)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether an active post-peace truce blocks war between two countries.
 */
export function hasActiveTruce(
  truces: ActiveTruce[],
  countryA: string,
  countryB: string,
  currentDay: number
): boolean {
  if (countryA === countryB) return false;
  for (const t of truces) {
    if (t.untilDay <= currentDay) continue;
    if (
      (t.countryA === countryA && t.countryB === countryB) ||
      (t.countryB === countryA && t.countryA === countryB)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Adds or extends a post-peace truce between two countries (default 75 game days).
 */
export function addTruce(
  truces: ActiveTruce[],
  countryA: string,
  countryB: string,
  currentDay: number,
  durationDays = TRUCE_DURATION_DAYS
): ActiveTruce[] {
  const untilDay = currentDay + durationDays;
  const active = truces.filter(
    (t) =>
      t.untilDay > currentDay &&
      !(
        (t.countryA === countryA && t.countryB === countryB) ||
        (t.countryB === countryA && t.countryA === countryB)
      )
  );
  active.push({ countryA, countryB, untilDay });
  return active;
}

/**
 * Canonical war declaration guard: prevents duplicate war declarations and respects truces.
 * Immediately returns war: null without mutating state or emitting news if already at war or under truce.
 */
export function areCountriesAllied(
  aId: string,
  bId: string,
  alliedPairs?: ReadonlySet<string>
): boolean {
  if (!alliedPairs || aId === bId) return false;
  return alliedPairs.has(`${aId}:${bId}`) || alliedPairs.has(`${bId}:${aId}`);
}

export function declareWar(
  wars: ActiveWar[],
  truces: ActiveTruce[],
  attacker: CountryData,
  target: CountryData,
  currentDay: number,
  opts?: { initialPressure?: number; idPrefix?: string; isCivilWar?: boolean }
): { wars: ActiveWar[]; war: ActiveWar | null } {
  if (!attacker || !target || attacker.id === target.id) {
    return { wars, war: null };
  }
  if (areCountriesAtWar(wars, attacker.id, target.id)) {
    return { wars, war: null };
  }
  if (!opts?.isCivilWar && hasActiveTruce(truces, attacker.id, target.id, currentDay)) {
    return { wars, war: null };
  }
  const newWar: ActiveWar = {
    id: `${opts?.idPrefix ?? 'war'}_${currentDay}_${attacker.meta.code}_${target.meta.code}`,
    aggressorId: attacker.id,
    defenderId: target.id,
    aggressorCode: attacker.meta.code,
    defenderCode: target.meta.code,
    pressureScore: opts?.initialPressure ?? 0,
    status: 'active',
    startDay: currentDay,
    isCivilWar: opts?.isCivilWar,
  };
  return { wars: [...wars, newWar], war: newWar };
}

/**
 * Strict adjacency check: two provinces are adjacent ONLY if they appear in each other's
 * neighbor array (sharing a real frontier edge — never remote cross-tile jumps!).
 */
export function areProvincesStrictlyAdjacent(
  worldAdj: Map<number, number[]>,
  provA: number,
  provB: number
): boolean {
  if (provA === provB) return false;
  return (worldAdj.get(provA)?.includes(provB) ?? false);
}

/**
 * Builds a fast world-wide land adjacency graph connecting:
 * 1) Intra-country Voronoi Delaunay neighbors.
 * 2) Cross-border neighboring provinces between adjacent countries (for wars, flanking & pockets).
 */
export function buildWorldAdjacency(world: GeneratedVoronoiWorld): Map<number, number[]> {
  const adj = new Map<number, Set<number>>();
  for (const p of world.provinces) {
    adj.set(p.id, new Set());
  }

  // 1. Intra-country Delaunay edges (guaranteed connected inside every nation)
  for (const country of world.countries) {
    const provs = country.provinces;
    if (provs.length < 2) continue;
    const { triangles } = country.delaunay;
    const maxStepDist = Math.max(48, Math.min(240, Math.sqrt(country.totalArea) * 0.44));

    const link = (aId: number, bId: number, ax: number, ay: number, bx: number, by: number) => {
      if (aId === bId) return;
      if (Math.hypot(ax - bx, ay - by) > maxStepDist) return;
      adj.get(aId)?.add(bId);
      adj.get(bId)?.add(aId);
    };

    for (let t = 0; t < triangles.length; t += 3) {
      const i0 = triangles[t];
      const i1 = triangles[t + 1];
      const i2 = triangles[t + 2];
      const p0 = provs[i0];
      const p1 = provs[i1];
      const p2 = provs[i2];
      if (!p0 || !p1 || !p2) continue;
      link(p0.id, p1.id, p0.seedX, p0.seedY, p1.seedX, p1.seedY);
      link(p1.id, p2.id, p1.seedX, p1.seedY, p2.seedX, p2.seedY);
      link(p2.id, p0.id, p2.seedX, p2.seedY, p0.seedX, p0.seedY);
    }
  }

  // 2. Spatial-grid cross-border neighbor links (tight distance so ONLY genuinely touching borders link!)
  const cellSize = 48;
  const grid = new Map<string, number[]>();
  for (const p of world.provinces) {
    const gx = Math.floor(p.seedX / cellSize);
    const gy = Math.floor(p.seedY / cellSize);
    const k = `${gx},${gy}`;
    const arr = grid.get(k);
    if (arr) arr.push(p.id);
    else grid.set(k, [p.id]);
  }

  const polygonsShareEdge = (
    polyA: Array<[number, number]>,
    polyB: Array<[number, number]>
  ): boolean => {
    const eps = 3.2;
    for (let i = 0; i < polyA.length; i++) {
      const a0 = polyA[i];
      const a1 = polyA[(i + 1) % polyA.length];
      for (let j = 0; j < polyB.length; j++) {
        const b0 = polyB[j];
        const b1 = polyB[(j + 1) % polyB.length];
        const same =
          Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) <= eps &&
          Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) <= eps;
        const rev =
          Math.hypot(a0[0] - b1[0], a0[1] - b1[1]) <= eps &&
          Math.hypot(a1[0] - b0[0], a1[1] - b0[1]) <= eps;
        if (same || rev) return true;
        // Also accept any very close shared corner touch for clipped Voronoi seams
        const sharedA0 =
          Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) <= 2.4 ||
          Math.hypot(a0[0] - b1[0], a0[1] - b1[1]) <= 2.4;
        const sharedA1 =
          Math.hypot(a1[0] - b0[0], a1[1] - b0[1]) <= 2.4 ||
          Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) <= 2.4;
        if (sharedA0 && sharedA1) return true;
      }
    }
    return false;
  };

  // Fallback bbox check with tight seam margin for clipped national borders
  const maxBorderDistSq = 46 * 46;
  for (const p of world.provinces) {
    const gx = Math.floor(p.seedX / cellSize);
    const gy = Math.floor(p.seedY / cellSize);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const list = grid.get(`${gx + ox},${gy + oy}`);
        if (!list) continue;
        for (const otherId of list) {
          if (otherId <= p.id) continue;
          const o = world.provinces[otherId];
          if (!o || o.countryId === p.countryId) continue;
          const dx = o.seedX - p.seedX;
          const dy = o.seedY - p.seedY;
          const d2 = dx * dx + dy * dy;
          if (d2 <= maxBorderDistSq || (d2 <= 88 * 88 && polygonsShareEdge(p.polygon, o.polygon))) {
            adj.get(p.id)?.add(o.id);
            adj.get(o.id)?.add(p.id);
          }
        }
      }
    }
  }

  const out = new Map<number, number[]>();
  for (const [k, set] of adj) out.set(k, [...set]);
  return out;
}

/**
 * Finds a strictly FREE (zero divisions!) friendly retreat province:
 * - First checks direct adjacent friendly neighbors (depth 1).
 * - If all direct neighbors are occupied by other divisions, checks 1 tile further (depth 2).
 * - Never retreats onto an occupied hex! If no free hex exists, returns null (division destroyed).
 */
export function findRetreatProvince(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  defenderProvinceId: number,
  defenderCountryId: string,
  wars: ActiveWar[],
  alliedPairs?: ReadonlySet<string>
): number | null {
  const occupied = new Set<number>();
  for (let i = 0; i < divisions.length; i++) {
    const d = divisions[i];
    occupied.add(d.provinceId);
    if (d.isRetreating && d.retreatDestProvinceId !== null) {
      occupied.add(d.retreatDestProvinceId);
    }
  }

  // BFS depth 1 (adjacent) then depth 2 (1 tile away), strictly through friendly non-enemy hexes
  const queue: Array<{ id: number; depth: number }> = [{ id: defenderProvinceId, depth: 0 }];
  const visited = new Set<number>([defenderProvinceId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.depth >= 2) continue;
    const neighbors = worldAdj.get(curr.id) ?? [];
    for (const nId of neighbors) {
      if (visited.has(nId)) continue;
      visited.add(nId);
      const np = world.provinces[nId];
      if (!np || (np.countryId !== defenderCountryId && !areCountriesAllied(defenderCountryId, np.countryId, alliedPairs))) continue;
      const hasEnemy = divisions.some(
        (d) => d.provinceId === nId && areCountriesAtWar(wars, defenderCountryId, d.countryId)
      );
      if (hasEnemy) continue;
      // STRICT NO-STACKING: only allow retreating onto a completely unoccupied hex!
      if (!occupied.has(nId)) return nId;
      queue.push({ id: nId, depth: curr.depth + 1 });
    }
  }
  return null;
}

/**
 * Computes flanking bonus, defense penalty, daily DPS, and win % for a single battle.
 * - 1 attacking direction: 100% power (0% flank bonus).
 * - Each ADDITIONAL attacking direction (pincer!): +25% total damage & -15% defender defense!
 * - Encircled defender (no friendly retreat hex): extra -20% defense & instant destruction at 0 HP!
 */
export function evaluateBattleMetrics(
  battle: ActiveBattle,
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  wars: ActiveWar[],
  alliedPairs?: ReadonlySet<string>
): ActiveBattle {
  const divMap = new Map<string, DivisionUnit>();
  for (const d of divisions) divMap.set(d.id, d);

  const attackers = battle.attackerIds
    .map((id) => divMap.get(id))
    .filter(
      (d): d is DivisionUnit =>
        !!d &&
        d.hp > 0 &&
        !d.isRetreating &&
        areProvincesStrictlyAdjacent(worldAdj, d.provinceId, battle.defenderProvinceId)
    );
  const defenders = battle.defenderIds
    .map((id) => divMap.get(id))
    .filter(
      (d): d is DivisionUnit =>
        !!d && d.hp > 0 && !d.isRetreating && d.provinceId === battle.defenderProvinceId
    );

  const dirSet = new Set<number>();
  for (const a of attackers) dirSet.add(a.provinceId);
  const flankDirections = dirSet.size;
  const extraDirections = Math.max(0, flankDirections - 1);

  const retreatProv = findRetreatProvince(
    world,
    worldAdj,
    divisions,
    battle.defenderProvinceId,
    battle.defenderCountryId,
    wars,
    alliedPairs
  );
  const isEncircled = retreatProv === null;

  const flankBonusPct = extraDirections * 25;
  const encirclementDefPenaltyPct = Math.min(60, extraDirections * 15 + (isEncircled ? 20 : 0));

  const isUrbanBattle = isCityProvinceForCombat(world, battle.defenderProvinceId);
  const atkHasTanks = attackers.some((a) => a.type === 'tank');
  const defHasTanks = defenders.some((d) => d.type === 'tank');

  const totalAtkRaw = attackers.reduce(
    (s, a) => s + computeEffectiveUnitAttack(a, defenders, isUrbanBattle),
    0
  );
  const totalAtk = totalAtkRaw * (1 + flankBonusPct / 100);
  const avgAtkDef =
    attackers.length > 0
      ? attackers.reduce(
          (s, a) => s + computeEffectiveUnitDefense(a, false, defHasTanks, isUrbanBattle),
          0
        ) / attackers.length
      : 1;

  const totalDefAtk = defenders.reduce(
    (s, d) => s + computeEffectiveUnitAttack(d, attackers, isUrbanBattle),
    0
  );
  const avgDefDef =
    defenders.length > 0
      ? defenders.reduce(
          (s, d) => s + computeEffectiveUnitDefense(d, true, atkHasTanks, isUrbanBattle),
          0
        ) / defenders.length
      : 1;
  const effDefDef = Math.max(0.8, avgDefDef * (1 - encirclementDefPenaltyPct / 100));

  const atkDps = (totalAtk * 3.8) / Math.max(0.75, effDefDef / 4.2);
  const defDps = (totalDefAtk * 2.5) / Math.max(0.85, avgAtkDef / 4.0);

  const atkHp = attackers.reduce((s, a) => s + a.hp, 0);
  const defHp = defenders.reduce((s, d) => s + d.hp, 0);

  const timeToKillDef = atkDps > 0 ? defHp / atkDps : 999;
  const timeToKillAtk = defDps > 0 ? atkHp / defDps : 999;
  const winRatio = timeToKillAtk / Math.max(0.2, timeToKillAtk + timeToKillDef);
  const winProbabilityPct = Math.max(5, Math.min(95, Math.round(winRatio * 100)));

  return {
    ...battle,
    attackerIds: attackers.map((a) => a.id),
    defenderIds: defenders.map((d) => d.id),
    attackerProvinceIds: [...dirSet],
    flankDirections,
    flankBonusPct,
    encirclementDefPenaltyPct,
    winProbabilityPct,
    isEncircled,
  };
}

/**
 * Identifies whether a province hosts a capital or major white-dot city (for tank urban penalties).
 */
function isCityProvinceForCombat(world: GeneratedVoronoiWorld, provinceId: number): boolean {
  const prov = world.provinces[provinceId];
  return !!prov?.isCapital;
}

/**
 * Class-counter attack calculation:
 * - Anti-Tank deals massive bonus damage against Tank divisions (base * (1 + vsTankBonusPct/100))
 * - Against Infantry/Anti-Tank, AT uses its weak base attack (1.8 / 2.5 / 3.2)
 * - Tanks suffer urban penalty (-25%, reduced to -8% with 'Міська підтримка') inside city hexes
 */
export function computeEffectiveUnitAttack(
  unit: DivisionUnit,
  opponents: DivisionUnit[],
  isUrban: boolean
): number {
  let atk = unit.attack;
  if (unit.type === 'antitank' && opponents.length > 0) {
    const tankFraction = opponents.filter((o) => o.type === 'tank').length / opponents.length;
    if (tankFraction > 0) {
      const mult = 1 + (unit.vsTankBonusPct ?? 0) / 100;
      atk *= 1 + (mult - 1) * tankFraction;
    }
  } else if (unit.type === 'tank' && isUrban) {
    atk *= unit.urbanPenaltyReduction ? 0.92 : 0.75;
  }
  // HOI4 port-city supply rule: cut off from port => -35% attack in combat!
  if (unit.cutOffFromPort) {
    atk *= 0.65;
  }
  return atk;
}

/**
 * Class-counter defense calculation:
 * - Exhausted divisions suffer -50% defense
 * - Infantry gains trench defense bonus (+15%) when defending
 * - Anti-Tank gains ambush defense bonus (+20%) against tanks
 * - Tanks suffer urban defense penalty (-20%, reduced to -6% with 'Міська підтримка') in cities
 * - Cut off from port => -35% defense in combat!
 */
export function computeEffectiveUnitDefense(
  unit: DivisionUnit,
  isDefending: boolean,
  opponentsHaveTanks: boolean,
  isUrban: boolean,
  countryDefensePct = 0
): number {
  let def = unit.exhaustedDaysLeft > 0 ? unit.defense * 0.5 : unit.defense;
  if (isDefending && unit.type === 'infantry' && unit.trenchDefBonusPct > 0) {
    def *= 1 + unit.trenchDefBonusPct / 100;
  }
  if (unit.type === 'antitank' && opponentsHaveTanks && unit.vsTankDefBonusPct > 0) {
    def *= 1 + unit.vsTankDefBonusPct / 100;
  }
  if (unit.type === 'tank' && isUrban) {
    def *= unit.urbanPenaltyReduction ? 0.94 : 0.80;
  }
  if (countryDefensePct !== 0) {
    def *= Math.max(0.5, 1 + countryDefensePct / 100);
  }
  if (unit.cutOffFromPort) {
    def *= 0.65;
  }
  return def;
}

/**
 * Starts a new battle or adds an attacking division to an existing battle on the same hex (pincer!).
 */
export function registerAttackOrder(
  existingBattles: ActiveBattle[],
  attacker: DivisionUnit,
  defenderProvinceId: number,
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  wars: ActiveWar[],
  alliedPairs?: ReadonlySet<string>
): ActiveBattle[] {
  const defenderProv = world.provinces[defenderProvinceId];
  if (!defenderProv) return existingBattles;

  // NEVER attack an allied province or allied divisions
  if (areCountriesAllied(attacker.countryId, defenderProv.countryId, alliedPairs)) {
    return existingBattles;
  }

  // Locked divisions (already in combat, listed in any active battle, or retreating) CANNOT accept new attack orders
  if (attacker.inCombat || attacker.isRetreating) return existingBattles;
  const alreadyFighting = existingBattles.some(
    (b) => b.attackerIds.includes(attacker.id) || b.defenderIds.includes(attacker.id)
  );
  if (alreadyFighting) return existingBattles;

  // STRICT ADJACENT-ONLY COMBAT: forbid attacking across 1+ tiles (e.g. Rostov -> Donetsk)!
  if (!areProvincesStrictlyAdjacent(worldAdj, attacker.provinceId, defenderProvinceId)) {
    return existingBattles;
  }

  const defenders = divisions.filter(
    (d) =>
      d.provinceId === defenderProvinceId &&
      !d.isRetreating &&
      !areCountriesAllied(attacker.countryId, d.countryId, alliedPairs) &&
      areCountriesAtWar(wars, attacker.countryId, d.countryId)
  );
  if (defenders.length === 0) return existingBattles;

  // Remove attacker from any other battle it might have been participating in
  const cleaned = existingBattles
    .map((b) => ({
      ...b,
      attackerIds: b.attackerIds.filter((id) => id !== attacker.id),
    }))
    .filter((b) => b.attackerIds.length > 0 && b.defenderIds.length > 0);

  const targetIdx = cleaned.findIndex(
    (b) =>
      b.defenderProvinceId === defenderProvinceId &&
      b.attackerCountryId === attacker.countryId
  );

  let nextBattles: ActiveBattle[];
  if (targetIdx !== -1) {
    const existing = cleaned[targetIdx];
    const updatedAttackerIds = existing.attackerIds.includes(attacker.id)
      ? existing.attackerIds
      : [...existing.attackerIds, attacker.id];
    const updated: ActiveBattle = {
      ...existing,
      attackerIds: updatedAttackerIds,
      defenderIds: defenders.map((d) => d.id),
    };
    nextBattles = cleaned.map((b, i) => (i === targetIdx ? updated : b));
  } else {
    const fresh: ActiveBattle = {
      id: `bat_${defenderProvinceId}_${attacker.countryId}`,
      defenderProvinceId,
      defenderCountryId: defenders[0].countryId,
      defenderIds: defenders.map((d) => d.id),
      attackerCountryId: attacker.countryId,
      attackerIds: [attacker.id],
      attackerProvinceIds: [attacker.provinceId],
      flankDirections: 1,
      flankBonusPct: 0,
      encirclementDefPenaltyPct: 0,
      winProbabilityPct: 50,
      isEncircled: false,
      daysActive: 0,
    };
    nextBattles = [...cleaned, fresh];
  }

  return nextBattles.map((b) => evaluateBattleMetrics(b, world, worldAdj, divisions, wars, alliedPairs));
}

export function getBunkerDefenseBonusPct(level: number): number {
  if (level >= 3) return 65;
  if (level === 2) return 40;
  if (level === 1) return 20;
  return 0;
}

/**
 * Resolves one game day of active land battles, retreats, encirclement kills, and hex captures.
 */
export function resolveDailyCombat(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  battles: ActiveBattle[],
  wars: ActiveWar[],
  language: Language,
  droneGroups: DroneGroup[] = [],
  unsuppliedCountryIds: Set<string> = new Set(),
  cutOffDivisionIds: Set<string> = new Set(),
  countryDefenseBonusPct: Map<string, number> = new Map(),
  provinceBunkerLevels: Map<number, number> = new Map(),
  airSquadrons: AirSquadronGroup[] = [],
  alliedPairs?: ReadonlySet<string>
): CombatTickResult {
  const notices: CombatEventNotice[] = [];
  const captures: ProvinceCaptureEvent[] = [];
  const uk = language === 'uk';

  if (battles.length === 0) {
    // Even without active battles, keep noSupply & cutOffFromPort synced and respect 0 HP regen when unsupplied
    const syncedDivs = divisions.map((d) => {
      if (d.embarkedOnSquadronId) {
        return { ...d, noSupply: false, cutOffFromPort: false, inCombat: false, path: [], targetProvinceId: null };
      }
      const noSupply = unsuppliedCountryIds.has(d.countryId);
      const cutOffFromPort = cutOffDivisionIds.has(d.id);
      if (d.inCombat) {
        return { ...d, noSupply, cutOffFromPort, path: [], targetProvinceId: null, stepProgress: 0 };
      }
      return { ...d, noSupply, cutOffFromPort };
    });
    return { divisions: syncedDivs, battles: [], captures, notices };
  }

  // Clone mutable divisions map for clean atomic update
  const divMap = new Map<string, DivisionUnit>();
  for (const d of divisions) divMap.set(d.id, { ...d });
  const deadIds = new Set<string>();
  const retreatedIds = new Set<string>();
  const survivingBattles: ActiveBattle[] = [];

  for (const rawBattle of battles) {
    const currentDivs = [...divMap.values()].filter((d) => !deadIds.has(d.id));
    if (
      areCountriesAllied(rawBattle.attackerCountryId, rawBattle.defenderCountryId, alliedPairs) ||
      !areCountriesAtWar(wars, rawBattle.attackerCountryId, rawBattle.defenderCountryId)
    ) {
      continue;
    }

    const b = evaluateBattleMetrics(rawBattle, world, worldAdj, currentDivs, wars, alliedPairs);
    if (b.attackerIds.length === 0 || b.defenderIds.length === 0) continue;

    const attackers = b.attackerIds
      .map((id) => divMap.get(id))
      .filter((d): d is DivisionUnit => !!d && !deadIds.has(d.id));
    const defenders = b.defenderIds
      .map((id) => divMap.get(id))
      .filter((d): d is DivisionUnit => !!d && !deadIds.has(d.id));

    if (attackers.length === 0 || defenders.length === 0) continue;

    const isUrbanBattle = isCityProvinceForCombat(world, b.defenderProvinceId);
    const atkHasTanks = attackers.some((a) => a.type === 'tank');
    const defHasTanks = defenders.some((d) => d.type === 'tank');

    // Regional drone buffs: clear-sky FPV boosts attack, Heavy Bomber/EW grants +10% defense
    const atkDroneBuff = getDroneCombatBuffsForProvince(
      droneGroups,
      b.attackerCountryId,
      b.defenderProvinceId
    );
    const defDroneBuff = getDroneCombatBuffsForProvince(
      droneGroups,
      b.defenderCountryId,
      b.defenderProvinceId
    );

    const atkDefBonusPct = countryDefenseBonusPct.get(b.attackerCountryId) ?? 0;
    const bunkerDefBonusPct = getBunkerDefenseBonusPct(
      provinceBunkerLevels.get(b.defenderProvinceId) ?? 0
    );
    const defDefBonusPct =
      (countryDefenseBonusPct.get(b.defenderCountryId) ?? 0) + bunkerDefBonusPct;

    // Calculate daily damage exchange with AT-vs-Tank multiplier, trenches, urban penalty, flanking, drones, laws, port cut-off & exhaustion
    const atkCasBuffPct = getAirCasAttackBuffForProvince(
      airSquadrons,
      b.attackerCountryId,
      b.defenderProvinceId
    );
    const totalAtk =
      attackers.reduce((s, a) => s + computeEffectiveUnitAttack(a, defenders, isUrbanBattle), 0) *
      (1 + b.flankBonusPct / 100) *
      (1 + atkDroneBuff.attackBonusPct / 100) *
      (1 + atkCasBuffPct / 100);
    const avgAtkDef =
      (attackers.reduce(
        (s, a) => s + computeEffectiveUnitDefense(a, false, defHasTanks, isUrbanBattle, atkDefBonusPct),
        0
      ) /
        attackers.length) *
      (1 + atkDroneBuff.defenseBonusPct / 100);
    const totalDefAtk =
      defenders.reduce(
        (s, d) => s + computeEffectiveUnitAttack(d, attackers, isUrbanBattle),
        0
      ) *
      (1 + defDroneBuff.attackBonusPct / 100);
    const avgDefDef =
      (defenders.reduce(
        (s, d) => s + computeEffectiveUnitDefense(d, true, atkHasTanks, isUrbanBattle, defDefBonusPct),
        0
      ) /
        defenders.length) *
      (1 + defDroneBuff.defenseBonusPct / 100);
    const effDefDef = Math.max(0.8, avgDefDef * (1 - b.encirclementDefPenaltyPct / 100));

    const dmgToEachDef = Math.max(
      3,
      Math.round((totalAtk * 3.8) / Math.max(0.75, effDefDef / 4.2) / defenders.length)
    );
    const dmgToEachAtk = Math.max(
      2,
      Math.round((totalDefAtk * 2.5) / Math.max(0.85, avgAtkDef / 4.0) / attackers.length)
    );

    // Apply damage & HARD-LOCK participants on their hex (zero out any queued path to stop frontline skips!)
    for (const def of defenders) {
      def.hp = Math.max(0, def.hp - dmgToEachDef);
      def.org = Math.max(0, def.org - Math.round(dmgToEachDef * 0.7));
      def.inCombat = true;
      def.path = [];
      def.targetProvinceId = null;
      def.stepProgress = 0;
      def.daysSinceCombat = 0;
    }
    for (const atk of attackers) {
      atk.hp = Math.max(0, atk.hp - dmgToEachAtk);
      atk.org = Math.max(0, atk.org - Math.round(dmgToEachAtk * 0.6));
      atk.inCombat = true;
      atk.path = [];
      atk.targetProvinceId = null;
      atk.stepProgress = 0;
      atk.daysSinceCombat = 0;
      if (atk.hp <= 0) {
        deadIds.add(atk.id);
      }
    }

    // Handle defeated defenders:
    // - If retreatCount >= MAX_RETREATS => DESTROYED (cannot retreat forever!)
    // - Else if safe adjacent friendly hex exists => locked auto-retreat + exhaustion debuff (-50% def/speed)
    // - Else (encircled) => instant destruction!
    const remainingDefenders: string[] = [];
    const defProv = world.provinces[b.defenderProvinceId];
    for (const def of defenders) {
      if (def.hp > 0) {
        remainingDefenders.push(def.id);
        continue;
      }
      if ((def.retreatCount ?? 0) >= MAX_RETREATS) {
        deadIds.add(def.id);
        notices.push({
          type: 'encircled_kill',
          provinceId: b.defenderProvinceId,
          message: uk
            ? `ЗНИЩЕНО! Дивізія в ${defProv?.code ?? ''} вичерпала ліміт відступів і розформована!`
            : `DESTROYED! Exhausted division in ${defProv?.code ?? ''} exceeded retreat limit!`,
        });
        continue;
      }

      const retreatProvId = findRetreatProvince(
        world,
        worldAdj,
        [...divMap.values()].filter((d) => !deadIds.has(d.id)),
        b.defenderProvinceId,
        def.countryId,
        wars,
        alliedPairs
      );
      if (retreatProvId !== null) {
        const rp = world.provinces[retreatProvId];
        if (rp) {
          def.retreatCount = (def.retreatCount ?? 0) + 1;
          def.exhaustedDaysLeft = RETREAT_EXHAUSTION_DAYS;
          def.daysSinceCombat = 0;
          def.inCombat = false;
          def.isRetreating = true;
          def.retreatDestProvinceId = retreatProvId;
          def.path = [retreatProvId];
          def.targetProvinceId = retreatProvId;
          def.stepProgress = 0;
          def.facing = rp.seedX < def.x ? -1 : 1;
          def.hp = 12; // Retreats with minimal HP and severe exhaustion debuff
          def.org = 18;
          retreatedIds.add(def.id);
          notices.push({
            type: 'retreat',
            provinceId: retreatProvId,
            message: uk
              ? `Дивізія відступає з ${defProv?.code ?? ''} (виснаження ${RETREAT_EXHAUSTION_DAYS} дн., відступ ${def.retreatCount}/${MAX_RETREATS})!`
              : `Division retreating from ${defProv?.code ?? ''} (exhausted ${RETREAT_EXHAUSTION_DAYS}d, retreat ${def.retreatCount}/${MAX_RETREATS})!`,
          });
        }
      } else {
        // ENCIRCLED (КОТЕЛ): completely destroyed!
        deadIds.add(def.id);
        notices.push({
          type: 'encircled_kill',
          provinceId: b.defenderProvinceId,
          message: uk
            ? `КОТЕЛ! Ворожу дивізію в ${defProv?.code ?? ''} повністю знищено!`
            : `ENCIRCLED! Enemy division in ${defProv?.code ?? ''} wiped out!`,
        });
      }
    }

    const livingAttackers = attackers.filter((a) => !deadIds.has(a.id));

    // If all defenders are cleared -> CAPTURE hex & advance winning attacker!
    if (remainingDefenders.length === 0 && livingAttackers.length > 0 && defProv) {
      const winnerCountry: CountryData | undefined = world.countryById.get(b.attackerCountryId);
      const oldOwnerId = defProv.countryId;
      if (winnerCountry) {
        defProv.countryId = winnerCountry.id;
        defProv.owner = winnerCountry.id;
        defProv.countryMeta = winnerCountry.meta;
        defProv.politicalHex = winnerCountry.meta.color;
        captures.push({
          provinceId: defProv.id,
          oldOwnerCountryId: oldOwnerId,
          newOwnerCountryId: winnerCountry.id,
          newOwnerColor: winnerCountry.meta.color,
          victoriousAttackerIds: livingAttackers.map((a) => a.id),
        });
      }

      // Advance the healthiest victorious attacker immediately into the conquered hex
      livingAttackers.sort((a, z) => z.hp - a.hp);
      const lead = livingAttackers[0];
      lead.provinceId = defProv.id;
      lead.x = defProv.seedX;
      lead.y = defProv.seedY;
      lead.path = [];
      lead.targetProvinceId = null;
      lead.stepProgress = 0;
      lead.inCombat = false;

      // Release assisting pincer units from combat lock
      for (let i = 1; i < livingAttackers.length; i++) {
        livingAttackers[i].path = [];
        livingAttackers[i].targetProvinceId = null;
        livingAttackers[i].stepProgress = 0;
        livingAttackers[i].inCombat = false;
      }

      notices.push({
        type: 'capture',
        provinceId: defProv.id,
        message: uk
          ? `${winnerCountry?.meta.uk ?? ''} захопила ${defProv.code}!`
          : `${winnerCountry?.meta.en ?? ''} captured ${defProv.code}!`,
      });
      continue;
    }

    // Battle continues to next day
    if (livingAttackers.length > 0 && remainingDefenders.length > 0) {
      survivingBattles.push(
        evaluateBattleMetrics(
          {
            ...b,
            attackerIds: livingAttackers.map((a) => a.id),
            defenderIds: remainingDefenders,
            daysActive: b.daysActive + 1,
          },
          world,
          worldAdj,
          [...divMap.values()].filter((d) => !deadIds.has(d.id)),
          wars,
          alliedPairs
        )
      );
    }
  }

  // Sync combat locks, tick exhaustion debuff, peaceful recovery & retreatCount reset (10d + HP > 70)
  const activeBattleUnitIds = new Set<string>();
  for (const b of survivingBattles) {
    for (const id of b.attackerIds) activeBattleUnitIds.add(id);
    for (const id of b.defenderIds) activeBattleUnitIds.add(id);
  }
  for (const d of divMap.values()) {
    if (deadIds.has(d.id)) continue;
    if (d.embarkedOnSquadronId) {
      d.noSupply = false;
      d.cutOffFromPort = false;
      d.inCombat = false;
      continue;
    }
    const isUnsupplied = unsuppliedCountryIds.has(d.countryId);
    const isCutOff = cutOffDivisionIds.has(d.id);
    d.noSupply = isUnsupplied;
    d.cutOffFromPort = isCutOff;

    if (activeBattleUnitIds.has(d.id)) {
      d.inCombat = true;
      d.path = [];
      d.targetProvinceId = null;
      d.stepProgress = 0;
      d.daysSinceCombat = 0;
      continue;
    }
    d.inCombat = false;
    if (retreatedIds.has(d.id)) continue;

    if (d.exhaustedDaysLeft > 0) {
      d.exhaustedDaysLeft = Math.max(0, d.exhaustedDaysLeft - 1);
    }
    if (!d.isRetreating) {
      const capHp = d.maxHp || 100;
      d.daysSinceCombat = (d.daysSinceCombat ?? 0) + 1;
      // Zero supply (Military = 0, deficit + empty stock, OR cut off from coastal port city) => HP regeneration = 0!
      if (!isUnsupplied && !isCutOff) {
        if (d.hp < capHp) d.hp = Math.min(capHp, d.hp + 2);
        if (d.org < 100) d.org = Math.min(100, d.org + 4);
      }
      if (
        d.retreatCount > 0 &&
        d.daysSinceCombat >= RETREAT_RECOVERY_DAYS &&
        d.hp > RETREAT_RECOVERY_HP
      ) {
        d.retreatCount = 0;
      }
    }
  }

  const nextDivisions = [...divMap.values()].filter((d) => !deadIds.has(d.id));
  return {
    divisions: nextDivisions,
    battles: survivingBattles,
    captures,
    notices,
  };
}
