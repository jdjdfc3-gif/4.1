import { MAJOR_CITIES } from '../data/cities';
import type { AiDifficulty, Language } from '../data/content';
import { getMicrostateProtectionDays } from '../data/ideologiesData';
import {
  AT_UPKEEP,
  BASE_EQ_PER_MIL_FACTORY,
  BASE_TAX_PER_CONSUMER_FACTORY,
  computeInitialEconomy,
  getAntiTankTechLevel,
  getCitySlotLimits,
  getNextAntiTankCost,
  getNextFactoryBuildCost,
  getNextInfantryCost,
  getNextTankCost,
  getTankTechLevel,
  IDEOLOGY_BUFFS,
  INFANTRY_UPKEEP,
  LANDLOCKED_CODES,
  MIL_FACTORY_UPKEEP,
  RESEARCH_TREE,
  TANK_UPKEEP,
  type ActiveTruce,
  type ActiveWar,
  type DiplomacyRelation,
  type IdeologyId,
  type LandDivisionType,
} from '../data/strategyData';
import {
  areCountriesAtWar,
  declareWar,
  hasActiveTruce,
} from '../map/combatSystem';
import {
  buildCountryAdjacency,
  createDivisionUnit,
  findNearestFreeFriendlyProvince,
  findProvincePath,
  isProvinceOccupied,
  syncDivisionTechStats,
  type DivisionUnit,
} from '../map/divisionMovement';
import type { CountryData, GeneratedVoronoiWorld } from '../map/provinceGenerator';

export interface AiEventNotice {
  type: 'war' | 'backstab' | 'mobilize';
  message: string;
  aggressorId: string;
  defenderId: string;
}

export type AiEconomyMode = 'peace' | 'prewar' | 'war';
export type AiStrategicPhase = 'BUILDUP' | 'STAGING' | 'WAR';

export interface AiCitySlot {
  provinceId: number;
  isCapital: boolean;
  factories: number;
  maxFactories: number;
}

export interface AiCountryEconomy {
  countryId: string;
  treasury: number;
  totalFactories: number;
  consumerFactories: number;
  militaryFactories: number;
  builtFactoriesCount: number; // Escalates next factory price via getNextFactoryBuildCost (starts at 2.8k!)
  citySlots: AiCitySlot[]; // ONLY white-dot cities belonging to this country
  infantryEquipmentStock: number;
  ideology: IdeologyId;
  divisionsCount: number;
  atDivisionsCount: number;
  tankDivisionsCount: number;
  mode: AiEconomyMode;
  phase: AiStrategicPhase; // BUILDUP -> STAGING -> WAR
  targetCountryId: string | null;
  justifiedTargetId: string | null; // Hard lock: if set (hasJustifiedWar === true), NEVER re-justify — declare war next tick!
  unreachableTargetIds: string[]; // Neighbors with 0 shared land border hexes (prevents Libya-style loops)
  stagingStartDay: number;
  completedTechs: string[];
  activeResearchTechId: string | null;
  researchDaysLeft: number;
  militaryTechsCount: number;
  dailyTax: number;
  dailyUpkeep: number;
  dailyProfit: number;
  consumerRatioPct: number;
  militaryRatioPct: number;
  nextFactoryCost: number;
  civilWarCollapse?: boolean;
  civilWarPartnerId?: string | null;
  lastEconDay?: number;
  peopleTrust?: number; // 0..100
  sabotageDaysLeft?: number; // >0 reduces tax & weapon production
  enactedDebuffLawIds?: string[];
  researchModifier?: number; // Individual ±15% speed modifier (0.85..1.15)
  researchDoctrine?: 'armor' | 'drones' | 'air' | 'balanced'; // Divergent tech focus for 5+ factory bots
  lastResearchSpeed?: number; // Computed daily speed multiplier (for diagnostics)
}

export interface WorldAiBrainState {
  neighborsByCountry: Map<string, string[]>;
  adjacencyCache: Map<string, Map<number, number[]>>;
  economies: Map<string, AiCountryEconomy>;
  lastEconDay: number;
  lastActionDay: number;
  lastWarDay: number;
  aiMobilizedCount: Map<string, number>;
  econCursor?: number;
  actionCursor?: number;
}

/**
 * Finds the province IDs within a country that have white-dot cities (MAJOR_CITIES + capital).
 * Factories can ONLY be built inside these city provinces.
 */
function findWhiteDotCitySlots(country: CountryData, initialFactories: number): AiCitySlot[] {
  const byProvId = new Map<number, AiCitySlot>();

  const cityMatches = MAJOR_CITIES.filter((c) => c.countryCode === country.meta.code);
  for (const city of cityMatches) {
    // Match city lat/lon to closest province seed in this country
    let bestProvId: number | null = null;
    let bestDistSq = Infinity;
    for (const p of country.provinces) {
      const dx = p.lon - city.lon;
      const dy = p.lat - city.lat;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestProvId = p.id;
      }
    }
    if (bestProvId !== null) {
      const isCap = !!city.isCapital || bestProvId === country.capitalProvinceId;
      const { maxFactories } = getCitySlotLimits([], isCap, 0);
      byProvId.set(bestProvId, {
        provinceId: bestProvId,
        isCapital: isCap,
        factories: 0,
        maxFactories,
      });
    }
  }

  // Always guarantee the country's capital province is present as a valid city dot
  if (country.capitalProvinceId !== null && !byProvId.has(country.capitalProvinceId)) {
    const { maxFactories } = getCitySlotLimits([], true, 0);
    byProvId.set(country.capitalProvinceId, {
      provinceId: country.capitalProvinceId,
      isCapital: true,
      factories: 0,
      maxFactories,
    });
  } else if (byProvId.size === 0 && country.provinces.length > 0) {
    const cap = country.provinces[0];
    const { maxFactories } = getCitySlotLimits([], true, 0);
    byProvId.set(cap.id, {
      provinceId: cap.id,
      isCapital: true,
      factories: 0,
      maxFactories,
    });
  }

  // Sort capital first, then distribute starting factories evenly
  const slots = [...byProvId.values()].sort((a, b) => Number(b.isCapital) - Number(a.isCapital));
  let remaining = initialFactories;
  for (const slot of slots) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, slot.isCapital ? Math.min(slot.maxFactories, initialFactories) : 1);
    slot.factories = take;
    remaining -= take;
  }
  while (remaining > 0) {
    const open = slots.find((s) => s.factories < s.maxFactories);
    if (!open) break;
    open.factories += 1;
    remaining -= 1;
  }

  return slots;
}

function calcAiProfitForSplit(econ: AiCountryEconomy, militaryFactories: number) {
  const ideo = IDEOLOGY_BUFFS[econ.ideology];
  const consumerFactories = Math.max(0, econ.totalFactories - militaryFactories);
  const collapseFactor = econ.civilWarCollapse ? 1 / 3 : 1;
  const trust = econ.peopleTrust ?? 76;
  const sabFactor = (econ.sabotageDaysLeft ?? 0) > 0 ? 0.75 : 1;
  const trustTaxFactor = trust >= 60 ? 1 : Math.max(0.6, 1 - ((60 - trust) / 60) * 0.4);
  const dailyTax = Math.round(
    consumerFactories *
      BASE_TAX_PER_CONSUMER_FACTORY *
      (1 + ideo.taxBonusPct / 100) *
      collapseFactor *
      trustTaxFactor *
      sabFactor
  );
  const dailyUpkeep =
    econ.divisionsCount * INFANTRY_UPKEEP +
    (econ.atDivisionsCount ?? 0) * AT_UPKEEP +
    econ.tankDivisionsCount * TANK_UPKEEP +
    militaryFactories * MIL_FACTORY_UPKEEP;
  return {
    consumerFactories,
    dailyTax,
    dailyUpkeep,
    dailyProfit: dailyTax - dailyUpkeep,
  };
}

/**
 * Dynamically shifts a bot's Production slider between Consumer Goods and Military:
 * - Peace: 75–80% Consumer Goods (max tax Profit to invest in new factories).
 * - Pre-war / War: 50–60% Military (arms production), while strictly monitoring Profit
 *   so the treasury never collapses into bankruptcy.
 */
export function rebalanceAiProductionSliders(
  econ: AiCountryEconomy,
  mode: AiEconomyMode
): void {
  econ.mode = mode;

  // Target military ratio based on strategic posture
  const targetMilRatio =
    mode === 'war' ? 0.58 : mode === 'prewar' ? 0.5 : 0.22;

  let targetMil = Math.round(econ.totalFactories * targetMilRatio);
  if (mode === 'peace' && econ.totalFactories <= 2) {
    // Small 1–2 factory nations stay on 100% Consumer Goods during peace for healthy growth
    targetMil = 0;
  }
  targetMil = Math.max(0, Math.min(econ.totalFactories, targetMil));

  // Strict Profit safeguard prevents bankruptcy regardless of war posture
  const minAllowedProfit =
    econ.treasury < 4000
      ? 15
      : econ.treasury < 12000
        ? 0
        : mode === 'war'
          ? -120
          : 0;

  while (targetMil > 0 && calcAiProfitForSplit(econ, targetMil).dailyProfit < minAllowedProfit) {
    targetMil -= 1;
  }

  const final = calcAiProfitForSplit(econ, targetMil);
  econ.militaryFactories = targetMil;
  econ.consumerFactories = final.consumerFactories;
  econ.dailyTax = final.dailyTax;
  econ.dailyUpkeep = final.dailyUpkeep;
  econ.dailyProfit = final.dailyProfit;
  econ.consumerRatioPct =
    econ.totalFactories > 0 ? Math.round((econ.consumerFactories / econ.totalFactories) * 100) : 100;
  econ.militaryRatioPct = 100 - econ.consumerRatioPct;
}

/**
 * Evaluates whether building the next factory is economically worthwhile (ROI check).
 * - Base price starts at 2.8k (2800) and rises with each built factory via getNextFactoryBuildCost.
 * - While cost <= ROI ceiling (~6k–8k depending on difficulty) and a white-dot city has room,
 *   the bot invests to accelerate its economy.
 * - Once factories become too expensive, the bot halts expansion and redirects funds to army/war.
 */
