import type { Language } from './content';
import { MAJOR_CITIES } from './cities';
import type { CountryData } from '../map/provinceGenerator';
import type { DroneCounts, DroneType } from '../game/droneSystem';

import {
  CRITICAL_LAW_TRUST_THRESHOLD,
  findConflictingActivePolicy,
  FOCUS_DURATION_DAYS,
  FOCUS_TREES_BY_IDEOLOGY,
  getActivePolicyModifiers,
  getCountryIdeology,
  getMicrostateProtectionDays,
  IDEOLOGY_BUFFS,
  IDEOLOGY_CHANGE_COST_MONEY,
  IDEOLOGY_CHANGE_COST_PP,
  IDEOLOGY_LABELS,
  LAW_REPEAL_TRUST_PENALTY,
  MAX_ACTIVE_LAWS,
  MAX_FOCUS_CHOICES,
  POLICIES_BY_IDEOLOGY,
  POLICY_CATEGORY_LABELS,
  sanitizeActivePolicies,
  type PolicyCategory,
} from './ideologiesData';

export {
  CRITICAL_LAW_TRUST_THRESHOLD,
  findConflictingActivePolicy,
  FOCUS_DURATION_DAYS,
  FOCUS_TREES_BY_IDEOLOGY,
  getActivePolicyModifiers,
  getCountryIdeology,
  IDEOLOGY_BUFFS,
  IDEOLOGY_CHANGE_COST_MONEY,
  IDEOLOGY_CHANGE_COST_PP,
  IDEOLOGY_LABELS,
  LAW_REPEAL_TRUST_PENALTY,
  MAX_ACTIVE_LAWS,
  MAX_FOCUS_CHOICES,
  POLICIES_BY_IDEOLOGY,
  POLICY_CATEGORY_LABELS,
  sanitizeActivePolicies,
  type PolicyCategory,
};

export type StrategyPanelId =
  | 'news'
  | 'diplomacy'
  | 'government'
  | 'research'
  | 'production'
  | 'army'
  | 'ports'
  | 'airforce'
  | 'drone_workshop'
  | 'drone_launcher';

export type IdeologyId =
  | 'democracy'
  | 'communism'
  | 'nationalism'
  | 'monarchism'
  | 'authoritarianism'
  | 'theocracy'
  | 'militarism'
  | 'corporatism';
export type ResearchBranch = 'army' | 'industry' | 'navy' | 'airforce';

export interface TechNode {
  id: string;
  branch: ResearchBranch;
  row: string;
  rowLabel: { en: string; uk: string };
  tier: string;
  name: { en: string; uk: string };
  cost: number;
  days: number;
  col: number; // 0..3 grid position
  requires?: string;
  effect: { en: string; uk: string };
  iconKey:
    | 'house'
    | 'bunker'
    | 'coast'
    | 'medical'
    | 'factory'
    | 'intel'
    | 'at'
    | 'support'
    | 'assault'
    | 'infantry'
    | 'armor'
    | 'tank'
    | 'turret'
    | 'shipyard'
    | 'transport'
    | 'destroyer'
    | 'sub'
    | 'battleship'
    | 'carrier'
    | 'airfield'
    | 'fighter'
    | 'cas'
    | 'bomber'
    | 'nuclear'
    | 'aa'
    | 'missile'
    | 'drone'
    | 'launcher';
}

export interface FocusNode {
  id: string;
  row: 0 | 1 | 2 | 3;
  col: 0 | 1 | 2 | 3 | 4;
  cost: number;
  requires?: string;
  title: { en: string; uk: string };
  effects: Array<{
    label: { en: string; uk: string };
    tone: 'gold' | 'green' | 'blue' | 'red' | 'amber';
  }>;
  apply: {
    ppBonus?: number;
    dailyPPBonus?: number;
    stabilityBonus?: number;
    researchSpeedBonus?: number;
    factoryProdBonus?: number;
    taxBonusPct?: number;
    infDefenseBonus?: number;
    infAttackBonus?: number;
    trainSpeedPct?: number;
    influenceBonus?: number;
  };
}

export interface PolicyItem {
  id: string;
  category?: PolicyCategory;
  title: { en: string; uk: string };
  cost: number;
  desc: { en: string; uk: string };
  effect: { en: string; uk: string };
  buffLabel: { en: string; uk: string };
  debuffLabel: { en: string; uk: string };
  apply: {
    taxBonusPct?: number;
    researchSpeedPct?: number;
    factoryProdPct?: number;
    dailyPPBonus?: number;
    stabilityBonus?: number;
    trainSpeedPct?: number;
    influenceBonus?: number;
    trustDelta?: number;
    armySpeedPct?: number;
    armyDefensePct?: number;
    spyDefensePct?: number;
  };
}

export type LandDivisionType = 'infantry' | 'antitank' | 'tank';

export interface TrainingQueueItem {
  id: string;
  type: LandDivisionType;
  remainingSec: number;
  totalSec: number;
}

export interface ActiveWar {
  id: string;
  aggressorId: string;
  defenderId: string;
  aggressorCode: string;
  defenderCode: string;
  pressureScore: number;
  status: 'active' | 'ended';
  startDay: number;
  isCivilWar?: boolean;
}

export interface ActiveTruce {
  countryA: string;
  countryB: string;
  untilDay: number;
}

export const TRUCE_DURATION_DAYS = 75;

export interface FormableNation {
  id: string;
  title: { en: string; uk: string };
  region: { en: string; uk: string };
  requiredCount: number;
  reward: { en: string; uk: string };
}

export interface LabSlot {
  id: number;
  locked: boolean;
  unlockCost: number;
  techId: string | null;
  progressDays: number;
  totalDays: number;
}

export interface DiplomacyRelation {
  opinion: number;
  status:
    | 'neutral'
    | 'friendly'
    | 'trade'
    | 'guarantee'
    | 'nap'
    | 'alliance'
    | 'sanctioned'
    | 'rival';
}

export interface TileProjectState {
  bunkers: number; // 0..3
  missiles: number; // 0..3
  radiumLab: number; // 0..1
  droneWorkshop?: number; // 0..3
  droneLauncher?: number; // 0..3
}

export interface CityBuildState {
  factories: number;
  defense: number;
  airportLevel?: number; // 0 = not built, 2..9 once built in city
  portBuilt?: boolean; // true once player constructs a Port in a coastal white-dot city
}

export interface CountryEconomyState {
  countryId: string;
  treasury: number;
  totalFactories: number;
  consumerFactories: number;
  militaryFactories: number;
  droneFactories: number;
  aircraftFactories: number;
  missileFactories: number;
  dailyTaxPerFactory: number;
  infantryEquipmentStock: number;
  droneStock: number;
  droneStockByType: DroneCounts;
  droneQueue: DroneQueueItem[];
  droneDeployments: DroneDeployment[];
  aircraftStockById: Record<string, number>;
  selectedProductionAircraftId: string | null;
  missileStockByTier: Record<MissileTier, number>;
  selectedProductionMissileTier: MissileTier | null;
  manpower: number;
  dailyManpower: number; // Base housing daily manpower before decay/buffs
  housingDecayDays: number; // Accumulates without Housing upgrades -> reduces daily manpower gain!
  manpowerGrowthPct: number; // Bonus % from laws & focuses (never decays!)
  politicalPower: number;
  dailyPP: number;
  stability: number;
  ideology: IdeologyId;
  divisions: number;
  atDivisions: number;
  tankDivisions: number;
  trainingQueue: number;
  trainingItems: TrainingQueueItem[];
  isCoastal: boolean;
  portCount: number;
  portLevel: number;
  navyUpkeep: number;
  shipQueue: Array<{ id: string; name: { en: string; uk: string }; daysLeft: number }>;
  dockedShips: Array<{ id: string; name: { en: string; uk: string }; count: number }>;
  airfieldLevel: number;
  airfieldPriority: boolean;
  airCapacityUsed: number;
  deployedPlanes: Record<string, number>;
  completedTechs: string[];
  labs: LabSlot[];
  completedFocuses: string[];
  activeFocus?: { id: string; daysLeft: number; totalDays: number } | null;
  activePolicies: string[];
  researchSpeedPct: number;
  factoryProdPct: number;
  taxBonusPct: number;
  armyAttackPct: number;
  armyDefensePct: number;
  armySpeedPct: number;
  trainSpeedPct: number;
  influenceBonus: number;
  spyDefensePct?: number;
  peopleTrust: number; // 0..100 (unrest = 100 - peopleTrust)
  sabotageDaysLeft: number; // >0 reduces tax income & weapon production
  spyNetworkLevel: number; // 0..3 direct intelligence upgrade level
  infiltratedTargets: Record<string, number>; // targetId -> day infiltrated
  espionageCooldowns: Record<string, number>; // `${targetId}:${op}` -> readyAtDay
  protectionDaysLeft: number; // Timed neutrality/sanctuary shield for micro-states!
  relations: Record<string, DiplomacyRelation>;
  tradeAllies: string[]; // Country IDs with an active Trade Alliance (no military access)
  justifiedWarGoals: string[]; // Target country IDs with prepared war accusation (50 PP)
  tileProjects: Record<string, TileProjectState>;
  cityBuilds: Record<string, CityBuildState>;
  builtFactoriesCount: number; // Tracks player-built factories so each next one costs MORE!
  inactiveFactories?: number; // Factories halted at 0% in cut-off cities with no Port
  cutOffCityIds?: number[]; // Province IDs of cities currently cut off with no Port
  radium: number;
  hasRadiumAccess: boolean;
  gameDateDays: number;
  civilWarCollapse?: boolean;
  civilWarPartnerId?: string | null;
  formedNationId?: string | null;
  formedNationIds?: string[];
  trustBonusPct?: number;
}

/**
 * Shared modifiers derived from Public Trust (0–100%) and active factory sabotage.
 * Lower trust increases unrest, reduces tax income, and slows army movement via sabotage/desertion.
 */
export function getTrustModifiers(peopleTrust: number, sabotageDaysLeft = 0) {
  const trust = Math.max(0, Math.min(100, Math.round(peopleTrust)));
  const unrest = 100 - trust;
  // Tax penalty kicks in below 60% trust (up to -40% at 0% trust)
  const trustTaxPenaltyPct =
    trust >= 60 ? 0 : trust >= 35 ? -Math.round(((60 - trust) / 25) * 18) : -Math.min(40, 18 + Math.round(((35 - trust) / 35) * 22));
  // Army speed penalty kicks in below 50% trust (up to -40% at 0% trust)
  const trustSpeedPenaltyPct =
    trust >= 50 ? 0 : trust >= 30 ? -Math.round(((50 - trust) / 20) * 18) : -Math.min(40, 18 + Math.round(((30 - trust) / 30) * 22));
  const sabotageActive = sabotageDaysLeft > 0;
  const sabotageTaxPenaltyPct = sabotageActive ? -25 : 0;
  const sabotageProdPenaltyPct = sabotageActive ? -35 : 0;
  const riskTier: 'low' | 'medium' | 'critical' =
    trust >= 65 ? 'low' : trust >= 35 ? 'medium' : 'critical';
  return {
    trust,
    unrest,
    trustTaxPenaltyPct,
    trustSpeedPenaltyPct,
    sabotageActive,
    sabotageTaxPenaltyPct,
    sabotageProdPenaltyPct,
    taxFactor: Math.max(0.25, (1 + trustTaxPenaltyPct / 100) * (1 + sabotageTaxPenaltyPct / 100)),
    prodFactor: Math.max(0.25, 1 + sabotageProdPenaltyPct / 100),
    speedFactor: Math.max(0.45, 1 + trustSpeedPenaltyPct / 100),
    riskTier,
  };
}

/** Effective player espionage level (0..3): max of direct spy network upgrade and completed intel techs. */
export function getEffectiveSpyLevel(state: Pick<CountryEconomyState, 'spyNetworkLevel' | 'completedTechs'>): number {
  const techLevel =
    (state.completedTechs.includes('ind_intel_1') ? 1 : 0) +
    (state.completedTechs.includes('ind_intel_2') ? 1 : 0) +
    (state.completedTechs.includes('ind_intel_3') ? 1 : 0);
  return Math.max(0, Math.min(3, Math.max(state.spyNetworkLevel ?? 0, techLevel)));
}

export const LANDLOCKED_CODES = new Set([
  'AF', 'AD', 'AM', 'AT', 'AZ', 'BY', 'BT', 'BO', 'BW', 'BF', 'BI', 'CF', 'TD', 'CZ',
  'ET', 'HU', 'KZ', 'KG', 'LA', 'LS', 'LI', 'LU', 'MW', 'ML', 'MD', 'MN', 'NP', 'NE',
  'MK', 'PY', 'RW', 'SM', 'RS', 'SK', 'SS', 'SZ', 'CH', 'TJ', 'TM', 'UG', 'UZ', 'VA',
  'ZM', 'ZW', 'XK',
]);

const SUPERPOWERS = new Set(['US', 'CN', 'RU', 'DE', 'GB', 'FR', 'IN', 'JP']);
const MAJOR_POWERS = new Set([
  'IT', 'BR', 'CA', 'KR', 'ES', 'AU', 'TR', 'PL', 'UA', 'SA', 'MX', 'ID', 'NL', 'CH',
  'SE', 'NO', 'EG', 'IR', 'PK', 'AR', 'TW', 'IL', 'VN', 'TH',
]);
const SMALL_EUROPEAN_BASELINE = new Set([
  'AL', 'EE', 'LV', 'LT', 'MD', 'MK', 'ME', 'BA', 'SI', 'HR', 'SK', 'GE', 'AM', 'CY',
  'LU', 'MT', 'IS',
]);
const MICROSTATES = new Set(['VA', 'MC', 'SM', 'LI', 'AD', 'BH']);

