

export type Language = 'uk' | 'en';
export type ArchiveIntensity = 'subtle' | 'standard' | 'prominent';
export type AiDifficulty = 'weak' | 'medium' | 'strong';

export interface GameSettings {
  language: Language;
  showLayer2: boolean;
  archiveIntensity: ArchiveIntensity;
  motionEnabled: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  aiDifficulty: AiDifficulty;
}

export interface LocalizedText {
  uk: string;
  en: string;
}

export interface ArchiveQuote {
  id: string;
  text: LocalizedText;
  author: LocalizedText;
  year: string;
  className: string;
  driftClass: 'drift-a' | 'drift-b' | 'drift-c';
  depth: number;
  align?: 'left' | 'right' | 'center';
}

export interface ArchiveOrganization {
  id: string;
  acronym: LocalizedText;
  fullName: LocalizedText;
  founded: string;
  className: string;
  driftClass: 'drift-a' | 'drift-b' | 'drift-c';
  depth: number;
}

export interface ArchiveYear {
  id: string;
  year: string;
  event: LocalizedText;
  className: string;
  driftClass: 'drift-a' | 'drift-b' | 'drift-c';
  depth: number;
  size: 'lg' | 'md' | 'sm';
}

export const UI_COPY: Record<
  Language,
  {
    kicker: string;
    tagline: string;
    play: string;
    settings: string;
    close: string;
    done: string;
    backToMenu: string;
    settingsTitle: string;
    settingsSubtitle: string;
    languageLabel: string;
    languageDesc: string;
    ukrainian: string;
    english: string;
    layer2Label: string;
    layer2Desc: string;
    intensityLabel: string;
    intensityDesc: string;
    intensitySubtle: string;
    intensityStandard: string;
    intensityProminent: string;
    motionLabel: string;
    motionDesc: string;
    soundLabel: string;
    soundDesc: string;
    musicLabel: string;
    musicDesc: string;
    musicVolumeLabel: string;
    aiLabel: string;
    aiDesc: string;
    aiWeak: string;
    aiMedium: string;
    aiStrong: string;
    on: string;
    off: string;
    playModalKicker: string;
    playModalTitle: string;
    playModalBody: string;
    phase1Title: string;
    phase1Status: string;
    phase2Title: string;
    phase2Status: string;
    phase3Title: string;
    phase3Status: string;
    openSettings: string;
    layerHint: string;
    mapLoadingTitle: string;
    mapLoadingBody: string;
    mapCountriesUnit: string;
    mapProvincesUnit: string;
    regionWorld: string;
    regionEurope: string;
    regionUkraine: string;
    regionAmericas: string;
    regionAsia: string;
    modePolitical: string;
    modeTerrain: string;
    tiltLabel: string;
    resetView: string;
    hideControls: string;
    showControls: string;
    controlsHint: string;
    provinceLabel: string;
    elevationLabel: string;
    coordsLabel: string;
    terrainLabel: string;
    countryProvincesLabel: string;
    subdividedNote: string;
    terrainCoast: string;
    terrainPlains: string;
    terrainHills: string;
    terrainHighlands: string;
    terrainMountains: string;
    webglFallbackTitle: string;
    webglFallbackBody: string;
  }
