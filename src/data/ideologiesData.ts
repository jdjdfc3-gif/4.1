import type { CountryData } from '../map/provinceGenerator';
import type {
  ActiveWar,
  CountryEconomyState,
  FocusNode,
  IdeologyId,
  PolicyItem,
} from './strategyData';

export const ALL_IDEOLOGY_IDS: IdeologyId[] = [
  'democracy',
  'communism',
  'nationalism',
  'monarchism',
  'authoritarianism',
  'theocracy',
  'militarism',
  'corporatism',
];

export const IDEOLOGY_LABELS: Record<IdeologyId, { en: string; uk: string }> = {
  democracy: { en: 'Democracy', uk: 'Демократія' },
  communism: { en: 'Socialism', uk: 'Соціалізм' },
  nationalism: { en: 'Nationalism', uk: 'Націоналізм' },
  monarchism: { en: 'Monarchism', uk: 'Монархізм' },
  authoritarianism: { en: 'Authoritarianism', uk: 'Авторитаризм' },
  theocracy: { en: 'Theocracy', uk: 'Теократія' },
  militarism: { en: 'Militarism', uk: 'Мілітаризм' },
  corporatism: { en: 'Corporatism', uk: 'Корпоратизм' },
};

/**
 * Real-world baseline ideologies for nations across the globe (China = communism,
 * Russia/Belarus/Turkmenistan = authoritarianism, Iran/Vatican/Afghanistan = theocracy,
 * Gulf states/Jordan/Morocco = monarchism, Myanmar/Sahel juntas = militarism,
 * Singapore/Luxembourg/Monaco = corporatism, etc.).
 */
export const COUNTRY_IDEOLOGY_MAP: Record<string, IdeologyId> = {
  // Communism / Socialism
  CN: 'communism',
  KP: 'communism',
  VN: 'communism',
  CU: 'communism',
  LA: 'communism',
  // Theocracy
  IR: 'theocracy',
  AF: 'theocracy',
  VA: 'theocracy',
  // Authoritarianism
  RU: 'authoritarianism',
  BY: 'authoritarianism',
  KZ: 'authoritarianism',
  UZ: 'authoritarianism',
  TJ: 'authoritarianism',
  TM: 'authoritarianism',
  AZ: 'authoritarianism',
  EG: 'authoritarianism',
  SY: 'authoritarianism',
  VE: 'authoritarianism',
  NI: 'authoritarianism',
  SD: 'authoritarianism',
  SS: 'authoritarianism',
  TD: 'authoritarianism',
  CF: 'authoritarianism',
  CG: 'authoritarianism',
  CD: 'authoritarianism',
  CM: 'authoritarianism',
  GQ: 'authoritarianism',
  ER: 'authoritarianism',
  RW: 'authoritarianism',
  BI: 'authoritarianism',
  UG: 'authoritarianism',
  ZW: 'authoritarianism',
  DZ: 'authoritarianism',
  KH: 'authoritarianism',
  KG: 'authoritarianism',
  ET: 'authoritarianism',
  GA: 'authoritarianism',
  DJ: 'authoritarianism',
  SO: 'authoritarianism',
  IQ: 'authoritarianism',
  // Monarchism (absolute & executive monarchies)
  SA: 'monarchism',
  AE: 'monarchism',
  QA: 'monarchism',
  KW: 'monarchism',
  BH: 'monarchism',
  OM: 'monarchism',
  JO: 'monarchism',
  MA: 'monarchism',
  BN: 'monarchism',
  SZ: 'monarchism',
  BT: 'monarchism',
  TH: 'monarchism',
  LS: 'monarchism',
  // Militarism (military-led / junta regimes)
  MM: 'militarism',
  ML: 'militarism',
  BF: 'militarism',
  NE: 'militarism',
  GN: 'militarism',
  PK: 'militarism',
  LY: 'militarism',
  YE: 'militarism',
  // Corporatism (finance / trade hub city-states & economic models)
  SG: 'corporatism',
  MC: 'corporatism',
  LU: 'corporatism',
  LI: 'corporatism',
  CH: 'corporatism',
  // Nationalism
  HU: 'nationalism',
  RS: 'nationalism',
  TR: 'nationalism',
  IL: 'nationalism',
};

export function getCountryIdeology(code: string): IdeologyId {
  return COUNTRY_IDEOLOGY_MAP[code.toUpperCase()] ?? 'democracy';
}

export interface IdeologyBuff {
  summary: { en: string; uk: string };
  taxBonusPct: number;
  researchSpeedPct: number;
  factoryProdPct: number;
  dailyPPBonus: number;
  armyAttackPct: number;
  armyDefensePct: number;
  stabilityBonus: number;
  trainSpeedPct: number;
  influenceBonus: number;
}

export const IDEOLOGY_BUFFS: Record<IdeologyId, IdeologyBuff> = {
  democracy: {
    summary: {
      en: '+12% Research · +8% Taxes · +10 Influence',
      uk: '+12% Дослідження · +8% Податки · +10 Вплив',
    },
    taxBonusPct: 8,
    researchSpeedPct: 12,
    factoryProdPct: 0,
    dailyPPBonus: 0,
    armyAttackPct: 0,
    armyDefensePct: 0,
    stabilityBonus: 5,
    trainSpeedPct: 0,
    influenceBonus: 10,
  },
  communism: {
    summary: {
      en: '+18% Factory Output · +5% Taxes · +5% Training',
      uk: '+18% Випуск заводів · +5% Податки · +5% Вишкіл',
    },
    taxBonusPct: 5,
    researchSpeedPct: 0,
    factoryProdPct: 18,
    dailyPPBonus: 0,
    armyAttackPct: 0,
    armyDefensePct: 5,
    stabilityBonus: 0,
    trainSpeedPct: 5,
    influenceBonus: 5,
  },
  nationalism: {
    summary: {
      en: '+15% Attack · +12% Defense · +10% Training',
      uk: '+15% Атака · +12% Оборона · +10% Вишкіл',
    },
    taxBonusPct: 0,
    researchSpeedPct: 0,
    factoryProdPct: 5,
    dailyPPBonus: 0,
    armyAttackPct: 15,
    armyDefensePct: 12,
    stabilityBonus: 0,
    trainSpeedPct: 10,
    influenceBonus: 0,
  },
  monarchism: {
    summary: {
      en: '+0.2 PP/d · +10 Stability · +12 Influence',
      uk: '+0.2 ПВ/день · +10 Стабільність · +12 Вплив',
    },
    taxBonusPct: 4,
    researchSpeedPct: 4,
    factoryProdPct: 0,
    dailyPPBonus: 0.2,
    armyAttackPct: 0,
    armyDefensePct: 5,
    stabilityBonus: 10,
    trainSpeedPct: 0,
    influenceBonus: 12,
  },
  authoritarianism: {
    summary: {
      en: '+0.3 PP/d · +10% Output · +10% Defense',
      uk: '+0.3 ПВ/день · +10% Випуск · +10% Оборона',
    },
    taxBonusPct: 6,
    researchSpeedPct: -2,
    factoryProdPct: 10,
    dailyPPBonus: 0.3,
    armyAttackPct: 5,
    armyDefensePct: 10,
    stabilityBonus: 8,
    trainSpeedPct: 8,
    influenceBonus: 6,
  },
  theocracy: {
    summary: {
      en: '+30 Influence · +15 Stability · +0.2 PP/d',
      uk: '+30 Вплив · +15 Стабільність · +0.2 ПВ/день',
    },
    taxBonusPct: 3,
    researchSpeedPct: 2,
    factoryProdPct: 0,
    dailyPPBonus: 0.2,
    armyAttackPct: 0,
    armyDefensePct: 14,
    stabilityBonus: 15,
    trainSpeedPct: 0,
    influenceBonus: 30,
  },
  militarism: {
    summary: {
      en: '+20% Attack · +18% Training Speed · +10% Output',
      uk: '+20% Атака · +18% Швидкість найму · +10% Випуск',
    },
    taxBonusPct: -2,
    researchSpeedPct: 0,
    factoryProdPct: 10,
    dailyPPBonus: 0,
    armyAttackPct: 20,
    armyDefensePct: 10,
    stabilityBonus: 0,
    trainSpeedPct: 18,
    influenceBonus: 4,
  },
  corporatism: {
    summary: {
      en: '+20% Taxes · +14% Output · +16 Influence',
      uk: '+20% Податки · +14% Випуск · +16 Вплив',
    },
    taxBonusPct: 20,
    researchSpeedPct: 8,
    factoryProdPct: 14,
    dailyPPBonus: 0.1,
    armyAttackPct: 0,
    armyDefensePct: 0,
    stabilityBonus: 4,
    trainSpeedPct: 0,
    influenceBonus: 16,
  },
};

