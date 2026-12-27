import { MAJOR_CITIES } from '../data/cities';
import type { Language } from '../data/content';
import type { ActiveWar } from '../data/strategyData';
import type { CountryData, GeneratedVoronoiWorld } from '../map/provinceGenerator';
import type { WorldAiBrainState } from './aiController';
import type { NewsIllustrationId } from '../components/panels/NewsIllustrations';

export type WorldNewsCategory =
  | 'frontline'
  | 'diplomacy'
  | 'economy'
  | 'upheaval'
  | 'satire'
  | 'record';

export interface WorldNewsIssue {
  id: string;
  issueNumber: number;
  day: number;
  category: WorldNewsCategory;
  kicker: { en: string; uk: string };
  headline: { en: string; uk: string };
  subheadline: { en: string; uk: string };
  body: { en: string[]; uk: string[] };
  caption: { en: string; uk: string };
  breaking: boolean;
  read: boolean;
  countryCode?: string;
  illustration?: NewsIllustrationId;
}

export type NewsRegion = 'europe' | 'middle_east' | 'asia' | 'africa' | 'americas';

export interface WorldNewsTracker {
  issueNumber: number;
  lastSatireDay: number;
  lastFrontlineDay: number;
  lastRecordDay: number;
  capturedCountByWar: Map<string, number>;
  announcedCities: Set<string>;
  announcedWars: Set<string>;
  announcedRecords: Set<string>;
  lastHeadlineUk: string;
  lastHeadlineEn: string;
  recentHeadlinesUk: string[];
  recentHeadlinesEn: string[];
  lastTemplateId: string;
  recentTemplateIds: string[];
  cityFirstOwnerByProvId: Map<number, string>;
  cityByProvinceId: Map<number, { en: string; uk: string; isCapital: boolean }> | null;
}

const MAX_RECENT_TEMPLATES = 20;

export function createWorldNewsTracker(): WorldNewsTracker {
  return {
    issueNumber: 1,
    lastSatireDay: -10,
    lastFrontlineDay: -10,
    lastRecordDay: -10,
    capturedCountByWar: new Map(),
    announcedCities: new Set(),
    announcedWars: new Set(),
    announcedRecords: new Set(),
    lastHeadlineUk: '',
    lastHeadlineEn: '',
    recentHeadlinesUk: [],
    recentHeadlinesEn: [],
    lastTemplateId: '',
    recentTemplateIds: [],
    cityFirstOwnerByProvId: new Map(),
    cityByProvinceId: null,
  };
}

export function createOpeningNewsIssue(day: number): WorldNewsIssue {
  return {
    id: 'news_opening_1',
    issueNumber: 1,
    day,
    category: 'satire',
    kicker: {
      en: 'Geneva & Brussels Dispatch',
      uk: 'Спецвипуск · Женева та Брюссель',
    },
    headline: {
      en: 'World Leaders Sign Historic Pact to Stay Calm and Keep Watching',
      uk: 'Світові лідери підписали історичний меморандум про глибоку пильність',
    },
    subheadline: {
      en: 'Emergency summits remain on standby as capitals monitor borders and espresso budgets.',
      uk: 'Екстрені саміти переведено в режим готовності, доки дипломати уточнюють шрифт для майбутніх комюніке.',
    },
    body: {
      en: [
        'At dawn across Europe and beyond, ministries of foreign affairs opened a fresh fiscal year with cautiously optimistic speeches, unratified maps, and an upgraded supply of heavy linen stationery.',
        'Brussels confirmed that its crisis-response committee is fully staffed and ready to issue Level-3 concern memos within forty-eight hours of any unscheduled border revision.',
        'Economists note that industrial capacity remains scarce across most capitals, urging leaders to invest wisely before mobilizing large land formations.',
      ],
      uk: [
        'На світанку у столицях світу міністерства закордонних справ розпочали новий рік обережними заявами, свіжими мапами й оновленим запасом паперу для нот протесту.',
        'У Брюсселі запевнили, що антикризовий комітет працює у повному складі та готовий випустити заяву третього рівня стурбованості вже за сорок вісім годин після будь-якої зміни кордонів.',
        'Аналітики наголошують: стартової промисловості бракує майже всім державам, тож лідерам радять спершу зміцнити економіку, перш ніж розгортати великі наступальні угруповання.',
      ],
    },
    caption: {
      en: 'Fig. 1 — Plenary hall of the Permanent Committee on Deep Concern before the first crisis.',
      uk: 'Рис. 1 — Пленарна зала Постійного комітету з глибокої стурбованості напередодні перших подій.',
    },
    breaking: false,
    read: false,
    illustration: 'empty_un_hall',
  };
}

interface RegionalNewsTemplate {
  id: string;
  region: NewsRegion;
  kicker: { en: string; uk: string };
  headline: (agg: string, vic: string, loc: string, level: number) => { en: string; uk: string };
  subheadline: (agg: string, vic: string) => { en: string; uk: string };
  body: (agg: string, vic: string, loc: string, level: number) => { en: string[]; uk: string[] };
}

