import { MAJOR_CITIES } from '../data/cities';
import type { SeparatistFlagSpec } from '../data/countries';
import { getCountryIdeology } from '../data/ideologiesData';
import type { Language } from '../data/content';
import {
  computeInitialEconomy,
  getNextFactoryBuildCost,
  type ActiveTruce,
  type ActiveWar,
  type IdeologyId,
} from '../data/strategyData';
import {
  addTruce,
  declareWar,
  type ActiveBattle,
} from '../map/combatSystem';
import { createDivisionUnit, type DivisionUnit } from '../map/divisionMovement';
import type { CountryData, GeneratedVoronoiWorld, VoronoiProvince } from '../map/provinceGenerator';
import type { AiCountryEconomy, WorldAiBrainState } from './aiController';
import { Delaunay } from 'd3-delaunay';

/**
 * Returns the ideologically opposite camp for rebel governments formed during a civil split.
 */
export function getOppositeIdeology(current: IdeologyId): IdeologyId {
  switch (current) {
    case 'nationalism':
    case 'authoritarianism':
    case 'militarism':
    case 'theocracy':
    case 'monarchism':
    case 'corporatism':
    case 'communism':
      return 'democracy';
    case 'democracy':
    default:
      return 'authoritarianism';
  }
}

export function isCapitalControlledBy(
  world: GeneratedVoronoiWorld,
  targetCountryId: string,
  controllerCountryId: string
): boolean {
  const target = world.countryById.get(targetCountryId);
  if (!target || target.capitalProvinceId === null) return false;
  const cap = world.provinces[target.capitalProvinceId];
  return !!cap && cap.countryId === controllerCountryId;
}

export interface CivilSplitResult {
  rebelCountry: CountryData;
  reassignedProvinceIds: number[];
  transferredDivisionIds: string[];
  war: ActiveWar | null;
  wars: ActiveWar[];
  divisions: DivisionUnit[];
  message: string;
}

/**
 * Shifts a hex color slightly to distinguish rebel splinter territories cleanly on the map.
 */
function tintRebelColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#b9584f';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Warm crimson-amber shift for clear visual contrast against the parent government
  const nr = Math.min(245, Math.round(r * 0.65 + 215 * 0.35));
  const ng = Math.max(40, Math.round(g * 0.58 + 76 * 0.42));
  const nb = Math.max(40, Math.round(b * 0.58 + 68 * 0.42));
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

/**
 * Triggered when a country's ORIGINAL capital is captured while it still owns >= 2 provinces:
 * splits the remaining nation into two warring ideological camps with a 3x economic collapse!
 */