export function tryAiBuildFactory(
  econ: AiCountryEconomy,
  difficulty: AiDifficulty
): boolean {
  const nextCost = getNextFactoryBuildCost(econ.builtFactoriesCount);
  econ.nextFactoryCost = nextCost;

  // ROI cost ceiling: bots stop buying once marginal factory cost gets too steep
  const roiCostCeiling =
    difficulty === 'strong' ? 8000 : difficulty === 'medium' ? 6600 : 4800;
  if (nextCost > roiCostCeiling) return false;

  // Check payback days at full Consumer Goods tax rate
  const ideo = IDEOLOGY_BUFFS[econ.ideology];
  const effectiveTax = BASE_TAX_PER_CONSUMER_FACTORY * (1 + ideo.taxBonusPct / 100);
  const paybackDays = nextCost / Math.max(1, effectiveTax);
  const maxPaybackDays = difficulty === 'strong' ? 100 : difficulty === 'medium' ? 82 : 62;
  if (paybackDays > maxPaybackDays) return false;

  // Maintain cash reserve & strict positive treasury balance before building
  const safetyReserve = econ.mode === 'war' ? 6500 : econ.mode === 'prewar' ? 3500 : 1500;
  if (!canAiAffordPurchase(econ, nextCost, safetyReserve, 0)) return false;

  // Strictly build ONLY inside white-dot city provinces with free slots
  const openSlot = econ.citySlots.find((s) => s.factories < s.maxFactories);
  if (!openSlot) return false;

  // Commit purchase
  econ.treasury -= nextCost;
  openSlot.factories += 1;
  econ.totalFactories += 1;
  econ.consumerFactories += 1;
  econ.builtFactoriesCount += 1;
  econ.nextFactoryCost = getNextFactoryBuildCost(econ.builtFactoriesCount);

  // Immediately re-evaluate sliders & profit with the new factory
  rebalanceAiProductionSliders(econ, econ.mode);
  return true;
}

/**
 * Computes approximate land neighbors between countries from bounding-box proximity
 * and initializes scarce Production economies for every nation.
 */
export function buildWorldAiBrain(world: GeneratedVoronoiWorld): WorldAiBrainState {
  const neighborsByCountry = new Map<string, Set<string>>();
  const economies = new Map<string, AiCountryEconomy>();

  for (const c of world.countries) {
    neighborsByCountry.set(c.id, new Set());
    const init = computeInitialEconomy(c);
    const citySlots = findWhiteDotCitySlots(c, init.totalFactories);
    const econ: AiCountryEconomy = {
      countryId: c.id,
      treasury: init.treasury,
      totalFactories: init.totalFactories,
      consumerFactories: init.consumerFactories,
      militaryFactories: init.militaryFactories,
      builtFactoriesCount: 0,
      citySlots,
      infantryEquipmentStock: init.infantryEquipmentStock,
      ideology: init.ideology,
      divisionsCount: init.divisions,
      atDivisionsCount: init.atDivisions,
      tankDivisionsCount: init.tankDivisions,
      mode: 'peace',
      phase: 'BUILDUP',
      targetCountryId: null,
      justifiedTargetId: null,
      unreachableTargetIds: [],
      stagingStartDay: 0,
      completedTechs: [...init.completedTechs],
      activeResearchTechId: null,
      researchDaysLeft: 0,
      militaryTechsCount: init.completedTechs.filter((id) => id.startsWith('army_')).length,
      dailyTax: 0,
      dailyUpkeep: 0,
      dailyProfit: 0,
      consumerRatioPct: 100,
      militaryRatioPct: 0,
      nextFactoryCost: getNextFactoryBuildCost(0),
      peopleTrust:
        init.ideology === 'democracy' || init.ideology === 'monarchism'
          ? 78 + (c.provinceCount % 7)
          : init.ideology === 'authoritarianism' || init.ideology === 'militarism'
            ? 62 + (c.provinceCount % 9)
            : 70 + (c.provinceCount % 8),
      sabotageDaysLeft: 0,
      enactedDebuffLawIds: [],
      researchModifier: getCountryResearchModifier(c.id),
      researchDoctrine: getCountryResearchDoctrine(c.id, init.ideology),
      lastResearchSpeed: 1,
    };
    rebalanceAiProductionSliders(econ, 'peace');
    economies.set(c.id, econ);
  }

  // Compute compact centroid & bbox per country
  const meta = world.countries.map((c) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of c.provinces) {
      if (p.seedX < minX) minX = p.seedX;
      if (p.seedX > maxX) maxX = p.seedX;
      if (p.seedY < minY) minY = p.seedY;
      if (p.seedY > maxY) maxY = p.seedY;
    }
    return { c, minX, maxX, minY, maxY };
  });

  const pad = 42;
  const maxDistSq = 95 * 95;

  for (let i = 0; i < meta.length; i++) {
    const a = meta[i];
    if (a.c.provinces.length === 0) continue;
    for (let j = i + 1; j < meta.length; j++) {
      const b = meta[j];
      if (b.c.provinces.length === 0) continue;
      if (
        a.maxX + pad < b.minX ||
        b.maxX + pad < a.minX ||
        a.maxY + pad < b.minY ||
        b.maxY + pad < a.minY
      ) {
        continue;
      }

      let touching = false;
      const stepA = Math.max(1, Math.floor(a.c.provinces.length / 22));
      const stepB = Math.max(1, Math.floor(b.c.provinces.length / 22));
      for (let pa = 0; pa < a.c.provinces.length && !touching; pa += stepA) {
        const p1 = a.c.provinces[pa];
        for (let pb = 0; pb < b.c.provinces.length; pb += stepB) {
          const p2 = b.c.provinces[pb];
          const dx = p1.seedX - p2.seedX;
          const dy = p1.seedY - p2.seedY;
          if (dx * dx + dy * dy <= maxDistSq) {
            touching = true;
            break;
          }
        }
      }

      if (touching) {
        neighborsByCountry.get(a.c.id)?.add(b.c.id);
        neighborsByCountry.get(b.c.id)?.add(a.c.id);
      }
    }
  }

  const normalized = new Map<string, string[]>();
  for (const [k, set] of neighborsByCountry) {
    normalized.set(k, [...set]);
  }

  return {
    neighborsByCountry: normalized,
    adjacencyCache: new Map(),
    economies,
    lastEconDay: 0,
    lastActionDay: 0,
    lastWarDay: 0,
    aiMobilizedCount: new Map(),
    econCursor: 0,
    actionCursor: 0,
  };
}

function getCachedAdjacency(brain: WorldAiBrainState, country: CountryData) {
  let adj = brain.adjacencyCache.get(country.id);
  if (!adj) {
    adj = buildCountryAdjacency(country);
    brain.adjacencyCache.set(country.id, adj);
  }
  return adj;
}

function getCountryPower(divsByCountry: Map<string, DivisionUnit[]>, country: CountryData): number {
  const list = divsByCountry.get(country.id);
  if (!list || list.length === 0) return Math.max(0.5, country.provinceCount * 0.08);
  let sum = 0;
  for (const d of list) sum += d.type === 'tank' ? 2.4 : 1.0;
  return sum;
}