export const PROTECTED_MICROSTATE_CODES = new Set([
  'VA', 'MC', 'SM', 'LI', 'AD', 'BH', 'MT', 'LU', 'SG',
]);

export function getMicrostateProtectionDays(code: string): number {
  if (code === 'VA') return 540; // 1.5 years inviolable Holy See protection
  if (code === 'SM' || code === 'LI' || code === 'MC' || code === 'AD') return 365;
  if (PROTECTED_MICROSTATE_CODES.has(code)) return 270;
  return 0;
}

export function getMicrostateInfluenceBonus(code: string): number {
  switch (code) {
    case 'VA':
      return 65; // Huge global moral & diplomatic authority!
    case 'SG':
    case 'LU':
      return 35;
    case 'MC':
      return 30;
    case 'LI':
      return 25;
    case 'SM':
    case 'AD':
    case 'MT':
    case 'BH':
      return 22;
    default:
      return 0;
  }
}

export const MAX_ACTIVE_LAWS = 2;
export const LAW_REPEAL_TRUST_PENALTY = 5;
export const MAX_FOCUS_CHOICES = 2;
export const FOCUS_DURATION_DAYS = 12;
export const CRITICAL_LAW_TRUST_THRESHOLD = 20;
export const IDEOLOGY_CHANGE_COST_MONEY = 35_000;
export const IDEOLOGY_CHANGE_COST_PP = 50;

export type PolicyCategory = 'economy' | 'military' | 'society';

export const POLICY_CATEGORY_LABELS: Record<PolicyCategory, { en: string; uk: string }> = {
  economy: { en: 'Economy', uk: 'Економіка' },
  military: { en: 'Army & Mobilization', uk: 'Армія і мобілізація' },
  society: { en: 'Society & Press', uk: 'Суспільство і преса' },
};