export function triggerCivilSplitOnCapitalLoss(params: {
  world: GeneratedVoronoiWorld;
  brain: WorldAiBrainState | null;
  lostCapitalProvId: number;
  oldOwnerId: string;
  divisions: DivisionUnit[];
  wars: ActiveWar[];
  truces: ActiveTruce[];
  currentDay: number;
  language: Language;
  alreadySplitIds: Set<string>;
}): CivilSplitResult | null {
  const {
    world,
    brain,
    lostCapitalProvId,
    oldOwnerId,
    divisions,
    wars,
    truces,
    currentDay,
    language,
    alreadySplitIds,
  } = params;

  const parent = world.countryById.get(oldOwnerId);
  if (!parent || parent.capitalProvinceId !== lostCapitalProvId) return null;
  if (alreadySplitIds.has(oldOwnerId) || oldOwnerId.endsWith('_rebel')) return null;

  // Gather all provinces STILL owned by the old government
  const remainingProvs = world.provinces.filter((p) => p.countryId === oldOwnerId);
  if (remainingProvs.length < 2) return null;

  const lostCap = world.provinces[lostCapitalProvId];
  const refX = lostCap ? lostCap.seedX : remainingProvs[0].seedX;
  const refY = lostCap ? lostCap.seedY : remainingProvs[0].seedY;

  // Pick a connected side cluster (~40% of remaining provinces) farthest from the fallen capital
  remainingProvs.sort(
    (a, b) =>
      (b.seedX - refX) ** 2 +
      (b.seedY - refY) ** 2 -
      ((a.seedX - refX) ** 2 + (a.seedY - refY) ** 2)
  );
  const splitCount = Math.max(1, Math.min(remainingProvs.length - 1, Math.round(remainingProvs.length * 0.4)));
  const rebelProvs = remainingProvs.slice(0, splitCount);
  const parentRemainingProvs = remainingProvs.slice(splitCount);
  const rebelProvSet = new Set(rebelProvs.map((p) => p.id));

  // Determine opposite ideology for rebels
  const parentEcon = brain?.economies.get(oldOwnerId);
  const parentIdeology = parentEcon?.ideology ?? getCountryIdeology(parent.meta.code);
  const rebelIdeology = getOppositeIdeology(parentIdeology);

  const rebelId = `${oldOwnerId}_rebel`;
  const rebelColor = tintRebelColor(parent.meta.color);
  const rebelLabelEn =
    rebelIdeology === 'democracy'
      ? `Free ${parent.meta.en}`
      : `${parent.meta.en} Rebels`;
  const rebelLabelUk =
    rebelIdeology === 'democracy'
      ? `Вільна ${parent.meta.uk}`
      : `Повстанці (${parent.meta.uk})`;

  const rebelMeta = {
    ...parent.meta,
    en: rebelLabelEn,
    uk: rebelLabelUk,
    color: rebelColor,
  };

  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  const coords: number[] = [];
  for (const p of rebelProvs) {
    if (p.seedX < minX) minX = p.seedX;
    if (p.seedX > maxX) maxX = p.seedX;
    if (p.seedY < minY) minY = p.seedY;
    if (p.seedY > maxY) maxY = p.seedY;
    coords.push(p.seedX, p.seedY);
    p.countryId = rebelId;
    p.owner = rebelId;
    p.countryMeta = rebelMeta;
    p.politicalHex = rebelColor;
  }

  const rebelCapProv = rebelProvs[0];
  rebelCapProv.isCapital = true;

  const rebelDelaunay =
    coords.length >= 2 ? new Delaunay(coords) : parent.delaunay;

  const rebelCountry: CountryData = {
    id: rebelId,
    meta: rebelMeta,
    polygons: [],
    provinces: rebelProvs,
    delaunay: rebelDelaunay,
    minX,
    maxX,
    minY,
    maxY,
    labelX: (minX + maxX) / 2,
    labelY: (minY + maxY) / 2,
    totalArea: Math.max(100, (maxX - minX) * (maxY - minY)),
    provinceCount: rebelProvs.length,
    capitalProvinceId: rebelCapProv.id,
  };

  // Update world registries & rebuild parent's Delaunay so clicks NEVER hit a mismatched index
  parent.provinces = parentRemainingProvs;
  parent.provinceCount = parentRemainingProvs.length;
  if (parentRemainingProvs.length > 0) {
    const pCoords: number[] = [];
    for (const p of parentRemainingProvs) pCoords.push(p.seedX, p.seedY);
    parent.delaunay = new Delaunay(pCoords);
  }
  world.countries.push(rebelCountry);
  world.countryById.set(rebelId, rebelCountry);
  alreadySplitIds.add(oldOwnerId);

  // Move divisions standing inside rebel provinces (plus ensure rebels get ~35–40% of the army)
  const transferredIds = new Set<string>();
  const parentDivs = divisions.filter((d) => d.countryId === oldOwnerId);
  const desiredRebelDivs = Math.max(1, Math.min(parentDivs.length - 1, Math.round(parentDivs.length * 0.4)));
  for (const d of parentDivs) {
    if (rebelProvSet.has(d.provinceId)) transferredIds.add(d.id);
  }
  for (const d of parentDivs) {
    if (transferredIds.size >= desiredRebelDivs) break;
    if (!transferredIds.has(d.id)) transferredIds.add(d.id);
  }

  const nextDivisions: DivisionUnit[] = divisions.map((d) => {
    if (!transferredIds.has(d.id)) return d;
    const targetProv = rebelProvSet.has(d.provinceId)
      ? world.provinces[d.provinceId]
      : rebelProvs[Math.floor(Math.random() * rebelProvs.length)];
    return {
      ...d,
      countryId: rebelId,
      countryColor: rebelColor,
      provinceId: targetProv.id,
      x: targetProv.seedX,
      y: targetProv.seedY,
      path: [],
      targetProvinceId: null,
      stepProgress: 0,
      inCombat: false,
      isRetreating: false,
      retreatDestProvinceId: null,
    };
  });

  // Start civil war immediately between rebels & old government
  const warRes = declareWar(wars, truces, rebelCountry, parent, currentDay, {
    idPrefix: 'civil_war',
    isCivilWar: true,
  });

  // Apply 3x ECONOMIC COLLAPSE to BOTH remnants inside AI brain!
  if (brain) {
    if (parentEcon) {
      parentEcon.civilWarCollapse = true;
      parentEcon.civilWarPartnerId = rebelId;
      parentEcon.phase = 'WAR';
    }
    const baseInit = computeInitialEconomy(rebelCountry);
    const totalFac = Math.max(1, Math.round((parentEcon?.totalFactories ?? baseInit.totalFactories) * 0.4));
    const milFac = Math.max(0, Math.min(totalFac - 1, Math.round(totalFac * 0.4)));
    const rebelEcon: AiCountryEconomy = {
      countryId: rebelId,
      treasury: Math.round((parentEcon?.treasury ?? 1000) * 0.35),
      totalFactories: totalFac,
      consumerFactories: totalFac - milFac,
      militaryFactories: milFac,
      builtFactoriesCount: 0,
      citySlots: [
        {
          provinceId: rebelCapProv.id,
          isCapital: true,
          factories: totalFac,
          maxFactories: Math.max(3, totalFac + 2),
        },
      ],
      infantryEquipmentStock: Math.round((parentEcon?.infantryEquipmentStock ?? 10) * 0.4),
      ideology: rebelIdeology,
      divisionsCount: transferredIds.size,
      atDivisionsCount: 0,
      tankDivisionsCount: 0,
      mode: 'war',
      phase: 'WAR',
      targetCountryId: oldOwnerId,
      stagingStartDay: currentDay,
      completedTechs: [...(parentEcon?.completedTechs ?? baseInit.completedTechs)],
      activeResearchTechId: null,
      researchDaysLeft: 0,
      militaryTechsCount: parentEcon?.militaryTechsCount ?? 0,
      dailyTax: 0,
      dailyUpkeep: 0,
      dailyProfit: 0,
      consumerRatioPct: 60,
      militaryRatioPct: 40,
      nextFactoryCost: getNextFactoryBuildCost(0),
      civilWarCollapse: true,
      civilWarPartnerId: oldOwnerId,
      justifiedTargetId: null,
      unreachableTargetIds: [],
    };
    brain.economies.set(rebelId, rebelEcon);
    brain.neighborsByCountry.set(rebelId, [oldOwnerId]);
    const pNeighbors = brain.neighborsByCountry.get(oldOwnerId);
    if (pNeighbors && !pNeighbors.includes(rebelId)) pNeighbors.push(rebelId);
  }

  const uk = language === 'uk';
  return {
    rebelCountry,
    reassignedProvinceIds: rebelProvs.map((p) => p.id),
    transferredDivisionIds: [...transferredIds],
    war: warRes.war,
    wars: warRes.wars,
    divisions: nextDivisions,
    message: uk
      ? `ГРОМАДЯНСЬКИЙ РОЗКОЛ! Після втрати столиці в ${parent.meta.uk} повстала «${rebelLabelUk}». Економіка обох таборів впала в 3 рази!`
      : `CIVIL WAR! After losing its capital, ${rebelLabelEn} broke away from ${parent.meta.en}. Economy collapsed 3x for both sides!`,
  };
}

export interface CapitulationResult {
  allowed: boolean;
  reason?: string;
  transferredProvinceIds: number[];
  recoloredProvinces: Array<{ provinceId: number; color: string; oldOwnerId: string }>;
  freeStateCountry?: CountryData;
  freeCapitalProvinceId?: number;
  freeCapitalCityName?: { en: string; uk: string };
  vanishedCountryId?: string;
  abolishedCountryIds: string[];
  wars: ActiveWar[];
  truces: ActiveTruce[];
  divisions: DivisionUnit[];
  battles: ActiveBattle[];
  clearedCollapseIds: string[];
  message?: string;
}