const REGION_TEMPLATES: RegionalNewsTemplate[] = [
  // === EUROPE (6) ===
  {
    id: 'eu_concern_gauge',
    region: 'europe',
    kicker: { en: 'Brussels Column · Europe', uk: 'Колонка з Брюсселя · Європа' },
    headline: (_agg, _vic, loc, level) => ({
      en: `Brussels Reaches Record Level ${level} of Deep Concern Near ${loc}`,
      uk: `Брюссель зафіксував рекордний ${level}-й рівень глибокої стурбованості — ${loc}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Ministers condemn escalation involving ${agg} and ${vic} in a strongly worded PDF.`,
      uk: `Міністри рішуче засудили ескалацію за участю країн ${agg} та ${vic} у затвердженому PDF-документі.`,
    }),
    body: (agg, vic, loc, level) => ({
      en: [
        `Following developments near ${loc}, European diplomats voted to raise the continental concern gauge to Level ${level}.`,
        `Delegates urged both ${agg} and ${vic} to show restraint while a working group debates sharper adjectives.`,
      ],
      uk: [
        `Після загострення ситуації (${loc}) дипломати ЄС одноголосно підняли шкалу стурбованості до рівня ${level}.`,
        `Представники закликали країни ${agg} та ${vic} до стриманості, доки робоча група погоджує формулювання «глибоко прикро».`,
      ],
    }),
  },
  {
    id: 'eu_font_summit',
    region: 'europe',
    kicker: { en: 'EU Summit · Europe', uk: 'Екстрений саміт · Європа' },
    headline: (agg) => ({
      en: `EU Summit Spends 12 Hours Choosing Font for Resolution on ${agg}`,
      uk: `Саміт ЄС 12 годин обирав шрифт для резолюції щодо держави ${agg}`,
    }),
    subheadline: () => ({
      en: 'Times New Roman narrowly defeated Arial after midnight negotiations.',
      uk: 'Шрифт Times New Roman із мінімальною перевагою переміг Arial після нічних дебатів.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `An overnight meeting addressing the conflict involving ${agg} and ${vic} (${loc}) stalled over margins and line spacing.`,
        `Officials praised the document as a triumph of institutional unity with no firm deadlines.`,
      ],
      uk: [
        `Нічне засідання щодо конфлікту за участю країн ${agg} та ${vic} (${loc}) на дванадцять годин зосередилося на виборі відступів та шрифту.`,
        `Урядовці назвали документ «зразком єдності», залишивши жирний курсив для фінального заклику до миру.`,
      ],
    }),
  },
  {
    id: 'eu_subcommittee',
    region: 'europe',
    kicker: { en: 'Geneva Dispatch · Europe', uk: 'Женевський вісник · Європа' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `European Council Creates Subcommittee #${level} to Monitor Borders`,
      uk: `Європейська рада створила підкомітет №${level} для моніторингу кордонів`,
    }),
    subheadline: (agg, vic) => ({
      en: `Report promised once fighting between ${agg} and ${vic} pauses.`,
      uk: `Проміжний звіт обіцяють опублікувати після стабілізації фронту між країнами ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc, level) => ({
      en: [
        `Responding to events near ${loc}, diplomats inaugurated Subcommittee #${level} to draft weekly memos.`,
        `Critics wondered if another panel will deter ${agg} in its standoff against ${vic}.`,
      ],
      uk: [
        `Реагуючи на події (${loc}), дипломати урочисто відкрили підкомітет №${level} із мандатом готувати щотижневі огляди.`,
        `Аналітики сумніваються, що нові меморандуми вплинуть на конфлікт за участю країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'eu_espresso_crisis',
    region: 'europe',
    kicker: { en: 'Diplomatic Chronicle · Europe', uk: 'Дипломатична хроніка · Європа' },
    headline: (agg, vic) => ({
      en: `Talks Over ${agg}–${vic} Crisis Paused After Espresso Shortage in Brussels`,
      uk: `Переговори щодо конфлікту країн ${agg} та ${vic} призупинили до вівторка`,
    }),
    subheadline: () => ({
      en: 'Delegates agree that calm reflection requires fresh coffee and thicker folders.',
      uk: 'Делегати зійшлися на думці, що стратегічна пауза сприятиме виваженим заявам.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Crisis negotiators tracking ${loc} adjourned early after confirming their draft communique still lacked consensus.`,
        `Both ${agg} and ${vic} received copies of the unfinished press release by courier.`,
      ],
      uk: [
        `Учасники переговорів щодо подій (${loc}) оголосили технічну перерву після трьох раундів редагування преамбули.`,
        `До столиць країн ${agg} та ${vic} надіслали проєкт комюніке з поміткою «у стадії узгодження».`,
      ],
    }),
  },
  {
    id: 'eu_energy_corridor',
    region: 'europe',
    kicker: { en: 'Continental Markets · Europe', uk: 'Ринки Європи · Економіка' },
    headline: (_agg, vic) => ({
      en: `Rail & Energy Insurers Reprice Routes Bordering ${vic}`,
      uk: `Європейські страховики переглянули тарифи на маршрутах біля країни ${vic}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Logistics desks react to mobilization involving ${agg} and ${vic}.`,
      uk: `Бізнес реагує на напруженість за участю країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Freight operators diverted shipments after escalation reported near ${loc}.`,
        `Trade ministries warned that prolonged friction between ${agg} and ${vic} will tighten industrial supply.`,
      ],
      uk: [
        `Транспортні компанії змінили логістичні коридори після загострення (${loc}).`,
        `У міністерствах торгівлі попереджають: тривале протистояння держав ${agg} та ${vic} ускладнює постачання ресурсів.`,
      ],
    }),
  },
  {
    id: 'eu_strasbourg_vote',
    region: 'europe',
    kicker: { en: 'Strasbourg Dispatch · Europe', uk: 'Страсбурзький огляд · Європа' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Assembly Passes Symbolic Motion #${level} Urging ${agg} to "Reconsider Tone"`,
      uk: `Асамблея ухвалила резолюцію №${level} із закликом до держави ${agg} «змінити риторику»`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Non-binding text expresses full solidarity with the citizens of ${vic}.`,
      uk: `Документ має рекомендаційний характер і висловлює солідарність із країною ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `With applause from three balconies, delegates endorsed a non-binding text addressing ${loc}.`,
        `Military observers note the motion carries no enforcement clause affecting ${agg} or ${vic}.`,
      ],
      uk: [
        `Під оплески присутніх делегати підтримали текст, присвячений останнім подіям (${loc}).`,
        `Військові експерти наголошують, що рішення не містить санкційних механізмів щодо країн ${agg} та ${vic}.`,
      ],
    }),
  },

  // === MIDDLE EAST (6) ===
  {
    id: 'me_strait_alert',
    region: 'middle_east',
    kicker: { en: 'Middle East Desk · Shipping', uk: 'Близький Схід · Судноплавство' },
    headline: (agg, vic) => ({
      en: `Maritime Insurers Raise Alert as ${agg} and ${vic} Trade Warnings`,
      uk: `Морські перевізники б’ють на сполох через загострення між країнами ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Oil tankers slow along regional straits while diplomats schedule emergency calls.',
      uk: 'Танкери знижують швидкість у протоках, а дипломати терміново узгоджують позиції.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Regional shipping monitors issued caution notices following tensions near ${loc}.`,
        `Energy desks fear disruption if the clash between ${agg} and ${vic} widens toward coastal terminals.`,
      ],
      uk: [
        `Служби моніторингу видали попередження для торгового флоту у зв’язку з подіями (${loc}).`,
        `Енергетичні біржі побоюються перебоїв постачання, якщо конфлікт за участю країн ${agg} та ${vic} охопить узбережжя.`,
      ],
    }),
  },
  {
    id: 'me_oil_spike',
    region: 'middle_east',
    kicker: { en: 'Energy Bulletin · Middle East', uk: 'Енергоогляд · Близький Схід' },
    headline: (_agg, _vic, loc, level) => ({
      en: `Crude Futures Jump ${level % 9 + 3}% After Flare-Up Near ${loc}`,
      uk: `Ціни на нафту зросли на ${level % 9 + 3}% після загострення (${loc})`,
    }),
    subheadline: (agg, vic) => ({
      en: `Traders price in prolonged confrontation between ${agg} and ${vic}.`,
      uk: `Трейдери закладають у ціну ризик тривалого протистояння країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Benchmark crude jumped sharply during morning trading as reports arrived from ${loc}.`,
        `Refiners across Europe and Asia are auditing strategic stockpiles in response to moves by ${agg} and ${vic}.`,
      ],
      uk: [
        `Котирування пального різко пішли вгору після ранкових повідомлень із фронту (${loc}).`,
        `Імпортери перевіряють стратегічні резерви на тлі конфлікту за участю країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'me_regional_envoy',
    region: 'middle_east',
    kicker: { en: 'Regional Diplomacy · Middle East', uk: 'Дипломатія · Близький Схід' },
    headline: (agg, vic) => ({
      en: `Special Envoys Shuttle Between ${agg} and ${vic} Without Joint Statement`,
      uk: `Спецпосланці провели переговори з країнами ${agg} та ${vic} без спільної заяви`,
    }),
    subheadline: () => ({
      en: 'Both sides thanked mediators and reaffirmed conflicting maps.',
      uk: 'Сторони подякували посередникам, але зберегли власні вимоги.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Shuttle diplomacy over ${loc} concluded late Friday with no ceasefire draft agreed.`,
        `Officials say channels remain open between ${agg} and ${vic} despite escalating rhetoric.`,
      ],
      uk: [
        `Човникова дипломатія щодо ситуації (${loc}) завершилася без погодженого проєкту перемир’я.`,
        `Водночас канали зв’язку між країнами ${agg} та ${vic} формально залишаються відкритими.`,
      ],
    }),
  },
  {
    id: 'me_airspace_notice',
    region: 'middle_east',
    kicker: { en: 'Aviation Advisory · Middle East', uk: 'Авіаогляд · Близький Схід' },
    headline: (_agg, vic) => ({
      en: `Civil Airlines Reroute Flights Around Airspace of ${vic}`,
      uk: `Авіакомпанії змінили маршрути в обхід простору країни ${vic}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Flight corridors lengthen amid clashes involving ${agg} and ${vic}.`,
      uk: `Час перельотів зріс через бойові дії за участю країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Major carriers issued updated flight plans avoiding sectors near ${loc}.`,
        `Safety regulators said advisories remain active until tensions between ${agg} and ${vic} subside.`,
      ],
      uk: [
        `Провідні перевізники скоригували маршрути, оминаючи небезпечний район (${loc}).`,
        `Регулятори триматимуть обмеження в силі до зниження напруженості між країнами ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'me_desert_logistics',
    region: 'middle_east',
    kicker: { en: 'Defense Brief · Middle East', uk: 'Військовий огляд · Близький Схід' },
    headline: (agg, vic) => ({
      en: `Analysts Highlight Supply Challenges in Campaign Between ${agg} and ${vic}`,
      uk: `Експерти вказують на складну логістику кампанії країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Water, fuel, and road junctions shape every operational push.',
      uk: 'Пальне та дорожні вузли стають вирішальними для обох армій.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Military journals examining ${loc} emphasize the cost of sustaining mechanized columns across arid terrain.`,
        `Commanders serving ${agg} and ${vic} face growing pressure to secure urban depots.`,
      ],
      uk: [
        `Аналітичні видання, описуючи бої (${loc}), наголошують на ціні утримання довгих ліній постачання.`,
        `Штаби країн ${agg} та ${vic} змагаються за контроль над ключовими вузлами доріг.`,
      ],
    }),
  },
  {
    id: 'me_summit_draft',
    region: 'middle_east',
    kicker: { en: 'Cairo & Doha Wire · Middle East', uk: 'Зведення · Близький Схід' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Regional Forum Issues Communique #${level} Calling for Immediate De-escalation`,
      uk: `Регіональний форум ухвалив комюніке №${level} із закликом до деескалації`,
    }),
    subheadline: (agg, vic) => ({
      en: `Resolution notes deep concern over hostilities involving ${agg} and ${vic}.`,
      uk: `У документі висловлено занепокоєння конфліктом за участю країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Ministers gathered for an urgent session covering ${loc} released a carefully balanced statement.`,
        `Observers say only direct restraint by ${agg} and ${vic} will calm regional capitals.`,
      ],
      uk: [
        `Міністри на терміновій зустрічі щодо подій (${loc}) погодили обережну спільну заяву.`,
        `Оглядачі вважають, що реальна стабілізація залежить від рішень держав ${agg} та ${vic}.`,
      ],
    }),
  },

  // === ASIA (6) ===
  {
    id: 'as_steppe_front',
    region: 'asia',
    kicker: { en: 'Asian Bureau · Geopolitics', uk: 'Азійське бюро · Геополітика' },
    headline: (agg, vic) => ({
      en: `Tension Surges Along Asian Frontier of ${agg} and ${vic}`,
      uk: `Напруженість зростає вздовж кордону країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Vast distances complicate rapid reinforcement across the theater.',
      uk: 'Величезні відстані ускладнюють швидке перекидання резервів.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Dispatches from ${loc} confirm heightened military movement across major rail corridors.`,
        `Regional observers are closely tracking force ratios between ${agg} and ${vic}.`,
      ],
      uk: [
        `Повідомлення з регіону (${loc}) підтверджують перекидання колон уздовж залізничних ліній.`,
        `Регіональні спостерігачі пильно відстежують баланс сил між країнами ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'as_pacific_trade',
    region: 'asia',
    kicker: { en: 'Asian Markets · Trade', uk: 'Ринки Азії · Торгівля' },
    headline: (_agg, vic) => ({
      en: `Asian Exchanges Slide on Border Uncertainty Around ${vic}`,
      uk: `Азійські біржі знизилися через кризу біля кордону країни ${vic}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Manufacturing suppliers watch escalation involving ${agg} and ${vic}.`,
      uk: `Виробники уважно стежать за протистоянням країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Industrial indices dipped following news of troop advances near ${loc}.`,
        `Logistics firms are drafting backup routes bypassing territories held by ${agg} and ${vic}.`,
      ],
      uk: [
        `Промислові індекси просіли після повідомлень про просування військ (${loc}).`,
        `Логістичні корпорації готують резервні маршрути в обхід території країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'as_rail_corridor',
    region: 'asia',
    kicker: { en: 'Eurasia Dispatch · Asia', uk: 'Євразійський вісник · Азія' },
    headline: (agg) => ({
      en: `Cross-Border Freight Slows After Mobilization Order by ${agg}`,
      uk: `Транзитні перевезення сповільнилися після мобілізації у державі ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Border stations prioritize military supplies toward ${vic}.`,
      uk: `Прикордонні станції переведено на пріоритетне обслуговування вантажів.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Customs monitors noted long queues at inland terminals serving ${loc}.`,
        `Commercial shippers expect delays while ${agg} and ${vic} contest key transit provinces.`,
      ],
      uk: [
        `Митні служби фіксують затримки на вузлових станціях поблизу району подій (${loc}).`,
        `Перевізники очікують пауз у графіку, поки держави ${agg} та ${vic} з’ясовують контроль над коридорами.`,
      ],
    }),
  },
  {
    id: 'as_neighbors_watch',
    region: 'asia',
    kicker: { en: 'Diplomatic Wire · Asia', uk: 'Дипломатія · Азія' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Asian Capitals Place Frontier Garrisons on Readiness Level ${level % 4 + 2}`,
      uk: `Сусідні столиці Азії підвищили боєготовність до рівня ${level % 4 + 2}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Neighbors urge immediate restraint from ${agg} and ${vic}.`,
      uk: `Держави регіону закликають країни ${agg} та ${vic} до стриманості.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Foreign ministries across East and Central Asia voiced concern over operations near ${loc}.`,
        `Analysts warn that miscalculation between ${agg} and ${vic} could pull allies into the standoff.`,
      ],
      uk: [
        `Міністерства закордонних справ регіону висловили тривогу через бойові дії (${loc}).`,
        `Експерти попереджають: ескалація за участю країн ${agg} та ${vic} створює ризики для всього регіону.`,
      ],
    }),
  },
  {
    id: 'as_maritime_lanes',
    region: 'asia',
    kicker: { en: 'Indo-Pacific Brief · Asia', uk: 'Тихоокеанський огляд · Азія' },
    headline: (agg, vic) => ({
      en: `Naval Patrols Double Amid Strategic Rivalry of ${agg} and ${vic}`,
      uk: `Морське патрулювання посилено на тлі протистояння країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Port authorities report rising demand for coastal escort vessels.',
      uk: 'Портові адміністрації повідомляють про посилений контроль над протоками.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Maritime agencies issued heightened awareness bulletins connected to ${loc}.`,
        `Naval planners say sea lines remain vital for both ${agg} and ${vic}.`,
      ],
      uk: [
        `Морські відомства опублікували бюлетень підвищеної уваги щодо подій (${loc}).`,
        `Штаби підкреслюють стратегічне значення морських комунікацій для країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'as_summit_statement',
    region: 'asia',
    kicker: { en: 'Regional Chronicle · Asia', uk: 'Регіональна хроніка · Азія' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Multilateral Forum Drafts Appeal #${level} for Calm Across the Continent`,
      uk: `Азійський форум оприлюднив звернення №${level} із закликом до стабільності`,
    }),
    subheadline: (agg, vic) => ({
      en: `Text urges dialogue channels between ${agg} and ${vic}.`,
      uk: `У тексті пропонується відновити діалог між країнами ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Ambassadors reviewed satellite briefs covering ${loc} before issuing a unanimous plea for calm.`,
        `Neither ${agg} nor ${vic} confirmed plans to scale back front-line deployments.`,
      ],
      uk: [
        `Посли розглянули зведення щодо ситуації (${loc}) та підписали спільне звернення.`,
        `Втім, ані держава ${agg}, ані держава ${vic} поки не оголосили про відведення сил.`,
      ],
    }),
  },

  // === AFRICA (6) ===
  {
    id: 'af_union_session',
    region: 'africa',
    kicker: { en: 'Addis Ababa Wire · Africa', uk: 'Африканський союз · Африка' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Emergency African Session Convened (#${level}) Over Escalation`,
      uk: `Скликано екстрену сесію №${level} щодо кризи на африканському напрямку`,
    }),
    subheadline: (agg, vic) => ({
      en: `Mediators call on ${agg} and ${vic} to halt border operations.`,
      uk: `Посередники закликають країни ${agg} та ${vic} припинити вогонь.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Delegates gathered urgently following fighting reported near ${loc}.`,
        `Statements stress territorial stability and humanitarian corridors between ${agg} and ${vic}.`,
      ],
      uk: [
        `Представники зібралися на термінове засідання після повідомлень про бої (${loc}).`,
        `Головним пріоритетом названо стабільність кордонів та безпеку цивільних у країнах ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'af_mineral_routes',
    region: 'africa',
    kicker: { en: 'Resources Desk · Africa', uk: 'Сировинні ринки · Африка' },
    headline: (agg, vic) => ({
      en: `Mining Exports Watch Border Clash Between ${agg} and ${vic}`,
      uk: `Експорт сировини під тиском через конфлікт країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Port rail links face temporary inspections and higher insurance.',
      uk: 'Залізничні лінії до портів працюють із затримками.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Commodity desks flagged potential delays near ${loc} as hostilities intensified.`,
        `Producers are monitoring supply routes connecting ${agg} and ${vic} to coastal hubs.`,
      ],
      uk: [
        `Сировинні аналітики попереджають про ризик збоїв у районі подій (${loc}).`,
        `Компанії відстежують стан транспортних шляхів, які поєднують країни ${agg} та ${vic} із портами.`,
      ],
    }),
  },
  {
    id: 'af_corridor_watch',
    region: 'africa',
    kicker: { en: 'Continental Dispatch · Africa', uk: 'Континентальний вісник · Африка' },
    headline: (_agg, vic) => ({
      en: `Regional Observers Monitor Road Corridors Leading Into ${vic}`,
      uk: `Спостерігачі стежать за транспортними коридорами навколо країни ${vic}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Diplomatic focus sharpens on campaign involving ${agg} and ${vic}.`,
      uk: `Дипломати зосередилися на кампанії за участю країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Independent monitors reported heavy convoy movement around ${loc}.`,
        `International relief groups asked both ${agg} and ${vic} to preserve transit access.`,
      ],
      uk: [
        `Незалежні спостерігачі зафіксували рух військових колон у напрямку району подій (${loc}).`,
        `Гуманітарні місії звернулися до держав ${agg} та ${vic} з проханням не блокувати основні траси.`,
      ],
    }),
  },
  {
    id: 'af_port_congestion',
    region: 'africa',
    kicker: { en: 'Maritime Report · Africa', uk: 'Морський звіт · Африка' },
    headline: (agg) => ({
      en: `Coastal Ports Tighten Security After Offensive by ${agg}`,
      uk: `Порти регіону посилили безпеку після наступу держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Cargo traffic adjusts around the conflict with ${vic}.`,
      uk: `Торговельні рейси коригуються через бойові дії проти держави ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Harbor captains instituted extra screening following developments near ${loc}.`,
        `Economists say prolonged disruption between ${agg} and ${vic} raises import costs inland.`,
      ],
      uk: [
        `Адміністрації портів запровадили додаткові перевірки після новин (${loc}).`,
        `Економісти вказують, що конфлікт між країнами ${agg} та ${vic} підвищує вартість імпорту.`,
      ],
    }),
  },
  {
    id: 'af_ceasefire_draft',
    region: 'africa',
    kicker: { en: 'Peace Talks · Africa', uk: 'Переговори · Африка' },
    headline: (agg, vic) => ({
      en: `Mediators Present Five-Point Truce Outline to ${agg} and ${vic}`,
      uk: `Посередники представили план перемир’я для країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Capitals promise to study the draft after current operations conclude.',
      uk: 'Столиці обіцяють розглянути документ після консультацій із командуванням.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `A regional mediation team circulated ceasefire terms tied to the sector around ${loc}.`,
        `Observers noted cautious responses from both ${agg} and ${vic}.`,
      ],
      uk: [
        `Регіональна група посередників передала сторонам пропозиції щодо лінії зіткнення (${loc}).`,
        `Оглядачі відзначають стриману реакцію урядів держав ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'af_un_briefing',
    region: 'africa',
    kicker: { en: 'Global Chronicle · Africa', uk: 'Світова хроніка · Африка' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Council Briefing #${level} Tracks Rapid Border Changes Across Region`,
      uk: `Брифінг ради №${level}: аналіз змін кордонів у регіоні`,
    }),
    subheadline: (agg, vic) => ({
      en: `Delegates express concern over standoff involving ${agg} and ${vic}.`,
      uk: `Учасники висловили стурбованість діями країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Briefing maps highlighted rapid maneuvering near ${loc}.`,
        `Ambassadors renewed calls for talks between ${agg} and ${vic}.`,
      ],
      uk: [
        `На представлених картах зафіксовано активне маневрування у районі (${loc}).`,
        `Дипломати вкотре закликали країни ${agg} та ${vic} повернутися до переговорів.`,
      ],
    }),
  },

  // === AMERICAS (6) ===
  {
    id: 'am_oas_session',
    region: 'americas',
    kicker: { en: 'Americas Desk · Diplomacy', uk: 'Американський вісник · Дипломатія' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Hemispheric Summit #${level} Debates Response to Border Escalation`,
      uk: `Саміт Західної півкулі №${level} обговорює загострення на кордоні`,
    }),
    subheadline: (agg, vic) => ({
      en: `Representatives urge restraint from ${agg} and ${vic}.`,
      uk: `Делегати закликають країни ${agg} та ${vic} до деескалації.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Foreign ministers met virtually to assess events unfolding near ${loc}.`,
        `A joint memo called for calm while monitoring operations by ${agg} and ${vic}.`,
      ],
      uk: [
        `Міністри провели термінові консультації щодо ситуації (${loc}).`,
        `Спільний меморандум закликає до тиші та уважно фіксує дії країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'am_wall_street',
    region: 'americas',
    kicker: { en: 'Financial Wire · Americas', uk: 'Фінансовий огляд · Америка' },
    headline: (agg, vic) => ({
      en: `Commodities Swing as Conflict Between ${agg} and ${vic} Intensifies`,
      uk: `Фондові ринки реагують на конфлікт країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Defense stocks climb while shipping desks price in longer routes.',
      uk: 'Оборонний сектор зростає на тлі геополітичної невизначеності.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Analysts in New York and São Paulo flagged volatility tied to reports from ${loc}.`,
        `Investors expect prolonged uncertainty if ${agg} and ${vic} remain mobilized.`,
      ],
      uk: [
        `Аналітики зафіксували підвищену волатильність після новин із району подій (${loc}).`,
        `Інвестори готуються до тривалої напруги, поки держави ${agg} та ${vic} утримують мобілізовані сили.`,
      ],
    }),
  },
  {
    id: 'am_shipping_canal',
    region: 'americas',
    kicker: { en: 'Maritime Wire · Americas', uk: 'Морська хроніка · Америка' },
    headline: (_agg, vic) => ({
      en: `Shipping Agencies Track Port Security Near ${vic}`,
      uk: `Судноплавні компанії оцінюють безпеку портів біля країни ${vic}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Schedules tighten amid confrontation involving ${agg} and ${vic}.`,
      uk: `Графіки рейсів переглядаються через протистояння держав ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Ocean carriers updated coastal advisories following maneuvers near ${loc}.`,
        `Insurance underwriters remain cautious regarding traffic serving ${agg} and ${vic}.`,
      ],
      uk: [
        `Морські перевізники оновили рекомендації для екіпажів після маневрів (${loc}).`,
        `Страхові фірми обережно ставляться до рейсів у напрямку країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'am_press_brief',
    region: 'americas',
    kicker: { en: 'Capital Briefing · Americas', uk: 'Брифінг зі столиць · Америка' },
    headline: (agg) => ({
      en: `Spokespeople Criticize Recent Border Offensive Launched by ${agg}`,
      uk: `Офіційні речники розкритикували наступ держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Concern mounts over rapid pressure on ${vic}.`,
      uk: `У столицях регіону зростає занепокоєння через тиск на країну ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Evening briefings focused heavily on verified updates coming out of ${loc}.`,
        `Reporters questioned what diplomatic steps might slow the standoff between ${agg} and ${vic}.`,
      ],
      uk: [
        `Вечірні брифінги зосередилися на підтверджених даних із району подій (${loc}).`,
        `Журналісти запитують, чи можливе дипломатичне врегулювання між країнами ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'am_aviation_corridor',
    region: 'americas',
    kicker: { en: 'Regional Wire · Americas', uk: 'Регіональний огляд · Америка' },
    headline: (agg, vic) => ({
      en: `Border Trade Slows as ${agg} and ${vic} Reinforce Customs Lines`,
      uk: `Прикордонна торгівля сповільнилася через мобілізацію країн ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Cross-border trucks face extended checks across major highways.',
      uk: 'На основних магістралях запроваджено посилені перевірки.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Commercial transport associations warned of congestion near ${loc}.`,
        `Chambers of commerce urged ${agg} and ${vic} to keep supply corridors predictable.`,
      ],
      uk: [
        `Асоціації перевізників попередили про затори поблизу району подій (${loc}).`,
        `Бізнес-об’єднання закликають країни ${agg} та ${vic} зберегти проїзд для комерційних вантажів.`,
      ],
    }),
  },
  {
    id: 'am_council_note',
    region: 'americas',
    kicker: { en: 'Hemispheric Chronicle · Americas', uk: 'Хроніка півкулі · Америка' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Diplomatic Bulletin #${level}: Deep Concern Reaches Western Capitals`,
      uk: `Дипломатичний бюлетень №${level}: тривога охоплює західні столиці`,
    }),
    subheadline: (agg, vic) => ({
      en: `Special committees monitor every update involving ${agg} and ${vic}.`,
      uk: `Спеціальні комітети відстежують новини про конфлікт країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Observers noted unusually candid language in cables reviewing ${loc}.`,
        `Both ${agg} and ${vic} remain under intense international scrutiny.`,
      ],
      uk: [
        `Оглядачі відзначають незвично різкі формулювання в оглядах ситуації (${loc}).`,
        `Дії держав ${agg} та ${vic} перебувають під пильною увагою світової преси.`,
      ],
    }),
  },
];

