import type { FormableFlagSpec } from './countries';
import type { GeneratedVoronoiWorld } from '../map/provinceGenerator';

export type FormableRegionGroup = 'europe' | 'mideast' | 'asia' | 'africa' | 'americas';

export interface FormableBuffSpec {
  taxBonusPct?: number;
  factoryProdPct?: number;
  researchSpeedPct?: number;
  armyAttackPct?: number;
  armyDefensePct?: number;
  armySpeedPct?: number;
  trainSpeedPct?: number;
  trustBonusPct?: number;
  navalPowerPct?: number;
  politicalPowerBonus?: number;
}

export interface FormableNationDef {
  id: string;
  regionGroup: FormableRegionGroup;
  title: { en: string; uk: string };
  region: { en: string; uk: string };
  requiredCodes: string[];
  requiredLabels: { en: string[]; uk: string[] };
  reward: { en: string; uk: string };
  buffs: FormableBuffSpec;
  flag: FormableFlagSpec;
  mapColor: string;
}

export const FORMABLE_REGION_LABELS: Record<FormableRegionGroup | 'all', { en: string; uk: string }> = {
  all: { en: 'All (40)', uk: 'Усі (40)' },
  europe: { en: 'Europe & Eurasia', uk: 'Європа та Євразія' },
  mideast: { en: 'Middle East & Central Asia', uk: 'Близький Схід і ЦА' },
  asia: { en: 'Asia & Oceania', uk: 'Азія та Океанія' },
  africa: { en: 'Africa', uk: 'Африка' },
  americas: { en: 'Americas', uk: 'Америка' },
};

/**
 * 40 Formable Nations across 5 geopolitical regions with required ISO codes,
 * custom flags, map colors, national core bonuses, and permanent empire buffs.
 */