function stripStatePrefix(name: string, uk: boolean): string {
  if (uk) {
    return name
      .replace(/^Вільна\s+/i, '')
      .replace(/^Повстанці\s*\(([^)]+)\)$/i, '$1')
      .trim();
  }
  return name
    .replace(/^Free\s+/i, '')
    .replace(/\s+Rebels$/i, '')
    .trim();
}

function tintFreeStateColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#4b86b4';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Crisp lighter democratic-leaning tint distinct from both victor and old state
  const nr = Math.min(238, Math.round(r * 0.62 + 230 * 0.38));
  const ng = Math.min(238, Math.round(g * 0.62 + 225 * 0.38));
  const nb = Math.min(242, Math.round(b * 0.62 + 235 * 0.38));
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

function pickBestFreeStateCapital(
  freeProvs: VoronoiProvince[],
  countryCode: string
): { province: VoronoiProvince; cityName?: { en: string; uk: string } } {
  const freeProvIds = new Set(freeProvs.map((p) => p.id));
  let bestProv: VoronoiProvince | null = null;
  let bestName: { en: string; uk: string } | undefined;
  let bestScore = -1;

  // Match all white-dot / major cities belonging to this nation that sit inside the 30% hexes
  const maxDistSq = 0.85 * 0.85;
  for (const mc of MAJOR_CITIES) {
    if (mc.countryCode !== countryCode) continue;
    let closest: VoronoiProvince | null = null;
    let closestD2 = maxDistSq;
    for (const p of freeProvs) {
      const d2 = (p.lon - mc.lon) ** 2 + (p.lat - mc.lat) ** 2;
      if (d2 < closestD2) {
        closestD2 = d2;
        closest = p;
      }
    }
    if (!closest || !freeProvIds.has(closest.id)) continue;
    const score = (mc.popK ?? (mc.tier === 1 ? 1500 : 400)) + (mc.tier === 1 ? 200 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestProv = closest;
      bestName = { en: mc.en, uk: mc.uk };
    }
  }

  if (bestProv) {
    return { province: bestProv, cityName: bestName };
  }

  // Fallback: centroid province inside the Free State's 30% hex cluster
  let sumX = 0;
  let sumY = 0;
  for (const p of freeProvs) {
    sumX += p.seedX;
    sumY += p.seedY;
  }
  const cx = sumX / freeProvs.length;
  const cy = sumY / freeProvs.length;
  let centerProv = freeProvs[0];
  let centerD2 = Infinity;
  for (const p of freeProvs) {
    const d2 = (p.seedX - cx) ** 2 + (p.seedY - cy) ** 2;
    if (d2 < centerD2) {
      centerD2 = d2;
      centerProv = p;
    }
  }
  return { province: centerProv };
}

/**
 * Forces capitulation of a target country ONLY when the victor controls the target's capital.
 * Splits ALL regular small hexes of the defeated nation cleanly:
 *  - ~70% (always including former capital and bordering hexes) go to the victor.
 *  - ~30% (a contiguous side cluster farthest from the victor/former capital) form a new
 *    "Free [Country]" ("Вільна [Країна]") with opposite ideology, a new golden-star capital
 *    on its largest white-dot city, and full AI independence at peace with the victor.
 * The old state completely vanishes from the map.
 */