// === 12 ADDITIONAL GLOBAL SATIRE TEMPLATES («ГЛИБОКА СТУРБОВАНІСТЬ») ===
const GLOBAL_SATIRE_TEMPLATES: RegionalNewsTemplate[] = [
  {
    id: 'sat_concern_committee',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Special Summit', uk: 'Глибока стурбованість · Спецсаміт' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Geneva Forms "Committee to Observe Rising Concern" (Session #${level})`,
      uk: `У Женеві створили «комітет зі спостереження за занепокоєнням» №${level}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Delegates vow to track borders while ${agg} and ${vic} reshape the map.`,
      uk: `Дипломати обіцяють пильно стежити, поки держави ${agg} та ${vic} змінюють карту.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Following emergency alerts from ${loc}, diplomats inaugurated a brand-new oversight panel tasked with tracking how worried everyone feels.`,
        `Representatives urged ${agg} and ${vic} to pause offensive operations until the committee finishes printing nameplates.`,
      ],
      uk: [
        `Після тривожних зведень із району подій (${loc}) делегати урочисто сформували нову робочу групу для вимірювання рівня занепокоєння.`,
        `Урядам країн ${agg} та ${vic} надіслано чемне прохання утриматися від ескалації до завершення друку табличок для столів.`,
      ],
    }),
  },
  {
    id: 'sat_refrain_escalation',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Brussels', uk: 'Глибока стурбованість · Брюссель' },
    headline: (agg, vic) => ({
      en: `Emergency Declaration Calls on ${agg} and ${vic} to "Refrain From Escalation"`,
      uk: `Екстрена заява закликала держави ${agg} та ${vic} «утриматися від ескалації»`,
    }),
    subheadline: () => ({
      en: 'Statement approved right after two entire provinces changed hands.',
      uk: 'Резолюцію погодили рівно в ту мить, коли ще кілька міст змінили прапор.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Ambassadors in Brussels unanimously adopted a call for restraint addressing developments near ${loc}.`,
        `Pressed by reporters on enforcement, spokespeople confirmed the text itself serves as a powerful moral signal to ${agg} and ${vic}.`,
      ],
      uk: [
        `Посли у Брюсселі одноголосно ухвалили текст із проханням зберігати спокій у районі подій (${loc}).`,
        `На запитання журналістів про санкції речник відповів, що сам факт заяви вже є потужним сигналом для держав ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_vanishing_borders',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Editorial', uk: 'Глибока стурбованість · Колонка' },
    headline: (_agg, vic) => ({
      en: `Cartographers Request Overtime as ${vic}'s Map Redraws Faster Than Summits`,
      uk: `Картографи просять премію: кордони країни ${vic} змінюються швидше за саміти`,
    }),
    subheadline: (agg) => ({
      en: `Delegates still debating agenda items covering ${agg}.`,
      uk: `Тим часом дипломати ще не завершили узгодження порядку денного щодо держави ${agg}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Summit staff confirmed they replaced three printed maps of ${loc} before lunch as frontline reports arrived.`,
        `Analysts joke that peace drafts move at committee speed while ${agg} and ${vic} maneuver in real time.`,
      ],
      uk: [
        `Секретаріат саміту визнав, що тричі за день оновлював стендову карту подій (${loc}).`,
        `Оглядачі іронізують: дипломатичні формулювання не встигають за темпом маневрів країн ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_red_line_chalk',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Geneva', uk: 'Глибока стурбованість · Женева' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Diplomats Draw Red Line #${level}, Promptly Upgrade It to "Deep Crimson"`,
      uk: `Дипломати провели червону лінію №${level} щодо дій держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `New warning issued while ${vic} braces for further pressure.`,
      uk: `Нове попередження оприлюднили на тлі тривалого тиску на країну ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Crisis speakers assured correspondents that the latest line around ${loc} is drawn in indelible marker.`,
        `Skeptics note previous declarations failed to slow ${agg} or ease pressure on ${vic}.`,
      ],
      uk: [
        `Речники запевнили пресу, що нова лінія щодо району (${loc}) проведена вже найяскравішим маркером.`,
        `Втім, скептики сумніваються, чи зупинить чергова декларація просування держави ${agg} проти країни ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_strongly_worded_draft',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · UN Desk', uk: 'Глибока стурбованість · Резолюція' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Resolution #${level} Upgraded From "Regretful" to "Gravely Unsettled"`,
      uk: `Резолюцію №${level} посилили від «прикрого жалю» до «вкрай тривожної позиції»`,
    }),
    subheadline: (agg, vic) => ({
      en: `Historic linguistic escalation targets standoff between ${agg} and ${vic}.`,
      uk: `Історичне посилення лексики стосується конфлікту країн ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Linguistic advisors spent eight hours calibrating adjectives for the official reaction to ${loc}.`,
        `Final paragraphs invite both ${agg} and ${vic} to "rediscover the spirit of polite correspondence."`,
      ],
      uk: [
        `Експерти з формулювань вісім годин підбирали максимально суворий прикметник для оцінки подій (${loc}).`,
        `У фінальному абзаці урядам країн ${agg} та ${vic} рекомендовано «повернутися до духу конструктивної переписки».`,
      ],
    }),
  },
  {
    id: 'sat_summit_calendar',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Briefing', uk: 'Глибока стурбованість · Брифінг' },
    headline: (agg, vic) => ({
      en: `Emergency Summit on ${agg} and ${vic} Scheduled for Next Fiscal Quarter`,
      uk: `Екстрений саміт щодо кризи країн ${agg} та ${vic} призначено на наступний квартал`,
    }),
    subheadline: () => ({
      en: 'Venue booking prioritized catering over urgency.',
      uk: 'Організатори наголошують на важливості ретельної підготовки кейтерингу.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Citing packed calendars, international coordinators placed ${loc} at the top of next season’s agenda.`,
        `Citizens watching ${agg} and ${vic} expressed astonishment at the tranquil pace of protocol.`,
      ],
      uk: [
        `Пославшись на щільний графік залів, координатори внесли питання (${loc}) до першого пункту наступної сесії.`,
        `Коментатори дивуються контрасту між швидкістю війни держав ${agg} та ${vic} і спокійним ритмом протоколу.`,
      ],
    }),
  },
  {
    id: 'sat_unanimous_sigh',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Dispatch', uk: 'Глибока стурбованість · Хроніка' },
    headline: (_agg, _vic, loc) => ({
      en: `Council Emits Unanimous Sigh Over Frontline Shifts Near ${loc}`,
      uk: `Міжнародна рада висловила одностайне зітхання щодо подій (${loc})`,
    }),
    subheadline: (agg, vic) => ({
      en: `No sanctions tabled, yet concern over ${agg} and ${vic} hits all-time highs.`,
      uk: `Санкції не ухвалено, зате рівень тривоги щодо країн ${agg} та ${vic} досяг піку.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Photographers captured forty-two synchronized frowns as briefings covered ${loc}.`,
        `Minutes record strong moral disapproval directed loosely toward ${agg} and sympathy for ${vic}.`,
      ],
      uk: [
        `Фотокореспонденти зафіксували одночасні стурбовані погляди під час брифінгу щодо району (${loc}).`,
        `У протоколі засідання закріплено твердий намір продовжувати уважний моніторинг дій держав ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_taskforce_stickers',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Bureaucracy', uk: 'Глибока стурбованість · Бюрократія' },
    headline: (agg) => ({
      en: `Special Task Force Orders Extra Warning Stickers Following ${agg} Push`,
      uk: `Спецкомітет закупив нову партію жовтих папок після наступу держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Files documenting pressure on ${vic} now span three conference rooms.`,
      uk: `Томи зі звітами про тиск на країну ${vic} уже займають три зали.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Administrative teams reviewing ${loc} confirmed that paperwork output has doubled since hostilities opened.`,
        `Analysts quip the folders might outweigh the paper resolutions sent to ${agg} and ${vic}.`,
      ],
      uk: [
        `Адміністрація саміту повідомила, що обсяг нот протесту щодо подій (${loc}) подвоївся.`,
        `Оглядачі жартують: паперові резолюції скоро переважатимуть реальний вплив на держави ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_urgent_webinar',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Summit', uk: 'Глибока стурбованість · Женева' },
    headline: (agg, vic) => ({
      en: `Historic Six-Hour Webinar Condemns Actions of ${agg} Against ${vic}`,
      uk: `Історичний шестигодинний вебінар засудив дії держави ${agg} проти країни ${vic}`,
    }),
    subheadline: () => ({
      en: 'Muted microphones temporarily delayed the applause track.',
      uk: 'Через проблеми зі звуком фінальні оплески відклали на десять хвилин.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Delegates connecting worldwide reviewed slides of ${loc} and voted via raised-hand emoji.`,
        `Organizers hailed the call as proof that global solidarity with ${vic} endures regardless of ${agg}'s advances.`,
      ],
      uk: [
        `Учасники міжнародної конференції переглянули слайди про ситуацію (${loc}) та проголосували онлайн.`,
        `У підсумковій доповіді захід назвали важливою моральною підтримкою для країни ${vic} у конфлікті з державою ${agg}.`,
      ],
    }),
  },
  {
    id: 'sat_peace_hashtag',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Press', uk: 'Глибока стурбованість · Преса' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Press Office Launches Slogan #${level}: "Borders Should Stay Where Printed"`,
      uk: `Пресслужба затвердила гасло №${level}: «Закликаємо сторони до тиші»`,
    }),
    subheadline: (agg, vic) => ({
      en: `Campaign rolled out amid nonstop battles between ${agg} and ${vic}.`,
      uk: `Кампанію запустили саме під час активної фази боїв держав ${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Communications bureaus premiered sleek posters reminding world capitals that peace looks great in brochures covering ${loc}.`,
        `Meanwhile, headquarters of ${agg} and ${vic} continued issuing strictly operational maps.`,
      ],
      uk: [
        `Дипломатичні відомства презентували серію банерів із закликом поважати спокій у районі подій (${loc}).`,
        `Тим часом штаби держав ${agg} та ${vic} зосереджуються на реальній лінії фронту.`,
      ],
    }),
  },
  {
    id: 'sat_observer_binoculars',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Monitoring', uk: 'Глибока стурбованість · Моніторинг' },
    headline: (agg, vic) => ({
      en: `Neutral Observers Deploy Stronger Binoculars Between ${agg} and ${vic}`,
      uk: `Нейтральні місії посилили спостереження на лінії між країнами ${agg} та ${vic}`,
    }),
    subheadline: () => ({
      en: 'Mandate strictly limits observers to taking neat notes.',
      uk: 'Мандат суворо дозволяє лише фіксувати події в блокнотах.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Monitoring teams stationed far from ${loc} praised the clarity of their upgraded optical kits.`,
        `Their quarterly report will confirm whether ${agg} and ${vic} remain in a state of visible disagreement.`,
      ],
      uk: [
        `Представники місії поблизу району подій (${loc}) відзвітували про успішне оновлення оптики.`,
        `У квартальному документі обіцяють точно зафіксувати, чи зберігається напруга між державами ${agg} та ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_final_warning_part3',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Brussels', uk: 'Глибока стурбованість · Брюссель' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Capitals Issue "Final Warning" #${level} to ${agg} (Revised Edition)`,
      uk: `Столиці видали «остаточне попередження» №${level} на адресу держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Text promises an even sterner memorandum if pressure on ${vic} continues.`,
      uk: `Документ обіцяє ще суворішу ноту у разі подальшого тиску на країну ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Seasoned correspondents lost count of prior final warnings regarding ${loc}, noting this edition features bold footnotes.`,
        `Officials insist that ${agg} understands the diplomatic gravity of the standoff with ${vic}.`,
      ],
      uk: [
        `Досвідчені журналісти вже збилися з ліку попередніх «останніх» заяв щодо району подій (${loc}).`,
        `Втім, у Брюсселі впевнені, що уряд країни ${agg} відчуває всю серйозність стурбованості за долю держави ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_red_line_shifted_east',
    region: 'europe',
    kicker: { en: 'Red Lines Desk · Satire', uk: 'Червоні лінії · Сатира' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Red Line #${level} Quietly Relocated 180 km Back After Push by ${agg}`,
      uk: `Червону лінію №${level} тихо перенесли на 180 км назад після наступу держави ${agg}`,
    }),
    subheadline: () => ({
      en: 'Diplomats call the relocation "a bold upgrade in strategic flexibility."',
      uk: 'У МЗС це назвали «новаторським розширенням стратегічної гнучкості».',
    }),
    body: (agg, vic, loc, level) => ({
      en: [
        `Following reports from ${loc}, spokespeople explained that Red Line #${level - 1} had merely been a "draft contour," whereas the new line is definitely non-negotiable.`,
        `Observers noted that ${agg} and ${vic} both appeared too busy to check the updated brochure.`,
      ],
      uk: [
        `Після новин із фронту (${loc}) речники пояснили, що попередня червона лінія була «ознайомчим ескізом», а ось нова — вже точно залізобетонна.`,
        `Оглядачі жартують, що ані держава ${agg}, ані держава ${vic} не встигли навіть дочитати попередній пресреліз.`,
      ],
    }),
  },
  {
    id: 'sat_red_line_marker_budget',
    region: 'europe',
    kicker: { en: 'Deeply Concerned · Procurement', uk: 'Глибока стурбованість · Бюджет' },
    headline: (_agg, _vic, _loc, level) => ({
      en: `Foreign Ministry Doubles Marker Budget to Keep Up With Red Line #${level}`,
      uk: `МЗС подвоїло бюджет на червоні маркери через дефіцит для лінії №${level}`,
    }),
    subheadline: (agg, vic) => ({
      en: `Fresh supplies rushed to summits covering ${agg} and ${vic}.`,
      uk: 'Нову партію канцелярії терміново доставили на саміт щодо країн ' + `${agg} та ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Procurement clerks tracking ${loc} said demand for "permanently firm crimson ink" spiked 400% this quarter.`,
        `Diplomats assure citizens of ${vic} that zero lines will go undrawn regardless of ${agg}'s pace.`,
      ],
      uk: [
        `Відділ закупівель повідомив, що попит на яскраво-багряні маркери щодо району (${loc}) зріс у чотири рази.`,
        `Дипломати заспокоюють країну ${vic}: жоден наступ держави ${agg} не залишиться без красиво намальованої лінії.`,
      ],
    }),
  },
  {
    id: 'sat_red_line_infrared',
    region: 'europe',
    kicker: { en: 'Geneva Chronicle · Red Lines', uk: 'Женевська хроніка · Червоні лінії' },
    headline: (agg) => ({
      en: `Officials Upgrade Warning to ${agg} From "Red Line" to "Infrared Line"`,
      uk: `Світові лідери оновили попередження для держави ${agg} до «інфрачервоної лінії»`,
    }),
    subheadline: () => ({
      en: 'New doctrine promises unseen determination visible only through diplomatic goggles.',
      uk: 'Нова лінія настільки грізна, що побачити її можна лише в дипломатичні окуляри.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `After three older lines near ${loc} were politely ignored, experts unveiled a futuristic invisible warning spectrum.`,
        `Both ${agg} and ${vic} were told the message carries "unprecedented metaphorical weight."`,
      ],
      uk: [
        `Оскільки три попередні лінії (${loc}) не справили враження, експерти презентували нову концепцію невидимих попереджень.`,
        `Урядам держав ${agg} та ${vic} передали ноту про «безпрецедентну метафоричну рішучість».`,
      ],
    }),
  },
  {
    id: 'sat_red_line_escalate_slowly',
    region: 'europe',
    kicker: { en: 'Global Press · Commentary', uk: 'Світова преса · Коментар' },
    headline: (agg, vic) => ({
      en: `Summit Urges ${agg} Not to Cross Red Line — Or at Least Walk Slowly Over It`,
      uk: `Саміт закликав державу ${agg} не перетинати червону лінію — або хоча б не бігти`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Compromise wording reassures nervous delegations watching ${vic}.`,
      uk: 'Компромісне формулювання заспокоїло делегатів, які стежать за країною ' + `${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Nighttime negotiators agreed that events near ${loc} demand "measured caution and strong eyebrow tension."`,
        `A footnote clarifies that if ${agg} crosses again, ${vic} will receive a freshly laminated condolence memo.`,
      ],
      uk: [
        `Нічні переговорники зійшлися на думці, що події (${loc}) вимагають «зваженої обережності та глибоко насуплених брів».`,
        `У примітці уточнено: у разі нового прориву держави ${agg} країна ${vic} отримає ламінований вираз підтримки.`,
      ],
    }),
  },
  {
    id: 'sat_missile_test_concern',
    region: 'europe',
    kicker: { en: 'Strategic Wire · Satire', uk: 'Стратегічний огляд · Сатира' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Ballistic Launch Prompts Emergency Condemnation Draft #${level} Toward ${agg}`,
      uk: `Ракетний пуск викликав екстрену чернетку засудження №${level} проти держави ${agg}`,
    }),
    subheadline: () => ({
      en: 'Missile defense pundits agree the PDF traveled nearly as fast as the warhead.',
      uk: 'Експерти зазначають: текст заяви летів майже так само швидко, як і боєголовка.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Tracking flashes near ${loc}, international councils promised to convene "immediately after the weekend briefing."`,
        `Officials reminded ${agg} that rockets violate the spirit of polite summits held in defense of ${vic}.`,
      ],
      uk: [
        `Після пусків у районі (${loc}) міжнародна рада пообіцяла терміново зібратися одразу після ранкової кави в понеділок.`,
        `Представникам держави ${agg} нагадали, що балістика суперечить духу ввічливих меморандумів на підтримку країни ${vic}.`,
      ],
    }),
  },
  {
    id: 'sat_sanctions_yacht_umbrellas',
    region: 'europe',
    kicker: { en: 'Sanctions Bureau · Europe', uk: 'Бюро санкцій · Європа' },
    headline: (agg, _vic, _loc, level) => ({
      en: `Package #${level}: Coalition Bans Luxury Umbrella Exports to ${agg}`,
      uk: `Пакет №${level}: коаліція заборонила експорт преміальних парасольок до держави ${agg}`,
    }),
    subheadline: () => ({
      en: 'Exceptions carved out for rainy summits and legacy banking lobbies.',
      uk: 'Для дощових дипломатичних зустрічей зроблено гуманітарний виняток.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Announcing fresh measures linked to ${loc}, ministers hailed the package as "crippling, symbolic, and mostly painless for everyone signing it."`,
        `Meanwhile, frontline troops of ${agg} and ${vic} reported unchanged weather conditions.`,
      ],
      uk: [
        `Презентуючи заходи у відповідь на події (${loc}), міністри назвали пакет «нищівним, рішучим і максимально комфортним для підписантів».`,
        `На лінії зіткнення між державами ${agg} та ${vic} прогноз погоди залишився без змін.`,
      ],
    }),
  },
  {
    id: 'sat_allies_deepest_thoughts',
    region: 'europe',
    kicker: { en: 'Diplomatic Bulletin · Satire', uk: 'Дипломатичний бюлетень · Сатира' },
    headline: (_agg, vic) => ({
      en: `Global Partners Pledge "Thoughts, Prayers & One Strongly Worded Tweet" to ${vic}`,
      uk: `Партнери пообіцяли країні ${vic} «духовну солідарність і один дуже різкий допис»`,
    }),
    subheadline: (agg) => ({
      en: `Spokesperson notes hashtag traffic should give ${agg} pause for thought.`,
      uk: 'Речник переконаний, що кількість репостів змусить державу ' + `${agg} замислитися.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `At a brightly lit podium discussing ${loc}, diplomats confirmed solidarity levels had achieved record likes.`,
        `Citizens of ${vic} thanked the podium while checking radar feeds tracking ${agg}.`,
      ],
      uk: [
        `На урочистому брифінгу щодо району (${loc}) посли підтвердили, що рівень підтримки сягнув рекордних охоплень у соцмережах.`,
        `Громадяни країни ${vic} щиро подякували, перевіряючи карти просування держави ${agg}.`,
      ],
    }),
  },
  {
    id: 'sat_escalate_to_deescalate',
    region: 'europe',
    kicker: { en: 'Geopolitical Irony · Dispatch', uk: 'Геополітична іронія · Огляд' },
    headline: (agg, vic) => ({
      en: `Both ${agg} and ${vic} Accuse Each Other of "Provoking the Peace Process"`,
      uk: `Держави ${agg} і ${vic} звинуватили одна одну в «агресивному зриві мирних ілюзій»`,
    }),
    subheadline: () => ({
      en: 'Mediators promise to draft a neutral condemnation covering every direction of the compass.',
      uk: 'Посередники пообіцяли засудити всіх учасників максимально симетрично.',
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Press conferences addressing ${loc} featured identical talking points separated only by opposing map arrows.`,
        `Veterans note that whenever spokespeople cite "strictly defensive advances," ${agg} and ${vic} are about to trade another province.`,
      ],
      uk: [
        `Офіційні брифінги щодо подій (${loc}) здивували журналістів майже ідентичними фразами й протилежними стрілками на картах.`,
        `Аналітики знають: щойно штаби держав ${agg} та ${vic} згадують про «винятково оборонне покращення позицій», готується новий наступ.`,
      ],
    }),
  },
];