// 10 unified two-sided compromise law archetypes: EVERY law grants BOTH a green buff (+) and a red debuff (-).
// Laws within the same category are mutually exclusive (cannot be enabled together).
// Each ideology overrides every law's title and description with authentic ideology-specific names.
const TRADEOFF_LAWS: PolicyItem[] = [
  {
    id: 'law_labor_conscription',
    category: 'economy',
    title: { en: 'Universal Labor Conscription', uk: 'Загальна трудова повинність' },
    cost: 16,
    desc: {
      en: 'Mobilize civilian workforce to rush factories and munitions at the expense of morale and taxes.',
      uk: 'Мобілізація цивільної праці для форсованого будівництва заводів і зброї ціною довіри та податків.',
    },
    buffLabel: { en: '+25% Factory & Arms Speed', uk: '+25% будівництво заводів і зброї' },
    debuffLabel: { en: '-15% Public Trust, -10% Taxes', uk: '-15% довіра людей, -10% податки' },
    effect: { en: '+25% Prod · -15% Trust · -10% Taxes', uk: '+25% Вироб. · -15% Довіра · -10% Податки' },
    apply: { factoryProdPct: 25, trustDelta: -15, taxBonusPct: -10 },
  },
  {
    id: 'law_emergency_tax',
    category: 'economy',
    title: { en: 'Emergency War Tax', uk: 'Надзвичайний військовий податок' },
    cost: 14,
    desc: {
      en: 'Squeeze maximum revenue into the war treasury, driving severe discontent among citizens.',
      uk: 'Різке збільшення збору податків до бюджету ціною сильного невдоволення населення.',
    },
    buffLabel: { en: '+30% Tax & Budget Income', uk: '+30% збір податків і бюджет' },
    debuffLabel: { en: '-25% Public Trust', uk: '-25% довіра людей' },
    effect: { en: '+30% Taxes · -25% Trust', uk: '+30% Податки · -25% Довіра' },
    apply: { taxBonusPct: 30, trustDelta: -25 },
  },
  {
    id: 'law_industrial_subsidies',
    category: 'economy',
    title: { en: 'Industrial Modernization Act', uk: 'Програма промислової модернізації' },
    cost: 15,
    desc: {
      en: 'Direct state funds into modern assembly lines and worker incentives, easing morale while trimming net tax revenue.',
      uk: 'Пряме фінансування заводів і премій робітникам прискорює виробництво й зміцнює довіру ціною частини бюджету.',
    },
    buffLabel: { en: '+22% Factory Output, +10% Trust', uk: '+22% випуск заводів, +10% довіра' },
    debuffLabel: { en: '-15% Daily Budget Income', uk: '-15% щоденний дохід бюджету' },
    effect: { en: '+22% Prod · +10% Trust · -15% Taxes', uk: '+22% Заводи · +10% Довіра · -15% Бюджет' },
    apply: { factoryProdPct: 22, trustDelta: 10, taxBonusPct: -15 },
  },
  {
    id: 'law_trade_liberalization',
    category: 'economy',
    title: { en: 'Strategic Export Corridors', uk: 'Стратегічні експортні коридори' },
    cost: 16,
    desc: {
      en: 'Open customs and science partnerships to boost tax cash and R&D at the cost of domestic factory allocation.',
      uk: 'Зовнішні контракти й науковий обмін піднімають податки та дослідження, але послаблюють власний випуск.',
    },
    buffLabel: { en: '+18% Taxes, +15% Research', uk: '+18% податки, +15% дослідження' },
    debuffLabel: { en: '-12% Factory Output', uk: '-12% випуск заводів' },
    effect: { en: '+18% Taxes · +15% Research · -12% Prod', uk: '+18% Податки · +15% Наука · -12% Заводи' },
    apply: { taxBonusPct: 18, researchSpeedPct: 15, factoryProdPct: -12 },
  },
  {
    id: 'law_martial_law',
    category: 'military',
    title: { en: 'Martial Law & Curfew', uk: 'Воєнний стан та комендантська година' },
    cost: 18,
    desc: {
      en: 'Lock down cities and fortify frontline discipline while restricting freedoms and slowing science.',
      uk: 'Посилена дисципліна й оборона країни ціною падіння довіри громадян і сповільнення досліджень.',
    },
    buffLabel: { en: '+20% Army Defense', uk: '+20% захист армії' },
    debuffLabel: { en: '-20% Public Trust, -15% Research', uk: '-20% довіра людей, -15% дослідження' },
    effect: { en: '+20% Def · -20% Trust · -15% Research', uk: '+20% Захист · -20% Довіра · -15% Наука' },
    apply: { armyDefensePct: 20, trustDelta: -20, researchSpeedPct: -15 },
  },
  {
    id: 'law_total_mobilization',
    category: 'military',
    title: { en: 'Total Reserve Mobilization', uk: 'Тотальна мобілізація резервів' },
    cost: 18,
    desc: {
      en: 'Draft reserves rapidly into new divisions, pulling skilled hands off factory lines and straining trust.',
      uk: 'Швидке формування резервних дивізій ціною відтоку робітників із заводів і падіння довіри.',
    },
    buffLabel: { en: '+30% Division Recruitment Speed', uk: '+30% вербування і навчання дивізій' },
    debuffLabel: { en: '-20% Factory Output, -15% Trust', uk: '-20% виробництво заводів, -15% довіра' },
    effect: { en: '+30% Recruit · -20% Prod · -15% Trust', uk: '+30% Вербув. · -20% Заводи · -15% Довіра' },
    apply: { trainSpeedPct: 30, factoryProdPct: -20, trustDelta: -15 },
  },
  {
    id: 'law_professional_corps',
    category: 'military',
    title: { en: 'Professional Officer Corps', uk: 'Професійний офіцерський корпус' },
    cost: 17,
    desc: {
      en: 'Prioritize elite training, mobility, and tactical defense over rapid mass drafting and treasury savings.',
      uk: 'Ставка на швидкість, маневр і вишкіл елітних частин ціною повільнішого найму та вищих витрат.',
    },
    buffLabel: { en: '+14% Army Speed, +12% Defense', uk: '+14% швидкість армії, +12% захист' },
    debuffLabel: { en: '-15% Recruitment Speed, -10% Taxes', uk: '-15% найм дивізій, -10% бюджет' },
    effect: { en: '+14% Speed · +12% Def · -15% Recruit', uk: '+14% Швидк. · +12% Захист · -15% Найм' },
    apply: { armySpeedPct: 14, armyDefensePct: 12, trainSpeedPct: -15, taxBonusPct: -10 },
  },
  {
    id: 'law_social_guarantees',
    category: 'society',
    title: { en: 'Social Guarantees & Subsidies', uk: 'Соціальні гарантії та субсидії' },
    cost: 16,
    desc: {
      en: 'Fund welfare, price relief, and regional aid to rebuild public trust using daily treasury income.',
      uk: 'Пільги й підтримка регіонів для відновлення довіри народу ціною частини щоденного бюджету.',
    },
    buffLabel: { en: '+20% Public Trust', uk: '+20% довіра людей' },
    debuffLabel: { en: '-20% Daily Budget Income', uk: '-20% щоденний дохід бюджету' },
    effect: { en: '+20% Trust · -20% Taxes', uk: '+20% Довіра · -20% Бюджет' },
    apply: { trustDelta: 20, taxBonusPct: -20 },
  },
  {
    id: 'law_free_press',
    category: 'society',
    title: { en: 'Free Press & Open Debate', uk: 'Свобода преси та відкриті дебати' },
    cost: 16,
    desc: {
      en: 'Transparent media accelerates research and boosts trust, but lowers counter-intelligence secrecy.',
      uk: 'Відкрите суспільство прискорює науку й зміцнює довіру, але послаблює захист від шпигунства.',
    },
    buffLabel: { en: '+25% Research, +15% Public Trust', uk: '+25% дослідження, +15% довіра людей' },
    debuffLabel: { en: '-15% Spy Defense', uk: '-15% захист від шпигунства' },
    effect: { en: '+25% Research · +15% Trust · -15% Counter-Intel', uk: '+25% Наука · +15% Довіра · -15% Антишпиг.' },
    apply: { researchSpeedPct: 25, trustDelta: 15, spyDefensePct: -15 },
  },
  {
    id: 'law_state_propaganda',
    category: 'society',
    title: { en: 'State Information Bureau', uk: 'Державне інформаційне бюро' },
    cost: 15,
    desc: {
      en: 'Centralize messaging and counter-intelligence to gain political leverage, slowing open inquiry and morale.',
      uk: 'Єдиний контроль над медіа додає політичної влади й захисту від шпигунства ціною науки й довіри.',
    },
    buffLabel: { en: '+0.3 PP/d, +20% Spy Defense', uk: '+0.3 ПВ/день, +20% антишпигунство' },
    debuffLabel: { en: '-12% Research, -10% Public Trust', uk: '-12% дослідження, -10% довіра' },
    effect: { en: '+0.3 PP/d · +20% Counter-Intel · -12% Sci', uk: '+0.3 ПВ/д · +20% Антишпиг. · -12% Наука' },
    apply: { dailyPPBonus: 0.3, spyDefensePct: 20, researchSpeedPct: -12, trustDelta: -10 },
  },
];

type LawFlavorOverride = {
  title: { en: string; uk: string };
  desc: { en: string; uk: string };
};

