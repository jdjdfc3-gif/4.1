import type { LandDivisionType } from '../data/strategyData';

/**
 * Renders 11 realistic modern-warfare (2026) 2.5D Canvas silhouettes on the map:
 * - Infantry Lv.1..4 (rifleman -> tactical vest -> assault HMG/NVG -> elite spec-ops)
 * - Anti-Tank Lv.1..3 (RPG gunner -> portable ATGM crew -> wheeled 4x4 ATGM armored car)
 * - Tank Lv.1..4 (Cold War -> baseline modern MBT -> ERA modernized MBT -> KF51/AbramsX with APS)
 */
export function drawLandUnitModel(
  ctx: CanvasRenderingContext2D,
  type: LandDivisionType,
  modelLevel: number,
  stride: number,
  treadPhase: number,
  countryColor: string,
  isForeign: boolean,
  drawLegacyInfantry: () => void,
  drawLegacyTank: () => void
) {
  if (type === 'infantry') {
    if (modelLevel <= 1) {
      drawLegacyInfantry();
      return;
    }
    drawUpgradedInfantry(ctx, modelLevel, stride, countryColor, isForeign);
    return;
  }

  if (type === 'antitank') {
    drawAntiTankModel(ctx, modelLevel, stride, countryColor, isForeign);
    return;
  }

  if (modelLevel <= 1) {
    drawLegacyTank();
    return;
  }
  drawUpgradedTank(ctx, modelLevel, treadPhase, countryColor, isForeign);
}