// === STRUCTURED TEMPLATES FOR NEW RUBRICS ===
interface PairTemplate {
  id: string;
  kicker: { en: string; uk: string };
  headline: (a: string, b: string, loc: string, num: number) => { en: string; uk: string };
  subheadline: (a: string, b: string, loc: string, num: number) => { en: string; uk: string };
  body: (a: string, b: string, loc: string, num: number) => { en: string[]; uk: string[] };
}

const ENCIRCLEMENT_TEMPLATES: PairTemplate[] = [
  {
    id: 'mil_pocket_liquidation',
    kicker: { en: 'Military Chronicle · Encirclement', uk: 'Військова хроніка та котли' },
    headline: (win, lose) => ({
      en: `Pocket Eliminated: ${win} Army Destroys Encircled Forces of ${lose}`,
      uk: `Операція в оточенні: армія держави ${win} ліквідувала котел військ країни ${lose}`,
    }),
    subheadline: (win, lose, loc) => ({
      en: `Cut off from supplies near ${loc}, the trapped formation fell to ${win}.`,
      uk: `Відрізана від постачання поблизу (${loc}), дивізія країни ${lose} припинила опір.`,
    }),
    body: (win, lose, loc) => ({
      en: [
        `Field reports confirm that ${win} forces closed the ring around trapped units of ${lose} near ${loc}, leaving no route of retreat.`,
        `Military analysts call the pocket liquidation a painful loss of experienced manpower and equipment for ${lose}.`,
      ],
      uk: [
        `Польові зведення підтверджують: підрозділи держави ${win} замкнули кільце оточення поблизу (${loc}) та знищили затиснуту дивізію країни ${lose}.`,
        `Військові експерти вважають ліквідацію котла відчутним ударом по боєздатності та резервах держави ${lose}.`,
      ],
    }),
  },
  {
    id: 'mil_cauldron_collapse',
    kicker: { en: 'Military Chronicle · Cauldron', uk: 'Військова хроніка та котли' },
    headline: (win, lose) => ({
      en: `Trapped Formation Wiped Out as ${win} Tightens Noose Against ${lose}`,
      uk: `Повне оточення: сили держави ${win} розгромили відрізане угруповання країни ${lose}`,
    }),
    subheadline: (_win, lose) => ({
      en: `Retreat corridors vanished under multi-directional pressure against ${lose}.`,
      uk: `Шляхи відходу повністю перекрили під натиском із кількох напрямків.`,
    }),
    body: (win, lose, loc) => ({
      en: [
        `Attempts to break out of the encirclement near ${loc} collapsed under relentless pressure from ${win}.`,
        `The loss weakens ${lose}'s ability to hold adjacent frontline sectors.`,
      ],
      uk: [
        `Спроби прориву з оточення поблизу (${loc}) зазнали невдачі під перехресним вогнем сил держави ${win}.`,
        `Втрата цілої дивізії послаблює оборону сусідніх секторів країни ${lose}.`,
      ],
    }),
  },
  {
    id: 'mil_flank_pincer',
    kicker: { en: 'Military Chronicle · Pincer Strike', uk: 'Військова хроніка та котли' },
    headline: (win, lose) => ({
      en: `Textbook Pincer: ${win} Crushes Isolated ${lose} Division`,
      uk: `Зразковий фланговий удар: держава ${win} знищила оточену дивізію країни ${lose}`,
    }),
    subheadline: (win) => ({
      en: `Coordinated flank attacks showcase growing operational skill by ${win}.`,
      uk: `Скоординовані атаки з флангів принесли вагомий тактичний успіх.`,
    }),
    body: (win, lose, loc) => ({
      en: [
        `Simultaneous strikes sealed off the defenders of ${lose} at ${loc} before relief columns could arrive.`,
        `Staff officers praised ${win}'s timing in eliminating the pocket without stalling its main push.`,
      ],
      uk: [
        `Одночасні удари з кількох гексів повністю ізолювали підрозділ країни ${lose} у районі (${loc}) ще до підходу резервів.`,
        `Штабні аналітики відзначають чітку координацію наступу держави ${win}.`,
      ],
    }),
  },
];

const CITY_CAPTURE_TEMPLATES: PairTemplate[] = [
  {
    id: 'mil_city_industrial_heart',
    kicker: { en: 'Military Chronicle · Urban Capture', uk: 'Військова хроніка та котли' },
    headline: (agg, _vic, loc) => ({
      en: `Loss of Industrial Heart: ${loc} Falls Under Control of ${agg}`,
      uk: `Втрата індустріального серця: місто ${loc} перейшло під контроль держави ${agg}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Major white-dot manufacturing hub torn from ${vic}.`,
      uk: `Ключовий промисловий центр більше не працює на економіку країни ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Columns representing ${agg} secured the vital industrial city of ${loc}, stripping ${vic} of key factory capacity.`,
        `Holding this urban center strengthens ${agg}'s logistics and tax potential across the theater.`,
      ],
      uk: [
        `Підрозділи держави ${agg} увійшли до промислового центру ${loc}, позбавивши країну ${vic} важливих виробничих потужностей.`,
        `Контроль над цим містом помітно посилює логістику та економічний тил держави ${agg}.`,
      ],
    }),
  },
  {
    id: 'mil_city_flag_change',
    kicker: { en: 'Military Chronicle · Frontline', uk: 'Військова хроніка та котли' },
    headline: (agg, vic, loc) => ({
      en: `${agg} Forces Enter ${loc} in Major Advance Against ${vic}`,
      uk: `Війська держави ${agg} увійшли в місто ${loc} під час наступу проти країни ${vic}`,
    }),
    subheadline: (agg) => ({
      en: `Strategic urban hub falls after fierce fighting along the contested border.`,
      uk: `Важливий міський вузол перейшов під контроль наступаючих підрозділів держави ${agg}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Military correspondents report that ${agg} columns secured ${loc}, marking a major shift in the conflict against ${vic}.`,
        `Control of this hub exposes deeper regions of ${vic} to further maneuvers.`,
      ],
      uk: [
        `Військові кореспонденти повідомляють, що підрозділи держави ${agg} закріпилися у місті ${loc} у конфлікті з країною ${vic}.`,
        `Утримання цього пункту відкриває для держави ${agg} вигідний плацдарм для подальших операцій.`,
      ],
    }),
  },
  {
    id: 'mil_city_stronghold',
    kicker: { en: 'Military Chronicle · Breakthrough', uk: 'Військова хроніка та котли' },
    headline: (agg, _vic, loc) => ({
      en: `Strategic Stronghold Seized: ${agg} Takes Command of ${loc}`,
      uk: `Падіння стратегічного вузла: держава ${agg} взяла під контроль місто ${loc}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Heavy blow to ${vic}'s supply corridors and regional defense.`,
      uk: `Тяжкий удар по тиловому постачанню та обороні країни ${vic}.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `After sustained pressure, ${agg} forces established full control over ${loc}.`,
        `Observers warn ${vic} now faces mounting strain across neighboring provinces.`,
      ],
      uk: [
        `Після наполегливого штурму сили держави ${agg} встановили повний контроль над містом ${loc}.`,
        `Оглядачі відзначають зростання тиску на сусідні провінції країни ${vic}.`,
      ],
    }),
  },
];

const CITY_RECAPTURE_TEMPLATES: PairTemplate[] = [
  {
    id: 'mil_counteroffensive_city',
    kicker: { en: 'Military Chronicle · Counteroffensive', uk: 'Військова хроніка та котли' },
    headline: (agg, _vic, loc) => ({
      en: `Turning Point: ${agg} Regains Control of ${loc}`,
      uk: `Перелом на фронті: сили країни ${agg} повернули контроль над містом ${loc}`,
    }),
    subheadline: (_agg, vic) => ({
      en: `Successful counterattack pushes ${vic} back from key urban ground.`,
      uk: `Успішний контрнаступ відкинув війська держави ${vic} від важливого міста.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `In a dramatic reversal, ${agg} units liberated ${loc}, reversing earlier gains made by ${vic}.`,
        `Restoring control over the city boosts morale and reopens vital internal rail links.`,
      ],
      uk: [
        `У результаті стрімкого контрнаступу війська держави ${agg} повернули місто ${loc}, відкинувши підрозділи країни ${vic}.`,
        `Повернення контролю над цим центром відновлює логістику та зміцнює бойовий дух армії.`,
      ],
    }),
  },
  {
    id: 'mil_city_liberated',
    kicker: { en: 'Military Chronicle · Liberation', uk: 'Військова хроніка та котли' },
    headline: (agg, vic, loc) => ({
      en: `${agg} Counterattack Reclaims ${loc} From ${vic}`,
      uk: `Успішний контрнаступ: держава ${agg} відбила місто ${loc} у країни ${vic}`,
    }),
    subheadline: () => ({
      en: `Frontline stabilizes as lost territory returns to its original flag.`,
      uk: `Лінія фронту змінюється: раніше втрачена територія повертається додому.`,
    }),
    body: (agg, vic, loc) => ({
      en: [
        `Local reports confirm the flag of ${agg} once again flies over ${loc} after forcing ${vic} units to retreat.`,
        `Commanders now aim to fortify the reclaimed sector against renewed assaults.`,
      ],
      uk: [
        `Місцеві джерела підтверджують: прапор держави ${agg} знову майорить над містом ${loc} після відступу сил країни ${vic}.`,
        `Командування планує оперативно укріпити відбитий напрямок.`,
      ],
    }),
  },
];

const DIPLOMACY_ALLIANCE_TEMPLATES: PairTemplate[] = [
  {
    id: 'dip_new_axis',
    kicker: { en: 'Diplomatic Kaleidoscope · Alliance', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `New Axis of Power: ${a} and ${b} Sign Military Alliance`,
      uk: `Нова вісь сили: держави ${a} та ${b} підписали договір про альянс`,
    }),
    subheadline: () => ({
      en: 'Mutual defense and open border passage reshape regional security.',
      uk: 'Спільна оборона та вільний прохід військ змінюють баланс сил у регіоні.',
    }),
    body: (a, b) => ({
      en: [
        `Foreign ministries confirmed today that ${a} and ${b} ratified a binding military alliance, opening borders to mutual transit.`,
        `Rival capitals immediately began recalculating force balances along the shared frontier.`,
      ],
      uk: [
        `Міністерства закордонних справ підтвердили: держави ${a} та ${b} уклали повноцінний військовий альянс із взаємним правом проходу військ.`,
        `Сусідні столиці вже терміново переглядають свої стратегічні плани на тлі появи нового блоку.`,
      ],
    }),
  },
  {
    id: 'dip_joint_bloc',
    kicker: { en: 'Diplomatic Kaleidoscope · Treaty', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Joint Defense Pact Joins ${a} and ${b} in Strategic Coalition`,
      uk: `Оборонний союз: уряд країни ${a} та держава ${b} об’єднали сили`,
    }),
    subheadline: () => ({
      en: 'Shared deterrence promises rapid military coordination in crisis.',
      uk: 'Договір передбачає взаємну підтримку та заборону будь-яких ворожих дій.',
    }),
    body: (a, b) => ({
      en: [
        `Diplomats in both capitals signed a sweeping security charter uniting ${a} and ${b}.`,
        `Observers describe the accord as a landmark diplomatic breakthrough.`,
      ],
      uk: [
        `Дипломати обох столиць підписали історичну угоду про безпеку між державами ${a} та ${b}.`,
        `Оглядачі називають цей союз одним із найвагоміших дипломатичних кроків кампанії.`,
      ],
    }),
  },
  {
    id: 'dip_brotherhood_arms',
    kicker: { en: 'Diplomatic Kaleidoscope · Pact', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Historic Accord: ${a} and ${b} Pledge Mutual Military Access`,
      uk: `Історична угода: держави ${a} та ${b} створили спільний військовий блок`,
    }),
    subheadline: () => ({
      en: 'Allied troops may now maneuver freely through partner territories.',
      uk: 'Союзні дивізії отримують безперешкодний доступ через кордони партнера.',
    }),
    body: (a, b) => ({
      en: [
        `Military staffs from ${a} and ${b} celebrated the formal opening of joint defense corridors.`,
        `Neighboring governments called urgent meetings to evaluate the newly formed partnership.`,
      ],
      uk: [
        `Військові штаби держав ${a} та ${b} оголосили про відкриття спільних оборонних коридорів.`,
        `У сусідніх державах скликали термінові консультації щодо нового балансу сил.`,
      ],
    }),
  },
];