> = {
  uk: {
    kicker: '2026 · Сучасна глобальна стратегія',
    tagline: 'Коли слів більше, ніж рішень.',
    play: 'Грати',
    settings: 'Налаштування',
    close: 'Закрити',
    done: 'Готово',
    backToMenu: 'Назад до меню',
    settingsTitle: 'Налаштування',
    settingsSubtitle: 'Мова інтерфейсу та вигляд фонових шарів',
    languageLabel: 'Мова',
    languageDesc: 'Оберіть мову меню, цитат та назв організацій',
    ukrainian: 'Українська',
    english: 'English',
    layer2Label: 'Другий шар фону',
    layer2Desc: 'Показувати цитати політиків, організації та історичні роки',
    intensityLabel: 'Насиченість другого шару',
    intensityDesc: 'Регулює видимість архівних написів поверх карти',
    intensitySubtle: 'Стримано',
    intensityStandard: 'Стандарт',
    intensityProminent: 'Виразно',
    motionLabel: 'Анімація та паралакс',
    motionDesc: 'Плавний рух шарів фону за курсором',
    soundLabel: 'Звук інтерфейсу',
    soundDesc: 'Стримані аудіовідгуки для кнопок та меню',
    musicLabel: 'Музика (мир / війна)',
    musicDesc: 'Динамічний саундтрек: спокійна дипломатична тема та тривожна воєнна',
    musicVolumeLabel: 'Гучність музики',
    aiLabel: 'Розум бота (ШІ)',
    aiDesc: 'Слабкий: пасивний · Середній: збалансований · Сильний: шукає вигоду й може зрадити',
    aiWeak: 'Слабкий',
    aiMedium: 'Середній',
    aiStrong: 'Сильний',
    on: 'Увімк',
    off: 'Вимк',
    playModalKicker: 'Етап 1 із 3',
    playModalTitle: 'Кампанія готується',
    playModalBody:
      'Як і домовлялись — не поспішаємо. Зараз готовий лише стилізований головний екран із двошаровим фоном та двомовними налаштуваннями. Ігрова карта й дипломатія з’являться на наступних кроках.',
    phase1Title: 'Головний екран і фон',
    phase1Status: 'Готово',
    phase2Title: 'Інтерактивна карта світу',
    phase2Status: 'Наступний крок',
    phase3Title: 'Держави, саміти та механіка гри',
    phase3Status: 'Заплановано',
    openSettings: 'Відкрити налаштування',
    layerHint: 'Шар 1: Карта світу · Шар 2: Архів цитат, організацій і дат',
    mapLoadingTitle: 'Генерація провінцій світу',
    mapLoadingBody: 'Поділ країн на органічні 2.5D провінції та побудова берегових ліній…',
    mapCountriesUnit: 'країн',
    mapProvincesUnit: 'провінцій',
    regionWorld: 'Світ',
    regionEurope: 'Європа',
    regionUkraine: 'Україна',
    regionAmericas: 'Америки',
    regionAsia: 'Азія',
    modePolitical: 'Політична',
    modeTerrain: 'Рельєф',
    tiltLabel: 'Глибина 2.5D',
    resetView: 'Скинути камеру',
    hideControls: 'Сховати панель',
    showControls: 'Панель карти',
    controlsHint: 'ЛКМ: панорама · Коліщатко: масштаб · WASD / стрілки: рух',
    provinceLabel: 'Провінція',
    elevationLabel: 'Висота',
    coordsLabel: 'Координати',
    terrainLabel: 'Місцевість',
    countryProvincesLabel: 'Провінцій у державі',
    subdividedNote: 'Уточнена сітка (мін. 4 провінції)',
    terrainCoast: 'Узбережжя',
    terrainPlains: 'Рівнина',
    terrainHills: 'Пагорби',
    terrainHighlands: 'Високогір’я',
    terrainMountains: 'Гори',
    webglFallbackTitle: 'WebGL недоступний',
    webglFallbackBody: 'Для перегляду 2.5D карти світу потрібен браузер із підтримкою WebGL.',
  },
  en: {
    kicker: '2026 · Modern Grand Strategy',
    tagline: 'When statements outlast borders.',
    play: 'Play',
    settings: 'Settings',
    close: 'Close',
    done: 'Done',
    backToMenu: 'Back to menu',
    settingsTitle: 'Settings',
    settingsSubtitle: 'Display language and background layer controls',
    languageLabel: 'Language',
    languageDesc: 'Choose the language for menus, quotes, and organizations',
    ukrainian: 'Українська',
    english: 'English',
    layer2Label: 'Background Layer 2',
    layer2Desc: 'Show politician quotes, organizations, and historical years',
    intensityLabel: 'Layer 2 Opacity',
    intensityDesc: 'Controls the prominence of archival text over the map',
    intensitySubtle: 'Subtle',
    intensityStandard: 'Standard',
    intensityProminent: 'Prominent',
    motionLabel: 'Motion & Parallax',
    motionDesc: 'Gentle layered depth movement following the cursor',
    soundLabel: 'Interface Audio',
    soundDesc: 'Muted feedback tones for buttons and menus',
    musicLabel: 'Soundtrack (Peace / War)',
    musicDesc: 'Adaptive orchestral score shifting automatically between peace and war',
    musicVolumeLabel: 'Music Volume',
    aiLabel: 'Bot AI Intelligence',
    aiDesc: 'Weak: passive · Medium: balanced · Strong: opportunistic & can backstab allies',
    aiWeak: 'Weak',
    aiMedium: 'Medium',
    aiStrong: 'Strong',
    on: 'On',
    off: 'Off',
    playModalKicker: 'Phase 1 of 3',
    playModalTitle: 'Campaign Map Pending',
    playModalBody:
      'Taking this one step at a time. Only the stylized title screen, two-layer geopolitical backdrop, and bilingual settings are built so far. The playable world map comes next.',
    phase1Title: 'Title screen & layered backdrop',
    phase1Status: 'Ready',
    phase2Title: 'Interactive world map',
    phase2Status: 'Next step',
    phase3Title: 'Nations, summits & diplomacy',
    phase3Status: 'Planned',
    openSettings: 'Open settings',
    layerHint: 'Layer 1: World map · Layer 2: Quotes, organizations & dates',
    mapLoadingTitle: 'Generating world provinces',
    mapLoadingBody: 'Subdividing nations into organic 2.5D provinces and coastlines…',
    mapCountriesUnit: 'nations',
    mapProvincesUnit: 'provinces',
    regionWorld: 'World',
    regionEurope: 'Europe',
    regionUkraine: 'Ukraine',
    regionAmericas: 'Americas',
    regionAsia: 'Asia',
    modePolitical: 'Political',
    modeTerrain: 'Terrain',
    tiltLabel: '2.5D Depth',
    resetView: 'Reset view',
    hideControls: 'Hide dock',
    showControls: 'Map controls',
    controlsHint: 'Drag: pan · Scroll: zoom · WASD / arrows: move',
    provinceLabel: 'Province',
    elevationLabel: 'Elevation',
    coordsLabel: 'Coordinates',
    terrainLabel: 'Terrain',
    countryProvincesLabel: 'Country provinces',
    subdividedNote: 'Fine grid (min. 4 provinces)',
    terrainCoast: 'Coast',
    terrainPlains: 'Plains',
    terrainHills: 'Hills',
    terrainHighlands: 'Highlands',
    terrainMountains: 'Mountains',
    webglFallbackTitle: 'WebGL unavailable',
    webglFallbackBody: 'A browser with WebGL support is required to render the 2.5D world map.',
  },
};

