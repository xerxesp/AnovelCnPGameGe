/**
 * Flagship Living-City Showcase Engine: 旧院北巷与周边商街 (Old Yard North Alley & Surrounding Shops)
 * Purely atmospheric, non-blocking 1940s woodcut life layer:
 * 1. Opposing vintage trams gliding along Clocktower Ave rails (gx=247 southbound, gx=251 northbound),
 *    gently ringing a brass bell and decelerating/yielding when approaching the player (never blocking/hurting).
 * 2. Distant umbrella & trenchcoat silhouette pedestrians strolling along Old Yard feeder streets,
 *    Clocktower Ave sidewalks, North Ring & Cross Ave with wet-pavement reflections.
 * 3. Dynamic micro-weather waves & localized ground-hugging mist wisps pooling in the alley corners.
 * 4. Time-responsive storefront amber/gold wet-cobble reflections dancing underneath lit shop windows.
 */

import { gridToIso } from './pathfinding';
import type { ProcessedSprite } from './isoSprites';

export interface LivingTram {
  id: string;
  railX: number;
  gy: number;
  dir: 1 | -1; // 1 = southbound (+Y), -1 = northbound (-Y)
  minY: number;
  maxY: number;
  baseSpeed: number; // tiles/sec
  speed: number;
  yielding: boolean;
  bellCooldown: number;
  yardPassBellCooldown: number;
  swayPhase: number;
  sparkTimer: number;
}

export type PedestrianStyle = 'trenchcoat' | 'umbrella_lady' | 'courier' | 'bowler';

export interface AmbientPedestrian {
  id: string;
  gx: number;
  gy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  dir: 1 | -1;
  speed: number; // tiles/sec
  pauseTimer: number;
  stridePhase: number;
  style: PedestrianStyle;
  alwaysUmbrella: boolean;
  coatColor: string;
  umbrellaColor: string;
}

export interface LocalizedMistBank {
  gx: number;
  gy: number;
  rx: number;
  ry: number;
  phase: number;
  driftAmp: number;
  driftSpeed: number;
  strength: number;
}

export interface LivingYardState {
  trams: LivingTram[];
  pedestrians: AmbientPedestrian[];
  mistBanks: LocalizedMistBank[];
}

