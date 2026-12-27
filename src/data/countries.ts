/**
 * Localized Ukrainian & English country names, ISO codes, and muted
 * HOI4-inspired grand-strategy political map colors (keyed by ISO numeric ID
 * used in world-atlas/countries-50m.json).
 */

export interface SeparatistFlagSpec {
  colors: [string, string, string];
  layout: 'h' | 'v' | 'diag';
  emblemColor: string;
}

export interface FormableFlagSpec {
  colors: [string, string, string];
  layout: 'h' | 'v' | 'diag' | 'cross';
  emblemColor: string;
}

export interface CountryMeta {
  en: string;
  uk: string;
  code: string;
  color: string;
  isFreeState?: boolean;
  separatistFlag?: SeparatistFlagSpec;
  formableFlag?: FormableFlagSpec;
}

// Dignified, desaturated HOI4-style political palette fallback for countries
// without a hand-tuned color below.
const MUTED_PALETTE = [
  '#4d7ba6', // steel azure
  '#63996c', // emerald sage
  '#b56a50', // terracotta
  '#3e9ca3', // turquoise teal
  '#b89b4d', // ochre gold
  '#9e5a72', // dusty rose
  '#5a7d60', // forest green
  '#c48a54', // warm amber
  '#5c6ea3', // cobalt slate
  '#a6534e', // crimson clay
  '#6a9685', // seafoam jade
  '#8c7862', // warm sandstone
];