export const ARCHIVE_QUOTES: ArchiveQuote[] = [
  {
    id: 'churchill',
    text: {
      uk: '«Залізна завіса опустилася на континент.»',
      en: '“An iron curtain has descended across the Continent.”',
    },
    author: { uk: 'В. Черчилль', en: 'W. Churchill' },
    year: '1946',
    className: 'hidden sm:block top-[11%] left-[3.5%] max-w-[260px] lg:max-w-[290px]',
    driftClass: 'drift-a',
    depth: 16,
    align: 'left',
  },
  {
    id: 'chamberlain',
    text: {
      uk: '«Мир для нашого часу.»',
      en: '“Peace for our time.”',
    },
    author: { uk: 'Н. Чемберлен', en: 'N. Chamberlain' },
    year: '1938',
    className: 'hidden md:block top-[8%] left-[38%] max-w-[230px]',
    driftClass: 'drift-c',
    depth: 11,
    align: 'center',
  },
  {
    id: 'reagan',
    text: {
      uk: '«Знесіть цю стіну!»',
      en: '“Tear down this wall!”',
    },
    author: { uk: 'Р. Рейган', en: 'R. Reagan' },
    year: '1987',
    className: 'hidden sm:block top-[13%] right-[4%] max-w-[230px] lg:max-w-[260px]',
    driftClass: 'drift-b',
    depth: 18,
    align: 'right',
  },
  {
    id: 'kennedy',
    text: {
      uk: '«Ніколи не ведімо переговорів зі страху.»',
      en: '“Let us never negotiate out of fear.”',
    },
    author: { uk: 'Дж. Кеннеді', en: 'J. F. Kennedy' },
    year: '1961',
    className: 'hidden lg:block top-[42%] left-[2.8%] max-w-[250px]',
    driftClass: 'drift-c',
    depth: 21,
    align: 'left',
  },
  {
    id: 'clausewitz',
    text: {
      uk: '«Війна є продовженням політики іншими засобами.»',
      en: '“War is the continuation of politics by other means.”',
    },
    author: { uk: 'К. фон Клаузевіц', en: 'C. von Clausewitz' },
    year: '1832',
    className: 'hidden lg:block top-[46%] right-[2.8%] max-w-[260px]',
    driftClass: 'drift-a',
    depth: 20,
    align: 'right',
  },
  {
    id: 'diplomatic',
    text: {
      uk: '«Ми глибоко стурбовані та уважно стежимо за ситуацією.»',
      en: '“We remain deeply concerned and closely monitoring the situation.”',
    },
    author: { uk: 'Офіційне комюніке', en: 'Official Communiqué' },
    year: '2026',
    className: 'hidden sm:block bottom-[9%] left-[4%] max-w-[280px] lg:max-w-[310px]',
    driftClass: 'drift-b',
    depth: 14,
    align: 'left',
  },
  {
    id: 'fdr',
    text: {
      uk: '«Єдине, чого нам слід боятися, — це самого страху.»',
      en: '“The only thing we have to fear is fear itself.”',
    },
    author: { uk: 'Ф. Д. Рузвельт', en: 'F. D. Roosevelt' },
    year: '1933',
    className: 'hidden md:block bottom-[10%] right-[4%] max-w-[270px] lg:max-w-[300px]',
    driftClass: 'drift-c',
    depth: 15,
    align: 'right',
  },
];