const DIPLOMACY_REFUSAL_TEMPLATES: PairTemplate[] = [
  {
    id: 'dip_slap_refusal',
    kicker: { en: 'Diplomatic Kaleidoscope · Scandal', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Diplomatic Slap: ${a} Publicly Rejects Proposal From ${b}`,
      uk: `Дипломатичний ляпас: уряд країни ${a} демонстративно відкинув пропозицію держави ${b}`,
    }),
    subheadline: () => ({
      en: 'Bilateral relations cool rapidly after high-profile diplomatic rebuff.',
      uk: 'Двосторонні відносини різко охололи після гучної відмови.',
    }),
    body: (a, b) => ({
      en: [
        `Envoys departed empty-handed after ${a} formally turned down an approach from ${b}.`,
        `Commentators warn the snub could harden attitudes across future negotiations.`,
      ],
      uk: [
        `Посланці повернулися без результату: уряд країни ${a} офіційно відхилив звернення держави ${b}.`,
        `Коментатори попереджають, що такий крок помітно ускладнює майбутні переговори.`,
      ],
    }),
  },
  {
    id: 'dip_cold_shoulder',
    kicker: { en: 'Diplomatic Kaleidoscope · Tension', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Talks Collapse: ${a} Turns Down Diplomatic Overture From ${b}`,
      uk: `Провал переговорів: держава ${a} відхилила ініціативу країни ${b}`,
    }),
    subheadline: () => ({
      en: 'Both ministries issue frosty statements following the rejection.',
      uk: 'Обидва відомства обмінялися прохолодними офіційними заявами.',
    }),
    body: (a, b) => ({
      en: [
        `Closed-door consultations between ${a} and ${b} ended abruptly without an agreement.`,
        `Diplomatic observers track the relations gauge closely for signs of rivalry.`,
      ],
      uk: [
        `Закриті консультації за участю держав ${a} та ${b} завершилися без підписання угоди.`,
        `Аналітики уважно стежать за шкалою відносин на випадок подальшого загострення.`,
      ],
    }),
  },
  {
    id: 'dip_harsh_rebuff',
    kicker: { en: 'Diplomatic Kaleidoscope · Crisis', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `High-Stakes Rebuff: ${a} Shuts Door on ${b} Offer`,
      uk: `Дипломатичний скандал: держава ${a} зачинила двері для пропозиції країни ${b}`,
    }),
    subheadline: () => ({
      en: 'Embassies brace for fallout as trust hits a sharp low.',
      uk: 'Посольства готуються до нової хвилі напруженості у відносинах.',
    }),
    body: (a, b) => ({
      en: [
        `Senior officials in ${a} signaled little patience for terms tabled by ${b}, sparking headlines worldwide.`,
        `Observers caution that diplomatic slights often precede military crises.`,
      ],
      uk: [
        `Керівництво держави ${a} дало чітку відмову уряду країни ${b}, спричинивши гучний резонанс у пресі.`,
        `Дипломати застерігають: гучні відмови нерідко передують прикордонним кризам.`,
      ],
    }),
  },
];

const DIPLOMACY_BETRAYAL_TEMPLATES: PairTemplate[] = [
  {
    id: 'dip_betrayal_pact',
    kicker: { en: 'Diplomatic Kaleidoscope · Betrayal', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Broken Pact: ${a} Shatters Ties and Turns on ${b}`,
      uk: `Зрада союзника: держава ${a} розірвала домовленості з країною ${b}`,
    }),
    subheadline: () => ({
      en: 'Trust evaporates overnight after abrupt diplomatic betrayal.',
      uk: 'Колишня довіра зруйнована миттєво — відносини перейшли у ворожість.',
    }),
    body: (a, b) => ({
      en: [
        `Capitals reacted with shock after ${a} tore up previous understandings and struck against ${b}.`,
        `Ambassadors warned that broken treaties cast a long shadow over future coalitions.`,
      ],
      uk: [
        `Світові столиці приголомшені рішенням уряду країни ${a} розірвати попередні гарантії та піти проти держави ${b}.`,
        `Експерти зауважують, що подібні розриви роблять нові союзи значно крихкішими.`,
      ],
    }),
  },
  {
    id: 'dip_call_to_arms_news',
    kicker: { en: 'Diplomatic Kaleidoscope · Coalition War', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Coalition Mobilizes: ${a} Rally Draws Partner Into War Against ${b}`,
      uk: `Спільний фронт: заклик держави ${a} розширив війну проти країни ${b}`,
    }),
    subheadline: () => ({
      en: 'Alliance obligations pull fresh divisions onto the contested border.',
      uk: 'Союзницькі зобов’язання переводять конфлікт на новий масштаб.',
    }),
    body: (a, b) => ({
      en: [
        `Answering an urgent appeal from ${a}, allied forces entered active hostilities targeting ${b}.`,
        `Strategists note multi-front pressure sharply raises the stakes for all sides.`,
      ],
      uk: [
        `На екстрений заклик уряду країни ${a} союзник вступив у спільну кампанію проти держави ${b}.`,
        `Стратеги наголошують, що скоординована війна на два напрямки різко ускладнює оборону ворога.`,
      ],
    }),
  },
  {
    id: 'dip_relations_shattered',
    kicker: { en: 'Diplomatic Kaleidoscope · Rupture', uk: 'Дипломатичний калейдоскоп' },
    headline: (a, b) => ({
      en: `Diplomatic Rupture: ${a} Declares Open Hostility Toward ${b}`,
      uk: `Розрив відносин: уряд країни ${a} пішов на відкритий конфлікт із державою ${b}`,
    }),
    subheadline: () => ({
      en: 'Former dialogue channels closed indefinitely.',
      uk: 'Канали переговорів припинено на невизначений термін.',
    }),
    body: (a, b) => ({
      en: [
        `Official communiques confirmed an immediate collapse in relations between ${a} and ${b}.`,
        `Regional neighbors began quietly reinforcing border garrisons.`,
      ],
      uk: [
        `Офіційні зведення підтвердили повне припинення дипломатичної довіри між державами ${a} та ${b}.`,
        `Сусіди регіону тихо посилюють охорону власних рубежів.`,
      ],
    }),
  },
];

const ECONOMY_TEMPLATES: Record<'factory_record' | 'militarization' | 'civil_collapse' | 'treasury_record', PairTemplate[]> = {
  factory_record: [
    {
      id: 'eco_industrial_hegemon',
      kicker: { en: 'Economic Barometer · Record', uk: 'Економічний барометр' },
      headline: (a, _b, _loc, num) => ({
        en: `Industrial Hegemon: ${a} First to Reach ${num} Factories`,
        uk: `Індустріальний гегемон: держава ${a} першою у світі довела кількість заводів до ${num}`,
      }),
      subheadline: () => ({
        en: 'Industrial dominance underpins both fiscal strength and military supply.',
        uk: 'Промислове лідерство забезпечує перевагу в економіці та виробництві спорядження.',
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `Verified production audits place ${a} first globally with ${num} operating factories across its major cities.`,
          `Analysts note that compounding factory investment remains the surest engine of long-term power.`,
        ],
        uk: [
          `Останній світовий аудит підтвердив: країна ${a} першою вийшла на позначку ${num} діючих заводів у своїх містах.`,
          `Економісти підкреслюють, що індустріалізація лишається головним фундаментом державної могутності.`,
        ],
      }),
    },
    {
      id: 'eco_factory_boom',
      kicker: { en: 'Economic Barometer · Growth', uk: 'Економічний барометр' },
      headline: (a, _b, _loc, num) => ({
        en: `Industrial Surge: ${a} Hits ${num} Active Factories Worldwide`,
        uk: `Промисловий бум: у державі ${a} працює вже ${num} заводів`,
      }),
      subheadline: () => ({
        en: 'Output record reshapes global manufacturing rankings.',
        uk: 'Новий світовий рекорд змінює рейтинг економічних держав.',
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `Smokestacks and assembly lines across ${a} have pushed total capacity to an unmatched ${num} complexes.`,
          `Competing capitals are racing to match the investment pace.`,
        ],
        uk: [
          `Новозбудовані підприємства вивели державу ${a} у світові лідери з показником ${num} заводів.`,
          `Конкуренти поспішають нарощувати власні промислові потужності.`,
        ],
      }),
    },
    {
      id: 'eco_global_workshop',
      kicker: { en: 'Economic Barometer · Leadership', uk: 'Економічний барометр' },
      headline: (a, _b, _loc, num) => ({
        en: `Global Workshop: ${a} Leads All Nations With ${num} Factories`,
        uk: `Світова майстерня: держава ${a} очолила планету за індустрією (${num} заводів)`,
      }),
      subheadline: () => ({
        en: 'Tax revenue and logistics output hit historic levels.',
        uk: 'Бюджетні надходження та темпи виробництва досягли рекордних позначок.',
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `Trade ministries confirmed ${a} now holds the world’s largest industrial footprint at ${num} facilities.`,
          `Such depth enables sustained mobilization without immediate fiscal exhaustion.`,
        ],
        uk: [
          `Торговельні огляди зафіксували беззаперечне лідерство країни ${a} — ${num} промислових об’єктів.`,
          `Така база дозволяє впевнено підтримувати як бюджет, так і потреби армії.`,
        ],
      }),
    },
  ],
  militarization: [
    {
      id: 'eco_all_for_front',
      kicker: { en: 'Economic Barometer · War Economy', uk: 'Економічний барометр' },
      headline: (a, _b, _loc, num) => ({
        en: `All for the Front: ${a} Shifts ${num}% of Factories to War Production`,
        uk: `Усе для фронту: країна ${a} перевела понад 70% заводів на військові рейки`,
      }),
      subheadline: (_a, _b, _loc, num) => ({
        en: `Military share stands at ${num}% as consumer goods shrink.`,
        uk: `Частка військових заводів сягнула ${num}% — економіка працює на оборону.`,
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `Production monitors report that ${a} has dedicated ${num}% of its entire industrial pool to military equipment.`,
          `Economists caution that steep militarization squeezes tax income while stockpiling hardware fast.`,
        ],
        uk: [
          `Аналітики зафіксували різку мілітаризацію: уряд країни ${a} спрямував ${num}% усіх заводів на військові потреби.`,
          `Фахівці попереджають: такий крок різко прискорює випуск спорядження ціною падіння податкових надходжень.`,
        ],
      }),
    },
    {
      id: 'eco_war_rails',
      kicker: { en: 'Economic Barometer · Mobilization', uk: 'Економічний барометр' },
      headline: (a) => ({
        en: `Wartime Mobilization: ${a} Prioritizes Military Output Over Civilian Goods`,
        uk: `Військова економіка: держава ${a} різко наростила частку оборонних заводів`,
      }),
      subheadline: () => ({
        en: 'Equipment lines surge while treasuries watch daily upkeep closely.',
        uk: 'Виробництво спорядження стрімко зростає попри навантаження на бюджет.',
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `With ${num}% of factories running military shifts, ${a} is unmistakably preparing for sustained operations.`,
          `Neighboring ministries describe the pivot as a stark strategic signal.`,
        ],
        uk: [
          `Перевівши ${num}% заводів у військовий сектор, держава ${a} готується до затяжного протистояння.`,
          `Сусідні країни оцінюють це рішення як тривожний сигнал.`,
        ],
      }),
    },
  ],
  civil_collapse: [
    {
      id: 'eco_civil_collapse',
      kicker: { en: 'Economic Barometer · Collapse', uk: 'Економічний барометр' },
      headline: (a) => ({
        en: `Economic Collapse: Civil War Shakes Revenues Inside ${a}`,
        uk: `Економічний колапс: громадянський розкол підірвав фінанси держави ${a}`,
      }),
      subheadline: () => ({
        en: 'Tax income plunges as internal conflict disrupts factories and trade.',
        uk: 'Податкові надходження різко впали через внутрішній розпад країни.',
      }),
      body: (a) => ({
        en: [
          `Markets recoiled today as civil strife crippled industrial output and tax collection across ${a}.`,
          `Economists estimate stabilization will take sustained peace and reconstruction.`,
        ],
        uk: [
          `Фінансові ринки відреагували обвалом після того, як внутрішній розкол паралізував економіку країни ${a}.`,
          `Експерти попереджають: відновлення прибутків неможливе без повернення стабільності.`,
        ],
      }),
    },
    {
      id: 'eco_market_panic',
      kicker: { en: 'Economic Barometer · Crisis', uk: 'Економічний барометр' },
      headline: (a) => ({
        en: `Fiscal Turmoil Strikes ${a} Amid Domestic Uprising`,
        uk: `Фінансова криза охопила державу ${a} на тлі внутрішнього повстання`,
      }),
      subheadline: () => ({
        en: 'Bond traders suspend quotes until capital authority is restored.',
        uk: 'Біржові котирування призупинено до стабілізації влади.',
      }),
      body: (a) => ({
        en: [
          `Emergency audits reveal severe tax contraction inside ${a} following the splinter revolt.`,
          `Logistics desks advise caution across all connected trade routes.`,
        ],
        uk: [
          `Екстрений аудит показав трикратне падіння надходжень до скарбниці країни ${a}.`,
          `Підприємства припиняють інвестиції до завершення внутрішньої війни.`,
        ],
      }),
    },
  ],
  treasury_record: [
    {
      id: 'eco_treasury_record',
      kicker: { en: 'Economic Barometer · Reserve Record', uk: 'Економічний барометр' },
      headline: (a, _b, _loc, num) => ({
        en: `Golden Reserve: ${a} Treasury Surpasses ${num.toLocaleString()} Credits`,
        uk: `Золотий рекорд: скарбниця держави ${a} перетнула позначку ${num.toLocaleString()}`,
      }),
      subheadline: () => ({
        en: 'Massive cash reserves give unmatched diplomatic and military flexibility.',
        uk: 'Гігантські фінансові резерви відкривають шлях до масштабної експансії.',
      }),
      body: (a, _b, _loc, num) => ({
        en: [
          `Banking disclosures confirm ${a} accumulated more than ${num.toLocaleString()} in sovereign reserves.`,
          `Such liquidity allows rapid factory construction and army mobilization.`,
        ],
        uk: [
          `Фінансові звіти підтверджують: уряд країни ${a} накопичив понад ${num.toLocaleString()} у державній скарбниці.`,
          `Такі резерви дозволяють миттєво фінансувати нові заводи й армію.`,
        ],
      }),
    },
  ],
};

