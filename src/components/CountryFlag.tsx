import { renderExtraFlag } from './extraFlags';
import type { FormableFlagSpec, SeparatistFlagSpec } from '../data/countries';

interface CountryFlagProps {
  code: string;
  fallbackColor: string;
  className?: string;
  isFreeState?: boolean;
  separatistFlag?: SeparatistFlagSpec;
  formableFlag?: FormableFlagSpec;
}

/**
 * Crisp offline inline SVG flags matching the rounded bordered badge style
 * of the Select a Country UI. Uses authentic proportions & emblems for major,
 * European, and micro-state nations (including Vatican City, Monaco, San Marino,
 * Liechtenstein, Andorra, Malta, Luxembourg, and Singapore).
 */
export function CountryFlag({
  code,
  fallbackColor,
  className = 'h-7 w-11',
  isFreeState = false,
  separatistFlag,
  formableFlag,
}: CountryFlagProps) {
  const c = code.toUpperCase();

  const renderSvgContent = () => {
    if (formableFlag) {
      const [c1, c2, c3] = formableFlag.colors;
      const emb = formableFlag.emblemColor;
      return (
        <>
          {formableFlag.layout === 'h' && (
            <>
              <rect width="36" height="8" fill={c1} />
              <rect y="8" width="36" height="8" fill={c2} />
              <rect y="16" width="36" height="8" fill={c3} />
            </>
          )}
          {formableFlag.layout === 'v' && (
            <>
              <rect width="12" height="24" fill={c1} />
              <rect x="12" width="12" height="24" fill={c2} />
              <rect x="24" width="12" height="24" fill={c3} />
            </>
          )}
          {formableFlag.layout === 'diag' && (
            <>
              <rect width="36" height="24" fill={c2} />
              <polygon points="0,0 26,0 0,24" fill={c1} />
              <polygon points="36,24 10,24 36,0" fill={c3} />
            </>
          )}
          {formableFlag.layout === 'cross' && (
            <>
              <rect width="36" height="24" fill={c1} />
              <rect x="11" width="6" height="24" fill={c2} />
              <rect y="9" width="36" height="6" fill={c2} />
              <rect x="12.5" width="3" height="24" fill={c3} />
              <rect y="10.5" width="36" height="3" fill={c3} />
            </>
          )}
          <circle cx="18" cy="12" r="4.8" fill={emb} stroke="#11161d" strokeWidth="0.9" />
          <polygon points="18,8.5 19.2,11.1 22,11.1 19.7,12.7 20.6,15.3 18,13.7 15.4,15.3 16.3,12.7 14,11.1 16.8,11.1" fill={c1} />
        </>
      );
    }
    if (separatistFlag) {
      const [c1, c2, c3] = separatistFlag.colors;
      const emb = separatistFlag.emblemColor;
      return (
        <>
          {separatistFlag.layout === 'h' && (
            <>
              <rect width="36" height="8" fill={c1} />
              <rect y="8" width="36" height="8" fill={c2} />
              <rect y="16" width="36" height="8" fill={c3} />
            </>
          )}
          {separatistFlag.layout === 'v' && (
            <>
              <rect width="12" height="24" fill={c1} />
              <rect x="12" width="12" height="24" fill={c2} />
              <rect x="24" width="12" height="24" fill={c3} />
            </>
          )}
          {separatistFlag.layout === 'diag' && (
            <>
              <rect width="36" height="24" fill={c2} />
              <polygon points="0,0 24,0 0,24" fill={c1} />
              <polygon points="36,24 12,24 36,0" fill={c3} />
            </>
          )}
          <polygon
            points="18,6.5 21.5,12 18,17.5 14.5,12"
            fill={emb}
            stroke="#10161e"
            strokeWidth="0.9"
          />
          <circle cx="18" cy="12" r="1.4" fill={c1} />
        </>
      );
    }
    switch (c) {
      case 'UA':
        return (
          <>
            <rect width="36" height="12" fill="#0057b7" />
            <rect y="12" width="36" height="12" fill="#ffd700" />
          </>
        );
      case 'PL':
        return (
          <>
            <rect width="36" height="12" fill="#ffffff" />
            <rect y="12" width="36" height="12" fill="#dc143c" />
          </>
        );
      case 'MC':
        return (
          <>
            <rect width="36" height="12" fill="#ce1126" />
            <rect y="12" width="36" height="12" fill="#ffffff" />
          </>
        );
      case 'DE':
        return (
          <>
            <rect width="36" height="8" fill="#111111" />
            <rect y="8" width="36" height="8" fill="#dd0000" />
            <rect y="16" width="36" height="8" fill="#ffce00" />
          </>
        );
      case 'FR':
        return (
          <>
            <rect width="12" height="24" fill="#0055a4" />
            <rect x="12" width="12" height="24" fill="#ffffff" />
            <rect x="24" width="12" height="24" fill="#ef4135" />
          </>
        );
      case 'IT':
        return (
          <>
            <rect width="12" height="24" fill="#009246" />
            <rect x="12" width="12" height="24" fill="#ffffff" />
            <rect x="24" width="12" height="24" fill="#ce2b37" />
          </>
        );
      case 'IE':
        return (
          <>
            <rect width="12" height="24" fill="#169b62" />
            <rect x="12" width="12" height="24" fill="#ffffff" />
            <rect x="24" width="12" height="24" fill="#ff883e" />
          </>
        );
      case 'BE':
        return (
          <>
            <rect width="12" height="24" fill="#111111" />
            <rect x="12" width="12" height="24" fill="#fae042" />
            <rect x="24" width="12" height="24" fill="#ed2939" />
          </>
        );
      case 'RO':
        return (
          <>
            <rect width="12" height="24" fill="#002b7f" />
            <rect x="12" width="12" height="24" fill="#fcd116" />
            <rect x="24" width="12" height="24" fill="#ce1126" />
          </>
        );
      case 'MD':
        return (
          <>
            <rect width="12" height="24" fill="#0046ae" />
            <rect x="12" width="12" height="24" fill="#ffd200" />
            <rect x="24" width="12" height="24" fill="#cc092f" />
            <rect x="16" y="9" width="4" height="6" rx="1" fill="#7a4c21" />
          </>
        );
      case 'AD':
        return (
          <>
            <rect width="12" height="24" fill="#10069f" />
            <rect x="12" width="12" height="24" fill="#fedd00" />
            <rect x="24" width="12" height="24" fill="#d50032" />
            <rect x="15.5" y="9" width="5" height="6" rx="1.2" fill="#b86a24" />
          </>
        );
      case 'VA':
        return (
          <>
            <rect width="18" height="24" fill="#ffe000" />
            <rect x="18" width="18" height="24" fill="#ffffff" />
            <path d="M24 10 L30 16 M30 10 L24 16" stroke="#c79e2a" strokeWidth="1.5" />
            <circle cx="27" cy="9" r="2.2" fill="#d4af37" />
          </>
        );
      case 'SM':
        return (
          <>
            <rect width="36" height="12" fill="#ffffff" />
            <rect y="12" width="36" height="12" fill="#5eb6e4" />
            <circle cx="18" cy="12" r="4" fill="#c9a53a" stroke="#634c14" strokeWidth="0.8" />
          </>
        );
      case 'LI':
        return (
          <>
            <rect width="36" height="12" fill="#002b7f" />
            <rect y="12" width="36" height="12" fill="#ce1126" />
            <circle cx="7" cy="6" r="2.3" fill="#ffd700" />
          </>
        );
      case 'MT':
        return (
          <>
            <rect width="18" height="24" fill="#ffffff" />
            <rect x="18" width="18" height="24" fill="#cf142b" />
            <path d="M5 3 v4 M3 5 h4" stroke="#9aa3ad" strokeWidth="1.4" />
          </>
        );
      case 'LU':
        return (
          <>
            <rect width="36" height="8" fill="#ed2939" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#00a1de" />
          </>
        );
      case 'NL':
        return (
          <>
            <rect width="36" height="8" fill="#ae1c28" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#21468b" />
          </>
        );
      case 'RU':
        return (
          <>
            <rect width="36" height="8" fill="#ffffff" />
            <rect y="8" width="36" height="8" fill="#0039a6" />
            <rect y="16" width="36" height="8" fill="#d52b1e" />
          </>
        );
      case 'EE':
        return (
          <>
            <rect width="36" height="8" fill="#0072ce" />
            <rect y="8" width="36" height="8" fill="#111111" />
            <rect y="16" width="36" height="8" fill="#ffffff" />
          </>
        );
      case 'LT':
        return (
          <>
            <rect width="36" height="8" fill="#fdb913" />
            <rect y="8" width="36" height="8" fill="#006a44" />
            <rect y="16" width="36" height="8" fill="#c1272d" />
          </>
        );
      case 'LV':
        return (
          <>
            <rect width="36" height="24" fill="#9e3039" />
            <rect y="9.5" width="36" height="5" fill="#ffffff" />
          </>
        );
      case 'AT':
        return (
          <>
            <rect width="36" height="8" fill="#ed2939" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#ed2939" />
          </>
        );
      case 'HU':
        return (
          <>
            <rect width="36" height="8" fill="#ce2939" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#477050" />
          </>
        );
      case 'BG':
        return (
          <>
            <rect width="36" height="8" fill="#ffffff" />
            <rect y="8" width="36" height="8" fill="#00966e" />
            <rect y="16" width="36" height="8" fill="#d62612" />
          </>
        );
      case 'ES':
        return (
          <>
            <rect width="36" height="6" fill="#aa151b" />
            <rect y="6" width="36" height="12" fill="#f1bf00" />
            <rect y="18" width="36" height="6" fill="#aa151b" />
            <rect x="8" y="9" width="4" height="6" rx="1" fill="#ad1519" />
          </>
        );
      case 'PT':
        return (
          <>
            <rect width="14" height="24" fill="#006600" />
            <rect x="14" width="22" height="24" fill="#ff0000" />
            <circle cx="14" cy="12" r="4.2" fill="#ffcc00" stroke="#a60000" strokeWidth="1" />
          </>
        );
      case 'CH':
        return (
          <>
            <rect width="36" height="24" fill="#d52b1e" />
            <rect x="15" y="5" width="6" height="14" fill="#ffffff" />
            <rect x="11" y="9" width="14" height="6" fill="#ffffff" />
          </>
        );
      case 'CZ':
        return (
          <>
            <rect width="36" height="12" fill="#ffffff" />
            <rect y="12" width="36" height="12" fill="#d7141a" />
            <polygon points="0,0 18,12 0,24" fill="#11457e" />
          </>
        );
      case 'SK':
        return (
          <>
            <rect width="36" height="8" fill="#ffffff" />
            <rect y="8" width="36" height="8" fill="#0b4ea2" />
            <rect y="16" width="36" height="8" fill="#ee1c25" />
            <rect x="7" y="7" width="6" height="9" rx="2" fill="#ee1c25" stroke="#ffffff" strokeWidth="1" />
          </>
        );
      case 'SE':
        return (
          <>
            <rect width="36" height="24" fill="#006aa7" />
            <rect x="11" width="5" height="24" fill="#fecc00" />
            <rect y="9.5" width="36" height="5" fill="#fecc00" />
          </>
        );
      case 'FI':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <rect x="11" width="5" height="24" fill="#003580" />
            <rect y="9.5" width="36" height="5" fill="#003580" />
          </>
        );
      case 'DK':
        return (
          <>
            <rect width="36" height="24" fill="#c60c30" />
            <rect x="11" width="4.5" height="24" fill="#ffffff" />
            <rect y="9.75" width="36" height="4.5" fill="#ffffff" />
          </>
        );
      case 'NO':
        return (
          <>
            <rect width="36" height="24" fill="#ba0c2f" />
            <rect x="10" width="6.5" height="24" fill="#ffffff" />
            <rect y="8.75" width="36" height="6.5" fill="#ffffff" />
            <rect x="11.5" width="3.5" height="24" fill="#00205b" />
            <rect y="10.25" width="36" height="3.5" fill="#00205b" />
          </>
        );
      case 'IS':
        return (
          <>
            <rect width="36" height="24" fill="#02529c" />
            <rect x="10" width="6.5" height="24" fill="#ffffff" />
            <rect y="8.75" width="36" height="6.5" fill="#ffffff" />
            <rect x="11.5" width="3.5" height="24" fill="#dc1e35" />
            <rect y="10.25" width="36" height="3.5" fill="#dc1e35" />
          </>
        );
      case 'GR':
        return (
          <>
            <rect width="36" height="24" fill="#0d5eaf" />
            {[2.7, 8, 13.3, 18.6].map((y) => (
              <rect key={y} y={y} width="36" height="2.6" fill="#ffffff" />
            ))}
            <rect width="14" height="13.3" fill="#0d5eaf" />
            <rect x="5.5" width="3" height="13.3" fill="#ffffff" />
            <rect y="5.1" width="14" height="3" fill="#ffffff" />
          </>
        );
      case 'GB':
        return (
          <>
            <rect width="36" height="24" fill="#012169" />
            <path d="M0 0 L36 24 M36 0 L0 24" stroke="#ffffff" strokeWidth="4.6" />
            <path d="M0 0 L36 24 M36 0 L0 24" stroke="#c8102e" strokeWidth="2.2" />
            <rect x="14.5" width="7" height="24" fill="#ffffff" />
            <rect y="8.5" width="36" height="7" fill="#ffffff" />
            <rect x="16" width="4" height="24" fill="#c8102e" />
            <rect y="10" width="36" height="4" fill="#c8102e" />
          </>
        );
      case 'AL':
        return (
          <>
            <rect width="36" height="24" fill="#e41e20" />
            <path
              d="M18 6 L14 10 L11 9 L14 13 L13 18 L18 15 L23 18 L22 13 L25 9 L22 10 Z"
              fill="#111111"
            />
          </>
        );
      case 'TR':
        return (
          <>
            <rect width="36" height="24" fill="#e30a17" />
            <circle cx="15" cy="12" r="5.5" fill="#ffffff" />
            <circle cx="16.5" cy="12" r="4.4" fill="#e30a17" />
            <circle cx="22.2" cy="12" r="1.7" fill="#ffffff" />
          </>
        );
      case 'RS':
        return (
          <>
            <rect width="36" height="8" fill="#c6363c" />
            <rect y="8" width="36" height="8" fill="#0c4076" />
            <rect y="16" width="36" height="8" fill="#ffffff" />
            <rect x="8" y="8" width="5" height="7" rx="1.5" fill="#c6363c" stroke="#e3c456" strokeWidth="0.9" />
          </>
        );
      case 'HR':
        return (
          <>
            <rect width="36" height="8" fill="#ff0000" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#171796" />
            <rect x="15" y="7" width="6" height="7" rx="1" fill="#ff0000" stroke="#ffffff" strokeWidth="0.8" />
          </>
        );
      case 'SI':
        return (
          <>
            <rect width="36" height="8" fill="#ffffff" />
            <rect y="8" width="36" height="8" fill="#005ce6" />
            <rect y="16" width="36" height="8" fill="#ed1c24" />
          </>
        );
      case 'BA':
        return (
          <>
            <rect width="36" height="24" fill="#002395" />
            <polygon points="10,0 30,0 30,24" fill="#fecb00" />
          </>
        );
      case 'ME':
        return (
          <>
            <rect width="36" height="24" fill="#c40308" stroke="#d4af37" strokeWidth="2.4" />
            <circle cx="18" cy="12" r="4" fill="#d4af37" />
          </>
        );
      case 'MK':
        return (
          <>
            <rect width="36" height="24" fill="#d20000" />
            <path d="M0 0 L36 24 M36 0 L0 24 M18 0 L18 24 M0 12 L36 12" stroke="#ffe600" strokeWidth="2.2" />
            <circle cx="18" cy="12" r="4.2" fill="#ffe600" stroke="#d20000" strokeWidth="1.2" />
          </>
        );
      case 'BY':
        return (
          <>
            <rect width="36" height="16" fill="#c8313e" />
            <rect y="16" width="36" height="8" fill="#4aa657" />
            <rect width="5" height="24" fill="#ffffff" />
            <path d="M2.5 2 L4.5 6 L2.5 10 L0.5 6 Z M2.5 14 L4.5 18 L2.5 22 L0.5 18 Z" fill="#c8313e" />
          </>
        );
      case 'CY':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <ellipse cx="18" cy="11" rx="7" ry="4" fill="#d57800" />
            <path d="M12 18 Q18 15 24 18" stroke="#4e5b31" strokeWidth="1.6" fill="none" />
          </>
        );
      case 'US':
        return (
          <>
            <rect width="36" height="24" fill="#b22234" />
            {[3, 7, 11, 15, 19].map((y) => (
              <rect key={y} y={y} width="36" height="2" fill="#ffffff" />
            ))}
            <rect width="16" height="13" fill="#3c3b6e" />
            <circle cx="4" cy="4" r="1" fill="#ffffff" />
            <circle cx="8" cy="4" r="1" fill="#ffffff" />
            <circle cx="12" cy="4" r="1" fill="#ffffff" />
            <circle cx="6" cy="8.5" r="1" fill="#ffffff" />
            <circle cx="10" cy="8.5" r="1" fill="#ffffff" />
          </>
        );
      case 'CA':
        return (
          <>
            <rect width="9" height="24" fill="#ff0000" />
            <rect x="9" width="18" height="24" fill="#ffffff" />
            <rect x="27" width="9" height="24" fill="#ff0000" />
            <polygon points="18,6 20,12 23,11 20,15 18,18 16,15 13,11 16,12" fill="#ff0000" />
          </>
        );
      case 'MX':
        return (
          <>
            <rect width="12" height="24" fill="#006847" />
            <rect x="12" width="12" height="24" fill="#ffffff" />
            <rect x="24" width="12" height="24" fill="#ce1126" />
            <circle cx="18" cy="12" r="2.6" fill="#8b5a2b" />
          </>
        );
      case 'CN':
        return (
          <>
            <rect width="36" height="24" fill="#de2910" />
            <circle cx="8" cy="7.5" r="3" fill="#ffde00" />
            <circle cx="13.5" cy="4.2" r="0.9" fill="#ffde00" />
            <circle cx="15" cy="7" r="0.9" fill="#ffde00" />
            <circle cx="14.5" cy="10" r="0.9" fill="#ffde00" />
            <circle cx="12.5" cy="12" r="0.9" fill="#ffde00" />
          </>
        );
      case 'JP':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <circle cx="18" cy="12" r="6" fill="#bc002d" />
          </>
        );
      case 'KR':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <circle cx="18" cy="12" r="5" fill="#cd2e3a" />
            <path d="M13 12 A5 5 0 0 0 23 12 Z" fill="#0047a0" />
          </>
        );
      case 'IN':
        return (
          <>
            <rect width="36" height="8" fill="#ff9933" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#138808" />
            <circle cx="18" cy="12" r="2.6" fill="none" stroke="#000080" strokeWidth="1" />
          </>
        );
      case 'BR':
        return (
          <>
            <rect width="36" height="24" fill="#009c3b" />
            <polygon points="18,3 32,12 18,21 4,12" fill="#ffdf00" />
            <circle cx="18" cy="12" r="4.5" fill="#002776" />
          </>
        );
      case 'AR':
        return (
          <>
            <rect width="36" height="8" fill="#74acdf" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#74acdf" />
            <circle cx="18" cy="12" r="2.5" fill="#f6b40e" />
          </>
        );
      case 'AU':
      case 'NZ':
        return (
          <>
            <rect width="36" height="24" fill="#00008b" />
            <rect width="16" height="12" fill="#012169" />
            <path d="M0 0 L16 12 M16 0 L0 12" stroke="#ffffff" strokeWidth="2.4" />
            <path d="M0 0 L16 12 M16 0 L0 12" stroke="#c8102e" strokeWidth="1.2" />
            <rect x="6.5" width="3" height="12" fill="#ffffff" />
            <rect y="4.5" width="16" height="3" fill="#ffffff" />
            <circle cx="26" cy="7" r="1.4" fill={c === 'NZ' ? '#ff0000' : '#ffffff'} />
            <circle cx="29" cy="13" r="1.4" fill={c === 'NZ' ? '#ff0000' : '#ffffff'} />
            <circle cx="25" cy="17" r="1.4" fill={c === 'NZ' ? '#ff0000' : '#ffffff'} />
          </>
        );
      case 'IL':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <rect y="3" width="36" height="3" fill="#0038b8" />
            <rect y="18" width="36" height="3" fill="#0038b8" />
            <polygon points="18,7 22,14 14,14" fill="none" stroke="#0038b8" strokeWidth="1.1" />
            <polygon points="18,17 22,10 14,10" fill="none" stroke="#0038b8" strokeWidth="1.1" />
          </>
        );
      case 'SG':
        return (
          <>
            <rect width="36" height="12" fill="#ef3340" />
            <rect y="12" width="36" height="12" fill="#ffffff" />
            <circle cx="8" cy="6" r="3.4" fill="#ffffff" />
            <circle cx="9.2" cy="6" r="2.8" fill="#ef3340" />
          </>
        );
      case 'EG':
        return (
          <>
            <rect width="36" height="8" fill="#ce1126" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#111111" />
            <circle cx="18" cy="12" r="2" fill="#c09300" />
          </>
        );
      case 'SA':
        return (
          <>
            <rect width="36" height="24" fill="#006c35" />
            <rect x="8" y="15" width="20" height="2" rx="1" fill="#ffffff" />
            <rect x="10" y="9" width="16" height="3" rx="1" fill="#ffffff" opacity="0.85" />
          </>
        );
      case 'IR':
        return (
          <>
            <rect width="36" height="8" fill="#239f40" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#da0000" />
          </>
        );
      case 'KZ':
        return (
          <>
            <rect width="36" height="24" fill="#00afca" />
            <circle cx="18" cy="12" r="4.5" fill="#fec50c" />
          </>
        );
      case 'GE':
        return (
          <>
            <rect width="36" height="24" fill="#ffffff" />
            <rect x="15.5" width="5" height="24" fill="#ff0000" />
            <rect y="9.5" width="36" height="5" fill="#ff0000" />
          </>
        );
      case 'AM':
        return (
          <>
            <rect width="36" height="8" fill="#d90012" />
            <rect y="8" width="36" height="8" fill="#0033a0" />
            <rect y="16" width="36" height="8" fill="#f2a800" />
          </>
        );
      case 'AZ':
        return (
          <>
            <rect width="36" height="8" fill="#00b5e2" />
            <rect y="8" width="36" height="8" fill="#ef3340" />
            <rect y="16" width="36" height="8" fill="#509e2f" />
            <circle cx="17" cy="12" r="2.2" fill="#ffffff" />
          </>
        );
      case 'QA':
        return (
          <>
            <rect width="36" height="24" fill="#8d1b3d" />
            <polygon points="0,0 11,0 14,3 11,6 14,9 11,12 14,15 11,18 14,21 11,24 0,24" fill="#ffffff" />
          </>
        );
      case 'BH':
        return (
          <>
            <rect width="36" height="24" fill="#ce1126" />
            <polygon points="0,0 10,0 14,3 10,6 14,9 10,12 14,15 10,18 14,21 10,24 0,24" fill="#ffffff" />
          </>
        );
      case 'KW':
        return (
          <>
            <rect width="36" height="8" fill="#007a3d" />
            <rect y="8" width="36" height="8" fill="#ffffff" />
            <rect y="16" width="36" height="8" fill="#ce1126" />
            <polygon points="0,0 10,8 10,16 0,24" fill="#111111" />
          </>
        );
      default: {
        const extra = renderExtraFlag(c);
        if (extra) return extra;
        // Tasteful heraldic emblem fallback derived from the nation's map color & ISO code
        return (
          <>
            <rect width="36" height="24" fill={fallbackColor} />
            <rect width="36" height="12" fill="#ffffff" fillOpacity="0.14" />
            <text
              x="18"
              y="15.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {c.slice(0, 2)}
            </text>
          </>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 36 24"
      aria-hidden="true"
      className={`shrink-0 overflow-hidden rounded-[6px] border border-[#0f161f]/90 shadow-[0_2px_4px_rgba(0,0,0,0.45)] ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {renderSvgContent()}
      {isFreeState && (
        <g>
          <rect
            x="22"
            y="1"
            width="13"
            height="12.5"
            rx="2.6"
            fill="#144d9e"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          <text
            x="28.5"
            y="10.7"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="Manrope, system-ui, sans-serif"
          >
            В
          </text>
        </g>
      )}
    </svg>
  );
}