// Ideology-authentic law names and descriptions so every regime feels unique
const IDEOLOGY_LAW_FLAVOR: Record<IdeologyId, Record<string, LawFlavorOverride>> = {
  democracy: {
    law_labor_conscription: {
      title: { en: 'Defense Production Act', uk: 'Акт про оборонне виробництво' },
      desc: {
        en: 'Parliament authorizes temporary overtime shifts in strategic plants, testing voters’ patience.',
        uk: 'Парламент дозволяє понаднормові зміни на стратегічних заводах, випробовуючи терпіння виборців.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Progressive Solidarity Levy', uk: 'Прогресивний податок солідарності' },
      desc: {
        en: 'Special wartime surtax passed after heated parliamentary hearings.',
        uk: 'Тимчасовий воєнний збір, ухвалений після запеклих парламентських дебатів.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Green Tech & Union Grants', uk: 'Гранти профспілок та індустрії' },
      desc: {
        en: 'Public grants modernize private factories and protect jobs at budget expense.',
        uk: 'Державні гранти модернізують підприємства й підтримують робочі місця ціною бюджету.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Free Trade & Summit Charter', uk: 'Хартія вільної торгівлі й самітів' },
      desc: {
        en: 'Lower tariffs and university exchanges expand tax revenue and research output.',
        uk: 'Зниження мит та університетські обміни примножують доходи й науковий потенціал.',
      },
    },
    law_martial_law: {
      title: { en: 'Constitutional Defense State', uk: 'Конституційний стан оборони' },
      desc: {
        en: 'Strictly reviewed emergency rules strengthen city defenses while limiting civic life.',
        uk: 'Тимчасові обмеження під наглядом суду зміцнюють оборону, але стримують громадську активність.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Territorial Guard Draft', uk: 'Призов територіальної оборони' },
      desc: {
        en: 'Rapidly expand citizen brigades through local draft boards across the republic.',
        uk: 'Швидке розгортання бригад громадянської оборони через місцеві комісії.',
      },
    },
    law_professional_corps: {
      title: { en: 'All-Volunteer Contract Army', uk: 'Контрактна армія стандартів союзників' },
      desc: {
        en: 'Well-paid career officers prioritize mobility, training, and modern doctrine.',
        uk: 'Високооплачувані офіцери роблять ставку на маневровість, вишкіл і сучасну доктрину.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Universal Welfare Pact', uk: 'Пакт загального добробуту' },
      desc: {
        en: 'Strong pensions, healthcare, and civic relief keep democratic approval high.',
        uk: 'Доступна медицина, субсидії та пенсії підтримують високу довіру виборців.',
      },
    },
    law_free_press: {
      title: { en: 'First Amendment Press Charter', uk: 'Закон про свободу преси й прозорість' },
      desc: {
        en: 'Independent journalism and open science thrive, though leaks aid foreign spies.',
        uk: 'Незалежні медіа й відкрита наука розквітають, хоча витоки послаблюють контррозвідку.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Strategic Communications Board', uk: 'Агентство стратегічних комунікацій' },
      desc: {
        en: 'Coordinate official briefings against disinformation, inviting criticism from watchdogs.',
        uk: 'Єдина координація держкомунікацій проти дезінформації викликає суперечки в пресі.',
      },
    },
  },
  communism: {
    law_labor_conscription: {
      title: { en: 'Shock Five-Year Plan Decree', uk: 'Декрет про ударну п’ятирічку' },
      desc: {
        en: 'State quotas drive round-the-clock factory output across every people’s combine.',
        uk: 'Централізовані норми переводять народні комбінати на цілодобову ударну роботу.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Surplus Grain & Reserve Requisition', uk: 'Надзвичайна продрозкладка' },
      desc: {
        en: 'Seize surplus output straight into the central treasury at heavy cost to morale.',
        uk: 'Вилучення надлишків до центральної скарбниці різко поповнює бюджет ціною невдоволення.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Heavy Machinery People’s Fund', uk: 'Фонд важкого машинобудування' },
      desc: {
        en: 'Channel state capital into worker housing and steel combines to lift morale and output.',
        uk: 'Інвестиції у верстати й робітничі квартали піднімають випуск заводів і бойовий дух.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'New Economic Policy Cooperatives', uk: 'Політика НЕПу та кооперативів' },
      desc: {
        en: 'Allow controlled private cooperatives and tech imports to revive state revenue.',
        uk: 'Дозвіл на кооперативи й імпорт технологій пожвавлює казну та інженерну базу.',
      },
    },
    law_martial_law: {
      title: { en: 'Committee for State Defense', uk: 'Надзвичайний комітет оборони' },
      desc: {
        en: 'Party commissars enforce iron garrison discipline inside every frontline town.',
        uk: 'Партійні комісари забезпечують залізну дисципліну в кожному прифронтовому місті.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Workers’ & Peasants’ Mass Levy', uk: 'Загальний робітничо-селянський призов' },
      desc: {
        en: 'Form mass rifle divisions straight from factory floors and collective farms.',
        uk: 'Масове формування дивізій безпосередньо із заводських цехів і колгоспів.',
      },
    },
    law_professional_corps: {
      title: { en: 'Red Command Staff Academy', uk: 'Академія командного складу' },
      desc: {
        en: 'Train disciplined operational commanders focused on deep-battle speed and defense.',
        uk: 'Підготовка досвідчених командирів із фокусом на швидкість маневру й оборону.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Free Housing & Healthcare Charter', uk: 'Безкоштовне житло і медицина' },
      desc: {
        en: 'Guarantee rations, clinics, and apartments for every worker across the union.',
        uk: 'Гарантовані квартири, лікарні та забезпечення для кожного працівника держави.',
      },
    },
    law_free_press: {
      title: { en: 'Glasnost & Workers’ Oversight', uk: 'Гласність і народний контроль' },
      desc: {
        en: 'Open criticism of ministries speeds up science and restores trust in the Party.',
        uk: 'Відкрита критика відомств прискорює науку й зміцнює довіру громадян.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Main Directorate of Agitprop', uk: 'Головне управління агітпропу' },
      desc: {
        en: 'Unify newspapers, radio, and counter-intelligence under strict ideological lines.',
        uk: 'Єдиний контроль преси, радіо та контррозвідки за чіткою ідеологічною лінією.',
      },
    },
  },
  nationalism: {
    law_labor_conscription: {
      title: { en: 'National Home-Front Pact', uk: 'Пакт національного тилу' },
      desc: {
        en: 'Call every citizen to toil for homeland factories and sovereign strength.',
        uk: 'Заклик до кожного громадянина працювати на заводи задля сили й суверенітету нації.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Homeland Defense Contribution', uk: 'Фонд оборони Батьківщини' },
      desc: {
        en: 'Compulsory patriotic levy extracts maximum funds for national armies.',
        uk: 'Обов’язковий патріотичний збір спрямовує максимум ресурсів на армію.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Autarky & Domestic Industry Act', uk: 'Автаркія та вітчизняний завод' },
      desc: {
        en: 'Replace foreign reliance with proud domestic workshops and subsidized wages.',
        uk: 'Ставка на власні заводи та гідну оплату праці замість залежності від імпорту.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Sovereign Export Syndicates', uk: 'Суверенні експортні синдикати' },
      desc: {
        en: 'Coordinate national champion exports to fund labs and treasury reserves.',
        uk: 'Національні експортні об’єднання приносять валюту на науку та резерви.',
      },
    },
    law_martial_law: {
      title: { en: 'Code of Honor & Curfew', uk: 'Кодекс честі й комендантський порядок' },
      desc: {
        en: 'Strict patriotic order hardens city defense at the price of civic debate.',
        uk: 'Суворий порядок на вулицях зміцнює оборону міст ціною свободи зібрань.',
      },
    },
    law_total_mobilization: {
      title: { en: 'All-Hands Under the Banner', uk: 'Усі сили під прапор нації' },
      desc: {
        en: 'Rapidly raise national volunteer regiments across every heartland province.',
        uk: 'Прискорений збір національних полків у всіх областях держави.',
      },
    },
    law_professional_corps: {
      title: { en: 'Elite Homeland Guard Corps', uk: 'Елітний корпус оборони держави' },
      desc: {
        en: 'Forge fiercely drilled shock brigades capable of rapid counter-strikes.',
        uk: 'Підготовка загартованих бригад для швидких контрударів і стійкої оборони.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Family & Defenders Support Law', uk: 'Підтримка родин і захисників' },
      desc: {
        en: 'Generous grants to veterans and large families cement unbreakable unity.',
        uk: 'Щедрі виплати ветеранам і багатодітним родинам зміцнюють єдність суспільства.',
      },
    },
    law_free_press: {
      title: { en: 'National Universities Forum', uk: 'Форум національних університетів' },
      desc: {
        en: 'Encourage patriotic intellectuals and open science at slight secrecy cost.',
        uk: 'Свобода дискусій в університетах прискорює інновації й піднімає довіру.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Ministry of Unity & Symbols', uk: 'Міністерство єдності й символів' },
      desc: {
        en: 'Safeguard national identity and tighten security against foreign subversion.',
        uk: 'Захист інформаційного простору й символів нації від зовнішнього впливу.',
      },
    },
  },
  monarchism: {
    law_labor_conscription: {
      title: { en: 'Royal Manufactory Charter', uk: 'Королівська хартія мануфактур' },
      desc: {
        en: 'Royal edict obligates guilds and subjects to double production for the Crown.',
        uk: 'Королівський указ зобов’язує цехи й підданих наростити випуск для Корони.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Royal War Tithe', uk: 'Коронна військова десятина' },
      desc: {
        en: 'Revive historic crown taxation across estates to rapidly fill the royal vault.',
        uk: 'Надзвичайний збір із маєтків і міст стрімко наповнює королівську скарбницю.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Patronage of Guilds & Workshops', uk: 'Патронат гільдій і майстерень' },
      desc: {
        en: 'The sovereign awards royal warrants and subsidies to boost output and loyalty.',
        uk: 'Монарх дарує привілеї та субсидії ремісничим і промисловим гільдіям.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Crown Chartered Trade Houses', uk: 'Королівські торгові доми' },
      desc: {
        en: 'Grant overseas trading patents to enrich the treasury and royal academies.',
        uk: 'Зовнішні торгові патенти примножують багатство скарбниці та академій.',
      },
    },
    law_martial_law: {
      title: { en: 'Edict for Protection of the Throne', uk: 'Указ про захист трону' },
      desc: {
        en: 'Royal bailiffs lock down towns and fortify ramparts against rebels and invaders.',
        uk: 'Королівські урядники забезпечують суворий порядок і міцну оборону столиць.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Feudal-Guard General Levy', uk: 'Великий гвардійський збір' },
      desc: {
        en: 'Summon noble houses and provincial retainers to raise regiments swiftly.',
        uk: 'Призов провінційних домів і міст дозволяє швидко розгорнути нові полки.',
      },
    },
    law_professional_corps: {
      title: { en: 'Royal Household Guard', uk: 'Королівська лейб-гвардія' },
      desc: {
        en: 'Invest treasury gold in impeccably drilled elite palace and cavalry divisions.',
        uk: 'Щедре фінансування елітної гвардії, відомої дисципліною та стійкістю.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Sovereign Benevolence Treasury', uk: 'Благодійна скарбниця монарха' },
      desc: {
        en: 'Royal hospitals, alms, and civic festivals win deep affection for the dynasty.',
        uk: 'Королівські лікарні та свята зміцнюють любов підданих до династії.',
      },
    },
    law_free_press: {
      title: { en: 'Royal Academy of Free Inquiry', uk: 'Двірцева академія вільних наук' },
      desc: {
        en: 'Enlightened royal patronage accelerates discovery while loosening court secrecy.',
        uk: 'Освічений патронат монарха відкриває двері науковцям і публічним диспутам.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Royal Herald & Court Censorship', uk: 'Двірцевий вісник і цензура' },
      desc: {
        en: 'Control proclamations and root out foreign intrigue around the palace.',
        uk: 'Єдина редакція офіційних хронік і жорсткий контроль палацової безпеки.',
      },
    },
  },
  authoritarianism: {
    law_labor_conscription: {
      title: { en: 'Vertical Labor Mobilization', uk: 'Трудова мобілізація вертикалі' },
      desc: {
        en: 'Regional governors must meet strict industrial quotas or face immediate removal.',
        uk: 'Губернатори зобов’язані виконати виробничі квоти під загрозою відставки.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Fiscal Control Directive', uk: 'Директива фіскального контролю' },
      desc: {
        en: 'Enforce centralized collection across every business and household account.',
        uk: 'Жорсткий централізований збір податків із підприємств і домогосподарств.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'State Megaproject Program', uk: 'Держпрограма мегазаводів' },
      desc: {
        en: 'Showpiece industrial complexes boost output and public pride at high cost.',
        uk: 'Показові промислові комплекси піднімають випуск і лояльність населення.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Closed-Loop Export Zones', uk: 'Спеціальні експортні зони' },
      desc: {
        en: 'Targeted tax hubs bring hard currency and dual-use research into the capital.',
        uk: 'Пільгові експортні вузли приваблюють валюту й технології подвійного призначення.',
      },
    },
    law_martial_law: {
      title: { en: 'Counter-Terrorism Regime', uk: 'Режим надзвичайного порядку' },
      desc: {
        en: 'Blanket checkpoints and curfews harden every city against external assaults.',
        uk: 'Повсюдні блокпости та комендантська година посилюють оборону кожного міста.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Accelerated Reserve Call-Up', uk: 'Прискорений призов резерву' },
      desc: {
        en: 'Digital summons rush fresh conscripts into barracks with minimal debate.',
        uk: 'Швидке оповіщення резервістів дозволяє оперативно поповнювати нові дивізії.',
      },
    },
    law_professional_corps: {
      title: { en: 'Special Security Brigades', uk: 'Спецбригади силового блоку' },
      desc: {
        en: 'Prioritize heavily funded rapid-response corps loyal directly to the leadership.',
        uk: 'Елітні мобільні з’єднання, підпорядковані безпосередньо главі держави.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Loyalty Region Welfare Package', uk: 'Соцпакети для лояльних регіонів' },
      desc: {
        en: 'Buy civic quiet with targeted subsidies, housing vouchers, and price freezes.',
        uk: 'Фіксація цін і субсидії купують суспільний спокій коштом бюджету.',
      },
    },
    law_free_press: {
      title: { en: 'Managed Expert Forums', uk: 'Керовані експертні форуми' },
      desc: {
        en: 'Permit limited technical debate so laboratories thrive and tensions ease.',
        uk: 'Дозвіл на обмежені фахові дискусії стимулює науку й знижує напругу.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Unified State Telemarathon', uk: 'Єдиний державний телемарафон' },
      desc: {
        en: 'Absolute message discipline boosts political power and internal counter-intel.',
        uk: 'Повна монополія на новини зміцнює політичну владу й захист від шпигунів.',
      },
    },
  },
  theocracy: {
    law_labor_conscription: {
      title: { en: 'Sacred Duty of Labor', uk: 'Обов’язок праці для громади' },
      desc: {
        en: 'Congregations organize collective work shifts to build workshops and defenses.',
        uk: 'Громади збирають трудові зміни для розбудови майстерень і укріплень.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Sacred Defense Tithe', uk: 'Священна десятина оборони' },
      desc: {
        en: 'Mandatory religious levy fills the treasury to safeguard the faithful.',
        uk: 'Обов’язковий духовний збір наповнює скарбницю для захисту держави.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Temple Workshop Endowments', uk: 'Фонд храмових майстерень' },
      desc: {
        en: 'Channel pious donations into artisan industry, feeding morale and production.',
        uk: 'Пожертви спрямовуються на розвиток виробництв і підтримку працівників.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Blessed Pilgrimage Commerce', uk: 'Благословенна торгівля паломників' },
      desc: {
        en: 'Open sacred routes for trade and scholarly exchange across borders.',
        uk: 'Відкриті шляхи паломництва приносять податки та обмін знаннями.',
      },
    },
    law_martial_law: {
      title: { en: 'Statute of Sacred Vigil', uk: 'Статут священної варти' },
      desc: {
        en: 'Strict temple discipline fortifies every city wall against outside threats.',
        uk: 'Сувора дисципліна громад перетворює міста на неприступні фортеці.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Volunteers of the Faith', uk: 'Добровольці віри' },
      desc: {
        en: 'Pulpit calls rapidly rally devoted defenders across every parish.',
        uk: 'Заклики проповідників швидко збирають нові загони в усіх парафіях.',
      },
    },
    law_professional_corps: {
      title: { en: 'Order of Sanctuary Wardens', uk: 'Орден вартових святинь' },
      desc: {
        en: 'Maintain a dedicated knightly order famed for discipline and defensive grit.',
        uk: 'Професійний орден захисників, відомий швидким маневром і непохитністю.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Alms, Shelters & Charity Trust', uk: 'Благодійність і притулки громади' },
      desc: {
        en: 'Feed the poor and maintain clinics to earn deep devotion across the realm.',
        uk: 'Турбота про нужденних та притулки зміцнюють глибоку довіру народу.',
      },
    },
    law_free_press: {
      title: { en: 'Scholastic & Theology Academies', uk: 'Богословські та наукові школи' },
      desc: {
        en: 'Encourage learned commentary and astronomy to accelerate national discovery.',
        uk: 'Заохочення вчених диспутів прискорює розвиток науки й освіти.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Committee of Morals & Sermons', uk: 'Комітет моралі та проповіді' },
      desc: {
        en: 'Guard spiritual unity and screen foreign visitors for heresy and espionage.',
        uk: 'Захист духовної єдності та суворий контроль за іноземними агентами.',
      },
    },
  },
  militarism: {
    law_labor_conscription: {
      title: { en: 'Military-Industrial Directive', uk: 'Воєнно-промислова директива' },
      desc: {
        en: 'General Staff runs every assembly plant on wartime shifts without pause.',
        uk: 'Генштаб переводить усі заводи на безперервний військовий графік.',
      },
    },
    law_emergency_tax: {
      title: { en: 'General Staff War Levy', uk: 'Оборонний податок Генштабу' },
      desc: {
        en: 'Direct treasury seizure guarantees uninterrupted munitions and fuel budgets.',
        uk: 'Примусове наповнення військового бюджету для безперервного постачання армії.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Fortress Factory Reserves', uk: 'Підземні заводи резерву' },
      desc: {
        en: 'Fund hardened arsenals and worker rations to sustain constant arms output.',
        uk: 'Фінансування захищених арсеналів і пайків робітників нарощує випуск зброї.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Defense Export Contracts', uk: 'Збройні експортні контракти' },
      desc: {
        en: 'Sell licensed hardware abroad to finance military laboratories and fuel.',
        uk: 'Продаж ліцензійного озброєння фінансує військові лабораторії й казну.',
      },
    },
    law_martial_law: {
      title: { en: 'Iron Garrison Administration', uk: 'Залізна влада гарнізонів' },
      desc: {
        en: 'Army commanders directly govern urban sectors, turning streets into bastions.',
        uk: 'Командири гарнізонів керують містами напряму, перетворюючи їх на бастіони.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Universal Barracks Draft', uk: 'Всезагальний призов у казарми' },
      desc: {
        en: 'Every able citizen enters rapid boot camp rotation to double recruitment pace.',
        uk: 'Кожен придатний громадянин проходить прискорений вишкіл у казармах.',
      },
    },
    law_professional_corps: {
      title: { en: 'Junta Shock-Ops Command', uk: 'Ударне командування спецоперацій' },
      desc: {
        en: 'Fund elite mechanized officers built for lightning strikes and iron defense.',
        uk: 'Елітний офіцерський склад, заточений під блискавичні операції й оборону.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Veteran Quotas & Ration Boards', uk: 'Ветеранські квоти й забезпечення' },
      desc: {
        en: 'Generous military stipends calm civilian unrest across garrison towns.',
        uk: 'Виплати родинам військових і пайки стабілізують тилові гарнізонні міста.',
      },
    },
    law_free_press: {
      title: { en: 'Engineers’ Technical Exemption', uk: 'Технічний дозвіл для інженерів' },
      desc: {
        en: 'Grant military researchers candid debate rights to unlock faster weapons R&D.',
        uk: 'Свобода фахових суперечок серед інженерів прискорює розробку озброєнь.',
      },
    },
    law_state_propaganda: {
      title: { en: 'Military Censorship & Morale', uk: 'Військова цензура та бойовий дух' },
      desc: {
        en: 'Lock down frontline dispatches to crush espionage and strengthen command authority.',
        uk: 'Суворий контроль новин із фронту ламає шпигунство й зміцнює авторитет штабу.',
      },
    },
  },
  corporatism: {
    law_labor_conscription: {
      title: { en: '24/7 Productivity Contract', uk: 'Контракт продуктивності 24/7' },
      desc: {
        en: 'Mega-syndicates run nonstop shifts to hit quarterly output targets at morale cost.',
        uk: 'Корпоративні синдикати запускають цілодобові зміни заради квартального плану.',
      },
    },
    law_emergency_tax: {
      title: { en: 'Corporate Anti-Crisis Surcharge', uk: 'Корпоративний антикризовий збір' },
      desc: {
        en: 'Mandate consumer fees and utility surcharges to swell dividend-backed reserves.',
        uk: 'Цільові збори й тарифи стрімко поповнюють державний капітал.',
      },
    },
    law_industrial_subsidies: {
      title: { en: 'Public-Private Technopark', uk: 'Державно-приватний технопарк' },
      desc: {
        en: 'Co-invest with industrial holdings to modernize plants and satisfy skilled staff.',
        uk: 'Спільні інвестиції з холдингами модернізують лінії й утримують фахівців.',
      },
    },
    law_trade_liberalization: {
      title: { en: 'Duty-Free Global Hub', uk: 'Безмитна глобальна торгова зона' },
      desc: {
        en: 'Zero tariffs attract global capital, tax fees, and cutting-edge labs.',
        uk: 'Нульові мита залучають світовий капітал, податки та дослідницькі центри.',
      },
    },
    law_martial_law: {
      title: { en: 'Private Urban Security Grid', uk: 'Приватний контур безпеки міст' },
      desc: {
        en: 'Outsource city defense and curfews to armored corporate security contractors.',
        uk: 'Охорона міст і порядок передаються озброєним приватним підрядникам.',
      },
    },
    law_total_mobilization: {
      title: { en: 'Licensed Defense Contractors', uk: 'Ліцензовані оборонні підрядники' },
      desc: {
        en: 'Hire rapid mercenary and contractor divisions straight off the open market.',
        uk: 'Масове залучення контрактних підрозділів через ліцензовані біржі праці.',
      },
    },
    law_professional_corps: {
      title: { en: 'Private Military Corporation', uk: 'Приватна військова корпорація' },
      desc: {
        en: 'Expensive, razor-sharp tactical teams optimized for speed and precision defense.',
        uk: 'Дорогі й високопрофесійні підрозділи для швидких ударів і точної оборони.',
      },
    },
    law_social_guarantees: {
      title: { en: 'Citizen Shares & Health Policies', uk: 'Соціальні акції та медполіси' },
      desc: {
        en: 'Issue dividends and corporate insurance plans to maintain enviable public trust.',
        uk: 'Дивіденди громадянам і страхова медицина тримають високий рівень довіри.',
      },
    },
    law_free_press: {
      title: { en: 'Open R&D & Business Media', uk: 'Відкриті R&D та ділові медіа' },
      desc: {
        en: 'Transparent market reporting speeds innovation while exposing trade secrets.',
        uk: 'Прозора ділова преса прискорює інновації ціною ризику промислового шпигунства.',
      },
    },
    law_state_propaganda: {
      title: { en: 'PR & Info-Security Directorate', uk: 'Служба PR та інформбезпеки' },
      desc: {
        en: 'Shape brand narratives and aggressively block corporate espionage leaks.',
        uk: 'Контроль репутації держави та жорсткий захист від корпоративного шпигунства.',
      },
    },
  },
};

function buildIdeologyPolicies(ideology: IdeologyId): PolicyItem[] {
  const overrides = IDEOLOGY_LAW_FLAVOR[ideology];
  return TRADEOFF_LAWS.map((base) => {
    const flavor = overrides[base.id];
    if (!flavor) return base;
    return {
      ...base,
      title: flavor.title,
      desc: flavor.desc,
    };
  });
}

export interface ActivePolicyModifiers {
  taxBonusPct: number;
  researchSpeedPct: number;
  factoryProdPct: number;
  dailyPPBonus: number;
  stabilityBonus: number;
  trainSpeedPct: number;
  influenceBonus: number;
  armySpeedPct: number;
  armyDefensePct: number;
  spyDefensePct: number;
}

/**
 * Pure, idempotent aggregator for enacted policy modifiers.
 * Computing modifiers from `activePolicies` prevents duplication or drift across reloads and ideology switches.
 */
export function getActivePolicyModifiers(activePolicyIds: string[]): ActivePolicyModifiers {
  const mods: ActivePolicyModifiers = {
    taxBonusPct: 0,
    researchSpeedPct: 0,
    factoryProdPct: 0,
    dailyPPBonus: 0,
    stabilityBonus: 0,
    trainSpeedPct: 0,
    influenceBonus: 0,
    armySpeedPct: 0,
    armyDefensePct: 0,
    spyDefensePct: 0,
  };
  const seen = new Set<string>();
  const usedCategories = new Set<string>();
  for (const id of activePolicyIds) {
    if (seen.has(id)) continue;
    const pol = TRADEOFF_LAWS.find((p) => p.id === id);
    if (!pol) continue;
    if (pol.category && usedCategories.has(pol.category)) continue;
    seen.add(id);
    if (pol.category) usedCategories.add(pol.category);
    mods.taxBonusPct += pol.apply.taxBonusPct ?? 0;
    mods.researchSpeedPct += pol.apply.researchSpeedPct ?? 0;
    mods.factoryProdPct += pol.apply.factoryProdPct ?? 0;
    mods.dailyPPBonus += pol.apply.dailyPPBonus ?? 0;
    mods.stabilityBonus += pol.apply.stabilityBonus ?? 0;
    mods.trainSpeedPct += pol.apply.trainSpeedPct ?? 0;
    mods.influenceBonus += pol.apply.influenceBonus ?? 0;
    mods.armySpeedPct += pol.apply.armySpeedPct ?? 0;
    mods.armyDefensePct += pol.apply.armyDefensePct ?? 0;
    mods.spyDefensePct += pol.apply.spyDefensePct ?? 0;
  }
  return mods;
}

/** Returns the active conflicting law from the same category, if any (localized to ideology when provided). */
export function findConflictingActivePolicy(
  activePolicyIds: string[],
  candidate: PolicyItem,
  ideology?: IdeologyId
): PolicyItem | null {
  if (!candidate.category) return null;
  const list = ideology ? POLICIES_BY_IDEOLOGY[ideology] : TRADEOFF_LAWS;
  for (const id of activePolicyIds) {
    if (id === candidate.id) continue;
    const pol = list.find((p) => p.id === id);
    if (pol && pol.category === candidate.category) return pol;
  }
  return null;
}

/** Deduplicates active policy IDs and strips mutually exclusive conflicts (first enacted wins). */
export function sanitizeActivePolicies(activePolicyIds: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const usedCategories = new Set<string>();
  for (const id of activePolicyIds) {
    if (seen.has(id)) continue;
    const pol = TRADEOFF_LAWS.find((p) => p.id === id);
    if (!pol) continue;
    if (pol.category && usedCategories.has(pol.category)) continue;
    seen.add(id);
    if (pol.category) usedCategories.add(pol.category);
    result.push(id);
    if (result.length >= MAX_ACTIVE_LAWS) break;
  }
  return result;
}

export const RADICAL_IDEOLOGIES = new Set<IdeologyId>([
  'nationalism',
  'authoritarianism',
  'militarism',
  'communism',
  'theocracy',
]);

export const POLICIES_BY_IDEOLOGY: Record<IdeologyId, PolicyItem[]> = {
  democracy: buildIdeologyPolicies('democracy'),
  communism: buildIdeologyPolicies('communism'),
  nationalism: buildIdeologyPolicies('nationalism'),
  monarchism: buildIdeologyPolicies('monarchism'),
  authoritarianism: buildIdeologyPolicies('authoritarianism'),
  theocracy: buildIdeologyPolicies('theocracy'),
  militarism: buildIdeologyPolicies('militarism'),
  corporatism: buildIdeologyPolicies('corporatism'),
};

// Build 20 interconnected focuses (4 rows × 5 columns) for EVERY ideology
function build20Focuses(idPrefix: string, ideologyName: { en: string; uk: string }): FocusNode[] {
  const columns: Array<{
    key: string;
    titles: Array<{ en: string; uk: string }>;
    tone: 'gold' | 'green' | 'blue' | 'red' | 'amber';
  }> = [
    {
      key: 'pol',
      tone: 'gold',
      titles: [
        { en: `${ideologyName.en} Charter`, uk: `Хартія: ${ideologyName.uk}` },
        { en: 'Central Cabinet', uk: 'Центральний кабінет' },
        { en: 'State Modernization', uk: 'Модернізація держави' },
        { en: 'National Mandate', uk: 'Національний мандат' },
      ],
    },
    {
      key: 'eco',
      tone: 'green',
      titles: [
        { en: 'Treasury Audit', uk: 'Аудит бюджету' },
        { en: 'Industrial Boom', uk: 'Промисловий підйом' },
        { en: 'Export Corridors', uk: 'Експортні коридори' },
        { en: 'Economic Hegemony', uk: 'Економічна міць' },
      ],
    },
    {
      key: 'mil',
      tone: 'red',
      titles: [
        { en: 'Recruit Training', uk: 'Підготовка новобранців' },
        { en: 'Arsenal Expansion', uk: 'Розширення арсеналів' },
        { en: 'Armor Doctrine', uk: 'Танкова доктрина' },
        { en: 'Defense Shield', uk: 'Щит оборони' },
      ],
    },
    {
      key: 'sci',
      tone: 'blue',
      titles: [
        { en: 'Science Funding', uk: 'Фінансування науки' },
        { en: 'Tech Institutes', uk: 'Технічні інститути' },
        { en: 'Radar & Comms', uk: 'Радари та зв’язок' },
        { en: 'Future Breakthrough', uk: 'Науковий прорив' },
      ],
    },
    {
      key: 'dip',
      tone: 'amber',
      titles: [
        { en: 'Global Envoys', uk: 'Світові посланці' },
        { en: 'Sphere of Influence', uk: 'Сфера впливу' },
        { en: 'Peace Tribunal', uk: 'Мирний трибунал' },
        { en: 'Grand Mediation', uk: 'Велике посередництво' },
      ],
    },
  ];

  const nodes: FocusNode[] = [];
  for (let col = 0; col < 5; col++) {
    const branch = columns[col];
    for (let row = 0; row < 4; row++) {
      const id = `${idPrefix}_${branch.key}_${row + 1}`;
      const requires = row > 0 ? `${idPrefix}_${branch.key}_${row}` : undefined;
      const cost = 15 + row * 8;
      const apply: FocusNode['apply'] = {};
      const effects: FocusNode['effects'] = [];

      if (col === 0) {
        apply.dailyPPBonus = row === 3 ? 0.2 : 0.1;
        apply.stabilityBonus = 3 + row;
        effects.push({
          label: { en: `+${apply.dailyPPBonus} PP/d`, uk: `+${apply.dailyPPBonus} ПВ/день` },
          tone: 'gold',
        });
        effects.push({
          label: { en: `+${apply.stabilityBonus} Stability`, uk: `+${apply.stabilityBonus} Стабільність` },
          tone: 'green',
        });
      } else if (col === 1) {
        apply.taxBonusPct = 4 + row * 2;
        apply.factoryProdBonus = 4 + row * 2;
        effects.push({
          label: { en: `+${apply.taxBonusPct}% Taxes`, uk: `+${apply.taxBonusPct}% Податки` },
          tone: 'gold',
        });
        effects.push({
          label: { en: `+${apply.factoryProdBonus}% Output`, uk: `+${apply.factoryProdBonus}% Випуск` },
          tone: 'green',
        });
      } else if (col === 2) {
        apply.trainSpeedPct = 6 + row * 3;
        apply.infAttackBonus = 3 + row;
        effects.push({
          label: { en: `+${apply.trainSpeedPct}% Train Speed`, uk: `+${apply.trainSpeedPct}% Швидкість найму` },
          tone: 'amber',
        });
        effects.push({
          label: { en: `+${apply.infAttackBonus}% Attack`, uk: `+${apply.infAttackBonus}% Атака` },
          tone: 'red',
        });
      } else if (col === 3) {
        apply.researchSpeedBonus = 4 + row * 2;
        effects.push({
          label: { en: `+${apply.researchSpeedBonus}% Research`, uk: `+${apply.researchSpeedBonus}% Дослідження` },
          tone: 'blue',
        });
        if (row >= 2) {
          apply.ppBonus = 12;
          effects.push({
            label: { en: '+12 PP', uk: '+12 ПВ' },
            tone: 'gold',
          });
        }
      } else {
        apply.influenceBonus = 8 + row * 5;
        apply.stabilityBonus = 2 + row;
        effects.push({
          label: { en: `+${apply.influenceBonus} Influence`, uk: `+${apply.influenceBonus} Вплив` },
          tone: 'amber',
        });
        effects.push({
          label: { en: `+${apply.stabilityBonus} Stability`, uk: `+${apply.stabilityBonus} Стабільність` },
          tone: 'green',
        });
      }

      nodes.push({
        id,
        row: row as 0 | 1 | 2 | 3,
        col: col as 0 | 1 | 2 | 3 | 4,
        cost,
        requires,
        title: branch.titles[row],
        effects,
        apply,
      });
    }
  }
  return nodes;
}

export const FOCUS_TREES_BY_IDEOLOGY: Record<IdeologyId, FocusNode[]> = {
  democracy: build20Focuses('dem', IDEOLOGY_LABELS.democracy),
  communism: build20Focuses('com', IDEOLOGY_LABELS.communism),
  nationalism: build20Focuses('nat', IDEOLOGY_LABELS.nationalism),
  monarchism: build20Focuses('mon', IDEOLOGY_LABELS.monarchism),
  authoritarianism: build20Focuses('aut', IDEOLOGY_LABELS.authoritarianism),
  theocracy: build20Focuses('theo', IDEOLOGY_LABELS.theocracy),
  militarism: build20Focuses('mil', IDEOLOGY_LABELS.militarism),
  corporatism: build20Focuses('corp', IDEOLOGY_LABELS.corporatism),
};

// Peaceful start for all nations: clear initial wars and war justifications
export function createInitialWorldWars(_countries: CountryData[]): ActiveWar[] {
  return [];
}

/**
 * Computes total diplomatic Influence score for the player's nation,
 * combining micro-state moral authority (e.g. Vatican +65!), ideology,
 * policies, focuses, and stability.
 */
export function computePlayerInfluence(
  playerCountry: CountryData,
  economy: CountryEconomyState
): number {
  const code = playerCountry.meta.code;
  const microBonus = getMicrostateInfluenceBonus(code);
  const baseClout = Math.min(45, Math.round(6 + playerCountry.provinceCount * 0.45));
  const ideoBonus = IDEOLOGY_BUFFS[economy.ideology].influenceBonus;
  const stabBonus = Math.round(economy.stability / 10);
  const guaranteeCount = Object.values(economy.relations).filter(
    (r) => r.status === 'guarantee' || r.status === 'trade'
  ).length;
  const policyMods = getActivePolicyModifiers(economy.activePolicies ?? []);
  return (
    baseClout +
    microBonus +
    ideoBonus +
    economy.influenceBonus +
    policyMods.influenceBonus +
    stabBonus +
    guaranteeCount * 3
  );
}

export function computeAggressorResistance(aggressor: CountryData): number {
  // Large powers resist diplomatic pressure harder than small aggressors
  return Math.round(52 + Math.min(68, aggressor.provinceCount * 0.52));
}

export interface PressureVerdictResult {
  verdict: 'peace' | 'deescalate' | 'rejected';
  playerInfluence: number;
  coalitionPressure: number;
  totalPressure: number;
  resistance: number;
  addedPressure: number;
}

export function evaluatePressureVerdict(
  playerCountry: CountryData,
  economy: CountryEconomyState,
  aggressor: CountryData,
  war: ActiveWar
): PressureVerdictResult {
  const playerInfluence = computePlayerInfluence(playerCountry, economy);
  // Subtle global coalition variance (-6..+14) simulating international support
  const globalRoll = Math.round((Math.random() * 20) - 6);
  const coalitionPressure = Math.max(0, war.pressureScore + globalRoll);
  const totalPressure = playerInfluence + coalitionPressure;
  const resistance = computeAggressorResistance(aggressor);

  if (totalPressure >= resistance) {
    return {
      verdict: 'peace',
      playerInfluence,
      coalitionPressure,
      totalPressure,
      resistance,
      addedPressure: 0,
    };
  }
  const addedPressure = Math.max(10, Math.round(playerInfluence * 0.35));
  if (totalPressure >= resistance * 0.68) {
    return {
      verdict: 'deescalate',
      playerInfluence,
      coalitionPressure,
      totalPressure,
      resistance,
      addedPressure,
    };
  }
  return {
    verdict: 'rejected',
    playerInfluence,
    coalitionPressure,
    totalPressure,
    resistance,
    addedPressure: Math.round(addedPressure * 0.5),
  };
}