export const ARCHIVE_ORGANIZATIONS: ArchiveOrganization[] = [
  {
    id: 'nato',
    acronym: { uk: 'НАТО', en: 'NATO' },
    fullName: {
      uk: 'Організація Північноатлантичного договору',
      en: 'North Atlantic Treaty Organization',
    },
    founded: '1949',
    className: 'top-[28%] left-[7%]',
    driftClass: 'drift-b',
    depth: 22,
  },
  {
    id: 'un',
    acronym: { uk: 'ООН', en: 'UN' },
    fullName: { uk: 'Організація Об’єднаних Націй', en: 'United Nations' },
    founded: '1945',
    className: 'top-[26%] right-[11%]',
    driftClass: 'drift-a',
    depth: 19,
  },
  {
    id: 'eu',
    acronym: { uk: 'ЄС', en: 'EU' },
    fullName: { uk: 'Європейський Союз', en: 'European Union' },
    founded: '1993',
    className: 'hidden sm:block top-[19%] left-[25%]',
    driftClass: 'drift-c',
    depth: 13,
  },
  {
    id: 'g7',
    acronym: { uk: 'G7', en: 'G7' },
    fullName: { uk: 'Група семи', en: 'Group of Seven' },
    founded: '1975',
    className: 'hidden md:block top-[20%] right-[25%]',
    driftClass: 'drift-b',
    depth: 14,
  },
  {
    id: 'osce',
    acronym: { uk: 'ОБСЄ', en: 'OSCE' },
    fullName: {
      uk: 'Організація з безпеки і співробітництва в Європі',
      en: 'Org. for Security and Co-operation in Europe',
    },
    founded: '1975',
    className: 'hidden sm:block bottom-[26%] left-[12%]',
    driftClass: 'drift-a',
    depth: 24,
  },
  {
    id: 'iaea',
    acronym: { uk: 'МАГАТЕ', en: 'IAEA' },
    fullName: {
      uk: 'Міжнародне агентство з атомної енергії',
      en: 'International Atomic Energy Agency',
    },
    founded: '1957',
    className: 'hidden sm:block bottom-[25%] right-[10%]',
    driftClass: 'drift-c',
    depth: 23,
  },
  {
    id: 'imf',
    acronym: { uk: 'МВФ', en: 'IMF' },
    fullName: { uk: 'Міжнародний валютний фонд', en: 'International Monetary Fund' },
    founded: '1944',
    className: 'hidden lg:block bottom-[16%] left-[29%]',
    driftClass: 'drift-b',
    depth: 17,
  },
  {
    id: 'who',
    acronym: { uk: 'ВООЗ', en: 'WHO' },
    fullName: { uk: 'Всесвітня організація охорони здоров’я', en: 'World Health Organization' },
    founded: '1948',
    className: 'hidden lg:block bottom-[16%] right-[29%]',
    driftClass: 'drift-a',
    depth: 16,
  },
  {
    id: 'icc',
    acronym: { uk: 'МКС', en: 'ICC' },
    fullName: { uk: 'Міжнародний кримінальний суд', en: 'International Criminal Court' },
    founded: '2002',
    className: 'hidden md:block top-[61%] left-[4%]',
    driftClass: 'drift-c',
    depth: 20,
  },
  {
    id: 'opec',
    acronym: { uk: 'ОПЕК', en: 'OPEC' },
    fullName: {
      uk: 'Організація країн — експортерів нафти',
      en: 'Organization of the Petroleum Exporting Countries',
    },
    founded: '1960',
    className: 'hidden md:block top-[62%] right-[5%]',
    driftClass: 'drift-b',
    depth: 19,
  },
];