export function executeForceCapitulation(params: {
  world: GeneratedVoronoiWorld;
  brain: WorldAiBrainState | null;
  victorId: string;
  loserId: string;
  wars: ActiveWar[];
  truces: ActiveTruce[];
  divisions: DivisionUnit[];
  battles: ActiveBattle[];
  currentDay: number;
  language: Language;
  annexAll?: boolean;
  worldAdj?: Map<number, number[]>;
}): CapitulationResult {
  const {
    world,
    brain,
    victorId,
    loserId,
    wars,
    truces,
    divisions,
    battles,
    currentDay,
    language,
    annexAll = true,
    worldAdj,
  } = params;
  const uk = language === 'uk';

  // 1. STRICT winnerId validation — NEVER fall back to world.countries[0] (USA) or any default index!
  if (!victorId || !loserId || victorId === loserId) {
    return {
      allowed: false,
      reason: uk ? 'Некоректний ID переможця або переможеної держави.' : 'Invalid victor or loser ID.',
      transferredProvinceIds: [],
      recoloredProvinces: [],
      abolishedCountryIds: [],
      wars,
      truces,
      divisions,
      battles,
      clearedCollapseIds: [],
    };
  }

  const victor = world.countryById.get(victorId);
  const loser = world.countryById.get(loserId);

  if (!victor || !loser || victor.id !== victorId || loser.id !== loserId) {
    return {
      allowed: false,
      reason: uk ? 'Державу не знайдено.' : 'Country not found.',
      transferredProvinceIds: [],
      recoloredProvinces: [],
      abolishedCountryIds: [],
      wars,
      truces,
      divisions,
      battles,
      clearedCollapseIds: [],
    };
  }

  const winnerId = victor.id;
  if (!isCapitalControlledBy(world, loserId, winnerId)) {
    return {
      allowed: false,
      reason: uk
        ? `Щоб примусити ${loser.meta.uk} до капітуляції, спочатку захопіть її столицю!`
        : `Capture ${loser.meta.en}'s capital first to force capitulation!`,
      transferredProvinceIds: [],
      recoloredProvinces: [],
      abolishedCountryIds: [],
      wars,
      truces,
      divisions,
      battles,
      clearedCollapseIds: [],
    };
  }

  // 2. Gather ALL IDs belonging to the defeated state & any leftover rebel splinter (e.g. GRC + GRC_rebel)
  const baseRootId = loserId.replace(/_rebel$/, '').replace(/^free_/, '');
  const abolishedSet = new Set<string>([loserId]);
  if (baseRootId !== winnerId && world.countryById.has(baseRootId)) {
    abolishedSet.add(baseRootId);
  }
  const rebelId = `${baseRootId}_rebel`;
  if (rebelId !== winnerId && world.countryById.has(rebelId)) {
    abolishedSet.add(rebelId);
  }
  for (const c of world.countries) {
    if (c.id === winnerId) continue;
    if (c.id === `${loserId}_rebel` || c.id === `${baseRootId}_rebel`) {
      abolishedSet.add(c.id);
    }
  }
  const abolishedCountryIds = [...abolishedSet];

  // Collect ALL regular small hexes of the capitulated country (former capital, islands, rebel patches, and hexes winnerId already captured)
  const formerCapProvId = loser.capitalProvinceId;
  const allTargetProvs = world.provinces.filter(
    (p) =>
      abolishedSet.has(p.countryId) ||
      (p.owner !== undefined && abolishedSet.has(p.owner)) ||
      (p.countryId === winnerId &&
        (p.originalCountryId === baseRootId || abolishedSet.has(p.originalCountryId)))
  );
  if (
    formerCapProvId !== null &&
    world.provinces[formerCapProvId] &&
    !allTargetProvs.some((p) => p.id === formerCapProvId)
  ) {
    allTargetProvs.push(world.provinces[formerCapProvId]);
  }

  const recoloredProvinces: Array<{ provinceId: number; color: string; oldOwnerId: string }> = [];
  const transferredIds: number[] = [];
  let freeStateCountry: CountryData | undefined;
  let freeCapitalProvinceId: number | undefined;
  let freeCapitalCityName: { en: string; uk: string } | undefined;

  const canCreateFreeState = annexAll && allTargetProvs.length >= 2;
  const freeProvs: VoronoiProvince[] = [];
  const victorProvs: VoronoiProvince[] = [];

  if (canCreateFreeState) {
    const freeCount = Math.max(1, Math.min(allTargetProvs.length - 1, Math.round(allTargetProvs.length * 0.3)));
    const targetIdSet = new Set(allTargetProvs.map((p) => p.id));

    // Seed distance from former capital & target hexes bordering winner's original core
    const distByProvId = new Map<number, number>();
    const bfsQueue: number[] = [];
    if (formerCapProvId !== null && targetIdSet.has(formerCapProvId)) {
      distByProvId.set(formerCapProvId, 0);
      bfsQueue.push(formerCapProvId);
    }
    if (worldAdj) {
      for (const p of allTargetProvs) {
        if (distByProvId.has(p.id)) continue;
        const touchesVictorCore = (worldAdj.get(p.id) ?? []).some((nid) => {
          const np = world.provinces[nid];
          return np && np.countryId === winnerId && !targetIdSet.has(nid);
        });
        if (touchesVictorCore) {
          distByProvId.set(p.id, 0);
          bfsQueue.push(p.id);
        }
      }
      let head = 0;
      while (head < bfsQueue.length) {
        const curr = bfsQueue[head++];
        const d = distByProvId.get(curr) ?? 0;
        for (const nid of worldAdj.get(curr) ?? []) {
          if (!targetIdSet.has(nid) || distByProvId.has(nid)) continue;
          distByProvId.set(nid, d + 1);
          bfsQueue.push(nid);
        }
      }
    }

    const capProv =
      formerCapProvId !== null ? world.provinces[formerCapProvId] : allTargetProvs[0];
    const refX = capProv ? capProv.seedX : allTargetProvs[0].seedX;
    const refY = capProv ? capProv.seedY : allTargetProvs[0].seedY;

    const eligible = allTargetProvs.filter((p) => p.id !== formerCapProvId);
    const sortFarthest = (a: VoronoiProvince, b: VoronoiProvince) => {
      const da = distByProvId.get(a.id) ?? -1;
      const db = distByProvId.get(b.id) ?? -1;
      if (da !== db) return db - da;
      const ea = (a.seedX - refX) ** 2 + (a.seedY - refY) ** 2;
      const eb = (b.seedX - refX) ** 2 + (b.seedY - refY) ** 2;
      return eb - ea;
    };
    eligible.sort(sortFarthest);

    const freeSet = new Set<number>();
    const startSeed = eligible[0];
    if (startSeed) {
      freeSet.add(startSeed.id);
      const clusterQueue: number[] = [startSeed.id];
      let head = 0;
      while (head < clusterQueue.length && freeSet.size < freeCount) {
        const curr = clusterQueue[head++];
        const neighbors = (worldAdj?.get(curr) ?? [])
          .filter((nid) => targetIdSet.has(nid) && nid !== formerCapProvId && !freeSet.has(nid))
          .map((nid) => world.provinces[nid])
          .filter(Boolean)
          .sort(sortFarthest);
        for (const np of neighbors) {
          if (freeSet.size >= freeCount) break;
          freeSet.add(np.id);
          clusterQueue.push(np.id);
        }
      }
      if (freeSet.size < freeCount) {
        for (const p of eligible) {
          if (freeSet.size >= freeCount) break;
          if (!freeSet.has(p.id)) freeSet.add(p.id);
        }
      }
    }

    for (const p of allTargetProvs) {
      if (freeSet.has(p.id)) freeProvs.push(p);
      else victorProvs.push(p);
    }
  } else {
    victorProvs.push(...allTargetProvs);
  }

  // 3. Assign ALL 70% hexes (incl. former capital & islands) strictly to winnerId (BOTH owner AND countryId!)
  for (const p of victorProvs) {
    const oldOwner = p.countryId;
    p.countryId = winnerId;
    p.owner = winnerId;
    p.countryMeta = victor.meta;
    p.politicalHex = victor.meta.color;
    transferredIds.push(p.id);
    if (oldOwner !== winnerId) {
      recoloredProvinces.push({ provinceId: p.id, color: victor.meta.color, oldOwnerId: oldOwner });
    }
  }

  // 4. Create Free State (e.g. free_GRC — "Вільна Греція") on the 30% side cluster
  const loserEcon = brain?.economies.get(loserId) ?? brain?.economies.get(baseRootId);
  const loserIdeology =
    loser.ideologyOverride ?? loserEcon?.ideology ?? getCountryIdeology(loser.meta.code);
  const freeIdeology: IdeologyId = getOppositeIdeology(loserIdeology);

  let nextDivisions = divisions.filter((d) => !abolishedSet.has(d.countryId));

  if (freeProvs.length > 0) {
    const baseEn = stripStatePrefix(loser.meta.en, false);
    const baseUk = stripStatePrefix(loser.meta.uk, true);
    const codeTag = loser.meta.code.toUpperCase();
    const candidateId = `free_${codeTag}`;
    const freeStateId = world.countryById.has(candidateId)
      ? `free_${codeTag}_${currentDay}`
      : candidateId;
    const freeColor = tintFreeStateColor(loser.meta.color);
    const freeMeta = {
      ...loser.meta,
      en: `Free ${baseEn}`,
      uk: `Вільна ${baseUk}`,
      color: freeColor,
      isFreeState: true,
    };

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    const coords: number[] = [];
    for (const p of freeProvs) {
      const oldOwner = p.countryId;
      for (const pt of p.polygon) {
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      }
      if (p.seedX < minX) minX = p.seedX;
      if (p.seedX > maxX) maxX = p.seedX;
      if (p.seedY < minY) minY = p.seedY;
      if (p.seedY > maxY) maxY = p.seedY;
      coords.push(p.seedX, p.seedY);
      p.countryId = freeStateId;
      p.owner = freeStateId;
      p.countryMeta = freeMeta;
      p.politicalHex = freeColor;
      recoloredProvinces.push({ provinceId: p.id, color: freeColor, oldOwnerId: oldOwner });
    }

    const capPick = pickBestFreeStateCapital(freeProvs, loser.meta.code);
    capPick.province.isCapital = true;
    freeCapitalProvinceId = capPick.province.id;
    freeCapitalCityName = capPick.cityName;

    const freeDelaunay = coords.length >= 2 ? new Delaunay(coords) : loser.delaunay;

    freeStateCountry = {
      id: freeStateId,
      meta: freeMeta,
      polygons: [],
      provinces: freeProvs,
      delaunay: freeDelaunay,
      minX,
      maxX,
      minY,
      maxY,
      totalArea: Math.max(100, (maxX - minX) * (maxY - minY)),
      labelX: (minX + maxX) / 2,
      labelY: (minY + maxY) / 2,
      capitalProvinceId: capPick.province.id,
      provinceCount: freeProvs.length,
      ideologyOverride: freeIdeology,
      capitalCityName: capPick.cityName,
    };

    world.countries.push(freeStateCountry);
    world.countryById.set(freeStateId, freeStateCountry);

    const spawnCount = Math.max(1, Math.min(3, Math.floor(freeProvs.length / 2) || 1));
    const orderedSpawnProvs = [
      capPick.province,
      ...freeProvs.filter((p) => p.id !== capPick.province.id),
    ].slice(0, spawnCount);
    const freeDivs = orderedSpawnProvs.map((prov, idx) =>
      createDivisionUnit(freeStateCountry!, prov, 'infantry', `free_${currentDay}_${idx}`)
    );
    nextDivisions = [...nextDivisions, ...freeDivs];

    if (brain) {
      const baseInit = computeInitialEconomy(freeStateCountry);
      const totalFac = Math.max(1, Math.round((loserEcon?.totalFactories ?? baseInit.totalFactories) * 0.35));
      const milFac = Math.max(0, Math.min(totalFac - 1, Math.round(totalFac * 0.35)));
      const neighborSet = new Set<string>([winnerId]);
      if (worldAdj) {
        for (const p of freeProvs) {
          for (const nid of worldAdj.get(p.id) ?? []) {
            const np = world.provinces[nid];
            if (np && np.countryId && np.countryId !== freeStateId && !abolishedSet.has(np.countryId)) {
              neighborSet.add(np.countryId);
            }
          }
        }
      }
      const freeEcon: AiCountryEconomy = {
        countryId: freeStateId,
        treasury: Math.max(600, Math.round((loserEcon?.treasury ?? 1200) * 0.35)),
        totalFactories: totalFac,
        consumerFactories: totalFac - milFac,
        militaryFactories: milFac,
        builtFactoriesCount: 0,
        citySlots: [
          {
            provinceId: capPick.province.id,
            isCapital: true,
            factories: totalFac,
            maxFactories: Math.max(3, totalFac + 2),
          },
        ],
        infantryEquipmentStock: Math.max(6, Math.round((loserEcon?.infantryEquipmentStock ?? 12) * 0.35)),
        ideology: freeIdeology,
        divisionsCount: freeDivs.length,
        atDivisionsCount: 0,
      tankDivisionsCount: 0,
        mode: 'peace',
        phase: 'BUILDUP',
        targetCountryId: null,
        stagingStartDay: 0,
        completedTechs: [...(loserEcon?.completedTechs ?? baseInit.completedTechs)],
        activeResearchTechId: null,
        researchDaysLeft: 0,
        militaryTechsCount: loserEcon?.militaryTechsCount ?? 0,
        dailyTax: 0,
        dailyUpkeep: 0,
        dailyProfit: 0,
        consumerRatioPct: 65,
        militaryRatioPct: 35,
        nextFactoryCost: getNextFactoryBuildCost(0),
        civilWarCollapse: false,
        civilWarPartnerId: null,
        justifiedTargetId: null,
        unreachableTargetIds: [],
      };
      brain.economies.set(freeStateId, freeEcon);
      brain.neighborsByCountry.set(freeStateId, [...neighborSet]);
      for (const nid of neighborSet) {
        const list = brain.neighborsByCountry.get(nid);
        if (list && !list.includes(freeStateId)) list.push(freeStateId);
      }
    }
  }

  // 5. Guarantee ZERO hexes remain owned by any abolished ID (old Greece, GRC_rebel, etc.)
  const fallbackOwnerId = winnerId;
  const fallbackMeta = victor.meta;
  const fallbackColor = victor.meta.color;
  for (const p of world.provinces) {
    if (abolishedSet.has(p.countryId) || (p.owner !== undefined && abolishedSet.has(p.owner))) {
      const oldId = p.countryId;
      p.countryId = fallbackOwnerId;
      p.owner = fallbackOwnerId;
      p.countryMeta = fallbackMeta;
      p.politicalHex = fallbackColor;
      recoloredProvinces.push({ provinceId: p.id, color: fallbackColor, oldOwnerId: oldId });
    }
  }

  // Rebuild winner's province array, bbox & Delaunay so every captured mainland/island hex is clickable as winnerId!
  victor.provinces = world.provinces.filter((p) => p.countryId === winnerId);
  victor.provinceCount = victor.provinces.length;
  if (victor.provinces.length > 0) {
    const vCoords: number[] = [];
    for (const p of victor.provinces) {
      vCoords.push(p.seedX, p.seedY);
      if (p.seedX < victor.minX) victor.minX = p.seedX;
      if (p.seedX > victor.maxX) victor.maxX = p.seedX;
      if (p.seedY < victor.minY) victor.minY = p.seedY;
      if (p.seedY > victor.maxY) victor.maxY = p.seedY;
    }
    victor.delaunay = new Delaunay(vCoords);
  }
  if (freeStateCountry) {
    freeStateCountry.provinces = world.provinces.filter((p) => p.countryId === freeStateCountry!.id);
    freeStateCountry.provinceCount = freeStateCountry.provinces.length;
    world.countryById.set(freeStateCountry.id, freeStateCountry);
    if (!world.countries.some((c) => c.id === freeStateCountry!.id)) {
      world.countries.push(freeStateCountry);
    }
  }

  // Remove ALL abolished states (old state + any rebel splinters) from active countries & clear their static path2d
  for (const deadId of abolishedSet) {
    const dead = world.countryById.get(deadId);
    if (dead) {
      dead.provinces = [];
      dead.provinceCount = 0;
      dead.path2d = undefined;
    }
  }
  world.countries = world.countries.filter((c) => !abolishedSet.has(c.id));

  // End ALL active wars involving any abolished ID (Free State starts at peace with victor!)
  const nextWars = wars.map((w) =>
    w.status === 'active' && (abolishedSet.has(w.aggressorId) || abolishedSet.has(w.defenderId))
      ? { ...w, status: 'ended' as const }
      : w
  );

  // Add 75-day truce with victor
  let nextTruces = addTruce(truces, winnerId, loserId, currentDay);
  if (freeStateCountry) {
    nextTruces = addTruce(nextTruces, winnerId, freeStateCountry.id, currentDay);
  }

  // Drop battles involving any abolished ID
  const nextBattles = battles.filter(
    (b) => !abolishedSet.has(b.attackerCountryId) && !abolishedSet.has(b.defenderCountryId)
  );

  // Clear civil-war economic collapse & remove ALL abolished IDs from AI brain
  const clearedCollapseIds: string[] = [];
  if (brain) {
    const vEcon = brain.economies.get(winnerId);
    if (vEcon?.civilWarCollapse && vEcon.civilWarPartnerId && abolishedSet.has(vEcon.civilWarPartnerId)) {
      vEcon.civilWarCollapse = false;
      vEcon.civilWarPartnerId = null;
      clearedCollapseIds.push(winnerId);
    }
    for (const deadId of abolishedSet) {
      const lEcon = brain.economies.get(deadId);
      if (lEcon?.civilWarCollapse) {
        lEcon.civilWarCollapse = false;
        lEcon.civilWarPartnerId = null;
        clearedCollapseIds.push(deadId);
      }
      brain.economies.delete(deadId);
      brain.neighborsByCountry.delete(deadId);
    }
    for (const [cid, list] of brain.neighborsByCountry) {
      if (list.some((id) => abolishedSet.has(id))) {
        brain.neighborsByCountry.set(
          cid,
          list.filter((id) => !abolishedSet.has(id))
        );
      }
    }
  }

  const freeNameText = freeStateCountry
    ? uk
      ? freeStateCountry.meta.uk
      : freeStateCountry.meta.en
    : '';
  const message = freeStateCountry
    ? uk
      ? `КАПІТУЛЯЦІЯ! ${loser.meta.uk} зникла з карти: 70% (${victorProvs.length} гексів) відійшло ${victor.meta.uk}, а на 30% (${freeProvs.length} гексів) постала «${freeNameText}»!`
      : `CAPITULATION! ${loser.meta.en} vanished: 70% (${victorProvs.length} hexes) went to ${victor.meta.en}, and 30% (${freeProvs.length} hexes) formed ${freeNameText}!`
    : uk
      ? `КАПІТУЛЯЦІЯ! ${loser.meta.uk} визнала поразку перед ${victor.meta.uk} і передала ${victorProvs.length} провінцій!`
      : `CAPITULATION! ${loser.meta.en} surrendered to ${victor.meta.en} and ceded ${victorProvs.length} provinces!`;

  return {
    allowed: true,
    transferredProvinceIds: transferredIds,
    recoloredProvinces,
    freeStateCountry,
    freeCapitalProvinceId,
    freeCapitalCityName,
    vanishedCountryId: loserId,
    abolishedCountryIds,
    wars: nextWars,
    truces: nextTruces,
    divisions: nextDivisions,
    battles: nextBattles,
    clearedCollapseIds,
    message,
  };
}