/** Deterministic hash in [0, 1) keyed by country ID. */
function hashCountrySeed(countryId: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < countryId.length; i++) {
    h ^= countryId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/** Individual per-country research speed modifier in [0.85, 1.15] (±15%). */
export function getCountryResearchModifier(countryId: string): number {
  const unit = hashCountrySeed(countryId, 0x9e3779b9);
  return Math.round((0.85 + unit * 0.30) * 1000) / 1000;
}

/** Individual tech doctrine so even identical wealthy neighbors choose distinct trees. */
function getCountryResearchDoctrine(
  countryId: string,
  ideology: IdeologyId
): 'armor' | 'drones' | 'air' | 'balanced' {
  const r = hashCountrySeed(countryId, 0x517cc1b7);
  if (ideology === 'militarism') {
    if (r < 0.45) return 'armor';
    if (r < 0.72) return 'drones';
    if (r < 0.90) return 'air';
    return 'balanced';
  }
  if (ideology === 'democracy' || ideology === 'corporatism') {
    if (r < 0.34) return 'air';
    if (r < 0.68) return 'drones';
    if (r < 0.86) return 'armor';
    return 'balanced';
  }
  if (r < 0.28) return 'armor';
  if (r < 0.56) return 'drones';
  if (r < 0.82) return 'air';
  return 'balanced';
}

/**
 * Unified budget & upkeep guard before ANY AI purchase (divisions, factories,
 * ports/ships, drone workshops, airports).
 * Rejects spending if treasury is negative/below reserve OR if extra recurring
 * upkeep would break the bot's Production balance.
 */
export function canAiAffordPurchase(
  econ: AiCountryEconomy,
  cost: number,
  reserve = 1500,
  extraDailyUpkeep = 0
): boolean {
  if (econ.treasury <= 0 || econ.treasury < cost + reserve) return false;
  if (extraDailyUpkeep > 0) {
    const projectedProfit = econ.dailyProfit - extraDailyUpkeep;
    const minSafeProfit =
      econ.mode === 'war' && econ.treasury >= cost + reserve + 12000 ? -35 : 0;
    if (projectedProfit < minSafeProfit) return false;
  } else if (econ.dailyProfit < -100 && econ.treasury < cost + reserve + 10000) {
    return false;
  }
  return true;
}

const AI_PRIORITY_ARMOR = [
  'army_tank_1',
  'ind_fact_1',
  'army_tank_era',
  'army_tank_apfsds',
  'army_at_1',
  'army_inf_2',
  'army_tank_2',
  'ind_fact_2',
  'army_inf_trench',
  'army_tank_engine',
  'army_at_2',
  'army_inf_3',
];

const AI_PRIORITY_DRONES = [
  'air_dws_1',
  'ind_fact_1',
  'air_dln_1',
  'air_fpv_1',
  'air_int_1',
  'army_at_1',
  'army_inf_2',
  'air_dws_2',
  'air_fpv_2',
  'ind_fact_2',
  'army_tank_1',
  'air_ewb_1',
];

const AI_PRIORITY_AIR = [
  'air_fgt_1',
  'air_cas_1',
  'ind_fact_1',
  'air_field_1',
  'air_aa_1',
  'army_inf_2',
  'army_tank_1',
  'air_bmb_1',
  'air_fgt_2',
  'ind_fact_2',
  'air_cas_2',
  'army_at_1',
];

const AI_PRIORITY_DEFENSE = [
  'army_at_1',
  'ind_bunker_1',
  'army_at_tandem',
  'ind_bunker_2',
  'army_inf_trench',
  'army_at_2',
  'ind_fact_1',
  'army_inf_2',
  'ind_bunker_3',
  'army_at_mobile',
  'army_inf_medkit',
];

const AI_PRIORITY_SMALL_POOR = [
  'ind_fact_1',
  'ind_housing_1',
  'ind_med_1',
  'ind_bunker_1',
  'army_inf_trench',
  'army_at_1',
  'army_inf_2',
];

const AI_PRIORITY_BALANCED = [
  'ind_fact_1',
  'army_at_1',
  'army_tank_1',
  'air_dws_1',
  'air_fgt_1',
  'army_inf_2',
  'ind_bunker_1',
  'army_inf_trench',
  'ind_housing_1',
  'army_at_tandem',
  'ind_fact_2',
  'army_inf_medkit',
  'army_tank_2',
  'army_at_2',
  'army_inf_3',
];

export interface AiResearchContext {
  hasStrongTankNeighbor?: boolean;
  allowNuclear?: boolean;
}

/**
 * Computes individual daily research speed strictly from the bot's own economy:
 * - Own factories in white-dot cities (15–20 factories ≈ 3–4× faster than 1–2 factories).
 * - Free budget, surplus/deficit & war spending drain.
 * - Individual deterministic modifier (±15%) so identical neighbors diverge.
 */
export function computeAiResearchSpeed(
  econ: AiCountryEconomy,
  difficulty: AiDifficulty
): number {
  const ideo = IDEOLOGY_BUFFS[econ.ideology];
  const totalF = Math.max(1, econ.totalFactories);

  // Factory scaling:
  // 1 fact -> 0.45x | 2 fact -> 0.54x | 5 fact -> 0.81x | 10 fact -> 1.26x
  // 15 fact -> 1.71x (3.2x-3.8x vs 1-2 fact) | 20 fact -> 2.16x (4.0x vs 2 fact)
  const factoryFactor = Math.min(2.35, 0.36 + totalF * 0.09);

  // Budget & war funding factor: deficits or total-war mobilization slow science sharply
  let budgetFactor = 1.0;
  if (econ.treasury <= 0 || econ.dailyProfit < -120) {
    budgetFactor = 0.45;
  } else if (econ.dailyProfit < 0 || econ.treasury < 2500) {
    budgetFactor = 0.68;
  } else if (econ.treasury >= 40000 && econ.dailyProfit >= 250) {
    budgetFactor = 1.15;
  } else if (econ.treasury >= 18000 && econ.dailyProfit >= 100) {
    budgetFactor = 1.05;
  }

  // Heavy wartime strain diverts funding from labs to weapons/upkeep
  if (econ.mode === 'war' && econ.militaryRatioPct >= 55 && econ.dailyProfit < 50) {
    budgetFactor *= 0.78;
  }
  if (econ.civilWarCollapse) {
    budgetFactor *= 0.55;
  }

  const personalMod = econ.researchModifier ?? getCountryResearchModifier(econ.countryId);
  const diffMult = difficulty === 'strong' ? 1.18 : difficulty === 'medium' ? 1.0 : 0.78;

  const speed = factoryFactor * budgetFactor * personalMod * (1 + ideo.researchSpeedPct / 100) * diffMult;
  return Math.max(0.2, Math.round(speed * 1000) / 1000);
}

/**
 * Picks the next tech individually based on the bot's own factories, cash,
 * threats, and doctrine instead of every nation rushing Infantry II together.
 */
function selectNextAiResearchTech(
  econ: AiCountryEconomy,
  ctx: AiResearchContext
): (typeof RESEARCH_TREE)[number] | null {
  const done = new Set(econ.completedTechs);
  const allowNuclear = !!ctx.allowNuclear;
  const isSmallPoor =
    econ.totalFactories <= 3 &&
    econ.builtFactoriesCount < 2 &&
    econ.treasury < 12000;
  const isIndustrialPower = econ.totalFactories >= 5 && econ.treasury >= 10000;
  const doctrine =
    econ.researchDoctrine ?? getCountryResearchDoctrine(econ.countryId, econ.ideology);

  let priorityIds: string[];
  if (ctx.hasStrongTankNeighbor) {
    // Bordering a tank-heavy aggressor -> rush AT divisions & bunkers first
    priorityIds = AI_PRIORITY_DEFENSE;
  } else if (isSmallPoor) {
    // Poor 1–3 factory states focus on economy/industry first, deferring Infantry II
    priorityIds = AI_PRIORITY_SMALL_POOR;
  } else if (isIndustrialPower) {
    priorityIds =
      doctrine === 'armor'
        ? AI_PRIORITY_ARMOR
        : doctrine === 'drones'
          ? AI_PRIORITY_DRONES
          : doctrine === 'air'
            ? AI_PRIORITY_AIR
            : AI_PRIORITY_BALANCED;
  } else {
    priorityIds = AI_PRIORITY_BALANCED;
  }

  // Rotate priority order gently only after core prerequisites so small states don't stall
  const orderedCandidates = [
    ...priorityIds.map((id) => RESEARCH_TREE.find((t) => t.id === id)).filter(Boolean),
    ...RESEARCH_TREE.filter((t) => {
      if (t.id.startsWith('air_nuc_')) return allowNuclear;
      if (isSmallPoor && (t.branch === 'navy' || t.branch === 'airforce')) return false;
      return t.branch === 'army' || t.branch === 'industry' || t.branch === 'airforce';
    }),
  ];

  // Small/poor bots hold off on Infantry II until they have expanded economy at least slightly
  const deferInfantry2 =
    isSmallPoor &&
    econ.builtFactoriesCount === 0 &&
    econ.treasury < 9000 &&
    !ctx.hasStrongTankNeighbor;

  for (const tech of orderedCandidates) {
    if (!tech || done.has(tech.id)) continue;
    if (tech.id.startsWith('air_nuc_') && !allowNuclear) continue;
    if (deferInfantry2 && tech.id === 'army_inf_2') continue;
    if (tech.requires && !done.has(tech.requires)) continue;
    // Don't start ultra-expensive techs if the bot can't sustain basic industrial research
    if (isSmallPoor && tech.cost > 45000) continue;
    return tech;
  }
  return null;
}

/**
 * Nuclear program balance gate for AI:
 * A bot may ONLY attempt nuclear research (`air_nuc_*`) if it is:
 * - Ranked in the TOP 3 richest countries in the world by treasury
 * - Controlling large territory (>= 40 provinces & >= 6 white-dot cities)
 * - Running a massive budget surplus (profit >= 400 & treasury >= 120,000)
 */
export function canAiStartNuclearProgram(
  econ: AiCountryEconomy,
  country: CountryData,
  brain: WorldAiBrainState
): boolean {
  if (country.provinceCount < 40 || econ.citySlots.length < 6) return false;
  if (econ.dailyProfit < 400 || econ.treasury < 120000) return false;

  let richerCount = 0;
  for (const [cid, other] of brain.economies) {
    if (cid === econ.countryId) continue;
    if (other.treasury > econ.treasury) {
      richerCount += 1;
      if (richerCount >= 3) return false;
    }
  }
  return true;
}

export function advanceAiResearch(
  econ: AiCountryEconomy,
  daysElapsed: number,
  difficulty: AiDifficulty,
  allowNuclear = false,
  hasStrongTankNeighbor = false
): void {
  if (econ.researchModifier === undefined) {
    econ.researchModifier = getCountryResearchModifier(econ.countryId);
  }
  if (econ.researchDoctrine === undefined) {
    econ.researchDoctrine = getCountryResearchDoctrine(econ.countryId, econ.ideology);
  }

  const speedMult = computeAiResearchSpeed(econ, difficulty);
  econ.lastResearchSpeed = speedMult;

  if (econ.activeResearchTechId) {
    econ.researchDaysLeft -= daysElapsed * speedMult;
    if (econ.researchDaysLeft <= 0) {
      if (!econ.completedTechs.includes(econ.activeResearchTechId)) {
        econ.completedTechs.push(econ.activeResearchTechId);
        if (econ.activeResearchTechId.startsWith('army_')) {
          econ.militaryTechsCount += 1;
        }
      }
      econ.activeResearchTechId = null;
      econ.researchDaysLeft = 0;
    } else {
      return;
    }
  }

  const nextTech = selectNextAiResearchTech(econ, {
    allowNuclear,
    hasStrongTankNeighbor,
  });
  if (!nextTech) return;

  econ.activeResearchTechId = nextTech.id;
  // Base duration directly matches tech.days; speedMult handles the 3-4x factory/economy gap.
  econ.researchDaysLeft = Math.max(10, nextTech.days);
}

/**
 * Phase 2 (STAGING): locates all provinces owned by `agg` bordering `def`,
 * prioritizing strike-fist hexes opposite `def`'s white-dot cities and narrow junctions.
 */
export function findBorderStagingHexes(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  agg: CountryData,
  def: CountryData,
  defEcon?: AiCountryEconomy
): { borderHexIds: number[]; spearheadHexIds: number[]; enemyBorderHexIds: number[] } {
  const defCityIds = new Set<number>(
    defEcon ? defEcon.citySlots.map((s) => s.provinceId) : [def.capitalProvinceId].filter((x): x is number => x !== null)
  );
  const borderScored: Array<{ id: number; score: number }> = [];
  const enemyBorderSet = new Set<number>();

  for (const p of agg.provinces) {
    if (p.countryId !== agg.id) continue;
    const neighbors = worldAdj.get(p.id) ?? [];
    let enemyAdjCount = 0;
    let oppositeCity = false;

    for (const npId of neighbors) {
      const np = world.provinces[npId];
      if (!np || np.countryId !== def.id) continue;
      enemyAdjCount += 1;
      enemyBorderSet.add(npId);
      if (defCityIds.has(npId) || np.isCapital) {
        oppositeCity = true;
      }
    }

    if (enemyAdjCount > 0) {
      // Favor hexes opposite white-dot cities and narrow pinch junctions (2+ enemy neighbors)
      const score = (oppositeCity ? 100 : 0) + enemyAdjCount * 15;
      borderScored.push({ id: p.id, score });
    }
  }

  borderScored.sort((a, b) => b.score - a.score);
  const borderHexIds = borderScored.map((b) => b.id);
  const spearheadHexIds = borderHexIds.slice(0, Math.max(1, Math.min(3, borderHexIds.length)));

  // Sort enemy border hexes with white-dot cities first for immediate Day-1 offensive thrust!
  const enemyBorderHexIds = [...enemyBorderSet].sort((a, b) => {
    const ca = defCityIds.has(a) || world.provinces[a]?.isCapital ? 1 : 0;
    const cb = defCityIds.has(b) || world.provinces[b]?.isCapital ? 1 : 0;
    return cb - ca;
  });

  return { borderHexIds, spearheadHexIds, enemyBorderHexIds };
}

/**
 * Checks whether an AI nation has satisfied ALL Phase 1 (BUILDUP) readiness gates:
 * - >= 2–3 military technologies completed
 * - >= 5–6 division strike force
 * - Daily Profit strictly in the plus (>= 0)
 * - 1.3–1.5x power advantage over a valid neighbor target
 */
export function isAiReadyToStageWar(
  econ: AiCountryEconomy,
  unitsCount: number,
  difficulty: AiDifficulty
): boolean {
  const minMilTechs = difficulty === 'strong' ? 2 : 3;
  const minDivs = difficulty === 'strong' ? 5 : 6;
  return (
    econ.militaryTechsCount >= minMilTechs &&
    unitsCount >= minDivs &&
    econ.dailyProfit >= 0 &&
    econ.treasury >= 6000
  );
}

export function selectBestAiTarget(
  agg: CountryData,
  aggPower: number,
  neighbors: string[],
  countryById: Map<string, CountryData>,
  brain: WorldAiBrainState,
  divsByCountry: Map<string, DivisionUnit[]>,
  atWarCountries: Set<string>,
  activeWarByPair: Set<string>,
  activeWars: ActiveWar[],
  playerCountryId: string | null,
  playerRelations: Record<string, DiplomacyRelation>,
  difficulty: AiDifficulty,
  day: number,
  worldAdj?: Map<number, number[]>,
  world?: GeneratedVoronoiWorld,
  truces: ActiveTruce[] = []
): { defender: CountryData; isBackstab: boolean; isOpportunistic: boolean } | null {
  let best: {
    score: number;
    defender: CountryData;
    isBackstab: boolean;
    isOpportunistic: boolean;
  } | null = null;
  const minRatio = difficulty === 'strong' ? 1.3 : 1.5;

  const aggEcon = brain.economies.get(agg.id);
  const unreachable = new Set(aggEcon?.unreachableTargetIds ?? []);

  for (const defId of neighbors) {
    const def = countryById.get(defId);
    if (!def) continue;
    if (unreachable.has(def.id)) continue;
    if (activeWarByPair.has(`${agg.id}:${def.id}`)) continue;
    if (hasActiveTruce(truces, agg.id, def.id, day)) continue;

    const shieldDays = getMicrostateProtectionDays(def.meta.code);
    if (shieldDays > 0 && day < shieldDays) continue;

    const isPlayerTarget = def.id === playerCountryId;
    const rel = isPlayerTarget ? playerRelations[agg.id] : undefined;
    if (rel?.status === 'alliance' || rel?.status === 'nap') continue;
    const isFriendlyOrAlly =
      rel?.status === 'friendly' || rel?.status === 'trade' || rel?.status === 'guarantee';
    if (isFriendlyOrAlly && difficulty !== 'strong') continue;

    // Count how many active wars the neighbor is already fighting on other fronts
    const defWarCount = activeWars.filter(
      (w) => w.aggressorId === def.id || w.defenderId === def.id
    ).length;
    const isAlreadyAtWar = defWarCount > 0 || atWarCountries.has(def.id);

    // Opportunism: if neighbor is distracted in war, bots tolerate a slightly lower raw ratio!
    const effectiveMinRatio = isAlreadyAtWar ? Math.max(0.95, minRatio - 0.35) : minRatio;
    const defPower = getCountryPower(divsByCountry, def);
    const powerRatio = aggPower / Math.max(0.8, defPower);
    if (powerRatio < effectiveMinRatio) continue;

    const defEcon = brain.economies.get(def.id);
    const defDivs = divsByCountry.get(def.id) ?? [];
    const occupiedDefProvs = new Set<number>(defDivs.map((d) => d.provinceId));

    // Count undefended white-dot cities bordering our nation (prime opportunistic targets!)
    let undefendedBorderCities = 0;
    if (world && worldAdj && defEcon) {
      const defCityIds = new Set(defEcon.citySlots.map((s) => s.provinceId));
      for (const p of agg.provinces) {
        for (const npId of worldAdj.get(p.id) ?? []) {
          const np = world.provinces[npId];
          if (!np || np.countryId !== def.id) continue;
          if ((defCityIds.has(npId) || np.isCapital) && !occupiedDefProvs.has(npId)) {
            undefendedBorderCities += 1;
          }
        }
      }
    }

    const cityBonus = defEcon ? Math.min(35, defEcon.citySlots.length * 10) : 10;
    const distractedBonus = isAlreadyAtWar ? 55 * Math.max(1, defWarCount) : 0;
    const undefendedCityBonus = isAlreadyAtWar
      ? Math.min(60, undefendedBorderCities * 25)
      : Math.min(25, undefendedBorderCities * 10);
    const advantageScore = Math.min(55, (powerRatio - 0.85) * 30);
    const backstabAdjust = isFriendlyOrAlly ? (isAlreadyAtWar ? 24 : -12) : 0;
    const score =
      advantageScore + cityBonus + distractedBonus + undefendedCityBonus + backstabAdjust;

    if (!best || score > best.score) {
      best = {
        score,
        defender: def,
        isBackstab: isFriendlyOrAlly,
        isOpportunistic: isAlreadyAtWar,
      };
    }
  }

  return best
    ? {
        defender: best.defender,
        isBackstab: best.isBackstab,
        isOpportunistic: best.isOpportunistic,
      }
    : null;
}

function findClosestProvinceToward(
  country: CountryData,
  targetX: number,
  targetY: number
): number | null {
  let bestId: number | null = null;
  let bestD2 = Infinity;
  for (const p of country.provinces) {
    const dx = p.seedX - targetX;
    const dy = p.seedY - targetY;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestId = p.id;
    }
  }
  return bestId;
}