export function createLivingYardState(): LivingYardState {
  const trams: LivingTram[] = [
    {
      id: 'tram_north_sb',
      railX: 247,
      gy: 112,
      dir: 1,
      minY: 52,
      maxY: 236,
      baseSpeed: 3.15,
      speed: 3.15,
      yielding: false,
      bellCooldown: 1.5,
      yardPassBellCooldown: 0,
      swayPhase: 0,
      sparkTimer: 0.9,
    },
    {
      id: 'tram_north_nb',
      railX: 251,
      gy: 168,
      dir: -1,
      minY: 52,
      maxY: 236,
      baseSpeed: 2.85,
      speed: 2.85,
      yielding: false,
      bellCooldown: 2.2,
      yardPassBellCooldown: 0,
      swayPhase: 1.8,
      sparkTimer: 1.4,
    },
  ];

  const pedestrians: AmbientPedestrian[] = [
    // East feeder street right outside Old Yard North Alley (immediately noticeable!)
    {
      id: 'ped_yard_f1',
      gx: 232,
      gy: 139.2,
      x0: 229,
      y0: 139.2,
      x1: 244.5,
      y1: 139.2,
      dir: 1,
      speed: 0.92,
      pauseTimer: 0,
      stridePhase: 0.4,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#1f2630',
      umbrellaColor: '#252c36',
    },
    {
      id: 'ped_yard_f2',
      gx: 241,
      gy: 143.8,
      x0: 229.5,
      y0: 143.8,
      x1: 245,
      y1: 143.8,
      dir: -1,
      speed: 0.84,
      pauseTimer: 0.6,
      stridePhase: 1.9,
      style: 'trenchcoat',
      alwaysUmbrella: false,
      coatColor: '#2a2621',
      umbrellaColor: '#1e242c',
    },
    // Quiet north-yard lane edge passersby
    {
      id: 'ped_yard_n1',
      gx: 214,
      gy: 121.2,
      x0: 196,
      y0: 121.2,
      x1: 236,
      y1: 121.2,
      dir: 1,
      speed: 0.78,
      pauseTimer: 0,
      stridePhase: 2.5,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#232429',
      umbrellaColor: '#1f2830',
    },
    {
      id: 'ped_yard_n2',
      gx: 213.4,
      gy: 164,
      x0: 213.4,
      y0: 159.5,
      x1: 213.4,
      y1: 173.5,
      dir: -1,
      speed: 0.88,
      pauseTimer: 0.4,
      stridePhase: 1.1,
      style: 'courier',
      alwaysUmbrella: false,
      coatColor: '#2b251e',
      umbrellaColor: '#242930',
    },
    // Clocktower Ave West Sidewalk (x = 245.1)
    {
      id: 'ped_ct_w1',
      gx: 245.1,
      gy: 126,
      x0: 245.1,
      y0: 96,
      x1: 245.1,
      y1: 158,
      dir: 1,
      speed: 1.02,
      pauseTimer: 0,
      stridePhase: 0.8,
      style: 'trenchcoat',
      alwaysUmbrella: true,
      coatColor: '#222831',
      umbrellaColor: '#2b2220',
    },
    {
      id: 'ped_ct_w2',
      gx: 245.1,
      gy: 172,
      x0: 245.1,
      y0: 146,
      x1: 245.1,
      y1: 214,
      dir: -1,
      speed: 0.94,
      pauseTimer: 0.3,
      stridePhase: 3.1,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#252126',
      umbrellaColor: '#1f2b2e',
    },
    // Clocktower Ave East Sidewalk (x = 254.4)
    {
      id: 'ped_ct_e1',
      gx: 254.4,
      gy: 118,
      x0: 254.4,
      y0: 92,
      x1: 254.4,
      y1: 162,
      dir: 1,
      speed: 0.98,
      pauseTimer: 0.5,
      stridePhase: 2.2,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#20262b',
      umbrellaColor: '#252c36',
    },
    {
      id: 'ped_ct_e2',
      gx: 254.4,
      gy: 184,
      x0: 254.4,
      y0: 148,
      x1: 254.4,
      y1: 216,
      dir: -1,
      speed: 1.05,
      pauseTimer: 0,
      stridePhase: 4.0,
      style: 'courier',
      alwaysUmbrella: false,
      coatColor: '#29221d',
      umbrellaColor: '#20262e',
    },
    // North Ring Boulevard (y = 108.8 & y = 114.6)
    {
      id: 'ped_nr_1',
      gx: 202,
      gy: 108.8,
      x0: 176,
      y0: 108.8,
      x1: 242,
      y1: 108.8,
      dir: 1,
      speed: 0.92,
      pauseTimer: 0,
      stridePhase: 1.6,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#262328',
      umbrellaColor: '#2d2324',
    },
    {
      id: 'ped_nr_2',
      gx: 238,
      gy: 114.6,
      x0: 194,
      y0: 114.6,
      x1: 266,
      y1: 114.6,
      dir: -1,
      speed: 0.86,
      pauseTimer: 0.9,
      stridePhase: 0.2,
      style: 'trenchcoat',
      alwaysUmbrella: false,
      coatColor: '#1f2329',
      umbrellaColor: '#242b33',
    },
    // Cross Avenue South of Yard (y = 174.6 & y = 178.4)
    {
      id: 'ped_ca_1',
      gx: 204,
      gy: 174.6,
      x0: 178,
      y0: 174.6,
      x1: 242,
      y1: 174.6,
      dir: 1,
      speed: 0.9,
      pauseTimer: 0,
      stridePhase: 2.9,
      style: 'bowler',
      alwaysUmbrella: false,
      coatColor: '#23272c',
      umbrellaColor: '#1c242b',
    },
    {
      id: 'ped_ca_2',
      gx: 230,
      gy: 178.4,
      x0: 184,
      y0: 178.4,
      x1: 242,
      y1: 178.4,
      dir: -1,
      speed: 0.96,
      pauseTimer: 0.7,
      stridePhase: 1.4,
      style: 'umbrella_lady',
      alwaysUmbrella: true,
      coatColor: '#25262c',
      umbrellaColor: '#243133',
    },
  ];

  // Localized low-lying mist ribbons hugging Old Yard alleyways, arches & avenue corners
  const mistBanks: LocalizedMistBank[] = [
    { gx: 206, gy: 132, rx: 165, ry: 68, phase: 0.2, driftAmp: 46, driftSpeed: 0.17, strength: 0.78 },
    { gx: 222, gy: 146, rx: 150, ry: 62, phase: 1.7, driftAmp: 54, driftSpeed: 0.14, strength: 0.85 },
    { gx: 236, gy: 140, rx: 175, ry: 72, phase: 3.1, driftAmp: 62, driftSpeed: 0.19, strength: 0.92 },
    { gx: 249, gy: 126, rx: 190, ry: 78, phase: 0.9, driftAmp: 58, driftSpeed: 0.15, strength: 0.76 },
    { gx: 249, gy: 164, rx: 195, ry: 82, phase: 2.4, driftAmp: 52, driftSpeed: 0.16, strength: 0.78 },
    { gx: 214, gy: 114, rx: 180, ry: 70, phase: 4.3, driftAmp: 48, driftSpeed: 0.13, strength: 0.72 },
    { gx: 214, gy: 176, rx: 175, ry: 66, phase: 5.1, driftAmp: 50, driftSpeed: 0.18, strength: 0.74 },
    { gx: 201, gy: 152, rx: 155, ry: 64, phase: 1.1, driftAmp: 44, driftSpeed: 0.15, strength: 0.8 },
  ];

  return { trams, pedestrians, mistBanks };
}