export interface SeparatistUprisingResult {
  spawned: boolean;
  separatistCountry?: CountryData;
  capitalProvinceId?: number;
  capitalCityName?: { en: string; uk: string };
  recoloredProvinces: Array<{ provinceId: number; color: string; oldOwnerId: string }>;
  wars: ActiveWar[];
  divisions: DivisionUnit[];
  message: string;
}

const SEPARATIST_PALETTES: Array<{ map: string; flag: SeparatistFlagSpec }> = [
  { map: '#c95c3f', flag: { colors: ['#b83227', '#f4ead5', '#2c4f7c'], layout: 'h', emblemColor: '#e6b83f' } },
  { map: '#3d8b8c', flag: { colors: ['#1f5f61', '#e8dfca', '#b85a3a'], layout: 'v', emblemColor: '#f1c453' } },
  { map: '#8c62a8', flag: { colors: ['#4a2d6b', '#f2e8c9', '#2b7a5b'], layout: 'diag', emblemColor: '#ffd166' } },
  { map: '#b58b38', flag: { colors: ['#283618', '#dda15e', '#fefae0'], layout: 'h', emblemColor: '#bc6c25' } },
  { map: '#4d6ea8', flag: { colors: ['#1d3557', '#a8dadc', '#e63946'], layout: 'v', emblemColor: '#f4d35e' } },
  { map: '#a64d68', flag: { colors: ['#6d213c', '#f5eee6', '#2e6f40'], layout: 'diag', emblemColor: '#f7c548' } },
];