export interface AiAllianceProposal {
  fromCountryId: string;
  sharedThreatId: string | null;
  sharedEnemyId: string | null;
  reason: 'threat' | 'enemy' | 'ideology';
}

export interface AiTradeAllianceProposal {
  fromCountryId: string;
  reason: 'neighbor' | 'relations' | 'ideology';
}

function getCountryApproxLonLat(country: CountryData): [number, number] {
  const provs = country.provinces;
  if (!provs || provs.length === 0) return [0, 0];
  let sumLon = 0;
  let sumLat = 0;
  const step = Math.max(1, Math.floor(provs.length / 12));
  let count = 0;
  for (let i = 0; i < provs.length; i += step) {
    sumLon += provs[i].lon;
    sumLat += provs[i].lat;
    count++;
  }
  return count > 0 ? [sumLon / count, sumLat / count] : [provs[0].lon, provs[0].lat];
}

type GeoRegionId =
  | 'europe'
  | 'russia_cis'
  | 'mena'
  | 'sub_saharan_africa'
  | 'south_asia'
  | 'east_se_asia'
  | 'oceania'
  | 'north_america'
  | 'south_america';

function getGeoRegion(lon: number, lat: number): GeoRegionId {
  if (lon < -30) {
    return lat >= 12 ? 'north_america' : 'south_america';
  }
  if (lon >= 110 && lat < -10) return 'oceania';
  if (lat >= 35 && lon >= -15 && lon <= 32) return 'europe';
  if (lat >= 41 && lon > 32) return 'russia_cis';
  if (lat >= 12 && lat < 41 && lon >= -18 && lon <= 62) return 'mena';
  if (lat < 12 && lon >= -20 && lon <= 55) return 'sub_saharan_africa';
  if (lat >= 5 && lat < 37 && lon > 62 && lon <= 95) return 'south_asia';
  return 'east_se_asia';
}

export function areCountriesGeographicallyClose(
  a: CountryData,
  b: CountryData,
  isNeighbor: boolean
): boolean {
  if (isNeighbor) return true;
  const [lonA, latA] = getCountryApproxLonLat(a);
  const [lonB, latB] = getCountryApproxLonLat(b);
  if (getGeoRegion(lonA, latA) === getGeoRegion(lonB, latB)) return true;
  const dLon = Math.min(Math.abs(lonA - lonB), 360 - Math.abs(lonA - lonB));
  const dLat = Math.abs(latA - latB);
  return Math.hypot(dLon, dLat) <= 22;
}

const IDEOLOGY_COMPATIBLE_GROUPS: Record<IdeologyId, IdeologyId[]> = {
  democracy: ['democracy', 'corporatism'],
  corporatism: ['corporatism', 'democracy', 'monarchism'],
  monarchism: ['monarchism', 'theocracy', 'authoritarianism', 'corporatism'],
  theocracy: ['theocracy', 'monarchism', 'authoritarianism'],
  authoritarianism: ['authoritarianism', 'monarchism', 'theocracy', 'militarism', 'nationalism'],
  nationalism: ['nationalism', 'militarism', 'authoritarianism'],
  militarism: ['militarism', 'nationalism', 'authoritarianism'],
  communism: ['communism'],
};

const IDEOLOGY_HOSTILE_PAIRS: Array<[IdeologyId, IdeologyId]> = [
  ['communism', 'democracy'],
  ['communism', 'corporatism'],
  ['communism', 'nationalism'],
  ['communism', 'militarism'],
  ['communism', 'monarchism'],
  ['democracy', 'nationalism'],
  ['democracy', 'militarism'],
  ['democracy', 'authoritarianism'],
];

export function areIdeologiesCompatible(a: IdeologyId, b: IdeologyId): boolean {
  return a === b || IDEOLOGY_COMPATIBLE_GROUPS[a].includes(b);
}