/**
 * Gentle micro-weather wave oscillating over time (drizzle <-> steady rain <-> brief squall),
 * layered lightly on top of the nocturnal clock phase so weather breathes naturally.
 */
export function computeMicroWeatherMod(
  nowMs: number,
  baseRain: number,
  baseFog: number
): { rain: number; fog: number } {
  const t = nowMs * 0.001;
  const rainWave = Math.sin(t * 0.085) * 0.13 + Math.sin(t * 0.031 + 1.4) * 0.07;
  const fogWave = Math.sin(t * 0.052 + 0.8) * 0.14 + Math.cos(t * 0.024) * 0.06;
  return {
    rain: Math.max(0.1, Math.min(1, baseRain + rainWave)),
    fog: Math.max(0.12, Math.min(1, baseFog + fogWave)),
  };
}

export function stepLivingYardState(
  state: LivingYardState,
  dt: number,
  playerX: number,
  playerY: number,
  rainIntensity: number,
  onTramBell?: (proximity: number) => void
): void {
  const clampedDt = Math.min(dt, 0.08);

  // 1. Update opposing Clocktower Ave vintage trams (yield gently to player + ring brass bell)
  for (const tram of state.trams) {
    tram.bellCooldown = Math.max(0, tram.bellCooldown - clampedDt);
    tram.yardPassBellCooldown = Math.max(0, tram.yardPassBellCooldown - clampedDt);

    const dxToPlayer = Math.abs(playerX - (tram.railX + 0.5));
    const aheadDy = (playerY - tram.gy) * tram.dir;
    const distToPlayer = Math.hypot(playerX - (tram.railX + 0.5), playerY - tram.gy);

    // Yield gracefully if player steps onto or very close ahead of the rails
    const shouldYield = dxToPlayer < 2.85 && aheadDy > -1.2 && aheadDy < 6.4;
    tram.yielding = shouldYield;

    const targetSpeed = shouldYield
      ? aheadDy < 3.6
        ? 0
        : tram.baseSpeed * 0.28
      : tram.baseSpeed;
    const accel = shouldYield ? 4.2 : 1.65;
    tram.speed += (targetSpeed - tram.speed) * Math.min(1, clampedDt * accel);
    tram.gy += tram.dir * tram.speed * clampedDt;

    if (tram.speed > 0.2) {
      tram.swayPhase += clampedDt * (2.6 + tram.speed * 0.6);
      tram.sparkTimer -= clampedDt;
    }

    // Ring brass tram bell gently when yielding for player nearby
    if (shouldYield && tram.bellCooldown <= 0 && distToPlayer < 12) {
      tram.bellCooldown = 6.5;
      onTramBell?.(Math.max(0.25, 1 - distToPlayer / 16));
    } else if (
      // Soft atmospheric bell as the tram crosses the Old Yard feeder street (gy ~ 141)
      tram.yardPassBellCooldown <= 0 &&
      Math.abs(tram.gy - 141) < 1.2 &&
      distToPlayer < 26
    ) {
      tram.yardPassBellCooldown = 14;
      onTramBell?.(Math.max(0.2, (1 - distToPlayer / 28) * 0.68));
    }

    // Smooth wrap along the Clocktower north corridor
    if (tram.dir === 1 && tram.gy > tram.maxY) {
      tram.gy = tram.minY;
    } else if (tram.dir === -1 && tram.gy < tram.minY) {
      tram.gy = tram.maxY;
    }
  }

  // 2. Update distant umbrella & trenchcoat silhouette pedestrians
  const rainHurry = 0.88 + rainIntensity * 0.32;
  for (const ped of state.pedestrians) {
    if (ped.pauseTimer > 0) {
      ped.pauseTimer -= clampedDt;
      continue;
    }
    const tx = ped.dir === 1 ? ped.x1 : ped.x0;
    const ty = ped.dir === 1 ? ped.y1 : ped.y0;
    const vx = tx - ped.gx;
    const vy = ty - ped.gy;
    const dist = Math.hypot(vx, vy);
    const step = ped.speed * rainHurry * clampedDt;
    if (dist <= step + 0.05) {
      ped.gx = tx;
      ped.gy = ty;
      ped.dir = ped.dir === 1 ? -1 : 1;
      ped.pauseTimer = 0.9 + ((ped.stridePhase * 1.37) % 1.8);
    } else {
      ped.gx += (vx / dist) * step;
      ped.gy += (vy / dist) * step;
      ped.stridePhase += clampedDt * (4.2 + rainIntensity * 1.4);
    }
  }
}