function drawUpgradedInfantry(
  ctx: CanvasRenderingContext2D,
  level: number,
  stride: number,
  countryColor: string,
  isForeign: boolean
) {
  const baseBody =
    level >= 4
      ? isForeign
        ? '#454b47'
        : '#3b4537'
      : level === 3
        ? isForeign
          ? '#4f554f'
          : '#49583c'
        : isForeign
          ? '#5e6560'
          : '#586d44';
  const vestColor =
    level >= 4
      ? '#565240'
      : level === 3
        ? '#5b5642'
        : '#6c654b';

  // Boots & animated stride legs
  ctx.strokeStyle = '#141912';
  ctx.lineWidth = level >= 3 ? 4.4 : 3.9;
  ctx.beginPath();
  ctx.moveTo(-2.5, -10.5);
  ctx.lineTo(-4.0 - stride * 0.9, -1.0);
  ctx.moveTo(2.5, -10.5);
  ctx.lineTo(3.8 + stride * 0.9, -1.0);
  ctx.stroke();

  ctx.strokeStyle = baseBody;
  ctx.lineWidth = level >= 3 ? 2.4 : 2.1;
  ctx.beginPath();
  ctx.moveTo(-2.5, -10.5);
  ctx.lineTo(-4.0 - stride * 0.9, -1.8);
  ctx.moveTo(2.5, -10.5);
  ctx.lineTo(3.8 + stride * 0.9, -1.8);
  ctx.stroke();

  // Tactical radio whip antenna behind Lv.4 operator
  if (level >= 4) {
    ctx.strokeStyle = '#1e221f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4.8, -19.2);
    ctx.lineTo(-6.2, -30.5);
    ctx.stroke();
  }

  // Torso / plate carrier vest
  ctx.fillStyle = baseBody;
  ctx.strokeStyle = '#141912';
  ctx.lineWidth = 1.8;
  const hw = level >= 3 ? 7.2 : 6.0;
  ctx.beginPath();
  ctx.roundRect(-hw, -19.2, hw * 2, 10.6, 2.6);
  ctx.fill();
  ctx.stroke();

  // Plate carrier overlay
  ctx.fillStyle = vestColor;
  ctx.fillRect(-hw + 1.8, -18.0, (hw - 1.8) * 2, 6.8);

  // Foreign faction ID armband/chest stripe
  if (isForeign) {
    ctx.fillStyle = countryColor;
    ctx.fillRect(-hw + 1.5, -15.2, (hw - 1.5) * 2, 2.1);
  }

  // Ballistic shoulder pads on Lv.3 (assault) & Lv.4 (spec-ops)
  if (level >= 3) {
    ctx.fillStyle = level >= 4 ? '#4c5442' : '#5b674a';
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-hw - 1.8, -19.2, 3.8, 4.4, 1.2);
    ctx.roundRect(hw - 2.0, -19.2, 3.8, 4.4, 1.2);
    ctx.fill();
    ctx.stroke();
  }

  // Weapon silhouette: carbine (Lv.2) -> heavy MG + ammo box (Lv.3) -> suppressed rifle (Lv.4)
  ctx.strokeStyle = '#121614';
  ctx.lineWidth = level === 3 ? 4.3 : 3.6;
  ctx.beginPath();
  ctx.moveTo(-1.0, -12.8);
  ctx.lineTo(level >= 4 ? 17.8 : level === 3 ? 17.4 : 15.0, level >= 4 ? -16.8 : -16.0);
  ctx.stroke();

  ctx.strokeStyle = '#4c5257';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4.0, -13.9);
  ctx.lineTo(level >= 4 ? 13.5 : level === 3 ? 17.0 : 14.6, level >= 4 ? -15.8 : -15.9);
  ctx.stroke();

  if (level === 3) {
    // Ammo box under heavy machine gun
    ctx.fillStyle = '#4e5b3d';
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.0;
    ctx.fillRect(4.5, -13.4, 3.6, 3.8);
    ctx.strokeRect(4.5, -13.4, 3.6, 3.8);
  } else if (level >= 4) {
    // Matte suppressor on barrel tip
    ctx.strokeStyle = '#25292c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(13.2, -15.8);
    ctx.lineTo(18.0, -16.8);
    ctx.stroke();
  }

  // Helmet (high-cut tactical on Lv.2–4)
  ctx.fillStyle = baseBody;
  ctx.strokeStyle = '#141912';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0.4, -22.2, level === 3 ? 6.2 : 5.9, Math.PI * 1.0, Math.PI * 2.0);
  ctx.lineTo(6.4, -19.8);
  ctx.lineTo(-5.6, -19.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Realistic optics: matte goggles (Lv.2), dual-tube NVG (Lv.3), quad-NVG (Lv.4)
  if (level === 2) {
    ctx.fillStyle = '#2a2e29';
    ctx.fillRect(-3.4, -23.6, 7.6, 2.0);
    ctx.fillStyle = '#4f574c';
    ctx.fillRect(-2.6, -23.2, 2.4, 1.2);
    ctx.fillRect(1.0, -23.2, 2.4, 1.2);
  } else if (level === 3) {
    ctx.fillStyle = '#1f2421';
    ctx.fillRect(-2.6, -23.8, 6.2, 2.2);
    ctx.fillStyle = '#4d7c4a';
    ctx.beginPath();
    ctx.arc(-0.9, -22.7, 0.75, 0, Math.PI * 2);
    ctx.arc(2.1, -22.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Comms ear-pro cups + panoramic 4-tube NVG
    ctx.fillStyle = '#262926';
    ctx.fillRect(-6.0, -22.4, 2.0, 2.8);
    ctx.fillRect(4.6, -22.4, 2.0, 2.8);
    ctx.fillStyle = '#1b1f1c';
    ctx.fillRect(-3.2, -23.8, 7.2, 2.2);
    ctx.fillStyle = '#4d7c4a';
    for (let lx = -2.2; lx <= 3.0; lx += 1.65) {
      ctx.beginPath();
      ctx.arc(lx, -22.7, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawAntiTankModel(
  ctx: CanvasRenderingContext2D,
  level: number,
  stride: number,
  countryColor: string,
  isForeign: boolean
) {
  const uniform = isForeign ? '#5b635d' : '#655c42';

  if (level <= 1) {
    // AT 1: RPG-7 operator silhouette
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-2.4, -10);
    ctx.lineTo(-3.6 - stride * 0.8, -1);
    ctx.moveTo(2.4, -10);
    ctx.lineTo(3.4 + stride * 0.8, -1);
    ctx.stroke();

    ctx.fillStyle = uniform;
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-5.5, -18.5, 11, 10, 2.4);
    ctx.fill();
    ctx.stroke();

    if (isForeign) {
      ctx.fillStyle = countryColor;
      ctx.fillRect(-4.5, -15, 9, 2);
    }

    // Shoulder-fired RPG-7 tube with wood heat shield & olive HEAT warhead
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(-11, -18.5);
    ctx.lineTo(13, -21.5);
    ctx.stroke();
    ctx.strokeStyle = '#7c6240';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    ctx.fillStyle = '#5c6b42';
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(12, -24.2);
    ctx.lineTo(18.6, -22.2);
    ctx.lineTo(12.6, -19.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b45309';
    ctx.fillRect(16.8, -22.7, 2.1, 1.0);

    // Helmet
    ctx.fillStyle = isForeign ? '#5b635d' : '#65784a';
    ctx.strokeStyle = '#141912';
    ctx.beginPath();
    ctx.arc(0, -21.8, 5.2, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (level === 2) {
    // AT 2: Portable ATGM tripod crew (Javelin / Stugna-P style)
    // Compact crouched gunner on left side
    ctx.fillStyle = isForeign ? '#59615b' : '#536440';
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-14.5, -13.5, 6.8, 10.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-11.0, -16.2, 3.6, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tripod legs
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(1, -13);
    ctx.lineTo(-7.5, -1);
    ctx.moveTo(1, -13);
    ctx.lineTo(1.5, -1);
    ctx.moveTo(1, -13);
    ctx.lineTo(10, -1);
    ctx.stroke();

    ctx.save();
    ctx.translate(1.5, -14);
    ctx.rotate(-0.2);
    ctx.fillStyle = isForeign ? '#5b625c' : '#586745';
    ctx.strokeStyle = '#141912';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-9.5, -3.6, 20.5, 6.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // End caps
    ctx.fillStyle = '#333832';
    ctx.fillRect(-10.5, -4.1, 2.2, 7.6);
    ctx.fillRect(9.2, -4.1, 2.2, 7.6);

    if (isForeign) {
      ctx.fillStyle = countryColor;
      ctx.fillRect(-5.5, -1.6, 9, 2.1);
    }

    // CLU thermal sight unit (matte olive/grey)
    ctx.fillStyle = '#323733';
    ctx.fillRect(-3.0, -8.0, 6.2, 4.2);
    ctx.fillStyle = '#5e7353';
    ctx.fillRect(0.6, -6.8, 1.8, 1.8);
    ctx.restore();
    return;
  }

  // AT 3: Light 4x4 wheeled armored vehicle with roof twin ATGM launcher (NOT a tracked tank)
  const bodyColor = isForeign ? '#5e655f' : '#5a6646';
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#121612';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-14.0, -4.5);
  ctx.lineTo(-14.0, -10.5);
  ctx.lineTo(-10.5, -12.0);
  ctx.lineTo(-6.2, -17.2);
  ctx.lineTo(4.2, -17.2);
  ctx.lineTo(7.8, -12.0);
  ctx.lineTo(14.0, -10.6);
  ctx.lineTo(15.2, -7.8);
  ctx.lineTo(14.2, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored side window
  ctx.fillStyle = '#2b3337';
  ctx.strokeStyle = '#121612';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-5.2, -12.2);
  ctx.lineTo(-3.6, -15.6);
  ctx.lineTo(3.2, -15.6);
  ctx.lineTo(5.2, -12.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isForeign) {
    ctx.fillStyle = countryColor;
    ctx.fillRect(-8.0, -9.8, 10.5, 2.2);
  }

  // Roof-mounted twin ATGM launch pod
  ctx.save();
  ctx.translate(-2.0, -21.2);
  ctx.rotate(-0.28);
  ctx.fillStyle = '#474f3b';
  ctx.strokeStyle = '#121612';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-7.5, -3.5, 16.5, 3.2, 0.9);
  ctx.roundRect(-6.8, -0.2, 16.0, 3.0, 0.9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(7.6, -2.9, 1.5, 2.0);
  ctx.fillRect(7.8, 0.3, 1.5, 2.0);
  ctx.restore();

  // Front & rear rubber wheels with steel rims
  for (const wx of [-8.8, 8.6]) {
    ctx.fillStyle = '#1e2220';
    ctx.strokeStyle = '#0f1210';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wx, -2.8, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#687062';
    ctx.beginPath();
    ctx.arc(wx, -2.8, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawUpgradedTank(
  ctx: CanvasRenderingContext2D,
  level: number,
  treadPhase: number,
  countryColor: string,
  isForeign: boolean
) {
  const isLatest = level >= 4;
  const isEra = level === 3;
  const hullBase = isLatest
    ? isForeign
      ? '#50554f'
      : '#4b5246'
    : isEra
      ? isForeign
        ? '#525b50'
        : '#4e5f40'
      : isForeign
        ? '#5f685c'
        : '#566944';
  const turretBase = isLatest
    ? isForeign
      ? '#626860'
      : '#5d6355'
    : isEra
      ? isForeign
        ? '#646d60'
        : '#60724d'
      : isForeign
        ? '#6f786c'
        : '#6c8254';

  // Far tread
  ctx.fillStyle = '#1c201d';
  ctx.strokeStyle = '#101411';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-14.8, -6.4, 29.0, 6.2, 2.4);
  ctx.fill();
  ctx.stroke();

  // Sloped armored hull
  ctx.fillStyle = hullBase;
  ctx.strokeStyle = '#101411';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-16.0, -4.6);
  ctx.lineTo(-12.2, -11.4);
  ctx.lineTo(11.6, -11.4);
  ctx.lineTo(17.2, -5.2);
  ctx.lineTo(13.6, -1.6);
  ctx.lineTo(-14.5, -1.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Foreground tread & subtle metallic track ticks
  ctx.fillStyle = '#232724';
  ctx.beginPath();
  ctx.roundRect(-14.2, -3.5, 28.4, 6.5, 2.4);
  ctx.fill();
  ctx.stroke();

  if (treadPhase !== 0) {
    ctx.fillStyle = 'rgba(190, 198, 185, 0.32)';
    const shift = treadPhase % 4;
    for (let tx = -12 + shift; tx < 12; tx += 4) {
      ctx.fillRect(tx, -3.2, 1.5, 1.0);
    }
  }

  // ERA reactive armor blocks on Lv.3 (T-90M / Leo 2A6 / M1A2)
  if (isEra) {
    ctx.fillStyle = isForeign ? '#778172' : '#708259';
    ctx.strokeStyle = '#101411';
    ctx.lineWidth = 1.0;
    for (let bx = -10; bx <= 6; bx += 5) {
      ctx.fillRect(bx, -9.2, 3.8, 2.4);
      ctx.strokeRect(bx, -9.2, 3.8, 2.4);
    }
  } else if (isLatest) {
    // Reinforced composite side-skirt panels on Lv.4 (KF51 / AbramsX)
    ctx.strokeStyle = '#646b5d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12.5, -7.8);
    ctx.lineTo(12.2, -7.8);
    ctx.stroke();
  }

  // Main gun barrel (120/125mm -> heavy 130mm thermal shroud on Lv.4)
  ctx.strokeStyle = '#101411';
  ctx.lineWidth = isLatest ? 5.0 : isEra ? 4.6 : 4.2;
  ctx.beginPath();
  ctx.moveTo(4.0, -13.4);
  ctx.lineTo(isLatest ? 24.4 : isEra ? 23.0 : 21.6, -15.0);
  ctx.stroke();

  ctx.strokeStyle = isLatest ? '#7c8375' : '#859670';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(4.4, -13.5);
  ctx.lineTo(isLatest ? 23.8 : isEra ? 22.4 : 21.0, -15.1);
  ctx.stroke();

  // Bore evacuator / fume extractor on barrel
  ctx.fillStyle = '#2a2e29';
  ctx.fillRect(13.0, -16.0, 3.2, 2.8);

  // Turret silhouette (sleek wide composite turret with APS on Lv.4)
  ctx.fillStyle = turretBase;
  ctx.strokeStyle = '#101411';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (isLatest) {
    ctx.moveTo(-10.8, -10.8);
    ctx.lineTo(-6.8, -17.6);
    ctx.lineTo(6.2, -17.2);
    ctx.lineTo(10.6, -12.6);
    ctx.lineTo(7.8, -10.6);
  } else {
    ctx.moveTo(-9.5, -10.6);
    ctx.lineTo(-6.8, -17.4);
    ctx.lineTo(4.8, -17.6);
    ctx.lineTo(8.4, -12.6);
    ctx.lineTo(6.8, -10.6);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof sight / RWS turret on Lv.3–4
  if (isLatest) {
    // APS radar/countermeasure blocks on turret sides
    ctx.fillStyle = '#323630';
    ctx.strokeStyle = '#101411';
    ctx.lineWidth = 0.8;
    ctx.fillRect(-6.8, -15.2, 3.2, 2.0);
    ctx.strokeRect(-6.8, -15.2, 3.2, 2.0);
    ctx.fillRect(3.2, -15.2, 3.0, 2.0);
    ctx.strokeRect(3.2, -15.2, 3.0, 2.0);
    // Compact roof RWS mount
    ctx.fillStyle = '#393e37';
    ctx.fillRect(-2.4, -20.2, 4.2, 2.8);
    ctx.strokeRect(-2.4, -20.2, 4.2, 2.8);
  } else if (isEra) {
    ctx.fillStyle = '#353b34';
    ctx.fillRect(-3.6, -19.5, 3.4, 2.1);
  }

  if (isForeign) {
    ctx.fillStyle = countryColor;
    ctx.fillRect(-5.2, -14.0, 6.2, 2.3);
  }
}
