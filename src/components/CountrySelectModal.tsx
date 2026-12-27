import { useMemo, useState } from 'react';
import { ArrowLeft, Search, Star, X } from 'lucide-react';
import type { Language } from '../data/content';
import type { CountryData } from '../map/provinceGenerator';
import { playHoverTick, playSubtleClick } from '../utils/sound';
import { CountryFlag } from './CountryFlag';

export type CountrySortMode = 'recommended' | 'microstates' | 'alphabetical' | 'provinces';

// Featured countries matching modern grand-strategy interest & European variety
const RECOMMENDED_ORDER = [
  '804', // Ukraine
  '616', // Poland
  '276', // Germany
  '250', // France
  '826', // United Kingdom
  '380', // Italy
  '840', // United States
  '156', // China
  '643', // Russia
  '792', // Turkey
  '233', // Estonia
  '008', // Albania
  '442', // Luxembourg
  '300', // Greece
  '642', // Romania
  '756', // Switzerland
  '620', // Portugal
  '100', // Bulgaria
  '724', // Spain
  '348', // Hungary
  '203', // Czechia
  '578', // Norway
  '246', // Finland
  '336', // Vatican City
  '492', // Monaco
  '674', // San Marino
  '438', // Liechtenstein
  '020', // Andorra
  '470', // Malta
  '702', // Singapore
  '392', // Japan
  '410', // South Korea
  '124', // Canada
  '076', // Brazil
  '356', // India
  '036', // Australia
];

export const MICROSTATE_IDS = new Set([
  '336', // Vatican City
  '492', // Monaco
  '674', // San Marino
  '438', // Liechtenstein
  '020', // Andorra
  '470', // Malta
  '442', // Luxembourg
  '702', // Singapore
  '048', // Bahrain
  '634', // Qatar
  '196', // Cyprus
]);

interface CountrySelectModalProps {
  open: boolean;
  countries: CountryData[];
  selectedCountryId: string | null;
  language: Language;
  soundEnabled: boolean;
  onSelectCountry: (country: CountryData) => void;
  onClose: () => void;
  onBackToMenu: () => void;
}

const LABELS = {
  uk: {
    title: 'Оберіть країну',
    searchPlaceholder: 'Пошук країн…',
    sortLabel: 'Сортування:',
    sortRecommended: 'Рекомендовані',
    sortMicrostates: 'Міні-країни',
    sortAlpha: 'За алфавітом',
    sortProvinces: 'Провінції',
    backToMenu: 'Головне меню',
    exploreMap: 'Оглянути карту',
    emptyResult: 'Країну не знайдено',
  },
  en: {
    title: 'Select a Country',
    searchPlaceholder: 'Search countries…',
    sortLabel: 'Sort:',
    sortRecommended: 'Recommended',
    sortMicrostates: 'Micro-states',
    sortAlpha: 'A–Z',
    sortProvinces: 'Provinces',
    backToMenu: 'Main menu',
    exploreMap: 'Browse map',
    emptyResult: 'No countries found',
  },
};