// Advanced military-industrial powers that start with Infantry Lv.1 & Tank Lv.1 unlocked
export const HIGH_TECH_COUNTRY_CODES = new Set([
  'US', 'CN', 'RU', 'DE', 'FR', 'GB', 'JP', 'KR', 'IL', 'SE', 'IT', 'UA', 'PL',
  'TR', 'IN', 'CH', 'CA', 'AU', 'NL', 'ES', 'NO', 'FI', 'CZ', 'AT', 'BE', 'TW',
  'SG', 'BR',
]);

export function isHighTechCountry(code: string): boolean {
  return HIGH_TECH_COUNTRY_CODES.has(code);
}

const GIANT_POWERS = new Set(['RU', 'US', 'CN']);

/**
 * Matches all white-dot cities (MAJOR_CITIES + guaranteed capital) to province IDs inside a country.
 */
export function getCountryWhiteDotCityIds(country: CountryData): number[] {
  const ids = new Set<number>();
  const matches = MAJOR_CITIES.filter((c) => c.countryCode === country.meta.code);
  for (const city of matches) {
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
    if (bestProvId !== null) ids.add(bestProvId);
  }
  if (country.capitalProvinceId !== null) {
    ids.add(country.capitalProvinceId);
  } else if (ids.size === 0 && country.provinces.length > 0) {
    ids.add(country.provinces[0].id);
  }
  return [...ids];
}

/**
 * Scales starting army size strictly by white-dot cities and total hex count:
 * - Microstates: 0 (VA) or up to 1
 * - Small countries: 2–3 divisions
 * - Medium countries (UA, PL, DE, etc.): 5–8 divisions
 * - Giant powers (RU, US, CN): 14–20 divisions
 */
export function computeStartingDivisionCounts(
  country: CountryData,
  completedTechs?: string[]
): {
  infantry: number;
  antitank: number;
  tanks: number;
  total: number;
  cityIds: number[];
} {
  const code = country.meta.code;
  const prov = country.provinceCount;
  const cityIds = getCountryWhiteDotCityIds(country);
  const cities = cityIds.length;
  // STRICT TECH GATE: tanks & AT require Lv.1 technology ('army_tank_1' / 'army_at_1')!
  // All nations start with Infantry Lv.1 only and must research AT/tanks/drones/nukes during play.
  const tankTechUnlocked = completedTechs ? getTankTechLevel(completedTechs) >= 1 : false;
  const atTechUnlocked = completedTechs ? getAntiTankTechLevel(completedTechs) >= 1 : false;

  if (MICROSTATES.has(code)) {
    const inf = code === 'VA' ? 0 : Math.min(1, prov);
    return { infantry: inf, antitank: 0, tanks: 0, total: inf, cityIds };
  }

  let total: number;
  let tanks = 0;
  let antitank = 0;

  if (GIANT_POWERS.has(code) || (prov >= 85 && cities >= 4)) {
    // Giant nations (Russia, USA, China): 14–20 divisions
    total = Math.max(14, Math.min(20, Math.round(10 + cities * 1.0 + prov * 0.045)));
    tanks = tankTechUnlocked ? Math.max(2, Math.min(4, Math.round(total * 0.2))) : 0;
    antitank = atTechUnlocked ? Math.max(2, Math.min(4, Math.round(total * 0.2))) : 0;
  } else if (
    MAJOR_POWERS.has(code) ||
    SUPERPOWERS.has(code) ||
    prov >= 20 ||
    cities >= 5
  ) {
    total = Math.max(5, Math.min(8, Math.round(3.8 + cities * 0.55 + prov * 0.06)));
    tanks = tankTechUnlocked ? Math.max(1, Math.round(total * 0.2)) : 0;
    antitank = atTechUnlocked ? Math.max(1, Math.round(total * 0.2)) : 0;
  } else {
    total = prov >= 6 || cities >= 2 ? 3 : 2;
    tanks = 0;
    antitank = 0;
  }

  total = Math.min(total, country.provinces.length);
  tanks = tankTechUnlocked ? Math.min(tanks, Math.max(0, total - 1)) : 0;
  antitank = atTechUnlocked ? Math.min(antitank, Math.max(0, total - tanks - 1)) : 0;
  const infantry = Math.max(0, total - tanks - antitank);
  return { infantry, antitank, tanks, total: infantry + antitank + tanks, cityIds };
}

export interface LandUnitTierSpec {
  level: number;
  techId: string;
  name: { en: string; uk: string };
  attack: number;
  defense: number;
  speed: number;
  vsTankBonusPct: number;
}

export const INFANTRY_TIER_SPECS: LandUnitTierSpec[] = [
  { level: 1, techId: 'army_inf_1', name: { en: 'Standard Rifleman', uk: 'Базовий піхотинець' }, attack: 2.5, defense: 5.5, speed: 0.55, vsTankBonusPct: 0 },
  { level: 2, techId: 'army_inf_2', name: { en: 'Tactical Infantry', uk: 'Тактична піхота' }, attack: 3.5, defense: 7.0, speed: 0.60, vsTankBonusPct: 0 },
  { level: 3, techId: 'army_inf_3', name: { en: 'Assault Infantry', uk: 'Штурмова піхота' }, attack: 4.5, defense: 8.5, speed: 0.60, vsTankBonusPct: 0 },
  { level: 4, techId: 'army_inf_4', name: { en: 'Elite Special Forces', uk: 'Елітний спецназ' }, attack: 5.5, defense: 10.0, speed: 0.65, vsTankBonusPct: 0 },
];

export const ANTITANK_TIER_SPECS: LandUnitTierSpec[] = [
  { level: 1, techId: 'army_at_1', name: { en: 'RPG Anti-Tank Team', uk: 'РПГ-розрахунок' }, attack: 1.8, defense: 3.5, speed: 0.70, vsTankBonusPct: 160 },
  { level: 2, techId: 'army_at_2', name: { en: 'ATGM (Javelin / Stugna-P)', uk: 'ПТРК Javelin / Стугна-П' }, attack: 2.5, defense: 4.5, speed: 0.75, vsTankBonusPct: 180 },
  { level: 3, techId: 'army_at_3', name: { en: 'Armored-Car ATGM', uk: 'Мобільний ПТРК на бронеавто' }, attack: 3.2, defense: 5.5, speed: 0.80, vsTankBonusPct: 210 },
];

export const TANK_TIER_SPECS: LandUnitTierSpec[] = [
  { level: 1, techId: 'army_tank_1', name: { en: 'T-62 / M60 Tank', uk: 'Танк Т-62 / M60' }, attack: 6.0, defense: 4.0, speed: 0.85, vsTankBonusPct: 0 },
  { level: 2, techId: 'army_tank_2', name: { en: 'T-72 / Leopard 2A4 MBT', uk: 'ОБТ Т-72 / Leopard 2A4' }, attack: 8.0, defense: 5.2, speed: 0.90, vsTankBonusPct: 0 },
  { level: 3, techId: 'army_tank_3', name: { en: 'T-90M / Leo 2A6 / M1A2', uk: 'Т-90М / Leo 2A6 / M1A2' }, attack: 10.0, defense: 6.5, speed: 0.95, vsTankBonusPct: 0 },
  { level: 4, techId: 'army_tank_4', name: { en: 'KF51 Panther / AbramsX', uk: 'KF51 Panther / AbramsX' }, attack: 12.5, defense: 8.0, speed: 1.05, vsTankBonusPct: 0 },
];

export function getInfantryTechLevel(completedTechs: string[]): number {
  let lv = 1; // Infantry Lv.1 is always available on start!
  if (completedTechs.includes('army_inf_2')) lv = 2;
  if (completedTechs.includes('army_inf_3')) lv = 3;
  if (completedTechs.includes('army_inf_4')) lv = 4;
  return lv;
}

export function getAntiTankTechLevel(completedTechs: string[]): number {
  let lv = 0;
  if (completedTechs.includes('army_at_1')) lv = 1;
  if (completedTechs.includes('army_at_2')) lv = 2;
  if (completedTechs.includes('army_at_3')) lv = 3;
  return lv;
}

export function getTankTechLevel(completedTechs: string[]): number {
  let lv = 0;
  if (completedTechs.includes('army_tank_1')) lv = 1;
  if (completedTechs.includes('army_tank_2')) lv = 2;
  if (completedTechs.includes('army_tank_3')) lv = 3;
  if (completedTechs.includes('army_tank_4')) lv = 4;
  return lv;
}

export interface ComputedDivisionStats {
  level: number;
  name: { en: string; uk: string };
  attack: number;
  defense: number;
  speed: number;
  maxHp: number;
  vsTankBonusPct: number;
  trenchDefBonusPct: number;
  vsTankDefBonusPct: number;
  urbanPenaltyReduction: boolean;
  activeBuffIds: string[];
}

export function computeDivisionStats(
  type: LandDivisionType,
  completedTechs: string[]
): ComputedDivisionStats {
  const has = (id: string) => completedTechs.includes(id);
  const activeBuffIds: string[] = [];

  if (type === 'infantry') {
    const lv = getInfantryTechLevel(completedTechs);
    const spec = INFANTRY_TIER_SPECS[lv - 1];
    let attack = spec.attack;
    let defense = spec.defense;
    const speed = spec.speed;
    let maxHp = 100;
    let trenchDefBonusPct = 0;

    if (has('army_inf_trench')) {
      trenchDefBonusPct += 15;
      activeBuffIds.push('army_inf_trench');
    }
    if (has('army_inf_medkit')) {
      maxHp = Math.round(maxHp * 1.15);
      activeBuffIds.push('army_inf_medkit');
    }
    if (has('army_inf_armor')) {
      defense *= 1.1;
      activeBuffIds.push('army_inf_armor');
    }
    if (has('army_inf_assault')) {
      attack *= 1.1;
      activeBuffIds.push('army_inf_assault');
    }
    return {
      level: lv,
      name: spec.name,
      attack: Math.round(attack * 10) / 10,
      defense: Math.round(defense * 10) / 10,
      speed: Math.round(speed * 100) / 100,
      maxHp,
      vsTankBonusPct: 0,
      trenchDefBonusPct,
      vsTankDefBonusPct: 0,
      urbanPenaltyReduction: false,
      activeBuffIds,
    };
  }

  if (type === 'antitank') {
    const lv = Math.max(1, getAntiTankTechLevel(completedTechs));
    const spec = ANTITANK_TIER_SPECS[lv - 1];
    const attack = spec.attack;
    const defense = spec.defense;
    let speed = spec.speed;
    let vsTankBonusPct = spec.vsTankBonusPct;
    let vsTankDefBonusPct = 0;

    if (has('army_at_tandem')) {
      vsTankBonusPct += 25;
      activeBuffIds.push('army_at_tandem');
    }
    if (has('army_at_mobile')) {
      speed *= 1.12;
      activeBuffIds.push('army_at_mobile');
    }
    if (has('army_at_ambush')) {
      vsTankDefBonusPct += 20;
      activeBuffIds.push('army_at_ambush');
    }
    return {
      level: lv,
      name: spec.name,
      attack: Math.round(attack * 10) / 10,
      defense: Math.round(defense * 10) / 10,
      speed: Math.round(speed * 100) / 100,
      maxHp: 100,
      vsTankBonusPct,
      trenchDefBonusPct: 0,
      vsTankDefBonusPct,
      urbanPenaltyReduction: false,
      activeBuffIds,
    };
  }

  const lv = Math.max(1, getTankTechLevel(completedTechs));
  const spec = TANK_TIER_SPECS[lv - 1];
  let attack = spec.attack;
  let defense = spec.defense;
  let speed = spec.speed;
  let urbanPenaltyReduction = false;

  if (has('army_tank_era')) {
    defense *= 1.15;
    activeBuffIds.push('army_tank_era');
  }
  if (has('army_tank_apfsds')) {
    attack *= 1.15;
    activeBuffIds.push('army_tank_apfsds');
  }
  if (has('army_tank_engine')) {
    speed *= 1.1;
    activeBuffIds.push('army_tank_engine');
  }
  if (has('army_tank_urban')) {
    urbanPenaltyReduction = true;
    activeBuffIds.push('army_tank_urban');
  }
  return {
    level: lv,
    name: spec.name,
    attack: Math.round(attack * 10) / 10,
    defense: Math.round(defense * 10) / 10,
    speed: Math.round(speed * 100) / 100,
    maxHp: 100,
    vsTankBonusPct: 0,
    trenchDefBonusPct: 0,
    vsTankDefBonusPct: 0,
    urbanPenaltyReduction,
    activeBuffIds,
  };
}

export function getHousingLevel(completedTechs: string[]): number {
  let lv = 0;
  if (completedTechs.includes('ind_housing_1')) lv = 1;
  if (completedTechs.includes('ind_housing_2')) lv = 2;
  if (completedTechs.includes('ind_housing_3')) lv = 3;
  return lv;
}

// Rebalanced slower economy & scarce manpower (10k manpower & 45s base training per division!)
export const DIVISION_TRAIN_SECONDS = 45;
export const INFANTRY_UPKEEP = 20;
export const INFANTRY_TRAIN_MONEY = 1000;
export const INFANTRY_TRAIN_MANPOWER = 10000;
export const INFANTRY_BASE_SPEED = 0.55;

