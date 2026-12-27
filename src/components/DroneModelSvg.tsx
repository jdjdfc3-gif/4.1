import type { DroneType } from '../game/droneSystem';

interface DroneModelSvgProps {
  type: DroneType;
  level: number;
  className?: string;
}

/**
 * 9 realistic modern-warfare (2026) drone SVG icons (NO sci-fi/neon):
 * - FPV Lv.1..3 (strike kamikaze quads with strapped charges)
 * - Interceptor Lv.1..3 (AA tail-sitter / dart / heavy twin-rotor interceptor)
 * - Bomber / EW Lv.1..3 (heavy hexacopter/octocopter with drop bays & EW jammer pods)
 */
export function DroneModelSvg({ type, level, className = 'h-7 w-9' }: DroneModelSvgProps) {
  if (type === 'fpv') {
    if (level <= 1) {
      // FPV Lv.1: classic DIY 7" strike quad with strapped warhead
      return (
        <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
          <line x1="6" y1="11" x2="32" y2="11" stroke="#181c20" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="12" y1="11" x2="26" y2="19" stroke="#181c20" strokeWidth="2.0" strokeLinecap="round" />
          <line x1="26" y1="11" x2="12" y2="19" stroke="#181c20" strokeWidth="2.0" strokeLinecap="round" />
          <rect x="14.5" y="9" width="9" height="4.5" rx="1.2" fill="#4b5349" stroke="#141812" strokeWidth="1.3" />
          {/* Strapped RPG-style warhead underneath */}
          <ellipse cx="19" cy="18.2" rx="5.2" ry="2.6" fill="#6f7a49" stroke="#141812" strokeWidth="1.2" />
          <polygon points="24,16.8 29,18.2 24,19.6" fill="#b45309" stroke="#141812" strokeWidth="0.9" />
          {/* Rotors */}
          <line x1="2" y1="7.5" x2="10" y2="7.5" stroke="#d5dde6" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="28" y1="7.5" x2="36" y2="7.5" stroke="#d5dde6" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="6" y1="11" x2="6" y2="7.6" stroke="#141812" strokeWidth="1.5" />
          <line x1="32" y1="11" x2="32" y2="7.6" stroke="#141812" strokeWidth="1.5" />
        </svg>
      );
    }
    if (level === 2) {
      // FPV Lv.2: reinforced carbon quad with thermal nose camera & shaped charge
      return (
        <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
          <line x1="5" y1="10.5" x2="33" y2="10.5" stroke="#141812" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="13" y="8" width="12" height="5.5" rx="1.4" fill="#3a403a" stroke="#141812" strokeWidth="1.4" />
          <circle cx="24" cy="10.8" r="1.4" fill="#607d52" stroke="#141812" strokeWidth="0.8" />
          {/* Shaped charge payload */}
          <rect x="14.5" y="14.5" width="9.5" height="5.5" rx="1" fill="#5e6843" stroke="#141812" strokeWidth="1.3" />
          <polygon points="24,15.2 29.5,17.2 24,19.4" fill="#c25e1e" stroke="#141812" strokeWidth="1.0" />
          {/* Armored rotor guards */}
          <ellipse cx="5.5" cy="7.2" rx="4.6" ry="1.3" fill="none" stroke="#cfd6dd" strokeWidth="1.6" />
          <ellipse cx="32.5" cy="7.2" rx="4.6" ry="1.3" fill="none" stroke="#cfd6dd" strokeWidth="1.6" />
          <line x1="5.5" y1="10.4" x2="5.5" y2="7.3" stroke="#141812" strokeWidth="1.5" />
          <line x1="32.5" y1="10.4" x2="32.5" y2="7.3" stroke="#141812" strokeWidth="1.5" />
        </svg>
      );
    }
    // FPV Lv.3: heavy fiber-optic EW-proof FPV with spool & twin warhead
    return (
      <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
        <line x1="4" y1="10" x2="34" y2="10" stroke="#141812" strokeWidth="3.0" strokeLinecap="round" />
        <rect x="11.5" y="7" width="15" height="6" rx="1.6" fill="#2e3531" stroke="#141812" strokeWidth="1.5" />
        {/* Fiber-optic spool behind body */}
        <circle cx="10.5" cy="15.5" r="2.6" fill="#6b7280" stroke="#141812" strokeWidth="1.1" />
        {/* Twin tandem warhead */}
        <rect x="14.5" y="13.8" width="11" height="4.2" rx="1" fill="#596641" stroke="#141812" strokeWidth="1.2" />
        <polygon points="25.5,14 31,15.9 25.5,17.8" fill="#b45309" stroke="#141812" strokeWidth="0.9" />
        <rect x="15.5" y="18.2" width="9" height="3.2" rx="0.8" fill="#4f5c39" stroke="#141812" strokeWidth="1.1" />
        {/* Double prop arcs */}
        <line x1="1" y1="6.6" x2="9" y2="6.6" stroke="#d5dde6" strokeWidth="2.0" strokeLinecap="round" />
        <line x1="29" y1="6.6" x2="37" y2="6.6" stroke="#d5dde6" strokeWidth="2.0" strokeLinecap="round" />
        <line x1="4.5" y1="9.8" x2="4.5" y2="6.8" stroke="#141812" strokeWidth="1.5" />
        <line x1="33.5" y1="9.8" x2="33.5" y2="6.8" stroke="#141812" strokeWidth="1.5" />
      </svg>
    );
  }

  if (type === 'interceptor') {
    if (level <= 1) {
      // Interceptor Lv.1: compact tail-sitter high-speed quad
      return (
        <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
          <polygon points="10,16 19,6 28,16 23,22 15,22" fill="#5f6c78" stroke="#141812" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="19" y1="6" x2="19" y2="2" stroke="#141812" strokeWidth="2.0" />
          <line x1="13" y1="2.5" x2="25" y2="2.5" stroke="#e2e8f0" strokeWidth="1.9" strokeLinecap="round" />
          <rect x="16" y="12" width="6" height="6" rx="1" fill="#3a454f" />
        </svg>
      );
    }
    if (level === 2) {
      // Interceptor Lv.2: sleek dart-wing kinetic AA drone (Sting-style)
      return (
        <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
          <polygon points="4,18 22,12 34,14 22,17 12,24" fill="#51606e" stroke="#141812" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="18,13 14,5 21,12" fill="#6b7a8a" stroke="#141812" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="3" y1="18" x2="3" y2="12" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
          <circle cx="30" cy="14.2" r="1.5" fill="#94a3b8" />
        </svg>
      );
    }
    // Interceptor Lv.3: heavy twin-duct AA interceptor with radar nose
    return (
      <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
        <polygon points="3,16 14,11 35,14 14,19 6,23" fill="#414e5b" stroke="#141812" strokeWidth="1.7" strokeLinejoin="round" />
        {/* Twin ducted fan nacelles */}
        <rect x="11" y="6.5" width="9" height="4.2" rx="2" fill="#2d3640" stroke="#141812" strokeWidth="1.3" />
        <rect x="11" y="19.2" width="9" height="4.2" rx="2" fill="#2d3640" stroke="#141812" strokeWidth="1.3" />
        <path d="M29,12.8 L35.5,14 L29,15.4 Z" fill="#b45309" stroke="#141812" strokeWidth="0.9" />
      </svg>
    );
  }

  // Heavy Bomber / EW Octocopters Lv.1..3
  if (level <= 1) {
    // Bomber Lv.1: heavy hexacopter/octocopter with mortar drop rack
    return (
      <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
        <line x1="3" y1="10" x2="35" y2="10" stroke="#141812" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="11" y="8" width="16" height="6" rx="2" fill="#4f5946" stroke="#141812" strokeWidth="1.6" />
        {/* Drop bombs underneath */}
        <ellipse cx="15" cy="19" rx="2.0" ry="4.0" fill="#3a4035" stroke="#141812" strokeWidth="1.1" />
        <ellipse cx="19" cy="19.5" rx="2.0" ry="4.0" fill="#3a4035" stroke="#141812" strokeWidth="1.1" />
        <ellipse cx="23" cy="19" rx="2.0" ry="4.0" fill="#3a4035" stroke="#141812" strokeWidth="1.1" />
        {/* Heavy coaxial rotors */}
        <line x1="1" y1="6.4" x2="9" y2="6.4" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
        <line x1="11" y1="5.8" x2="17" y2="5.8" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="21" y1="5.8" x2="27" y2="5.8" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="29" y1="6.4" x2="37" y2="6.4" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
      </svg>
    );
  }
  if (level === 2) {
    // Bomber Lv.2: armored octocopter with EW jammer pod & dual munition bays
    return (
      <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
        <line x1="2" y1="10.5" x2="36" y2="10.5" stroke="#141812" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="9.5" y="7.5" width="19" height="7" rx="2" fill="#464f3e" stroke="#141812" strokeWidth="1.7" />
        {/* Top EW antenna dome */}
        <path d="M15.5,7.5 C15.5,4.2 22.5,4.2 22.5,7.5 Z" fill="#687266" stroke="#141812" strokeWidth="1.2" />
        {/* Dual munition bays */}
        <rect x="12" y="15.2" width="5.5" height="6.8" rx="1.6" fill="#353b31" stroke="#141812" strokeWidth="1.2" />
        <rect x="20.5" y="15.2" width="5.5" height="6.8" rx="1.6" fill="#353b31" stroke="#141812" strokeWidth="1.2" />
        <line x1="1" y1="7" x2="8.5" y2="7" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
        <line x1="29.5" y1="7" x2="37" y2="7" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
      </svg>
    );
  }
  // Bomber Lv.3: heavy EW/bomber wing-hybrid octocopter with triple bay & directional dome
  return (
    <svg viewBox="0 0 38 28" className={className} aria-hidden="true">
      <polygon points="1,12 10,8 28,8 37,12 28,15 10,15" fill="#3d4537" stroke="#141812" strokeWidth="1.7" strokeLinejoin="round" />
      {/* Directional EW dome */}
      <rect x="14.5" y="4" width="9" height="4.2" rx="2" fill="#6a7365" stroke="#141812" strokeWidth="1.2" />
      <line x1="19" y1="4" x2="19" y2="1" stroke="#141812" strokeWidth="1.4" strokeLinecap="round" />
      {/* Triple heavy bomb rack */}
      <ellipse cx="13" cy="19.5" rx="2.4" ry="4.5" fill="#2c3128" stroke="#141812" strokeWidth="1.2" />
      <ellipse cx="19" cy="20" rx="2.4" ry="4.5" fill="#2c3128" stroke="#141812" strokeWidth="1.2" />
      <ellipse cx="25" cy="19.5" rx="2.4" ry="4.5" fill="#2c3128" stroke="#141812" strokeWidth="1.2" />
      {/* Heavy rotors */}
      <line x1="1" y1="6.4" x2="8" y2="6.4" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
      <line x1="30" y1="6.4" x2="37" y2="6.4" stroke="#e2e8f0" strokeWidth="2.0" strokeLinecap="round" />
    </svg>
  );
}