const UPHEAVAL_TEMPLATES: Record<'civil_split' | 'naval_strike' | 'fleet_record', PairTemplate[]> = {
  civil_split: [
    {
      id: 'uph_empire_split',
      kicker: { en: 'Global Upheaval & Uprisings', uk: 'Світові потрясіння та повстання' },
      headline: (rebel) => ({
        en: `Imperial Split: After Capital Falls, ${rebel} Emerges on the Map`,
        uk: `Розкол імперії: після падіння столиці на карті з'явилася нова держава ${rebel}`,
      }),
      subheadline: (_rebel, old) => ({
        en: `Splinter government breaks away from weakened ${old}.`,
        uk: `Нова вільна влада відокремилася від ослабленої країни ${old}.`,
      }),
      body: (rebel, old) => ({
        en: [
          `Shockwaves rippled across the map as the fall of ${old}'s capital triggered the birth of ${rebel}.`,
          `Cartographers rushed to print updated borders while civil fighting engulfed former heartlands.`,
        ],
        uk: [
          `Після падіння столиці країни ${old} політичний розкол спричинив появу нової держави — ${rebel}.`,
          `Картографи терміново оновлюють атласи, а всередині колишньої країни спалахнула запекла боротьба.`,
        ],
      }),
    },
    {
      id: 'uph_new_republic',
      kicker: { en: 'Global Upheaval & Uprisings', uk: 'Світові потрясіння та повстання' },
      headline: (rebel, old) => ({
        en: `New State Born: ${rebel} Declares Split From ${old}`,
        uk: `Народження нової держави: ${rebel} виходить зі складу країни ${old}`,
      }),
      subheadline: () => ({
        en: 'Capital collapse sparks swift political fragmentation.',
        uk: 'Втрата столиці спровокувала стрімку політичну фрагментацію.',
      }),
      body: (rebel, old) => ({
        en: [
          `Following turmoil inside ${old}, provisional authorities proclaimed the independent state of ${rebel}.`,
          `International observers watch closely to see whether the new government can survive.`,
        ],
        uk: [
          `На тлі хаосу в країні ${old} місцеві лідери проголосили незалежну державу ${rebel}.`,
          `Світова спільнота стежить, чи втримається нова республіка у війні за визнання.`,
        ],
      }),
    },
    {
      id: 'uph_civil_uprising',
      kicker: { en: 'Global Upheaval & Uprisings', uk: 'Світові потрясіння та повстання' },
      headline: (rebel, old) => ({
        en: `Uprising Splits Map: ${rebel} Challenges Ruled Lands of ${old}`,
        uk: `Повстання змінило карту: держава ${rebel} кинула виклик владі країни ${old}`,
      }),
      subheadline: () => ({
        en: 'A fresh front opens right inside the collapsing nation.',
        uk: 'Новий фронт відкрився всередині самої ослабленої держави.',
      }),
      body: (rebel, old) => ({
        en: [
          `Armed factions proclaiming ${rebel} seized outlying provinces from ${old} after the capital fell.`,
          `Analysts warn internal collapse often invites opportunistic invasions from abroad.`,
        ],
        uk: [
          `Після падіння столиці прихильники держави ${rebel} перебрали контроль над частиною провінцій країни ${old}.`,
          `Аналітики попереджають, що розкол несе загрозу втручання сусідніх держав.`,
        ],
      }),
    },
  ],
  naval_strike: [
    {
      id: 'uph_sea_battle',
      kicker: { en: 'Global Upheaval · Naval Clash', uk: 'Світові потрясіння та повстання' },
      headline: (a, b) => ({
        en: `Battle for the Sea: ${a} Fleet Strikes Forces of ${b}`,
        uk: `Битва за контроль над морем: флот держави ${a} завдав удару ескадрі країни ${b}`,
      }),
      subheadline: () => ({
        en: 'Heavy naval guns rattle coastal defenses and shipping lanes.',
        uk: 'Важка корабельна артилерія стрясає узбережжя та морські шляхи.',
      }),
      body: (a, b) => ({
        en: [
          `Naval squadrons flying the banner of ${a} delivered heavy bombardments against coastal forces of ${b}.`,
          `Admirals stress that sea supremacy increasingly decides the tempo of coastal campaigns.`,
        ],
        uk: [
          `Морська ескадра держави ${a} завдала потужного артилерійського удару по позиціях країни ${b}.`,
          `Флотоводці наголошують, що контроль над морем дедалі сильніше впливає на перебіг боїв уздовж узбережжя.`,
        ],
      }),
    },
    {
      id: 'uph_battleship_salvo',
      kicker: { en: 'Global Upheaval · Bombardment', uk: 'Світові потрясіння та повстання' },
      headline: (a, b) => ({
        en: `Thunder on the Coast: ${a} Battleships Shell ${b} Positions`,
        uk: `Грім над морем: лінкори держави ${a} обстріляли позиції країни ${b}`,
      }),
      subheadline: () => ({
        en: 'Shore support softens defenders ahead of land maneuvers.',
        uk: 'Вогнева підтримка з моря послаблює оборону ворога на березі.',
      }),
      body: (a, b) => ({
        en: [
          `Witnesses reported repeated salvo flashes as ${a} warships engaged targets held by ${b}.`,
          `Port authorities temporarily suspended civilian sailings near the strike sector.`,
        ],
        uk: [
          `Очевидці повідомили про залпи великого калібру — кораблі держави ${a} уразили прибережні сили країни ${b}.`,
          `Торговельне судноплавство в районі операції тимчасово обмежено.`,
        ],
      }),
    },
    {
      id: 'uph_maritime_dominance',
      kicker: { en: 'Global Upheaval · Fleet Operations', uk: 'Світові потрясіння та повстання' },
      headline: (a, b) => ({
        en: `Maritime Showdown: ${a} Projects Naval Firepower Against ${b}`,
        uk: `Боротьба за акваторію: флот держави ${a} атакував сили країни ${b}`,
      }),
      subheadline: () => ({
        en: 'Coastal security becomes a decisive frontline priority.',
        uk: 'Безпека морських рубежів виходить на перший план.',
      }),
      body: (a, b) => ({
        en: [
          `Strike vessels from ${a} executed an effective coastal salvo targeting ${b} formations.`,
          `Analysts note rival navies are accelerating shipbuilding in response.`,
        ],
        uk: [
          `Бойові кораблі держави ${a} провели результативну морську операцію проти підрозділів країни ${b}.`,
          `Суперники терміново нарощують фінансування власних верфей.`,
        ],
      }),
    },
  ],
  fleet_record: [
    {
      id: 'uph_first_fleet_record',
      kicker: { en: 'Global Upheaval · Naval Era', uk: 'Світові потрясіння та повстання' },
      headline: (a) => ({
        en: `${a} Becomes First Nation to Launch a Modern Naval Fleet`,
        uk: `Світовий рекорд флоту: держава ${a} першою спустила на воду нову ескадру`,
      }),
      subheadline: () => ({
        en: 'Maritime admirals warn that sea lanes are no longer uncontested.',
        uk: 'Контроль над протоками й узбережжям виходить на новий рівень.',
      }),
      body: (a) => ({
        en: [
          `Harbor observers confirmed ${a} commissioned the first modern naval squadron of the era.`,
          `Rival capitals are rushing to expand port capacity in response.`,
        ],
        uk: [
          `Портові спостерігачі підтвердили: країна ${a} першою ввела до строю новозбудовану ескадру сучасного флоту.`,
          `Сусідні держави терміново переглядають бюджети на кораблебудування.`,
        ],
      }),
    },
    {
      id: 'uph_new_armada',
      kicker: { en: 'Global Upheaval · Maritime Record', uk: 'Світові потрясіння та повстання' },
      headline: (a) => ({
        en: `New Armada Sets Sail: ${a} Opens Modern Naval Race`,
        uk: `Початок морської гонки: держава ${a} вивела в море перший бойовий флот`,
      }),
      subheadline: () => ({
        en: 'Destroyers, submarines, and battleships redraw strategic maps.',
        uk: 'Есмінці, субмарини й лінкори змінюють морську стратегію світу.',
      }),
      body: (a) => ({
        en: [
          `Sea power entered a decisive chapter today as ${a}'s newly built squadron cleared port.`,
          `Coastal nations are re-evaluating harbor defenses across every ocean.`,
        ],
        uk: [
          `Світова стратегія отримала новий вимір після виходу першої сучасної ескадри держави ${a}.`,
          `Прибережні столиці поспішають зміцнювати оборону своїх портів.`,
        ],
      }),
    },
  ],
};

type SatireQuoteKind =
  | 'new_territories'
  | 'red_lines'
  | 'memorandum_guarantees'
  | 'concern_deescalation'
  | 'goodwill_gesture';

function pickRandomQuote<T>(pool: T[]): T {
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildSatireQuote(
  kind: SatireQuoteKind,
  aggUk: string,
  aggEn: string,
  vicUk: string,
  vicEn: string
): { uk: string; en: string } {
  switch (kind) {
    case 'new_territories':
      return pickRandomQuote([
        {
          uk: `«Уряд держави ${aggUk} офіційно вписав захоплені землі країни ${vicUk} у свою конституцію як „нові історичні території“».`,
          en: `"The government of ${aggEn} has officially inscribed seized lands of ${vicEn} into its constitution as 'new historical territories'."`,
        },
        {
          uk: `«У столиці держави ${aggUk} заявили, що кордон із країною ${vicUk} "не пересувався — просто земля сама попросилася в нові атласи"».`,
          en: `"The capital of ${aggEn} insisted its border with ${vicEn} 'did not move — the terrain simply volunteered for new atlases'."`,
        },
      ]);
    case 'red_lines':
      return pickRandomQuote([
        {
          uk: `«МЗС держави ${vicUk} провело 47-му „остаточну червону лінію“, яку війська країни ${aggUk} успішно перетнули ще під час обіду».`,
          en: `"The foreign ministry of ${vicEn} drew its 47th 'final red line,' which ${aggEn} forces comfortably crossed before lunch."`,
        },
        {
          uk: `«На брифінгу запевнили: попередня червона лінія проти держави ${aggUk} була „консультативною“, а нова вже точно незламна — до наступного вівторка».`,
          en: `"Briefers assured reporters the previous red line against ${aggEn} was merely 'advisory,' while this new one is definitely ironclad — until Tuesday."`,
        },
        {
          uk: `«Після того як держава ${aggUk} перетнула чергову межу, дипломати офіційно оголосили її „рожевою зоною переосмислення“».`,
          en: `"After ${aggEn} crossed yet another boundary, diplomats quietly reclassified it as a 'pink zone of strategic reflection'."`,
        },
        {
          uk: `«Червона лінія навколо країни ${vicUk} виявилася настільки еластичною, що її успішно розтягнули ще на дві області».`,
          en: `"The red line protecting ${vicEn} proved remarkably elastic, stretching effortlessly across two additional provinces."`,
        },
        {
          uk: `«Офіційний речник заявив: „Ми не відступаємо від червоної лінії — ми просто переносимо її туди, де ще не пройшли танки держави ${aggUk}“».`,
          en: `"An official spokesperson explained: 'We are not retreating from the red line — we are relocating it ahead of ${aggEn}'s armor'."`,
        },
        {
          uk: `«Експерти підрахували: якби кожна червона лінія щодо держави ${aggUk} була справжнім парканом, континент давно потонув би у фарбі».`,
          en: `"Analysts estimate that if every red line issued to ${aggEn} were a real fence, the continent would drown in crimson paint."`,
        },
        {
          uk: `«У штаб-квартирі саміту запевнили країну ${vicUk}, що „наступне перетинання точно потягне за собою ще суворішу чернетку резолюції“».`,
          en: `"Summit headquarters assured ${vicEn} that 'the very next crossing will trigger an even sterner draft resolution'."`,
        },
      ]);
    case 'memorandum_guarantees':
      return pickRandomQuote([
        {
          uk: `«Світові гаранти нагадали уряду країни ${vicUk} про непорушність умов меморандумів і висловили рішучу моральну підтримку».`,
          en: `"Global guarantors reminded ${vicEn} of the inviolability of security memoranda and expressed resolute moral support."`,
        },
        {
          uk: `«Дипломати підтвердили: паперові гарантії безпеки для країни ${vicUk} чинні на 100%, окрім випадків, коли хтось справді нападає».`,
          en: `"Diplomats confirmed paper security guarantees for ${vicEn} remain 100% valid, except in the unfortunate event of an actual invasion."`,
        },
      ]);
    case 'concern_deescalation':
      return pickRandomQuote([
        {
          uk: `«Міжнародна коаліція закликала обидві сторони — і нападника ${aggUk}, і державу ${vicUk} — не піддаватися на провокації та поважати папір, на якому написані договори».`,
          en: `"An international coalition urged both sides — aggressor ${aggEn} and ${vicEn} — to avoid provocation and respect the paper treaties are printed on."`,
        },
        {
          uk: `«Саміт досяг прориву: делегати домовилися „глибоко стурбовано спостерігати“ ще інтенсивніше за діями держав ${aggUk} та ${vicUk}».`,
          en: `"The summit achieved a breakthrough: delegates agreed to watch ${aggEn} and ${vicEn} with 'deeply concerned intensity'."`,
        },
        {
          uk: `«Речник закликав не дражнити державу ${aggUk}, доки дипломати уточнюють, де закінчуються їхні „негайні червоні лінії“».`,
          en: `"A spokesperson warned against provoking ${aggEn} while diplomats double-check where their 'urgent red lines' actually begin."`,
        },
      ]);
    case 'goodwill_gesture':
      return pickRandomQuote([
        {
          uk: `«Командування держави ${vicUk} оголосило відхід військ „жестом доброї волі та перегрупуванням на вигідніші рубежі“».`,
          en: `"High command of ${vicEn} described the withdrawal of its troops as 'a gesture of goodwill and regrouping to more advantageous lines'."`,
        },
        {
          uk: `«Штаб назвав втрату сектора „плановим вирівнюванням фронту для зручнішого ведення переговорів“».`,
          en: `"Headquarters described the lost sector as 'a scheduled straightening of the front for smoother negotiations'."`,
        },
      ]);
  }
}

function pickLandIllustration(
  region: NewsRegion,
  fallback: NewsIllustrationId = 'tank_breakthrough'
): NewsIllustrationId {
  if (region === 'middle_east' || region === 'africa') return 'desert_battle';
  if (region === 'asia' || region === 'americas') return 'mountain_jungle';
  return fallback;
}

function isHeadlineRecent(
  tracker: WorldNewsTracker,
  headlineUk: string,
  headlineEn: string
): boolean {
  return (
    headlineUk === tracker.lastHeadlineUk ||
    headlineEn === tracker.lastHeadlineEn ||
    tracker.recentHeadlinesUk.includes(headlineUk) ||
    tracker.recentHeadlinesEn.includes(headlineEn)
  );
}

function recordTemplateUsage(
  tracker: WorldNewsTracker,
  templateId: string,
  headlineUk: string,
  headlineEn: string
): void {
  tracker.lastTemplateId = templateId;
  tracker.recentTemplateIds = [
    templateId,
    ...tracker.recentTemplateIds.filter((id) => id !== templateId),
  ].slice(0, MAX_RECENT_TEMPLATES);
  tracker.lastHeadlineUk = headlineUk;
  tracker.lastHeadlineEn = headlineEn;
  tracker.recentHeadlinesUk = [
    headlineUk,
    ...tracker.recentHeadlinesUk.filter((h) => h !== headlineUk),
  ].slice(0, MAX_RECENT_TEMPLATES);
  tracker.recentHeadlinesEn = [
    headlineEn,
    ...tracker.recentHeadlinesEn.filter((h) => h !== headlineEn),
  ].slice(0, MAX_RECENT_TEMPLATES);
}

function pickFromPool<T extends { id: string }>(tracker: WorldNewsTracker, pool: T[]): T {
  const fresh = pool.filter(
    (t) => t.id !== tracker.lastTemplateId && !tracker.recentTemplateIds.includes(t.id)
  );
  const candidates =
    fresh.length > 0 ? fresh : pool.filter((t) => t.id !== tracker.lastTemplateId);
  const finalPool = candidates.length > 0 ? candidates : pool;
  const idx =
    Math.abs(tracker.issueNumber * 7 + tracker.recentTemplateIds.length * 3) % finalPool.length;
  return finalPool[idx];
}

function detectRegion(lon: number, lat: number): NewsRegion {
  if (lon < -30) return 'americas';
  if (lon >= -18 && lon <= 45 && lat >= 35) return 'europe';
  if (lon > 28 && lon <= 65 && lat >= 12 && lat < 42) return 'middle_east';
  if (lon >= -20 && lon <= 52 && lat < 35) return 'africa';
  return 'asia';
}

function getCountryRegion(world: GeneratedVoronoiWorld, countryId: string): NewsRegion {
  const c = world.countryById.get(countryId);
  if (!c) return 'europe';
  const refProv =
    (c.capitalProvinceId !== null ? world.provinces[c.capitalProvinceId] : undefined) ??
    c.provinces[0];
  if (!refProv) return 'europe';
  return detectRegion(refProv.lon, refProv.lat);
}

function getCountryName(c: CountryData | undefined, fallbackId: string, uk: boolean): string {
  if (!c) return fallbackId;
  return uk ? c.meta.uk : c.meta.en;
}

/**
 * Maps each real city in MAJOR_CITIES to its single exact province ID once per world,
 * preventing neighboring hex captures from falsely triggering a city/capital headline.
 */
function ensureCityProvinceMap(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld
): Map<number, { en: string; uk: string; isCapital: boolean }> {
  if (tracker.cityByProvinceId) return tracker.cityByProvinceId;
  const map = new Map<number, { en: string; uk: string; isCapital: boolean }>();

  // 1. Exact country capitals first
  for (const c of world.countries) {
    if (c.capitalProvinceId === null) continue;
    const capCity = MAJOR_CITIES.find((mc) => mc.countryCode === c.meta.code && mc.isCapital);
    if (capCity) {
      map.set(c.capitalProvinceId, { en: capCity.en, uk: capCity.uk, isCapital: true });
    } else {
      map.set(c.capitalProvinceId, {
        en: `${c.meta.en} Capital`,
        uk: `столиця країни ${c.meta.uk}`,
        isCapital: true,
      });
    }
  }

  // 2. Map each remaining white-dot city to at most ONE closest province inside its country
  const MAX_DIST_SQ = 0.45 * 0.45;
  for (const mc of MAJOR_CITIES) {
    if (mc.isCapital) continue;
    let bestProvId = -1;
    let bestD2 = MAX_DIST_SQ;
    for (const p of world.provinces) {
      if (p.countryMeta?.code !== mc.countryCode) continue;
      const d2 = (p.lon - mc.lon) ** 2 + (p.lat - mc.lat) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestProvId = p.id;
      }
    }
    if (bestProvId !== -1 && !map.has(bestProvId)) {
      map.set(bestProvId, { en: mc.en, uk: mc.uk, isCapital: false });
    }
  }

  tracker.cityByProvinceId = map;
  return map;
}

function getCityNameForProvince(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  provinceId: number
): { en: string; uk: string; isCapital: boolean } | null {
  return ensureCityProvinceMap(tracker, world).get(provinceId) ?? null;
}