/**
 * Spawns a brand-new independent separatist state from ~25–35% peripheral/captured hexes
 * of a parent country (e.g., due to critical unrest, radical ideology shock, or Level 3 spy op).
 * Never restores an old vanished country: always gets a new ID, city-based name, generated flag,
 * golden-star capital, 1–3 infantry divisions, and immediate war against the parent state.
 */
export function spawnSeparatistState(params: {
  world: GeneratedVoronoiWorld;
  brain: WorldAiBrainState | null;
  parentId: string;
  divisions: DivisionUnit[];
  wars: ActiveWar[];
  currentDay: number;
  language: Language;
  worldAdj?: Map<number, number[]>;
  triggerReason: 'unrest' | 'ideology' | 'espionage';
  preferredProvId?: number;
}): SeparatistUprisingResult {
  const {
    world,
    brain,
    parentId,
    divisions,
    wars,
    currentDay,
    language,
    worldAdj,
    triggerReason,
    preferredProvId,
  } = params;
  const uk = language === 'uk';

  const parent = world.countryById.get(parentId);
  if (!parent) {
    return { spawned: false, recoloredProvinces: [], wars, divisions, message: '' };
  }

  const ownedProvs = world.provinces.filter((p) => p.countryId === parentId);
  if (ownedProvs.length < 4) {
    return {
      spawned: false,
      recoloredProvinces: [],
      wars,
      divisions,
      message: uk
        ? 'Країна занадто мала для територіального розколу.'
        : 'Country is too small to split into a separatist state.',
    };
  }

  const parentCapProv =
    ownedProvs.find((p) => p.id === parent.capitalProvinceId) ??
    ownedProvs.find((p) => p.isCapital) ??
    ownedProvs[0];

  // Prefer white-dot city hexes farthest from the parent capital (or captured peripheral hexes)
  const ownedIds = new Set(ownedProvs.map((p) => p.id));
  let seedProv: VoronoiProvince | undefined =
    preferredProvId !== undefined && ownedIds.has(preferredProvId) && preferredProvId !== parentCapProv.id
      ? ownedProvs.find((p) => p.id === preferredProvId)
      : undefined;

  if (!seedProv) {
    const candidates = ownedProvs.filter((p) => p.id !== parentCapProv.id);
    // Score by: recently captured (originalCountryId !== parentId), city dot presence, distance from capital
    let bestScore = -1;
    for (const p of candidates) {
      const dx = p.seedX - parentCapProv.seedX;
      const dy = p.seedY - parentCapProv.seedY;
      const dist = Math.hypot(dx, dy);
      const isCaptured = p.originalCountryId !== parentId ? 1 : 0;
      const hasCity = MAJOR_CITIES.some(
        (c) => Math.hypot(c.lon - p.lon, c.lat - p.lat) < 0.75
      )
        ? 1
        : 0;
      const score = dist * 0.02 + isCaptured * 45 + hasCity * 25;
      if (score > bestScore) {
        bestScore = score;
        seedProv = p;
      }
    }
  }

  if (!seedProv) {
    return { spawned: false, recoloredProvinces: [], wars, divisions, message: '' };
  }

  // BFS contiguous 25–35% cluster excluding parent capital
  const targetCount = Math.max(
    2,
    Math.min(ownedProvs.length - 2, Math.round(ownedProvs.length * 0.3))
  );
  const sepSet = new Set<number>([seedProv.id]);
  const queue: number[] = [seedProv.id];
  while (queue.length > 0 && sepSet.size < targetCount) {
    const cur = queue.shift()!;
    const nbrs = worldAdj?.get(cur) ?? [];
    for (const nid of nbrs) {
      if (sepSet.size >= targetCount) break;
      if (nid === parentCapProv.id || sepSet.has(nid) || !ownedIds.has(nid)) continue;
      sepSet.add(nid);
      queue.push(nid);
    }
  }

  // Fallback nearest-by-distance if island/disconnected cluster was tiny
  if (sepSet.size < targetCount) {
    const sorted = ownedProvs
      .filter((p) => p.id !== parentCapProv.id && !sepSet.has(p.id))
      .sort(
        (a, b) =>
          Math.hypot(a.seedX - seedProv!.seedX, a.seedY - seedProv!.seedY) -
          Math.hypot(b.seedX - seedProv!.seedX, b.seedY - seedProv!.seedY)
      );
    for (const p of sorted) {
      if (sepSet.size >= targetCount) break;
      sepSet.add(p.id);
    }
  }

  const sepProvs = ownedProvs.filter((p) => sepSet.has(p.id));
  const remainProvs = ownedProvs.filter((p) => !sepSet.has(p.id));
  if (sepProvs.length < 2 || remainProvs.length < 1) {
    return { spawned: false, recoloredProvinces: [], wars, divisions, message: '' };
  }

  // Pick closest major white-dot city to name the new nation & place its golden-star capital
  let bestCity: { en: string; uk: string } | null = null;
  let bestCityProv = seedProv;
  let bestCityDist = Infinity;
  for (const p of sepProvs) {
    for (const c of MAJOR_CITIES) {
      const d = Math.hypot(c.lon - p.lon, c.lat - p.lat);
      if (d < bestCityDist) {
        bestCityDist = d;
        bestCity = { en: c.en, uk: c.uk };
        bestCityProv = p;
      }
    }
  }
  const cityName =
    bestCity && bestCityDist < 3.0
      ? bestCity
      : {
          en: `${parent.meta.en} Frontier`,
          uk: `${parent.meta.uk} Провінція`,
        };

  // Unique ID so we never overwrite an existing or vanished country
  let seq = 1;
  let sepId = `sep_${parent.meta.code.toLowerCase()}_${seq}`;
  while (world.countryById.has(sepId)) {
    seq += 1;
    sepId = `sep_${parent.meta.code.toLowerCase()}_${seq}`;
  }

  const hash = (sepId + cityName.en).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pal = SEPARATIST_PALETTES[hash % SEPARATIST_PALETTES.length];
  const useFed = hash % 2 === 1;
  const sepMeta = {
    en: useFed ? `${cityName.en} Federation` : `Republic of ${cityName.en}`,
    uk: useFed ? `${cityName.uk} Федерація` : `Республіка ${cityName.uk}`,
    code: `S${((hash % 89) + 10).toString()}`,
    color: pal.map,
    separatistFlag: pal.flag,
  };

  const parentIdeo =
    brain?.economies.get(parentId)?.ideology ??
    parent.ideologyOverride ??
    getCountryIdeology(parent.meta.code);
  const sepIdeology = getOppositeIdeology(parentIdeo);

  const recoloredProvinces: Array<{ provinceId: number; color: string; oldOwnerId: string }> = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const sepCoords: number[] = [];

  for (const p of sepProvs) {
    const oldOwner = p.countryId;
    p.countryId = sepId;
    p.owner = sepId;
    p.countryMeta = sepMeta;
    p.politicalHex = pal.map;
    p.isCapital = false;
    sepCoords.push(p.seedX, p.seedY);
    if (p.seedX < minX) minX = p.seedX;
    if (p.seedX > maxX) maxX = p.seedX;
    if (p.seedY < minY) minY = p.seedY;
    if (p.seedY > maxY) maxY = p.seedY;
    recoloredProvinces.push({ provinceId: p.id, color: pal.map, oldOwnerId: oldOwner });
  }

  bestCityProv.isCapital = true;

  // Rebuild parent Delaunay & counts so hit-testing stays accurate
  parent.provinces = remainProvs;
  parent.provinceCount = remainProvs.length;
  const parentCoords: number[] = [];
  for (const p of remainProvs) parentCoords.push(p.seedX, p.seedY);
  if (parentCoords.length >= 2) {
    parent.delaunay = new Delaunay(parentCoords);
  }

  const sepCountry: CountryData = {
    id: sepId,
    meta: sepMeta,
    polygons: [],
    provinces: sepProvs,
    delaunay: sepCoords.length >= 2 ? new Delaunay(sepCoords) : parent.delaunay,
    minX,
    maxX,
    minY,
    maxY,
    totalArea: Math.max(100, (maxX - minX) * (maxY - minY)),
    labelX: (minX + maxX) / 2,
    labelY: (minY + maxY) / 2,
    capitalProvinceId: bestCityProv.id,
    provinceCount: sepProvs.length,
    ideologyOverride: sepIdeology,
    capitalCityName: cityName,
  };

  world.countries.push(sepCountry);
  world.countryById.set(sepId, sepCountry);

  // Spawn 1–3 starting infantry divisions for the new separatist republic
  const spawnCount = Math.max(1, Math.min(3, Math.floor(sepProvs.length / 2) || 1));
  const orderedSpawn = [
    bestCityProv,
    ...sepProvs.filter((p) => p.id !== bestCityProv.id),
  ].slice(0, spawnCount);
  const sepDivs = orderedSpawn.map((prov, idx) =>
    createDivisionUnit(sepCountry, prov, 'infantry', `sep_${currentDay}_${seq}_${idx}`)
  );
  const nextDivisions = [...divisions, ...sepDivs];

  // Register live AI economy & neighbors
  if (brain) {
    const parentEcon = brain.economies.get(parentId);
    const totalFac = Math.max(1, Math.round((parentEcon?.totalFactories ?? 3) * 0.35));
    const milFac = Math.max(0, Math.min(totalFac - 1, Math.round(totalFac * 0.5)));
    const neighborSet = new Set<string>([parentId]);
    if (worldAdj) {
      for (const p of sepProvs) {
        for (const nid of worldAdj.get(p.id) ?? []) {
          const np = world.provinces[nid];
          if (np && np.countryId && np.countryId !== sepId) neighborSet.add(np.countryId);
        }
      }
    }
    const sepEcon: AiCountryEconomy = {
      countryId: sepId,
      treasury: Math.max(3500, Math.round((parentEcon?.treasury ?? 8000) * 0.3)),
      totalFactories: totalFac,
      consumerFactories: totalFac - milFac,
      militaryFactories: milFac,
      builtFactoriesCount: 0,
      citySlots: [
        {
          provinceId: bestCityProv.id,
          isCapital: true,
          factories: totalFac,
          maxFactories: Math.max(3, totalFac + 2),
        },
      ],
      infantryEquipmentStock: 10,
      ideology: sepIdeology,
      divisionsCount: sepDivs.length,
      atDivisionsCount: 0,
      tankDivisionsCount: 0,
      mode: 'war',
      phase: 'WAR',
      targetCountryId: parentId,
      justifiedTargetId: null,
      unreachableTargetIds: [],
      stagingStartDay: currentDay,
      completedTechs: [...(parentEcon?.completedTechs ?? [])],
      activeResearchTechId: null,
      researchDaysLeft: 0,
      militaryTechsCount: parentEcon?.militaryTechsCount ?? 0,
      dailyTax: 0,
      dailyUpkeep: 0,
      dailyProfit: 0,
      consumerRatioPct: 50,
      militaryRatioPct: 50,
      nextFactoryCost: getNextFactoryBuildCost(0),
      peopleTrust: 82,
      sabotageDaysLeft: 0,
      enactedDebuffLawIds: [],
    };
    brain.economies.set(sepId, sepEcon);
    brain.neighborsByCountry.set(sepId, [...neighborSet]);
    for (const nid of neighborSet) {
      const list = brain.neighborsByCountry.get(nid);
      if (list && !list.includes(sepId)) list.push(sepId);
    }
  }

  // Immediately declare war between the new separatist republic and its former metropole!
  const warRes = declareWar(wars, [], sepCountry, parent, currentDay, { isCivilWar: true });

  const reasonUk =
    triggerReason === 'espionage'
      ? 'через операцію розвідки'
      : triggerReason === 'ideology'
        ? 'після радикальної зміни ідеології'
        : 'через критичне незадоволення народу';
  const reasonEn =
    triggerReason === 'espionage'
      ? 'via covert espionage'
      : triggerReason === 'ideology'
        ? 'after radical ideological shock'
        : 'due to critical public unrest';

  const message = uk
    ? `СЕПАРАТИЗМ! ${sepMeta.uk} відкололася від ${parent.meta.uk} ${reasonUk} (${sepProvs.length} гексів, столиця: ${cityName.uk}) і оголосила війну!`
    : `SEPARATISM! ${sepMeta.en} broke away from ${parent.meta.en} ${reasonEn} (${sepProvs.length} hexes, capital: ${cityName.en}) and declared war!`;

  return {
    spawned: true,
    separatistCountry: sepCountry,
    capitalProvinceId: bestCityProv.id,
    capitalCityName: cityName,
    recoloredProvinces,
    wars: warRes.wars,
    divisions: nextDivisions,
    message,
  };
}

// Re-export type guard helper for convenience
export type { VoronoiProvince };