export const AT_UPKEEP = 30;
export const AT_TRAIN_MONEY = 1600;
export const AT_TRAIN_MANPOWER = 10000;
export const AT_BASE_SPEED = 0.70;

export const TANK_UPKEEP = 50;
export const TANK_TRAIN_MONEY = 3500;
export const TANK_TRAIN_MANPOWER = 10000;
export const TANK_BASE_SPEED = 0.85;

/**
 * Unlimited smooth linear pricing (NO cap, separate counter per division type).
 */
export function getNextInfantryCost(existingInfantryCount: number): number {
  return 1000 + 120 * Math.max(0, existingInfantryCount);
}

export function getNextAntiTankCost(existingAtCount: number): number {
  return 1600 + 180 * Math.max(0, existingAtCount);
}

export function getNextTankCost(existingTankCount: number): number {
  return 3500 + 400 * Math.max(0, existingTankCount);
}

export const BASE_EQ_PER_MIL_FACTORY = 0.5;
export const BASE_AIRCRAFT_PER_FACTORY = 0.125; // 1 factory = 0.125 aircraft/day
export const BASE_TAX_PER_CONSUMER_FACTORY = 85; // Consumer Goods income per factory/day
export const MIL_FACTORY_UPKEEP = 45; // Military factory upkeep deducted from Profit every day

export type MissileTier = 1 | 2 | 3;

export const BASE_MISSILE_PER_FACTORY = 0.1; // 1 factory = 0.1 ballistic missile/day (10 = 1/day, 20 = 2/day)

export interface BallisticMissileSpec {
  tier: MissileTier;
  techId: string;
  rangeKm: number;
  centerDmgPct: number;
  splashDmgPct: number;
  minHpFloor: number;
  name: { en: string; uk: string };
}

export const MISSILE_SPECS: Record<MissileTier, BallisticMissileSpec> = {
  1: {
    tier: 1,
    techId: 'air_msl_1',
    rangeKm: 900,
    centerDmgPct: 35,
    splashDmgPct: 0,
    minHpFloor: 5,
    name: { en: 'Ballistic Missile I', uk: 'Балістична ракета I' },
  },
  2: {
    tier: 2,
    techId: 'air_msl_2',
    rangeKm: 1500,
    centerDmgPct: 55,
    splashDmgPct: 0,
    minHpFloor: 5,
    name: { en: 'Ballistic Missile II', uk: 'Балістична ракета II' },
  },
  3: {
    tier: 3,
    techId: 'air_msl_3',
    rangeKm: 2300,
    centerDmgPct: 75,
    splashDmgPct: 0,
    minHpFloor: 5,
    name: { en: 'Ballistic Missile III', uk: 'Балістична ракета III' },
  },
};

export function getUnlockedMissileTiers(completedTechs: string[]): MissileTier[] {
  const done = new Set(completedTechs);
  const tiers: MissileTier[] = [];
  if (done.has(MISSILE_SPECS[1].techId)) tiers.push(1);
  if (done.has(MISSILE_SPECS[2].techId)) tiers.push(2);
  if (done.has(MISSILE_SPECS[3].techId)) tiers.push(3);
  return tiers;
}

export const RADIUM_LAB_UPKEEP = 450; // Heavy daily upkeep for Nuclear Reactor / Radium Lab
export const TILE_PROJECT_COSTS = {
  bunkers: [3300, 3300, 3300], // Flat cost for bunkers across the entire world map!
  missiles: [24000, 38000, 55000],
  radiumLab: 95000, // Only richest hegemon empires can afford nuclear infrastructure!
  droneWorkshop: [14000, 26000, 42000],
  droneLauncher: [12000, 22000, 36000],
};

export interface DroneProjectSpec {
  id: string;
  droneType: DroneType;
  level: number; // 1..3
  name: { en: string; uk: string };
  cost: number;
  days: number;
  minWorkshopLevel: number;
  batchCount: number;
  role: { en: string; uk: string };
}

export interface DroneQueueItem {
  id: string;
  droneType: DroneType;
  level: number;
  workshopTileKey: string;
  name: { en: string; uk: string };
  daysLeft: number;
  totalDays: number;
  count: number;
}

export interface DroneDeployment {
  id: string;
  launcherTileKey: string;
  targetProvinceId: number;
  targetLabel: string;
  count: number;
  launchedDay: number;
}

/**
 * 9 realistic buildable drone projects (3 types × 3 tiers).
 * Hidden HP & air damage live in `src/game/droneSystem.ts` and are NEVER shown in player UI.
 */
export const DRONE_PROJECTS: DroneProjectSpec[] = [
  // FPV-дрони (ударні камікадзе — баф атаки дивізіям при чистому небі)
  {
    id: 'drone_fpv_1',
    droneType: 'fpv',
    level: 1,
    name: { en: 'FPV Strike I', uk: 'FPV-дрон I' },
    cost: 4200,
    days: 3,
    minWorkshopLevel: 1,
    batchCount: 2,
    role: { en: 'Buffs land attack (clear sky) · counters heavy', uk: 'Баф атаки армії · проти важких' },
  },
  {
    id: 'drone_fpv_2',
    droneType: 'fpv',
    level: 2,
    name: { en: 'FPV Strike II', uk: 'FPV-дрон II' },
    cost: 7600,
    days: 4,
    minWorkshopLevel: 2,
    batchCount: 2,
    role: { en: 'Thermal night strike · stronger buff', uk: 'Тепловізор · сильніший баф' },
  },
  {
    id: 'drone_fpv_3',
    droneType: 'fpv',
    level: 3,
    name: { en: 'FPV Fiber III', uk: 'FPV-дрон III' },
    cost: 11800,
    days: 5,
    minWorkshopLevel: 3,
    batchCount: 2,
    role: { en: 'EW-resistant fiber-optic strike', uk: 'Оптоволокно · стійкий до РЕБ' },
  },
  // Дрони-перехоплювачі (ППО — знищують ворожі FPV)
  {
    id: 'drone_int_1',
    droneType: 'interceptor',
    level: 1,
    name: { en: 'Interceptor I', uk: 'Перехоплювач I' },
    cost: 5500,
    days: 3,
    minWorkshopLevel: 1,
    batchCount: 2,
    role: { en: 'Clears enemy FPVs from region sky', uk: 'Знищує ворожі FPV у небі' },
  },
  {
    id: 'drone_int_2',
    droneType: 'interceptor',
    level: 2,
    name: { en: 'Interceptor II', uk: 'Перехоплювач II' },
    cost: 9200,
    days: 4,
    minWorkshopLevel: 2,
    batchCount: 2,
    role: { en: 'High-speed dart AA interceptor', uk: 'Швидкісний зенітний дрон' },
  },
  {
    id: 'drone_int_3',
    droneType: 'interceptor',
    level: 3,
    name: { en: 'Interceptor III', uk: 'Перехоплювач III' },
    cost: 13800,
    days: 5,
    minWorkshopLevel: 3,
    batchCount: 2,
    role: { en: 'Heavy radar-guided AA interceptor', uk: 'Важкий радарний перехоплювач' },
  },
  // Важкі дрони-бомбери / РЕБ (глушать перехоплювачі, +10% захисту дивізій)
  {
    id: 'drone_bmb_1',
    droneType: 'bomber',
    level: 1,
    name: { en: 'Heavy Bomber I', uk: 'Важкий бомбер I' },
    cost: 8800,
    days: 4,
    minWorkshopLevel: 1,
    batchCount: 1,
    role: { en: 'Counters interceptors · +10% def & recon', uk: 'Проти перехоплювачів · +10% зах.' },
  },
  {
    id: 'drone_bmb_2',
    droneType: 'bomber',
    level: 2,
    name: { en: 'EW Bomber II', uk: 'РЕБ-бомбер II' },
    cost: 13400,
    days: 5,
    minWorkshopLevel: 2,
    batchCount: 1,
    role: { en: 'Armored octocopter with EW jammer', uk: 'Октокоптер із модулем РЕБ' },
  },
  {
    id: 'drone_bmb_3',
    droneType: 'bomber',
    level: 3,
    name: { en: 'EW Wing III', uk: 'РЕБ-бомбер III' },
    cost: 18500,
    days: 6,
    minWorkshopLevel: 3,
    batchCount: 1,
    role: { en: 'Heavy directional EW dome · triple bay', uk: 'Купол РЕБ · потрійний підвіс' },
  },
];

export const DRONE_MIN_FACTORIES = 5;
export const BASE_DRONE_PER_FACTORY = 0.22;
export const DRONE_WORKSHOP_LEVEL_MULT = [0, 1.0, 1.65, 2.4] as const;
// Reduced tactical drone launch radii (Lv.1 -> Lv.2 -> Lv.3)
export const DRONE_LAUNCHER_SPECS = [
  { rangeKm: 0, capacity: 0 },
  { rangeKm: 140, capacity: 8 },
  { rangeKm: 240, capacity: 16 },
  { rangeKm: 360, capacity: 28 },
] as const;

export function getDroneRangeWorldPx(latDeg: number, rangeKm: number): number {
  if (rangeKm <= 0) return 0;
  const clampedCos = Math.max(0.32, Math.cos((latDeg * Math.PI) / 180));
  const pxPerKm = (3600 / 40075) / clampedCos;
  return rangeKm * pxPerKm;
}

export function getDroneWorkshopTechLevel(completedTechs: string[]): number {
  const done = new Set(completedTechs);
  if (done.has('air_dws_3')) return 3;
  if (done.has('air_dws_2')) return 2;
  if (done.has('air_dws_1')) return 1;
  return 0;
}

export function getDroneLauncherTechLevel(completedTechs: string[]): number {
  const done = new Set(completedTechs);
  if (done.has('air_dln_3')) return 3;
  if (done.has('air_dln_2')) return 2;
  if (done.has('air_dln_1')) return 1;
  return 0;
}

export function getDroneInfrastructureSummary(state: CountryEconomyState) {
  let workshopsCount = 0;
  let workshopTotalLevels = 0;
  let maxBuiltWorkshopLevel = 0;
  let launchersCount = 0;
  let launcherTotalCapacity = 0;
  let maxBuiltLauncherLevel = 0;

  const workshopTechLv = getDroneWorkshopTechLevel(state.completedTechs);
  const launcherTechLv = getDroneLauncherTechLevel(state.completedTechs);

  for (const tp of Object.values(state.tileProjects)) {
    const wsLv = tp.droneWorkshop ?? 0;
    if (wsLv > 0) {
      workshopsCount += 1;
      workshopTotalLevels += wsLv;
      if (wsLv > maxBuiltWorkshopLevel) maxBuiltWorkshopLevel = wsLv;
    }
    const lnLv = tp.droneLauncher ?? 0;
    if (lnLv > 0) {
      launchersCount += 1;
      if (lnLv > maxBuiltLauncherLevel) maxBuiltLauncherLevel = lnLv;
      const spec = DRONE_LAUNCHER_SPECS[Math.min(3, Math.max(launcherTechLv, lnLv))];
      launcherTotalCapacity += spec.capacity;
    }
  }

  const effectiveWorkshopTier = Math.max(maxBuiltWorkshopLevel, 0);
  const effectiveLauncherTier = maxBuiltLauncherLevel > 0 ? Math.max(maxBuiltLauncherLevel, launcherTechLv) : launcherTechLv;
  const allocatedFactories = state.droneFactories ?? 0;
  const hasMinFactories = allocatedFactories >= DRONE_MIN_FACTORIES;
  const isProducing = workshopsCount > 0 && hasMinFactories;

  // Workshop tier multiplier: scales with highest tier (1–3) + extra workshops bonus (+25% each extra level)
  const tierMult =
    effectiveWorkshopTier > 0
      ? DRONE_WORKSHOP_LEVEL_MULT[Math.min(3, effectiveWorkshopTier)]
      : 0;
  const scaleMult =
    workshopsCount > 0 ? tierMult * (1 + Math.max(0, workshopTotalLevels - effectiveWorkshopTier) * 0.25) : 0;

  return {
    workshopTechLv,
    launcherTechLv,
    workshopsCount,
    workshopTotalLevels,
    maxBuiltWorkshopLevel,
    launchersCount,
    maxBuiltLauncherLevel,
    launcherRangeKm: DRONE_LAUNCHER_SPECS[Math.min(3, effectiveLauncherTier)].rangeKm,
    launcherUnitCapacity: DRONE_LAUNCHER_SPECS[Math.min(3, effectiveLauncherTier)].capacity,
    launcherTotalCapacity,
    allocatedFactories,
    hasMinFactories,
    isProducing,
    workshopMult: Math.round(scaleMult * 100) / 100,
  };
}

// Flat defense cost (never rises!) vs unlimited smooth linear factory cost across the nation
export const CITY_DEFENSE_FLAT_COST = 3300;
export const PORT_BUILD_COST = 4200;
export function getNextFactoryBuildCost(builtFactoriesCount: number): number {
  return 2800 + 350 * Math.max(0, builtFactoriesCount);
}

/**
 * Each Bunker upgrade (`ind_bunker_1..3` or built defense) and each Factory/Industry upgrade (`ind_fact_1..4`)
 * unlocks extra factory slots in EVERY province/city across the world!
 */
