/**
 * Curated real-world national capitals and major provincial cities
 * for crisp HOI4-style white city dot markers (tier 1 = capital / megacity,
 * tier 2 = major provincial/regional city).
 */

export interface MajorCity {
  en: string;
  uk: string;
  countryCode: string;
  lon: number;
  lat: number;
  tier: 1 | 2;
  isCapital?: boolean;
  hasPort?: boolean;
  hasAirport?: boolean;
  popK?: number;
}

import { EXTRA_CITIES } from './extraCities';

export const MAJOR_CITIES: MajorCity[] = [
  // Ukraine
  { en: 'Kyiv', uk: 'Київ', countryCode: 'UA', lon: 30.52, lat: 50.45, tier: 1, isCapital: true },
  { en: 'Lviv', uk: 'Львів', countryCode: 'UA', lon: 24.03, lat: 49.84, tier: 2 },
  { en: 'Kharkiv', uk: 'Харків', countryCode: 'UA', lon: 36.23, lat: 49.99, tier: 2 },
  { en: 'Odesa', uk: 'Одеса', countryCode: 'UA', lon: 30.72, lat: 46.48, tier: 2 },
  { en: 'Dnipro', uk: 'Дніпро', countryCode: 'UA', lon: 35.05, lat: 48.46, tier: 2 },
  { en: 'Zaporizhzhia', uk: 'Запоріжжя', countryCode: 'UA', lon: 35.14, lat: 47.84, tier: 2 },
  { en: 'Donetsk', uk: 'Донецьк', countryCode: 'UA', lon: 37.80, lat: 48.02, tier: 2 },
  { en: 'Simferopol', uk: 'Сімферополь', countryCode: 'UA', lon: 34.10, lat: 44.95, tier: 2 },
  { en: 'Vinnytsia', uk: 'Вінниця', countryCode: 'UA', lon: 28.47, lat: 49.23, tier: 2 },
  { en: 'Mykolaiv', uk: 'Миколаїв', countryCode: 'UA', lon: 31.99, lat: 46.97, tier: 2 },
  { en: 'Kherson', uk: 'Херсон', countryCode: 'UA', lon: 32.62, lat: 46.64, tier: 2 },
  { en: 'Poltava', uk: 'Полтава', countryCode: 'UA', lon: 34.55, lat: 49.59, tier: 2 },
  { en: 'Chernihiv', uk: 'Чернігів', countryCode: 'UA', lon: 31.29, lat: 51.49, tier: 2 },
  { en: 'Ivano-Frankivsk', uk: 'Івано-Франківськ', countryCode: 'UA', lon: 24.71, lat: 48.92, tier: 2 },

  // Poland & Baltics & Belarus & Moldova
  { en: 'Warsaw', uk: 'Варшава', countryCode: 'PL', lon: 21.01, lat: 52.23, tier: 1, isCapital: true },
  { en: 'Kraków', uk: 'Краків', countryCode: 'PL', lon: 19.94, lat: 50.06, tier: 2 },
  { en: 'Gdańsk', uk: 'Гданськ', countryCode: 'PL', lon: 18.65, lat: 54.35, tier: 2 },
  { en: 'Wrocław', uk: 'Вроцлав', countryCode: 'PL', lon: 17.03, lat: 51.11, tier: 2 },
  { en: 'Poznań', uk: 'Познань', countryCode: 'PL', lon: 16.93, lat: 52.41, tier: 2 },
  { en: 'Minsk', uk: 'Мінськ', countryCode: 'BY', lon: 27.56, lat: 53.90, tier: 1, isCapital: true },
  { en: 'Hrodna', uk: 'Гродно', countryCode: 'BY', lon: 23.83, lat: 53.67, tier: 2 },
  { en: 'Homiel', uk: 'Гомель', countryCode: 'BY', lon: 30.98, lat: 52.43, tier: 2 },
  { en: 'Chișinău', uk: 'Кишинів', countryCode: 'MD', lon: 28.86, lat: 47.01, tier: 1, isCapital: true },
  { en: 'Vilnius', uk: 'Вільнюс', countryCode: 'LT', lon: 25.28, lat: 54.69, tier: 1, isCapital: true },
  { en: 'Riga', uk: 'Рига', countryCode: 'LV', lon: 24.11, lat: 56.95, tier: 1, isCapital: true },
  { en: 'Tallinn', uk: 'Таллінн', countryCode: 'EE', lon: 24.75, lat: 59.44, tier: 1, isCapital: true },

  // Balkans & Romania & Greece & Central Europe
  { en: 'Bucharest', uk: 'Бухарест', countryCode: 'RO', lon: 26.10, lat: 44.43, tier: 1, isCapital: true },
  { en: 'Cluj-Napoca', uk: 'Клуж-Напока', countryCode: 'RO', lon: 23.59, lat: 46.77, tier: 2 },
  { en: 'Iași', uk: 'Ясси', countryCode: 'RO', lon: 27.58, lat: 47.16, tier: 2 },
  { en: 'Constanța', uk: 'Констанца', countryCode: 'RO', lon: 28.63, lat: 44.17, tier: 2 },
  { en: 'Budapest', uk: 'Будапешт', countryCode: 'HU', lon: 19.04, lat: 47.50, tier: 1, isCapital: true },
  { en: 'Prague', uk: 'Прага', countryCode: 'CZ', lon: 14.44, lat: 50.08, tier: 1, isCapital: true },
  { en: 'Brno', uk: 'Брно', countryCode: 'CZ', lon: 16.61, lat: 49.19, tier: 2 },
  { en: 'Bratislava', uk: 'Братислава', countryCode: 'SK', lon: 17.11, lat: 48.15, tier: 1, isCapital: true },
  { en: 'Vienna', uk: 'Відень', countryCode: 'AT', lon: 16.37, lat: 48.21, tier: 1, isCapital: true },
  { en: 'Belgrade', uk: 'Белград', countryCode: 'RS', lon: 20.46, lat: 44.79, tier: 1, isCapital: true },
  { en: 'Sofia', uk: 'Софія', countryCode: 'BG', lon: 23.32, lat: 42.70, tier: 1, isCapital: true },
  { en: 'Varna', uk: 'Варна', countryCode: 'BG', lon: 27.91, lat: 43.21, tier: 2 },
  { en: 'Plovdiv', uk: 'Пловдив', countryCode: 'BG', lon: 24.75, lat: 42.14, tier: 2 },
  { en: 'Zagreb', uk: 'Загреб', countryCode: 'HR', lon: 15.98, lat: 45.81, tier: 1, isCapital: true },
  { en: 'Dubrovnik', uk: 'Дубровник', countryCode: 'HR', lon: 18.09, lat: 42.65, tier: 2 },
  { en: 'Ljubljana', uk: 'Любляна', countryCode: 'SI', lon: 14.51, lat: 46.05, tier: 1, isCapital: true },
  { en: 'Sarajevo', uk: 'Сараєво', countryCode: 'BA', lon: 18.41, lat: 43.86, tier: 1, isCapital: true },
  { en: 'Podgorica', uk: 'Подгориця', countryCode: 'ME', lon: 19.26, lat: 42.44, tier: 1, isCapital: true },
  { en: 'Tirana', uk: 'Тирана', countryCode: 'AL', lon: 19.82, lat: 41.33, tier: 1, isCapital: true },
  { en: 'Shkodër', uk: 'Шкодер', countryCode: 'AL', lon: 19.51, lat: 42.07, tier: 2 },
  { en: 'Skopje', uk: 'Скоп’є', countryCode: 'MK', lon: 21.43, lat: 42.00, tier: 1, isCapital: true },
  { en: 'Athens', uk: 'Афіни', countryCode: 'GR', lon: 23.73, lat: 37.98, tier: 1, isCapital: true },
  { en: 'Thessaloniki', uk: 'Салоніки', countryCode: 'GR', lon: 22.94, lat: 40.64, tier: 2 },
  { en: 'Ioannina', uk: 'Яніна', countryCode: 'GR', lon: 20.85, lat: 39.66, tier: 2 },

  // Western & Northern Europe
  { en: 'Berlin', uk: 'Берлін', countryCode: 'DE', lon: 13.40, lat: 52.52, tier: 1, isCapital: true },
  { en: 'Munich', uk: 'Мюнхен', countryCode: 'DE', lon: 11.58, lat: 48.14, tier: 2 },
  { en: 'Hamburg', uk: 'Гамбург', countryCode: 'DE', lon: 9.99, lat: 53.55, tier: 2 },
  { en: 'Frankfurt', uk: 'Франкфурт', countryCode: 'DE', lon: 8.68, lat: 50.11, tier: 2 },
  { en: 'Cologne', uk: 'Кельн', countryCode: 'DE', lon: 6.96, lat: 50.94, tier: 2 },
  { en: 'Paris', uk: 'Париж', countryCode: 'FR', lon: 2.35, lat: 48.86, tier: 1, isCapital: true },
  { en: 'Lyon', uk: 'Ліон', countryCode: 'FR', lon: 4.83, lat: 45.76, tier: 2 },
  { en: 'Marseille', uk: 'Марсель', countryCode: 'FR', lon: 5.37, lat: 43.30, tier: 2 },
  { en: 'Bordeaux', uk: 'Бордо', countryCode: 'FR', lon: -0.58, lat: 44.84, tier: 2 },
  { en: 'London', uk: 'Лондон', countryCode: 'GB', lon: -0.13, lat: 51.51, tier: 1, isCapital: true },
  { en: 'Manchester', uk: 'Манчестер', countryCode: 'GB', lon: -2.24, lat: 53.48, tier: 2 },
  { en: 'Edinburgh', uk: 'Единбург', countryCode: 'GB', lon: -3.19, lat: 55.95, tier: 2 },
  { en: 'Dublin', uk: 'Дублін', countryCode: 'IE', lon: -6.26, lat: 53.35, tier: 1, isCapital: true },
  { en: 'Rome', uk: 'Рим', countryCode: 'IT', lon: 12.50, lat: 41.90, tier: 1, isCapital: true },
  { en: 'Milan', uk: 'Мілан', countryCode: 'IT', lon: 9.19, lat: 45.46, tier: 2 },
  { en: 'Naples', uk: 'Неаполь', countryCode: 'IT', lon: 14.27, lat: 40.85, tier: 2 },
  { en: 'Venice', uk: 'Венеція', countryCode: 'IT', lon: 12.32, lat: 45.44, tier: 2 },
  { en: 'Taranto', uk: 'Таранто', countryCode: 'IT', lon: 17.24, lat: 40.47, tier: 2 },
  { en: 'Palermo', uk: 'Палермо', countryCode: 'IT', lon: 13.36, lat: 38.12, tier: 2 },
  { en: 'Madrid', uk: 'Мадрид', countryCode: 'ES', lon: -3.70, lat: 40.42, tier: 1, isCapital: true },
  { en: 'Barcelona', uk: 'Барселона', countryCode: 'ES', lon: 2.17, lat: 41.39, tier: 2 },
  { en: 'Seville', uk: 'Севілья', countryCode: 'ES', lon: -5.98, lat: 37.39, tier: 2 },
  { en: 'Lisbon', uk: 'Лісабон', countryCode: 'PT', lon: -9.14, lat: 38.72, tier: 1, isCapital: true },
  { en: 'Porto', uk: 'Порту', countryCode: 'PT', lon: -8.63, lat: 41.15, tier: 2 },
  { en: 'Amsterdam', uk: 'Амстердам', countryCode: 'NL', lon: 4.90, lat: 52.37, tier: 1, isCapital: true },
  { en: 'Brussels', uk: 'Брюссель', countryCode: 'BE', lon: 4.35, lat: 50.85, tier: 1, isCapital: true },
  { en: 'Bern', uk: 'Берн', countryCode: 'CH', lon: 7.45, lat: 46.95, tier: 1, isCapital: true },
  { en: 'Zurich', uk: 'Цюрих', countryCode: 'CH', lon: 8.54, lat: 47.37, tier: 2 },
  { en: 'Copenhagen', uk: 'Копенгаген', countryCode: 'DK', lon: 12.57, lat: 55.68, tier: 1, isCapital: true },
  { en: 'Oslo', uk: 'Осло', countryCode: 'NO', lon: 10.75, lat: 59.91, tier: 1, isCapital: true },
  { en: 'Bergen', uk: 'Берген', countryCode: 'NO', lon: 5.32, lat: 60.39, tier: 2 },
  { en: 'Stockholm', uk: 'Стокгольм', countryCode: 'SE', lon: 18.07, lat: 59.33, tier: 1, isCapital: true },
  { en: 'Gothenburg', uk: 'Гетеборг', countryCode: 'SE', lon: 11.97, lat: 57.71, tier: 2 },
  { en: 'Helsinki', uk: 'Гельсінкі', countryCode: 'FI', lon: 24.94, lat: 60.17, tier: 1, isCapital: true },
  { en: 'Reykjavík', uk: 'Рейк’явік', countryCode: 'IS', lon: -21.94, lat: 64.15, tier: 1, isCapital: true },
  { en: 'Vatican City', uk: 'Ватикан', countryCode: 'VA', lon: 12.45, lat: 41.90, tier: 1, isCapital: true },
  { en: 'Monaco', uk: 'Монако', countryCode: 'MC', lon: 7.42, lat: 43.74, tier: 1, isCapital: true },
  { en: 'San Marino', uk: 'Сан-Марино', countryCode: 'SM', lon: 12.46, lat: 43.94, tier: 1, isCapital: true },
  { en: 'Vaduz', uk: 'Вадуц', countryCode: 'LI', lon: 9.52, lat: 47.14, tier: 1, isCapital: true },
  { en: 'Andorra la Vella', uk: 'Андорра-ла-Велья', countryCode: 'AD', lon: 1.52, lat: 42.51, tier: 1, isCapital: true },
  { en: 'Luxembourg', uk: 'Люксембург', countryCode: 'LU', lon: 6.13, lat: 49.61, tier: 1, isCapital: true },
  { en: 'Valletta', uk: 'Валлетта', countryCode: 'MT', lon: 14.51, lat: 35.90, tier: 1, isCapital: true },
  { en: 'Nicosia', uk: 'Нікосія', countryCode: 'CY', lon: 33.38, lat: 35.19, tier: 1, isCapital: true },
  { en: 'Manama', uk: 'Манама', countryCode: 'BH', lon: 50.59, lat: 26.22, tier: 1, isCapital: true },
  { en: 'Doha', uk: 'Доха', countryCode: 'QA', lon: 51.53, lat: 25.29, tier: 1, isCapital: true },
  { en: 'Kuwait City', uk: 'Ель-Кувейт', countryCode: 'KW', lon: 47.98, lat: 29.38, tier: 1, isCapital: true },

  // Russia & Caucasus & Central Asia
  { en: 'Moscow', uk: 'Москва', countryCode: 'RU', lon: 37.62, lat: 55.75, tier: 1, isCapital: true },
  { en: 'Saint Petersburg', uk: 'Санкт-Петербург', countryCode: 'RU', lon: 30.34, lat: 59.93, tier: 1 },
  { en: 'Rostov-on-Don', uk: 'Ростов-на-Дону', countryCode: 'RU', lon: 39.70, lat: 47.24, tier: 2 },
  { en: 'Volgograd', uk: 'Волгоград', countryCode: 'RU', lon: 44.51, lat: 48.71, tier: 2 },
  { en: 'Kazan', uk: 'Казань', countryCode: 'RU', lon: 49.12, lat: 55.83, tier: 2 },
  { en: 'Yekaterinburg', uk: 'Єкатеринбург', countryCode: 'RU', lon: 60.61, lat: 56.84, tier: 2 },
  { en: 'Novosibirsk', uk: 'Новосибірськ', countryCode: 'RU', lon: 82.93, lat: 55.01, tier: 2 },
  { en: 'Krasnoyarsk', uk: 'Красноярськ', countryCode: 'RU', lon: 92.89, lat: 56.01, tier: 2 },
  { en: 'Irkutsk', uk: 'Іркутськ', countryCode: 'RU', lon: 104.28, lat: 52.30, tier: 2 },
  { en: 'Vladivostok', uk: 'Владивосток', countryCode: 'RU', lon: 131.89, lat: 43.12, tier: 2 },
  { en: 'Murmansk', uk: 'Мурманськ', countryCode: 'RU', lon: 33.08, lat: 68.97, tier: 2 },
  { en: 'Kaliningrad', uk: 'Калінінград', countryCode: 'RU', lon: 20.51, lat: 54.71, tier: 2 },
  { en: 'Tbilisi', uk: 'Тбілісі', countryCode: 'GE', lon: 44.78, lat: 41.72, tier: 1, isCapital: true },
  { en: 'Yerevan', uk: 'Єреван', countryCode: 'AM', lon: 44.51, lat: 40.18, tier: 1, isCapital: true },
  { en: 'Baku', uk: 'Баку', countryCode: 'AZ', lon: 49.87, lat: 40.41, tier: 1, isCapital: true },
  { en: 'Astana', uk: 'Астана', countryCode: 'KZ', lon: 71.45, lat: 51.16, tier: 1, isCapital: true },
  { en: 'Almaty', uk: 'Алмати', countryCode: 'KZ', lon: 76.95, lat: 43.22, tier: 2 },
  { en: 'Tashkent', uk: 'Ташкент', countryCode: 'UZ', lon: 69.24, lat: 41.30, tier: 1, isCapital: true },

  // Middle East
  { en: 'Ankara', uk: 'Анкара', countryCode: 'TR', lon: 32.86, lat: 39.93, tier: 1, isCapital: true },
  { en: 'Istanbul', uk: 'Стамбул', countryCode: 'TR', lon: 28.98, lat: 41.01, tier: 1 },
  { en: 'İzmir', uk: 'Ізмір', countryCode: 'TR', lon: 27.14, lat: 38.42, tier: 2 },
  { en: 'Tehran', uk: 'Тегеран', countryCode: 'IR', lon: 51.39, lat: 35.69, tier: 1, isCapital: true },
  { en: 'Baghdad', uk: 'Багдад', countryCode: 'IQ', lon: 44.36, lat: 33.31, tier: 1, isCapital: true },
  { en: 'Damascus', uk: 'Дамаск', countryCode: 'SY', lon: 36.29, lat: 33.51, tier: 1, isCapital: true },
  { en: 'Jerusalem', uk: 'Єрусалим', countryCode: 'IL', lon: 35.21, lat: 31.77, tier: 1, isCapital: true },
  { en: 'Tel Aviv', uk: 'Тель-Авів', countryCode: 'IL', lon: 34.78, lat: 32.09, tier: 2 },
  { en: 'Riyadh', uk: 'Ер-Ріяд', countryCode: 'SA', lon: 46.72, lat: 24.71, tier: 1, isCapital: true },
  { en: 'Jeddah', uk: 'Джидда', countryCode: 'SA', lon: 39.19, lat: 21.49, tier: 2 },
  { en: 'Dubai', uk: 'Дубай', countryCode: 'AE', lon: 55.27, lat: 25.20, tier: 1 },
  { en: 'Kabul', uk: 'Кабул', countryCode: 'AF', lon: 69.21, lat: 34.56, tier: 1, isCapital: true },

  // Asia & Oceania
  { en: 'Beijing', uk: 'Пекін', countryCode: 'CN', lon: 116.41, lat: 39.90, tier: 1, isCapital: true },
  { en: 'Shanghai', uk: 'Шанхай', countryCode: 'CN', lon: 121.47, lat: 31.23, tier: 1 },
  { en: 'Guangzhou', uk: 'Гуанчжоу', countryCode: 'CN', lon: 113.26, lat: 23.13, tier: 2 },
  { en: 'Chongqing', uk: 'Чунцін', countryCode: 'CN', lon: 106.55, lat: 29.56, tier: 2 },
  { en: 'Xi’an', uk: 'Сіань', countryCode: 'CN', lon: 108.94, lat: 34.34, tier: 2 },
  { en: 'Harbin', uk: 'Харбін', countryCode: 'CN', lon: 126.53, lat: 45.80, tier: 2 },
  { en: 'Ürümqi', uk: 'Урумчі', countryCode: 'CN', lon: 87.62, lat: 43.83, tier: 2 },
  { en: 'New Delhi', uk: 'Нью-Делі', countryCode: 'IN', lon: 77.21, lat: 28.61, tier: 1, isCapital: true },
  { en: 'Mumbai', uk: 'Мумбаї', countryCode: 'IN', lon: 72.88, lat: 19.08, tier: 1 },
  { en: 'Kolkata', uk: 'Колката', countryCode: 'IN', lon: 88.36, lat: 22.57, tier: 2 },
  { en: 'Bengaluru', uk: 'Бенгалуру', countryCode: 'IN', lon: 77.59, lat: 12.97, tier: 2 },
  { en: 'Islamabad', uk: 'Ісламабад', countryCode: 'PK', lon: 73.05, lat: 33.68, tier: 1, isCapital: true },
  { en: 'Karachi', uk: 'Карачі', countryCode: 'PK', lon: 67.01, lat: 24.86, tier: 2 },
  { en: 'Dhaka', uk: 'Дакка', countryCode: 'BD', lon: 90.41, lat: 23.81, tier: 1, isCapital: true },
  { en: 'Tokyo', uk: 'Токіо', countryCode: 'JP', lon: 139.69, lat: 35.69, tier: 1, isCapital: true },
  { en: 'Osaka', uk: 'Осака', countryCode: 'JP', lon: 135.50, lat: 34.69, tier: 2 },
  { en: 'Sapporo', uk: 'Саппоро', countryCode: 'JP', lon: 141.35, lat: 43.06, tier: 2 },
  { en: 'Seoul', uk: 'Сеул', countryCode: 'KR', lon: 126.98, lat: 37.57, tier: 1, isCapital: true },
  { en: 'Pyongyang', uk: 'Пхеньян', countryCode: 'KP', lon: 125.76, lat: 39.04, tier: 1, isCapital: true },
  { en: 'Taipei', uk: 'Тайбей', countryCode: 'TW', lon: 121.57, lat: 25.03, tier: 1, isCapital: true },
  { en: 'Ulaanbaatar', uk: 'Улан-Батор', countryCode: 'MN', lon: 106.91, lat: 47.92, tier: 1, isCapital: true },
  { en: 'Hanoi', uk: 'Ханой', countryCode: 'VN', lon: 105.85, lat: 21.03, tier: 1, isCapital: true },
  { en: 'Ho Chi Minh City', uk: 'Хошимін', countryCode: 'VN', lon: 106.63, lat: 10.82, tier: 2 },
  { en: 'Bangkok', uk: 'Бангкок', countryCode: 'TH', lon: 100.50, lat: 13.76, tier: 1, isCapital: true },
  { en: 'Jakarta', uk: 'Джакарта', countryCode: 'ID', lon: 106.85, lat: -6.21, tier: 1, isCapital: true },
  { en: 'Manila', uk: 'Маніла', countryCode: 'PH', lon: 120.98, lat: 14.60, tier: 1, isCapital: true },
  { en: 'Singapore', uk: 'Сінгапур', countryCode: 'SG', lon: 103.82, lat: 1.35, tier: 1, isCapital: true },
  { en: 'Canberra', uk: 'Канберра', countryCode: 'AU', lon: 149.13, lat: -35.28, tier: 1, isCapital: true },
  { en: 'Sydney', uk: 'Сідней', countryCode: 'AU', lon: 151.21, lat: -33.87, tier: 1 },
  { en: 'Melbourne', uk: 'Мельбурн', countryCode: 'AU', lon: 144.96, lat: -37.81, tier: 2 },
  { en: 'Perth', uk: 'Перт', countryCode: 'AU', lon: 115.86, lat: -31.95, tier: 2 },
  { en: 'Wellington', uk: 'Веллінгтон', countryCode: 'NZ', lon: 174.78, lat: -41.29, tier: 1, isCapital: true },

  // Americas
  { en: 'Washington, D.C.', uk: 'Вашингтон', countryCode: 'US', lon: -77.04, lat: 38.91, tier: 1, isCapital: true },
  { en: 'New York', uk: 'Нью-Йорк', countryCode: 'US', lon: -74.01, lat: 40.71, tier: 1 },
  { en: 'Chicago', uk: 'Чикаго', countryCode: 'US', lon: -87.63, lat: 41.88, tier: 2 },
  { en: 'Houston', uk: 'Х’юстон', countryCode: 'US', lon: -95.37, lat: 29.76, tier: 2 },
  { en: 'Los Angeles', uk: 'Лос-Анджелес', countryCode: 'US', lon: -118.24, lat: 34.05, tier: 1 },
  { en: 'San Francisco', uk: 'Сан-Франциско', countryCode: 'US', lon: -122.42, lat: 37.77, tier: 2 },
  { en: 'Seattle', uk: 'Сіетл', countryCode: 'US', lon: -122.33, lat: 47.61, tier: 2 },
  { en: 'Miami', uk: 'Маямі', countryCode: 'US', lon: -80.19, lat: 25.76, tier: 2 },
  { en: 'Denver', uk: 'Денвер', countryCode: 'US', lon: -104.99, lat: 39.74, tier: 2 },
  { en: 'Anchorage', uk: 'Анкоридж', countryCode: 'US', lon: -149.90, lat: 61.22, tier: 2 },
  { en: 'Ottawa', uk: 'Оттава', countryCode: 'CA', lon: -75.70, lat: 45.42, tier: 1, isCapital: true },
  { en: 'Toronto', uk: 'Торонто', countryCode: 'CA', lon: -79.38, lat: 43.65, tier: 1 },
  { en: 'Montreal', uk: 'Монреаль', countryCode: 'CA', lon: -73.57, lat: 45.50, tier: 2 },
  { en: 'Vancouver', uk: 'Ванкувер', countryCode: 'CA', lon: -123.12, lat: 49.28, tier: 2 },
  { en: 'Mexico City', uk: 'Мехіко', countryCode: 'MX', lon: -99.13, lat: 19.43, tier: 1, isCapital: true },
  { en: 'Guadalajara', uk: 'Гвадалахара', countryCode: 'MX', lon: -103.35, lat: 20.66, tier: 2 },
  { en: 'Havana', uk: 'Гавана', countryCode: 'CU', lon: -82.37, lat: 23.11, tier: 1, isCapital: true },
  { en: 'Bogotá', uk: 'Богота', countryCode: 'CO', lon: -74.07, lat: 4.71, tier: 1, isCapital: true },
  { en: 'Caracas', uk: 'Каракас', countryCode: 'VE', lon: -66.90, lat: 10.48, tier: 1, isCapital: true },
  { en: 'Lima', uk: 'Ліма', countryCode: 'PE', lon: -77.04, lat: -12.05, tier: 1, isCapital: true },
  { en: 'Brasília', uk: 'Бразиліа', countryCode: 'BR', lon: -47.93, lat: -15.79, tier: 1, isCapital: true },
  { en: 'São Paulo', uk: 'Сан-Паулу', countryCode: 'BR', lon: -46.63, lat: -23.55, tier: 1 },
  { en: 'Rio de Janeiro', uk: 'Ріо-де-Жанейро', countryCode: 'BR', lon: -43.17, lat: -22.91, tier: 2 },
  { en: 'Manaus', uk: 'Манаус', countryCode: 'BR', lon: -60.02, lat: -3.12, tier: 2 },
  { en: 'Buenos Aires', uk: 'Буенос-Айрес', countryCode: 'AR', lon: -58.38, lat: -34.60, tier: 1, isCapital: true },
  { en: 'Santiago', uk: 'Сантьяго', countryCode: 'CL', lon: -70.65, lat: -33.45, tier: 1, isCapital: true },

  // Africa
  { en: 'Cairo', uk: 'Каїр', countryCode: 'EG', lon: 31.24, lat: 30.04, tier: 1, isCapital: true },
  { en: 'Alexandria', uk: 'Александрія', countryCode: 'EG', lon: 29.92, lat: 31.20, tier: 2 },
  { en: 'Algiers', uk: 'Алжир', countryCode: 'DZ', lon: 3.06, lat: 36.75, tier: 1, isCapital: true },
  { en: 'Rabat', uk: 'Рабат', countryCode: 'MA', lon: -6.85, lat: 34.02, tier: 1, isCapital: true },
  { en: 'Casablanca', uk: 'Касабланка', countryCode: 'MA', lon: -7.59, lat: 33.57, tier: 2 },
  { en: 'Tunis', uk: 'Туніс', countryCode: 'TN', lon: 10.18, lat: 36.81, tier: 1, isCapital: true },
  { en: 'Tripoli', uk: 'Триполі', countryCode: 'LY', lon: 13.19, lat: 32.89, tier: 1, isCapital: true },
  { en: 'Lagos', uk: 'Лагос', countryCode: 'NG', lon: 3.38, lat: 6.52, tier: 1 },
  { en: 'Abuja', uk: 'Абуджа', countryCode: 'NG', lon: 7.49, lat: 9.06, tier: 1, isCapital: true },
  { en: 'Khartoum', uk: 'Хартум', countryCode: 'SD', lon: 32.56, lat: 15.50, tier: 1, isCapital: true },
  { en: 'Addis Ababa', uk: 'Аддіс-Абеба', countryCode: 'ET', lon: 38.75, lat: 9.03, tier: 1, isCapital: true },
  { en: 'Nairobi', uk: 'Найробі', countryCode: 'KE', lon: 36.82, lat: -1.29, tier: 1, isCapital: true },
  { en: 'Kinshasa', uk: 'Кіншаса', countryCode: 'CD', lon: 15.27, lat: -4.44, tier: 1, isCapital: true },
  { en: 'Johannesburg', uk: 'Йоганнесбург', countryCode: 'ZA', lon: 28.05, lat: -26.20, tier: 1 },
  { en: 'Cape Town', uk: 'Кейптаун', countryCode: 'ZA', lon: 18.42, lat: -33.92, tier: 2 },
  { en: 'Pretoria', uk: 'Преторія', countryCode: 'ZA', lon: 28.23, lat: -25.75, tier: 1, isCapital: true },
  { en: 'Luanda', uk: 'Луанда', countryCode: 'AO', lon: 13.23, lat: -8.84, tier: 1, isCapital: true },
  ...EXTRA_CITIES,
];