export function generateCaptureNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  provinceId: number,
  aggressorId: string,
  victimId: string,
  day: number,
  playerCountryId: string | null
): WorldNewsIssue[] {
  const issues: WorldNewsIssue[] = [];
  const agg = world.countryById.get(aggressorId);
  const vic = world.countryById.get(victimId);
  const aggEn = getCountryName(agg, aggressorId, false);
  const aggUk = getCountryName(agg, aggressorId, true);
  const vicEn = getCountryName(vic, victimId, false);
  const vicUk = getCountryName(vic, victimId, true);

  const warKey = aggressorId < victimId ? `${aggressorId}:${victimId}` : `${victimId}:${aggressorId}`;
  const prevCount = tracker.capturedCountByWar.get(warKey) ?? 0;
  const nextCount = prevCount + 1;
  tracker.capturedCountByWar.set(warKey, nextCount);

  const cityInfo = getCityNameForProvince(tracker, world, provinceId);
  const prov = world.provinces[provinceId];
  const region: NewsRegion = prov ? detectRegion(prov.lon, prov.lat) : getCountryRegion(world, victimId);
  const involvesPlayer = aggressorId === playerCountryId || victimId === playerCountryId;

  // 1. Capital or major white-dot city capture (ONLY exact province match)
  if (cityInfo) {
    const firstOwner = tracker.cityFirstOwnerByProvId.get(provinceId);
    if (!firstOwner) {
      tracker.cityFirstOwnerByProvId.set(provinceId, victimId);
    }
    const isRecapture = !!firstOwner && firstOwner === aggressorId;
    const eventKey = `${provinceId}:${aggressorId}:${isRecapture ? 'recap' : 'cap'}`;

    if (!tracker.announcedCities.has(eventKey)) {
      tracker.announcedCities.add(eventKey);
      const isCap = cityInfo.isCapital;
      if (isCap || isRecapture || day - tracker.lastFrontlineDay >= 5 || involvesPlayer) {
        const pool = isRecapture ? CITY_RECAPTURE_TEMPLATES : CITY_CAPTURE_TEMPLATES;
        const tpl = pickFromPool(tracker, pool);
        const issueNum = ++tracker.issueNumber;

        const hlUk = isCap
          ? `Держава ${aggUk} захопила столицю (${cityInfo.uk}) — уряд країни ${vicUk} втрачає контроль`
          : tpl.headline(aggUk, vicUk, cityInfo.uk, issueNum).uk;
        const hlEn = isCap
          ? `${aggEn} Captures ${cityInfo.en} as ${vicEn} Government Reels`
          : tpl.headline(aggEn, vicEn, cityInfo.en, issueNum).en;

        if (!isHeadlineRecent(tracker, hlUk, hlEn)) {
          tracker.lastFrontlineDay = day;
          recordTemplateUsage(tracker, isCap ? `cap_${provinceId}` : tpl.id, hlUk, hlEn);
          const quote = buildSatireQuote(
            isCap
              ? 'memorandum_guarantees'
              : issueNum % 2 === 0
                ? 'new_territories'
                : 'red_lines',
            aggUk,
            aggEn,
            vicUk,
            vicEn
          );
          const baseBodyEn = isCap
            ? [
                `Military correspondents report that ${aggEn} columns have secured ${cityInfo.en}, marking one of the most consequential shifts in the conflict against ${vicEn}.`,
                `With the fall of the capital, diplomatic circles warn that ${vicEn} faces severe internal instability and imminent demands for capitulation.`,
              ]
            : tpl.body(aggEn, vicEn, cityInfo.en, issueNum).en;
          const baseBodyUk = isCap
            ? [
                `Військові кореспонденти повідомляють, що підрозділи держави ${aggUk} закріпилися у столиці (${cityInfo.uk}), зафіксувавши вагомий успіх у конфлікті за участю країн ${aggUk} та ${vicUk}.`,
                `Після падіння столиці дипломати попереджають про різку дестабілізацію в державі ${vicUk} та загрозу швидкої капітуляції.`,
              ]
            : tpl.body(aggUk, vicUk, cityInfo.uk, issueNum).uk;
          issues.push({
            id: `news_cap_${day}_${provinceId}_${issueNum}`,
            issueNumber: issueNum,
            day,
            category: 'frontline',
            kicker: isCap
              ? {
                  en: 'Breaking · Capital Falls',
                  uk: 'Військова хроніка · Падіння столиці',
                }
              : tpl.kicker,
            headline: { en: hlEn, uk: hlUk },
            subheadline: isCap
              ? {
                  en: `Historic shift in the war: control of the seat of power now rests with ${aggEn}.`,
                  uk: `Переломний момент війни: ключовий центр управління перейшов під контроль держави ${aggUk}.`,
                }
              : {
                  en: tpl.subheadline(aggEn, vicEn, cityInfo.en, issueNum).en,
                  uk: tpl.subheadline(aggUk, vicUk, cityInfo.uk, issueNum).uk,
                },
            body: {
              en: [...baseBodyEn, quote.en],
              uk: [...baseBodyUk, quote.uk],
            },
            caption: {
              en: `Fig. ${issueNum} — Operational engraving tracing ${aggEn}'s advance at ${cityInfo.en}.`,
              uk: `Рис. ${issueNum} — Оперативна гравюра подій за участю держави ${aggUk} у районі міста ${cityInfo.uk}.`,
            },
            breaking: isCap || involvesPlayer,
            read: false,
            countryCode: agg?.meta.code,
            illustration: isCap ? 'capital_fall' : pickLandIllustration(region, 'tank_breakthrough'),
          });

          // Pair capital fall with a satirical international reaction
          if (isCap && day - tracker.lastSatireDay >= 3) {
            tracker.lastSatireDay = day;
            issues.push(
              buildSatireIssue(
                tracker,
                day,
                region,
                aggEn,
                aggUk,
                vicEn,
                vicUk,
                cityInfo.en,
                `місто ${cityInfo.uk}`,
                agg?.meta.code
              )
            );
          }
          return issues;
        }
      }
    }
  }

  // 2. Major breakthrough (every 5 captured hexes in a war)
  if (nextCount >= 5 && nextCount % 5 === 0 && day - tracker.lastFrontlineDay >= 4) {
    const hlUk = `Держава ${aggUk} прорвала оборону країни ${vicUk} — захоплено вже ${nextCount} провінцій`;
    const hlEn = `${aggEn} Sweeps ${nextCount} Provinces From ${vicEn} in Sustained Offensive`;
    if (!isHeadlineRecent(tracker, hlUk, hlEn)) {
      tracker.lastFrontlineDay = day;
      const issueNum = ++tracker.issueNumber;
      recordTemplateUsage(tracker, `brk_${warKey}_${nextCount}`, hlUk, hlEn);
      const quote = buildSatireQuote(
        nextCount >= 10 ? 'new_territories' : 'red_lines',
        aggUk,
        aggEn,
        vicUk,
        vicEn
      );
      const illu: NewsIllustrationId =
        region === 'europe' ? 'tank_breakthrough' : pickLandIllustration(region, 'tank_breakthrough');
      issues.push({
        id: `news_brk_${day}_${warKey}_${nextCount}`,
        issueNumber: issueNum,
        day,
        category: 'frontline',
        kicker: {
          en: 'Operational Breakthrough',
          uk: 'Великий прорив фронту',
        },
        headline: { en: hlEn, uk: hlUk },
        subheadline: {
          en: `Frontline redraws rapidly as ${vicEn} struggles to stabilize retreating lines.`,
          uk: `Лінія фронту стрімко зміщується вглиб території країни ${vicUk}.`,
        },
        body: {
          en: [
            `Fresh field dispatches confirm that ${aggEn} has now captured ${nextCount} sectors from ${vicEn} since hostilities erupted.`,
            `Commanders caution that supply lines are stretching thin, yet momentum remains decisively on the offensive side.`,
            quote.en,
          ],
          uk: [
            `Свіжі зведення підтверджують, що від початку боїв держава ${aggUk} уже взяла під контроль ${nextCount} секторів країни ${vicUk}.`,
            `Командування попереджає про розтягнення ліній постачання, проте стратегічна ініціатива залишається у наступаючої сторони.`,
            quote.uk,
          ],
        },
        caption: {
          en: `Fig. ${issueNum} — Frontline engraving documenting ${nextCount} captured provinces in the ${aggEn}–${vicEn} theater.`,
          uk: `Рис. ${issueNum} — Гравюра просування: ${nextCount} захоплених провінцій у конфлікті за участю країн ${aggUk} та ${vicUk}.`,
        },
        breaking: false,
        read: false,
        countryCode: agg?.meta.code,
        illustration: illu,
      });
    }
  }

  return issues;
}

export function generateWarSatireNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  war: ActiveWar,
  day: number
): WorldNewsIssue | null {
  if (tracker.announcedWars.has(war.id)) return null;
  if (day - tracker.lastSatireDay < 3) return null;
  tracker.announcedWars.add(war.id);
  tracker.lastSatireDay = day;

  const agg = world.countryById.get(war.aggressorId);
  const vic = world.countryById.get(war.defenderId);
  const aggEn = getCountryName(agg, war.aggressorId, false);
  const aggUk = getCountryName(agg, war.aggressorId, true);
  const vicEn = getCountryName(vic, war.defenderId, false);
  const vicUk = getCountryName(vic, war.defenderId, true);
  const region = getCountryRegion(world, war.defenderId);
  const locEn = `${vicEn} border`;
  const locUk = `біля кордону країни ${vicUk}`;

  return buildSatireIssue(tracker, day, region, aggEn, aggUk, vicEn, vicUk, locEn, locUk, agg?.meta.code);
}

function pickTemplate(tracker: WorldNewsTracker, region: NewsRegion): RegionalNewsTemplate {
  const combinedPool = [
    ...GLOBAL_SATIRE_TEMPLATES,
    ...REGION_TEMPLATES.filter((t) => t.region === region),
  ];
  const candidates = combinedPool.filter(
    (t) => t.id !== tracker.lastTemplateId && !tracker.recentTemplateIds.includes(t.id)
  );
  const allFallback = [...GLOBAL_SATIRE_TEMPLATES, ...REGION_TEMPLATES];
  const pool =
    candidates.length > 0
      ? candidates
      : allFallback.filter((t) => t.id !== tracker.lastTemplateId && !tracker.recentTemplateIds.includes(t.id));
  const finalPool =
    pool.length > 0 ? pool : allFallback.filter((t) => t.id !== tracker.lastTemplateId);
  const idx =
    Math.abs(tracker.issueNumber * 7 + tracker.recentTemplateIds.length * 3) % finalPool.length;
  return finalPool[idx];
}

function buildSatireIssue(
  tracker: WorldNewsTracker,
  day: number,
  region: NewsRegion,
  aggEn: string,
  aggUk: string,
  vicEn: string,
  vicUk: string,
  locEn: string,
  locUk: string,
  countryCode?: string
): WorldNewsIssue {
  const issueNum = ++tracker.issueNumber;
  let tpl = pickTemplate(tracker, region);
  const level = Math.min(99, 8 + issueNum * 2);

  let headlineUk = tpl.headline(aggUk, vicUk, locUk, level).uk;
  let headlineEn = tpl.headline(aggEn, vicEn, locEn, level).en;

  // Hard safeguard against repeating any of the last 20 headlines
  if (isHeadlineRecent(tracker, headlineUk, headlineEn)) {
    const allPool = [...GLOBAL_SATIRE_TEMPLATES, ...REGION_TEMPLATES];
    const alt = allPool.find(
      (t) => t.id !== tpl.id && !tracker.recentTemplateIds.includes(t.id)
    );
    if (alt) {
      tpl = alt;
      headlineUk = tpl.headline(aggUk, vicUk, locUk, level).uk;
      headlineEn = tpl.headline(aggEn, vicEn, locEn, level).en;
    }
  }

  recordTemplateUsage(tracker, tpl.id, headlineUk, headlineEn);

  const subUk = tpl.subheadline(aggUk, vicUk).uk;
  const subEn = tpl.subheadline(aggEn, vicEn).en;
  const satireKind: SatireQuoteKind =
    issueNum % 3 === 0
      ? 'concern_deescalation'
      : issueNum % 3 === 1
        ? 'red_lines'
        : 'memorandum_guarantees';
  const quote = buildSatireQuote(satireKind, aggUk, aggEn, vicUk, vicEn);
  const bodyUk = [...tpl.body(aggUk, vicUk, locUk, level).uk, quote.uk];
  const bodyEn = [...tpl.body(aggEn, vicEn, locEn, level).en, quote.en];
  const satireIllu: NewsIllustrationId =
    issueNum % 4 === 0
      ? pickLandIllustration(region, 'tank_breakthrough')
      : issueNum % 4 === 1
        ? 'empty_un_hall'
        : issueNum % 4 === 2
          ? 'diplomatic_scandal'
          : 'empty_un_hall';

  return {
    id: `news_satire_${day}_${issueNum}_${tpl.id}`,
    issueNumber: issueNum,
    day,
    category: 'satire',
    kicker: tpl.kicker,
    headline: { en: headlineEn, uk: headlineUk },
    subheadline: { en: subEn, uk: subUk },
    body: { en: bodyEn, uk: bodyUk },
    caption: {
      en: `Fig. ${issueNum} — Diplomats reviewing emergency phrasing before the afternoon press statement.`,
      uk: `Рис. ${issueNum} — Дипломати узгоджують формулювання екстреного засудження перед брифінгом.`,
    },
    breaking: false,
    read: false,
    countryCode,
    illustration: satireIllu,
  };
}

export function generateEncirclementNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  victorId: string,
  loserId: string,
  provinceId: number,
  day: number,
  playerCountryId: string | null
): WorldNewsIssue | null {
  const involvesPlayer = victorId === playerCountryId || loserId === playerCountryId;
  if (!involvesPlayer && day - tracker.lastFrontlineDay < 2) return null;

  const win = world.countryById.get(victorId);
  const lose = world.countryById.get(loserId);
  const winUk = getCountryName(win, victorId, true);
  const winEn = getCountryName(win, victorId, false);
  const loseUk = getCountryName(lose, loserId, true);
  const loseEn = getCountryName(lose, loserId, false);
  const prov = world.provinces[provinceId];
  const region: NewsRegion = prov ? detectRegion(prov.lon, prov.lat) : getCountryRegion(world, loserId);
  const cityInfo = getCityNameForProvince(tracker, world, provinceId);
  const locUk = cityInfo ? `місто ${cityInfo.uk}` : prov?.code ?? loseUk;
  const locEn = cityInfo ? cityInfo.en : prov?.code ?? loseEn;

  const tpl = pickFromPool(tracker, ENCIRCLEMENT_TEMPLATES);
  const issueNum = ++tracker.issueNumber;
  const hlUk = tpl.headline(winUk, loseUk, locUk, issueNum).uk;
  const hlEn = tpl.headline(winEn, loseEn, locEn, issueNum).en;
  if (isHeadlineRecent(tracker, hlUk, hlEn)) return null;

  tracker.lastFrontlineDay = day;
  recordTemplateUsage(tracker, tpl.id, hlUk, hlEn);
  const quote = buildSatireQuote('red_lines', winUk, winEn, loseUk, loseEn);
  return {
    id: `news_pocket_${day}_${provinceId}_${issueNum}`,
    issueNumber: issueNum,
    day,
    category: 'frontline',
    kicker: tpl.kicker,
    headline: { en: hlEn, uk: hlUk },
    subheadline: {
      en: tpl.subheadline(winEn, loseEn, locEn, issueNum).en,
      uk: tpl.subheadline(winUk, loseUk, locUk, issueNum).uk,
    },
    body: {
      en: [...tpl.body(winEn, loseEn, locEn, issueNum).en, quote.en],
      uk: [...tpl.body(winUk, loseUk, locUk, issueNum).uk, quote.uk],
    },
    caption: {
      en: `Fig. ${issueNum} — Encirclement engraving showing ${winEn} closing the ring against ${loseEn}.`,
      uk: `Рис. ${issueNum} — Гравюра котла: держава ${winUk} ліквідувала оточене угруповання країни ${loseUk}.`,
    },
    breaking: false,
    read: false,
    countryCode: win?.meta.code,
    illustration: pickLandIllustration(region, 'tank_breakthrough'),
  };
}

export function generateDiplomacyNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  eventType: 'alliance' | 'refusal' | 'betrayal' | 'call_to_arms',
  country1Id: string,
  country2Id: string,
  day: number
): WorldNewsIssue | null {
  const c1 = world.countryById.get(country1Id);
  const c2 = world.countryById.get(country2Id);
  const c1Uk = getCountryName(c1, country1Id, true);
  const c1En = getCountryName(c1, country1Id, false);
  const c2Uk = getCountryName(c2, country2Id, true);
  const c2En = getCountryName(c2, country2Id, false);

  const pool =
    eventType === 'alliance'
      ? DIPLOMACY_ALLIANCE_TEMPLATES
      : eventType === 'refusal'
        ? DIPLOMACY_REFUSAL_TEMPLATES
        : DIPLOMACY_BETRAYAL_TEMPLATES;
  const preferredPool =
    eventType === 'call_to_arms'
      ? DIPLOMACY_BETRAYAL_TEMPLATES.filter((t) => t.id === 'dip_call_to_arms_news')
      : eventType === 'betrayal'
        ? DIPLOMACY_BETRAYAL_TEMPLATES.filter((t) => t.id !== 'dip_call_to_arms_news')
        : pool;

  const tpl = pickFromPool(tracker, preferredPool.length > 0 ? preferredPool : pool);
  const issueNum = ++tracker.issueNumber;
  const hlUk = tpl.headline(c1Uk, c2Uk, '', issueNum).uk;
  const hlEn = tpl.headline(c1En, c2En, '', issueNum).en;
  if (isHeadlineRecent(tracker, hlUk, hlEn)) return null;

  recordTemplateUsage(tracker, tpl.id, hlUk, hlEn);
  const isScandal = eventType === 'refusal' || eventType === 'betrayal';
  const extraQuote = isScandal
    ? buildSatireQuote(
        issueNum % 2 === 0 ? 'concern_deescalation' : 'red_lines',
        c1Uk,
        c1En,
        c2Uk,
        c2En
      )
    : null;
  return {
    id: `news_dip_${eventType}_${day}_${issueNum}`,
    issueNumber: issueNum,
    day,
    category: 'diplomacy',
    kicker: tpl.kicker,
    headline: { en: hlEn, uk: hlUk },
    subheadline: {
      en: tpl.subheadline(c1En, c2En, '', issueNum).en,
      uk: tpl.subheadline(c1Uk, c2Uk, '', issueNum).uk,
    },
    body: {
      en: extraQuote
        ? [...tpl.body(c1En, c2En, '', issueNum).en, extraQuote.en]
        : tpl.body(c1En, c2En, '', issueNum).en,
      uk: extraQuote
        ? [...tpl.body(c1Uk, c2Uk, '', issueNum).uk, extraQuote.uk]
        : tpl.body(c1Uk, c2Uk, '', issueNum).uk,
    },
    caption: {
      en: `Fig. ${issueNum} — Diplomatic archive engraving following talks between ${c1En} and ${c2En}.`,
      uk: `Рис. ${issueNum} — Дипломатична гравюра відносин за участю держав ${c1Uk} та ${c2Uk}.`,
    },
    breaking: false,
    read: false,
    countryCode: c1?.meta.code,
    illustration: isScandal ? 'diplomatic_scandal' : 'treaty_alliance',
  };
}

