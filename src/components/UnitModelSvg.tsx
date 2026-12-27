import type { LandDivisionType } from '../data/strategyData';

interface UnitModelSvgProps {
  type: LandDivisionType;
  level: number;
  className?: string;
}

/**
 * 11 realistic modern-warfare (2026) SVG unit silhouettes:
 * - Infantry Lv.1..4 (rifleman -> tactical vest -> assault HMG/NVG -> elite spec-ops)
 * - Anti-Tank Lv.1..3 (RPG gunner -> portable ATGM crew -> wheeled 4x4 ATGM armored car)
 * - Tank Lv.1..4 (Cold War T-62/M60 -> T-72/Leo 2A4 -> ERA modernized MBT -> KF51/AbramsX with APS)
 */
export function UnitModelSvg({ type, level, className = 'h-9 w-9' }: UnitModelSvgProps) {
  if (type === 'infantry') {
    if (level <= 1) {
      // Infantry 1: Basic rifleman with rounded steel helmet & standard assault rifle
      return (
        <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
          <path d="M9 28.5l2.8-9.5h8.4l2.8 9.5z" fill="#5e7045" stroke="#161b13" strokeWidth="1.7" strokeLinejoin="round" />
          <line x1="10.2" y1="24.2" x2="21.8" y2="24.2" stroke="#3c472c" strokeWidth="1.6" />
          <circle cx="16" cy="11.4" r="4.1" fill="#ddb88f" stroke="#161b13" strokeWidth="1.4" />
          <path d="M9.4 11.4c0-4 2.9-6.5 6.6-6.5s6.6 2.5 6.6 6.5l.7 1.1H8.7z" fill="#6b824d" stroke="#161b13" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Standard rifle with wood stock & curved mag */}
          <line x1="13.5" y1="22" x2="31.5" y2="15" stroke="#161b13" strokeWidth="3.1" strokeLinecap="round" />
          <line x1="13.5" y1="22" x2="20" y2="19.5" stroke="#855a34" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="20" y1="19.5" x2="31" y2="15.2" stroke="#3b4046" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M21.5 19.6l1.3 3.4" stroke="#23282d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    if (level === 2) {
      // Infantry 2: Modern infantryman in tactical plate carrier & high-cut helmet
      return (
        <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
          <rect x="8.8" y="18.2" width="13.4" height="10.3" rx="2.2" fill="#526441" stroke="#141912" strokeWidth="1.7" />
          {/* Plate carrier & mag pouches */}
          <rect x="10.8" y="19.2" width="9.4" height="6.8" rx="1.1" fill="#6b644a" stroke="#141912" strokeWidth="1.1" />
          <rect x="11.8" y="22.8" width="2.1" height="2.4" rx="0.3" fill="#4f4a36" />
          <rect x="14.5" y="22.8" width="2.1" height="2.4" rx="0.3" fill="#4f4a36" />
          <rect x="17.2" y="22.8" width="2.1" height="2.4" rx="0.3" fill="#4f4a36" />
          <circle cx="15.5" cy="11.2" r="4" fill="#dcb58b" stroke="#141912" strokeWidth="1.35" />
          {/* High-cut tactical helmet with matte goggles */}
          <path d="M9.1 11.4c0-4.2 2.8-6.6 6.4-6.6s6.4 2.4 6.4 6.6l-1.3 1.4H10.4z" fill="#596d45" stroke="#141912" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="11.2" y="8.2" width="8.6" height="2.5" rx="0.9" fill="#2c302b" stroke="#141912" strokeWidth="0.9" />
          <rect x="12.2" y="8.8" width="2.8" height="1.3" rx="0.3" fill="#4b5349" />
          <rect x="16" y="8.8" width="2.8" height="1.3" rx="0.3" fill="#4b5349" />
          {/* Modern carbine with optic */}
          <line x1="13.5" y1="22.2" x2="32.2" y2="16.6" stroke="#141912" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="17" y1="21.1" x2="31.8" y2="16.7" stroke="#3f464e" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="20.4" y="16.9" width="3.8" height="1.8" rx="0.4" transform="rotate(-16 20.4 16.9)" fill="#24292e" stroke="#141912" strokeWidth="0.6" />
          <path d="M22.2 20.2l1.2 3.1" stroke="#23282d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    if (level === 3) {
      // Infantry 3: Assault infantryman with heavy machine gun, ballistic vest & dual-tube NVG
      return (
        <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
          <path d="M6.4 20.4l3.6-3.8h11.6l3.6 3.8-1.4 8.6H7.8z" fill="#445238" stroke="#141912" strokeWidth="1.7" strokeLinejoin="round" />
          {/* Heavy armor carrier & shoulder guards */}
          <rect x="5.4" y="18" width="4.4" height="4.8" rx="1.2" fill="#596649" stroke="#141912" strokeWidth="1.3" />
          <rect x="21.6" y="18" width="4.4" height="4.8" rx="1.2" fill="#596649" stroke="#141912" strokeWidth="1.3" />
          <rect x="10.2" y="18.6" width="11" height="7" rx="1" fill="#5a5642" stroke="#141912" strokeWidth="1.1" />
          <circle cx="15.7" cy="11.3" r="3.9" fill="#d7b086" stroke="#141912" strokeWidth="1.3" />
          {/* Helmet + dark dual-tube NVG mount */}
          <path d="M9.6 11.4c0-4.2 2.7-6.6 6.1-6.6s6.1 2.4 6.1 6.6l-1.1 1.6H10.7z" fill="#4c5b3e" stroke="#141912" strokeWidth="1.6" />
          <rect x="12.2" y="8.1" width="7" height="2.4" rx="0.6" fill="#232724" stroke="#141912" strokeWidth="0.8" />
          <circle cx="13.9" cy="9.4" r="1.2" fill="#1f2421" stroke="#0f120f" strokeWidth="0.7" />
          <circle cx="17.5" cy="9.4" r="1.2" fill="#1f2421" stroke="#0f120f" strokeWidth="0.7" />
          <circle cx="13.9" cy="9.4" r="0.55" fill="#4d7c4a" />
          <circle cx="17.5" cy="9.4" r="0.55" fill="#4d7c4a" />
          {/* Heavy machine gun / LMG with ammo box & bipod */}
          <line x1="11.2" y1="22.4" x2="33.4" y2="18.4" stroke="#141912" strokeWidth="4.4" strokeLinecap="round" />
          <line x1="15" y1="21.7" x2="33" y2="18.5" stroke="#474d54" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="19.5" y="21.8" width="4.2" height="4.4" rx="0.6" fill="#4b5a3c" stroke="#141912" strokeWidth="1.0" />
          <line x1="28.2" y1="20" x2="29.4" y2="25.2" stroke="#1f2428" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="28.2" y1="20" x2="26.2" y2="24.8" stroke="#1f2428" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    }
    // Infantry 4: Elite modern special forces operator (comms, quad-NVG, suppressor, zero sci-fi)
    return (
      <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
        {/* Tactical radio whip antenna behind shoulder */}
        <line x1="10.2" y1="16.5" x2="8.8" y2="5.2" stroke="#222624" strokeWidth="1.1" strokeLinecap="round" />
        {/* Full modern combat vest & ballistic collar */}
        <path d="M6.8 19.6l3.4-3.8h10.8l3.4 3.8-1.2 9.4H8z" fill="#3a4437" stroke="#121612" strokeWidth="1.7" strokeLinejoin="round" />
        <rect x="9.4" y="16.2" width="12.4" height="2.4" rx="0.8" fill="#4b5343" stroke="#121612" strokeWidth="1.0" />
        <rect x="9.8" y="19.4" width="11.6" height="6.8" rx="1" fill="#555240" stroke="#121612" strokeWidth="1.1" />
        <rect x="11.0" y="21.4" width="2.5" height="3.2" rx="0.4" fill="#3f3d2f" />
        <rect x="14.3" y="21.4" width="2.5" height="3.2" rx="0.4" fill="#3f3d2f" />
        <rect x="17.6" y="21.4" width="2.5" height="3.2" rx="0.4" fill="#3f3d2f" />
        {/* Face mask / balaclava */}
        <circle cx="15.6" cy="11.4" r="3.9" fill="#323831" stroke="#121612" strokeWidth="1.3" />
        {/* High-cut OPS-CORE style helmet + comms headset + 4-tube panoramic NVG */}
        <path d="M9.6 11.2c0-4.2 2.7-6.4 6-6.4s6 2.2 6 6.4l-1.2 1.1h-9.6z" fill="#4b5441" stroke="#121612" strokeWidth="1.6" />
        <rect x="9.2" y="10.4" width="2.3" height="3.3" rx="0.8" fill="#2a2d29" stroke="#121612" strokeWidth="0.9" />
        <rect x="19.7" y="10.4" width="2.3" height="3.3" rx="0.8" fill="#2a2d29" stroke="#121612" strokeWidth="0.9" />
        <rect x="11.6" y="8.4" width="8" height="2.4" rx="0.6" fill="#1e221f" stroke="#121612" strokeWidth="0.7" />
        <circle cx="12.8" cy="9.6" r="0.75" fill="#4d7c4a" />
        <circle cx="14.6" cy="9.6" r="0.75" fill="#4d7c4a" />
        <circle cx="16.6" cy="9.6" r="0.75" fill="#4d7c4a" />
        <circle cx="18.4" cy="9.6" r="0.75" fill="#4d7c4a" />
        {/* Suppressed modern rifle with rail optic & foregrip */}
        <line x1="12.2" y1="22.4" x2="34.2" y2="17.2" stroke="#121612" strokeWidth="3.9" strokeLinecap="round" />
        <line x1="16.2" y1="21.4" x2="29.4" y2="18.3" stroke="#52575c" strokeWidth="1.5" strokeLinecap="round" />
        {/* Suppressor */}
        <line x1="29.2" y1="18.4" x2="34.0" y2="17.2" stroke="#2c3135" strokeWidth="3.0" strokeLinecap="round" />
        <rect x="19.2" y="17.3" width="4.2" height="2.1" rx="0.4" transform="rotate(-14 19.2 17.3)" fill="#202427" stroke="#121612" strokeWidth="0.6" />
        <line x1="24.2" y1="20.4" x2="24.7" y2="23.4" stroke="#202427" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'antitank') {
    if (level <= 1) {
      // AT 1: Soldier with shoulder-fired RPG-7 launcher
      return (
        <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
          <path d="M7.5 28.5l2.8-9.8h8l2.5 9.8z" fill="#63583f" stroke="#161a12" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="14.2" cy="13.2" r="3.2" fill="#ddb88f" stroke="#161a12" strokeWidth="1.2" />
          <path d="M8.8 12c0-3.4 2.4-5.6 5.4-5.6s5.4 2.2 5.4 5.6z" fill="#647748" stroke="#161a12" strokeWidth="1.6" />
          {/* RPG-7 launch tube with flared exhaust & wood heat shield */}
          <polygon points="2.8,13.6 5.4,14.8 2.8,16.8" fill="#2c2f2c" stroke="#161a12" strokeWidth="1.1" />
          <line x1="4.8" y1="15.2" x2="26.5" y2="11.2" stroke="#161a12" strokeWidth="4.6" strokeLinecap="round" />
          <line x1="5.2" y1="15.1" x2="26.0" y2="11.3" stroke="#7c6340" strokeWidth="2.3" strokeLinecap="round" />
          <line x1="11.8" y1="13.9" x2="20.5" y2="12.3" stroke="#464b46" strokeWidth="2.3" />
          {/* PG-7 conical HEAT warhead */}
          <polygon points="25.8,8.5 33.8,9.9 26.8,13.7" fill="#5e6b44" stroke="#161a12" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="30.6" y1="9.3" x2="34.2" y2="9.9" stroke="#b45309" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    if (level === 2) {
      // AT 2: Crew with portable ATGM tripod launcher (Javelin / Stugna-P style)
      return (
        <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
          {/* Crouched operator behind launcher */}
          <path d="M5.5 27.5l1.6-7.8h6.4l1.2 7.8z" fill="#52623f" stroke="#161a12" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="9.8" cy="14.5" r="2.7" fill="#d8b288" stroke="#161a12" strokeWidth="1.1" />
          <path d="M6.4 13.8c0-2.8 1.7-4.5 3.8-4.5s3.8 1.7 3.8 4.5z" fill="#5e7246" stroke="#161a12" strokeWidth="1.4" />
          {/* Steel field tripod */}
          <line x1="20" y1="16.5" x2="12.5" y2="28" stroke="#161a12" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="20" y1="16.5" x2="21.5" y2="28" stroke="#161a12" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="20" y1="16.5" x2="29.5" y2="28" stroke="#161a12" strokeWidth="2.4" strokeLinecap="round" />
          {/* Portable ATGM tube & thermal CLU sight */}
          <g transform="rotate(-14 21.5 13)">
            <rect x="11.2" y="9.8" width="21.5" height="6.2" rx="1.6" fill="#5a6646" stroke="#161a12" strokeWidth="1.6" />
            <rect x="10.2" y="9.2" width="2.5" height="7.4" rx="0.6" fill="#3a3f38" stroke="#161a12" strokeWidth="1.0" />
            <rect x="30.6" y="9.2" width="2.6" height="7.4" rx="0.6" fill="#3a3f38" stroke="#161a12" strokeWidth="1.0" />
            <rect x="16.8" y="5.6" width="6.4" height="4.2" rx="0.8" fill="#373c3b" stroke="#161a12" strokeWidth="1.2" />
            <circle cx="21.5" cy="7.7" r="1.1" fill="#6b7f5e" />
          </g>
        </svg>
      );
    }
    // AT 3: Mobile ATGM launcher on a light 4x4 armored car (wheeled chassis, NOT tracked tank)
    return (
      <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
        {/* Armored 4x4 SUV/MRAP chassis body */}
        <path
          d="M3.2 22.8v-4.6l2.6-1.4 3.5-4.4h10.2l3.4 4.2 8.2 1.2 1.8 2v3z"
          fill="#5c6848"
          stroke="#141812"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Armored side windows */}
        <polygon points="10.2,16.5 12.2,13.6 18.6,13.6 20.6,16.5" fill="#2c353a" stroke="#141812" strokeWidth="1.0" />
        {/* Roof-mounted twin ATGM launch pod + mast optic */}
        <g transform="rotate(-18 13.5 8.5)">
          <rect x="7.5" y="5.4" width="14.5" height="3.2" rx="0.8" fill="#464f3b" stroke="#141812" strokeWidth="1.3" />
          <rect x="8.2" y="8.6" width="14.2" height="3.0" rx="0.8" fill="#596348" stroke="#141812" strokeWidth="1.2" />
          <rect x="21.0" y="5.8" width="1.4" height="2.4" fill="#9a3412" />
          <rect x="21.4" y="8.9" width="1.4" height="2.4" fill="#9a3412" />
        </g>
        <line x1="17.8" y1="12.4" x2="17.8" y2="9.8" stroke="#141812" strokeWidth="2.0" />
        <rect x="16.4" y="7.8" width="3.0" height="2.2" rx="0.4" fill="#2b3033" stroke="#141812" strokeWidth="0.9" />
        {/* Front & rear rubber tires with steel rims (clearly 4x4 wheeled) */}
        <circle cx="9.6" cy="24.0" r="4.1" fill="#222524" stroke="#111311" strokeWidth="1.6" />
        <circle cx="9.6" cy="24.0" r="1.7" fill="#6b7265" stroke="#141812" strokeWidth="0.8" />
        <circle cx="26.2" cy="24.0" r="4.1" fill="#222524" stroke="#111311" strokeWidth="1.6" />
        <circle cx="26.2" cy="24.0" r="1.7" fill="#6b7265" stroke="#141812" strokeWidth="0.8" />
      </svg>
    );
  }

  // Tanks Lv.1..4 (authentic 2026 steel & composite armor, zero sci-fi)
  if (level <= 1) {
    // Tank 1: Older Cold War tank (T-62 / M60 style rounded cast turret)
    return (
      <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
        <rect x="3.8" y="19.2" width="23.4" height="6.4" rx="3.2" fill="#2a2f29" stroke="#141812" strokeWidth="1.7" />
        <circle cx="8.2" cy="22.4" r="1.5" fill="#687264" />
        <circle cx="13.0" cy="22.4" r="1.5" fill="#687264" />
        <circle cx="17.8" cy="22.4" r="1.5" fill="#687264" />
        <circle cx="22.6" cy="22.4" r="1.5" fill="#687264" />
        <path d="M4.8 19.2l2.6-4.2h15.6l3 4.2z" fill="#63764d" stroke="#141812" strokeWidth="1.6" strokeLinejoin="round" />
        {/* Rounded cast dome turret */}
        <path d="M9.6 15c1-4.3 3.4-5.4 6.9-5.4s5.5 1.4 6.1 5.4z" fill="#778c5d" stroke="#141812" strokeWidth="1.6" />
        <line x1="21.5" y1="11.8" x2="31.8" y2="11.0" stroke="#141812" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="21.8" y1="11.8" x2="31.4" y2="11.0" stroke="#859670" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="26.2" y="10.4" width="2.2" height="1.9" rx="0.4" fill="#2a2f29" />
      </svg>
    );
  }
  if (level === 2) {
    // Tank 2: Baseline modern MBT (T-72 / Leopard 2A4 style)
    return (
      <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
        <rect x="2.8" y="19.2" width="25.6" height="6.5" rx="2.6" fill="#232824" stroke="#121612" strokeWidth="1.7" />
        <circle cx="7.4" cy="22.8" r="1.3" fill="#5e675c" />
        <circle cx="12.2" cy="22.8" r="1.3" fill="#5e675c" />
        <circle cx="17.0" cy="22.8" r="1.3" fill="#5e675c" />
        <circle cx="21.8" cy="22.8" r="1.3" fill="#5e675c" />
        {/* Side skirts & sloped hull */}
        <path d="M3.6 19.8l2.8-5.6h19.0l3.2 5.6z" fill="#566944" stroke="#121612" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="5.0" y1="19.6" x2="27.2" y2="19.6" stroke="#3c4930" strokeWidth="1.6" />
        {/* Low angular MBT turret */}
        <path d="M8.8 14.2l1.8-4.8h10.2l3.4 4.8z" fill="#6f8556" stroke="#121612" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="22.2" y1="11.2" x2="34.2" y2="10.2" stroke="#121612" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="22.6" y1="11.2" x2="33.8" y2="10.2" stroke="#85986d" strokeWidth="1.3" strokeLinecap="round" />
        <rect x="27.0" y="9.5" width="2.8" height="2.3" rx="0.4" fill="#252a25" />
      </svg>
    );
  }
  if (level === 3) {
    // Tank 3: Modernized MBT with ERA reactive armor blocks (T-90M / Leopard 2A6 / M1A2 style)
    return (
      <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
        <rect x="2.2" y="19.4" width="26.8" height="6.8" rx="2.5" fill="#1f2421" stroke="#101411" strokeWidth="1.8" />
        <path d="M2.6 19.6l2.8-6.0h20.4l3.6 6.0z" fill="#4f5f40" stroke="#101411" strokeWidth="1.7" strokeLinejoin="round" />
        {/* ERA reactive armor blocks on side skirts */}
        <rect x="5.4" y="15.8" width="3.4" height="2.3" rx="0.3" fill="#708259" stroke="#101411" strokeWidth="0.9" />
        <rect x="9.6" y="15.8" width="3.4" height="2.3" rx="0.3" fill="#708259" stroke="#101411" strokeWidth="0.9" />
        <rect x="13.8" y="15.8" width="3.4" height="2.3" rx="0.3" fill="#708259" stroke="#101411" strokeWidth="0.9" />
        <rect x="18.0" y="15.8" width="3.4" height="2.3" rx="0.3" fill="#708259" stroke="#101411" strokeWidth="0.9" />
        <rect x="22.2" y="15.8" width="3.4" height="2.3" rx="0.3" fill="#708259" stroke="#101411" strokeWidth="0.9" />
        {/* Turret with bustle rack, smoke dischargers & commander sight */}
        <path d="M7.2 13.6l2.0-5.0h12.6l4.0 5.0z" fill="#62734e" stroke="#101411" strokeWidth="1.7" strokeLinejoin="round" />
        <rect x="11.2" y="6.8" width="3.2" height="2.0" rx="0.4" fill="#353b34" stroke="#101411" strokeWidth="0.9" />
        <rect x="19.6" y="9.8" width="2.6" height="1.8" rx="0.3" fill="#46503b" stroke="#101411" strokeWidth="0.8" />
        {/* Long high-velocity 120/125mm gun */}
        <line x1="23.4" y1="10.6" x2="35.0" y2="9.6" stroke="#101411" strokeWidth="4.1" strokeLinecap="round" />
        <line x1="23.8" y1="10.6" x2="34.6" y2="9.6" stroke="#8a9779" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="28.2" y="8.9" width="3.0" height="2.5" rx="0.4" fill="#232824" />
      </svg>
    );
  }
  // Tank 4: Latest production modern MBT with APS (KF51 Panther / AbramsX style — realistic steel)
  return (
    <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
      <rect x="2.0" y="19.5" width="27.0" height="6.6" rx="2.2" fill="#222624" stroke="#101311" strokeWidth="1.8" />
      <path d="M2.4 19.6l3.2-5.8h20.4l3.6 5.8z" fill="#4c5347" stroke="#101311" strokeWidth="1.7" strokeLinejoin="round" />
      {/* Reinforced composite skirt panels */}
      <line x1="5.2" y1="17.2" x2="25.8" y2="17.2" stroke="#62695c" strokeWidth="1.6" />
      {/* Sleek wide composite turret with APS radar panels & roof RWS */}
      <polygon points="7.2,13.8 10.8,8.0 23.0,8.2 26.8,13.8" fill="#5e6456" stroke="#101311" strokeWidth="1.7" strokeLinejoin="round" />
      {/* APS launcher pods / radar blocks */}
      <rect x="10.2" y="10.2" width="3.4" height="2.0" rx="0.4" fill="#323630" stroke="#101311" strokeWidth="0.8" />
      <rect x="19.2" y="10.2" width="3.2" height="2.0" rx="0.4" fill="#323630" stroke="#101311" strokeWidth="0.8" />
      {/* Roof RWS & optic mast */}
      <rect x="13.8" y="5.8" width="3.8" height="2.4" rx="0.5" fill="#393e37" stroke="#101311" strokeWidth="1.0" />
      <line x1="17.6" y1="6.8" x2="20.6" y2="6.6" stroke="#181b18" strokeWidth="1.4" strokeLinecap="round" />
      {/* Heavy 130mm smoothbore barrel with thermal shroud */}
      <line x1="24.2" y1="10.8" x2="35.2" y2="9.8" stroke="#101311" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="24.6" y1="10.8" x2="34.8" y2="9.8" stroke="#7d8476" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="28.6" y="9.0" width="3.2" height="2.7" rx="0.4" fill="#2c302b" />
    </svg>
  );
}