export const FORMABLE_NATIONS_40: FormableNationDef[] = [
  // === EUROPE & EURASIA (1-14) ===
  {
    id: 'form_plc',
    regionGroup: 'europe',
    title: { en: 'Polish-Lithuanian Commonwealth', uk: 'Річ Посполита' },
    region: { en: 'Poland, Lithuania, Belarus, Ukraine', uk: 'Польща, Литва, Білорусь, Україна' },
    requiredCodes: ['PL', 'LT', 'BY', 'UA'],
    requiredLabels: {
      en: ['Poland', 'Lithuania', 'Belarus', 'Ukraine'],
      uk: ['Польща', 'Литва', 'Білорусь', 'Україна'],
    },
    reward: { en: '+15% Infantry Defense · +10% Tax Income', uk: '+15% захист піхоти · +10% доходу' },
    buffs: { armyDefensePct: 15, taxBonusPct: 10 },
    flag: { colors: ['#b82936', '#f4f0e8', '#b82936'], layout: 'h', emblemColor: '#e6b84c' },
    mapColor: '#b84252',
  },
  {
    id: 'form_kyivan_rus',
    regionGroup: 'europe',
    title: { en: 'Kyivan Rus', uk: 'Київська Русь' },
    region: { en: 'Ukraine, Belarus, Russia', uk: 'Україна, Білорусь, західна Росія' },
    requiredCodes: ['UA', 'BY', 'RU'],
    requiredLabels: {
      en: ['Ukraine', 'Belarus', 'Russia (West)'],
      uk: ['Україна', 'Білорусь', 'Західна Росія'],
    },
    reward: { en: '+15% Manpower/Intel · +15% Recruit Speed', uk: '+15% приросту рекрутів · +15% найму' },
    buffs: { trainSpeedPct: 15, researchSpeedPct: 15, taxBonusPct: 10 },
    flag: { colors: ['#1f4f94', '#e8b93a', '#1f4f94'], layout: 'v', emblemColor: '#f5d266' },
    mapColor: '#3a6ba8',
  },
  {
    id: 'form_gdl',
    regionGroup: 'europe',
    title: { en: 'Grand Duchy of Lithuania', uk: 'Велике Князівство Литовське' },
    region: { en: 'Lithuania, Belarus, Ukraine', uk: 'Литва, Білорусь, Україна' },
    requiredCodes: ['LT', 'BY', 'UA'],
    requiredLabels: {
      en: ['Lithuania', 'Belarus', 'Ukraine'],
      uk: ['Литва', 'Білорусь', 'Україна'],
    },
    reward: { en: '+12% Army Speed · +10% Defense', uk: '+12% швидкість армії · +10% захисту' },
    buffs: { armySpeedPct: 12, armyDefensePct: 10 },
    flag: { colors: ['#9e2a2b', '#e2b13c', '#3d5a3b'], layout: 'h', emblemColor: '#f3d98e' },
    mapColor: '#8d5d38',
  },
  {
    id: 'form_scandinavia',
    regionGroup: 'europe',
    title: { en: 'Nordic Union', uk: 'Скандинавський Союз' },
    region: { en: 'Sweden, Norway, Denmark, Finland', uk: 'Швеція, Норвегія, Данія, Фінляндія' },
    requiredCodes: ['SE', 'NO', 'DK', 'FI'],
    requiredLabels: {
      en: ['Sweden', 'Norway', 'Denmark', 'Finland'],
      uk: ['Швеція', 'Норвегія', 'Данія', 'Фінляндія'],
    },
    reward: { en: '+20% Research Speed · +15% Fleet Power', uk: '+20% досліджень · +15% флоту' },
    buffs: { researchSpeedPct: 20, navalPowerPct: 15 },
    flag: { colors: ['#1f5e9c', '#f5c542', '#b82a2a'], layout: 'cross', emblemColor: '#f5d259' },
    mapColor: '#2d79a8',
  },
  {
    id: 'form_baltic',
    regionGroup: 'europe',
    title: { en: 'Baltic Entente', uk: 'Балтійська Антанта' },
    region: { en: 'Lithuania, Latvia, Estonia', uk: 'Литва, Латвія, Естонія' },
    requiredCodes: ['LT', 'LV', 'EE'],
    requiredLabels: {
      en: ['Lithuania', 'Latvia', 'Estonia'],
      uk: ['Литва', 'Латвія', 'Естонія'],
    },
    reward: { en: '+20% Home Defense', uk: '+20% захисту на своїй території' },
    buffs: { armyDefensePct: 20, politicalPowerBonus: 100 },
    flag: { colors: ['#28649e', '#8e2d3f', '#d9a441'], layout: 'h', emblemColor: '#f2ece1' },
    mapColor: '#487d99',
  },
  {
    id: 'form_austria_hungary',
    regionGroup: 'europe',
    title: { en: 'Austria-Hungary', uk: 'Австро-Угорщина' },
    region: { en: 'Austria, Hungary, Czechia, Slovakia, Croatia', uk: 'Австрія, Угорщина, Чехія, Словаччина, Хорватія' },
    requiredCodes: ['AT', 'HU', 'CZ', 'SK', 'HR'],
    requiredLabels: {
      en: ['Austria', 'Hungary', 'Czechia', 'Slovakia', 'Croatia'],
      uk: ['Австрія', 'Угорщина', 'Чехія', 'Словаччина', 'Хорватія'],
    },
    reward: { en: '+15% Public Trust · +15% Factory Output', uk: '+15% довіри народу · +15% заводів' },
    buffs: { trustBonusPct: 15, factoryProdPct: 15 },
    flag: { colors: ['#b83232', '#f3efe6', '#337a4e'], layout: 'h', emblemColor: '#e2b646' },
    mapColor: '#b56e57',
  },
  {
    id: 'form_yugoslavia',
    regionGroup: 'europe',
    title: { en: 'Yugoslavia', uk: 'Югославія' },
    region: { en: 'Serbia, Croatia, Bosnia, Slovenia, Montenegro, N. Macedonia', uk: 'Сербія, Хорватія, Боснія, Словенія, Чорногорія, Пн. Македонія' },
    requiredCodes: ['RS', 'HR', 'BA', 'SI', 'ME', 'MK'],
    requiredLabels: {
      en: ['Serbia', 'Croatia', 'Bosnia', 'Slovenia', 'Montenegro', 'N. Macedonia'],
      uk: ['Сербія', 'Хорватія', 'Боснія', 'Словенія', 'Чорногорія', 'Пн. Македонія'],
    },
    reward: { en: '+15% Infantry Attack · +10% Industry', uk: '+15% атаки піхоти · +10% будівництва' },
    buffs: { armyAttackPct: 15, factoryProdPct: 10 },
    flag: { colors: ['#1f4f9e', '#f2efe9', '#c92e36'], layout: 'h', emblemColor: '#e5b83b' },
    mapColor: '#4c6fb0',
  },
  {
    id: 'form_roman',
    regionGroup: 'europe',
    title: { en: 'Roman Empire', uk: 'Римська Імперія' },
    region: { en: 'Italy, France, Spain, Greece, Serbia, Egypt', uk: 'Італія, Франція, Іспанія, Греція, Балкани, Пн. Африка' },
    requiredCodes: ['IT', 'FR', 'ES', 'GR', 'RS', 'EG'],
    requiredLabels: {
      en: ['Italy', 'France', 'Spain', 'Greece', 'Balkans (Serbia)', 'North Africa (Egypt)'],
      uk: ['Італія', 'Франція', 'Іспанія', 'Греція', 'Балкани (Сербія)', 'Пн. Африка (Єгипет)'],
    },
    reward: { en: '+25% Tax Income · +15% All Forces', uk: '+25% податків · +15% сили всіх військ' },
    buffs: { taxBonusPct: 25, armyAttackPct: 15, armyDefensePct: 15 },
    flag: { colors: ['#7d1b28', '#d9a441', '#7d1b28'], layout: 'v', emblemColor: '#f2c94c' },
    mapColor: '#942838',
  },
  {
    id: 'form_byzantium',
    regionGroup: 'europe',
    title: { en: 'Byzantine Empire', uk: 'Візантійська Імперія' },
    region: { en: 'Greece, Turkey, Bulgaria', uk: 'Греція, Туреччина, Болгарія' },
    requiredCodes: ['GR', 'TR', 'BG'],
    requiredLabels: {
      en: ['Greece', 'Turkey', 'Bulgaria'],
      uk: ['Греція', 'Туреччина', 'Болгарія'],
    },
    reward: { en: '+20% Naval Power · +15% Income', uk: '+20% морської сили · +15% доходу' },
    buffs: { navalPowerPct: 20, taxBonusPct: 15 },
    flag: { colors: ['#6e2b5c', '#e6b84c', '#8c1d32'], layout: 'cross', emblemColor: '#f7d26a' },
    mapColor: '#7a3568',
  },
  {
    id: 'form_iberia',
    regionGroup: 'europe',
    title: { en: 'Iberian Union', uk: 'Іберійський Союз' },
    region: { en: 'Spain, Portugal', uk: 'Іспанія, Португалія' },
    requiredCodes: ['ES', 'PT'],
    requiredLabels: {
      en: ['Spain', 'Portugal'],
      uk: ['Іспанія', 'Португалія'],
    },
    reward: { en: '+20% Fleet Range & Power', uk: '+20% дальності та сили флоту' },
    buffs: { navalPowerPct: 20, taxBonusPct: 10 },
    flag: { colors: ['#b8322c', '#e8b63a', '#2c6e49'], layout: 'v', emblemColor: '#f5e19e' },
    mapColor: '#c98038',
  },
  {
    id: 'form_benelux',
    regionGroup: 'europe',
    title: { en: 'Benelux', uk: 'Бенілюкс' },
    region: { en: 'Netherlands, Belgium, Luxembourg', uk: 'Нідерланди, Бельгія, Люксембург' },
    requiredCodes: ['NL', 'BE', 'LU'],
    requiredLabels: {
      en: ['Netherlands', 'Belgium', 'Luxembourg'],
      uk: ['Нідерланди', 'Бельгія', 'Люксембург'],
    },
    reward: { en: '+25% Trade & Tax Income', uk: '+25% доходу від торгівлі й податків' },
    buffs: { taxBonusPct: 25, factoryProdPct: 8 },
    flag: { colors: ['#d96b27', '#f3efe6', '#2c7eb8'], layout: 'h', emblemColor: '#f0c44d' },
    mapColor: '#cf7c38',
  },
  {
    id: 'form_german_empire',
    regionGroup: 'europe',
    title: { en: 'German Empire', uk: 'Німецька Імперія' },
    region: { en: 'Germany, Austria, Czechia, Poland', uk: 'Німеччина, Австрія, Чехія, західна Польща' },
    requiredCodes: ['DE', 'AT', 'CZ', 'PL'],
    requiredLabels: {
      en: ['Germany', 'Austria', 'Czechia', 'Poland (West)'],
      uk: ['Німеччина', 'Австрія', 'Чехія', 'Західна Польща'],
    },
    reward: { en: '+20% Tank Attack · +15% Factory Output', uk: '+20% атаки танків · +15% заводів' },
    buffs: { armyAttackPct: 20, factoryProdPct: 15 },
    flag: { colors: ['#1b1e23', '#f2efe9', '#b82a2a'], layout: 'h', emblemColor: '#e5bc4f' },
    mapColor: '#48525c',
  },
  {
    id: 'form_celtic',
    regionGroup: 'europe',
    title: { en: 'Celtic Union', uk: 'Кельтський Союз' },
    region: { en: 'Ireland, United Kingdom', uk: 'Ірландія, Велика Британія' },
    requiredCodes: ['IE', 'GB'],
    requiredLabels: {
      en: ['Ireland', 'United Kingdom'],
      uk: ['Ірландія', 'Велика Британія'],
    },
    reward: { en: '+20% Island Defense & Fleet', uk: '+20% захисту островів і флоту' },
    buffs: { armyDefensePct: 20, navalPowerPct: 20 },
    flag: { colors: ['#1e6b45', '#f2efe9', '#d97828'], layout: 'cross', emblemColor: '#f5d266' },
    mapColor: '#2d7a52',
  },
  {
    id: 'form_caucasus',
    regionGroup: 'europe',
    title: { en: 'Caucasian Confederation', uk: 'Кавказька Конфедерація' },
    region: { en: 'Georgia, Armenia, Azerbaijan', uk: 'Грузія, Вірменія, Азербайджан' },
    requiredCodes: ['GE', 'AM', 'AZ'],
    requiredLabels: {
      en: ['Georgia', 'Armenia', 'Azerbaijan'],
      uk: ['Грузія', 'Вірменія', 'Азербайджан'],
    },
    reward: { en: '+25% Defensive Power', uk: '+25% захисту в обороні' },
    buffs: { armyDefensePct: 25 },
    flag: { colors: ['#b83232', '#2f6da3', '#328258'], layout: 'h', emblemColor: '#f0c44d' },
    mapColor: '#8a4c5e',
  },

  // === MIDDLE EAST & CENTRAL ASIA (15-22) ===
  {
    id: 'form_ottoman',
    regionGroup: 'mideast',
    title: { en: 'Ottoman Empire', uk: 'Османська Імперія' },
    region: { en: 'Turkey, Syria, Iraq, Israel/Palestine, Bulgaria', uk: 'Туреччина, Сирія, Ірак, Ізраїль/Палестина, Болгарія' },
    requiredCodes: ['TR', 'SY', 'IQ', 'IL', 'BG'],
    requiredLabels: {
      en: ['Turkey', 'Syria', 'Iraq', 'Israel/Palestine', 'Bulgaria'],
      uk: ['Туреччина', 'Сирія', 'Ірак', 'Ізраїль/Палестина', 'Болгарія'],
    },
    reward: { en: '+15% Army Attack · +15% Income', uk: '+15% атаки армії · +15% доходу' },
    buffs: { armyAttackPct: 15, taxBonusPct: 15 },
    flag: { colors: ['#a6212c', '#f2efe9', '#a6212c'], layout: 'h', emblemColor: '#f7d872' },
    mapColor: '#b04138',
  },
  {
    id: 'form_caliphate',
    regionGroup: 'mideast',
    title: { en: 'Arab Caliphate', uk: 'Арабський Халіфат' },
    region: { en: 'Egypt, Syria, Iraq, Saudi Arabia, Jordan', uk: 'Єгипет, Сирія, Ірак, Саудівська Аравія, Йорданія' },
    requiredCodes: ['EG', 'SY', 'IQ', 'SA', 'JO'],
    requiredLabels: {
      en: ['Egypt', 'Syria', 'Iraq', 'Saudi Arabia', 'Jordan'],
      uk: ['Єгипет', 'Сирія', 'Ірак', 'Саудівська Аравія', 'Йорданія'],
    },
    reward: { en: '+20% Recruit Speed · +15% Public Trust', uk: '+20% найму · +15% довіри народу' },
    buffs: { trainSpeedPct: 20, trustBonusPct: 15 },
    flag: { colors: ['#1f6b3e', '#f2efe9', '#1b1e23'], layout: 'h', emblemColor: '#e5b842' },
    mapColor: '#2c7849',
  },
  {
    id: 'form_persia',
    regionGroup: 'mideast',
    title: { en: 'Persian Empire', uk: 'Перська Імперія' },
    region: { en: 'Iran, Iraq, Afghanistan, Azerbaijan', uk: 'Іран, Ірак, Афганістан, Азербайджан' },
    requiredCodes: ['IR', 'IQ', 'AF', 'AZ'],
    requiredLabels: {
      en: ['Iran', 'Iraq', 'Afghanistan', 'Azerbaijan'],
      uk: ['Іран', 'Ірак', 'Афганістан', 'Азербайджан'],
    },
    reward: { en: '+15% Land Attack & Defense', uk: '+15% атаки та захисту на суходолі' },
    buffs: { armyAttackPct: 15, armyDefensePct: 15 },
    flag: { colors: ['#2c7d4d', '#f2efe9', '#b83232'], layout: 'v', emblemColor: '#f2c14e' },
    mapColor: '#4e8a62',
  },
  {
    id: 'form_gulf',
    regionGroup: 'mideast',
    title: { en: 'Gulf Union', uk: 'Союз Перської Затоки' },
    region: { en: 'Saudi Arabia, UAE, Qatar, Kuwait, Bahrain, Oman', uk: 'Саудівська Аравія, ОАЕ, Катар, Кувейт, Бахрейн, Оман' },
    requiredCodes: ['SA', 'AE', 'QA', 'KW', 'BH', 'OM'],
    requiredLabels: {
      en: ['Saudi Arabia', 'UAE', 'Qatar', 'Kuwait', 'Bahrain', 'Oman'],
      uk: ['Саудівська Аравія', 'ОАЕ', 'Катар', 'Кувейт', 'Бахрейн', 'Оман'],
    },
    reward: { en: '+35% Budget Income (Oil Boom)', uk: '+35% доходу бюджету (нафтовий бум)' },
    buffs: { taxBonusPct: 35 },
    flag: { colors: ['#2a704a', '#d9a441', '#8e2d3f'], layout: 'diag', emblemColor: '#f5e6a3' },
    mapColor: '#8d7a3c',
  },
  {
    id: 'form_turan',
    regionGroup: 'mideast',
    title: { en: 'Great Turan', uk: 'Великий Туран' },
    region: { en: 'Turkey, Kazakhstan, Uzbekistan, Turkmenistan, Kyrgyzstan, Azerbaijan', uk: 'Туреччина, Казахстан, Узбекистан, Туркменістан, Киргизстан, Азербайджан' },
    requiredCodes: ['TR', 'KZ', 'UZ', 'TM', 'KG', 'AZ'],
    requiredLabels: {
      en: ['Turkey', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Azerbaijan'],
      uk: ['Туреччина', 'Казахстан', 'Узбекистан', 'Туркменістан', 'Киргизстан', 'Азербайджан'],
    },
    reward: { en: '+15% Army Speed · +15% Attack', uk: '+15% швидкості армії · +15% атаки' },
    buffs: { armySpeedPct: 15, armyAttackPct: 15 },
    flag: { colors: ['#2c90b0', '#f2efe9', '#2c90b0'], layout: 'h', emblemColor: '#e6b84c' },
    mapColor: '#3689a3',
  },
  {
    id: 'form_turkestan',
    regionGroup: 'mideast',
    title: { en: 'Turkestan', uk: 'Туркестан' },
    region: { en: 'Kazakhstan, Uzbekistan, Kyrgyzstan, Tajikistan, Turkmenistan', uk: 'Казахстан, Узбекистан, Киргизстан, Таджикистан, Туркменістан' },
    requiredCodes: ['KZ', 'UZ', 'KG', 'TJ', 'TM'],
    requiredLabels: {
      en: ['Kazakhstan', 'Uzbekistan', 'Kyrgyzstan', 'Tajikistan', 'Turkmenistan'],
      uk: ['Казахстан', 'Узбекистан', 'Киргизстан', 'Таджикистан', 'Туркменістан'],
    },
    reward: { en: '+20% Endurance & Speed', uk: '+20% витривалості й швидкості' },
    buffs: { armySpeedPct: 20, armyDefensePct: 10 },
    flag: { colors: ['#33829e', '#e5b842', '#3d7d52'], layout: 'h', emblemColor: '#f5e19e' },
    mapColor: '#4c9487',
  },
  {
    id: 'form_levant',
    regionGroup: 'mideast',
    title: { en: 'Levantine Union', uk: 'Левантійський Союз' },
    region: { en: 'Syria, Lebanon, Jordan, Israel/Palestine', uk: 'Сирія, Ліван, Йорданія, Ізраїль/Палестина' },
    requiredCodes: ['SY', 'LB', 'JO', 'IL'],
    requiredLabels: {
      en: ['Syria', 'Lebanon', 'Jordan', 'Israel/Palestine'],
      uk: ['Сирія', 'Ліван', 'Йорданія', 'Ізраїль/Палестина'],
    },
    reward: { en: '+15% Research · +15% Defense', uk: '+15% науки · +15% захисту' },
    buffs: { researchSpeedPct: 15, armyDefensePct: 15 },
    flag: { colors: ['#28649e', '#f2efe9', '#2c7d4d'], layout: 'h', emblemColor: '#d9a441' },
    mapColor: '#568096',
  },
  {
    id: 'form_mesopotamia',
    regionGroup: 'mideast',
    title: { en: 'Mesopotamia / Assyria', uk: 'Месопотамія / Ассирія' },
    region: { en: 'Iraq, Syria, Kuwait', uk: 'Ірак, Сирія, Кувейт' },
    requiredCodes: ['IQ', 'SY', 'KW'],
    requiredLabels: {
      en: ['Iraq', 'Syria', 'Kuwait'],
      uk: ['Ірак', 'Сирія', 'Кувейт'],
    },
    reward: { en: '+20% Equipment Production', uk: '+20% виробництва спорядження' },
    buffs: { factoryProdPct: 20 },
    flag: { colors: ['#2c5c8f', '#f2efe9', '#b83232'], layout: 'diag', emblemColor: '#f5c542' },
    mapColor: '#a6874e',
  },

  // === ASIA & OCEANIA (23-30) ===
  {
    id: 'form_mongol',
    regionGroup: 'asia',
    title: { en: 'Mongol Empire', uk: 'Монгольська Імперія' },
    region: { en: 'Mongolia, China, Kazakhstan, Russia', uk: 'Монголія, Китай, Казахстан, Росія' },
    requiredCodes: ['MN', 'CN', 'KZ', 'RU'],
    requiredLabels: {
      en: ['Mongolia', 'China', 'Kazakhstan', 'Russia'],
      uk: ['Монголія', 'Китай', 'Казахстан', 'Росія'],
    },
    reward: { en: '+25% Army Speed · +20% Attack', uk: '+25% швидкості дивізій · +20% атаки' },
    buffs: { armySpeedPct: 25, armyAttackPct: 20 },
    flag: { colors: ['#2a5d8c', '#c92e36', '#2a5d8c'], layout: 'v', emblemColor: '#f5cf52' },
    mapColor: '#8c5a3e',
  },
  {
    id: 'form_qing',
    regionGroup: 'asia',
    title: { en: 'Qing Empire / Great China', uk: 'Імперія Цін / Великий Китай' },
    region: { en: 'China, Taiwan, Mongolia', uk: 'Китай, Тайвань, Монголія' },
    requiredCodes: ['CN', 'TW', 'MN'],
    requiredLabels: {
      en: ['China', 'Taiwan', 'Mongolia'],
      uk: ['Китай', 'Тайвань', 'Монголія'],
    },
    reward: { en: '+30% Factory & Drone Output', uk: '+30% виробництва заводів і дронів' },
    buffs: { factoryProdPct: 30 },
    flag: { colors: ['#d9a426', '#264f8c', '#d9a426'], layout: 'diag', emblemColor: '#a82222' },
    mapColor: '#b58d35',
  },
  {
    id: 'form_great_india',
    regionGroup: 'asia',
    title: { en: 'Greater India', uk: 'Велика Індія' },
    region: { en: 'India, Pakistan, Bangladesh, Nepal, Sri Lanka', uk: 'Індія, Пакистан, Бангладеш, Непал, Шрі-Ланка' },
    requiredCodes: ['IN', 'PK', 'BD', 'NP', 'LK'],
    requiredLabels: {
      en: ['India', 'Pakistan', 'Bangladesh', 'Nepal', 'Sri Lanka'],
      uk: ['Індія', 'Пакистан', 'Бангладеш', 'Непал', 'Шрі-Ланка'],
    },
    reward: { en: '+30% Recruit Speed · +15% Income', uk: '+30% швидкості найму · +15% доходу' },
    buffs: { trainSpeedPct: 30, taxBonusPct: 15 },
    flag: { colors: ['#d97828', '#f2efe9', '#257042'], layout: 'h', emblemColor: '#224a8c' },
    mapColor: '#bd7539',
  },
  {
    id: 'form_indochina',
    regionGroup: 'asia',
    title: { en: 'Indochinese Union', uk: 'Індокитайський Союз' },
    region: { en: 'Vietnam, Laos, Cambodia', uk: 'В’єтнам, Лаос, Камбоджа' },
    requiredCodes: ['VN', 'LA', 'KH'],
    requiredLabels: {
      en: ['Vietnam', 'Laos', 'Cambodia'],
      uk: ['В’єтнам', 'Лаос', 'Камбоджа'],
    },
    reward: { en: '+25% Defensive Resilience', uk: '+25% захисту в обороні' },
    buffs: { armyDefensePct: 25, trustBonusPct: 10 },
    flag: { colors: ['#b8292f', '#285296', '#b8292f'], layout: 'h', emblemColor: '#f5cf4c' },
    mapColor: '#8c4c48',
  },
  {
    id: 'form_asean',
    regionGroup: 'asia',
    title: { en: 'ASEAN / Malay Union', uk: 'АСЕАН / Малайський Союз' },
    region: { en: 'Indonesia, Malaysia, Singapore, Philippines, Brunei', uk: 'Індонезія, Малайзія, Сінгапур, Філіппіни, Бруней' },
    requiredCodes: ['ID', 'MY', 'SG', 'PH', 'BN'],
    requiredLabels: {
      en: ['Indonesia', 'Malaysia', 'Singapore', 'Philippines', 'Brunei'],
      uk: ['Індонезія', 'Малайзія', 'Сінгапур', 'Філіппіни', 'Бруней'],
    },
    reward: { en: '+25% Maritime Trade & Fleet', uk: '+25% морської торгівлі та флоту' },
    buffs: { taxBonusPct: 25, navalPowerPct: 25 },
    flag: { colors: ['#1f4f9e', '#d9a426', '#b8292f'], layout: 'diag', emblemColor: '#f2efe9' },
    mapColor: '#3f7c8a',
  },
  {
    id: 'form_great_korea',
    regionGroup: 'asia',
    title: { en: 'United Korea', uk: 'Велика Корея' },
    region: { en: 'South Korea, North Korea', uk: 'Південна Корея, Північна Корея' },
    requiredCodes: ['KR', 'KP'],
    requiredLabels: {
      en: ['South Korea', 'North Korea'],
      uk: ['Південна Корея', 'Північна Корея'],
    },
    reward: { en: '+25% Research & Drone Output', uk: '+25% досліджень і виробництва дронів' },
    buffs: { researchSpeedPct: 25, factoryProdPct: 25 },
    flag: { colors: ['#f2efe9', '#255a9c', '#b8292f'], layout: 'diag', emblemColor: '#255a9c' },
    mapColor: '#486fa3',
  },
  {
    id: 'form_japan_empire',
    regionGroup: 'asia',
    title: { en: 'Empire of Japan', uk: 'Японська Імперія' },
    region: { en: 'Japan, South Korea, North Korea, Taiwan', uk: 'Японія, Південна Корея, Північна Корея, Тайвань' },
    requiredCodes: ['JP', 'KR', 'KP', 'TW'],
    requiredLabels: {
      en: ['Japan', 'South Korea', 'North Korea', 'Taiwan'],
      uk: ['Японія', 'Південна Корея', 'Північна Корея', 'Тайвань'],
    },
    reward: { en: '+25% Fleet & Air Power', uk: '+25% сили флоту й авіації' },
    buffs: { navalPowerPct: 25, armyAttackPct: 12 },
    flag: { colors: ['#f2efe9', '#b8292f', '#f2efe9'], layout: 'cross', emblemColor: '#b8292f' },
    mapColor: '#9e3b48',
  },
  {
    id: 'form_australasia',
    regionGroup: 'asia',
    title: { en: 'Australasia', uk: 'Австралазія' },
    region: { en: 'Australia, New Zealand, Papua New Guinea', uk: 'Австралія, Нова Зеландія, Папуа Нова Гвінея' },
    requiredCodes: ['AU', 'NZ', 'PG'],
    requiredLabels: {
      en: ['Australia', 'New Zealand', 'Papua New Guinea'],
      uk: ['Австралія', 'Нова Зеландія', 'Папуа Нова Гвінея'],
    },
    reward: { en: '+20% Income & Sea Control', uk: '+20% доходу та морського контролю' },
    buffs: { taxBonusPct: 20, navalPowerPct: 20 },
    flag: { colors: ['#1f467d', '#b8292f', '#257042'], layout: 'cross', emblemColor: '#f5e19e' },
    mapColor: '#5c7c66',
  },

  // === AFRICA (31-35) ===
  {
    id: 'form_maghreb',
    regionGroup: 'africa',
    title: { en: 'Maghreb Union', uk: 'Магрибський Союз' },
    region: { en: 'Morocco, Algeria, Tunisia, Libya, Mauritania', uk: 'Марокко, Алжир, Туніс, Лівія, Мавританія' },
    requiredCodes: ['MA', 'DZ', 'TN', 'LY', 'MR'],
    requiredLabels: {
      en: ['Morocco', 'Algeria', 'Tunisia', 'Libya', 'Mauritania'],
      uk: ['Марокко', 'Алжир', 'Туніс', 'Лівія', 'Мавританія'],
    },
    reward: { en: '+15% Desert Attack · +15% Income', uk: '+15% атаки в пустелі · +15% доходу' },
    buffs: { armyAttackPct: 15, taxBonusPct: 15 },
    flag: { colors: ['#b8292f', '#257042', '#1f4f9e'], layout: 'h', emblemColor: '#f2c14e' },
    mapColor: '#9c5a44',
  },
  {
    id: 'form_eaf',
    regionGroup: 'africa',
    title: { en: 'East African Federation', uk: 'Східноафриканська Федерація' },
    region: { en: 'Kenya, Tanzania, Uganda, Rwanda, Burundi', uk: 'Кенія, Танзанія, Уганда, Руанда, Бурунді' },
    requiredCodes: ['KE', 'TZ', 'UG', 'RW', 'BI'],
    requiredLabels: {
      en: ['Kenya', 'Tanzania', 'Uganda', 'Rwanda', 'Burundi'],
      uk: ['Кенія', 'Танзанія', 'Уганда', 'Руанда', 'Бурунді'],
    },
    reward: { en: '+20% Economic Growth & Trust', uk: '+20% росту економіки та довіри народу' },
    buffs: { taxBonusPct: 20, trustBonusPct: 20 },
    flag: { colors: ['#2b82b8', '#257042', '#e5b842'], layout: 'h', emblemColor: '#b8292f' },
    mapColor: '#488263',
  },
  {
    id: 'form_mali',
    regionGroup: 'africa',
    title: { en: 'Mali Empire', uk: 'Імперія Малі' },
    region: { en: 'Mali, Senegal, Guinea, Niger, Burkina Faso', uk: 'Малі, Сенегал, Гвінея, Нігер, Буркіна-Фасо' },
    requiredCodes: ['ML', 'SN', 'GN', 'NE', 'BF'],
    requiredLabels: {
      en: ['Mali', 'Senegal', 'Guinea', 'Niger', 'Burkina Faso'],
      uk: ['Малі', 'Сенегал', 'Гвінея', 'Нігер', 'Буркіна-Фасо'],
    },
    reward: { en: '+25% Resource Income', uk: '+25% доходу від ресурсів' },
    buffs: { taxBonusPct: 25 },
    flag: { colors: ['#257042', '#e5b842', '#b8292f'], layout: 'v', emblemColor: '#f5d266' },
    mapColor: '#a68238',
  },
  {
    id: 'form_southern_africa',
    regionGroup: 'africa',
    title: { en: 'Southern African Union', uk: 'Південноафриканський Союз' },
    region: { en: 'South Africa, Namibia, Botswana, Zimbabwe, Mozambique', uk: 'ПАР, Намібія, Ботсвана, Зімбабве, Мозамбік' },
    requiredCodes: ['ZA', 'NA', 'BW', 'ZW', 'MZ'],
    requiredLabels: {
      en: ['South Africa', 'Namibia', 'Botswana', 'Zimbabwe', 'Mozambique'],
      uk: ['ПАР', 'Намібія', 'Ботсвана', 'Зімбабве', 'Мозамбік'],
    },
    reward: { en: '+20% Factory Production', uk: '+20% виробництва заводів' },
    buffs: { factoryProdPct: 20 },
    flag: { colors: ['#257042', '#1f4f9e', '#d9a426'], layout: 'diag', emblemColor: '#b8292f' },
    mapColor: '#3f7866',
  },
  {
    id: 'form_abyssinia',
    regionGroup: 'africa',
    title: { en: 'Greater Abyssinia', uk: 'Велика Абіссінія' },
    region: { en: 'Ethiopia, Somalia, Eritrea, Djibouti', uk: 'Ефіопія, Сомалі, Сомаліленд, Еритрея, Джибуті' },
    requiredCodes: ['ET', 'SO', 'ER', 'DJ'],
    requiredLabels: {
      en: ['Ethiopia', 'Somalia / Somaliland', 'Eritrea', 'Djibouti'],
      uk: ['Ефіопія', 'Сомалі / Сомаліленд', 'Еритрея', 'Джибуті'],
    },
    reward: { en: '+20% Infantry Attack & Recruitment', uk: '+20% атаки піхоти й найму' },
    buffs: { armyAttackPct: 20, trainSpeedPct: 20 },
    flag: { colors: ['#257042', '#e5b842', '#b8292f'], layout: 'h', emblemColor: '#1f4f9e' },
    mapColor: '#5d7a42',
  },

  // === AMERICAS (36-40) ===
  {
    id: 'form_north_america',
    regionGroup: 'americas',
    title: { en: 'North American Union', uk: 'Північноамериканський Союз' },
    region: { en: 'United States, Canada, Mexico', uk: 'США, Канада, Мексика' },
    requiredCodes: ['US', 'CA', 'MX'],
    requiredLabels: {
      en: ['United States', 'Canada', 'Mexico'],
      uk: ['США', 'Канада', 'Мексика'],
    },
    reward: { en: '+30% Industry, Research & Air', uk: '+30% заводів, науки та авіації' },
    buffs: { factoryProdPct: 30, researchSpeedPct: 30, armyAttackPct: 10 },
    flag: { colors: ['#1f4f9e', '#b8292f', '#257042'], layout: 'v', emblemColor: '#f5e19e' },
    mapColor: '#3a628f',
  },
  {
    id: 'form_central_america',
    regionGroup: 'americas',
    title: { en: 'Central American Federation', uk: 'Федерація Центральної Америки' },
    region: { en: 'Guatemala, Honduras, El Salvador, Nicaragua, Costa Rica, Panama', uk: 'Гватемала, Гондурас, Сальвадор, Нікарагуа, Коста-Рика, Панама' },
    requiredCodes: ['GT', 'HN', 'SV', 'NI', 'CR', 'PA'],
    requiredLabels: {
      en: ['Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama'],
      uk: ['Гватемала', 'Гондурас', 'Сальвадор', 'Нікарагуа', 'Коста-Рика', 'Панама'],
    },
    reward: { en: '+20% Income & Defense', uk: '+20% доходу та захисту' },
    buffs: { taxBonusPct: 20, armyDefensePct: 20 },
    flag: { colors: ['#2c7eb8', '#f2efe9', '#2c7eb8'], layout: 'h', emblemColor: '#e6b84c' },
    mapColor: '#3a84a8',
  },
  {
    id: 'form_caribbean',
    regionGroup: 'americas',
    title: { en: 'Caribbean Union', uk: 'Карибський Союз' },
    region: { en: 'Cuba, Dominican Rep., Haiti, Jamaica', uk: 'Куба, Домінікана, Гаїті, Ямайка' },
    requiredCodes: ['CU', 'DO', 'HT', 'JM'],
    requiredLabels: {
      en: ['Cuba', 'Dominican Rep.', 'Haiti', 'Jamaica'],
      uk: ['Куба', 'Домінікана', 'Гаїті', 'Ямайка'],
    },
    reward: { en: '+25% Fleet & Coastal Defense', uk: '+25% сили флоту та берегової оборони' },
    buffs: { navalPowerPct: 25, armyDefensePct: 15 },
    flag: { colors: ['#28649e', '#e5b842', '#257042'], layout: 'diag', emblemColor: '#b8292f' },
    mapColor: '#2d7d8c',
  },
  {
    id: 'form_gran_colombia',
    regionGroup: 'americas',
    title: { en: 'Gran Colombia', uk: 'Велика Колумбія' },
    region: { en: 'Colombia, Venezuela, Ecuador, Panama', uk: 'Колумбія, Венесуела, Еквадор, Панама' },
    requiredCodes: ['CO', 'VE', 'EC', 'PA'],
    requiredLabels: {
      en: ['Colombia', 'Venezuela', 'Ecuador', 'Panama'],
      uk: ['Колумбія', 'Венесуела', 'Еквадор', 'Панама'],
    },
    reward: { en: '+20% Income & Movement Speed', uk: '+20% доходу та швидкості руху' },
    buffs: { taxBonusPct: 20, armySpeedPct: 20 },
    flag: { colors: ['#e5b832', '#1f4f9e', '#b8292f'], layout: 'h', emblemColor: '#f5e19e' },
    mapColor: '#b59238',
  },
  {
    id: 'form_inca',
    regionGroup: 'americas',
    title: { en: 'Inca Empire', uk: 'Імперія Інків' },
    region: { en: 'Peru, Bolivia, Ecuador, Chile', uk: 'Перу, Болівія, Еквадор, Чилі' },
    requiredCodes: ['PE', 'BO', 'EC', 'CL'],
    requiredLabels: {
      en: ['Peru', 'Bolivia', 'Ecuador', 'Chile'],
      uk: ['Перу', 'Болівія', 'Еквадор', 'Чилі'],
    },
    reward: { en: '+25% Home Defense · +15% Industry', uk: '+25% захисту території · +15% виробництва' },
    buffs: { armyDefensePct: 25, factoryProdPct: 15 },
    flag: { colors: ['#b8292f', '#e5b842', '#257042'], layout: 'h', emblemColor: '#f5d259' },
    mapColor: '#a65046',
  },
];

export interface FormableProgressResult {
  controlledCodes: string[];
  missingCodes: string[];
  count: number;
  total: number;
  ready: boolean;
}

/**
 * Evaluates which required countries' original provinces are currently controlled by `playerCountryId`.
 * Uses original country ID lookup via COUNTRY_META so forming a nation never corrupts progress tracking.
 */
export function evaluateFormableProgress(
  formable: FormableNationDef,
  world: GeneratedVoronoiWorld,
  playerCountryId: string
): FormableProgressResult {
  const controlledByCode = new Map<string, { owned: number; total: number }>();

  for (const prov of world.provinces) {
    if (!prov) continue;
    const origCountry = world.countryById.get(prov.originalCountryId);
    const code = (
      prov.countryMeta?.code ??
      origCountry?.meta.code ??
      ''
    ).toUpperCase();
    if (!code || !formable.requiredCodes.includes(code)) continue;
    const entry = controlledByCode.get(code) ?? { owned: 0, total: 0 };
    entry.total += 1;
    if (prov.countryId === playerCountryId) {
      entry.owned += 1;
    }
    controlledByCode.set(code, entry);
  }

  const controlledCodes: string[] = [];
  const missingCodes: string[] = [];

  for (const code of formable.requiredCodes) {
    const entry = controlledByCode.get(code);
    if (entry && entry.total > 0 && entry.owned >= entry.total) {
      controlledCodes.push(code);
    } else {
      missingCodes.push(code);
    }
  }

  return {
    controlledCodes,
    missingCodes,
    count: controlledCodes.length,
    total: formable.requiredCodes.length,
    ready: controlledCodes.length >= formable.requiredCodes.length,
  };
}