export const ARCHIVE_YEARS: ArchiveYear[] = [
  {
    id: 'y1914',
    year: '1914',
    event: { uk: 'Перша світова війна', en: 'World War I begins' },
    className: 'hidden md:block top-[6%] left-[19%]',
    driftClass: 'drift-c',
    depth: 10,
    size: 'sm',
  },
  {
    id: 'y1939',
    year: '1939',
    event: { uk: 'Друга світова війна', en: 'World War II begins' },
    className: 'top-[35%] left-[17%] hidden xl:block',
    driftClass: 'drift-a',
    depth: 13,
    size: 'lg',
  },
  {
    id: 'y1945',
    year: '1945',
    event: { uk: 'Ялтинський порядок і ООН', en: 'Post-war order & UN' },
    className: 'hidden sm:block top-[11%] right-[20%]',
    driftClass: 'drift-b',
    depth: 12,
    size: 'md',
  },
  {
    id: 'y1962',
    year: '1962',
    event: { uk: 'Карибська криза', en: 'Cuban Missile Crisis' },
    className: 'hidden xl:block top-[37%] right-[16%]',
    driftClass: 'drift-c',
    depth: 15,
    size: 'lg',
  },
  {
    id: 'y1989',
    year: '1989',
    event: { uk: 'Падіння Берлінської стіни', en: 'Fall of the Berlin Wall' },
    className: 'hidden md:block top-[54%] left-[16%]',
    driftClass: 'drift-b',
    depth: 11,
    size: 'md',
  },
  {
    id: 'y1991',
    year: '1991',
    event: { uk: 'Незалежність та кінець холодної війни', en: 'End of the Cold War' },
    className: 'hidden xl:block top-[56%] right-[15%]',
    driftClass: 'drift-a',
    depth: 14,
    size: 'lg',
  },
  {
    id: 'y1994',
    year: '1994',
    event: { uk: 'Будапештський меморандум', en: 'Budapest Memorandum' },
    className: 'hidden md:block bottom-[11%] left-[35%]',
    driftClass: 'drift-c',
    depth: 9,
    size: 'sm',
  },
  {
    id: 'y2001',
    year: '2001',
    event: { uk: 'Злам глобальної безпеки', en: 'Global security shift' },
    className: 'hidden lg:block bottom-[28%] left-[21%]',
    driftClass: 'drift-b',
    depth: 12,
    size: 'sm',
  },
  {
    id: 'y2014',
    year: '2014',
    event: { uk: 'Ерозія міжнародного права', en: 'International order shaken' },
    className: 'hidden lg:block bottom-[28%] right-[21%]',
    driftClass: 'drift-a',
    depth: 12,
    size: 'sm',
  },
  {
    id: 'y2022',
    year: '2022',
    event: { uk: 'Нова епоха європейської війни', en: 'Major war returns to Europe' },
    className: 'hidden sm:block bottom-[11%] right-[35%]',
    driftClass: 'drift-c',
    depth: 16,
    size: 'md',
  },
  {
    id: 'y1949',
    year: '1949',
    event: { uk: 'Створення НАТО', en: 'Founding of NATO' },
    className: 'top-[4.5%] right-[35%] hidden lg:block',
    driftClass: 'drift-a',
    depth: 10,
    size: 'sm',
  },
];
