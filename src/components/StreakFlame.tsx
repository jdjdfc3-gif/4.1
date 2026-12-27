import { getStreakTier, type StreakTierId } from '../services/profileService';

interface StreakFlameProps {
  days: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StreakFlameProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-8 w-8',
  lg: 'h-16 w-16',
};

const TIER_SCALE_CLASSES: Record<StreakTierId, string> = {
  spark: 'scale-90',
  flame: 'scale-100',
  plasma: 'scale-105',
  epic: 'scale-110',
  legendary: 'scale-115',
};

export function StreakFlame({ days, size = 'sm', className = '' }: StreakFlameProps) {
  const tier = getStreakTier(days);
  const gradId = `dc-flame-${tier.id}-${size}`;
  const innerGradId = `dc-flame-inner-${tier.id}-${size}`;

  const colors: Record<
    StreakTierId,
    { outer1: string; outer2: string; outer3: string; inner1: string; inner2: string; spark: string }
  > = {
    spark: {
      outer1: '#c2410c',
      outer2: '#ea580c',
      outer3: '#fb923c',
      inner1: '#fdba74',
      inner2: '#fff7ed',
      spark: '#fb923c',
    },
    flame: {
      outer1: '#ea580c',
      outer2: '#f59e0b',
      outer3: '#fde047',
      inner1: '#fef08a',
      inner2: '#ffffff',
      spark: '#fde047',
    },
    plasma: {
      outer1: '#0369a1',
      outer2: '#0ea5e9',
      outer3: '#38bdf8',
      inner1: '#bae6fd',
      inner2: '#f0f9ff',
      spark: '#7dd3fc',
    },
    epic: {
      outer1: '#6b21a8',
      outer2: '#a855f7',
      outer3: '#e879f9',
      inner1: '#f5d0fe',
      inner2: '#fdf4ff',
      spark: '#d8b4fe',
    },
    legendary: {
      outer1: '#b45309',
      outer2: '#f59e0b',
      outer3: '#ec4899',
      inner1: '#fef08a',
      inner2: '#ffffff',
      spark: '#fde68a',
    },
  };

  const c = colors[tier.id];
  const isLg = size === 'lg' || size === 'md';
  const auraClass =
    tier.id === 'legendary'
      ? 'streak-aura-legendary'
      : tier.id === 'epic'
        ? 'streak-aura-epic'
        : tier.id === 'plasma'
          ? 'streak-aura-plasma'
          : '';
  const animClass =
    tier.id === 'legendary'
      ? 'streak-flame-legendary'
      : tier.id === 'epic'
        ? 'streak-flame-epic'
        : 'streak-flame-flicker';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {/* Ambient glow halo for Plasma, Epic & Legendary tiers */}
      {tier.id !== 'spark' && (
        <span
          className={`pointer-events-none absolute inset-[-22%] rounded-full blur-md ${auraClass}`}
          style={{
            background:
              tier.id === 'legendary'
                ? 'conic-gradient(from 0deg, rgba(251,191,36,0.72), rgba(236,72,153,0.65), rgba(56,189,248,0.65), rgba(168,85,247,0.68), rgba(251,191,36,0.72))'
                : `radial-gradient(circle, ${tier.glowColor} 0%, transparent 72%)`,
            opacity: tier.id === 'flame' ? 0.45 : tier.id === 'plasma' ? 0.7 : 0.85,
          }}
        />
      )}

      <svg
        viewBox="0 0 48 48"
        className={`relative h-full w-full ${TIER_SCALE_CLASSES[tier.id]} ${animClass} overflow-visible`}
        fill="none"
      >
        <defs>
          <linearGradient id={gradId} x1="24" y1="44" x2="24" y2="5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={c.outer1} />
            <stop offset="52%" stopColor={c.outer2} />
            <stop offset="100%" stopColor={c.outer3} />
          </linearGradient>
          <linearGradient
            id={innerGradId}
            x1="24"
            y1="40"
            x2="24"
            y2="16"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={c.inner1} />
            <stop offset="100%" stopColor={c.inner2} />
          </linearGradient>
        </defs>

        {/* Secondary side tongues for Flame (3+) */}
        {tier.id !== 'spark' && (
          <>
            <path
              d="M15.5 34C10 29 10.5 20.5 16.5 16C15.5 21.5 18 24.5 20 27C19 30.5 17.5 32.5 15.5 34Z"
              fill={c.outer2}
              fillOpacity="0.82"
            />
            <path
              d="M32.5 34C38 29 37.5 20.5 31.5 16C32.5 21.5 30 24.5 28 27C29 30.5 30.5 32.5 32.5 34Z"
              fill={tier.id === 'legendary' ? '#38bdf8' : c.outer2}
              fillOpacity="0.8"
            />
          </>
        )}

        {/* Main flame silhouette */}
        {tier.id === 'spark' ? (
          <path
            d="M24 12C24 12 33 21.5 33 29.5C33 35.5 28.9 40 24 40C19.1 40 15 35.5 15 29.5C15 24 19 19.5 21.2 16.8C21.2 19.2 22.8 20.4 23.2 20.4C23.6 17.8 24 12 24 12Z"
            fill={`url(#${gradId})`}
          />
        ) : (
          <path
            d="M24 4C24 4 30.2 11.4 30.2 17.2C32.5 15.6 34 13.4 34 13.4C37.2 18.2 38.5 23.8 38.5 27.8C38.5 36.8 32.1 43 24 43C15.9 43 9.5 36.8 9.5 27.8C9.5 21.4 13.5 15.6 17.2 12C16.8 14.8 18 17 19.4 17.6C19.1 12.2 24 4 24 4Z"
            fill={`url(#${gradId})`}
          />
        )}

        {/* Bright inner core */}
        <path
          d={
            tier.id === 'spark'
              ? 'M24 22.5C26.5 26 28 28.8 28 31.8C28 35.2 26.2 37.8 24 37.8C21.8 37.8 20 35.2 20 31.8C20 28.8 21.5 26 24 22.5Z'
              : 'M24 18.5C27.4 23.4 30 27.2 30 31.6C30 36.2 27.4 39.8 24 39.8C20.6 39.8 18 36.2 18 31.6C18 27.2 20.6 23.4 24 18.5Z'
          }
          fill={`url(#${innerGradId})`}
        />

        {/* Extra floating sparks for Plasma / Epic / Legendary on medium & large badges */}
        {isLg && (tier.id === 'plasma' || tier.id === 'epic' || tier.id === 'legendary') && (
          <>
            <circle cx="13" cy="11" r="1.8" fill={c.spark} className="streak-ember-a" />
            <circle cx="35" cy="9" r="1.5" fill={c.inner1} className="streak-ember-b" />
            <circle cx="29" cy="5" r="1.2" fill={c.spark} className="streak-ember-a" />
          </>
        )}

        {/* Legendary crown glint */}
        {isLg && tier.id === 'legendary' && (
          <circle cx="24" cy="30" r="3" fill="#ffffff" fillOpacity="0.92" />
        )}
      </svg>
    </span>
  );
}