export const COUNTRY_META: Record<string, CountryMeta> = {
  // Europe
  '804': { en: 'Ukraine', uk: 'Україна', code: 'UA', color: '#3b74b5' },
  '616': { en: 'Poland', uk: 'Польща', code: 'PL', color: '#c44d4d' },
  '276': { en: 'Germany', uk: 'Німеччина', code: 'DE', color: '#5c6975' },
  '250': { en: 'France', uk: 'Франція', code: 'FR', color: '#3c629c' },
  '826': { en: 'United Kingdom', uk: 'Велика Британія', code: 'GB', color: '#a83e49' },
  '380': { en: 'Italy', uk: 'Італія', code: 'IT', color: '#459460' },
  '724': { en: 'Spain', uk: 'Іспанія', code: 'ES', color: '#c7933e' },
  '620': { en: 'Portugal', uk: 'Португалія', code: 'PT', color: '#4d8a6f' },
  '642': { en: 'Romania', uk: 'Румунія', code: 'RO', color: '#c4ab47' },
  '498': { en: 'Moldova', uk: 'Молдова', code: 'MD', color: '#a86b4a' },
  '112': { en: 'Belarus', uk: 'Білорусь', code: 'BY', color: '#618054' },
  '348': { en: 'Hungary', uk: 'Угорщина', code: 'HU', color: '#789658' },
  '203': { en: 'Czechia', uk: 'Чехія', code: 'CZ', color: '#4f7696' },
  '703': { en: 'Slovakia', uk: 'Словаччина', code: 'SK', color: '#6d78a3' },
  '040': { en: 'Austria', uk: 'Австрія', code: 'AT', color: '#b56060' },
  '756': { en: 'Switzerland', uk: 'Швейцарія', code: 'CH', color: '#bd4848' },
  '528': { en: 'Netherlands', uk: 'Нідерланди', code: 'NL', color: '#c97a3e' },
  '056': { en: 'Belgium', uk: 'Бельгія', code: 'BE', color: '#a8924c' },
  '442': { en: 'Luxembourg', uk: 'Люксембург', code: 'LU', color: '#588fa1' },
  '208': { en: 'Denmark', uk: 'Данія', code: 'DK', color: '#a6544f' },
  '578': { en: 'Norway', uk: 'Норвегія', code: 'NO', color: '#476894' },
  '752': { en: 'Sweden', uk: 'Швеція', code: 'SE', color: '#3f7da6' },
  '246': { en: 'Finland', uk: 'Фінляндія', code: 'FI', color: '#8aa4b8' },
  '233': { en: 'Estonia', uk: 'Естонія', code: 'EE', color: '#497fa8' },
  '428': { en: 'Latvia', uk: 'Латвія', code: 'LV', color: '#9c4c58' },
  '440': { en: 'Lithuania', uk: 'Литва', code: 'LT', color: '#b39947' },
  '372': { en: 'Ireland', uk: 'Ірландія', code: 'IE', color: '#4b8f5c' },
  '352': { en: 'Iceland', uk: 'Ісландія', code: 'IS', color: '#7a94a8' },
  '100': { en: 'Bulgaria', uk: 'Болгарія', code: 'BG', color: '#36a6a8' },
  '300': { en: 'Greece', uk: 'Греція', code: 'GR', color: '#7ca3bf' },
  '688': { en: 'Serbia', uk: 'Сербія', code: 'RS', color: '#c74848' },
  '191': { en: 'Croatia', uk: 'Хорватія', code: 'HR', color: '#4d7fad' },
  '705': { en: 'Slovenia', uk: 'Словенія', code: 'SI', color: '#619679' },
  '070': { en: 'Bosnia & Herz.', uk: 'Боснія і Герц.', code: 'BA', color: '#7a8a99' },
  '499': { en: 'Montenegro', uk: 'Чорногорія', code: 'ME', color: '#c95c50' },
  '807': { en: 'North Macedonia', uk: 'Пн. Македонія', code: 'MK', color: '#cc584b' },
  '008': { en: 'Albania', uk: 'Албанія', code: 'AL', color: '#cc4545' },
  '196': { en: 'Cyprus', uk: 'Кіпр', code: 'CY', color: '#ba9452' },
  '470': { en: 'Malta', uk: 'Мальта', code: 'MT', color: '#a86056' },
  '020': { en: 'Andorra', uk: 'Андорра', code: 'AD', color: '#9c7d4d' },
  '438': { en: 'Liechtenstein', uk: 'Ліхтенштейн', code: 'LI', color: '#58759c' },
  '674': { en: 'San Marino', uk: 'Сан-Марино', code: 'SM', color: '#628fa6' },
  '492': { en: 'Monaco', uk: 'Монако', code: 'MC', color: '#c44545' },
  '336': { en: 'Vatican City', uk: 'Ватикан', code: 'VA', color: '#e3c456' },

  // Eurasia & Middle East
  '643': { en: 'Russia', uk: 'Росія', code: 'RU', color: '#537857' },
  '792': { en: 'Turkey', uk: 'Туреччина', code: 'TR', color: '#b57b47' },
  '268': { en: 'Georgia', uk: 'Грузія', code: 'GE', color: '#ad5e5c' },
  '051': { en: 'Armenia', uk: 'Вірменія', code: 'AM', color: '#b87646' },
  '031': { en: 'Azerbaijan', uk: 'Азербайджан', code: 'AZ', color: '#3b8f96' },
  '398': { en: 'Kazakhstan', uk: 'Казахстан', code: 'KZ', color: '#599499' },
  '860': { en: 'Uzbekistan', uk: 'Узбекистан', code: 'UZ', color: '#9c9254' },
  '795': { en: 'Turkmenistan', uk: 'Туркменістан', code: 'TM', color: '#5d8a64' },
  '417': { en: 'Kyrgyzstan', uk: 'Киргизстан', code: 'KG', color: '#a86454' },
  '762': { en: 'Tajikistan', uk: 'Таджикистан', code: 'TJ', color: '#7c8f59' },
  '364': { en: 'Iran', uk: 'Іран', code: 'IR', color: '#5f8a58' },
  '368': { en: 'Iraq', uk: 'Ірак', code: 'IQ', color: '#a6915c' },
  '760': { en: 'Syria', uk: 'Сирія', code: 'SY', color: '#997a5a' },
  '400': { en: 'Jordan', uk: 'Йорданія', code: 'JO', color: '#b39562' },
  '422': { en: 'Lebanon', uk: 'Ліван', code: 'LB', color: '#9c5a52' },
  '376': { en: 'Israel', uk: 'Ізраїль', code: 'IL', color: '#4576b0' },
  '275': { en: 'Palestine', uk: 'Палестина', code: 'PS', color: '#5f8556' },
  '682': { en: 'Saudi Arabia', uk: 'Саудівська Аравія', code: 'SA', color: '#568551' },
  '887': { en: 'Yemen', uk: 'Ємен', code: 'YE', color: '#a87852' },
  '512': { en: 'Oman', uk: 'Оман', code: 'OM', color: '#948361' },
  '784': { en: 'UAE', uk: 'ОАЕ', code: 'AE', color: '#6b8f7a' },
  '634': { en: 'Qatar', uk: 'Катар', code: 'QA', color: '#9c4e63' },
  '414': { en: 'Kuwait', uk: 'Кувейт', code: 'KW', color: '#4e8f8a' },
  '048': { en: 'Bahrain', uk: 'Бахрейн', code: 'BH', color: '#ad5358' },
  '004': { en: 'Afghanistan', uk: 'Афганістан', code: 'AF', color: '#947458' },

  // Asia & Oceania
  '156': { en: 'China', uk: 'Китай', code: 'CN', color: '#947349' },
  '496': { en: 'Mongolia', uk: 'Монголія', code: 'MN', color: '#786858' },
  '356': { en: 'India', uk: 'Індія', code: 'IN', color: '#9c7856' },
  '586': { en: 'Pakistan', uk: 'Пакистан', code: 'PK', color: '#527058' },
  '050': { en: 'Bangladesh', uk: 'Бангладеш', code: 'BD', color: '#4c7361' },
  '524': { en: 'Nepal', uk: 'Непал', code: 'NP', color: '#825856' },
  '064': { en: 'Bhutan', uk: 'Бутан', code: 'BT', color: '#91744e' },
  '144': { en: 'Sri Lanka', uk: 'Шрі-Ланка', code: 'LK', color: '#697859' },
  '392': { en: 'Japan', uk: 'Японія', code: 'JP', color: '#8c4c53' },
  '410': { en: 'South Korea', uk: 'Південна Корея', code: 'KR', color: '#4e6f8c' },
  '408': { en: 'North Korea', uk: 'Північна Корея', code: 'KP', color: '#6e5151' },
  '158': { en: 'Taiwan', uk: 'Тайвань', code: 'TW', color: '#547885' },
  '704': { en: 'Vietnam', uk: 'В’єтнам', code: 'VN', color: '#7c5c50' },
  '764': { en: 'Thailand', uk: 'Таїланд', code: 'TH', color: '#667580' },
  '104': { en: 'Myanmar', uk: 'М’янма', code: 'MM', color: '#7a7554' },
  '418': { en: 'Laos', uk: 'Лаос', code: 'LA', color: '#667359' },
  '116': { en: 'Cambodia', uk: 'Камбоджа', code: 'KH', color: '#7d685c' },
  '458': { en: 'Malaysia', uk: 'Малайзія', code: 'MY', color: '#566d78' },
  '702': { en: 'Singapore', uk: 'Сінгапур', code: 'SG', color: '#8c5358' },
  '360': { en: 'Indonesia', uk: 'Індонезія', code: 'ID', color: '#825d52' },
  '608': { en: 'Philippines', uk: 'Філіппіни', code: 'PH', color: '#537380' },
  '096': { en: 'Brunei', uk: 'Бруней', code: 'BN', color: '#8a7a52' },
  '626': { en: 'Timor-Leste', uk: 'Східний Тимор', code: 'TL', color: '#80664e' },
  '036': { en: 'Australia', uk: 'Австралія', code: 'AU', color: '#7d7255' },
  '554': { en: 'New Zealand', uk: 'Нова Зеландія', code: 'NZ', color: '#526e69' },
  '598': { en: 'Papua New Guinea', uk: 'Папуа Нова Гвінея', code: 'PG', color: '#667359' },

  // North & Central America
  '840': { en: 'United States', uk: 'США', code: 'US', color: '#4c678a' },
  '124': { en: 'Canada', uk: 'Канада', code: 'CA', color: '#875658' },
  '484': { en: 'Mexico', uk: 'Мексика', code: 'MX', color: '#59755a' },
  '304': { en: 'Greenland', uk: 'Гренландія', code: 'GL', color: '#73828a' },
  '192': { en: 'Cuba', uk: 'Куба', code: 'CU', color: '#785a5e' },
  '332': { en: 'Haiti', uk: 'Гаїті', code: 'HT', color: '#5e6b80' },
  '214': { en: 'Dominican Rep.', uk: 'Домінікана', code: 'DO', color: '#805e5a' },
  '388': { en: 'Jamaica', uk: 'Ямайка', code: 'JM', color: '#7a754c' },
  '320': { en: 'Guatemala', uk: 'Гватемала', code: 'GT', color: '#5c757d' },
  '084': { en: 'Belize', uk: 'Беліз', code: 'BZ', color: '#5e7366' },
  '340': { en: 'Honduras', uk: 'Гондурас', code: 'HN', color: '#687082' },
  '222': { en: 'El Salvador', uk: 'Сальвадор', code: 'SV', color: '#566d8a' },
  '558': { en: 'Nicaragua', uk: 'Нікарагуа', code: 'NI', color: '#75665a' },
  '188': { en: 'Costa Rica', uk: 'Коста-Рика', code: 'CR', color: '#56786b' },
  '591': { en: 'Panama', uk: 'Панама', code: 'PA', color: '#826b5c' },
  '630': { en: 'Puerto Rico', uk: 'Пуерто-Рико', code: 'PR', color: '#6b667d' },
  '044': { en: 'Bahamas', uk: 'Багами', code: 'BS', color: '#587882' },
  '780': { en: 'Trinidad & Tobago', uk: 'Тринідад і Тобаго', code: 'TT', color: '#7d5656' },

  // South America
  '076': { en: 'Brazil', uk: 'Бразилія', code: 'BR', color: '#4f7354' },
  '032': { en: 'Argentina', uk: 'Аргентина', code: 'AR', color: '#5d7c94' },
  '152': { en: 'Chile', uk: 'Чилі', code: 'CL', color: '#825558' },
  '170': { en: 'Colombia', uk: 'Колумбія', code: 'CO', color: '#8f7e4d' },
  '862': { en: 'Venezuela', uk: 'Венесуела', code: 'VE', color: '#7a5f58' },
  '604': { en: 'Peru', uk: 'Перу', code: 'PE', color: '#8c6052' },
  '218': { en: 'Ecuador', uk: 'Еквадор', code: 'EC', color: '#6e7c56' },
  '068': { en: 'Bolivia', uk: 'Болівія', code: 'BO', color: '#756f54' },
  '600': { en: 'Paraguay', uk: 'Парагвай', code: 'PY', color: '#5e707a' },
  '858': { en: 'Uruguay', uk: 'Уругвай', code: 'UY', color: '#5a7387' },
  '328': { en: 'Guyana', uk: 'Гаяна', code: 'GY', color: '#5e755c' },
  '740': { en: 'Suriname', uk: 'Суринам', code: 'SR', color: '#6f7358' },
  '238': { en: 'Falkland Islands', uk: 'Фолклендські о-ви', code: 'FK', color: '#69727d' },

  // Africa
  '818': { en: 'Egypt', uk: 'Єгипет', code: 'EG', color: '#948058' },
  '434': { en: 'Libya', uk: 'Лівія', code: 'LY', color: '#78735b' },
  '788': { en: 'Tunisia', uk: 'Туніс', code: 'TN', color: '#8a5d52' },
  '012': { en: 'Algeria', uk: 'Алжир', code: 'DZ', color: '#5c705d' },
  '504': { en: 'Morocco', uk: 'Марокко', code: 'MA', color: '#85584e' },
  '732': { en: 'Western Sahara', uk: 'Західна Сахара', code: 'EH', color: '#8a7c64' },
  '478': { en: 'Mauritania', uk: 'Мавританія', code: 'MR', color: '#7a7059' },
  '466': { en: 'Mali', uk: 'Малі', code: 'ML', color: '#857054' },
  '562': { en: 'Niger', uk: 'Нігер', code: 'NE', color: '#8a775e' },
  '148': { en: 'Chad', uk: 'Чад', code: 'TD', color: '#6e6a59' },
  '729': { en: 'Sudan', uk: 'Судан', code: 'SD', color: '#827158' },
  '728': { en: 'South Sudan', uk: 'Південний Судан', code: 'SS', color: '#616e5e' },
  '231': { en: 'Ethiopia', uk: 'Ефіопія', code: 'ET', color: '#5e7355' },
  '232': { en: 'Eritrea', uk: 'Еритрея', code: 'ER', color: '#7d625a' },
  '262': { en: 'Djibouti', uk: 'Джибуті', code: 'DJ', color: '#58707d' },
  '706': { en: 'Somalia', uk: 'Сомалі', code: 'SO', color: '#597485' },
  '404': { en: 'Kenya', uk: 'Кенія', code: 'KE', color: '#7a5d54' },
  '834': { en: 'Tanzania', uk: 'Танзанія', code: 'TZ', color: '#5a7361' },
  '800': { en: 'Uganda', uk: 'Уганда', code: 'UG', color: '#7d7250' },
  '646': { en: 'Rwanda', uk: 'Руанда', code: 'RW', color: '#5a7578' },
  '108': { en: 'Burundi', uk: 'Бурунді', code: 'BI', color: '#78605e' },
  '180': { en: 'DR Congo', uk: 'ДР Конго', code: 'CD', color: '#4f6d5a' },
  '178': { en: 'Congo', uk: 'Конго', code: 'CG', color: '#687559' },
  '140': { en: 'Central African Rep.', uk: 'ЦАР', code: 'CF', color: '#7a685b' },
  '120': { en: 'Cameroon', uk: 'Камерун', code: 'CM', color: '#5e755c' },
  '266': { en: 'Gabon', uk: 'Габон', code: 'GA', color: '#59756d' },
  '226': { en: 'Eq. Guinea', uk: 'Екв. Гвінея', code: 'GQ', color: '#6b7561' },
  '566': { en: 'Nigeria', uk: 'Нігерія', code: 'NG', color: '#4c7056' },
  '204': { en: 'Benin', uk: 'Бенін', code: 'BJ', color: '#7d7452' },
  '768': { en: 'Togo', uk: 'Того', code: 'TG', color: '#6b7556' },
  '288': { en: 'Ghana', uk: 'Гана', code: 'GH', color: '#856e4f' },
  '384': { en: "Côte d'Ivoire", uk: 'Кот-д’Івуар', code: 'CI', color: '#856c56' },
  '430': { en: 'Liberia', uk: 'Ліберія', code: 'LR', color: '#785a5e' },
  '694': { en: 'Sierra Leone', uk: 'Сьєрра-Леоне', code: 'SL', color: '#5c7566' },
  '324': { en: 'Guinea', uk: 'Гвінея', code: 'GN', color: '#7a6f54' },
  '624': { en: 'Guinea-Bissau', uk: 'Гвінея-Бісау', code: 'GW', color: '#786252' },
  '686': { en: 'Senegal', uk: 'Сенегал', code: 'SN', color: '#617859' },
  '270': { en: 'Gambia', uk: 'Гамбія', code: 'GM', color: '#785956' },
  '854': { en: 'Burkina Faso', uk: 'Буркіна-Фасо', code: 'BF', color: '#7d6254' },
  '024': { en: 'Angola', uk: 'Ангола', code: 'AO', color: '#7c5c52' },
  '894': { en: 'Zambia', uk: 'Замбія', code: 'ZM', color: '#637558' },
  '454': { en: 'Malawi', uk: 'Малаві', code: 'MW', color: '#735f5e' },
  '508': { en: 'Mozambique', uk: 'Мозамбік', code: 'MZ', color: '#5c7066' },
  '716': { en: 'Zimbabwe', uk: 'Зімбабве', code: 'ZW', color: '#7d7354' },
  '072': { en: 'Botswana', uk: 'Ботсвана', code: 'BW', color: '#5c7a85' },
  '516': { en: 'Namibia', uk: 'Намібія', code: 'NA', color: '#85755c' },
  '710': { en: 'South Africa', uk: 'ПАР', code: 'ZA', color: '#53735e' },
  '426': { en: 'Lesotho', uk: 'Лесото', code: 'LS', color: '#586e82' },
  '748': { en: 'Eswatini', uk: 'Есватіні', code: 'SZ', color: '#78636b' },
  '450': { en: 'Madagascar', uk: 'Мадагаскар', code: 'MG', color: '#806354' },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getCountryMeta(id: string, fallbackName?: string): CountryMeta {
  const paddedId = id.padStart(3, '0');
  if (COUNTRY_META[paddedId]) return COUNTRY_META[paddedId];
  if (COUNTRY_META[id]) return COUNTRY_META[id];

  const name = fallbackName?.trim() || `Territory ${id}`;
  const hash = hashString(`${id}:${name}`);
  const color = MUTED_PALETTE[hash % MUTED_PALETTE.length];
  const code = name
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 2)
    .toUpperCase()
    .padEnd(2, 'X');

  return {
    en: name,
    uk: name,
    code,
    color,
  };
}