export function getCitySlotLimits(
  completedTechs: string[],
  isCapital: boolean,
  builtCityDefense = 0
): { maxFactories: number; maxDefense: number } {
  const done = new Set(completedTechs);
  const factTechLv =
    (done.has('ind_fact_1') ? 1 : 0) +
    (done.has('ind_fact_2') ? 1 : 0) +
    (done.has('ind_fact_3') ? 1 : 0) +
    (done.has('ind_fact_4') ? 1 : 0);
  const bunkerTechLv =
    (done.has('ind_bunker_1') ? 1 : 0) +
    (done.has('ind_bunker_2') ? 1 : 0) +
    (done.has('ind_bunker_3') ? 1 : 0);

  const baseFactories = isCapital ? 10 : 6;
  const maxFactories = baseFactories + factTechLv * 2 + bunkerTechLv + builtCityDefense;
  const maxDefense = 4 + bunkerTechLv; // Base 4, reaches 7 with Bunkers III (matching 1/7!)
  return { maxFactories, maxDefense };
}

// Base daily population growth per Housing level (Lv.0 = ~500/day before decay!)
export const HOUSING_BASE_DAILY = [500, 900, 1450, 2200];

export const HOUSING_MANPOWER_REWARD: Record<string, { daily: number; burst: number }> = {
  ind_housing_1: { daily: 400, burst: 2500 },
  ind_housing_2: { daily: 550, burst: 5000 },
  ind_housing_3: { daily: 750, burst: 9000 },
};

/**
 * Computes daily manpower gain with diminishing returns if Housing isn't upgraded.
 * Active policies and completed focuses provide a steady percentage bonus that resists decay.
 */
export function getHousingManpowerBreakdown(state: CountryEconomyState) {
  const level = getHousingLevel(state.completedTechs);
  const baseDaily = HOUSING_BASE_DAILY[level] ?? 500;
  // Efficiency decays from 100% down to 20% over ~45 decay points without Housing upgrades
  const efficiencyPct = Math.max(20, Math.round(100 - state.housingDecayDays * 1.8));
  const decayedBase = Math.round((baseDaily * efficiencyPct) / 100);
  // Laws & focuses directly resist slowdown (each active policy +6%, each focus +4%)
  const lawBuffPct =
    state.manpowerGrowthPct + state.activePolicies.length * 6 + state.completedFocuses.length * 4;
  const lawBonus = Math.round((baseDaily * lawBuffPct) / 100);
  const effectiveDaily = decayedBase + lawBonus;
  return {
    level,
    baseDaily,
    efficiencyPct,
    decayedBase,
    lawBuffPct,
    lawBonus,
    effectiveDaily,
  };
}



export function getCountryCapitalName(
  countryCode: string,
  fallbackEn: string,
  fallbackUk: string,
  language: Language
): string {
  const cap = MAJOR_CITIES.find((c) => c.countryCode === countryCode && c.isCapital);
  if (cap) return cap[language];
  return language === 'uk' ? fallbackUk : fallbackEn;
}

export function computeInitialEconomy(country: CountryData): CountryEconomyState {
  const code = country.meta.code;
  const prov = country.provinceCount;
  const isCoastal = !LANDLOCKED_CODES.has(code);

  // Scarce starting industry so players and AI actually invest in factories:
  // Small: 1-2 | Medium (incl. Ukraine): 4-5 | Superpowers: 7-10
  let totalFactories = 2;
  let militaryFactories = 0;
  let treasury = 50000;
  let manpower = 3500;
  let divisions = 1;
  let tankDivisions = 0;
  let politicalPower = 30;
  let dailyPP = 0.5;
  let portLevel = isCoastal ? 1 : 0;
  let portCount = isCoastal ? Math.max(1, Math.min(8, Math.round(prov / 10))) : 0;
  let airfieldLevel = 1;
  let equipmentStock = 14;
  let ideology: IdeologyId = getCountryIdeology(code);

  if (code === 'AL') {
    totalFactories = 2;
    militaryFactories = 0;
    treasury = 50000;
    manpower = 12000;
    divisions = 1;
    equipmentStock = 14;
    portLevel = 1;
    portCount = 1;
    airfieldLevel = 1;
    dailyPP = 0.5;
  } else if (MICROSTATES.has(code)) {
    totalFactories = 1;
    militaryFactories = 0;
    treasury = code === 'MC' || code === 'LI' ? 54000 : 42000;
    manpower = code === 'VA' ? 2000 : 5000;
    divisions = 0; // Micro-states rely on diplomatic protection & huge sphere of influence!
    equipmentStock = 5;
    portLevel = isCoastal ? 1 : 0;
    portCount = isCoastal ? 1 : 0;
    airfieldLevel = 1;
    dailyPP = code === 'VA' ? 0.65 : 0.5;
  } else if (SUPERPOWERS.has(code)) {
    // Great powers: 7-10 factories (room to expand!)
    const isTop = code === 'US' || code === 'CN';
    const isMidTop = code === 'RU' || code === 'DE' || code === 'JP';
    totalFactories = isTop ? 10 : isMidTop ? 9 : 8;
    militaryFactories = isTop ? 2 : 1; // Starts ~80-89% Consumer Goods for positive peacetime Profit with 14-20 divisions
    treasury = isTop ? 68000 : 60000;
    manpower = isTop ? 28000 : 22000;
    divisions = isTop ? 4 : 3;
    tankDivisions = 1;
    politicalPower = 40;
    dailyPP = 0.7;
    portLevel = isCoastal ? 3 : 0;
    portCount = isCoastal ? (isTop ? 5 : 4) : 0;
    airfieldLevel = 3;
    equipmentStock = isTop ? 45 : 35;
  } else if (MAJOR_POWERS.has(code)) {
    // Medium powers (including Ukraine): 4-5 factories instead of 14-17
    const isUpperMedium =
      code === 'UA' ||
      code === 'PL' ||
      code === 'TR' ||
      code === 'IT' ||
      code === 'BR' ||
      code === 'CA' ||
      code === 'ES' ||
      code === 'KR' ||
      code === 'AU' ||
      prov >= 24;
    totalFactories = isUpperMedium ? 5 : 4;
    militaryFactories = 1; // 75-80% on Consumer Goods in peace
    treasury = 54000;
    manpower = isUpperMedium ? 16000 : 13000;
    divisions = isUpperMedium ? 2 : 2;
    tankDivisions =
      code === 'UA' || code === 'PL' || code === 'IT' || code === 'TR' || code === 'KR' ? 1 : 0;
    politicalPower = 35;
    dailyPP = 0.6;
    portLevel = isCoastal ? 2 : 0;
    portCount = isCoastal ? Math.max(2, Math.min(4, Math.round(prov / 10))) : 0;
    airfieldLevel = 2;
    equipmentStock = 24;
  } else if (SMALL_EUROPEAN_BASELINE.has(code)) {
    totalFactories = prov >= 4 ? 2 : 1;
    militaryFactories = 0;
    treasury = 50000;
    manpower = 10500;
    divisions = 1;
    equipmentStock = 12;
    portLevel = isCoastal ? 1 : 0;
    portCount = isCoastal ? 1 : 0;
    airfieldLevel = 1;
    dailyPP = 0.5;
  } else {
    // Other world nations: 1-2 for small, 3-4 for larger regional states
    totalFactories = prov >= 28 ? 4 : prov >= 14 ? 3 : prov >= 5 ? 2 : 1;
    militaryFactories = totalFactories >= 4 ? 1 : 0;
    treasury = 48000;
    manpower = Math.round(5500 + totalFactories * 1400);
    divisions = totalFactories >= 3 ? 2 : 1;
    equipmentStock = Math.round((10 + militaryFactories * 6) * 10) / 10;
    portLevel = isCoastal ? (totalFactories >= 4 ? 2 : 1) : 0;
    portCount = isCoastal ? Math.max(1, Math.min(4, Math.round(prov / 12))) : 0;
    airfieldLevel = totalFactories >= 4 ? 2 : 1;
    dailyPP = 0.5;
  }

  const consumerFactories = Math.max(0, totalFactories - militaryFactories);
  const completedTechs = ['army_inf_1'];
  const scaledArmy = computeStartingDivisionCounts(country, completedTechs);
  divisions = scaledArmy.infantry;
  const atDivisions = 0;
  tankDivisions = 0;

  return {
    countryId: country.id,
    treasury,
    totalFactories,
    consumerFactories,
    militaryFactories,
    droneFactories: 0,
    aircraftFactories: 0,
    missileFactories: 0,
    dailyTaxPerFactory: BASE_TAX_PER_CONSUMER_FACTORY,
    infantryEquipmentStock: equipmentStock,
    droneStock: 0,
    droneStockByType: { fpv: 0, interceptor: 0, bomber: 0 },
    droneQueue: [],
    droneDeployments: [],
    aircraftStockById: {},
    selectedProductionAircraftId: null,
    missileStockByTier: { 1: 0, 2: 0, 3: 0 },
    selectedProductionMissileTier: null,
    manpower,
    dailyManpower: 500, // Starts at ~500/day, decays unless Housing or laws are upgraded!
    housingDecayDays: 0,
    manpowerGrowthPct: 0,
    politicalPower,
    dailyPP,
    stability: 68,
    ideology,
    divisions,
    atDivisions,
    tankDivisions,
    trainingQueue: 0,
    trainingItems: [],
    isCoastal,
    portCount,
    portLevel,
    navyUpkeep: 0,
    shipQueue: [],
    dockedShips: [],
    airfieldLevel,
    airfieldPriority: false,
    airCapacityUsed: 0,
    deployedPlanes: {},
    completedTechs,
    labs: [
      { id: 1, locked: false, unlockCost: 0, techId: null, progressDays: 0, totalDays: 0 },
      { id: 2, locked: false, unlockCost: 0, techId: null, progressDays: 0, totalDays: 0 },
      { id: 3, locked: true, unlockCost: 75000, techId: null, progressDays: 0, totalDays: 0 },
    ],
    completedFocuses: [],
    activeFocus: null,
    activePolicies: [],
    researchSpeedPct: 0,
    factoryProdPct: 0,
    taxBonusPct: 0,
    armyAttackPct: 0,
    armyDefensePct: 0,
    armySpeedPct: 0,
    trainSpeedPct: 0,
    influenceBonus: 0,
    spyDefensePct: 0,
    peopleTrust: 78,
    sabotageDaysLeft: 0,
    spyNetworkLevel: 0,
    infiltratedTargets: {},
    espionageCooldowns: {},
    protectionDaysLeft: getMicrostateProtectionDays(code),
    relations: {},
    tradeAllies: [],
    justifiedWarGoals: [],
    tileProjects: {},
    cityBuilds: {},
    builtFactoriesCount: 0,
    radium: 0,
    hasRadiumAccess: false,
    gameDateDays: 0,
    formedNationId: null,
    formedNationIds: [],
  };
}

export function getEconomyBreakdown(state: CountryEconomyState) {
  const ideoBuff = IDEOLOGY_BUFFS[state.ideology];
  const lawMods = getActivePolicyModifiers(state.activePolicies ?? []);
  const totalTaxPct = state.taxBonusPct + ideoBuff.taxBonusPct + lawMods.taxBonusPct;
  const totalFactoryPct = state.factoryProdPct + ideoBuff.factoryProdPct + lawMods.factoryProdPct;
  const totalResearchPct =
    state.researchSpeedPct + ideoBuff.researchSpeedPct + lawMods.researchSpeedPct;
  const effectiveDailyPP =
    Math.round((state.dailyPP + ideoBuff.dailyPPBonus + lawMods.dailyPPBonus) * 10) / 10;

  const civilWarCollapse = !!state.civilWarCollapse;
  const collapseFactor = civilWarCollapse ? 1 / 3 : 1;
  const trustMods = getTrustModifiers(state.peopleTrust ?? 78, state.sabotageDaysLeft ?? 0);
  const inactiveFactories = Math.min(
    Math.max(0, state.totalFactories),
    Math.max(0, state.inactiveFactories ?? 0)
  );
  const activeFactoryRatio =
    state.totalFactories > 0
      ? Math.max(0, (state.totalFactories - inactiveFactories) / state.totalFactories)
      : 0;
  const activeFactoryEfficiencyPct = Math.round(activeFactoryRatio * 100);

  const taxIncome = Math.round(
    state.consumerFactories *
      state.dailyTaxPerFactory *
      (1 + totalTaxPct / 100) *
      collapseFactor *
      trustMods.taxFactor *
      activeFactoryRatio
  );
  const divisionUpkeep =
    state.divisions * INFANTRY_UPKEEP +
    (state.atDivisions ?? 0) * AT_UPKEEP +
    state.tankDivisions * TANK_UPKEEP;
  const milFactoryUpkeep = state.militaryFactories * MIL_FACTORY_UPKEEP;
  const militaryUpkeep = divisionUpkeep + milFactoryUpkeep;
  const navyUpkeep = state.navyUpkeep;
  const radiumLabsCount = Object.values(state.tileProjects).reduce(
    (sum, tp) => sum + tp.radiumLab,
    0
  );
  const nuclearUpkeep = radiumLabsCount * RADIUM_LAB_UPKEEP;
  const profit = taxIncome - militaryUpkeep - navyUpkeep - nuclearUpkeep;
  const equipmentDaily =
    Math.round(
      state.militaryFactories *
        BASE_EQ_PER_MIL_FACTORY *
        (1 + totalFactoryPct / 100) *
        collapseFactor *
        trustMods.prodFactor *
        activeFactoryRatio *
        10
    ) / 10;
  const housing = getHousingManpowerBreakdown(state);
  const effectiveDailyManpower = housing.effectiveDaily;
  const airCapacityMax = state.airfieldLevel * 10;

  const aircraftFactories = state.aircraftFactories ?? 0;
  const aircraftDaily =
    Math.round(
      aircraftFactories *
        BASE_AIRCRAFT_PER_FACTORY *
        (1 + totalFactoryPct / 100) *
        collapseFactor *
        trustMods.prodFactor *
        activeFactoryRatio *
        1000
    ) / 1000;

  // Ballistic missile production: EXACTLY 1 factory = 0.1 missile/day (10 = 1/day, 20 = 2/day)
  const missileFactories = state.missileFactories ?? 0;
  const missileDaily =
    Math.round(missileFactories * BASE_MISSILE_PER_FACTORY * activeFactoryRatio * 1000) / 1000;

  const droneInfra = getDroneInfrastructureSummary(state);
  const dronesDaily = droneInfra.isProducing
    ? Math.round(
        droneInfra.allocatedFactories *
          BASE_DRONE_PER_FACTORY *
          droneInfra.workshopMult *
          (1 + totalFactoryPct / 100) *
          collapseFactor *
          trustMods.prodFactor *
          activeFactoryRatio *
          10
      ) / 10
    : 0;

  const isArmyUnsupplied = isCountryUnsupplied(
    state.militaryFactories,
    state.treasury,
    state.infantryEquipmentStock
  );

  return {
    taxIncome,
    divisionUpkeep,
    milFactoryUpkeep,
    militaryUpkeep,
    navyUpkeep,
    nuclearUpkeep,
    profit,
    equipmentDaily,
    dronesDaily,
    aircraftDaily,
    missileDaily,
    droneInfra,
    effectiveDailyManpower,
    effectiveDailyPP,
    totalResearchPct,
    totalFactoryPct,
    totalTaxPct,
    airCapacityMax,
    radiumLabsCount,
    civilWarCollapse,
    trustMods,
    isArmyUnsupplied,
    inactiveFactories,
    activeFactoryEfficiencyPct,
  };
}