export function CountrySelectModal({
  open,
  countries,
  selectedCountryId,
  language,
  soundEnabled,
  onSelectCountry,
  onClose,
  onBackToMenu,
}: CountrySelectModalProps) {
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<CountrySortMode>('recommended');
  const text = LABELS[language];

  const cycleSort = () => {
    playSubtleClick(soundEnabled);
    setSortMode((prev) =>
      prev === 'recommended'
        ? 'microstates'
        : prev === 'microstates'
          ? 'alphabetical'
          : prev === 'alphabetical'
            ? 'provinces'
            : 'recommended'
    );
  };

  const sortValueLabel =
    sortMode === 'recommended'
      ? text.sortRecommended
      : sortMode === 'microstates'
        ? text.sortMicrostates
        : sortMode === 'alphabetical'
          ? text.sortAlpha
          : text.sortProvinces;

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = countries.filter((c) => {
      if (!q) return true;
      return (
        c.meta.en.toLowerCase().includes(q) ||
        c.meta.uk.toLowerCase().includes(q) ||
        c.meta.code.toLowerCase().includes(q)
      );
    });

    const rankMap = new Map(RECOMMENDED_ORDER.map((id, idx) => [id, idx]));

    return list.sort((a, b) => {
      if (sortMode === 'recommended') {
        const ra = rankMap.get(a.id);
        const rb = rankMap.get(b.id);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return -1;
        if (rb !== undefined) return 1;
        return a.meta[language].localeCompare(b.meta[language], language === 'uk' ? 'uk' : 'en');
      }
      if (sortMode === 'microstates') {
        const ma = MICROSTATE_IDS.has(a.id) ? 0 : 1;
        const mb = MICROSTATE_IDS.has(b.id) ? 0 : 1;
        if (ma !== mb) return ma - mb;
        return a.totalArea - b.totalArea;
      }
      if (sortMode === 'provinces') {
        return b.provinceCount - a.provinceCount;
      }
      return a.meta[language].localeCompare(b.meta[language], language === 'uk' ? 'uk' : 'en');
    });
  }, [countries, query, sortMode, language]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="select-country-title"
      className="backdrop-enter fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#233245]/58 p-4 sm:p-6"
    >
      {/* Subtle Top Actions */}
      <div className="mb-3 flex w-full max-w-[1000px] items-center justify-between gap-4 px-1">
        <button
          type="button"
          onClick={() => {
            playSubtleClick(soundEnabled);
            onBackToMenu();
          }}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[10px] border-2 border-[#181f28] bg-gradient-to-b from-[#8f98a6] to-[#68717f] px-3.5 text-xs font-bold tracking-[0.04em] text-white shadow-[0_3px_8px_rgba(0,0,0,0.4)] transition-all hover:from-[#a1aab8] hover:to-[#76808f]"
          style={{ textShadow: '0 1px 2px rgba(0,0,0,0.75)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{text.backToMenu}</span>
        </button>

        <h1
          id="select-country-title"
          className="font-display text-[clamp(1.9rem,4vw,2.75rem)] leading-none font-bold tracking-[0.03em] text-white"
          style={{
            textShadow:
              '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 5px 14px rgba(0,0,0,0.55)',
          }}
        >
          {text.title}
        </h1>

        <button
          type="button"
          onClick={() => {
            playSubtleClick(soundEnabled);
            onClose();
          }}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#181f28] bg-gradient-to-b from-[#8f98a6] to-[#68717f] px-3.5 text-xs font-bold tracking-[0.04em] text-white shadow-[0_3px_8px_rgba(0,0,0,0.4)] transition-all hover:from-[#a1aab8] hover:to-[#76808f]"
          style={{ textShadow: '0 1px 2px rgba(0,0,0,0.75)' }}
        >
          <span>{text.exploreMap}</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Metallic-Slate Panel matching the reference UI */}
      <div className="panel-enter flex max-h-[78vh] w-full max-w-[1000px] flex-col rounded-[20px] border border-[#18212b]/70 bg-[#525b68]/78 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:p-5">
        {/* Top Toolbar: Search & Sort */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Bar */}
          <div className="relative flex w-full max-w-[330px] items-center rounded-[14px] border-2 border-[#171d26] bg-gradient-to-b from-[#9aa3b0] to-[#6f7886] px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_3px_6px_rgba(0,0,0,0.35)]">
            <Search className="mr-2.5 h-4 w-4 shrink-0 text-[#dbeeff] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={text.searchPlaceholder}
              aria-label={text.searchPlaceholder}
              className="min-h-[42px] w-full bg-transparent text-[15px] font-bold text-white placeholder:text-white/90 focus:outline-none"
              style={{ textShadow: '0 1px 2px rgba(0,0,0,0.78)' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="ml-1 cursor-pointer text-white/80 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort Button */}
          <button
            type="button"
            onClick={cycleSort}
            className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-[#171d26] bg-gradient-to-b from-[#9aa3b0] to-[#6f7886] px-5 text-[15px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_3px_6px_rgba(0,0,0,0.35)] transition-all hover:from-[#a8b2bf] hover:to-[#798290] active:translate-y-px"
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.82)' }}
          >
            <Star className="h-4 w-4 fill-[#ffd633] text-[#1f1a0a] drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]" />
            <span>{text.sortLabel}</span>
            <span className="text-[#80f28a]">{sortValueLabel}</span>
          </button>
        </div>

        {/* Scrollable 3-Column Country Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1.5 [scrollbar-color:#2c3540_transparent] [scrollbar-width:thin]">
          {filteredCountries.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm font-semibold text-white/80">
              {text.emptyResult}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCountries.map((country) => {
                const isSelected = country.id === selectedCountryId;
                return (
                  <button
                    key={country.id}
                    type="button"
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      onSelectCountry(country);
                    }}
                    className={`group flex min-h-[58px] cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-4 py-2 text-left transition-all duration-150 active:translate-y-px ${
                      isSelected
                        ? 'border-[#f5cf6e] bg-gradient-to-b from-[#9eaab9] via-[#8995a5] to-[#6f7b8b] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_0_1px_rgba(245,207,110,0.5),0_4px_10px_rgba(0,0,0,0.45)]'
                        : 'border-[#161c24] bg-gradient-to-b from-[#929ba8] via-[#7e8795] to-[#666f7d] shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_3px_6px_rgba(0,0,0,0.38)] hover:border-[#d9c17a] hover:from-[#a4aebc] hover:via-[#8d97a6] hover:to-[#747e8d]'
                    }`}
                  >
                    <span
                      className="truncate text-[17px] leading-tight font-bold tracking-[0.01em] text-white"
                      style={{
                        textShadow:
                          '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.55)',
                      }}
                    >
                      {country.meta[language]}
                    </span>
                    <CountryFlag
                      code={country.meta.code}
                      fallbackColor={country.meta.color}
                      className="h-[34px] w-[52px]"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