export function generateEconomyNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  eventType: 'factory_record' | 'militarization' | 'civil_collapse' | 'treasury_record',
  countryId: string,
  day: number,
  metricValue = 0
): WorldNewsIssue | null {
  const key = `eco_${eventType}_${countryId}`;
  if (eventType !== 'civil_collapse' && tracker.announcedRecords.has(key)) return null;
  if (eventType !== 'civil_collapse') tracker.announcedRecords.add(key);

  const c = world.countryById.get(countryId);
  const cUk = getCountryName(c, countryId, true);
  const cEn = getCountryName(c, countryId, false);
  const tpl = pickFromPool(tracker, ECONOMY_TEMPLATES[eventType]);
  const issueNum = ++tracker.issueNumber;
  const hlUk = tpl.headline(cUk, '', '', metricValue).uk;
  const hlEn = tpl.headline(cEn, '', '', metricValue).en;
  if (isHeadlineRecent(tracker, hlUk, hlEn)) return null;

  tracker.lastRecordDay = day;
  recordTemplateUsage(tracker, tpl.id, hlUk, hlEn);
  const ecoIllu: NewsIllustrationId =
    eventType === 'civil_collapse' || eventType === 'treasury_record'
      ? 'economic_crisis'
      : 'industrial_boom';
  return {
    id: `news_eco_${eventType}_${day}_${issueNum}`,
    issueNumber: issueNum,
    day,
    category: 'economy',
    kicker: tpl.kicker,
    headline: { en: hlEn, uk: hlUk },
    subheadline: {
      en: tpl.subheadline(cEn, '', '', metricValue).en,
      uk: tpl.subheadline(cUk, '', '', metricValue).uk,
    },
    body: {
      en: tpl.body(cEn, '', '', metricValue).en,
      uk: tpl.body(cUk, '', '', metricValue).uk,
    },
    caption: {
      en: `Fig. ${issueNum} — Economic report highlighting industrial output inside ${cEn}.`,
      uk: `Рис. ${issueNum} — Зведення економічного барометра щодо держави ${cUk}.`,
    },
    breaking: false,
    read: false,
    countryCode: c?.meta.code,
    illustration: ecoIllu,
  };
}

export function generateUpheavalNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  eventType: 'civil_split' | 'naval_strike' | 'fleet_record',
  country1Id: string,
  country2Id: string,
  day: number
): WorldNewsIssue | null {
  if (eventType === 'naval_strike' && day - tracker.lastFrontlineDay < 4) return null;
  const c1 = world.countryById.get(country1Id);
  const c2 = world.countryById.get(country2Id);
  const c1Uk = getCountryName(c1, country1Id, true);
  const c1En = getCountryName(c1, country1Id, false);
  const c2Uk = getCountryName(c2, country2Id, true);
  const c2En = getCountryName(c2, country2Id, false);

  const tpl = pickFromPool(tracker, UPHEAVAL_TEMPLATES[eventType]);
  const issueNum = ++tracker.issueNumber;
  const hlUk = tpl.headline(c1Uk, c2Uk, '', issueNum).uk;
  const hlEn = tpl.headline(c1En, c2En, '', issueNum).en;
  if (isHeadlineRecent(tracker, hlUk, hlEn)) return null;

  if (eventType === 'naval_strike') tracker.lastFrontlineDay = day;
  recordTemplateUsage(tracker, tpl.id, hlUk, hlEn);
  const navalCycle: NewsIllustrationId[] = ['naval_battle', 'submarine_attack', 'naval_blockade'];
  const uphIllu: NewsIllustrationId =
    eventType === 'civil_split'
      ? 'civil_uprising'
      : eventType === 'fleet_record'
        ? 'naval_blockade'
        : navalCycle[issueNum % navalCycle.length];
  return {
    id: `news_uph_${eventType}_${day}_${issueNum}`,
    issueNumber: issueNum,
    day,
    category: 'upheaval',
    kicker: tpl.kicker,
    headline: { en: hlEn, uk: hlUk },
    subheadline: {
      en: tpl.subheadline(c1En, c2En, '', issueNum).en,
      uk: tpl.subheadline(c1Uk, c2Uk, '', issueNum).uk,
    },
    body: {
      en: tpl.body(c1En, c2En, '', issueNum).en,
      uk: tpl.body(c1Uk, c2Uk, '', issueNum).uk,
    },
    caption: {
      en: `Fig. ${issueNum} — Chronicle engraving documenting upheaval involving ${c1En}.`,
      uk: `Рис. ${issueNum} — Спецгравюра потрясінь за участю держави ${c1Uk}.`,
    },
    breaking: false,
    read: false,
    countryCode: c1?.meta.code,
    illustration: uphIllu,
  };
}

export function evaluateWorldRecordNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  brain: WorldAiBrainState,
  day: number,
  playerCountryId: string | null,
  playerFactories: number,
  playerHasFleet: boolean,
  playerHasNuclear: boolean,
  aiLaunchedFleetCountryIds: string[],
  playerMilitaryFactories = 0,
  playerTreasury = 0
): WorldNewsIssue[] {
  const issues: WorldNewsIssue[] = [];
  if (day < 10) return issues;

  // 1. First nation to launch a modern naval squadron (Upheaval / Naval Era templates)
  if (!tracker.announcedRecords.has('first_fleet')) {
    const fleetCountryId = playerHasFleet ? playerCountryId : aiLaunchedFleetCountryIds[0] ?? null;
    if (fleetCountryId) {
      tracker.announcedRecords.add('first_fleet');
      const fleetIssue = generateUpheavalNews(
        tracker,
        world,
        'fleet_record',
        fleetCountryId,
        fleetCountryId,
        day
      );
      if (fleetIssue) issues.push(fleetIssue);
    }
  }

  // 2. First nuclear program milestone
  if (!tracker.announcedRecords.has('first_nuke')) {
    let nukeId: string | null = playerHasNuclear ? playerCountryId : null;
    if (!nukeId) {
      for (const [cid, econ] of brain.economies) {
        if (econ.activeResearchTechId?.startsWith('air_nuc_') || econ.completedTechs.some((t) => t.startsWith('air_nuc_'))) {
          nukeId = cid;
          break;
        }
      }
    }
    if (nukeId) {
      tracker.announcedRecords.add('first_nuke');
      const c = world.countryById.get(nukeId);
      const en = getCountryName(c, nukeId, false);
      const uk = getCountryName(c, nukeId, true);
      const headlineUk = `Розвідка підтвердила: держава ${uk} першою у світі запустила ядерну програму`;
      const headlineEn = `Intelligence Confirms ${en} Has Launched the World's First Nuclear Program`;
      recordTemplateUsage(tracker, 'rec_first_nuke', headlineUk, headlineEn);
      const issueNum = ++tracker.issueNumber;
      issues.push({
        id: `news_rec_nuke_${day}`,
        issueNumber: issueNum,
        day,
        category: 'record',
        kicker: { en: 'Breaking · Global Record', uk: 'Терміново · Світовий рекорд' },
        headline: { en: headlineEn, uk: headlineUk },
        subheadline: {
          en: 'Atomic physics enters the geopolitical stage as Brussels drafts emergency memos.',
          uk: 'Ядерна епоха стає новою реальністю світової політики.',
        },
        body: {
          en: [
            `Classified satellite photographs reviewed by independent analysts indicate that ${en} has initiated the first dedicated nuclear research program of the campaign.`,
            `Major powers reacted with urgent closed-door briefings, calling the milestone a permanent shift in strategic deterrence.`,
          ],
          uk: [
            `За даними аналітиків, країна ${uk} стала першою державою світу, яка офіційно відкрила дослідження ядерних технологій.`,
            `Провідні столиці скликали закриті наради, визнаючи, що стратегічний баланс стримування змінився назавжди.`,
          ],
        },
        caption: {
          en: `Fig. ${issueNum} — World chronicle marking the beginning of atomic deterrence.`,
          uk: `Рис. ${issueNum} — Спецхроніка на честь старту ядерної гонки.`,
        },
        breaking: true,
        read: false,
        countryCode: c?.meta.code,
        illustration: 'tech_breakthrough',
      });
    }
  }

  // 3. Militarization Alert (>70% factories on Military Production)
  if (day >= 12) {
    if (
      playerCountryId &&
      playerFactories >= 4 &&
      playerMilitaryFactories / playerFactories >= 0.7
    ) {
      const milPct = Math.round((playerMilitaryFactories / playerFactories) * 100);
      const milIssue = generateEconomyNews(
        tracker,
        world,
        'militarization',
        playerCountryId,
        day,
        milPct
      );
      if (milIssue) issues.push(milIssue);
    } else if (day - tracker.lastRecordDay >= 15) {
      for (const [cid, econ] of brain.economies) {
        if (cid === playerCountryId) continue;
        if (econ.totalFactories >= 5 && econ.militaryFactories / econ.totalFactories >= 0.7) {
          const milPct = Math.round((econ.militaryFactories / econ.totalFactories) * 100);
          const milIssue = generateEconomyNews(tracker, world, 'militarization', cid, day, milPct);
          if (milIssue) {
            issues.push(milIssue);
            break;
          }
        }
      }
    }
  }

  // 3b. First foreign / global tech breakthrough milestone (>= 3 completed techs)
  if (day >= 14 && !tracker.announcedRecords.has('first_tech_wave')) {
    let techLeadId: string | null = null;
    let bestTechs = 2;
    for (const [cid, econ] of brain.economies) {
      if (cid === playerCountryId) continue;
      if (econ.completedTechs.length > bestTechs) {
        bestTechs = econ.completedTechs.length;
        techLeadId = cid;
      }
    }
    if (techLeadId) {
      tracker.announcedRecords.add('first_tech_wave');
      const c = world.countryById.get(techLeadId);
      const en = getCountryName(c, techLeadId, false);
      const uk = getCountryName(c, techLeadId, true);
      const headlineUk = `Науковий прорив за кордоном: держава ${uk} вийшла в лідери за кількістю відкритих технологій (${bestTechs})`;
      const headlineEn = `Scientific Breakthrough Abroad: ${en} Leads the World With ${bestTechs} Technologies`;
      if (!isHeadlineRecent(tracker, headlineUk, headlineEn)) {
        const issueNum = ++tracker.issueNumber;
        recordTemplateUsage(tracker, 'rec_first_tech_wave', headlineUk, headlineEn);
        issues.push({
          id: `news_rec_tech_${day}_${issueNum}`,
          issueNumber: issueNum,
          day,
          category: 'record',
          kicker: { en: 'Science & Industry', uk: 'Науково-технічний прорив' },
          headline: { en: headlineEn, uk: headlineUk },
          subheadline: {
            en: `Research bureaus inside ${en} report rapid modernization across industry and defense.`,
            uk: `Інститути держави ${uk} прискорюють модернізацію промисловості та збройних сил.`,
          },
          body: {
            en: [
              `Engineering journals confirm that ${en} has completed ${bestTechs} major research milestones, outpacing regional rivals.`,
              `Neighboring ministries are hurriedly drafting modernization budgets to narrow the technological gap.`,
            ],
            uk: [
              `Інженерні оглядачі підтверджують, що держава ${uk} завершила вже ${bestTechs} ключових досліджень, випередивши сусідів.`,
              `У сусідніх столицях терміново переглядають бюджети, аби скоротити технологічне відставання.`,
            ],
          },
          caption: {
            en: `Fig. ${issueNum} — Laboratory engraving marking the technological surge inside ${en}.`,
            uk: `Рис. ${issueNum} — Лабораторна гравюра технологічного ривка держави ${uk}.`,
          },
          breaking: false,
          read: false,
          countryCode: c?.meta.code,
          illustration: 'tech_breakthrough',
        });
      }
    }
  }

  // 4. Treasury milestone record
  if (playerCountryId && playerTreasury >= 50000) {
    const trIssue = generateEconomyNews(
      tracker,
      world,
      'treasury_record',
      playerCountryId,
      day,
      Math.floor(playerTreasury / 1000) * 1000
    );
    if (trIssue) issues.push(trIssue);
  }

  // 5. Largest Economy / Factory Leader Record (check every ~25 days)
  if (day >= 22 && day - tracker.lastRecordDay >= 25) {
    let topId = playerCountryId;
    let topFac = playerFactories;
    for (const [cid, econ] of brain.economies) {
      if (cid === playerCountryId) continue;
      if (econ.totalFactories > topFac) {
        topFac = econ.totalFactories;
        topId = cid;
      }
    }
    if (topId && topFac >= 8) {
      const econIssue = generateEconomyNews(
        tracker,
        world,
        'factory_record',
        topId,
        day,
        topFac
      );
      if (econIssue) issues.push(econIssue);
    }
  }

  return issues;
}

export function generateCapitulationNews(
  tracker: WorldNewsTracker,
  world: GeneratedVoronoiWorld,
  victorId: string,
  loserId: string,
  day: number,
  annexAll: boolean
): WorldNewsIssue | null {
  const vic = world.countryById.get(victorId);
  const lose = world.countryById.get(loserId);
  const vicUk = getCountryName(vic, victorId, true);
  const vicEn = getCountryName(vic, victorId, false);
  const loseUk = getCountryName(lose, loserId, true);
  const loseEn = getCountryName(lose, loserId, false);

  const hlUk = annexAll
    ? `Парад перемоги: держава ${vicUk} повністю приєднала землі країни ${loseUk}`
    : `Підписано акт капітуляції: держава ${loseUk} згорнула опір перед країною ${vicUk}`;
  const hlEn = annexAll
    ? `Victory Parade: ${vicEn} Completes Full Annexation of ${loseEn}`
    : `Act of Capitulation: ${loseEn} Yields to ${vicEn}`;
  if (isHeadlineRecent(tracker, hlUk, hlEn)) return null;

  const issueNum = ++tracker.issueNumber;
  recordTemplateUsage(tracker, `capit_${victorId}_${loserId}`, hlUk, hlEn);

  const goodwill = buildSatireQuote('goodwill_gesture', vicUk, vicEn, loseUk, loseEn);
  const territories = buildSatireQuote('new_territories', vicUk, vicEn, loseUk, loseEn);

  return {
    id: `news_capit_${day}_${victorId}_${loserId}_${issueNum}`,
    issueNumber: issueNum,
    day,
    category: annexAll ? 'frontline' : 'diplomacy',
    kicker: annexAll
      ? { en: 'Victory · Full Annexation', uk: 'Підсумок війни · Повна анексія' }
      : { en: 'Peace Treaty · Capitulation', uk: 'Мирний договір · Капітуляція' },
    headline: { en: hlEn, uk: hlUk },
    subheadline: {
      en: annexAll
        ? `Ceremonial columns march under the banners of ${vicEn} as borders are redrawn permanently.`
        : `Diplomatic envoys seal the armistice while capitals issue solemn statements.`,
      uk: annexAll
        ? `Урочисті колони держави ${vicUk} крокують під аркою перемоги, а кордони світу змінено остаточно.`
        : `Уповноважені представники завірили перемир'я, доки столиці готують меморандуми безпеки.`,
    },
    body: {
      en: annexAll
        ? [
            `Official gazettes confirm that ${vicEn} has completed the incorporation of former ${loseEn} provinces following the collapse of organized resistance.`,
            goodwill.en,
            territories.en,
          ]
        : [
            `Hostilities between ${vicEn} and ${loseEn} have formally ended after the signing of surrender documents.`,
            goodwill.en,
          ],
      uk: annexAll
        ? [
            `Офіційні зведення підтверджують: держава ${vicUk} завершила включення провінцій країни ${loseUk} після припинення організованого опору.`,
            goodwill.uk,
            territories.uk,
          ]
        : [
            `Бойові дії між державами ${vicUk} та ${loseUk} офіційно завершено після підписання документів про припинення опору.`,
            goodwill.uk,
          ],
    },
    caption: {
      en: `Fig. ${issueNum} — Commemorative engraving marking the end of the ${vicEn}–${loseEn} campaign.`,
      uk: `Рис. ${issueNum} — Пам'ятна гравюра завершення кампанії за участю держав ${vicUk} та ${loseUk}.`,
    },
    breaking: true,
    read: false,
    countryCode: vic?.meta.code,
    illustration: annexAll ? 'victory_parade' : 'treaty_alliance',
  };
}

export function formatNewsTitle(issue: WorldNewsIssue, language: Language): string {
  return issue.headline[language];
}