/**
 * Returns true when a nation's army receives ZERO supply:
 * - Military funding/factories slider is set to 0, OR
 * - Treasury is in deficit AND infantry equipment stockpile is depleted (<= 0).
 * Effect: HP regeneration = 0 and division movement speed = -50%.
 */
export function isCountryUnsupplied(
  militaryFactories: number,
  treasury: number,
  equipmentStock: number
): boolean {
  return militaryFactories <= 0 || (treasury < 0 && equipmentStock <= 0);
}

export function formatMoney(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${Math.round(abs)}`;
}

export function formatCompact(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${Math.round(abs)}`;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_UK = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];

export function formatGameDate(offsetDays: number, language: Language): string {
  const d = new Date(Date.UTC(2026, 0, 1 + offsetDays));
  const day = d.getUTCDate();
  const month = (language === 'uk' ? MONTHS_UK : MONTHS_EN)[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

// ---------- RESEARCH TREE (Army 23, Industry 18, Navy 14, Air Force 18; Missiles I requires Anti-Air II!) ----------
export const RESEARCH_TREE: TechNode[] = [
  // INDUSTRY (18)
  { id: 'ind_housing_1', branch: 'industry', row: 'housing', rowLabel: { en: 'Housing', uk: 'Житло' }, tier: 'I', name: { en: 'Housing I', uk: 'Житло I' }, cost: 25000, days: 18, col: 0, iconKey: 'house', effect: { en: '+35 Manpower/d · +2k reserve', uk: '+35 людей/день · +2к резерв' } },
  { id: 'ind_housing_2', branch: 'industry', row: 'housing', rowLabel: { en: 'Housing', uk: 'Житло' }, tier: 'II', name: { en: 'Housing II', uk: 'Житло II' }, cost: 40000, days: 24, col: 1, requires: 'ind_housing_1', iconKey: 'house', effect: { en: '+75 Manpower/d · +4k reserve', uk: '+75 людей/день · +4к резерв' } },
  { id: 'ind_housing_3', branch: 'industry', row: 'housing', rowLabel: { en: 'Housing', uk: 'Житло' }, tier: 'III', name: { en: 'Housing III', uk: 'Житло III' }, cost: 60000, days: 32, col: 2, requires: 'ind_housing_2', iconKey: 'house', effect: { en: '+140 Manpower/d · +8k reserve', uk: '+140 людей/день · +8к резерв' } },

  { id: 'ind_bunker_1', branch: 'industry', row: 'bunkers', rowLabel: { en: 'Bunkers', uk: 'Бункери' }, tier: 'I', name: { en: 'Bunkers I', uk: 'Бункери I' }, cost: 25000, days: 18, col: 0, iconKey: 'bunker', effect: { en: 'Unlocks Tile Bunker Lv 1', uk: 'Відкриває Бункер 1' } },
  { id: 'ind_bunker_2', branch: 'industry', row: 'bunkers', rowLabel: { en: 'Bunkers', uk: 'Бункери' }, tier: 'II', name: { en: 'Bunkers II', uk: 'Бункери II' }, cost: 35000, days: 24, col: 1, requires: 'ind_bunker_1', iconKey: 'bunker', effect: { en: 'Unlocks Tile Bunker Lv 2', uk: 'Відкриває Бункер 2' } },
  { id: 'ind_bunker_3', branch: 'industry', row: 'bunkers', rowLabel: { en: 'Bunkers', uk: 'Бункери' }, tier: 'III', name: { en: 'Bunkers III', uk: 'Бункери III' }, cost: 55000, days: 30, col: 2, requires: 'ind_bunker_2', iconKey: 'bunker', effect: { en: 'Unlocks Tile Bunker Lv 3', uk: 'Відкриває Бункер 3' } },

  { id: 'ind_coast_1', branch: 'industry', row: 'coast', rowLabel: { en: 'Coast', uk: 'Узбережжя' }, tier: 'I', name: { en: 'Naval Mines', uk: 'Морські міни' }, cost: 50000, days: 26, col: 0, iconKey: 'coast', effect: { en: '+15% Coast Defense', uk: '+15% Берегова оборона' } },
  { id: 'ind_coast_2', branch: 'industry', row: 'coast', rowLabel: { en: 'Coast', uk: 'Узбережжя' }, tier: 'II', name: { en: 'Coast Artillery', uk: 'Берегова артилерія' }, cost: 60000, days: 32, col: 1, requires: 'ind_coast_1', iconKey: 'coast', effect: { en: '+25% Coast Defense', uk: '+25% Берегова оборона' } },

  { id: 'ind_med_1', branch: 'industry', row: 'medical', rowLabel: { en: 'Medical', uk: 'Медицина' }, tier: 'I', name: { en: 'Medical I', uk: 'Медицина I' }, cost: 25000, days: 18, col: 0, iconKey: 'medical', effect: { en: '+15% Recovery', uk: '+15% Відновлення' } },
  { id: 'ind_med_2', branch: 'industry', row: 'medical', rowLabel: { en: 'Medical', uk: 'Медицина' }, tier: 'II', name: { en: 'Medical II', uk: 'Медицина II' }, cost: 45000, days: 26, col: 1, requires: 'ind_med_1', iconKey: 'medical', effect: { en: '+25% Recovery', uk: '+25% Відновлення' } },
  { id: 'ind_med_3', branch: 'industry', row: 'medical', rowLabel: { en: 'Medical', uk: 'Медицина' }, tier: 'III', name: { en: 'Medical III', uk: 'Медицина III' }, cost: 75000, days: 36, col: 2, requires: 'ind_med_2', iconKey: 'medical', effect: { en: '+35% Recovery', uk: '+35% Відновлення' } },

  { id: 'ind_fact_1', branch: 'industry', row: 'industry', rowLabel: { en: 'Industry', uk: 'Індустрія' }, tier: 'I', name: { en: 'Industry I', uk: 'Заводи I' }, cost: 40000, days: 24, col: 0, iconKey: 'factory', effect: { en: '+12% Factory Output', uk: '+12% Випуск заводів' } },
  { id: 'ind_fact_2', branch: 'industry', row: 'industry', rowLabel: { en: 'Industry', uk: 'Індустрія' }, tier: 'II', name: { en: 'Industry II', uk: 'Заводи II' }, cost: 65000, days: 32, col: 1, requires: 'ind_fact_1', iconKey: 'factory', effect: { en: '+18% Output · Unlocks Radium Lab', uk: '+18% Випуск · Лабораторія радію' } },
  { id: 'ind_fact_3', branch: 'industry', row: 'industry', rowLabel: { en: 'Industry', uk: 'Індустрія' }, tier: 'III', name: { en: 'Industry III', uk: 'Заводи III' }, cost: 95000, days: 40, col: 2, requires: 'ind_fact_2', iconKey: 'factory', effect: { en: '+24% Factory Output', uk: '+24% Випуск заводів' } },
  { id: 'ind_fact_4', branch: 'industry', row: 'industry', rowLabel: { en: 'Industry', uk: 'Індустрія' }, tier: 'IV', name: { en: 'Industry IV', uk: 'Заводи IV' }, cost: 125000, days: 48, col: 3, requires: 'ind_fact_3', iconKey: 'factory', effect: { en: '+30% Factory Output', uk: '+30% Випуск заводів' } },

  { id: 'ind_intel_1', branch: 'industry', row: 'intel', rowLabel: { en: 'Intel', uk: 'Розвідка' }, tier: 'I', name: { en: 'Intel I', uk: 'Розвідка I' }, cost: 10000, days: 14, col: 0, iconKey: 'intel', effect: { en: '+15% Intel Depth', uk: '+15% Глибина розвідки' } },
  { id: 'ind_intel_2', branch: 'industry', row: 'intel', rowLabel: { en: 'Intel', uk: 'Розвідка' }, tier: 'II', name: { en: 'Intel II', uk: 'Розвідка II' }, cost: 20000, days: 20, col: 1, requires: 'ind_intel_1', iconKey: 'intel', effect: { en: '+25% Intel Depth', uk: '+25% Глибина розвідки' } },
  { id: 'ind_intel_3', branch: 'industry', row: 'intel', rowLabel: { en: 'Intel', uk: 'Розвідка' }, tier: 'III', name: { en: 'Intel III', uk: 'Розвідка III' }, cost: 30000, days: 26, col: 2, requires: 'ind_intel_2', iconKey: 'intel', effect: { en: '+40% Intel Depth', uk: '+40% Глибина розвідки' } },

  // ARMY (22: 11 main unit model tiers + 11 side buff branches)
  // Infantry: 4 modern models (Lv.1 unlocked at start)
  { id: 'army_inf_1', branch: 'army', row: 'infantry', rowLabel: { en: 'Infantry', uk: 'Піхота' }, tier: 'I', name: { en: 'Standard Rifleman', uk: 'Базовий піхотинець' }, cost: 0, days: 1, col: 0, iconKey: 'infantry', effect: { en: 'Atk 2.5 · Def 5.5 · Spd 0.55', uk: 'Атк 2.5 · Зах 5.5 · Шв 0.55' } },
  { id: 'army_inf_2', branch: 'army', row: 'infantry', rowLabel: { en: 'Infantry', uk: 'Піхота' }, tier: 'II', name: { en: 'Tactical Infantry', uk: 'Тактична піхота' }, cost: 35000, days: 22, col: 1, requires: 'army_inf_1', iconKey: 'infantry', effect: { en: 'Atk 3.5 · Def 7.0 · Spd 0.60', uk: 'Атк 3.5 · Зах 7.0 · Шв 0.60' } },
  { id: 'army_inf_3', branch: 'army', row: 'infantry', rowLabel: { en: 'Infantry', uk: 'Піхота' }, tier: 'III', name: { en: 'Assault Infantry', uk: 'Штурмова піхота' }, cost: 70000, days: 32, col: 2, requires: 'army_inf_2', iconKey: 'infantry', effect: { en: 'Atk 4.5 · Def 8.5 · Spd 0.60', uk: 'Атк 4.5 · Зах 8.5 · Шв 0.60' } },
  { id: 'army_inf_4', branch: 'army', row: 'infantry', rowLabel: { en: 'Infantry', uk: 'Піхота' }, tier: 'IV', name: { en: 'Elite Spec-Ops', uk: 'Елітний спецназ' }, cost: 105000, days: 40, col: 3, requires: 'army_inf_3', iconKey: 'infantry', effect: { en: 'Atk 5.5 · Def 10.0 · Spd 0.65', uk: 'Атк 5.5 · Зах 10.0 · Шв 0.65' } },

  // Infantry side branch: Armor (4 realistic equipment upgrades)
  { id: 'army_inf_trench', branch: 'army', row: 'infantry_buffs', rowLabel: { en: 'Armor', uk: 'Броня' }, tier: 'I', name: { en: 'Kevlar Helmets', uk: 'Кевларові шоломи' }, cost: 28000, days: 20, col: 0, requires: 'army_inf_1', iconKey: 'armor', effect: { en: '+15% Trench Defense', uk: '+15% захист в окопах' } },
  { id: 'army_inf_medkit', branch: 'army', row: 'infantry_buffs', rowLabel: { en: 'Armor', uk: 'Броня' }, tier: 'II', name: { en: 'Level IV Body Armor', uk: 'Бронежилети 4-го класу' }, cost: 34000, days: 22, col: 1, requires: 'army_inf_1', iconKey: 'armor', effect: { en: '+15% Infantry HP', uk: '+15% HP піхоти' } },
  { id: 'army_inf_armor', branch: 'army', row: 'infantry_buffs', rowLabel: { en: 'Armor', uk: 'Броня' }, tier: 'III', name: { en: 'Ceramic Plates', uk: 'Керамічні плити' }, cost: 48000, days: 26, col: 2, requires: 'army_inf_2', iconKey: 'armor', effect: { en: '+10% Infantry Def.', uk: '+10% захист піхоти' } },
  { id: 'army_inf_assault', branch: 'army', row: 'infantry_buffs', rowLabel: { en: 'Armor', uk: 'Броня' }, tier: 'IV', name: { en: 'Reinforced Tactical', uk: 'Посилений тактич. захист' }, cost: 58000, days: 28, col: 3, requires: 'army_inf_2', iconKey: 'support', effect: { en: '+10% Infantry Atk.', uk: '+10% атака піхоти' } },

  // Anti-Tank: 3 modern models
  { id: 'army_at_1', branch: 'army', row: 'antitank', rowLabel: { en: 'Anti-Tank', uk: 'ПТ-дивізії' }, tier: 'I', name: { en: 'RPG Team', uk: 'РПГ-розрахунок' }, cost: 22000, days: 18, col: 0, iconKey: 'at', effect: { en: 'Atk 1.8 · Def 3.5 · +160% vs Tank', uk: 'Атк 1.8 · Зах 3.5 · +160% по танк.' } },
  { id: 'army_at_2', branch: 'army', row: 'antitank', rowLabel: { en: 'Anti-Tank', uk: 'ПТ-дивізії' }, tier: 'II', name: { en: 'Javelin / Stugna-P', uk: 'Javelin / Стугна-П' }, cost: 42000, days: 26, col: 1, requires: 'army_at_1', iconKey: 'at', effect: { en: 'Atk 2.5 · Def 4.5 · +180% vs Tank', uk: 'Атк 2.5 · Зах 4.5 · +180% по танк.' } },
  { id: 'army_at_3', branch: 'army', row: 'antitank', rowLabel: { en: 'Anti-Tank', uk: 'ПТ-дивізії' }, tier: 'III', name: { en: 'Armored-Car ATGM', uk: 'ПТРК на бронеавто' }, cost: 75000, days: 34, col: 2, requires: 'army_at_2', iconKey: 'at', effect: { en: 'Atk 3.2 · Def 5.5 · +210% vs Tank', uk: 'Атк 3.2 · Зах 5.5 · +210% по танк.' } },

  // Anti-Tank side branch: Secondary Arms (3 realistic upgrades)
  { id: 'army_at_tandem', branch: 'army', row: 'antitank_buffs', rowLabel: { en: 'Secondary', uk: 'Дод. зброя' }, tier: 'I', name: { en: 'Cover Machine Guns', uk: 'Кулемети прикриття' }, cost: 32000, days: 22, col: 0, requires: 'army_at_1', iconKey: 'assault', effect: { en: '+25% Dmg vs Tanks', uk: '+25% урону по танках' } },
  { id: 'army_at_mobile', branch: 'army', row: 'antitank_buffs', rowLabel: { en: 'Secondary', uk: 'Дод. зброя' }, tier: 'II', name: { en: 'Grenade Launchers', uk: 'Підствольні гранатом.' }, cost: 38000, days: 24, col: 1, requires: 'army_at_1', iconKey: 'at', effect: { en: '+12% AT Speed', uk: '+12% швидкості ПТ' } },
  { id: 'army_at_ambush', branch: 'army', row: 'antitank_buffs', rowLabel: { en: 'Secondary', uk: 'Дод. зброя' }, tier: 'III', name: { en: 'Tandem HEAT Missiles', uk: 'Тандемні кумул. ракети' }, cost: 52000, days: 28, col: 2, requires: 'army_at_2', iconKey: 'at', effect: { en: '+20% Def vs Tanks', uk: '+20% захист від танків' } },

  // Tanks: 4 modern MBT models
  { id: 'army_tank_1', branch: 'army', row: 'tanks', rowLabel: { en: 'Tanks', uk: 'Танки' }, tier: 'I', name: { en: 'T-62 / M60', uk: 'Т-62 / M60' }, cost: 50000, days: 26, col: 0, iconKey: 'tank', effect: { en: 'Atk 6.0 · Def 4.0 · Spd 0.85', uk: 'Атк 6.0 · Зах 4.0 · Шв 0.85' } },
  { id: 'army_tank_2', branch: 'army', row: 'tanks', rowLabel: { en: 'Tanks', uk: 'Танки' }, tier: 'II', name: { en: 'T-72 / Leopard 2A4', uk: 'Т-72 / Leopard 2A4' }, cost: 75000, days: 34, col: 1, requires: 'army_tank_1', iconKey: 'tank', effect: { en: 'Atk 8.0 · Def 5.2 · Spd 0.90', uk: 'Атк 8.0 · Зах 5.2 · Шв 0.90' } },
  { id: 'army_tank_3', branch: 'army', row: 'tanks', rowLabel: { en: 'Tanks', uk: 'Танки' }, tier: 'III', name: { en: 'T-90M / Leo 2A6', uk: 'Т-90М / Leo 2A6 / M1A2' }, cost: 100000, days: 42, col: 2, requires: 'army_tank_2', iconKey: 'tank', effect: { en: 'Atk 10.0 · Def 6.5 · Spd 0.95', uk: 'Атк 10.0 · Зах 6.5 · Шв 0.95' } },
  { id: 'army_tank_4', branch: 'army', row: 'tanks', rowLabel: { en: 'Tanks', uk: 'Танки' }, tier: 'IV', name: { en: 'KF51 / AbramsX', uk: 'KF51 Panther / AbramsX' }, cost: 130000, days: 50, col: 3, requires: 'army_tank_3', iconKey: 'tank', effect: { en: 'Atk 12.5 · Def 8.0 · Spd 1.05', uk: 'Атк 12.5 · Зах 8.0 · Шв 1.05' } },

  // Tank side branch: Cannons / Barrels (4 realistic gun upgrades)
  { id: 'army_tank_era', branch: 'army', row: 'tank_buffs', rowLabel: { en: 'Cannons', uk: 'Гармати' }, tier: 'I', name: { en: '105mm Rifled Gun', uk: 'Нарізна 105-мм гармата' }, cost: 42000, days: 24, col: 0, requires: 'army_tank_1', iconKey: 'turret', effect: { en: '+15% Tank Defense', uk: '+15% захист танків' } },
  { id: 'army_tank_apfsds', branch: 'army', row: 'tank_buffs', rowLabel: { en: 'Cannons', uk: 'Гармати' }, tier: 'II', name: { en: '120mm Smoothbore', uk: 'Гладкоств. 120-мм' }, cost: 52000, days: 28, col: 1, requires: 'army_tank_1', iconKey: 'turret', effect: { en: '+15% Tank Attack', uk: '+15% атака танків' } },
  { id: 'army_tank_engine', branch: 'army', row: 'tank_buffs', rowLabel: { en: 'Cannons', uk: 'Гармати' }, tier: 'III', name: { en: 'Long High-Pressure', uk: 'Подовж. дуло вис. тиску' }, cost: 58000, days: 30, col: 2, requires: 'army_tank_2', iconKey: 'turret', effect: { en: '+10% Tank Speed', uk: '+10% швидкість танків' } },
  { id: 'army_tank_urban', branch: 'army', row: 'tank_buffs', rowLabel: { en: 'Cannons', uk: 'Гармати' }, tier: 'IV', name: { en: '130mm Tank Cannon', uk: '130-мм танкова гармата' }, cost: 68000, days: 32, col: 3, requires: 'army_tank_2', iconKey: 'turret', effect: { en: 'Reduces City Penalty', uk: 'Зменш. штраф у містах' } },

  // NAVY (14)
  { id: 'navy_yard_1', branch: 'navy', row: 'shipyard', rowLabel: { en: 'Shipyard', uk: 'Верфі' }, tier: 'I', name: { en: 'Shipyard I', uk: 'Верфі I' }, cost: 45000, days: 24, col: 0, iconKey: 'shipyard', effect: { en: '+15% Build Speed', uk: '+15% Швидк. будування' } },
  { id: 'navy_yard_2', branch: 'navy', row: 'shipyard', rowLabel: { en: 'Shipyard', uk: 'Верфі' }, tier: 'II', name: { en: 'Shipyard II', uk: 'Верфі II' }, cost: 65000, days: 32, col: 1, requires: 'navy_yard_1', iconKey: 'shipyard', effect: { en: '+25% Build Speed', uk: '+25% Швидк. будування' } },
  { id: 'navy_yard_3', branch: 'navy', row: 'shipyard', rowLabel: { en: 'Shipyard', uk: 'Верфі' }, tier: 'III', name: { en: 'Shipyard III', uk: 'Верфі III' }, cost: 85000, days: 40, col: 2, requires: 'navy_yard_2', iconKey: 'shipyard', effect: { en: '+40% Build Speed', uk: '+40% Швидк. будування' } },

  { id: 'navy_tr_1', branch: 'navy', row: 'transport', rowLabel: { en: 'Transport', uk: 'Транспорт' }, tier: 'I', name: { en: 'Transport I', uk: 'Транспорт I' }, cost: 30000, days: 20, col: 0, iconKey: 'transport', effect: { en: 'Unlocks Transport I', uk: 'Транспортне судно I' } },
  { id: 'navy_tr_2', branch: 'navy', row: 'transport', rowLabel: { en: 'Transport', uk: 'Транспорт' }, tier: 'II', name: { en: 'Transport II', uk: 'Транспорт II' }, cost: 40000, days: 26, col: 1, requires: 'navy_tr_1', iconKey: 'transport', effect: { en: 'Unlocks Transport II', uk: 'Транспортне судно II' } },

  { id: 'navy_dd_1', branch: 'navy', row: 'destroyer', rowLabel: { en: 'Destroyer', uk: 'Есмінці' }, tier: 'I', name: { en: 'Destroyer I', uk: 'Есмінець I' }, cost: 55000, days: 28, col: 0, requires: 'navy_tr_1', iconKey: 'destroyer', effect: { en: 'Unlocks Destroyer I', uk: 'Відкриває Есмінець I' } },
  { id: 'navy_dd_2', branch: 'navy', row: 'destroyer', rowLabel: { en: 'Destroyer', uk: 'Есмінці' }, tier: 'II', name: { en: 'Destroyer II', uk: 'Есмінець II' }, cost: 75000, days: 36, col: 1, requires: 'navy_dd_1', iconKey: 'destroyer', effect: { en: 'Unlocks Destroyer II', uk: 'Відкриває Есмінець II' } },

  { id: 'navy_sub_1', branch: 'navy', row: 'submarine', rowLabel: { en: 'Submarine', uk: 'Підводні човни' }, tier: 'I', name: { en: 'Submarine I', uk: 'Субмарина I' }, cost: 60000, days: 30, col: 0, requires: 'navy_tr_1', iconKey: 'sub', effect: { en: 'Unlocks Submarine I', uk: 'Відкриває Субмарину I' } },
  { id: 'navy_sub_2', branch: 'navy', row: 'submarine', rowLabel: { en: 'Submarine', uk: 'Підводні човни' }, tier: 'II', name: { en: 'Submarine II', uk: 'Субмарина II' }, cost: 85000, days: 38, col: 1, requires: 'navy_sub_1', iconKey: 'sub', effect: { en: 'Unlocks Submarine II', uk: 'Відкриває Субмарину II' } },
  { id: 'navy_sub_n', branch: 'navy', row: 'submarine', rowLabel: { en: 'Submarine', uk: 'Підводні човни' }, tier: 'Nuke', name: { en: 'Nuclear Sub', uk: 'Атомна субмарина' }, cost: 150000, days: 55, col: 2, requires: 'navy_sub_2', iconKey: 'sub', effect: { en: 'Strategic Deterrent', uk: 'Стратегічний човен' } },

  { id: 'navy_bb_1', branch: 'navy', row: 'battleship', rowLabel: { en: 'Battleship', uk: 'Лінкори' }, tier: 'I', name: { en: 'Battleship I', uk: 'Лінкор I' }, cost: 80000, days: 36, col: 0, requires: 'navy_tr_1', iconKey: 'battleship', effect: { en: 'Unlocks Battleship I', uk: 'Відкриває Лінкор I' } },
  { id: 'navy_bb_2', branch: 'navy', row: 'battleship', rowLabel: { en: 'Battleship', uk: 'Лінкори' }, tier: 'II', name: { en: 'Battleship II', uk: 'Лінкор II' }, cost: 110000, days: 46, col: 1, requires: 'navy_bb_1', iconKey: 'battleship', effect: { en: 'Unlocks Battleship II', uk: 'Відкриває Лінкор II' } },

  { id: 'navy_cv_1', branch: 'navy', row: 'carrier', rowLabel: { en: 'Carrier', uk: 'Авіаносці' }, tier: 'I', name: { en: 'Carrier I', uk: 'Авіаносець I' }, cost: 120000, days: 48, col: 1, requires: 'navy_bb_2', iconKey: 'carrier', effect: { en: 'Unlocks Carrier I', uk: 'Відкриває Авіаносець I' } },
  { id: 'navy_cv_n', branch: 'navy', row: 'carrier', rowLabel: { en: 'Carrier', uk: 'Авіаносці' }, tier: 'Nuke', name: { en: 'Nuclear Carrier', uk: 'Атомний авіаносець' }, cost: 150000, days: 58, col: 2, requires: 'navy_cv_1', iconKey: 'carrier', effect: { en: 'Global Air Projection', uk: 'Атомний авіаносець' } },

  // AIR FORCE (18) — FIXED: Missiles I now requires Anti-Air II ('air_aa_2')!
  { id: 'air_field_1', branch: 'airforce', row: 'airfield', rowLabel: { en: 'Airfield', uk: 'Аеродром' }, tier: 'I', name: { en: 'Airfield I', uk: 'Аеродром I' }, cost: 40000, days: 22, col: 0, iconKey: 'airfield', effect: { en: 'Airport Cap +3 (to 6/9)', uk: 'Стеля аеропорту +3 (до 6/9)' } },
  { id: 'air_field_2', branch: 'airforce', row: 'airfield', rowLabel: { en: 'Airfield', uk: 'Аеродром' }, tier: 'II', name: { en: 'Airfield II', uk: 'Аеродром II' }, cost: 60000, days: 30, col: 1, requires: 'air_field_1', iconKey: 'airfield', effect: { en: 'Airport Cap +3 (to 9/9)', uk: 'Стеля аеропорту +3 (до 9/9)' } },
  { id: 'air_field_3', branch: 'airforce', row: 'airfield', rowLabel: { en: 'Airfield', uk: 'Аеродром' }, tier: 'III', name: { en: 'Airfield III', uk: 'Аеродром III' }, cost: 80000, days: 38, col: 2, requires: 'air_field_2', iconKey: 'airfield', effect: { en: 'Max Airport Tier (9/9)', uk: 'Макс. рівень аеропорту (9/9)' } },

  { id: 'air_fgt_1', branch: 'airforce', row: 'fighter', rowLabel: { en: 'Fighter', uk: 'Винищувач' }, tier: 'I', name: { en: 'Fighter I', uk: 'Винищувач I' }, cost: 25000, days: 20, col: 0, iconKey: 'fighter', effect: { en: 'Unlocks Fighter I', uk: 'Відкриває Винищувач I' } },
  { id: 'air_fgt_2', branch: 'airforce', row: 'fighter', rowLabel: { en: 'Fighter', uk: 'Винищувач' }, tier: 'II', name: { en: 'Fighter II', uk: 'Винищувач II' }, cost: 35000, days: 26, col: 1, requires: 'air_fgt_1', iconKey: 'fighter', effect: { en: 'Unlocks Jet Fighter', uk: 'Реактивний винищувач' } },

  { id: 'air_cas_1', branch: 'airforce', row: 'cas', rowLabel: { en: 'CAS', uk: 'Штурмовик' }, tier: 'I', name: { en: 'CAS I', uk: 'Штурмовик I' }, cost: 30000, days: 22, col: 0, iconKey: 'cas', effect: { en: 'Unlocks CAS I', uk: 'Відкриває Штурмовик I' } },
  { id: 'air_cas_2', branch: 'airforce', row: 'cas', rowLabel: { en: 'CAS', uk: 'Штурмовик' }, tier: 'II', name: { en: 'CAS II', uk: 'Штурмовик II' }, cost: 40000, days: 28, col: 1, requires: 'air_cas_1', iconKey: 'cas', effect: { en: 'Unlocks CAS II', uk: 'Відкриває Штурмовик II' } },

  { id: 'air_bmb_1', branch: 'airforce', row: 'bomber', rowLabel: { en: 'Bomber', uk: 'Бомбардув.' }, tier: 'I', name: { en: 'Bomber I', uk: 'Бомбардув. I' }, cost: 50000, days: 28, col: 0, iconKey: 'bomber', effect: { en: 'Unlocks Bomber I', uk: 'Відкриває Бомбардув. I' } },
  { id: 'air_bmb_2', branch: 'airforce', row: 'bomber', rowLabel: { en: 'Bomber', uk: 'Бомбардув.' }, tier: 'II', name: { en: 'Bomber II', uk: 'Бомбардув. II' }, cost: 60000, days: 34, col: 1, requires: 'air_bmb_1', iconKey: 'bomber', effect: { en: 'Unlocks Heavy Bomber', uk: 'Важкий бомбардувальник' } },

  { id: 'air_nuc_1', branch: 'airforce', row: 'nuclear', rowLabel: { en: 'Nuclear', uk: 'Ядерна' }, tier: 'I', name: { en: 'Uranium Mining', uk: 'Видобуток урану' }, cost: 160000, days: 58, col: 0, iconKey: 'nuclear', effect: { en: 'Stage 1 Nuclear (Hegemon)', uk: 'Етап 1 (тільки імперії)' } },
  { id: 'air_nuc_2', branch: 'airforce', row: 'nuclear', rowLabel: { en: 'Nuclear', uk: 'Ядерна' }, tier: 'II', name: { en: 'Enrichment', uk: 'Збагачення' }, cost: 240000, days: 70, col: 1, requires: 'air_nuc_1', iconKey: 'nuclear', effect: { en: 'Stage 2 Nuclear', uk: 'Етап 2 програми' } },
  { id: 'air_nuc_3', branch: 'airforce', row: 'nuclear', rowLabel: { en: 'Nuclear', uk: 'Ядерна' }, tier: 'III', name: { en: 'Warhead Program', uk: 'Боєголовки' }, cost: 340000, days: 85, col: 2, requires: 'air_nuc_2', iconKey: 'nuclear', effect: { en: 'Strategic Deterrent', uk: 'Ядерне стримування' } },

  { id: 'air_aa_1', branch: 'airforce', row: 'aa', rowLabel: { en: 'Anti-Air', uk: 'ППО' }, tier: 'I', name: { en: 'Anti-Air I', uk: 'ППО I' }, cost: 45000, days: 24, col: 0, iconKey: 'aa', effect: { en: '+15% Air Defense', uk: '+15% Захист неба' } },
  { id: 'air_aa_2', branch: 'airforce', row: 'aa', rowLabel: { en: 'Anti-Air', uk: 'ППО' }, tier: 'II', name: { en: 'Anti-Air II', uk: 'ППО II' }, cost: 65000, days: 32, col: 1, requires: 'air_aa_1', iconKey: 'aa', effect: { en: '+25% Sky Def · Unlocks Missiles I', uk: '+25% ППО · Відкриває Ракети I' } },
  { id: 'air_aa_3', branch: 'airforce', row: 'aa', rowLabel: { en: 'Anti-Air', uk: 'ППО' }, tier: 'III', name: { en: 'SAM Systems', uk: 'ЗРК III' }, cost: 85000, days: 40, col: 2, requires: 'air_aa_2', iconKey: 'aa', effect: { en: '+40% Air Defense', uk: '+40% Захист неба' } },

  { id: 'air_msl_1', branch: 'airforce', row: 'missiles', rowLabel: { en: 'Missiles', uk: 'Ракети' }, tier: 'I', name: { en: 'Missiles I', uk: 'Ракети I' }, cost: 75000, days: 34, col: 1, requires: 'air_aa_2', iconKey: 'missile', effect: { en: 'From Anti-Air II · Unlocks Silo 1', uk: 'Від ППО II · Шахта 1' } },
  { id: 'air_msl_2', branch: 'airforce', row: 'missiles', rowLabel: { en: 'Missiles', uk: 'Ракети' }, tier: 'II', name: { en: 'Missiles II', uk: 'Ракети II' }, cost: 100000, days: 44, col: 2, requires: 'air_msl_1', iconKey: 'missile', effect: { en: 'Unlocks Silo 2', uk: 'Відкриває Шахту 2' } },
  { id: 'air_msl_3', branch: 'airforce', row: 'missiles', rowLabel: { en: 'Missiles', uk: 'Ракети' }, tier: 'III', name: { en: 'Missiles III', uk: 'Ракети III' }, cost: 125000, days: 52, col: 3, requires: 'air_msl_2', iconKey: 'missile', effect: { en: 'Unlocks Silo 3', uk: 'Відкриває Шахту 3' } },

  // Drones Infrastructure (2 rows × 3 tiers)
  { id: 'air_dws_1', branch: 'airforce', row: 'drone_workshop', rowLabel: { en: 'Drone Workshops', uk: 'Цехи дронів' }, tier: 'I', name: { en: 'Drone Workshop I', uk: 'Цех дронів I' }, cost: 30000, days: 18, col: 0, iconKey: 'drone', effect: { en: 'Unlocks Workshop Lv.1 (min 5 factories)', uk: 'Відкриває Цех дронів I (від 5 заводів)' } },
  { id: 'air_dws_2', branch: 'airforce', row: 'drone_workshop', rowLabel: { en: 'Drone Workshops', uk: 'Цехи дронів' }, tier: 'II', name: { en: 'Drone Workshop II', uk: 'Цех дронів II' }, cost: 52000, days: 26, col: 1, requires: 'air_dws_1', iconKey: 'drone', effect: { en: 'Workshop Lv.2 · ×1.65 speed', uk: 'Цех II · ×1.65 швидкість збірки' } },
  { id: 'air_dws_3', branch: 'airforce', row: 'drone_workshop', rowLabel: { en: 'Drone Workshops', uk: 'Цехи дронів' }, tier: 'III', name: { en: 'Drone Workshop III', uk: 'Цех дронів III' }, cost: 78000, days: 34, col: 2, requires: 'air_dws_2', iconKey: 'drone', effect: { en: 'Workshop Lv.3 · ×2.4 speed', uk: 'Цех III · ×2.4 швидкість збірки' } },

  { id: 'air_dln_1', branch: 'airforce', row: 'drone_launcher', rowLabel: { en: 'Drone Launchers', uk: 'Пускові установки' }, tier: 'I', name: { en: 'Launcher I', uk: 'Пускова установка I' }, cost: 28000, days: 18, col: 0, iconKey: 'launcher', effect: { en: 'Unlocks Launcher I · 140 km · 8 drones', uk: 'Відкриває Установку I · 140 км · 8 дронів' } },
  { id: 'air_dln_2', branch: 'airforce', row: 'drone_launcher', rowLabel: { en: 'Drone Launchers', uk: 'Пускові установки' }, tier: 'II', name: { en: 'Launcher II', uk: 'Пускова установка II' }, cost: 48000, days: 25, col: 1, requires: 'air_dln_1', iconKey: 'launcher', effect: { en: 'Launcher II · 240 km · 16 drones', uk: 'Установка II · 240 км · 16 дронів' } },
  { id: 'air_dln_3', branch: 'airforce', row: 'drone_launcher', rowLabel: { en: 'Drone Launchers', uk: 'Пускові установки' }, tier: 'III', name: { en: 'Launcher III', uk: 'Пускова установка III' }, cost: 72000, days: 33, col: 2, requires: 'air_dln_2', iconKey: 'launcher', effect: { en: 'Launcher III · 360 km · 28 drones', uk: 'Установка III · 360 км · 28 дронів' } },

  // Drones (3 rows × 3 tiers = 9 realistic 2026 models, placed below Launchers; hidden HP/dmg never shown)
  { id: 'air_fpv_1', branch: 'airforce', row: 'drone_fpv', rowLabel: { en: 'FPV Drones', uk: 'FPV-дрони' }, tier: 'I', name: { en: 'FPV Strike I', uk: 'FPV-дрон I' }, cost: 24000, days: 16, col: 0, requires: 'air_dws_1', iconKey: 'drone', effect: { en: 'Unlocks FPV I · clear-sky attack buff', uk: 'Відкриває FPV I · баф атаки (чисте небо)' } },
  { id: 'air_fpv_2', branch: 'airforce', row: 'drone_fpv', rowLabel: { en: 'FPV Drones', uk: 'FPV-дрони' }, tier: 'II', name: { en: 'FPV Thermal II', uk: 'FPV-дрон II' }, cost: 42000, days: 24, col: 1, requires: 'air_fpv_1', iconKey: 'drone', effect: { en: 'Thermal night strike · stronger buff', uk: 'Тепловізор · сильніший баф армії' } },
  { id: 'air_fpv_3', branch: 'airforce', row: 'drone_fpv', rowLabel: { en: 'FPV Drones', uk: 'FPV-дрони' }, tier: 'III', name: { en: 'FPV Fiber III', uk: 'FPV-дрон III' }, cost: 64000, days: 30, col: 2, requires: 'air_fpv_2', iconKey: 'drone', effect: { en: 'Fiber-optic · EW-resistant strike', uk: 'Оптоволокно · стійкий до РЕБ' } },

  { id: 'air_int_1', branch: 'airforce', row: 'drone_interceptor', rowLabel: { en: 'Interceptors', uk: 'Перехоплювачі' }, tier: 'I', name: { en: 'Interceptor I', uk: 'Перехоплювач I' }, cost: 26000, days: 17, col: 0, requires: 'air_dws_1', iconKey: 'drone', effect: { en: 'Unlocks Interceptor I · AA vs FPV', uk: 'Відкриває Перехоплювач I · ППО проти FPV' } },
  { id: 'air_int_2', branch: 'airforce', row: 'drone_interceptor', rowLabel: { en: 'Interceptors', uk: 'Перехоплювачі' }, tier: 'II', name: { en: 'Interceptor II', uk: 'Перехоплювач II' }, cost: 45000, days: 25, col: 1, requires: 'air_int_1', iconKey: 'drone', effect: { en: 'High-speed dart AA interceptor', uk: 'Швидкісний зенітний дрон' } },
  { id: 'air_int_3', branch: 'airforce', row: 'drone_interceptor', rowLabel: { en: 'Interceptors', uk: 'Перехоплювачі' }, tier: 'III', name: { en: 'Interceptor III', uk: 'Перехоплювач III' }, cost: 68000, days: 32, col: 2, requires: 'air_int_2', iconKey: 'drone', effect: { en: 'Radar-guided heavy AA interceptor', uk: 'Важкий радарний перехоплювач' } },

  { id: 'air_ewb_1', branch: 'airforce', row: 'drone_bomber', rowLabel: { en: 'Heavy EW', uk: 'Важкі бомбери' }, tier: 'I', name: { en: 'Heavy Bomber I', uk: 'Важкий бомбер I' }, cost: 34000, days: 20, col: 0, requires: 'air_dws_1', iconKey: 'drone', effect: { en: 'Unlocks Heavy Bomber I · +10% def & recon', uk: 'Відкриває Важкий бомбер I · +10% зах.' } },
  { id: 'air_ewb_2', branch: 'airforce', row: 'drone_bomber', rowLabel: { en: 'Heavy EW', uk: 'Важкі бомбери' }, tier: 'II', name: { en: 'EW Bomber II', uk: 'РЕБ-бомбер II' }, cost: 56000, days: 28, col: 1, requires: 'air_ewb_1', iconKey: 'drone', effect: { en: 'Armored octocopter with EW jammer', uk: 'Октокоптер із модулем РЕБ' } },
  { id: 'air_ewb_3', branch: 'airforce', row: 'drone_bomber', rowLabel: { en: 'Heavy EW', uk: 'Важкі бомбери' }, tier: 'III', name: { en: 'EW Wing III', uk: 'РЕБ-бомбер III' }, cost: 82000, days: 36, col: 2, requires: 'air_ewb_2', iconKey: 'drone', effect: { en: 'Directional EW dome · counters AA', uk: 'Купол РЕБ · глушить перехоплювачі' } },
];

export type NavalClass = 'transport' | 'destroyer' | 'submarine' | 'battleship' | 'carrier';

export interface ShipProjectSpec {
  id: string;
  navalClass: NavalClass;
  name: { en: string; uk: string };
  cost: number;
  days: number;
  upkeep: number;
  power: number;
  divisionCapacity: number;
  canShoreBombard: boolean;
  strongAgainst: NavalClass | null;
  weakAgainst: NavalClass | null;
  role: { en: string; uk: string };
}

export const NAVAL_CLASS_LABELS: Record<NavalClass, { en: string; uk: string; shortUk: string; shortEn: string; color: string }> = {
  transport: { en: 'Transport', uk: 'Транспорт', shortUk: 'Тр.', shortEn: 'TR', color: '#cbd5e1' },
  destroyer: { en: 'Destroyer', uk: 'Есмінець', shortUk: 'Есм.', shortEn: 'DD', color: '#60a5fa' },
  submarine: { en: 'Submarine', uk: 'Субмарина', shortUk: 'Суб.', shortEn: 'SS', color: '#a78bfa' },
  battleship: { en: 'Battleship', uk: 'Лінкор', shortUk: 'Лінк.', shortEn: 'BB', color: '#f59e0b' },
  carrier: { en: 'Carrier', uk: 'Авіаносець', shortUk: 'Авіан.', shortEn: 'CV', color: '#34d399' },
};

// Closed counter triangle: Destroyer > Submarine > Battleship > Destroyer
// Transport carries divisions only and relies on Destroyer escorts for safe delivery.
// Battleship holds 1 division and can bombard an adjacent coastal tile after landing.
export const SHIP_PROJECTS: ShipProjectSpec[] = [
  {
    id: 'navy_tr_1',
    navalClass: 'transport',
    name: { en: 'Transport Ship I', uk: 'Транспортне судно I' },
    cost: 12000,
    days: 25,
    upkeep: 30,
    power: 1,
    divisionCapacity: 1,
    canShoreBombard: false,
    strongAgainst: null,
    weakAgainst: 'destroyer',
    role: { en: 'Carries 1 div · Needs DD escort', uk: 'Перевозить 1 див. · Потребує ескорт Есм.' },
  },
  {
    id: 'navy_tr_2',
    navalClass: 'transport',
    name: { en: 'Transport Ship II', uk: 'Транспортне судно II' },
    cost: 18000,
    days: 32,
    upkeep: 45,
    power: 1.5,
    divisionCapacity: 2,
    canShoreBombard: false,
    strongAgainst: null,
    weakAgainst: 'destroyer',
    role: { en: 'Carries 2 div · Needs DD escort', uk: 'Перевозить 2 див. · Потребує ескорт Есм.' },
  },
  {
    id: 'navy_dd_1',
    navalClass: 'destroyer',
    name: { en: 'Destroyer I', uk: 'Есмінець I' },
    cost: 28000,
    days: 40,
    upkeep: 85,
    power: 12,
    divisionCapacity: 0,
    canShoreBombard: false,
    strongAgainst: 'submarine',
    weakAgainst: 'battleship',
    role: { en: 'Escorts transports · Beats Subs', uk: 'Ескорт транспортів · Сильний vs Суб.' },
  },
  {
    id: 'navy_dd_2',
    navalClass: 'destroyer',
    name: { en: 'Destroyer II', uk: 'Есмінець II' },
    cost: 42000,
    days: 50,
    upkeep: 120,
    power: 18,
    divisionCapacity: 0,
    canShoreBombard: false,
    strongAgainst: 'submarine',
    weakAgainst: 'battleship',
    role: { en: 'Heavy escort · Beats Subs', uk: 'Важкий ескорт · Сильний vs Суб.' },
  },
  {
    id: 'navy_sub_1',
    navalClass: 'submarine',
    name: { en: 'Submarine I', uk: 'Субмарина I' },
    cost: 34000,
    days: 45,
    upkeep: 100,
    power: 16,
    divisionCapacity: 0,
    canShoreBombard: false,
    strongAgainst: 'battleship',
    weakAgainst: 'destroyer',
    role: { en: 'Stealth hunter · Beats Battleships', uk: 'Торпедний мисливець · Сильна vs Лінк.' },
  },
  {
    id: 'navy_bb_1',
    navalClass: 'battleship',
    name: { en: 'Battleship I', uk: 'Лінкор I' },
    cost: 65000,
    days: 60,
    upkeep: 190,
    power: 28,
    divisionCapacity: 1,
    canShoreBombard: true,
    strongAgainst: 'destroyer',
    weakAgainst: 'submarine',
    role: { en: '1 div + Shore Fire · Beats DD', uk: '1 див. + обстріл берега · Сильний vs Есм.' },
  },
  {
    id: 'navy_cv_1',
    navalClass: 'carrier',
    name: { en: 'Carrier I', uk: 'Авіаносець I' },
    cost: 95000,
    days: 75,
    upkeep: 280,
    power: 36,
    divisionCapacity: 0,
    canShoreBombard: true,
    strongAgainst: null,
    weakAgainst: 'submarine',
    role: { en: 'Fleet air cover · Shore strikes', uk: 'Палубна авіація · Удари по берегу' },
  },
];

export function getNavalCounterMultiplier(attacker: NavalClass, defender: NavalClass): number {
  // Strict Rock-Paper-Scissors: Destroyer > Submarine > Battleship > Destroyer
  if (attacker === 'destroyer' && defender === 'submarine') return 2.1;
  if (attacker === 'submarine' && defender === 'battleship') return 2.1;
  if (attacker === 'battleship' && defender === 'destroyer') return 2.1;

  if (attacker === 'submarine' && defender === 'destroyer') return 0.48;
  if (attacker === 'battleship' && defender === 'submarine') return 0.48;
  if (attacker === 'destroyer' && defender === 'battleship') return 0.48;

  if (attacker === 'transport') return 0.15;
  if (defender === 'transport') {
    if (attacker === 'submarine') return 2.6;
    if (attacker === 'destroyer' || attacker === 'battleship') return 2.0;
  }

  return 1.0;
}

export interface NavalFleetSummary {
  counts: Record<NavalClass, number>;
  transportCapacity: number;
  escortSafetyPct: number;
  shoreBombardShips: number;
  totalPower: number;
}

export function getFleetSummary(dockedShips: Array<{ id: string; count: number }>): NavalFleetSummary {
  const counts: Record<NavalClass, number> = {
    transport: 0,
    destroyer: 0,
    submarine: 0,
    battleship: 0,
    carrier: 0,
  };
  let transportCapacity = 0;
  let shoreBombardShips = 0;
  let totalPower = 0;

  for (const s of dockedShips) {
    const spec = SHIP_PROJECTS.find((p) => p.id === s.id);
    if (!spec) continue;
    counts[spec.navalClass] += s.count;
    transportCapacity += spec.divisionCapacity * s.count;
    if (spec.canShoreBombard) shoreBombardShips += s.count;
    totalPower += spec.power * s.count;
  }

  // Safe transport delivery requires at least 1 Destroyer escort per Transport ship
  const escortSafetyPct =
    counts.transport === 0
      ? counts.destroyer > 0
        ? 100
        : 0
      : Math.min(100, Math.round((counts.destroyer / counts.transport) * 100));

  return { counts, transportCapacity, escortSafetyPct, shoreBombardShips, totalPower };
}

export function simulateNavalEngagement(
  attackerClass: NavalClass,
  defenderClass: NavalClass,
  attackerCount = 1,
  defenderCount = 1
): {
  winner: 'attacker' | 'defender' | 'draw';
  attackerScore: number;
  defenderScore: number;
  multiplier: number;
} {
  const getBasePower = (cls: NavalClass) => {
    const spec = SHIP_PROJECTS.find((p) => p.navalClass === cls);
    return spec ? spec.power : 10;
  };
  const atkMult = getNavalCounterMultiplier(attackerClass, defenderClass);
  const defMult = getNavalCounterMultiplier(defenderClass, attackerClass);
  const attackerScore = Math.round(getBasePower(attackerClass) * Math.max(1, attackerCount) * atkMult);
  const defenderScore = Math.round(getBasePower(defenderClass) * Math.max(1, defenderCount) * defMult);

  const winner =
    attackerScore > defenderScore
      ? 'attacker'
      : defenderScore > attackerScore
        ? 'defender'
        : 'draw';

  return { winner, attackerScore, defenderScore, multiplier: atkMult };
}

export const AIRCRAFT_PROJECTS = [
  { id: 'air_fgt_1', aircraftClass: 'fighter' as const, tier: 1 as const, name: { en: 'Fighter I', uk: 'Винищувач I' }, cost: 8500, cap: 1 },
  { id: 'air_fgt_2', aircraftClass: 'fighter' as const, tier: 2 as const, name: { en: 'Fighter II', uk: 'Винищувач II' }, cost: 14500, cap: 1 },
  { id: 'air_cas_1', aircraftClass: 'cas' as const, tier: 1 as const, name: { en: 'CAS I', uk: 'Штурмовик I' }, cost: 10500, cap: 1 },
  { id: 'air_cas_2', aircraftClass: 'cas' as const, tier: 2 as const, name: { en: 'CAS II', uk: 'Штурмовик II' }, cost: 16500, cap: 1 },
  { id: 'air_bmb_1', aircraftClass: 'bomber' as const, tier: 1 as const, name: { en: 'Bomber I', uk: 'Бомбардувальник I' }, cost: 19500, cap: 1 },
  { id: 'air_bmb_2', aircraftClass: 'bomber' as const, tier: 2 as const, name: { en: 'Bomber II', uk: 'Бомбардувальник II' }, cost: 28000, cap: 1 },
];

export const FOCUS_TREE = FOCUS_TREES_BY_IDEOLOGY.democracy;

export const FORMABLES: FormableNation[] = [
  {
    id: 'form_baltic',
    title: { en: 'Baltic Federation', uk: 'Балтійська федерація' },
    region: { en: 'Estonia, Latvia, Lithuania', uk: 'Естонія, Латвія, Литва' },
    requiredCount: 3,
    reward: { en: '+120 PP · +10 Stability', uk: '+120 ПВ · +10 Стабільність' },
  },
  {
    id: 'form_intermarium',
    title: { en: 'Intermarium Union', uk: 'Міжмор’я' },
    region: { en: 'Poland, Ukraine, Baltics', uk: 'Польща, Україна, Балтія' },
    requiredCount: 5,
    reward: { en: '+200 PP · +15% Taxes', uk: '+200 ПВ · +15% Податки' },
  },
  {
    id: 'form_balkan',
    title: { en: 'Balkan Commonwealth', uk: 'Балканська співдружність' },
    region: { en: 'Albania, Greece, Balkans', uk: 'Албанія, Греція, Балкани' },
    requiredCount: 6,
    reward: { en: '+160 PP · +15% Taxes', uk: '+160 ПВ · +15% Податки' },
  },
  {
    id: 'form_nordic',
    title: { en: 'Nordic Council Union', uk: 'Північний союз' },
    region: { en: 'Norway, Sweden, Finland, Denmark', uk: 'Норвегія, Швеція, Фінляндія, Данія' },
    requiredCount: 4,
    reward: { en: '+150 PP · +15% Research', uk: '+150 ПВ · +15% Досліджень' },
  },
];
