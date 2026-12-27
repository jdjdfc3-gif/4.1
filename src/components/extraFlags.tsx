import type { ReactNode } from 'react';

const H = (c1: string, c2: string, c3?: string, emblem?: ReactNode) => (
  <>
    {c3 ? (
      <>
        <rect width="36" height="8" fill={c1} />
        <rect y="8" width="36" height="8" fill={c2} />
        <rect y="16" width="36" height="8" fill={c3} />
      </>
    ) : (
      <>
        <rect width="36" height="12" fill={c1} />
        <rect y="12" width="36" height="12" fill={c2} />
      </>
    )}
    {emblem}
  </>
);

const V = (c1: string, c2: string, c3: string, emblem?: ReactNode) => (
  <>
    <rect width="12" height="24" fill={c1} />
    <rect x="12" width="12" height="24" fill={c2} />
    <rect x="24" width="12" height="24" fill={c3} />
    {emblem}
  </>
);

const TRI = (bg1: string, bg2: string, bg3: string | null, tri: string, emblem?: ReactNode) => (
  <>
    {bg3 ? (
      <>
        <rect width="36" height="8" fill={bg1} />
        <rect y="8" width="36" height="8" fill={bg2} />
        <rect y="16" width="36" height="8" fill={bg3} />
      </>
    ) : (
      <>
        <rect width="36" height="12" fill={bg1} />
        <rect y="12" width="36" height="12" fill={bg2} />
      </>
    )}
    <polygon points="0,0 16,12 0,24" fill={tri} />
    {emblem}
  </>
);

const STAR = (cx: number, cy: number, r: number, fill: string) => (
  <polygon
    points={Array.from({ length: 10 }, (_, i) => {
      const rad = i % 2 === 0 ? r : r * 0.42;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
    }).join(' ')}
    fill={fill}
  />
);

/**
 * Extended offline inline SVG flag collection covering 120+ nations worldwide
 * (Africa, Asia, Middle East, Americas, Oceania, Central Asia, Greenland, etc.).
 */
