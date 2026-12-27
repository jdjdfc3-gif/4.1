import type { ReactNode } from 'react';

export type NewsIllustrationId =
  | 'tank_breakthrough'
  | 'capital_fall'
  | 'naval_battle'
  | 'submarine_attack'
  | 'treaty_alliance'
  | 'diplomatic_scandal'
  | 'civil_uprising'
  | 'industrial_boom'
  | 'economic_crisis'
  | 'tech_breakthrough'
  | 'desert_battle'
  | 'mountain_jungle'
  | 'naval_blockade'
  | 'empty_un_hall'
  | 'victory_parade';

interface NewsIllustrationProps {
  id: NewsIllustrationId;
  title: string;
}

const INK = '#241F1A';
const MID = '#5E5346';
const LIGHT = '#9E907B';
const PAPER = '#EFE8D8';
const PAPER_DARK = '#DFD4BE';
const ACCENT = '#8C2F23';
const GOLD = '#9A7B38';

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <g>
      <defs>
        <pattern id={`hatch_${label}`} width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke={MID} strokeOpacity="0.24" strokeWidth="1" />
        </pattern>
        <pattern id={`hatch_h_${label}`} width="6" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="2" x2="6" y2="2" stroke={MID} strokeOpacity="0.2" strokeWidth="0.9" />
        </pattern>
      </defs>
      {/* Aged parchment backdrop */}
      <rect x="0" y="0" width="640" height="360" fill={PAPER} />
      <rect x="0" y="0" width="640" height="360" fill={`url(#hatch_h_${label})`} opacity="0.45" />
      {children}
      {/* Ornamental double engraving border */}
      <rect x="8" y="8" width="624" height="344" fill="none" stroke={INK} strokeWidth="2.5" />
      <rect x="14" y="14" width="612" height="332" fill="none" stroke={MID} strokeWidth="1" />
      {/* Corner ornaments */}
      <path d="M8 26 L26 8 M614 8 L632 26 M8 334 L26 352 M614 352 L632 334" stroke={INK} strokeWidth="1.5" />
    </g>
  );
}