// Explicit city infrastructure rules — applies ONLY to white-dot cities & capitals
const PORT_ONLY_CITIES = new Set([
  'Tirana', 'Odesa', 'Mykolaiv', 'Kherson', 'Gdańsk', 'Constanța', 'Varna', 'Dubrovnik',
  'Shkodër', 'Venice', 'Taranto', 'Marseille', 'Bordeaux', 'Gothenburg', 'Bergen', 'Porto',
  'Seville', 'Monaco',
]);

const BOTH_PORT_AIRPORT_CITIES = new Set([
  'London', 'Istanbul', 'New York', 'Tokyo', 'Singapore', 'Shanghai', 'Sydney', 'Melbourne',
  'Los Angeles', 'San Francisco', 'Seattle', 'Miami', 'Houston', 'Vancouver',
  'Rio de Janeiro', 'Buenos Aires', 'Alexandria', 'Casablanca', 'Cape Town', 'Lagos',
  'Dubai', 'Mumbai', 'Osaka', 'Karachi', 'Jakarta', 'Manila', 'Taipei', 'Bangkok',
  'Ho Chi Minh City', 'Lisbon', 'Barcelona', 'Amsterdam', 'Copenhagen', 'Oslo',
  'Stockholm', 'Helsinki', 'Tallinn', 'Riga', 'Dublin', 'Athens', 'Thessaloniki',
  'Naples', 'Palermo', 'Saint Petersburg', 'Vladivostok', 'Murmansk', 'Kaliningrad',
  'Algiers', 'Tunis', 'Tripoli', 'Luanda', 'Havana', 'Lima', 'Wellington', 'Perth',
  'Guangzhou', 'İzmir', 'Jeddah', 'Tel Aviv', 'Valletta', 'Doha', 'Manama', 'Kuwait City',
]);