export function renderExtraFlag(code: string): ReactNode | null {
  switch (code) {
    // High-visibility sovereign nations
    case 'KP':
      return (
        <>
          <rect width="36" height="4" fill="#024fa2" />
          <rect y="4" width="36" height="1.5" fill="#ffffff" />
          <rect y="5.5" width="36" height="13" fill="#ed1c27" />
          <rect y="18.5" width="36" height="1.5" fill="#ffffff" />
          <rect y="20" width="36" height="4" fill="#024fa2" />
          <circle cx="13" cy="12" r="4.6" fill="#ffffff" />
          {STAR(13, 12, 3.6, '#ed1c27')}
        </>
      );
    case 'CU':
      return (
        <>
          <rect width="36" height="4.8" fill="#002a8f" />
          <rect y="4.8" width="36" height="4.8" fill="#ffffff" />
          <rect y="9.6" width="36" height="4.8" fill="#002a8f" />
          <rect y="14.4" width="36" height="4.8" fill="#ffffff" />
          <rect y="19.2" width="36" height="4.8" fill="#002a8f" />
          <polygon points="0,0 16,12 0,24" fill="#cf142b" />
          {STAR(5.2, 12, 2.8, '#ffffff')}
        </>
      );
    case 'TN':
      return (
        <>
          <rect width="36" height="24" fill="#e70013" />
          <circle cx="18" cy="12" r="6.2" fill="#ffffff" />
          <circle cx="18.8" cy="12" r="4.4" fill="#e70013" />
          <circle cx="20.2" cy="12" r="3.6" fill="#ffffff" />
          {STAR(20.6, 12, 1.9, '#e70013')}
        </>
      );
    case 'BD':
      return (
        <>
          <rect width="36" height="24" fill="#006a4e" />
          <circle cx="15.5" cy="12" r="6.4" fill="#f42a41" />
        </>
      );
    case 'TW':
      return (
        <>
          <rect width="36" height="24" fill="#fe0000" />
          <rect width="18" height="12" fill="#000095" />
          <circle cx="9" cy="6" r="3.2" fill="#ffffff" />
        </>
      );
    case 'TT':
      return (
        <>
          <rect width="36" height="24" fill="#ce1126" />
          <polygon points="0,0 9,0 36,24 27,24" fill="#ffffff" />
          <polygon points="2.2,0 6.8,0 33.8,24 29.2,24" fill="#111111" />
        </>
      );

    // Arctic / Europe extras
    case 'GL':
      return (
        <>
          <rect width="36" height="12" fill="#ffffff" />
          <rect y="12" width="36" height="12" fill="#d00c33" />
          <path d="M7,12 A6,6 0 0,1 19,12 Z" fill="#d00c33" />
          <path d="M7,12 A6,6 0 0,0 19,12 Z" fill="#ffffff" />
        </>
      );
    case 'KO':
    case 'XK':
      return (
        <>
          <rect width="36" height="24" fill="#244aa5" />
          <path d="M15,9 L20,11 L21,16 L16,18 L14,13 Z" fill="#d0a650" />
          <circle cx="13" cy="5.5" r="0.9" fill="#ffffff" />
          <circle cx="15.5" cy="4.6" r="0.9" fill="#ffffff" />
          <circle cx="18" cy="4.3" r="0.9" fill="#ffffff" />
          <circle cx="20.5" cy="4.6" r="0.9" fill="#ffffff" />
          <circle cx="23" cy="5.5" r="0.9" fill="#ffffff" />
        </>
      );
    case 'FA':
      return (
        <>
          <rect width="36" height="24" fill="#ffffff" />
          <rect x="11" width="6" height="24" fill="#005eb8" />
          <rect y="9" width="36" height="6" fill="#005eb8" />
          <rect x="12.5" width="3" height="24" fill="#ed2939" />
          <rect y="10.5" width="36" height="3" fill="#ed2939" />
        </>
      );

    // Central Asia & Middle East
    case 'TM':
      return (
        <>
          <rect width="36" height="24" fill="#28ae60" />
          <rect x="5" width="6.5" height="24" fill="#d22630" />
          <rect x="6.5" y="3" width="3.5" height="3.5" rx="0.8" fill="#f7d117" />
          <rect x="6.5" y="9" width="3.5" height="3.5" rx="0.8" fill="#ffffff" />
          <rect x="6.5" y="15" width="3.5" height="3.5" rx="0.8" fill="#f7d117" />
          <circle cx="17" cy="7" r="3" fill="#ffffff" />
          <circle cx="18.2" cy="7" r="2.6" fill="#28ae60" />
          <circle cx="22.5" cy="5" r="0.8" fill="#ffffff" />
          <circle cx="22.5" cy="8" r="0.8" fill="#ffffff" />
          <circle cx="20.5" cy="9.5" r="0.8" fill="#ffffff" />
        </>
      );
    case 'UZ':
      return (
        <>
          <rect width="36" height="7.5" fill="#0099b5" />
          <rect y="7.5" width="36" height="1" fill="#ce1126" />
          <rect y="8.5" width="36" height="7" fill="#ffffff" />
          <rect y="15.5" width="36" height="1" fill="#ce1126" />
          <rect y="16.5" width="36" height="7.5" fill="#1eb53a" />
          <circle cx="6" cy="3.8" r="2.2" fill="#ffffff" />
          <circle cx="7" cy="3.8" r="1.9" fill="#0099b5" />
        </>
      );
    case 'KG':
      return (
        <>
          <rect width="36" height="24" fill="#e8112d" />
          <circle cx="18" cy="12" r="5" fill="#ffef00" />
          <circle cx="18" cy="12" r="3.2" fill="#e8112d" />
          <path d="M15.8,10.2 L20.2,13.8 M20.2,10.2 L15.8,13.8" stroke="#ffef00" strokeWidth="1" />
        </>
      );
    case 'TJ':
      return H('#cc0000', '#ffffff', '#006600', <circle cx="18" cy="12" r="2.4" fill="#f8c300" />);
    case 'AF':
      return V('#111111', '#bf0000', '#009900', <circle cx="18" cy="12" r="3.4" fill="#ffffff" />);
    case 'PK':
      return (
        <>
          <rect width="9" height="24" fill="#ffffff" />
          <rect x="9" width="27" height="24" fill="#01411c" />
          <circle cx="22.5" cy="12" r="5.2" fill="#ffffff" />
          <circle cx="24" cy="11" r="4.6" fill="#01411c" />
          {STAR(26, 9, 2.1, '#ffffff')}
        </>
      );
    case 'IQ':
      return H('#ce1126', '#ffffff', '#111111', <rect x="13" y="10.8" width="10" height="2.4" rx="0.8" fill="#007a3d" />);
    case 'SY':
      return H('#ce1126', '#ffffff', '#111111', <>{STAR(13, 12, 2.1, '#007a3d')}{STAR(23, 12, 2.1, '#007a3d')}</>);
    case 'JO':
      return TRI('#111111', '#ffffff', '#007a3d', '#ce1126', STAR(5.2, 12, 2, '#ffffff'));
    case 'PS':
      return TRI('#111111', '#ffffff', '#007a3d', '#ce1126');
    case 'LB':
      return (
        <>
          <rect width="36" height="6" fill="#ed1c24" />
          <rect y="6" width="36" height="12" fill="#ffffff" />
          <rect y="18" width="36" height="6" fill="#ed1c24" />
          <polygon points="18,7 13,15.5 23,15.5" fill="#00a651" />
          <rect x="17" y="15" width="2" height="2" fill="#00a651" />
        </>
      );
    case 'YE':
      return H('#ce1126', '#ffffff', '#111111');
    case 'OM':
      return (
        <>
          <rect width="36" height="8" fill="#ffffff" />
          <rect y="8" width="36" height="8" fill="#db161b" />
          <rect y="16" width="36" height="8" fill="#008000" />
          <rect width="10" height="24" fill="#db161b" />
          <circle cx="5" cy="5.5" r="2.2" fill="#ffffff" />
        </>
      );
    case 'AE':
      return (
        <>
          <rect width="36" height="8" fill="#00732f" />
          <rect y="8" width="36" height="8" fill="#ffffff" />
          <rect y="16" width="36" height="8" fill="#111111" />
          <rect width="9" height="24" fill="#ff0000" />
        </>
      );

    // East, South & SE Asia + Oceania
    case 'MN':
      return (
        <>
          <rect width="12" height="24" fill="#c4272f" />
          <rect x="12" width="12" height="24" fill="#015197" />
          <rect x="24" width="12" height="24" fill="#c4272f" />
          <rect x="4.5" y="6" width="3" height="12" fill="#f9cf02" />
          <circle cx="6" cy="5" r="2" fill="#f9cf02" />
        </>
      );
    case 'ID':
      return H('#ce1126', '#ffffff');
    case 'TH':
      return (
        <>
          <rect width="36" height="4" fill="#a51931" />
          <rect y="4" width="36" height="4" fill="#f4f5f8" />
          <rect y="8" width="36" height="8" fill="#2d2a4a" />
          <rect y="16" width="36" height="4" fill="#f4f5f8" />
          <rect y="20" width="36" height="4" fill="#a51931" />
        </>
      );
    case 'VN':
      return (
        <>
          <rect width="36" height="24" fill="#da251d" />
          {STAR(18, 12, 6.2, '#ffff00')}
        </>
      );
    case 'MM':
      return H('#fecb00', '#34b233', '#ea2839', STAR(18, 12, 6, '#ffffff'));
    case 'LA':
      return (
        <>
          <rect width="36" height="6" fill="#ce1126" />
          <rect y="6" width="36" height="12" fill="#002868" />
          <rect y="18" width="36" height="6" fill="#ce1126" />
          <circle cx="18" cy="12" r="4.5" fill="#ffffff" />
        </>
      );
    case 'KH':
      return (
        <>
          <rect width="36" height="6" fill="#032ea1" />
          <rect y="6" width="36" height="12" fill="#e00025" />
          <rect y="18" width="36" height="6" fill="#032ea1" />
          <rect x="12" y="11" width="12" height="5" fill="#ffffff" />
          <rect x="16.5" y="8" width="3" height="4" fill="#ffffff" />
        </>
      );
    case 'MY':
      return (
        <>
          <rect width="36" height="24" fill="#cc0001" />
          <rect y="3" width="36" height="3" fill="#ffffff" />
          <rect y="9" width="36" height="3" fill="#ffffff" />
          <rect y="15" width="36" height="3" fill="#ffffff" />
          <rect y="21" width="36" height="3" fill="#ffffff" />
          <rect width="18" height="12" fill="#010066" />
          <circle cx="7.5" cy="6" r="3.4" fill="#ffcc00" />
          <circle cx="8.7" cy="6" r="2.8" fill="#010066" />
          {STAR(12.2, 6, 2.2, '#ffcc00')}
        </>
      );
    case 'PH':
      return TRI('#0038a8', '#ce1126', null, '#ffffff', STAR(6, 12, 3, '#fcd116'));
    case 'NP':
      return (
        <>
          <rect width="36" height="24" fill="#0b1520" />
          <polygon points="4,2 22,12 10,12 24,22 4,22" fill="#dc143c" stroke="#003893" strokeWidth="1.8" />
          <circle cx="9.5" cy="9" r="1.8" fill="#ffffff" />
          <circle cx="10.5" cy="17.5" r="2.3" fill="#ffffff" />
        </>
      );
    case 'BT':
      return (
        <>
          <polygon points="0,0 36,0 0,24" fill="#ffcc33" />
          <polygon points="36,0 36,24 0,24" fill="#ff4e12" />
          <circle cx="18" cy="12" r="4" fill="#ffffff" />
        </>
      );
    case 'LK':
      return (
        <>
          <rect width="36" height="24" fill="#ffbe29" />
          <rect x="2" y="2" width="5" height="20" fill="#00534e" />
          <rect x="7" y="2" width="5" height="20" fill="#eb7400" />
          <rect x="14" y="2" width="20" height="20" fill="#8d153a" />
          <rect x="20" y="8" width="8" height="7" rx="1" fill="#ffbe29" />
        </>
      );
    case 'BN':
      return (
        <>
          <rect width="36" height="24" fill="#f7e017" />
          <polygon points="0,4 36,16 36,20 0,8" fill="#ffffff" />
          <polygon points="0,8 36,20 36,24 0,12" fill="#111111" />
          <circle cx="18" cy="12" r="3.4" fill="#cf1126" />
        </>
      );
    case 'TL':
      return (
        <>
          <rect width="36" height="24" fill="#dc241f" />
          <polygon points="0,0 20,12 0,24" fill="#ffc726" />
          <polygon points="0,0 13,12 0,24" fill="#111111" />
          {STAR(4.8, 12, 2.6, '#ffffff')}
        </>
      );
    case 'PG':
      return (
        <>
          <polygon points="0,0 36,0 36,24" fill="#ce1126" />
          <polygon points="0,0 36,24 0,24" fill="#111111" />
          {STAR(26, 7, 3.2, '#fcd116')}
          <circle cx="9" cy="15" r="1.2" fill="#ffffff" />
          <circle cx="12" cy="18" r="1" fill="#ffffff" />
          <circle cx="6.5" cy="18" r="1" fill="#ffffff" />
          <circle cx="9" cy="20.5" r="1.1" fill="#ffffff" />
        </>
      );
    case 'HO':
      return (
        <>
          <rect width="36" height="24" fill="#de2910" />
          <circle cx="18" cy="12" r="4.8" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="3 1.8" />
        </>
      );

    // Africa
    case 'DZ':
      return (
        <>
          <rect width="18" height="24" fill="#006633" />
          <rect x="18" width="18" height="24" fill="#ffffff" />
          <circle cx="18" cy="12" r="5.5" fill="#d21034" />
          <circle cx="19.6" cy="12" r="4.4" fill="#ffffff" />
          {STAR(20.6, 12, 2.2, '#d21034')}
        </>
      );
    case 'MA':
      return (
        <>
          <rect width="36" height="24" fill="#c1272d" />
          {STAR(18, 12, 5.2, '#006233')}
        </>
      );
    case 'LY':
      return (
        <>
          <rect width="36" height="6" fill="#e70013" />
          <rect y="6" width="36" height="12" fill="#111111" />
          <rect y="18" width="36" height="6" fill="#239e46" />
          <circle cx="17.5" cy="12" r="3.2" fill="#ffffff" />
          <circle cx="18.6" cy="12" r="2.7" fill="#111111" />
          {STAR(21.2, 12, 1.4, '#ffffff')}
        </>
      );
    case 'SD':
      return TRI('#d21034', '#ffffff', '#111111', '#007229');
    case 'SS':
      return TRI('#111111', '#da121a', '#078930', '#0f47af', STAR(5.2, 12, 2.6, '#fcdd09'));
    case 'EH':
      return TRI('#111111', '#ffffff', '#007a3d', '#c4111b', <circle cx="18" cy="12" r="2.5" fill="#c4111b" />);
    case 'MR':
      return (
        <>
          <rect width="36" height="3.5" fill="#d01c1f" />
          <rect y="3.5" width="36" height="17" fill="#00a95c" />
          <rect y="20.5" width="36" height="3.5" fill="#d01c1f" />
          <circle cx="18" cy="12" r="4.8" fill="#ffd700" />
          <circle cx="18" cy="10.2" r="4.4" fill="#00a95c" />
          {STAR(18, 9.6, 1.9, '#ffd700')}
        </>
      );
    case 'ML':
      return V('#14b53a', '#fcd116', '#ce1126');
    case 'SN':
      return V('#00853f', '#fdef42', '#e31b23', STAR(18, 12, 2.7, '#00853f'));
    case 'GN':
      return V('#ce1126', '#fcd116', '#009460');
    case 'CI':
      return V('#f77f00', '#ffffff', '#009e60');
    case 'NG':
      return V('#008751', '#ffffff', '#008751');
    case 'GH':
      return H('#ce1126', '#fcd116', '#006b3f', STAR(18, 12, 3, '#111111'));
    case 'BF':
      return H('#ef2b2d', '#009e49', undefined, STAR(18, 12, 3.2, '#fcd116'));
    case 'NE':
      return H('#e05206', '#ffffff', '#0db02b', <circle cx="18" cy="12" r="2.8" fill="#e05206" />);
    case 'TD':
      return V('#002664', '#fecb00', '#c60c30');
    case 'CM':
      return V('#007a5e', '#ce1126', '#fcd116', STAR(18, 12, 2.8, '#fcd116'));
    case 'GA':
      return H('#009e60', '#fcd116', '#3a75c4');
    case 'CG':
      return (
        <>
          <polygon points="0,0 26,0 0,24" fill="#009543" />
          <polygon points="26,0 36,0 10,24 0,24" fill="#fbde4a" />
          <polygon points="36,0 36,24 10,24" fill="#dc241f" />
        </>
      );
    case 'CD':
      return (
        <>
          <rect width="36" height="24" fill="#007fff" />
          <polygon points="0,20 30,0 36,0 36,4 6,24 0,24" fill="#f7d618" />
          <polygon points="0,22 33,0 36,0 36,2 3,24 0,24" fill="#ce1021" />
          {STAR(6.5, 6.2, 3.2, '#f7d618')}
        </>
      );
    case 'CF':
      return (
        <>
          <rect width="36" height="6" fill="#003082" />
          <rect y="6" width="36" height="6" fill="#ffffff" />
          <rect y="12" width="36" height="6" fill="#289728" />
          <rect y="18" width="36" height="6" fill="#ffce00" />
          <rect x="15" width="6" height="24" fill="#d21034" />
          {STAR(5.5, 3, 2, '#ffce00')}
        </>
      );
    case 'GQ':
      return TRI('#3e9a00', '#ffffff', '#e32118', '#0073ce', <circle cx="19" cy="12" r="2.2" fill="#9c7a3c" />);
    case 'ET':
      return H('#078930', '#fcdd09', '#da121a', <circle cx="18" cy="12" r="4.6" fill="#0f47af" />);
    case 'ER':
      return (
        <>
          <polygon points="0,0 36,0 36,12" fill="#12ad2b" />
          <polygon points="0,24 36,24 36,12" fill="#4189dd" />
          <polygon points="0,0 36,12 0,24" fill="#ea0437" />
          <circle cx="8" cy="12" r="3.6" fill="#ffc726" />
        </>
      );
    case 'SO':
      return (
        <>
          <rect width="36" height="24" fill="#4189dd" />
          {STAR(18, 12, 5.4, '#ffffff')}
        </>
      );
    case 'DJ':
      return TRI('#6ab2e7', '#12ad2b', null, '#ffffff', STAR(6, 12, 2.8, '#d7141a'));
    case 'KE':
      return (
        <>
          <rect width="36" height="7" fill="#111111" />
          <rect y="7" width="36" height="1" fill="#ffffff" />
          <rect y="8" width="36" height="8" fill="#bb0000" />
          <rect y="16" width="36" height="1" fill="#ffffff" />
          <rect y="17" width="36" height="7" fill="#006600" />
          <ellipse cx="18" cy="12" rx="3.4" ry="6.2" fill="#bb0000" stroke="#ffffff" strokeWidth="1" />
        </>
      );
    case 'UG':
      return (
        <>
          <rect width="36" height="4" fill="#111111" />
          <rect y="4" width="36" height="4" fill="#fcdc04" />
          <rect y="8" width="36" height="4" fill="#d90000" />
          <rect y="12" width="36" height="4" fill="#111111" />
          <rect y="16" width="36" height="4" fill="#fcdc04" />
          <rect y="20" width="36" height="4" fill="#d90000" />
          <circle cx="18" cy="12" r="4" fill="#ffffff" />
        </>
      );
    case 'TZ':
      return (
        <>
          <polygon points="0,0 36,0 0,24" fill="#1eb53a" />
          <polygon points="36,0 36,24 0,24" fill="#00a3dd" />
          <polygon points="0,20 30,0 36,0 36,4 6,24 0,24" fill="#fcd116" />
          <polygon points="0,21.5 32,0 36,0 36,2.5 4,24 0,24" fill="#111111" />
        </>
      );
    case 'RW':
      return (
        <>
          <rect width="36" height="12" fill="#00a1de" />
          <rect y="12" width="36" height="6" fill="#fad201" />
          <rect y="18" width="36" height="6" fill="#20603d" />
          <circle cx="29" cy="6" r="2.8" fill="#e5be01" />
        </>
      );
    case 'BI':
      return (
        <>
          <rect width="36" height="24" fill="#1eb53a" />
          <polygon points="0,0 18,12 36,0" fill="#ce1126" />
          <polygon points="0,24 18,12 36,24" fill="#ce1126" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#ffffff" strokeWidth="2.8" />
          <circle cx="18" cy="12" r="5" fill="#ffffff" />
          <circle cx="18" cy="10" r="1.1" fill="#ce1126" />
          <circle cx="16.2" cy="13.2" r="1.1" fill="#ce1126" />
          <circle cx="19.8" cy="13.2" r="1.1" fill="#ce1126" />
        </>
      );
    case 'AO':
      return H('#cc092f', '#111111', undefined, <circle cx="18" cy="12" r="3.4" fill="none" stroke="#ffcb00" strokeWidth="1.4" />);
    case 'MZ':
      return TRI('#007168', '#111111', '#fce100', '#d21034', STAR(5.2, 12, 2.5, '#fce100'));
    case 'ZM':
      return (
        <>
          <rect width="36" height="24" fill="#198a00" />
          <rect x="24" y="10" width="4" height="14" fill="#de2010" />
          <rect x="28" y="10" width="4" height="14" fill="#111111" />
          <rect x="32" y="10" width="4" height="14" fill="#ef7d00" />
        </>
      );
    case 'ZW':
      return (
        <>
          <rect width="36" height="3.5" fill="#319208" />
          <rect y="3.5" width="36" height="3.5" fill="#ffd200" />
          <rect y="7" width="36" height="3.5" fill="#de2010" />
          <rect y="10.5" width="36" height="3" fill="#111111" />
          <rect y="13.5" width="36" height="3.5" fill="#de2010" />
          <rect y="17" width="36" height="3.5" fill="#ffd200" />
          <rect y="20.5" width="36" height="3.5" fill="#319208" />
          <polygon points="0,0 14,12 0,24" fill="#ffffff" stroke="#111111" strokeWidth="1" />
          {STAR(4.8, 12, 2.5, '#de2010')}
        </>
      );
    case 'MW':
      return H('#111111', '#ce1126', '#339e35', <path d="M13,8 A5,5 0 0,1 23,8 Z" fill="#ce1126" />);
    case 'NA':
      return (
        <>
          <polygon points="0,0 36,0 0,24" fill="#003580" />
          <polygon points="36,0 36,24 0,24" fill="#009543" />
          <polygon points="0,20 30,0 36,0 36,4 6,24 0,24" fill="#ffffff" />
          <polygon points="0,21.5 32,0 36,0 36,2.5 4,24 0,24" fill="#d21034" />
          <circle cx="6.5" cy="5.8" r="2.6" fill="#ffce00" />
        </>
      );
    case 'BW':
      return (
        <>
          <rect width="36" height="9" fill="#6da9d2" />
          <rect y="9" width="36" height="6" fill="#ffffff" />
          <rect y="10.2" width="36" height="3.6" fill="#111111" />
          <rect y="15" width="36" height="9" fill="#6da9d2" />
        </>
      );
    case 'ZA':
      return (
        <>
          <rect width="36" height="12" fill="#e03c31" />
          <rect y="12" width="36" height="12" fill="#001489" />
          <polygon points="0,0 16,12 0,24" fill="#111111" stroke="#ffb81c" strokeWidth="1.6" />
          <path d="M0,2 L14,12 L36,12 M0,22 L14,12" fill="none" stroke="#ffffff" strokeWidth="6" />
          <path d="M0,2 L14,12 L36,12 M0,22 L14,12" fill="none" stroke="#007749" strokeWidth="3.8" />
        </>
      );
    case 'LS':
      return H('#00209f', '#ffffff', '#009543', <circle cx="18" cy="12" r="2.4" fill="#111111" />);
    case 'SZ':
      return (
        <>
          <rect width="36" height="4.5" fill="#3e5eb9" />
          <rect y="4.5" width="36" height="1.5" fill="#ffd900" />
          <rect y="6" width="36" height="12" fill="#b10c0c" />
          <rect y="18" width="36" height="1.5" fill="#ffd900" />
          <rect y="19.5" width="36" height="4.5" fill="#3e5eb9" />
          <ellipse cx="18" cy="12" rx="5.5" ry="3" fill="#111111" stroke="#ffffff" strokeWidth="0.9" />
        </>
      );
    case 'MG':
      return (
        <>
          <rect width="12" height="24" fill="#ffffff" />
          <rect x="12" width="24" height="12" fill="#fc3d32" />
          <rect x="12" y="12" width="24" height="12" fill="#007e3a" />
        </>
      );
    case 'BJ':
      return (
        <>
          <rect width="14" height="24" fill="#008751" />
          <rect x="14" width="22" height="12" fill="#fcd116" />
          <rect x="14" y="12" width="22" height="12" fill="#e8112d" />
        </>
      );
    case 'TG':
      return (
        <>
          <rect width="36" height="24" fill="#006a4e" />
          <rect y="4.8" width="36" height="4.8" fill="#ffce00" />
          <rect y="14.4" width="36" height="4.8" fill="#ffce00" />
          <rect width="14" height="14.4" fill="#d21034" />
          {STAR(7, 7.2, 3.2, '#ffffff')}
        </>
      );
    case 'SL':
      return H('#1eb53a', '#ffffff', '#0072c6');
    case 'LR':
      return (
        <>
          <rect width="36" height="24" fill="#bf0a30" />
          <rect y="3.5" width="36" height="3" fill="#ffffff" />
          <rect y="9.5" width="36" height="3" fill="#ffffff" />
          <rect y="15.5" width="36" height="3" fill="#ffffff" />
          <rect width="13" height="12" fill="#002868" />
          {STAR(6.5, 6, 3.2, '#ffffff')}
        </>
      );
    case 'GW':
      return (
        <>
          <rect width="12" height="24" fill="#ce1126" />
          <rect x="12" width="24" height="12" fill="#fcd116" />
          <rect x="12" y="12" width="24" height="12" fill="#009e49" />
          {STAR(6, 12, 3.2, '#111111')}
        </>
      );
    case 'GM':
      return (
        <>
          <rect width="36" height="8" fill="#ce1126" />
          <rect y="8" width="36" height="8" fill="#0c1c8c" stroke="#ffffff" strokeWidth="1.5" />
          <rect y="16" width="36" height="8" fill="#3a7728" />
        </>
      );

    // Americas & Caribbean
    case 'CO':
      return (
        <>
          <rect width="36" height="12" fill="#fcd116" />
          <rect y="12" width="36" height="6" fill="#003893" />
          <rect y="18" width="36" height="6" fill="#ce1126" />
        </>
      );
    case 'VE':
      return H('#ffcc00', '#00247d', '#cf142b', <circle cx="18" cy="12" r="2" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="1 1.3" />);
    case 'EC':
      return (
        <>
          <rect width="36" height="12" fill="#ffd100" />
          <rect y="12" width="36" height="6" fill="#034ea2" />
          <rect y="18" width="36" height="6" fill="#ed1c24" />
          <circle cx="18" cy="12" r="2.6" fill="#9c7a3c" />
        </>
      );
    case 'PE':
      return V('#d91023', '#ffffff', '#d91023');
    case 'BO':
      return H('#d52b1e', '#f9e300', '#007934');
    case 'CL':
      return (
        <>
          <rect width="36" height="12" fill="#ffffff" />
          <rect y="12" width="36" height="12" fill="#d52b1e" />
          <rect width="12" height="12" fill="#0039a6" />
          {STAR(6, 6, 3.1, '#ffffff')}
        </>
      );
    case 'PY':
      return H('#d52b1e', '#ffffff', '#0038a8', <circle cx="18" cy="12" r="2" fill="#f7d117" />);
    case 'UY':
      return (
        <>
          <rect width="36" height="24" fill="#ffffff" />
          <rect y="3" width="36" height="3" fill="#0038a8" />
          <rect y="9" width="36" height="3" fill="#0038a8" />
          <rect y="15" width="36" height="3" fill="#0038a8" />
          <rect y="21" width="36" height="3" fill="#0038a8" />
          <rect width="12" height="12" fill="#ffffff" />
          <circle cx="6" cy="6" r="3" fill="#fcd116" />
        </>
      );
    case 'GY':
      return (
        <>
          <rect width="36" height="24" fill="#009e49" />
          <polygon points="0,0 36,12 0,24" fill="#fcd116" stroke="#ffffff" strokeWidth="1.3" />
          <polygon points="0,0 18,12 0,24" fill="#ce1126" stroke="#111111" strokeWidth="1.3" />
        </>
      );
    case 'SR':
      return (
        <>
          <rect width="36" height="5" fill="#377e3f" />
          <rect y="5" width="36" height="2" fill="#ffffff" />
          <rect y="7" width="36" height="10" fill="#b40a2d" />
          <rect y="17" width="36" height="2" fill="#ffffff" />
          <rect y="19" width="36" height="5" fill="#377e3f" />
          {STAR(18, 12, 3.6, '#ecc81d')}
        </>
      );
    case 'GT':
      return V('#4997d0', '#ffffff', '#4997d0');
    case 'HN':
      return H('#0073cf', '#ffffff', '#0073cf', <><circle cx="15" cy="11" r="0.9" fill="#0073cf" /><circle cx="21" cy="11" r="0.9" fill="#0073cf" /><circle cx="18" cy="12" r="0.9" fill="#0073cf" /><circle cx="15" cy="13" r="0.9" fill="#0073cf" /><circle cx="21" cy="13" r="0.9" fill="#0073cf" /></>);
    case 'SV':
      return H('#0f47af', '#ffffff', '#0f47af', <circle cx="18" cy="12" r="1.9" fill="#d4af37" />);
    case 'NI':
      return H('#0067c6', '#ffffff', '#0067c6', <polygon points="18,10 15.8,13.6 20.2,13.6" fill="#e5be01" />);
    case 'CR':
      return (
        <>
          <rect width="36" height="4" fill="#002b7f" />
          <rect y="4" width="36" height="4" fill="#ffffff" />
          <rect y="8" width="36" height="8" fill="#ce1126" />
          <rect y="16" width="36" height="4" fill="#ffffff" />
          <rect y="20" width="36" height="4" fill="#002b7f" />
        </>
      );
    case 'PA':
      return (
        <>
          <rect width="18" height="12" fill="#ffffff" />
          <rect x="18" width="18" height="12" fill="#da121a" />
          <rect y="12" width="18" height="12" fill="#072357" />
          <rect x="18" y="12" width="18" height="12" fill="#ffffff" />
          {STAR(9, 6, 2.8, '#072357')}
          {STAR(27, 18, 2.8, '#da121a')}
        </>
      );
    case 'BZ':
      return (
        <>
          <rect width="36" height="3" fill="#ce1126" />
          <rect y="3" width="36" height="18" fill="#003f87" />
          <rect y="21" width="36" height="3" fill="#ce1126" />
          <circle cx="18" cy="12" r="4.8" fill="#ffffff" />
        </>
      );
    case 'HT':
      return H('#00209f', '#d21034', undefined, <rect x="14.5" y="9" width="7" height="6" fill="#ffffff" />);
    case 'DO':
      return (
        <>
          <rect width="16" height="10" fill="#002d62" />
          <rect x="20" width="16" height="10" fill="#ce1126" />
          <rect y="14" width="16" height="10" fill="#ce1126" />
          <rect x="20" y="14" width="16" height="10" fill="#002d62" />
          <rect x="16" width="4" height="24" fill="#ffffff" />
          <rect y="10" width="36" height="4" fill="#ffffff" />
        </>
      );
    case 'JM':
      return (
        <>
          <rect width="36" height="24" fill="#009b3a" />
          <polygon points="0,0 18,12 0,24" fill="#111111" />
          <polygon points="36,0 18,12 36,24" fill="#111111" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#fed100" strokeWidth="3.2" />
        </>
      );
    case 'BS':
      return TRI('#00778b', '#ffc72c', '#00778b', '#111111');
    case 'PR':
      return (
        <>
          <rect width="36" height="4.8" fill="#ed0000" />
          <rect y="4.8" width="36" height="4.8" fill="#ffffff" />
          <rect y="9.6" width="36" height="4.8" fill="#ed0000" />
          <rect y="14.4" width="36" height="4.8" fill="#ffffff" />
          <rect y="19.2" width="36" height="4.8" fill="#ed0000" />
          <polygon points="0,0 16,12 0,24" fill="#0050f0" />
          {STAR(5.2, 12, 2.8, '#ffffff')}
        </>
      );
    default:
      return null;
  }
}