export function NewsIllustration({ id, title }: NewsIllustrationProps) {
  let scene: ReactNode;

  switch (id) {
    case 'tank_breakthrough':
      scene = (
        <Frame label="tank">
          {/* Sky & smoke plumes */}
          <rect x="14" y="14" width="612" height="206" fill={PAPER_DARK} />
          <path d="M90 190 Q120 110 180 120 Q210 60 275 80 Q320 40 385 90 Q430 130 480 190 Z" fill="#C9BCA4" stroke={MID} strokeWidth="1.4" />
          <path d="M295 190 Q340 120 405 135 Q450 85 520 115 Q560 140 595 190 Z" fill={`url(#hatch_tank)`} stroke={INK} strokeWidth="1.2" opacity="0.7" />
          {/* Sun rays behind smoke */}
          <path d="M120 14 L210 140 M230 14 L245 110 M490 14 L420 130 M580 14 L490 155" stroke={LIGHT} strokeWidth="1" opacity="0.6" />
          {/* Horizon & barbed wire */}
          <rect x="14" y="218" width="612" height="128" fill="#D5C8B0" />
          <path d="M14 218 L626 218" stroke={INK} strokeWidth="2" />
          <path d="M14 242 Q120 228 240 245 T480 238 T626 248" fill="none" stroke={MID} strokeWidth="1.2" />
          {/* Distant ruined trees */}
          <path d="M80 218 L82 172 L96 158 M82 184 L68 170 M548 218 L546 168 L534 152 M546 186 L562 176" stroke={INK} strokeWidth="2.5" fill="none" />
          {/* Tank 3 (background right) */}
          <g transform="translate(425,188) scale(0.58)">
            <rect x="0" y="34" width="128" height="22" rx="10" fill={INK} />
            <polygon points="10,34 30,18 102,18 122,34" fill={MID} stroke={INK} strokeWidth="2" />
            <path d="M36 18 L44 2 L84 2 L92 18 Z" fill={MID} stroke={INK} strokeWidth="2" />
            <line x1="88" y1="8" x2="148" y2="4" stroke={INK} strokeWidth="5" />
          </g>
          {/* Tank 2 (mid-left) */}
          <g transform="translate(76,204) scale(0.75)">
            <rect x="0" y="34" width="138" height="24" rx="11" fill={INK} />
            <circle cx="22" cy="46" r="6" fill={PAPER} />
            <circle cx="48" cy="46" r="6" fill={PAPER} />
            <circle cx="74" cy="46" r="6" fill={PAPER} />
            <circle cx="100" cy="46" r="6" fill={PAPER} />
            <circle cx="122" cy="46" r="5" fill={PAPER} />
            <polygon points="10,34 26,18 112,18 128,34" fill={MID} stroke={INK} strokeWidth="2" />
            <path d="M40 18 L50 0 L90 0 L100 18 Z" fill={MID} stroke={INK} strokeWidth="2" />
            <line x1="94" y1="8" x2="162" y2="4" stroke={INK} strokeWidth="6" />
          </g>
          {/* Lead Tank (foreground center) */}
          <g transform="translate(195,224)">
            <ellipse cx="110" cy="76" rx="124" ry="12" fill={INK} opacity="0.22" />
            <rect x="0" y="42" width="214" height="36" rx="17" fill={INK} />
            <rect x="8" y="48" width="198" height="24" rx="12" fill="none" stroke={LIGHT} strokeWidth="1.2" />
            {[24, 52, 80, 108, 136, 164, 190].map((cx) => (
              <circle key={cx} cx={cx} cy="60" r="8" fill={PAPER_DARK} stroke={INK} strokeWidth="2" />
            ))}
            <polygon points="14,42 36,16 178,16 202,42" fill={MID} stroke={INK} strokeWidth="2.5" />
            <path d="M62 16 L76 -12 L136 -12 L152 16 Z" fill="#463E35" stroke={INK} strokeWidth="2.5" />
            <line x1="142" y1="0" x2="246" y2="-10" stroke={INK} strokeWidth="8" />
            <rect x="242" y="-15" width="14" height="10" fill={INK} />
            {/* Muzzle blast */}
            <path d="M258 -10 L292 -28 L276 -8 L302 2 L272 2 L286 18 L256 -4 Z" fill={ACCENT} opacity="0.85" />
          </g>
        </Frame>
      );
      break;

    case 'capital_fall':
      scene = (
        <Frame label="cap">
          <rect x="14" y="14" width="612" height="246" fill={PAPER_DARK} />
          {/* Searchlights & rising smoke */}
          <polygon points="90,260 210,14 270,14 140,260" fill={PAPER} opacity="0.45" />
          <polygon points="550,260 400,14 455,14 590,260" fill={PAPER} opacity="0.35" />
          <path d="M240 210 Q270 100 320 90 Q360 30 430 65 Q480 90 500 200 Z" fill="#B8AA93" opacity="0.7" />
          {/* Government dome building (partially ruined) */}
          <rect x="120" y="182" width="400" height="84" fill={PAPER} stroke={INK} strokeWidth="2.5" />
          <path d="M235 182 Q235 102 320 102 Q370 102 385 130 L358 148 L368 182 Z" fill="#C9BCA4" stroke={INK} strokeWidth="2.5" />
          <rect x="308" y="82" width="24" height="22" fill={MID} stroke={INK} strokeWidth="2" />
          {/* Conquering flag raised on pole */}
          <line x1="320" y1="82" x2="320" y2="30" stroke={INK} strokeWidth="3" />
          <path d="M320 32 Q355 24 388 38 L382 64 Q352 54 320 62 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          {/* Broken colonnade */}
          {[148, 180, 212, 244, 276, 308, 340, 372, 404, 436, 468].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y={idx === 8 ? 222 : 196}
              width="14"
              height={idx === 8 ? 44 : 70}
              fill={idx === 8 ? '#B5A790' : PAPER_DARK}
              stroke={INK}
              strokeWidth="1.6"
            />
          ))}
          <path d="M108 182 L390 182 L405 170 L445 190 L532 182" fill="none" stroke={INK} strokeWidth="3" />
          {/* Steps & rubble */}
          <rect x="100" y="266" width="440" height="16" fill="#C9BCA4" stroke={INK} strokeWidth="2" />
          <rect x="14" y="282" width="612" height="64" fill="#BFAE96" stroke={INK} strokeWidth="1.5" />
          <polygon points="365,282 390,262 418,274 438,282" fill={MID} stroke={INK} strokeWidth="1.8" />
          <polygon points="150,282 172,268 195,282" fill={MID} stroke={INK} strokeWidth="1.5" />
          <polygon points="462,282 480,260 510,282" fill="#463E35" stroke={INK} strokeWidth="1.5" />
        </Frame>
      );
      break;

    case 'naval_battle':
      scene = (
        <Frame label="naval">
          <rect x="14" y="14" width="612" height="202" fill={PAPER_DARK} />
          {/* Storm clouds */}
          <path d="M14 95 Q110 42 220 75 Q310 38 425 78 Q535 45 626 92 L626 14 L14 14 Z" fill="#C7B9A0" stroke={MID} strokeWidth="1" />
          {/* Water splashes from artillery */}
          <path d="M292 216 L300 142 L314 176 L326 122 L338 180 L352 152 L356 216 Z" fill={PAPER} stroke={INK} strokeWidth="1.6" />
          <path d="M480 216 L488 158 L502 184 L512 146 L526 216 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
          {/* Distant Destroyer */}
          <g transform="translate(415,176) scale(0.75)">
            <polygon points="0,34 16,52 180,52 204,28 156,28 148,18 68,18 60,28" fill={MID} stroke={INK} strokeWidth="2" />
            <rect x="92" y="0" width="16" height="18" fill={INK} />
            <line x1="126" y1="18" x2="126" y2="-16" stroke={INK} strokeWidth="2" />
          </g>
          {/* Main Battleship */}
          <g transform="translate(55,152)">
            <path d="M88 34 Q100 -10 155 4 Q205 -16 250 18 L112 34 Z" fill="#B5A68E" opacity="0.7" />
            <polygon points="0,60 22,84 268,84 300,50 236,50 218,34 108,34 92,50" fill={INK} />
            <rect x="116" y="18" width="66" height="18" fill={MID} stroke={INK} strokeWidth="2" />
            <rect x="128" y="-2" width="16" height="22" fill="#3A3229" stroke={INK} strokeWidth="2" />
            <rect x="156" y="2" width="16" height="18" fill="#3A3229" stroke={INK} strokeWidth="2" />
            <line x1="148" y1="22" x2="148" y2="-28" stroke={INK} strokeWidth="2.5" />
            <line x1="222" y1="42" x2="292" y2="28" stroke={INK} strokeWidth="4.5" />
            <line x1="94" y1="42" x2="28" y2="30" stroke={INK} strokeWidth="4.5" />
            <path d="M292 28 L322 14 L308 30 L328 40 L294 34 Z" fill={ACCENT} />
          </g>
          {/* Ocean waves */}
          <rect x="14" y="216" width="612" height="130" fill="#CFC1A8" />
          <path d="M14 216 Q70 206 130 218 T250 216 T370 218 T490 214 T626 218" fill="none" stroke={INK} strokeWidth="2.5" />
          <path d="M14 244 Q85 232 165 248 T325 244 T485 246 T626 240" fill="none" stroke={MID} strokeWidth="1.8" />
          <path d="M14 276 Q95 262 190 278 T390 274 T580 280 L626 276" fill="none" stroke={INK} strokeWidth="1.5" />
          <path d="M14 312 Q120 296 240 314 T480 308 T626 312" fill="none" stroke={MID} strokeWidth="1.5" />
        </Frame>
      );
      break;

    case 'submarine_attack':
      scene = (
        <Frame label="sub">
          <rect x="14" y="14" width="612" height="148" fill={PAPER_DARK} />
          {/* Transport ship being struck */}
          <g transform="translate(290,94) rotate(-6)">
            <polygon points="0,42 20,68 232,68 258,34 190,34 176,18 68,18 54,34" fill={MID} stroke={INK} strokeWidth="2.4" />
            <rect x="92" y="2" width="18" height="18" fill={INK} />
            <rect x="132" y="6" width="14" height="14" fill={INK} />
            {/* Explosion plume */}
            <path d="M126 60 L108 -18 L142 16 L158 -36 L172 18 L206 -10 L176 62 Z" fill={ACCENT} opacity="0.88" stroke={INK} strokeWidth="1.8" />
          </g>
          {/* Surface line */}
          <rect x="14" y="160" width="612" height="186" fill="#C7B9A0" />
          <rect x="14" y="160" width="612" height="186" fill={`url(#hatch_sub)`} opacity="0.5" />
          <path d="M14 160 Q85 150 160 162 T320 158 T480 164 T626 158" fill="none" stroke={INK} strokeWidth="2.5" />
          {/* Periscope sticking up */}
          <line x1="158" y1="162" x2="158" y2="112" stroke={INK} strokeWidth="5" />
          <rect x="158" y="110" width="18" height="8" fill={INK} />
          {/* Underwater Submarine hull */}
          <g transform="translate(56,226)">
            <path d="M0 36 Q18 14 78 14 L236 14 Q280 14 294 36 Q280 56 236 56 L78 56 Q18 56 0 36 Z" fill={INK} />
            <rect x="86" y="-8" width="54" height="24" rx="4" fill={MID} stroke={INK} strokeWidth="2.2" />
            <line x1="102" y1="-8" x2="102" y2="-66" stroke={INK} strokeWidth="3.5" />
            {/* Torpedo wake */}
            <path d="M300 32 L462 -28" stroke={PAPER} strokeWidth="4" strokeDasharray="10 6" />
            <ellipse cx="466" cy="-30" rx="10" ry="4" fill={PAPER} stroke={INK} strokeWidth="1.5" transform="rotate(-20 466 -30)" />
          </g>
        </Frame>
      );
      break;

    case 'treaty_alliance':
      scene = (
        <Frame label="treaty">
          <rect x="14" y="14" width="612" height="332" fill={PAPER_DARK} />
          {/* Grand window arch behind table */}
          <path d="M180 200 L180 96 Q320 26 460 96 L460 200 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" />
          <line x1="320" y1="48" x2="320" y2="200" stroke={MID} strokeWidth="1.5" />
          <line x1="180" y1="138" x2="460" y2="138" stroke={MID} strokeWidth="1.5" />
          {/* Flags flanking arch */}
          <line x1="112" y1="220" x2="112" y2="62" stroke={INK} strokeWidth="3" />
          <path d="M112 68 Q144 58 168 74 L162 118 Q138 106 112 116 Z" fill={MID} stroke={INK} strokeWidth="2" />
          <line x1="528" y1="220" x2="528" y2="62" stroke={INK} strokeWidth="3" />
          <path d="M528 68 Q496 58 472 74 L478 118 Q502 106 528 116 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          {/* Negotiation table */}
          <polygon points="74,218 566,218 614,346 26,346" fill="#C9B99C" stroke={INK} strokeWidth="2.5" />
          <polygon points="74,218 566,218 566,232 74,232" fill={MID} opacity="0.5" />
          {/* Parchment Treaty Document */}
          <polygon points="212,238 428,238 454,324 186,324" fill="#FBF7EE" stroke={INK} strokeWidth="2.2" />
          {[254, 266, 278, 290, 302].map((y) => (
            <line key={y} x1="226" y1={y} x2="412" y2={y} stroke={MID} strokeWidth="1.6" />
          ))}
          {/* Red wax seal & ribbons */}
          <path d="M372 302 L362 336 L378 328 L392 338 L384 302 Z" fill={ACCENT} stroke={INK} strokeWidth="1.4" />
          <circle cx="378" cy="300" r="18" fill={ACCENT} stroke={INK} strokeWidth="2" />
          <circle cx="378" cy="300" r="12" fill="none" stroke={PAPER} strokeWidth="1.2" />
          {/* Quill pen & inkwell */}
          <rect x="462" y="256" width="32" height="32" rx="6" fill={INK} />
          <path d="M474 260 Q488 188 538 148 Q514 214 484 260 Z" fill={PAPER} stroke={INK} strokeWidth="2" />
          <line x1="478" y1="262" x2="532" y2="154" stroke={INK} strokeWidth="1.4" />
          {/* Handshake emblem subtle watermark above */}
          <circle cx="320" cy="112" r="24" fill={PAPER_DARK} stroke={GOLD} strokeWidth="2" />
          <path d="M306 112 L318 104 L334 114 L322 122 Z" fill={GOLD} opacity="0.8" />
        </Frame>
      );
      break;

    case 'diplomatic_scandal':
      scene = (
        <Frame label="scandal">
          <rect x="14" y="14" width="612" height="332" fill={PAPER_DARK} />
          {/* Curtain backdrop */}
          {[48, 96, 144, 192, 240, 288, 336, 384, 432, 480, 528, 576].map((x) => (
            <line key={x} x1={x} y1="14" x2={x} y2="250" stroke={LIGHT} strokeWidth="1.5" opacity="0.6" />
          ))}
          {/* Empty Podium */}
          <polygon points="242,174 398,174 384,322 256,322" fill="#463E35" stroke={INK} strokeWidth="2.5" />
          <rect x="228" y="160" width="184" height="18" fill={MID} stroke={INK} strokeWidth="2" />
          <circle cx="320" cy="232" r="24" fill={PAPER_DARK} stroke={GOLD} strokeWidth="2" />
          {/* Microphones tilted */}
          <line x1="274" y1="160" x2="254" y2="122" stroke={INK} strokeWidth="3" />
          <circle cx="252" cy="120" r="5" fill={INK} />
          <line x1="364" y1="160" x2="386" y2="124" stroke={INK} strokeWidth="3" />
          <circle cx="388" cy="122" r="5" fill={INK} />
          {/* Torn document halves falling */}
          <g transform="translate(86,98) rotate(-18)">
            <polygon points="0,0 74,0 64,26 78,48 60,74 72,102 0,102" fill="#FBF7EE" stroke={INK} strokeWidth="2.2" />
            <line x1="12" y1="20" x2="52" y2="20" stroke={MID} strokeWidth="2" />
            <line x1="12" y1="38" x2="48" y2="38" stroke={MID} strokeWidth="2" />
            <line x1="12" y1="56" x2="50" y2="56" stroke={MID} strokeWidth="2" />
          </g>
          <g transform="translate(468,118) rotate(22)">
            <polygon points="10,0 76,0 76,102 6,102 18,74 4,48 20,26" fill="#FBF7EE" stroke={INK} strokeWidth="2.2" />
            <line x1="24" y1="20" x2="64" y2="20" stroke={MID} strokeWidth="2" />
            <line x1="24" y1="38" x2="62" y2="38" stroke={MID} strokeWidth="2" />
            <circle cx="48" cy="76" r="10" fill={ACCENT} stroke={INK} strokeWidth="1.4" />
          </g>
          <rect x="14" y="318" width="612" height="28" fill="#BFAE96" stroke={INK} strokeWidth="1.5" />
        </Frame>
      );
      break;

    case 'civil_uprising':
      scene = (
        <Frame label="revolt">
          <rect x="14" y="14" width="612" height="260" fill={PAPER_DARK} />
          {/* City skyline in smoke */}
          <rect x="34" y="108" width="84" height="166" fill="#C4B69E" stroke={INK} strokeWidth="2" />
          <rect x="138" y="84" width="96" height="190" fill="#B5A68E" stroke={INK} strokeWidth="2" />
          <rect x="424" y="96" width="102" height="178" fill="#C4B69E" stroke={INK} strokeWidth="2" />
          <rect x="538" y="128" width="76" height="146" fill="#B5A68E" stroke={INK} strokeWidth="2" />
          <path d="M220 200 Q260 95 340 105 Q390 48 470 92 L500 220 Z" fill={`url(#hatch_revolt)`} opacity="0.65" />
          {/* Crowd silhouettes with raised flags */}
          {[140, 178, 214, 248, 286, 326, 364, 402, 440, 476].map((x, idx) => (
            <g key={x}>
              <circle cx={x} cy={idx % 2 === 0 ? 198 : 206} r="10" fill={INK} />
              <path d={`M${x - 16} 252 Q${x} 206 ${x + 16} 252 Z`} fill={INK} />
            </g>
          ))}
          <line x1="214" y1="196" x2="214" y2="72" stroke={INK} strokeWidth="3.5" />
          <path d="M214 76 Q256 62 298 82 L290 124 Q252 108 214 122 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          <line x1="404" y1="202" x2="404" y2="96" stroke={INK} strokeWidth="3" />
          <path d="M404 100 Q442 88 478 104 L472 138 Q438 124 404 136 Z" fill={MID} stroke={INK} strokeWidth="2" />
          {/* Barricades */}
          <rect x="14" y="252" width="612" height="94" fill="#B7A68C" stroke={INK} strokeWidth="2" />
          <polygon points="78,284 188,242 204,264 94,306" fill="#463E35" stroke={INK} strokeWidth="2" />
          <polygon points="246,248 396,262 392,292 242,278" fill={MID} stroke={INK} strokeWidth="2" />
          <polygon points="418,274 562,238 572,262 428,298" fill="#463E35" stroke={INK} strokeWidth="2" />
          <line x1="168" y1="296" x2="496" y2="296" stroke={INK} strokeWidth="3" />
        </Frame>
      );
      break;

    case 'industrial_boom':
      scene = (
        <Frame label="ind">
          <rect x="14" y="14" width="612" height="254" fill={PAPER_DARK} />
          {/* Smoke drifting right */}
          <path d="M126 78 Q170 28 242 48 Q305 18 378 52 Q435 28 502 60 Q560 44 620 72 L620 120 Q520 100 420 112 Q280 96 126 98 Z" fill="#C4B69E" stroke={MID} strokeWidth="1" />
          {/* Smokestacks */}
          {[104, 152, 232, 282].map((x, idx) => (
            <polygon
              key={x}
              points={`${x},${idx % 2 === 0 ? 78 : 96} ${x + 22},${idx % 2 === 0 ? 78 : 96} ${x + 30},246 ${x - 8},246`}
              fill={idx % 2 === 0 ? '#4A4137' : MID}
              stroke={INK}
              strokeWidth="2"
            />
          ))}
          {/* Sawtooth Factory Hall */}
          <polygon points="62,268 62,186 124,158 124,186 186,158 186,186 248,158 248,186 310,158 310,268" fill={PAPER} stroke={INK} strokeWidth="2.5" />
          {[80, 114, 148, 182, 216, 250, 280].map((x) => (
            <rect key={x} x={x} y="206" width="18" height="32" fill={INK} opacity="0.78" />
          ))}
          {/* Lattice Crane on right */}
          <g stroke={INK} strokeWidth="2.4" fill="none">
            <path d="M446 268 L472 98 L498 268" />
            <line x1="454" y1="226" x2="490" y2="226" />
            <line x1="460" y1="184" x2="484" y2="184" />
            <line x1="466" y1="142" x2="478" y2="142" />
            <line x1="364" y1="108" x2="582" y2="74" strokeWidth="4" />
            <line x1="546" y1="80" x2="546" y2="156" strokeWidth="1.6" />
            <rect x="526" y="156" width="40" height="24" fill={ACCENT} stroke={INK} strokeWidth="2" />
          </g>
          {/* Railroad & freight train */}
          <rect x="14" y="268" width="612" height="78" fill="#BFAE96" stroke={INK} strokeWidth="1.8" />
          <line x1="14" y1="306" x2="626" y2="306" stroke={INK} strokeWidth="3.5" />
          <line x1="14" y1="316" x2="626" y2="316" stroke={INK} strokeWidth="2" />
          {/* Locomotive */}
          <rect x="330" y="274" width="64" height="30" fill={INK} />
          <rect x="342" y="256" width="24" height="18" fill={INK} />
          <rect x="382" y="260" width="8" height="14" fill={INK} />
          {[404, 466, 528].map((x) => (
            <rect key={x} x={x} y="278" width="52" height="24" fill={MID} stroke={INK} strokeWidth="2" />
          ))}
        </Frame>
      );
      break;

    case 'economic_crisis':
      scene = (
        <Frame label="crisis">
          <rect x="14" y="14" width="612" height="332" fill={PAPER_DARK} />
          {/* Financial chart grid */}
          {[70, 118, 166, 214, 262].map((y) => (
            <line key={y} x1="48" y1={y} x2="592" y2={y} stroke={LIGHT} strokeWidth="1.2" strokeDasharray="6 6" />
          ))}
          {[110, 210, 310, 410, 510].map((x) => (
            <line key={x} x1={x} y1="48" x2={x} y2="278" stroke={LIGHT} strokeWidth="1" strokeDasharray="4 8" />
          ))}
          {/* Plunging chart line */}
          <polyline
            points="64,96 146,120 228,88 302,158 372,144 452,226 544,258"
            fill="none"
            stroke={ACCENT}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <polygon points="544,258 518,224 564,234" fill={ACCENT} stroke={INK} strokeWidth="1.5" />
          {/* Gold bullion bars stack */}
          <g transform="translate(82,222)">
            {[
              [0, 62],
              [96, 62],
              [192, 62],
              [48, 28],
              [144, 28],
              [96, -6],
            ].map(([bx, by], i) => (
              <g key={i} transform={`translate(${bx},${by})`}>
                <polygon points="10,0 78,0 88,30 0,30" fill="#C9A84E" stroke={INK} strokeWidth="2" />
                <polygon points="16,5 72,5 78,24 10,24" fill="#E3C874" opacity="0.65" />
              </g>
            ))}
          </g>
          {/* Scattered coins */}
          {[398, 434, 472, 514, 548].map((cx, i) => (
            <ellipse
              key={cx}
              cx={cx}
              cy={298 + (i % 2) * 14}
              rx="18"
              ry="8"
              fill="#D4B254"
              stroke={INK}
              strokeWidth="2"
            />
          ))}
        </Frame>
      );
      break;

    case 'tech_breakthrough':
      scene = (
        <Frame label="tech">
          {/* Vintage blueprint-sepia grid */}
          <rect x="14" y="14" width="612" height="332" fill="#2A3A4A" />
          {[56, 102, 148, 194, 240, 286].map((y) => (
            <line key={y} x1="14" y1={y} x2="626" y2={y} stroke="#E8DEC8" strokeOpacity="0.18" strokeWidth="1" />
          ))}
          {[80, 160, 240, 320, 400, 480, 560].map((x) => (
            <line key={x} x1={x} y1="14" x2={x} y2="346" stroke="#E8DEC8" strokeOpacity="0.18" strokeWidth="1" />
          ))}
          {/* Large interlocking gears */}
          <g transform="translate(185,178)" stroke={PAPER} strokeWidth="3" fill="none">
            <circle cx="0" cy="0" r="68" strokeDasharray="16 11" strokeWidth="16" />
            <circle cx="0" cy="0" r="52" />
            <circle cx="0" cy="0" r="18" fill="#1F2C38" />
          </g>
          <g transform="translate(298,116)" stroke={GOLD} strokeWidth="2.5" fill="none">
            <circle cx="0" cy="0" r="42" strokeDasharray="12 8" strokeWidth="12" />
            <circle cx="0" cy="0" r="30" />
            <circle cx="0" cy="0" r="10" fill="#1F2C38" />
          </g>
          {/* Atomic / research flask */}
          <g transform="translate(465,180)">
            <ellipse cx="0" cy="0" rx="84" ry="26" fill="none" stroke={PAPER} strokeWidth="2" transform="rotate(28)" />
            <ellipse cx="0" cy="0" rx="84" ry="26" fill="none" stroke={PAPER} strokeWidth="2" transform="rotate(-28)" />
            <ellipse cx="0" cy="0" rx="84" ry="26" fill="none" stroke={GOLD} strokeWidth="2" transform="rotate(90)" />
            <circle cx="0" cy="0" r="14" fill={ACCENT} stroke={PAPER} strokeWidth="2" />
          </g>
          {/* Drafting compass */}
          <line x1="120" y1="308" x2="220" y2="230" stroke={PAPER} strokeWidth="3" />
          <line x1="220" y1="230" x2="288" y2="314" stroke={PAPER} strokeWidth="3" />
          <circle cx="220" cy="230" r="7" fill={GOLD} stroke={PAPER} strokeWidth="2" />
        </Frame>
      );
      break;

    case 'desert_battle':
      scene = (
        <Frame label="desert">
          <rect x="14" y="14" width="612" height="220" fill={PAPER_DARK} />
          {/* Hot sun */}
          <circle cx="486" cy="96" r="42" fill={PAPER} stroke={GOLD} strokeWidth="2.5" />
          {/* Oil derricks on horizon */}
          {[96, 152, 540].map((x) => (
            <g key={x} stroke={INK} strokeWidth="2" fill="none">
              <path d={`M${x - 16} 218 L${x} 128 L${x + 16} 218`} />
              <line x1={x - 10} y1="184" x2={x + 10} y2="184" />
              <line x1={x - 6} y1="158" x2={x + 6} y2="158" />
            </g>
          ))}
          <path d="M164 128 Q196 72 252 96 Q296 70 338 112 L338 190 L164 190 Z" fill="#A69882" opacity="0.55" />
          {/* Sweeping sand dunes */}
          <path d="M14 218 Q155 170 305 218 T626 202 L626 346 L14 346 Z" fill="#D9C8A6" stroke={INK} strokeWidth="2" />
          <path d="M14 274 Q205 224 395 278 T626 254 L626 346 L14 346 Z" fill="#C4B089" stroke={MID} strokeWidth="1.8" />
          {/* Desert armored column */}
          <g transform="translate(215,244) scale(0.8)">
            <rect x="0" y="28" width="128" height="22" rx="10" fill={INK} />
            <polygon points="10,28 28,12 100,12 118,28" fill={MID} stroke={INK} strokeWidth="2" />
            <line x1="86" y1="6" x2="148" y2="2" stroke={INK} strokeWidth="5" />
          </g>
          <g transform="translate(384,264) scale(0.62)">
            <rect x="0" y="28" width="128" height="22" rx="10" fill={INK} />
            <polygon points="10,28 28,12 100,12 118,28" fill={MID} stroke={INK} strokeWidth="2" />
            <line x1="86" y1="6" x2="148" y2="2" stroke={INK} strokeWidth="5" />
          </g>
        </Frame>
      );
      break;

    case 'mountain_jungle':
      scene = (
        <Frame label="mount">
          <rect x="14" y="14" width="612" height="250" fill={PAPER_DARK} />
          {/* Jagged mountain peaks */}
          <polygon points="14,248 118,74 228,248" fill="#B8A98F" stroke={INK} strokeWidth="2.4" />
          <polygon points="148,248 288,46 436,248" fill="#A6967C" stroke={INK} strokeWidth="2.6" />
          <polygon points="348,248 486,68 626,248" fill="#B8A98F" stroke={INK} strokeWidth="2.4" />
          {/* Snow highlights */}
          <polygon points="288,46 250,104 282,92 296,112 326,98" fill={PAPER} stroke={INK} strokeWidth="1.2" />
          <polygon points="118,74 92,118 114,108 144,120" fill={PAPER} />
          {/* Gorge river */}
          <rect x="14" y="256" width="612" height="90" fill="#B2A289" stroke={INK} strokeWidth="1.8" />
          <path d="M262 346 L298 256 L354 256 L396 346 Z" fill="#C7C0B0" stroke={INK} strokeWidth="2" />
          {/* Stone arched bridge */}
          <rect x="14" y="220" width="612" height="26" fill={MID} stroke={INK} strokeWidth="2.2" />
          <path d="M242 246 Q324 198 406 246" fill={PAPER_DARK} stroke={INK} strokeWidth="2.4" />
          {/* Marching infantry silhouettes across bridge */}
          {[140, 174, 208, 242, 276, 310, 344].map((x) => (
            <g key={x} fill={INK}>
              <circle cx={x} cy="204" r="5" />
              <rect x={x - 4} y="209" width="8" height="12" />
              <line x1={x + 4} y1="210" x2={x + 12} y2="196" stroke={INK} strokeWidth="1.8" />
            </g>
          ))}
        </Frame>
      );
      break;

    case 'naval_blockade':
      scene = (
        <Frame label="block">
          <rect x="14" y="14" width="612" height="196" fill={PAPER_DARK} />
          {/* Harbor cliff & lighthouse */}
          <polygon points="14,210 14,116 128,136 164,210" fill="#9E8F78" stroke={INK} strokeWidth="2.2" />
          <polygon points="62,126 74,46 98,46 110,130" fill={PAPER} stroke={INK} strokeWidth="2" />
          <rect x="68" y="64" width="36" height="14" fill={ACCENT} />
          <rect x="74" y="34" width="24" height="12" fill={INK} />
          <polygon points="98,40 280,14 280,72" fill={PAPER} opacity="0.35" />
          {/* Sea & blockade line of warships */}
          <rect x="14" y="210" width="612" height="136" fill="#C9BCA4" />
          <path d="M14 210 Q95 200 180 212 T360 210 T540 214 T626 208" fill="none" stroke={INK} strokeWidth="2.5" />
          {[196, 336, 476].map((x, idx) => (
            <g key={x} transform={`translate(${x},${idx === 1 ? 194 : 182}) scale(${idx === 1 ? 0.92 : 0.72})`}>
              <polygon points="0,34 14,52 138,52 154,30 116,30 106,18 48,18 38,30" fill={INK} />
              <rect x="66" y="4" width="16" height="14" fill={MID} stroke={INK} strokeWidth="1.5" />
              <line x1="74" y1="4" x2="74" y2="-16" stroke={INK} strokeWidth="2" />
            </g>
          ))}
          <path d="M14 274 Q140 258 280 276 T560 272 L626 276" fill="none" stroke={MID} strokeWidth="1.8" />
          <path d="M14 312 Q180 298 340 314 T626 306" fill="none" stroke={INK} strokeWidth="1.4" />
        </Frame>
      );
      break;

    case 'empty_un_hall':
      scene = (
        <Frame label="un">
          <rect x="14" y="14" width="612" height="332" fill={PAPER_DARK} />
          {/* Grand circular UN-style emblem */}
          <circle cx="320" cy="112" r="56" fill={PAPER} stroke={GOLD} strokeWidth="2.6" />
          <ellipse cx="320" cy="112" rx="28" ry="54" fill="none" stroke={MID} strokeWidth="1.4" />
          <line x1="264" y1="112" x2="376" y2="112" stroke={MID} strokeWidth="1.4" />
          <line x1="276" y1="84" x2="364" y2="84" stroke={MID} strokeWidth="1.2" />
          <line x1="276" y1="140" x2="364" y2="140" stroke={MID} strokeWidth="1.2" />
          {/* Curved tiered empty desks */}
          {[
            { y: 204, rx: 140, ry: 22 },
            { y: 244, rx: 205, ry: 30 },
            { y: 290, rx: 268, ry: 38 },
          ].map((row, idx) => (
            <g key={row.y}>
              <path
                d={`M${320 - row.rx} ${row.y} Q320 ${row.y + row.ry * 2} ${320 + row.rx} ${row.y}`}
                fill="none"
                stroke={INK}
                strokeWidth={18 - idx * 2}
              />
              <path
                d={`M${320 - row.rx + 8} ${row.y - 2} Q320 ${row.y + row.ry * 2 - 4} ${320 + row.rx - 8} ${row.y - 2}`}
                fill="none"
                stroke={PAPER}
                strokeWidth="3"
              />
            </g>
          ))}
          {/* Tiny empty microphones standing alone */}
          {[150, 210, 270, 320, 370, 430, 490].map((x) => (
            <g key={x} stroke={INK} strokeWidth="2">
              <line x1={x} y1={276} x2={x} y2={256} />
              <circle cx={x} cy={254} r="3" fill={ACCENT} stroke="none" />
            </g>
          ))}
        </Frame>
      );
      break;

    case 'victory_parade':
    default:
      scene = (
        <Frame label="parade">
          <rect x="14" y="14" width="612" height="232" fill={PAPER_DARK} />
          {/* Grand Triumphal Arch */}
          <rect x="206" y="64" width="228" height="182" fill={PAPER} stroke={INK} strokeWidth="2.6" />
          <path d="M276 246 L276 154 Q320 112 364 154 L364 246 Z" fill="#C4B69E" stroke={INK} strokeWidth="2.4" />
          <rect x="196" y="54" width="248" height="20" fill={MID} stroke={INK} strokeWidth="2" />
          {/* Long fluttering banners */}
          <line x1="120" y1="246" x2="120" y2="44" stroke={INK} strokeWidth="3" />
          <path d="M120 48 L178 62 L172 100 L120 88 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          <line x1="520" y1="246" x2="520" y2="44" stroke={INK} strokeWidth="3" />
          <path d="M520 48 L462 62 L468 100 L520 88 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          {/* Plaza floor & perspective grid */}
          <rect x="14" y="246" width="612" height="100" fill="#CFC1A8" stroke={INK} strokeWidth="2" />
          <line x1="276" y1="246" x2="120" y2="346" stroke={LIGHT} strokeWidth="1.4" />
          <line x1="364" y1="246" x2="520" y2="346" stroke={LIGHT} strokeWidth="1.4" />
          {/* Marching Victory Columns */}
          {[142, 174, 206, 238, 270, 302, 338, 370, 402, 434, 466, 498].map((x) => (
            <g key={x} fill={INK}>
              <circle cx={x} cy="264" r="5" />
              <rect x={x - 5} y="270" width="10" height="22" />
              <circle cx={x + 4} cy="296" r="5.5" />
              <rect x={x - 2} y="302" width="12" height="26" />
            </g>
          ))}
        </Frame>
      );
      break;
  }

  return (
    <svg
      viewBox="0 0 640 360"
      className="h-full w-full"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      {scene}
    </svg>
  );
}
