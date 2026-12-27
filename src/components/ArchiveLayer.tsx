import { useState } from 'react';
import {
  ARCHIVE_ORGANIZATIONS,
  ARCHIVE_QUOTES,
  ARCHIVE_YEARS,
  type ArchiveIntensity,
  type Language,
} from '../data/content';

interface ArchiveLayerProps {
  language: Language;
  visible: boolean;
  intensity: ArchiveIntensity;
  motionEnabled: boolean;
  pointer: { x: number; y: number };
}

const INTENSITY_CLASSES: Record<ArchiveIntensity, { base: string; quote: string; year: string }> = {
  subtle: {
    base: 'opacity-40',
    quote: 'text-[#d8d2c5]/55',
    year: 'text-[#c9a15a]/32',
  },
  standard: {
    base: 'opacity-80',
    quote: 'text-[#e6dfd1]/72',
    year: 'text-[#c9a15a]/48',
  },
  prominent: {
    base: 'opacity-100',
    quote: 'text-[#f1ebdf]/90',
    year: 'text-[#d9b26a]/70',
  },
};

export function ArchiveLayer({
  language,
  visible,
  intensity,
  motionEnabled,
  pointer,
}: ArchiveLayerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const styles = INTENSITY_CLASSES[intensity];

  const getParallax = (depth: number) => {
    if (!motionEnabled) return undefined;
    const x = pointer.x * depth;
    const y = pointer.y * depth;
    return {
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
    };
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-10 overflow-hidden transition-opacity duration-300 ${
        visible ? styles.base : 'opacity-0'
      }`}
    >
      {/* Historical Years */}
      {ARCHIVE_YEARS.map((item) => {
        const isHovered = hoveredId === item.id;
        const sizeClass =
          item.size === 'lg'
            ? 'text-[clamp(2.2rem,3.4vw,3.35rem)] tracking-[0.14em]'
            : item.size === 'md'
              ? 'text-[clamp(1.5rem,2.2vw,2.15rem)] tracking-[0.16em]'
              : 'text-[1.15rem] tracking-[0.18em]';

        return (
          <div
            key={item.id}
            style={getParallax(item.depth)}
            className={`absolute transition-transform duration-300 ease-out will-change-transform ${item.className}`}
          >
            <div
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`pointer-events-auto cursor-default select-none ${
                motionEnabled ? item.driftClass : ''
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <span
                  className={`font-display font-medium leading-none tabular-nums transition-colors duration-200 ${sizeClass} ${
                    isHovered ? 'text-[#e5c27b]' : styles.year
                  }`}
                >
                  {item.year}
                </span>
                <span
                  className={`text-[11px] font-medium tracking-[0.04em] transition-all duration-200 ${
                    isHovered
                      ? 'translate-y-0 text-[#ece8df]/95 opacity-100'
                      : 'text-[#c9c3b6]/60 opacity-80'
                  }`}
                >
                  {item.event[language]}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* International Organizations */}
      {ARCHIVE_ORGANIZATIONS.map((org) => {
        const isHovered = hoveredId === org.id;

        return (
          <div
            key={org.id}
            style={getParallax(org.depth)}
            className={`absolute transition-transform duration-300 ease-out will-change-transform ${org.className}`}
          >
            <div
              onMouseEnter={() => setHoveredId(org.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`pointer-events-auto group cursor-default select-none ${
                motionEnabled ? org.driftClass : ''
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`font-mono text-sm font-medium tracking-[0.22em] transition-colors duration-200 sm:text-[15px] ${
                      isHovered ? 'text-[#f2eadb]' : 'text-[#d9d2c4]/75'
                    }`}
                  >
                    {org.acronym[language]}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.12em] text-[#c9a15a]/55 tabular-nums">
                    {org.founded}
                  </span>
                </div>
                <span
                  className={`max-w-[190px] text-[10.5px] leading-snug tracking-[0.01em] transition-opacity duration-200 ${
                    isHovered ? 'text-[#ece8df]/95 opacity-100' : 'text-[#98a3b3]/65 opacity-70'
                  }`}
                >
                  {org.fullName[language]}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* Famous Politician Quotes */}
      {ARCHIVE_QUOTES.map((quote) => {
        const isHovered = hoveredId === quote.id;
        const alignClass =
          quote.align === 'right'
            ? 'text-right items-end'
            : quote.align === 'center'
              ? 'text-center items-center'
              : 'text-left items-start';

        return (
          <div
            key={quote.id}
            style={getParallax(quote.depth)}
            className={`absolute transition-transform duration-300 ease-out will-change-transform ${quote.className}`}
          >
            <blockquote
              onMouseEnter={() => setHoveredId(quote.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`pointer-events-auto flex cursor-default select-none flex-col gap-1.5 ${alignClass} ${
                motionEnabled ? quote.driftClass : ''
              }`}
            >
              <p
                className={`text-[12.5px] leading-relaxed italic transition-colors duration-200 lg:text-[13.5px] ${
                  isHovered ? 'text-[#faf5eb]' : styles.quote
                }`}
              >
                {quote.text[language]}
              </p>
              <footer
                className={`flex items-center gap-1.5 text-[11px] font-medium tracking-[0.03em] transition-colors duration-200 ${
                  isHovered ? 'text-[#e0bb76]' : 'text-[#a5aebc]/75'
                }`}
              >
                <span>{quote.author[language]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{quote.year}</span>
              </footer>
            </blockquote>
          </div>
        );
      })}
    </div>
  );
}