export function areIdeologiesHostile(a: IdeologyId, b: IdeologyId): boolean {
  return IDEOLOGY_HOSTILE_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export const MAX_ALLIANCES = 4;

export type AllianceRejectionCode =
  | 'strict_neutrality'
  | 'army_not_ready'
  | 'economic_hardship'
  | 'ideology_mismatch'
  | 'avoid_war'
  | 'border_disputes'
  | 'deep_distrust'
  | 'diplomatic_insult';

export interface AllianceRejectionOption {
  code: AllianceRejectionCode;
  title: { uk: string; en: string };
  penalty: number;
  highWarRisk?: boolean;
}

export const ALLIANCE_REJECTION_REASONS: AllianceRejectionOption[] = [
  {
    code: 'strict_neutrality',
    title: {
      uk: 'Посилання на суворий нейтралітет',
      en: 'Citing strict neutrality',
    },
    penalty: -5,
  },
  {
    code: 'army_not_ready',
    title: {
      uk: 'Зараз наша армія не готова до нових зобов’язань',
      en: 'Our army is not ready for new commitments',
    },
    penalty: -10,
  },
  {
    code: 'economic_hardship',
    title: {
      uk: 'Економічні труднощі всередині країни',
      en: 'Domestic economic difficulties',
    },
    penalty: -10,
  },
  {
    code: 'ideology_mismatch',
    title: {
      uk: 'Різні ідеологічні погляди наших урядів',
      en: 'Different ideological views between our governments',
    },
    penalty: -15,
  },
  {
    code: 'avoid_war',
    title: {
      uk: 'Небажання втягуватися у чужі конфлікти',
      en: 'Unwillingness to be drawn into foreign conflicts',
    },
    penalty: -15,
  },
  {
    code: 'border_disputes',
    title: {
      uk: 'Наявність невирішених прикордонних питань',
      en: 'Unresolved border disputes',
    },
    penalty: -20,
  },
  {
    code: 'deep_distrust',
    title: {
      uk: 'Недовіра до зовнішньої політики вашого уряду',
      en: 'Distrust toward your government’s foreign policy',
    },
    penalty: -25,
  },
  {
    code: 'diplomatic_insult',
    title: {
      uk: 'Відкрита дипломатична зневага (жорстка відмова)',
      en: 'Open diplomatic defiance (harsh refusal)',
    },
    penalty: -30,
    highWarRisk: true,
  },
];

export function getInitialRelationOpinion(
  playerIdeology: IdeologyId,
  targetIdeology: IdeologyId,
  isNeighborOrClose = false
): number {
  if (areIdeologiesHostile(playerIdeology, targetIdeology)) return -25;
  if (playerIdeology === targetIdeology) {
    return isNeighborOrClose ? 30 : 20;
  }
  if (areIdeologiesCompatible(playerIdeology, targetIdeology)) {
    return isNeighborOrClose ? 25 : 20;
  }
  return 0;
}

export function getRelationLabel(opinion: number, language: Language): string {
  const uk = language === 'uk';
  if (opinion <= -60) return uk ? 'Люта ворожнеча' : 'Bitter Hostility';
  if (opinion <= -20) return uk ? 'Ворожість' : 'Hostile';
  if (opinion <= -5) return uk ? 'Прохолода' : 'Cool';
  if (opinion < 15) return uk ? 'Нейтралітет' : 'Neutral';
  if (opinion < 45) return uk ? 'Дружні стосунки' : 'Friendly';
  if (opinion < 75) return uk ? 'Тісне партнерство' : 'Close Partner';
  return uk ? 'Братній союз' : 'Brotherly Alliance';
}

export function evaluateAllianceProposal(params: {
  playerIdeology: IdeologyId;
  targetIdeology: IdeologyId;
  opinion: number;
  status: DiplomacyRelation['status'];
  atWarWithEachOther: boolean;
  hasSharedEnemy: boolean;
  hasSharedThreat: boolean;
  playerProvinceCount: number;
  targetProvinceCount: number;
  playerDivisionsCount?: number;
  targetDivisionsCount?: number;
  playerAtWar?: boolean;
  playerCapturedProvinces?: number;
  isNeighbor?: boolean;
  isSameRegion?: boolean;
  playerAttacksFriend?: boolean;
  targetFearsHegemon?: boolean;
  targetIsStrictNeutral?: boolean;
  language: Language;
  targetName: string;
}): {
  accepted: boolean;
  score?: number;
  reasonCode?: AllianceRejectionCode;
  reasonTitle?: string;
  reason: string;
  opinionDelta: number;
} {
  const {
    playerIdeology,
    targetIdeology,
    opinion,
    status,
    atWarWithEachOther,
    hasSharedEnemy,
    hasSharedThreat,
    isNeighbor = false,
    isSameRegion = false,
    playerAttacksFriend = false,
    targetFearsHegemon = false,
    language,
    targetName,
  } = params;
  const uk = language === 'uk';

  if (atWarWithEachOther) {
    return {
      accepted: false,
      score: -100,
      reasonCode: 'deep_distrust',
      reasonTitle: uk ? 'Дипломатична образа та глибока недовіра' : 'Diplomatic Offense & Deep Distrust',
      reason: uk
        ? `Неможливо укласти альянс із державою ${targetName} під час війни.`
        : `Cannot form an alliance with ${targetName} while at war.`,
      opinionDelta: 0,
    };
  }
  if (status === 'alliance') {
    return {
      accepted: false,
      score: 100,
      reason: uk
        ? `Ви вже перебуваєте в альянсі з державою ${targetName}.`
        : `You are already allied with ${targetName}.`,
      opinionDelta: 0,
    };
  }

  const sameIdeo = playerIdeology === targetIdeology;
  const compatible = areIdeologiesCompatible(playerIdeology, targetIdeology);
  const hostile = areIdeologiesHostile(playerIdeology, targetIdeology);

  // Transparent alliance acceptance score (>= 30 => ACCEPTED).
  // Alliances exist for deterrence BEFORE wars, so active shared war is NOT required!
  let score = 0;

  // +35: Shared border or close region (e.g., Europe / regional neighbors)
  if (isNeighbor || isSameRegion) score += 35;

  // +25: Same or compatible ideology (e.g., democracy + democracy)
  if (sameIdeo || compatible) score += 25;

  // +30: Common strong threat neighbor (or shared enemy / hegemon threat)
  if (hasSharedEnemy || hasSharedThreat || targetFearsHegemon) score += 30;

  // Direct relations contribution (e.g., opinion +15 => +15)
  score += Math.round(opinion);

  // Penalties ONLY for real conflicts
  if (hostile) score -= 40;
  if (playerAttacksFriend) score -= 50;
  if (opinion < -20) score -= 30;

  if (score >= 30) {
    return {
      accepted: true,
      score,
      reason: uk
        ? `Держава ${targetName} ПРИЙНЯЛА вашу пропозицію альянсу! (Бали: ${score}/30) Тепер діє спільна оборона та вільний прохід військ.`
        : `${targetName} ACCEPTED your alliance proposal! (Score: ${score}/30) Mutual defense and military access are now active.`,
      opinionDelta: 30,
    };
  }

  return {
    accepted: false,
    score,
    reason: uk
      ? `Держава ${targetName} відхилила вашу пропозицію альянсу (бали: ${score}/30). Покращте стосунки або зміцніть співпрацю.`
      : `${targetName} declined your alliance proposal (score: ${score}/30). Improve relations to reach the threshold.`,
    opinionDelta: -5,
  };
}

export interface AiTickInput {
  world: GeneratedVoronoiWorld;
  worldAdj?: Map<number, number[]>;
  brain: WorldAiBrainState;
  difficulty: AiDifficulty;
  day: number;
  language: Language;
  playerCountryId: string | null;
  playerIdeology?: IdeologyId;
  playerRelations: Record<string, DiplomacyRelation>;
  playerTradeAllies?: string[];
  wars: ActiveWar[];
  truces?: ActiveTruce[];
  divisions: DivisionUnit[];
  canOfferDiplomaticPopup?: boolean;
  diplomaticCooldowns?: Record<string, number>;
  nowMs?: number;
}

export interface AiAttackOrder {
  attackerId: string;
  defenderProvinceId: number;
}

export interface AiTickResult {
  newWars: ActiveWar[];
  relationBreaks: string[]; // country IDs that betrayed player -> switch to 'rival'
  divisionMoves: Array<{
    divisionId: string;
    targetProvinceId: number;
    path: number[];
    facing: 1 | -1;
  }>;
  attackOrders: AiAttackOrder[];
  spawnedDivisions: DivisionUnit[];
  launchedAiShips: Array<{ countryId: string; specId: string }>;
  capitulations: Array<{ victorId: string; loserId: string }>;
  allianceProposals: AiAllianceProposal[];
  tradeAllianceProposals: AiTradeAllianceProposal[];
  notices: AiEventNotice[];
}

/**
 * Executes one daily AI economy simulation + strategic turn for all world bots:
 * - Daily Production simulation: strictly applies Consumer Goods (+Tax) vs Military (-Upkeep, +Eq).
 * - Dynamic Production sliders: 75–80% CG in peace; 50–60% MIL pre-war/war with Profit safeguard.
 * - Smart ROI factory investment: buys factories ONLY in white-dot cities starting at 2.8k
 *   until marginal escalating price hits cutoff (~6k–8k), then redirects money to army/war.
 * - Tactical moves, army recruitment, opportunistic wars, and backstabbing (Strong AI).
 */
export function runAiTick(input: AiTickInput): AiTickResult {
  const {
    world,
    brain,
    difficulty,
    day,
    language,
    playerCountryId,
    playerIdeology,
    playerRelations,
    playerTradeAllies = [],
    wars,
    truces = [],
    divisions,
    canOfferDiplomaticPopup = false,
    diplomaticCooldowns = {},
    nowMs = Date.now(),
  } = input;

  const result: AiTickResult = {
    newWars: [],
    relationBreaks: [],
    divisionMoves: [],
    attackOrders: [],
    spawnedDivisions: [],
    launchedAiShips: [],
    capitulations: [],
    allianceProposals: [],
    tradeAllianceProposals: [],
    notices: [],
  };

  // Index divisions & active wars
  const divsByCountry = new Map<string, DivisionUnit[]>();
  for (const d of divisions) {
    const arr = divsByCountry.get(d.countryId);
    if (arr) arr.push(d);
    else divsByCountry.set(d.countryId, [d]);
  }

  const activeWars = wars.filter((w) => w.status === 'active');
  // Bidirectional alliance military access: AI allies may freely traverse player & co-ally territory
  const canAiTraverse = (moverId: string, provId: number): boolean => {
    const ownerId = world.provinces[provId]?.countryId;
    if (!ownerId) return false;
    if (ownerId === moverId) return true;
    if (playerCountryId && playerRelations[moverId]?.status === 'alliance') {
      if (ownerId === playerCountryId) return true;
      if (playerRelations[ownerId]?.status === 'alliance') return true;
    }
    return false;
  };
  const activeWarByPair = new Set<string>();
  const atWarCountries = new Set<string>();
  for (const w of activeWars) {
    activeWarByPair.add(`${w.aggressorId}:${w.defenderId}`);
    activeWarByPair.add(`${w.defenderId}:${w.aggressorId}`);
    atWarCountries.add(w.aggressorId);
    atWarCountries.add(w.defenderId);
  }

  const countryById = new Map<string, CountryData>();
  for (const c of world.countries) countryById.set(c.id, c);

  // Single O(N) pass to count live owned provinces per country (tracks captures accurately)
  const liveOwnedCount = new Map<string, number>();
  for (let i = 0; i < world.provinces.length; i++) {
    const cid = world.provinces[i]?.countryId;
    if (cid) liveOwnedCount.set(cid, (liveOwnedCount.get(cid) ?? 0) + 1);
  }

  // 0. Staggered round-robin AI Production economy tick (~32 countries per tick instead of all 150+!)
  if (day > brain.lastEconDay) {
    brain.lastEconDay = day;
    const totalCountries = world.countries.length;
    const ECON_BATCH_SIZE = 32;
    const startIdx = (brain.econCursor ?? 0) % Math.max(1, totalCountries);
    const countToProcess = Math.min(totalCountries, ECON_BATCH_SIZE);
    brain.econCursor = (startIdx + countToProcess) % Math.max(1, totalCountries);

    for (let k = 0; k < countToProcess; k++) {
      const c = world.countries[(startIdx + k) % totalCountries];
      if (c.id === playerCountryId) continue;
      const econ = brain.economies.get(c.id);
      if (!econ) continue;
      const daysElapsed = Math.max(1, day - (econ.lastEconDay ?? 0));
      econ.lastEconDay = day;

      const units = divsByCountry.get(c.id) ?? [];
      let infCount = 0;
      let atCount = 0;
      let tankCount = 0;
      for (const u of units) {
        if (u.type === 'tank') tankCount += 1;
        else if (u.type === 'antitank') atCount += 1;
        else infCount += 1;
      }
      econ.divisionsCount = infCount;
      econ.atDivisionsCount = atCount;
      econ.tankDivisionsCount = tankCount;

      // Sync phase with active wars (if attacked, immediately enter WAR phase!)
      if (atWarCountries.has(c.id)) {
        econ.phase = 'WAR';
      } else if (econ.phase === 'WAR') {
        econ.phase = 'BUILDUP';
        econ.targetCountryId = null;
      }

      // Advance individual economy-driven AI technology research
      // (nuclear strictly gated to top-3 hegemon empires; tank-threatened borders rush AT & bunkers!)
      const prevTechCount = econ.completedTechs.length;
      const allowNuclear = canAiStartNuclearProgram(econ, c, brain);
      const neighborIdsForTech = brain.neighborsByCountry.get(c.id) ?? [];
      const hasStrongTankNeighbor = neighborIdsForTech.some((nid) => {
        const nUnits = divsByCountry.get(nid) ?? [];
        const nTanks = nUnits.filter((u) => u.type === 'tank').length;
        return nTanks >= 2 || (nUnits.length > 0 && nTanks / nUnits.length >= 0.2);
      });
      advanceAiResearch(econ, daysElapsed, difficulty, allowNuclear, hasStrongTankNeighbor);
      if (econ.completedTechs.length > prevTechCount) {
        for (let ui = 0; ui < units.length; ui++) {
          Object.assign(units[ui], syncDivisionTechStats(units[ui], econ.completedTechs));
        }
      }

      // Coastal AI nations actively build & launch fleet ships ONLY when budget & reserve stay healthy
      if (
        !LANDLOCKED_CODES.has(c.meta.code) &&
        c.provinceCount >= 5 &&
        econ.dailyProfit >= 60 &&
        Math.random() < (difficulty === 'strong' ? 0.08 : 0.04)
      ) {
        const specId =
          econ.treasury >= 48000 && c.provinceCount >= 18
            ? 'navy_bb_1'
            : econ.treasury >= 32000
              ? 'navy_dd_1'
              : 'navy_sub_1';
        const cost = specId === 'navy_bb_1' ? 22000 : specId === 'navy_dd_1' ? 14000 : 12000;
        if (canAiAffordPurchase(econ, cost, 10000, 0)) {
          econ.treasury -= cost;
          result.launchedAiShips.push({ countryId: c.id, specId });
        }
      }

      // Determine strategic economic posture from the 3-phase state machine
      let mode: AiEconomyMode = 'peace';
      if (econ.phase === 'WAR') {
        mode = 'war';
      } else if (econ.phase === 'STAGING') {
        mode = 'prewar';
      } else if (econ.infantryEquipmentStock < 10 && difficulty !== 'weak') {
        mode = 'prewar';
      }

      // Tick down sabotage timer & adjust AI public trust from real economy state (NO penalty just for being at war!)
      if ((econ.sabotageDaysLeft ?? 0) > 0) {
        econ.sabotageDaysLeft = Math.max(0, (econ.sabotageDaysLeft ?? 0) - daysElapsed);
      }
      const curTrust = econ.peopleTrust ?? 74;
      const econHealthy = econ.treasury >= 0 && econ.dailyProfit >= 0 && econ.consumerFactories > 0;
      const econDeclining = econ.treasury < 0 || econ.dailyProfit < -150 || econ.consumerFactories <= 0;
      const drift = econDeclining ? -0.14 : econHealthy ? 0.12 : 0.02;
      econ.peopleTrust = Math.max(10, Math.min(95, curTrust + drift * daysElapsed));

      rebalanceAiProductionSliders(econ, mode);

      // Apply daily Profit & Infantry Equipment output (3x lower during civil-war economic collapse!)
      const ideo = IDEOLOGY_BUFFS[econ.ideology];
      const collapseFactor = econ.civilWarCollapse ? 1 / 3 : 1;
      const sabProdFactor = (econ.sabotageDaysLeft ?? 0) > 0 ? 0.65 : 1;
      econ.treasury = Math.max(0, econ.treasury + econ.dailyProfit * daysElapsed);
      const eqDaily =
        econ.militaryFactories *
        BASE_EQ_PER_MIL_FACTORY *
        (1 + ideo.factoryProdPct / 100) *
        collapseFactor *
        sabProdFactor;
      econ.infantryEquipmentStock =
        Math.round((econ.infantryEquipmentStock + eqDaily * daysElapsed) * 10) / 10;

      // Try ROI-based factory expansion (white-dot cities only, base 2.8k rising)
      if (!econ.civilWarCollapse) {
        tryAiBuildFactory(econ, difficulty);
      }
    }
  }

  // Difficulty cadence & aggressiveness parameters
  const actionCooldown = difficulty === 'strong' ? 2 : difficulty === 'medium' ? 4 : 7;
  const moveBudget = difficulty === 'strong' ? 8 : difficulty === 'medium' ? 4 : 1;
  const recruitChance = difficulty === 'strong' ? 0.34 : difficulty === 'medium' ? 0.2 : 0.08;

  if (day - brain.lastActionDay < actionCooldown) return result;
  brain.lastActionDay = day;

  const eligibleAi = world.countries.filter(
    (c) =>
      c.id !== playerCountryId &&
      (liveOwnedCount.get(c.id) ?? c.provinces.length) >= 2 &&
      (divsByCountry.get(c.id)?.length ?? 0) > 0
  );

  // Round-robin slice of eligible AI nations so we never run strategic checks on all 150 nations in 1 tick
  const ACTION_BATCH_SIZE = 20;
  const actionStart = (brain.actionCursor ?? 0) % Math.max(1, eligibleAi.length);
  const actionCount = Math.min(eligibleAi.length, ACTION_BATCH_SIZE);
  brain.actionCursor = (actionStart + actionCount) % Math.max(1, eligibleAi.length);
  const actionBatch: CountryData[] = [];
  for (let k = 0; k < actionCount; k++) {
    actionBatch.push(eligibleAi[(actionStart + k) % eligibleAi.length]);
  }
  // Always include countries actively at war so combat responses stay crisp
  for (const c of eligibleAi) {
    if (atWarCountries.has(c.id) && !actionBatch.includes(c)) {
      actionBatch.push(c);
    }
  }

  // 1a. Coordinated Multi-Hex Pincer Attacks (AI converges 2-3 adjacent divisions on ONE enemy hex!)
  if (input.worldAdj && activeWars.length > 0 && difficulty !== 'weak') {
    for (const countryId of atWarCountries) {
      if (countryId === playerCountryId) continue;
      const myUnits = divsByCountry.get(countryId) ?? [];
      if (myUnits.length === 0) continue;

      // Check if this AI already controls a war enemy's original capital -> force capitulation!
      for (const w of activeWars) {
        const enemyId =
          w.aggressorId === countryId
            ? w.defenderId
            : w.defenderId === countryId
              ? w.aggressorId
              : null;
        if (!enemyId || enemyId === playerCountryId) continue;
        const enemyCountry = countryById.get(enemyId);
        if (!enemyCountry || enemyCountry.capitalProvinceId === null) continue;
        const enemyCap = world.provinces[enemyCountry.capitalProvinceId];
        if (enemyCap && enemyCap.countryId === countryId) {
          result.capitulations.push({ victorId: countryId, loserId: enemyId });
        }
      }

      // Score enemy-occupied provinces adjacent to multiple friendly units
      const candidates = new Map<number, DivisionUnit[]>();
      for (const u of myUnits) {
        if (u.hp < 20 || u.inCombat || u.isRetreating) continue;
        const adjProvs = input.worldAdj.get(u.provinceId) ?? [];
        for (const npId of adjProvs) {
          const hasEnemy = divisions.some(
            (ed) => ed.provinceId === npId && areCountriesAtWar(wars, countryId, ed.countryId)
          );
          if (!hasEnemy) continue;
          const list = candidates.get(npId);
          if (list) {
            if (!list.some((x) => x.provinceId === u.provinceId)) list.push(u);
          } else {
            candidates.set(npId, [u]);
          }
        }
      }

      // Pick the best target with the MOST distinct flanking directions (prioritize 2–3 direction pincers!)
      let bestTarget: { provId: number; attackers: DivisionUnit[] } | null = null;
      for (const [provId, attackers] of candidates) {
        if (!bestTarget || attackers.length > bestTarget.attackers.length) {
          bestTarget = { provId, attackers };
        }
      }

      if (bestTarget && bestTarget.attackers.length >= (difficulty === 'strong' ? 1 : 2)) {
        const maxFlank = difficulty === 'strong' ? 3 : 2;
        for (const atk of bestTarget.attackers.slice(0, maxFlank)) {
          result.attackOrders.push({
            attackerId: atk.id,
            defenderProvinceId: bestTarget.provId,
          });
        }
      }
    }
  }

  // 1b. Tactical movement: move idle AI units toward borders with rivals / war enemies
  let movesIssued = 0;
  for (let attempt = 0; attempt < eligibleAi.length && movesIssued < moveBudget; attempt++) {
    const idx = Math.floor(Math.random() * eligibleAi.length);
    const country = eligibleAi[idx];
    const units = divsByCountry.get(country.id) ?? [];
    const idle = units.filter((u) => u.path.length === 0 && !u.inCombat && !u.isRetreating);
    if (idle.length === 0) continue;

    const activeEnemyId = activeWars
      .map((w) =>
        w.aggressorId === country.id
          ? w.defenderId
          : w.defenderId === country.id
            ? w.aggressorId
            : null
      )
      .find(Boolean);

    const neighbors = brain.neighborsByCountry.get(country.id) ?? [];
    const targetCountryId =
      activeEnemyId ??
      (neighbors.length > 0 ? neighbors[Math.floor(Math.random() * neighbors.length)] : null);
    if (!targetCountryId) continue;

    const targetCountry = countryById.get(targetCountryId);
    if (!targetCountry || targetCountry.provinces.length === 0) continue;

    const targetCap =
      targetCountry.provinces.find((p) => p.id === targetCountry.capitalProvinceId) ??
      targetCountry.provinces[0];

    const destProvId = findClosestProvinceToward(country, targetCap.seedX, targetCap.seedY);
    if (destProvId === null) continue;
    // STRICT NO-STACKING: never send an AI unit onto an already occupied friendly hex
    if (isProvinceOccupied(divisions, destProvId)) continue;

    const div = idle[Math.floor(Math.random() * idle.length)];
    if (div.provinceId === destProvId) continue;

    const adj = input.worldAdj ?? getCachedAdjacency(brain, country);
    const path = findProvincePath(adj, div.provinceId, destProvId, (pid) =>
      canAiTraverse(country.id, pid)
    );
    if (!path || path.length === 0) continue;

    const firstProv = world.provinces[path[0]];
    const facing: 1 | -1 = firstProv && firstProv.seedX < div.x ? -1 : 1;
    result.divisionMoves.push({
      divisionId: div.id,
      targetProvinceId: destProvId,
      path,
      facing,
    });
    movesIssued += 1;
  }

  // 2. Economy-funded AI reinforcement: builds up to a 5–6+ division strike army during BUILDUP
  if (Math.random() < recruitChance && eligibleAi.length > 0) {
    const recruiter = eligibleAi[Math.floor(Math.random() * eligibleAi.length)];
    const econ = brain.economies.get(recruiter.id);
    const currentCount = divsByCountry.get(recruiter.id)?.length ?? 0;
    const ownedProvs = liveOwnedCount.get(recruiter.id) ?? recruiter.provinceCount;
    // STRICT BOT DIVISION CAP: max 1 division per 4 owned hexes (prevents world spam & FPS lag!)
    const capDivLimit = Math.max(
      1,
      Math.min(difficulty === 'strong' ? 12 : 9, Math.floor(ownedProvs / 4))
    );
    const mobilizedSoFar = brain.aiMobilizedCount.get(recruiter.id) ?? 0;

    if (econ && currentCount < capDivLimit && mobilizedSoFar < 6) {
      const nextFactoryCost = getNextFactoryBuildCost(econ.builtFactoriesCount);
      const roiCeiling = difficulty === 'strong' ? 8000 : difficulty === 'medium' ? 6600 : 4800;
      const needsStrikeForce = econ.phase === 'BUILDUP' && currentCount < 6;
      const preferArmy = econ.phase !== 'BUILDUP' || needsStrikeForce || nextFactoryCost > roiCeiling;
      const divCost = getNextInfantryCost(econ.divisionsCount);

      // BALANCED AI ARMY COMPOSITION: ~60% Infantry / ~20% Tanks / ~20% Anti-Tank
      // Boost Anti-Tank target share (up to 32%) if adjacent/enemy nations field significant armor!
      const tankTechUnlocked = getTankTechLevel(econ.completedTechs) >= 1;
      const atTechUnlocked = getAntiTankTechLevel(econ.completedTechs) >= 1;
      const neighborIds = brain.neighborsByCountry.get(recruiter.id) ?? [];
      let enemyTanks = 0;
      let enemyTotal = 0;
      for (const nId of neighborIds) {
        const nUnits = divsByCountry.get(nId) ?? [];
        enemyTotal += nUnits.length;
        for (const nu of nUnits) {
          if (nu.type === 'tank') enemyTanks += 1;
        }
      }
      const neighborTankHeavy = enemyTanks >= 2 || (enemyTotal > 0 && enemyTanks / enemyTotal >= 0.22);

      const infNow = econ.divisionsCount;
      const atNow = econ.atDivisionsCount ?? 0;
      const tankNow = econ.tankDivisionsCount;
      const totalNow = Math.max(1, infNow + atNow + tankNow);

      const targetAtShare = atTechUnlocked ? (neighborTankHeavy ? 0.30 : 0.20) : 0;
      const targetTankShare = tankTechUnlocked ? 0.20 : 0;

      const atCost = getNextAntiTankCost(econ.atDivisionsCount ?? 0);
      const tankCost = getNextTankCost(econ.tankDivisionsCount);

      const atDeficit = atTechUnlocked ? targetAtShare - atNow / totalNow : -1;
      const tankDeficit = tankTechUnlocked ? targetTankShare - tankNow / totalNow : -1;

      const canAffordAt =
        atTechUnlocked &&
        econ.infantryEquipmentStock >= 5 &&
        canAiAffordPurchase(econ, atCost, 3000, AT_UPKEEP);
      const canAffordTank =
        tankTechUnlocked &&
        econ.infantryEquipmentStock >= 6 &&
        canAiAffordPurchase(econ, tankCost, 6000, TANK_UPKEEP);

      let recruitType: LandDivisionType = 'infantry';
      if (canAffordAt && atDeficit > 0.04 && atDeficit >= tankDeficit) {
        recruitType = 'antitank';
      } else if (canAffordTank && tankDeficit > 0.04) {
        recruitType = 'tank';
      }

      const recruitCost =
        recruitType === 'tank' ? tankCost : recruitType === 'antitank' ? atCost : divCost;
      const recruitEq = recruitType === 'tank' ? 6 : recruitType === 'antitank' ? 5 : 4;
      const recruitUpkeep =
        recruitType === 'tank'
          ? TANK_UPKEEP
          : recruitType === 'antitank'
            ? AT_UPKEEP
            : INFANTRY_UPKEEP;

      if (
        preferArmy &&
        econ.infantryEquipmentStock >= recruitEq &&
        canAiAffordPurchase(econ, recruitCost, 2000, recruitUpkeep)
      ) {
        const capProv =
          recruiter.provinces.find((p) => p.id === recruiter.capitalProvinceId) ??
          recruiter.provinces[0];
        if (capProv) {
          // STRICT NO-STACKING: spawn on nearest FREE friendly province
          const freeProvId = findNearestFreeFriendlyProvince(
            world,
            input.worldAdj,
            [...divisions, ...result.spawnedDivisions],
            capProv.id,
            recruiter.id,
            6
          );
          const spawnProv = freeProvId !== null ? world.provinces[freeProvId] : null;
          if (spawnProv) {
            econ.treasury -= recruitCost;
            econ.infantryEquipmentStock = Math.max(0, econ.infantryEquipmentStock - recruitEq);
            if (recruitType === 'tank') econ.tankDivisionsCount += 1;
            else if (recruitType === 'antitank') econ.atDivisionsCount = (econ.atDivisionsCount ?? 0) + 1;
            else econ.divisionsCount += 1;
            rebalanceAiProductionSliders(econ, econ.mode);
            result.spawnedDivisions.push(
              createDivisionUnit(
                recruiter,
                spawnProv,
                recruitType,
                `ai_${day}_${recruiter.id}`,
                econ.completedTechs
              )
            );
            brain.aiMobilizedCount.set(recruiter.id, mobilizedSoFar + 1);
          }
        }
      }
    }
  }

  // 3. 3-PHASE STRATEGIC WAR MACHINE (BUILDUP -> STAGING -> WAR)
  // Bots NEVER declare war on day 1; they prepare tech/army, stage >=80% at the border, then strike!
  if (difficulty !== 'weak' && input.worldAdj) {
    const worldAdj = input.worldAdj;
    let warsDeclaredThisTick = 0;

    for (const agg of actionBatch) {
      const econ = brain.economies.get(agg.id);
      if (!econ || econ.phase === 'WAR') continue;
      if (atWarCountries.has(agg.id)) {
        econ.phase = 'WAR';
        continue;
      }

      const myUnits = divsByCountry.get(agg.id) ?? [];
      const aggPower = getCountryPower(divsByCountry, agg);

      // PHASE 1 -> PHASE 2 (BUILDUP -> STAGING)
      // HARD CHECK: if bot ALREADY has a prepared war justification (hasJustifiedWar === true),
      // FORBID re-justifying and jump straight to STAGING/declareWar!
      if (econ.phase === 'BUILDUP') {
        if (econ.justifiedTargetId) {
          econ.phase = 'STAGING';
          econ.targetCountryId = econ.justifiedTargetId;
          rebalanceAiProductionSliders(econ, 'prewar');
          continue;
        }

        const neighbors = brain.neighborsByCountry.get(agg.id) ?? [];
        const hasDistractedNeighbor = neighbors.some((nid) => atWarCountries.has(nid));
        const readyNormal = isAiReadyToStageWar(econ, myUnits.length, difficulty);
        const readyOpportunistic =
          hasDistractedNeighbor &&
          myUnits.length >= (difficulty === 'strong' ? 3 : 4) &&
          econ.dailyProfit >= 0 &&
          econ.treasury >= 3500;
        if (!readyNormal && !readyOpportunistic) continue;

        const picked = selectBestAiTarget(
          agg,
          aggPower,
          neighbors,
          countryById,
          brain,
          divsByCountry,
          atWarCountries,
          activeWarByPair,
          activeWars,
          playerCountryId,
          playerRelations,
          difficulty,
          day,
          worldAdj,
          world,
          truces
        );
        if (picked) {
          const defEcon = brain.economies.get(picked.defender.id);
          const preCheck = findBorderStagingHexes(world, worldAdj, agg, picked.defender, defEcon);
          if (preCheck.borderHexIds.length === 0) {
            if (!econ.unreachableTargetIds.includes(picked.defender.id)) {
              econ.unreachableTargetIds.push(picked.defender.id);
            }
            continue;
          }

          econ.phase = 'STAGING';
          econ.targetCountryId = picked.defender.id;
          econ.justifiedTargetId = picked.defender.id; // Justified ONCE — never repeat!
          econ.stagingStartDay = day;
          rebalanceAiProductionSliders(econ, 'prewar');
          if (picked.isOpportunistic) {
            const aggName = language === 'uk' ? agg.meta.uk : agg.meta.en;
            const defName = language === 'uk' ? picked.defender.meta.uk : picked.defender.meta.en;
            result.notices.push({
              type: 'backstab',
              aggressorId: agg.id,
              defenderId: picked.defender.id,
              message:
                language === 'uk'
                  ? `${aggName} готує обвинувачення проти ${defName}, скориставшись війною на іншому фронті!`
                  : `${aggName} is justifying war against ${defName} while they are distracted on another front!`,
            });
          }
        }
        continue;
      }

      // PHASE 2 (STAGING): since accusation is ALREADY prepared (justifiedTargetId === def.id),
      // forbid re-justifying and call declareWar() immediately on the next step/day!
      if (econ.phase === 'STAGING') {
        const def = econ.targetCountryId ? countryById.get(econ.targetCountryId) : null;
        if (
          !def ||
          activeWarByPair.has(`${agg.id}:${def.id}`) ||
          hasActiveTruce(truces, agg.id, def.id, day)
        ) {
          econ.phase = 'BUILDUP';
          econ.targetCountryId = null;
          econ.justifiedTargetId = null;
          continue;
        }

        const defEcon = brain.economies.get(def.id);
        const { borderHexIds, spearheadHexIds, enemyBorderHexIds } = findBorderStagingHexes(
          world,
          worldAdj,
          agg,
          def,
          defEcon
        );
        if (borderHexIds.length === 0) {
          if (!econ.unreachableTargetIds.includes(def.id)) {
            econ.unreachableTargetIds.push(def.id);
          }
          econ.phase = 'BUILDUP';
          econ.targetCountryId = null;
          econ.justifiedTargetId = null;
          continue;
        }

        const borderSet = new Set(borderHexIds);
        const adj = worldAdj;

        // Track reserved hexes so AI NEVER stacks 2–3 divisions on the same border hex!
        const reservedHexes = new Set<number>();
        for (let i = 0; i < myUnits.length; i++) {
          reservedHexes.add(myUnits[i].provinceId);
          if (myUnits[i].targetProvinceId !== null) {
            reservedHexes.add(myUnits[i].targetProvinceId!);
          }
        }

        for (let i = 0; i < myUnits.length; i++) {
          const u = myUnits[i];
          if (borderSet.has(u.provinceId)) continue;
          if (u.path.length > 0 || u.inCombat || u.isRetreating) continue;
          const freeBorder = spearheadHexIds.find(
            (hid) => !reservedHexes.has(hid) && !isProvinceOccupied(divisions, hid, u.id)
          );
          if (freeBorder === undefined) continue;
          const path = findProvincePath(adj, u.provinceId, freeBorder, (pid) =>
            canAiTraverse(agg.id, pid)
          );
          if (path && path.length > 0) {
            reservedHexes.add(freeBorder);
            const firstProv = world.provinces[path[0]];
            result.divisionMoves.push({
              divisionId: u.id,
              targetProvinceId: freeBorder,
              path,
              facing: firstProv && firstProv.seedX < u.x ? -1 : 1,
            });
          }
        }

        const hasJustifiedWar = econ.justifiedTargetId === def.id;
        const stagingElapsed = day - econ.stagingStartDay;

        // If justification is ALREADY prepared, declare war immediately on the next step/day!
        if (
          hasJustifiedWar &&
          stagingElapsed >= 1 &&
          activeWars.length < 8 &&
          warsDeclaredThisTick < 1
        ) {
          const shieldDays = getMicrostateProtectionDays(def.meta.code);
          if (shieldDays > 0 && day < shieldDays) {
            econ.phase = 'BUILDUP';
            econ.targetCountryId = null;
            econ.justifiedTargetId = null;
            continue;
          }

          const isPlayerTarget = def.id === playerCountryId;
          const rel = isPlayerTarget ? playerRelations[agg.id] : undefined;
          const isBackstab =
            rel?.status === 'friendly' || rel?.status === 'trade' || rel?.status === 'guarantee';

          // STRICT canonical war guard: prevents repeat declarations & respects post-peace truces
          // Never declare war on an ally in the player's alliance bloc
          const isAlliedWithPlayer =
            !!playerCountryId &&
            playerRelations[agg.id]?.status === 'alliance' &&
            (def.id === playerCountryId || playerRelations[def.id]?.status === 'alliance');
          if (isAlliedWithPlayer) continue;
          const warCheck = declareWar(
            [...activeWars, ...result.newWars],
            truces,
            agg,
            def,
            day,
            { idPrefix: 'war_ai', initialPressure: 6 }
          );
          if (!warCheck.war) {
            econ.phase = 'BUILDUP';
            econ.targetCountryId = null;
            econ.justifiedTargetId = null;
            continue;
          }

          econ.phase = 'WAR';
          econ.justifiedTargetId = null; // Consumed by declareWar()
          brain.lastWarDay = day;
          warsDeclaredThisTick += 1;
          activeWarByPair.add(`${agg.id}:${def.id}`);
          activeWarByPair.add(`${def.id}:${agg.id}`);
          rebalanceAiProductionSliders(econ, 'war');
          result.newWars.push(warCheck.war);

          if (isBackstab && isPlayerTarget) {
            result.relationBreaks.push(agg.id);
          }

          // Launch IMMEDIATE coordinated offensive across border hexes & white-dot cities!
          for (const u of myUnits) {
            if (!borderSet.has(u.provinceId)) continue;
            const adjEnemies = (worldAdj.get(u.provinceId) ?? [])
              .filter((npId) => enemyBorderHexIds.includes(npId))
              .sort((a, b) => enemyBorderHexIds.indexOf(a) - enemyBorderHexIds.indexOf(b));
            if (adjEnemies.length === 0) continue;
            // Prioritize enemy-occupied border hexes (flanking pincers!) or enemy white-dot cities
            const occupiedTarget = adjEnemies.find((npId) =>
              divisions.some((ed) => ed.provinceId === npId && ed.countryId === def.id)
            );
            if (occupiedTarget !== undefined) {
              result.attackOrders.push({
                attackerId: u.id,
                defenderProvinceId: occupiedTarget,
              });
            } else {
              const targetHex = adjEnemies[0];
              const destProv = world.provinces[targetHex];
              result.divisionMoves.push({
                divisionId: u.id,
                targetProvinceId: targetHex,
                path: [targetHex],
                facing: destProv && destProv.seedX < u.x ? -1 : 1,
              });
            }
          }

          const aggName = language === 'uk' ? agg.meta.uk : agg.meta.en;
          const defName = language === 'uk' ? def.meta.uk : def.meta.en;
          result.notices.push({
            type: isBackstab ? 'backstab' : 'war',
            aggressorId: agg.id,
            defenderId: def.id,
            message: isBackstab
              ? language === 'uk'
                ? `ЗРАДА! ${aggName} завершила стягнення військ і вдарила в спину ${defName}!`
                : `BETRAYAL! ${aggName} staged troops and backstabbed ${defName}!`
              : language === 'uk'
                ? `${aggName} розпочала наступ проти ${defName}!`
                : `${aggName} launched an offensive against ${defName}!`,
          });
        }
      }
    }
  }

  // Check if a friendly, ideologically compatible AI nation wants to propose an alliance
  // (shared enemy, common aggressive threat nearby, or warm compatible ties)
  const currentAllianceCount = Object.values(playerRelations).filter(
    (r) => r.status === 'alliance'
  ).length;
  if (
    playerCountryId &&
    playerIdeology &&
    canOfferDiplomaticPopup &&
    currentAllianceCount < MAX_ALLIANCES
  ) {
    const playerCountry = world.countryById.get(playerCountryId);
    const playerNeighbors = new Set(brain.neighborsByCountry.get(playerCountryId) ?? []);
    const playerEnemyIds = new Set<string>();
    for (const w of activeWars) {
      if (w.aggressorId === playerCountryId) playerEnemyIds.add(w.defenderId);
      else if (w.defenderId === playerCountryId) playerEnemyIds.add(w.aggressorId);
    }

    if (playerCountry) {
      for (const cand of world.countries) {
        if (cand.id === playerCountryId || cand.provinceCount <= 0) continue;
        if (activeWarByPair.has(`${cand.id}:${playerCountryId}`)) continue;
        if ((diplomaticCooldowns[cand.id] ?? 0) > nowMs) continue;

        const rel = playerRelations[cand.id];
        if (rel?.status === 'alliance' || rel?.status === 'rival' || rel?.status === 'sanctioned') {
          continue;
        }
        const candEcon = brain.economies.get(cand.id);
        if (!candEcon) continue;
        const opinion = rel?.opinion ?? 0;
        if (!areIdeologiesCompatible(playerIdeology, candEcon.ideology)) continue;
        if (areIdeologiesHostile(playerIdeology, candEcon.ideology)) continue;

        // Shared enemy?
        let sharedEnemyId: string | null = null;
        for (const w of activeWars) {
          if (w.aggressorId === cand.id && playerEnemyIds.has(w.defenderId)) {
            sharedEnemyId = w.defenderId;
            break;
          }
          if (w.defenderId === cand.id && playerEnemyIds.has(w.aggressorId)) {
            sharedEnemyId = w.aggressorId;
            break;
          }
        }

        // Common aggressive threat bordering the candidate (or player)?
        let sharedThreatId: string | null = null;
        const candNeighbors: string[] = brain.neighborsByCountry.get(cand.id) ?? [];
        for (const nid of candNeighbors) {
          if (nid === playerCountryId) continue;
          const nCountry = world.countryById.get(nid);
          const nEcon = brain.economies.get(nid);
          if (!nCountry || !nEcon) continue;
          const isAggressive =
            activeWars.some((w) => w.aggressorId === nid) ||
            nEcon.phase === 'WAR' ||
            nEcon.phase === 'STAGING';
          if (
            isAggressive &&
            (playerNeighbors.has(nid) || nCountry.provinceCount > cand.provinceCount * 1.15)
          ) {
            sharedThreatId = nid;
            break;
          }
        }

        const isNeighbor = playerNeighbors.has(cand.id);
        // Geopolitical rationale: AI proposes a MILITARY alliance ONLY when at least 2 of 3 conditions hold:
        // 1) Geographic proximity (shared border or same region/continent)
        // 2) Common enemy or shared active aggressor on border
        // 3) High relations (>= +40) AND compatible/close ideology
        const condGeoProximity = areCountriesGeographicallyClose(playerCountry, cand, isNeighbor);
        const condCommonEnemy = !!sharedEnemyId || !!sharedThreatId;
        const condHighRelAndIdeology =
          opinion >= 40 &&
          (playerIdeology === candEcon.ideology ||
            areIdeologiesCompatible(playerIdeology, candEcon.ideology));

        const conditionsMet =
          (condGeoProximity ? 1 : 0) +
          (condCommonEnemy ? 1 : 0) +
          (condHighRelAndIdeology ? 1 : 0);

        if (conditionsMet >= 2) {
          result.allianceProposals.push({
            fromCountryId: cand.id,
            sharedThreatId,
            sharedEnemyId,
            reason: sharedEnemyId ? 'enemy' : sharedThreatId ? 'threat' : 'ideology',
          });
          break; // Max 1 incoming proposal per tick (enforced globally by 20s real-time cooldown)
        }
      }
    }
  }

  // Incoming Trade Alliance proposals (does NOT grant military access)
  if (
    playerCountryId &&
    playerIdeology &&
    canOfferDiplomaticPopup &&
    result.allianceProposals.length === 0 &&
    day >= 6
  ) {
    const tradeAllySet = new Set(playerTradeAllies);
    const playerCountry = world.countryById.get(playerCountryId);
    const playerNeighbors = new Set(brain.neighborsByCountry.get(playerCountryId) ?? []);
    if (playerCountry) {
      for (const cand of world.countries) {
        if (cand.id === playerCountryId || cand.provinceCount <= 0) continue;
        if (tradeAllySet.has(cand.id)) continue;
        if (activeWarByPair.has(`${cand.id}:${playerCountryId}`)) continue;
        if ((diplomaticCooldowns[cand.id] ?? 0) > nowMs) continue;

        const rel = playerRelations[cand.id];
        if (rel?.status === 'rival' || rel?.status === 'sanctioned') continue;
        const candEcon = brain.economies.get(cand.id);
        if (!candEcon) continue;
        if (areIdeologiesHostile(playerIdeology, candEcon.ideology)) continue;

        const opinion = rel?.opinion ?? 0;
        const isNeighbor = playerNeighbors.has(cand.id);
        const qualifiesNeighbor = isNeighbor && opinion >= 10;
        const qualifiesRelations = opinion >= 30;
        const qualifiesTradeIdeo = opinion >= 15 && playerIdeology === candEcon.ideology;

        if (qualifiesNeighbor || qualifiesRelations || qualifiesTradeIdeo) {
          result.tradeAllianceProposals.push({
            fromCountryId: cand.id,
            reason: qualifiesNeighbor ? 'neighbor' : qualifiesRelations ? 'relations' : 'ideology',
          });
          break;
        }
      }
    }
  }

  return result;
}
