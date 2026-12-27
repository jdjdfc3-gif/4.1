import type { DroneGroup, DroneType } from '../game/droneSystem';
import { getTotalDroneCount } from '../game/droneSystem';

/**
 * Renders a mixed group of drones floating above a ~6-hex region on the Canvas world map.
 * Displays distinct realistic silhouettes for each drone type present (Lv.1..3 = 9 models),
 * a gentle bobbing animation, combat alert indicator, and total count badge.
 */
export function drawDroneGroupOnCanvas(
  ctx: CanvasRenderingContext2D,
  group: DroneGroup,
  sx: number,
  sy: number,
  scale: number,
  animTime: number,
  isSelected: boolean
) {
  const total = getTotalDroneCount(group.counts);
  if (total <= 0) return;

  const presentTypes: DroneType[] = [];
  if (group.counts.bomber > 0) presentTypes.push('bomber');
  if (group.counts.interceptor > 0) presentTypes.push('interceptor');
  if (group.counts.fpv > 0) presentTypes.push('fpv');

  const bob = Math.sin(animTime * 4.2 + sx * 0.03) * 2.4 * scale;
  const cx = sx;
  const cy = sy - 10 * scale + bob;

  ctx.save();

  // Selection ring on ground
  if (isSelected) {
    ctx.beginPath();
    ctx.arc(sx, sy + 2 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe169';
    ctx.lineWidth = Math.max(1.8, 2.6 * scale);
    ctx.stroke();
  }

  // Soft airborne shadow on map
  ctx.beginPath();
  ctx.ellipse(sx, sy + 3 * scale, (11 + presentTypes.length * 4) * scale, 4.5 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fill();

  // Draw mixed formation offsets so player visually reads multiple drone types in one region
  const offsets: Array<[number, number]> =
    presentTypes.length === 1
      ? [[0, 0]]
      : presentTypes.length === 2
        ? [
            [-11 * scale, -2 * scale],
            [11 * scale, 3 * scale],
          ]
        : [
            [0, -8 * scale],
            [-13 * scale, 3 * scale],
            [13 * scale, 3 * scale],
          ];

  presentTypes.forEach((t, idx) => {
    const [ox, oy] = offsets[idx];
    const lv = group.levels[t] ?? 1;
    ctx.save();
    ctx.translate(cx + ox, cy + oy);
    ctx.scale(scale * 0.85, scale * 0.85);
    drawSingleDroneSilhouette(ctx, t, lv, animTime);
    ctx.restore();
  });

  // Compact count pill above group with country color dot & red combat pulse
  const label = group.returning ? `↩ ${total}` : `${total}`;
  ctx.font = `700 ${Math.max(9.5, 11 * scale)}px "Inter", system-ui, sans-serif`;
  const tw = ctx.measureText(label).width;
  const pw = tw + 16 * scale;
  const ph = 15 * scale;
  const px = cx - pw * 0.5;
  const py = cy - (presentTypes.length >= 3 ? 25 : 19) * scale;

  ctx.fillStyle = group.inCombat ? 'rgba(130, 32, 32, 0.94)' : 'rgba(24, 30, 38, 0.90)';
  ctx.strokeStyle = group.inCombat ? '#ff6b6b' : isSelected ? '#ffe169' : '#11151a';
  ctx.lineWidth = Math.max(1.2, 1.5 * scale);
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, ph * 0.5);
  ctx.fill();
  ctx.stroke();

  // Country color indicator dot
  ctx.beginPath();
  ctx.arc(px + 6.5 * scale, py + ph * 0.5, 3.0 * scale, 0, Math.PI * 2);
  ctx.fillStyle = group.countryColor;
  ctx.fill();

  // Count text
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px + 11.5 * scale, py + ph * 0.54);

  ctx.restore();
}

function drawSingleDroneSilhouette(
  ctx: CanvasRenderingContext2D,
  type: DroneType,
  level: number,
  animTime: number
) {
  const rotorFlicker = Math.sin(animTime * 28) > 0 ? '#eef2f6' : '#cbd5e1';

  if (type === 'fpv') {
    // FPV Lv.1..3
    ctx.strokeStyle = '#141812';
    ctx.lineWidth = level >= 3 ? 3.2 : 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();

    ctx.fillStyle = level >= 3 ? '#2f3632' : level === 2 ? '#3e463e' : '#555d52';
    ctx.strokeStyle = '#141812';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-6, -3, 12, 5.5, 1.4);
    ctx.fill();
    ctx.stroke();

    // Strapped warhead underneath
    ctx.fillStyle = '#6f7c46';
    ctx.beginPath();
    ctx.ellipse(0, 5.5, level >= 3 ? 6 : 4.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c25e1e';
    ctx.beginPath();
    ctx.moveTo(4.5, 4.0);
    ctx.lineTo(9.5, 5.5);
    ctx.lineTo(4.5, 7.0);
    ctx.closePath();
    ctx.fill();

    // Rotors
    ctx.strokeStyle = rotorFlicker;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, -3.5);
    ctx.lineTo(-8, -3.5);
    ctx.moveTo(8, -3.5);
    ctx.lineTo(16, -3.5);
    ctx.stroke();
    return;
  }

  if (type === 'interceptor') {
    // Interceptor Lv.1..3
    ctx.fillStyle = level >= 3 ? '#414f5e' : level === 2 ? '#546474' : '#657584';
    ctx.strokeStyle = '#141812';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (level <= 1) {
      ctx.moveTo(-8, 3);
      ctx.lineTo(0, -8);
      ctx.lineTo(8, 3);
      ctx.lineTo(4, 7);
      ctx.lineTo(-4, 7);
    } else {
      ctx.moveTo(-13, 3);
      ctx.lineTo(2, -4);
      ctx.lineTo(14, 0);
      ctx.lineTo(2, 4);
      ctx.lineTo(-8, 9);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (level >= 3) {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(10, -1.5, 4, 3);
    }

    ctx.strokeStyle = rotorFlicker;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.stroke();
    return;
  }

  // Heavy Bomber / EW Octocopter Lv.1..3
  ctx.strokeStyle = '#141812';
  ctx.lineWidth = level >= 3 ? 4.0 : 3.2;
  ctx.beginPath();
  ctx.moveTo(-16, -1);
  ctx.lineTo(16, -1);
  ctx.stroke();

  ctx.fillStyle = level >= 3 ? '#3b4236' : '#4f5946';
  ctx.strokeStyle = '#141812';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-9, -4, 18, 7.2, 2.2);
  ctx.fill();
  ctx.stroke();

  // EW Dome on Lv.2–3
  if (level >= 2) {
    ctx.fillStyle = '#6b7568';
    ctx.beginPath();
    ctx.arc(0, -4.2, 4.2, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Suspended munitions
  ctx.fillStyle = '#2d3328';
  ctx.fillRect(-5.5, 3.5, 3.0, 5.2);
  ctx.fillRect(-1.5, 3.8, 3.0, 5.4);
  if (level >= 3) {
    ctx.fillRect(2.5, 3.5, 3.0, 5.2);
  }

  // Wide heavy rotors
  ctx.strokeStyle = rotorFlicker;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-20, -4.5);
  ctx.lineTo(-11, -4.5);
  ctx.moveTo(11, -4.5);
  ctx.lineTo(20, -4.5);
  ctx.stroke();
}