const NEITHER_HUB_CITIES = new Set([
  'Vinnytsia', 'Poltava', 'Chernihiv', 'Ivano-Frankivsk', 'Hrodna', 'Homiel',
  'Cluj-Napoca', 'Iași', 'Brno', 'Plovdiv', 'Ioannina', 'Vatican City', 'San Marino',
  'Vaduz', 'Andorra la Vella',
]);

export function getCityInfrastructure(city: MajorCity): { hasPort: boolean; hasAirport: boolean } {
  if (typeof city.hasPort === 'boolean' || typeof city.hasAirport === 'boolean') {
    return { hasPort: !!city.hasPort, hasAirport: !!city.hasAirport };
  }
  if (BOTH_PORT_AIRPORT_CITIES.has(city.en)) return { hasPort: true, hasAirport: true };
  if (PORT_ONLY_CITIES.has(city.en)) return { hasPort: true, hasAirport: false };
  if (NEITHER_HUB_CITIES.has(city.en)) return { hasPort: false, hasAirport: false };
  // Major inland capitals and tier-1/2 regional hubs get Airport only
  return { hasPort: false, hasAirport: true };
}

export function getCityPopulationK(city: MajorCity): number {
  if (city.popK) return city.popK;
  if (city.en === 'Tirana') return 60;
  if (city.en === 'Vatican City') return 1;
  if (city.en === 'Monaco' || city.en === 'San Marino' || city.en === 'Vaduz') return 12;
  if (city.tier === 1 && city.isCapital) return 240;
  if (city.tier === 1) return 180;
  return 90;
}