/**
 * Draw a living 1940s vintage woodcut tram gliding along Clocktower Ave rails,
 * complete with amber headlight cone, warm glowing windows, contact shadow & pantograph spark.
 */
export function drawLivingTram(
  ctx: CanvasRenderingContext2D,
  tram: LivingTram,
  sprite: ProcessedSprite | null,
  now: number,
  lampGlow: number,
  rainIntensity: number
): void {
  const p = gridToIso(tram.railX + 0.5, tram.gy + 0.5);
  const moveFactor = Math.min(1, tram.speed / tram.baseSpeed);
  const bobY = Math.sin(tram.swayPhase * 2) * 0.85 * moveFactor;
  const tilt = Math.sin(tram.swayPhase) * 0.008 * moveFactor;

  ctx.save();
  // Grounded elongated tram undercarriage contact shadow along the rails
  const shadowDir = tram.dir === 1 ? -1 : 1;
  ctx.fillStyle = 'rgba(6, 9, 14, 0.56)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 7, 74, 26, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Amber headlight beam cone sweeping ahead across the wet basalt cobblestones
  const headX = p.x + (tram.dir === 1 ? -48 : 48);
  const headY = p.y - 20 + bobY;
  const beamEndX = p.x + (tram.dir === 1 ? -186 : 186);
  const beamEndY = p.y + (tram.dir === 1 ? 66 : -94);
  if (lampGlow > 0.12) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const coneGrad = ctx.createLinearGradient(headX, headY, beamEndX, beamEndY);
    coneGrad.addColorStop(0, `rgba(255, 224, 148, ${(0.34 * lampGlow).toFixed(3)})`);
    coneGrad.addColorStop(0.55, `rgba(246, 194, 104, ${(0.14 * lampGlow).toFixed(3)})`);
    coneGrad.addColorStop(1, 'rgba(240, 178, 88, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 6);
    ctx.lineTo(beamEndX + 26, beamEndY - 30);
    ctx.lineTo(beamEndX - 26, beamEndY + 32);
    ctx.lineTo(headX, headY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Soft warm cabin window reflection cast onto the wet street beside the tram
  if (lampGlow > 0.15) {
    const winRefGrad = ctx.createRadialGradient(p.x, p.y + 10, 6, p.x, p.y + 10, 88);
    winRefGrad.addColorStop(0, `rgba(244, 188, 92, ${(0.22 * lampGlow).toFixed(3)})`);
    winRefGrad.addColorStop(1, 'rgba(232, 162, 68, 0)');
    ctx.fillStyle = winRefGrad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 86, 34, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sprite) {
    const targetW = 212;
    const drawH = (sprite.height / sprite.width) * targetW;
    ctx.save();
    ctx.translate(p.x, p.y + 16 + bobY);
    ctx.rotate(tilt);
    // Align tram face cleanly to N-S rail axis
    if (tram.dir === -1) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite.canvas, -targetW * 0.5, -drawH, targetW, drawH);
    ctx.restore();

    // Warm headlamp pinpoint
    if (lampGlow > 0.12) {
      const hg = ctx.createRadialGradient(headX, headY, 2, headX, headY, 26);
      hg.addColorStop(0, `rgba(255, 244, 198, ${(0.82 * lampGlow).toFixed(3)})`);
      hg.addColorStop(1, 'rgba(255, 200, 102, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(headX, headY, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional wet-wire pantograph spark fleck while moving in rain
    if (moveFactor > 0.45 && rainIntensity > 0.25 && tram.sparkTimer <= 0.14) {
      const pulse = 0.55 + Math.sin(now * 0.04) * 0.45;
      const sx = p.x + shadowDir * 10;
      const sy = p.y + 16 - drawH * 0.94 + bobY;
      const sg = ctx.createRadialGradient(sx, sy, 0.8, sx, sy, 16 * pulse);
      sg.addColorStop(0, 'rgba(220, 240, 255, 0.85)');
      sg.addColorStop(1, 'rgba(130, 192, 245, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (tram.sparkTimer <= 0) {
        tram.sparkTimer = 2.6 + Math.random() * 3.8;
      }
    }
  } else {
    // Crisp dark-lacquer vintage streetcar loading fallback
    ctx.fillStyle = '#3c2d23';
    ctx.strokeStyle = '#12100d';
    ctx.lineWidth = 1.6;
    ctx.fillRect(p.x - 48, p.y - 68 + bobY, 96, 58);
    ctx.strokeRect(p.x - 48, p.y - 68 + bobY, 96, 58);
  }
  ctx.restore();
}

/**
 * Draw a distant 1940s woodcut-style pedestrian silhouette (trenchcoat, bowler, courier,
 * or umbrella lady) with subtle stride cycle, wet-cobble reflection & umbrella rain drip.
 */
export function drawAmbientPedestrian(
  ctx: CanvasRenderingContext2D,
  ped: AmbientPedestrian,
  now: number,
  lampGlow: number,
  rainIntensity: number
): void {
  const p = gridToIso(ped.gx, ped.gy);
  const moving = ped.pauseTimer <= 0;
  const stride = moving ? Math.sin(ped.stridePhase) : 0;
  const bob = moving ? Math.abs(Math.cos(ped.stridePhase)) * 1.4 : 0;
  const hasUmbrella = ped.alwaysUmbrella || rainIntensity > 0.34;
  const scale = 1.36;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(scale, scale);

  // Faint wet-cobblestone silhouette reflection beneath boots
  ctx.fillStyle = 'rgba(10, 14, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contact shadow
  ctx.fillStyle = 'rgba(6, 8, 12, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 9, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs with gentle pendulum stride
  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -11 - bob);
  ctx.lineTo(-2 - stride * 4.5, 0.5);
  ctx.moveTo(2, -11 - bob);
  ctx.lineTo(2 + stride * 4.5, 0.5);
  ctx.stroke();

  // Belted 1940s overcoat / dress silhouette with ink contour
  ctx.fillStyle = ped.coatColor;
  ctx.strokeStyle = '#0e1014';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (ped.style === 'umbrella_lady') {
    ctx.moveTo(-4.8, -28 - bob);
    ctx.lineTo(4.8, -28 - bob);
    ctx.lineTo(8.5, -6 - bob);
    ctx.lineTo(-8.5, -6 - bob);
  } else {
    ctx.moveTo(-6, -29 - bob);
    ctx.lineTo(6, -29 - bob);
    ctx.lineTo(7.5, -8 - bob);
    ctx.lineTo(-7.5, -8 - bob);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle gaslamp shoulder rim highlight
  if (lampGlow > 0.2) {
    ctx.strokeStyle = `rgba(232, 198, 134, ${(0.22 * lampGlow).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5.5, -28.5 - bob);
    ctx.lineTo(5.5, -28.5 - bob);
    ctx.stroke();
  }

  // Head + vintage hat
  ctx.fillStyle = '#c8b498';
  ctx.beginPath();
  ctx.arc(0, -33.5 - bob, 3.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14171d';
  if (ped.style === 'bowler') {
    ctx.beginPath();
    ctx.ellipse(0, -36 - bob, 5.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -36.5 - bob, 3.4, Math.PI, 0);
    ctx.fill();
  } else if (ped.style === 'courier') {
    ctx.beginPath();
    ctx.ellipse(0.8, -36 - bob, 4.6, 1.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (ped.style === 'trenchcoat') {
    // Classic fedora brim
    ctx.beginPath();
    ctx.ellipse(0, -35.8 - bob, 6.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3, -39.5 - bob, 6, 3.8);
  }

  // Domed 1940s rain umbrella with woodcut ribs & subtle gaslamp sheen
  if (hasUmbrella) {
    const tilt = Math.sin(now * 0.002 + ped.stridePhase * 0.5) * 0.05;
    ctx.save();
    ctx.translate(0, -38 - bob);
    ctx.rotate(tilt);

    ctx.strokeStyle = '#1b1a18';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -9);
    ctx.stroke();

    ctx.fillStyle = ped.umbrellaColor;
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, 1, 13.5, Math.PI * 1.06, -Math.PI * 0.06);
    ctx.quadraticCurveTo(0, -2.5, -13.2, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle rain-slick rim sheen catching gaslamps
    ctx.strokeStyle = `rgba(196, 212, 226, ${(0.22 + 0.16 * lampGlow).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 1, 12.2, Math.PI * 1.18, Math.PI * 1.62);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw localized low-lying 1940s woodcut mist ribbons pooled around Old Yard alleyways
 * and the surrounding Clocktower Ave storefronts.
 */
export function drawLocalizedYardMist(
  ctx: CanvasRenderingContext2D,
  mistBanks: LocalizedMistBank[],
  now: number,
  fogIntensity: number,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number
): void {
  if (fogIntensity <= 0.08) return;
  ctx.save();
  const t = now * 0.001;
  for (const bank of mistBanks) {
    const p = gridToIso(bank.gx + 0.5, bank.gy + 0.5);
    const sx = (p.x - camCenterX) * zoom + viewW * 0.5;
    const sy = (p.y - camCenterY) * zoom + viewH * 0.5;
    if (sx < -320 || sx > viewW + 320 || sy < -220 || sy > viewH + 220) continue;

    const driftX = Math.sin(t * bank.driftSpeed + bank.phase) * bank.driftAmp;
    const driftY = Math.cos(t * bank.driftSpeed * 0.72 + bank.phase) * (bank.driftAmp * 0.25);
    const cx = p.x + driftX;
    const cy = p.y + driftY;
    const alpha = 0.072 * fogIntensity * bank.strength * (0.86 + Math.sin(t * 0.35 + bank.phase) * 0.14);

    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, bank.rx);
    grad.addColorStop(0, `rgba(176, 196, 214, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(154, 176, 198, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(154, 176, 198, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, bank.rx, bank.ry, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw dancing wet-cobblestone storefront light reflections cast directly in front of
 * lit 1940s shop facades; intensity tracks nocturnal phase & ripples faster in heavy rain.
 */
export function drawStorefrontWetReflection(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  targetW: number,
  lampGlow: number,
  rainIntensity: number,
  now: number,
  seed: number
): void {
  if (lampGlow <= 0.14) return;
  const wetGain = 0.48 + rainIntensity * 0.58;
  const flick = 0.9 + Math.sin(now * 0.0046 + seed * 1.7) * 0.1;
  const alpha = Math.min(0.28, 0.17 * lampGlow * wetGain * flick);
  const rx = Math.max(28, targetW * 0.26);
  const ry = Math.max(10, targetW * 0.1);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const refGrad = ctx.createRadialGradient(
    anchorX - targetW * 0.1,
    anchorY + 12,
    3,
    anchorX - targetW * 0.1,
    anchorY + 12,
    rx
  );
  refGrad.addColorStop(0, `rgba(248, 194, 102, ${alpha.toFixed(3)})`);
  refGrad.addColorStop(0.6, `rgba(218, 148, 62, ${(alpha * 0.42).toFixed(3)})`);
  refGrad.addColorStop(1, 'rgba(218, 148, 62, 0)');
  ctx.fillStyle = refGrad;
  ctx.beginPath();
  ctx.ellipse(anchorX - targetW * 0.1, anchorY + 12, rx, ry, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal rain-rippled reflection shimmer bands across wet cobblestones
  if (rainIntensity > 0.22) {
    ctx.strokeStyle = `rgba(255, 214, 128, ${(alpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const shimmer = Math.sin(now * (0.006 + rainIntensity * 0.005) + seed + i * 2.1) * 6;
      const sy = anchorY + 7 + i * 4.5;
      const sw = rx * (0.46 - i * 0.08);
      ctx.beginPath();
      ctx.moveTo(anchorX - targetW * 0.1 - sw + shimmer * 0.4, sy);
      ctx.lineTo(anchorX - targetW * 0.1 + sw + shimmer * 0.4, sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}
