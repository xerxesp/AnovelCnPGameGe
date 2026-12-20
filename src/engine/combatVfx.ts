/**
 * 1940s European Woodcut / Printmaking Tactical Combat VFX Renderer
 * Renders rich in-world animations for every player skill, persuasion roll,
 * mechanism trap, status effect, and enemy attack directly on the live isometric canvas.
 */

import type { GridPoint, ScreenPoint } from './pathfinding';
import type { CombatSkillAnim } from './tacticalCombat';

type IsoProjectFn = (gx: number, gy: number) => ScreenPoint;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Deterministic pseudo-random helper for repeatable woodcut spark/puff scatter */
function hashSeed(id: string, idx: number): number {
  let h = 2166136261 ^ idx;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Compute cumulative damped screen shake offset from active high-impact combat animations.
 */
export function computeCombatScreenShake(
  anims: CombatSkillAnim[],
  now: number
): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  for (const a of anims) {
    if (!a.shakePx || a.shakePx <= 0) continue;
    const age = now - a.createdAt;
    if (age < 0 || age > a.durationMs) continue;
    const p = age / a.durationMs;
    // Trigger shake primarily around the impact moment (projectiles peak near p=0.35..0.55)
    const peak = a.kind === 'offer_drink' ? 0.42 : a.kind === 'whistle' ? 0.12 : 0.08;
    const rel = p < peak ? p / Math.max(0.01, peak) : 1 - (p - peak) / Math.max(0.01, 1 - peak);
    const amp = a.shakePx * Math.max(0, rel * rel);
    const freq = 0.055;
    sx += Math.sin(age * freq + hashSeed(a.id, 1) * 6.28) * amp;
    sy += Math.cos(age * freq * 1.17 + hashSeed(a.id, 2) * 6.28) * amp * 0.72;
  }
  return { x: sx, y: sy };
}

/**
 * Compute crisp hit-stop recoil displacement & brief woodcut flash tint for player or officer sprite.
 */
export function computeHitFlash(
  anims: CombatSkillAnim[],
  target: 'player' | 'enemy',
  now: number
): { recoilX: number; recoilY: number; flashAlpha: number; flashColor: string } {
  let recoilX = 0;
  let recoilY = 0;
  let flashAlpha = 0;
  let flashColor = '#f4ead2';

  for (const a of anims) {
    if (a.hitTarget !== target) continue;
    const age = now - a.createdAt;
    if (age < 0 || age > a.durationMs) continue;
    const p = age / a.durationMs;
    const startP = a.kind === 'offer_drink' ? 0.36 : 0;
    if (p < startP) continue;
    const lp = clamp01((p - startP) / (1 - startP));
    const decay = Math.pow(1 - lp, 2.2);

    const dirX = a.toGx - a.fromGx;
    const dirY = a.toGy - a.fromGy;
    const isoDx = dirX - dirY;
    const sign = isoDx >= 0 ? 1 : -1;

    if (a.kind === 'strike' || a.kind === 'enemy_baton' || a.kind === 'tripwire_trigger') {
      const mag = (a.variant === 'crit' || a.variant === 'elite' ? 11 : 7) * decay;
      recoilX += Math.sin(lp * Math.PI) * mag * (a.kind === 'tripwire_trigger' ? -0.35 : sign);
      recoilY -= Math.sin(lp * Math.PI) * mag * 0.32;
      if (lp < 0.38) {
        const fa = (1 - lp / 0.38) * 0.65;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = a.kind === 'strike' ? '#fff4d4' : '#c94338';
        }
      }
    } else if (a.kind === 'poison_tick' || (a.kind === 'offer_drink' && a.variant?.startsWith('poison'))) {
      recoilX += Math.sin(lp * Math.PI * 4) * 3.5 * decay;
      if (lp < 0.5) {
        const fa = (1 - lp / 0.5) * 0.45;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#89c452';
        }
      }
    } else if (a.kind === 'offer_drink') {
      recoilX += Math.sin(lp * Math.PI * 3) * 3 * decay;
      if (lp < 0.45) {
        const fa = (1 - lp / 0.45) * 0.38;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = a.variant?.startsWith('sleep') ? '#96bfd6' : '#e39a54';
        }
      }
    } else if (a.kind === 'persuade_ok') {
      recoilX += Math.sin(lp * Math.PI) * 5 * decay * sign;
      if (lp < 0.42) {
        const fa = (1 - lp / 0.42) * 0.48;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#ecc86c';
        }
      }
    } else if (a.kind === 'whistle') {
      recoilX += Math.sin(lp * Math.PI * 6) * 5.2 * decay;
      if (lp < 0.48) {
        const fa = (1 - lp / 0.48) * 0.42;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#d45a4a';
        }
      }
    } else if (a.kind === 'enemy_block') {
      recoilX += Math.sin(lp * Math.PI) * 4 * decay * sign;
      if (lp < 0.32) {
        const fa = (1 - lp / 0.32) * 0.42;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#e6c26c';
        }
      }
    }
  }

  return { recoilX, recoilY, flashAlpha, flashColor };
}

function drawWoodcutStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  rays: number,
  rot: number,
  fill: string,
  stroke: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = rot + (i * Math.PI) / rays;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawSmokePuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25, 23, 20, 0.42)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.92);
  ctx.stroke();
  ctx.restore();
}

function drawInkDie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  pips: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = clamp01(alpha);
  const h = size * 0.5;
  ctx.fillStyle = '#f2e6cc';
  ctx.strokeStyle = '#191714';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-h, -h, size, size);
  ctx.strokeRect(-h, -h, size, size);

  ctx.fillStyle = pips >= 5 ? '#8c2e26' : '#191714';
  const dot = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.arc(dx * size * 0.25, dy * size * 0.25, size * 0.085, 0, Math.PI * 2);
    ctx.fill();
  };
  if (pips % 2 === 1) dot(0, 0);
  if (pips >= 2) {
    dot(-1, -1);
    dot(1, 1);
  }
  if (pips >= 4) {
    dot(1, -1);
    dot(-1, 1);
  }
  if (pips === 6) {
    dot(-1, 0);
    dot(1, 0);
  }
  ctx.restore();
}

function drinkColors(variant?: string): { primary: string; light: string; dark: string; glyph: string } {
  if (variant?.startsWith('sleep')) {
    return { primary: '#6e9fbd', light: '#bddae8', dark: '#294254', glyph: 'Z' };
  }
  if (variant?.startsWith('spicy')) {
    return { primary: '#d97b38', light: '#f4c28e', dark: '#5e2912', glyph: '炎' };
  }
  return { primary: '#7eb849', light: '#c3e896', dark: '#2b4717', glyph: '毒' };
}

function drawGroundRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  color: string,
  lineWidth: number,
  alpha: number,
  dash?: number[]
) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawFlyingBottle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  colors: { primary: string; light: string; dark: string }
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Bottle body
  ctx.fillStyle = colors.dark;
  ctx.strokeStyle = '#191714';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-5.5, -6, 11, 13, 3);
  ctx.fill();
  ctx.stroke();
  // Liquid level inside
  ctx.fillStyle = colors.primary;
  ctx.fillRect(-4.2, -1, 8.4, 6.8);
  // Glass highlight
  ctx.fillStyle = colors.light;
  ctx.fillRect(-3.4, -3, 1.8, 7.5);
  // Neck & cork
  ctx.fillStyle = colors.dark;
  ctx.fillRect(-2.4, -10.5, 4.8, 5);
  ctx.strokeRect(-2.4, -10.5, 4.8, 5);
  ctx.fillStyle = '#c59b45';
  ctx.fillRect(-2.6, -12.5, 5.2, 2.5);
  ctx.restore();
}

function drawBrassCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  spin: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const w = Math.max(1.8, Math.abs(Math.cos(spin)) * r);
  ctx.fillStyle = '#dfb556';
  ctx.strokeStyle = '#191714';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(x, y, w, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (w > 3.2) {
    ctx.fillStyle = '#fff0c2';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.25, y - r * 0.25, w * 0.28, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAnimatedSkill(
  ctx: CanvasRenderingContext2D,
  a: CombatSkillAnim,
  gridToIso: IsoProjectFn,
  now: number
) {
  const age = now - a.createdAt;
  if (age < 0 || age > a.durationMs) return;
  const p = age / a.durationMs;
  const from = gridToIso(a.fromGx + 0.5, a.fromGy + 0.5);
  const to = gridToIso(a.toGx + 0.5, a.toGy + 0.5);

  switch (a.kind) {
    case 'move_dash': {
      // Ink dust puffs & tapered motion lines behind detective step
      const ep = easeOutQuad(p);
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.65;
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        const off = i * 8;
        ctx.beginPath();
        ctx.moveTo(from.x + off * 0.4, from.y - 6 + off * 0.5);
        ctx.lineTo(from.x + dx * ep + off * 0.4, from.y + dy * ep - 6 + off * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const sp = clamp01(p * 1.25 - i * 0.08);
        const rx = from.x + (hashSeed(a.id, i) - 0.5) * 28 + dx * (i / 10);
        const ry = from.y - sp * 12 + (hashSeed(a.id, i + 10) - 0.5) * 10 + dy * (i / 10);
        drawSmokePuff(ctx, rx, ry, 4.5 + sp * 6, '#d9cfba', (1 - sp) * 0.55);
      }
      drawGroundRing(ctx, to.x, to.y, 12 + ep * 18, '#87bedc', 1.5, (1 - p) * 0.65);
      break;
    }

    case 'brew_drink': {
      const c = drinkColors(a.variant);
      const ep = easeOutCubic(p);
      // Swirling alchemy floor ring & rising vapor column
      drawGroundRing(ctx, from.x, from.y, 14 + ep * 24, c.primary, 2, (1 - p) * 0.85, [6, 4]);
      drawGroundRing(ctx, from.x, from.y, 10 + ep * 16, c.light, 1.3, (1 - p) * 0.65);
      // Swirling flask glow arc orbiting waist height
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = c.light;
      ctx.lineWidth = 2.4;
      const ang = p * Math.PI * 3.5;
      ctx.beginPath();
      ctx.ellipse(from.x, from.y - 34, 22, 9, 0, ang, ang + Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
      // Rising ink-rimmed potion bubbles
      for (let i = 0; i < 11; i++) {
        const bp = clamp01(p * 1.18 - i * 0.06);
        const swirl = bp * 4.5 + i * 0.85;
        const bx = from.x + Math.cos(swirl) * (10 + hashSeed(a.id, i) * 14);
        const by = from.y - 16 - bp * 76 - hashSeed(a.id, i + 20) * 14;
        const br = 2.8 + hashSeed(a.id, i + 30) * 3.8 * (1 - bp * 0.45);
        ctx.save();
        ctx.globalAlpha = (1 - bp) * 0.92;
        ctx.fillStyle = i % 3 === 0 ? c.light : c.primary;
        ctx.strokeStyle = '#191714';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'offer_drink': {
      const c = drinkColors(a.variant);
      const flightEnd = 0.4;
      if (p < flightEnd) {
        const fp = p / flightEnd;
        const arcH = 56 + Math.hypot(to.x - from.x, to.y - from.y) * 0.22;
        const bx = from.x + (to.x - from.x) * fp;
        const by = from.y - 36 + (to.y - from.y) * fp - Math.sin(fp * Math.PI) * arcH;
        // Floor shadow under tossed bottle
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = '#141210';
        ctx.beginPath();
        ctx.ellipse(bx, from.y + (to.y - from.y) * fp, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Trailing liquid droplets
        for (let t = 1; t <= 4; t++) {
          const tp = Math.max(0, fp - t * 0.055);
          const tx = from.x + (to.x - from.x) * tp;
          const ty = from.y - 36 + (to.y - from.y) * tp - Math.sin(tp * Math.PI) * arcH;
          ctx.save();
          ctx.globalAlpha = 0.55 - t * 0.11;
          ctx.fillStyle = c.primary;
          ctx.beginPath();
          ctx.arc(tx, ty, 3.2 - t * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawFlyingBottle(ctx, bx, by, fp * Math.PI * 3.2, c);
      } else {
        const ip = (p - flightEnd) / (1 - flightEnd);
        const eip = easeOutCubic(ip);
        const impactY = to.y - 42;
        // Splash rings on ground & chest
        drawGroundRing(ctx, to.x, to.y, 12 + eip * 46, c.primary, 2.6, (1 - ip) * 0.9);
        drawGroundRing(ctx, to.x, to.y, 8 + eip * 32, c.light, 1.6, (1 - ip) * 0.72, [5, 4]);
        drawWoodcutStarburst(
          ctx,
          to.x,
          impactY,
          8 + eip * 12,
          18 + eip * 30,
          9,
          ip * 0.6,
          c.light,
          '#191714',
          (1 - ip) * 0.85
        );
        // Flying splash droplets
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + hashSeed(a.id, i) * 0.5;
          const spd = 22 + hashSeed(a.id, i + 10) * 44;
          const dx = Math.cos(ang) * spd * eip;
          const dy = Math.sin(ang) * spd * 0.65 * eip + ip * ip * 38;
          ctx.save();
          ctx.globalAlpha = (1 - ip) * 0.9;
          ctx.fillStyle = i % 2 === 0 ? c.primary : c.light;
          ctx.strokeStyle = '#191714';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(to.x + dx, impactY + dy, 3.6 * (1 - ip * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // Bold rising effect sigil
        ctx.save();
        ctx.globalAlpha = (1 - ip) * 0.95;
        ctx.font = 'bold 20px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#191714';
        ctx.lineWidth = 3.5;
        const gy = impactY - 18 - eip * 34;
        ctx.strokeText(c.glyph, to.x, gy);
        ctx.fillStyle = c.light;
        ctx.fillText(c.glyph, to.x, gy);
        ctx.restore();
      }
      break;
    }

    case 'distraction': {
      const flightEnd = 0.46;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const arcH = 52 + dist * 0.25;
      if (p < flightEnd) {
        const fp = p / flightEnd;
        const cx = from.x + (to.x - from.x) * fp;
        const cy = from.y - 38 + (to.y - from.y) * fp - Math.sin(fp * Math.PI) * arcH;
        // Ground shadow
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#141210';
        ctx.beginPath();
        ctx.ellipse(cx, from.y + (to.y - from.y) * fp, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Faint dashed arc trace
        ctx.save();
        ctx.globalAlpha = 0.38;
        ctx.strokeStyle = '#f0cc75';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const sp = (s / 12) * fp;
          const sx = from.x + (to.x - from.x) * sp;
          const sy = from.y - 38 + (to.y - from.y) * sp - Math.sin(sp * Math.PI) * arcH;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        drawBrassCoin(ctx, cx, cy, 5.5, fp * Math.PI * 8, 1);
      } else {
        const ip = (p - flightEnd) / (1 - flightEnd);
        const bounceH = Math.abs(Math.sin(ip * Math.PI * 2.5)) * 14 * (1 - ip);
        drawBrassCoin(ctx, to.x, to.y - 4 - bounceH, 5.2, ip * Math.PI * 6, 1 - ip * 0.35);
        // Triple concentric acoustic clink ripples
        for (let r = 0; r < 3; r++) {
          const rp = clamp01(ip * 1.4 - r * 0.22);
          if (rp <= 0) continue;
          drawGroundRing(
            ctx,
            to.x,
            to.y,
            6 + easeOutCubic(rp) * 64,
            r === 0 ? '#f4d98e' : '#c59b45',
            2.1 - r * 0.45,
            (1 - rp) * 0.9
          );
        }
        // Glinting star tick above coin
        if (ip < 0.55) {
          drawWoodcutStarburst(
            ctx,
            to.x,
            to.y - 10 - bounceH,
            2,
            11 * (1 - ip / 0.55),
            4,
            Math.PI * 0.25,
            '#fff0c2',
            '#8c6419',
            1 - ip / 0.55
          );
        }
      }
      break;
    }

    case 'tripwire': {
      const ep = easeOutCubic(p);
      // Tossing pegs & snapping brass wire tight across isometric tile
      const lx = to.x - 26;
      const rx = to.x + 26;
      const ly = to.y - 2;
      const ry = to.y + 4;
      const drop = Math.max(0, 1 - p * 2.6) * 28;
      // Flying stake shadows
      if (p < 0.5) {
        const sp = p / 0.5;
        drawBrassCoin(
          ctx,
          from.x + (to.x - from.x) * sp,
          from.y - 24 + (to.y - from.y) * sp - Math.sin(sp * Math.PI) * 32,
          3.2,
          sp * 6,
          1
        );
      }
      // Stakes snapping in
      ctx.save();
      ctx.globalAlpha = clamp01(p * 3) * (1 - p * 0.25);
      ctx.fillStyle = '#c59b45';
      ctx.strokeStyle = '#191714';
      ctx.lineWidth = 1.4;
      ctx.fillRect(lx - 2.5, ly - 10 - drop, 5, 11);
      ctx.strokeRect(lx - 2.5, ly - 10 - drop, 5, 11);
      ctx.fillRect(rx - 2.5, ry - 10 - drop, 5, 11);
      ctx.strokeRect(rx - 2.5, ry - 10 - drop, 5, 11);
      ctx.restore();
      if (p > 0.25) {
        const wp = clamp01((p - 0.25) / 0.75);
        const twang = Math.sin(wp * Math.PI * 5) * 6 * (1 - wp);
        ctx.save();
        ctx.globalAlpha = 1 - wp * 0.35;
        ctx.strokeStyle = '#f2d079';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(lx, ly - 5);
        ctx.quadraticCurveTo(to.x, to.y + twang, rx, ry - 5);
        ctx.stroke();
        ctx.restore();
        // Metallic glint ticks
        drawGroundRing(ctx, to.x, to.y, 8 + ep * 30, '#e39a54', 1.6, (1 - wp) * 0.8, [4, 4]);
      }
      break;
    }

    case 'smoke': {
      const ep = easeOutCubic(p);
      // Glass vial shatter flash at feet
      if (p < 0.28) {
        const sp = p / 0.28;
        drawWoodcutStarburst(ctx, from.x, from.y - 6, 4, 24 * sp, 8, sp * 0.5, '#f2e8d4', '#191714', 1 - sp);
      }
      // Expanding double pressure ring on floor
      drawGroundRing(ctx, from.x, from.y, 12 + ep * 74, '#cfd6da', 2.4, (1 - p) * 0.85);
      drawGroundRing(ctx, from.x, from.y, 6 + ep * 52, '#5a626b', 1.8, (1 - p) * 0.7, [8, 5]);
      // Billowing layered 1940s woodcut smoke clouds
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + hashSeed(a.id, i) * 0.55;
        const reach = (18 + hashSeed(a.id, i + 10) * 52) * ep;
        const px = from.x + Math.cos(ang) * reach;
        const py = from.y - 12 + Math.sin(ang) * reach * 0.48 - ep * (14 + hashSeed(a.id, i + 20) * 26);
        const rad = (10 + hashSeed(a.id, i + 30) * 16) * (0.55 + ep * 0.85);
        const shade = i % 3 === 0 ? '#e4dfd3' : i % 3 === 1 ? '#b7c0c7' : '#737d87';
        drawSmokePuff(ctx, px, py, rad, shade, (1 - p) * 0.68);
      }
      break;
    }

    case 'strike': {
      const isCrit = a.variant === 'crit';
      const ep = easeOutCubic(p);
      const fx = from.x;
      const fy = from.y - 42;
      const tx = to.x;
      const ty = to.y - 44;
      const ang = Math.atan2(ty - fy, tx - fx);
      const len = Math.hypot(tx - fx, ty - fy) + 46;
      const spread = isCrit ? 0.46 : 0.34;
      // Blinding halftone warm-ivory brass flashlight beam cone!
      ctx.save();
      ctx.globalAlpha = Math.sin(clamp01(p * 1.15) * Math.PI) * (isCrit ? 0.88 : 0.72);
      const grad = ctx.createLinearGradient(fx, fy, tx, ty);
      grad.addColorStop(0, '#fff7dc');
      grad.addColorStop(0.55, isCrit ? 'rgba(244, 212, 126, 0.75)' : 'rgba(241, 231, 210, 0.62)');
      grad.addColorStop(1, 'rgba(241, 231, 210, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang - spread) * len, fy + Math.sin(ang - spread) * len);
      ctx.lineTo(fx + Math.cos(ang + spread) * len, fy + Math.sin(ang + spread) * len);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Woodcut impact starburst on officer!
      drawWoodcutStarburst(
        ctx,
        tx,
        ty,
        isCrit ? 12 + ep * 12 : 8 + ep * 8,
        isCrit ? 34 + ep * 38 : 22 + ep * 24,
        isCrit ? 12 : 9,
        p * 0.85,
        isCrit ? '#f7d272' : '#f4ead2',
        '#8c2e26',
        1 - p
      );
      if (isCrit) {
        drawWoodcutStarburst(
          ctx,
          tx,
          ty,
          6,
          20 + ep * 28,
          6,
          -p * 1.2,
          '#fff8e0',
          '#191714',
          (1 - p) * 0.9
        );
      }
      // Flying brass sparks
      for (let i = 0; i < (isCrit ? 12 : 8); i++) {
        const sang = ang + (hashSeed(a.id, i) - 0.5) * 1.8;
        const spd = (28 + hashSeed(a.id, i + 10) * 52) * ep;
        const sx = tx + Math.cos(sang) * spd;
        const sy = ty + Math.sin(sang) * spd;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = isCrit ? '#f7cf6a' : '#fff1d1';
        ctx.lineWidth = isCrit ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.moveTo(tx + Math.cos(sang) * spd * 0.55, ty + Math.sin(sang) * spd * 0.55);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.restore();
      }
      drawGroundRing(ctx, to.x, to.y, 14 + ep * (isCrit ? 52 : 34), '#f0cd75', 2, (1 - p) * 0.85);
      break;
    }

    case 'guard': {
      const ep = easeOutCubic(p);
      // Rotating brass crest double rings around the detective
      drawGroundRing(ctx, from.x, from.y, 18 + ep * 22, '#d9b265', 2.4, (1 - p) * 0.9);
      drawGroundRing(ctx, from.x, from.y, 12 + ep * 30, '#8ec2a4', 1.5, (1 - p) * 0.72, [6, 4]);
      // Etched 1940s heraldic shield silhouette rising in front of detective
      const sy = from.y - 40 - ep * 8;
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
      ctx.translate(from.x, sy);
      const sc = 0.75 + ep * 0.35;
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(217, 178, 101, 0.28)';
      ctx.strokeStyle = '#f0d38c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, -12);
      ctx.quadraticCurveTo(15, 6, 0, 18);
      ctx.quadraticCurveTo(-15, 6, -14, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center crosshatch line
      ctx.strokeStyle = '#191714';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 14);
      ctx.moveTo(-10, -2);
      ctx.lineTo(10, -2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'escape': {
      const ok = a.variant === 'ok';
      const ep = easeOutCubic(p);
      if (ok) {
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.globalAlpha = (1 - p) * (0.52 - i * 0.1);
          ctx.strokeStyle = '#f1e7d2';
          ctx.lineWidth = 3 - i * 0.4;
          const off = i * 16 * ep;
          ctx.beginPath();
          ctx.moveTo(from.x - 22 + off, from.y - 12 - i * 14);
          ctx.lineTo(from.x + 28 + off, from.y - 24 - i * 14);
          ctx.stroke();
          ctx.restore();
        }
        for (let i = 0; i < 9; i++) {
          const ang = (i / 9) * Math.PI * 2;
          drawSmokePuff(
            ctx,
            from.x + Math.cos(ang) * (10 + ep * 38),
            from.y - 18 + Math.sin(ang) * (8 + ep * 18),
            7 + ep * 12,
            '#cfd6da',
            (1 - p) * 0.62
          );
        }
      } else {
        drawWoodcutStarburst(ctx, from.x, from.y - 36, 8, 22 + ep * 14, 7, p, '#d46354', '#191714', (1 - p) * 0.85);
      }
      break;
    }

    case 'persuade_ok': {
      const ep = easeOutCubic(p);
      const flightEnd = 0.45;
      if (p < flightEnd) {
        const fp = p / flightEnd;
        const arcH = 44 + Math.hypot(to.x - from.x, to.y - from.y) * 0.18;
        // Flowing golden parchment speech ribbon travelling player -> officer
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = a.variant === 'truth' ? '#b83c32' : '#e6c26c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let s = 0; s <= 14; s++) {
          const sp = (s / 14) * fp;
          const sx = from.x + (to.x - from.x) * sp;
          const sy = from.y - 46 + (to.y - from.y) * sp - Math.sin(sp * Math.PI) * arcH;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
        const px = from.x + (to.x - from.x) * fp;
        const py = from.y - 46 + (to.y - from.y) * fp - Math.sin(fp * Math.PI) * arcH;
        if (a.variant === 'bribe') {
          drawBrassCoin(ctx, px - 6, py - 4, 6, fp * 14, 1);
          drawBrassCoin(ctx, px + 7, py + 2, 5.5, fp * 11 + 1.2, 1);
        } else {
          // Twin tumbling ivory 2d6 dice!
          drawInkDie(ctx, px - 8, py - 4, 13, fp * 8, 5, 1);
          drawInkDie(ctx, px + 8, py + 4, 13, -fp * 9, 6, 1);
        }
      } else {
        const ip = (p - flightEnd) / (1 - flightEnd);
        const eip = easeOutCubic(ip);
        const ty = to.y - 52;
        const accent = a.variant === 'truth' ? '#c94338' : '#e8c468';
        // Expanding golden wax-seal / harmonic persuasion shockwave!
        drawGroundRing(ctx, to.x, to.y, 12 + eip * 56, accent, 2.5, (1 - ip) * 0.9);
        drawGroundRing(ctx, to.x, to.y, 6 + eip * 38, '#f5e7c4', 1.6, (1 - ip) * 0.78, [5, 4]);
        drawWoodcutStarburst(ctx, to.x, ty, 10 + eip * 12, 22 + eip * 28, 8, ip * 0.7, '#f5dfa0', accent, (1 - ip) * 0.88);
        // Spinning seal stamp / coins scatter
        if (a.variant === 'bribe') {
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            drawBrassCoin(
              ctx,
              to.x + Math.cos(ang) * eip * 34,
              ty + Math.sin(ang) * eip * 18 + ip * ip * 26,
              4.6,
              ip * 10 + i,
              1 - ip
            );
          }
        } else {
          ctx.save();
          ctx.globalAlpha = (1 - ip) * 0.95;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(to.x, ty, 12 + eip * 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = 'bold 14px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = accent;
          ctx.fillText(a.variant === 'truth' ? '铁证' : '动摇', to.x, ty + 5);
          ctx.restore();
        }
      }
      // Subtle floor echo ring at speaker
      drawGroundRing(ctx, from.x, from.y, 10 + ep * 24, '#e6c26c', 1.2, (1 - p) * 0.5);
      break;
    }

    case 'persuade_fail': {
      const ep = easeOutCubic(p);
      const midX = (from.x + to.x) * 0.5;
      const midY = (from.y + to.y) * 0.5 - 46;
      // Jagged crimson fracture lines colliding between speaker and officer
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = '#c4453a';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(midX + Math.cos(ang) * 4, midY + Math.sin(ang) * 4);
        ctx.lineTo(midX + Math.cos(ang) * (10 + ep * 26), midY + Math.sin(ang) * (10 + ep * 20));
        ctx.stroke();
      }
      ctx.restore();
      drawInkDie(ctx, midX - 10 * ep, midY - 6 + p * 18, 12, p * 5, 1, 1 - p);
      drawInkDie(ctx, midX + 10 * ep, midY - 10 + p * 22, 12, -p * 6, 2, 1 - p);
      break;
    }

    case 'poison_tick': {
      const ep = easeOutCubic(p);
      drawGroundRing(ctx, from.x, from.y, 12 + ep * 42, '#82c44a', 2.4, (1 - p) * 0.9);
      drawGroundRing(ctx, from.x, from.y, 6 + ep * 28, '#2b4717', 2, (1 - p) * 0.72, [4, 4]);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + p * 2;
        const bx = from.x + Math.cos(ang) * (10 + hashSeed(a.id, i) * 18);
        const by = from.y - 12 - ep * (50 + hashSeed(a.id, i + 10) * 32);
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.fillStyle = i % 2 === 0 ? '#a8e06c' : '#5f9e34';
        ctx.strokeStyle = '#191714';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, 4 + hashSeed(a.id, i + 20) * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'sleep_wave': {
      const ep = easeOutCubic(p);
      drawGroundRing(ctx, from.x, from.y, 14 + ep * 30, '#8cb6cf', 1.6, (1 - p) * 0.72, [6, 5]);
      for (let i = 0; i < 3; i++) {
        const zp = clamp01(p * 1.35 - i * 0.18);
        if (zp <= 0) continue;
        const zx = from.x + 12 + Math.sin(zp * 4 + i) * 10 + i * 9;
        const zy = from.y - 68 - zp * 44;
        ctx.save();
        ctx.globalAlpha = (1 - zp) * 0.95;
        ctx.font = `bold ${14 + i * 3}px "Noto Serif SC", serif`;
        ctx.strokeStyle = '#191714';
        ctx.lineWidth = 3;
        ctx.strokeText('Z', zx, zy);
        ctx.fillStyle = '#b4d6e8';
        ctx.fillText('Z', zx, zy);
        ctx.restore();
      }
      break;
    }

    case 'stun_stars': {
      const cx = from.x;
      const cy = from.y - 84;
      for (let i = 0; i < 5; i++) {
        const ang = p * Math.PI * 4.5 + (i * Math.PI * 2) / 5;
        const sx = cx + Math.cos(ang) * 24;
        const sy = cy + Math.sin(ang) * 8;
        drawWoodcutStarburst(ctx, sx, sy, 2.5, 7, 4, ang, '#f2d079', '#191714', (1 - p * 0.65) * 0.95);
      }
      drawGroundRing(ctx, from.x, from.y, 12 + p * 26, '#d9b265', 1.6, (1 - p) * 0.65, [4, 4]);
      break;
    }

    case 'tripwire_trigger': {
      const ep = easeOutCubic(p);
      // Violent snapping brass cable recoil + woodcut dust burst!
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = '#f4d482';
      ctx.lineWidth = 2.6;
      const whip = Math.sin(p * Math.PI * 8) * 18 * (1 - p);
      ctx.beginPath();
      ctx.moveTo(from.x - 32, from.y);
      ctx.quadraticCurveTo(from.x, from.y - 16 + whip, from.x - 10, from.y - 26);
      ctx.moveTo(from.x + 32, from.y + 4);
      ctx.quadraticCurveTo(from.x, from.y - 12 - whip, from.x + 12, from.y - 22);
      ctx.stroke();
      ctx.restore();
      drawWoodcutStarburst(ctx, from.x, from.y - 12, 8, 22 + ep * 32, 9, p * 0.9, '#f2cf75', '#8c2e26', 1 - p);
      drawGroundRing(ctx, from.x, from.y, 10 + ep * 48, '#d9884a', 2.4, (1 - p) * 0.9);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        drawSmokePuff(
          ctx,
          from.x + Math.cos(ang) * ep * 34,
          from.y - 6 + Math.sin(ang) * ep * 16,
          6 + ep * 8,
          '#c9b898',
          (1 - p) * 0.6
        );
      }
      break;
    }

    case 'whistle': {
      // Piercing crimson-gold acoustic shockwaves blasting from elite inspector to detective!
      const fx = from.x;
      const fy = from.y - 66;
      const tx = to.x;
      const ty = to.y - 46;
      for (let w = 0; w < 4; w++) {
        const wp = clamp01(p * 1.45 - w * 0.16);
        if (wp <= 0) continue;
        const wx = fx + (tx - fx) * wp;
        const wy = fy + (ty - fy) * wp;
        ctx.save();
        ctx.globalAlpha = (1 - wp) * 0.92;
        ctx.strokeStyle = w % 2 === 0 ? '#c94338' : '#edd078';
        ctx.lineWidth = 3.2 - w * 0.45;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 10 + wp * 52, 8 + wp * 32, Math.atan2(ty - fy, tx - fx), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Expanding ground shock ring around elite & player
      drawGroundRing(ctx, from.x, from.y, 14 + p * 68, '#c94338', 2.2, (1 - p) * 0.85, [7, 4]);
      drawGroundRing(ctx, to.x, to.y, 12 + p * 46, '#edd078', 2, (1 - p) * 0.8);
      break;
    }

    case 'enemy_baton': {
      const isElite = a.variant === 'elite';
      const ep = easeOutCubic(p);
      const tx = to.x;
      const ty = to.y - 40;
      const arcStart = -Math.PI * 0.95 + ep * 0.6;
      const arcEnd = arcStart + Math.PI * (0.95 - ep * 0.35);
      // Bold 1940s ink-brush crescent slash sweeping across the detective!
      ctx.save();
      ctx.globalAlpha = (1 - p * 0.88) * 0.95;
      ctx.strokeStyle = '#191714';
      ctx.lineWidth = isElite ? 12 : 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(tx, ty + 8, isElite ? 44 : 36, arcStart, arcEnd);
      ctx.stroke();

      ctx.strokeStyle = isElite ? '#c94338' : '#f1e7d2';
      ctx.lineWidth = isElite ? 6.5 : 4.5;
      ctx.beginPath();
      ctx.arc(tx, ty + 8, isElite ? 44 : 36, arcStart + 0.08, arcEnd - 0.06);
      ctx.stroke();

      if (isElite) {
        ctx.strokeStyle = '#f2cf75';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(tx, ty + 8, 52, arcStart + 0.2, arcEnd);
        ctx.stroke();
      }
      ctx.restore();
      drawWoodcutStarburst(
        ctx,
        tx,
        ty,
        isElite ? 10 : 7,
        isElite ? 28 + ep * 32 : 20 + ep * 22,
        isElite ? 10 : 8,
        p * 0.9,
        isElite ? '#e67568' : '#f4ead2',
        '#191714',
        1 - p
      );
      drawGroundRing(ctx, to.x, to.y, 12 + ep * (isElite ? 50 : 34), isElite ? '#c94338' : '#d9b265', 2, (1 - p) * 0.85);
      break;
    }

    case 'enemy_block': {
      const ep = easeOutCubic(p);
      const tx = to.x;
      const ty = to.y - 42;
      drawGroundRing(ctx, to.x, to.y, 14 + ep * 34, '#e6c26c', 2.2, (1 - p) * 0.85);
      drawWoodcutStarburst(ctx, tx, ty, 6, 18 + ep * 24, 6, Math.PI * 0.25 + p, '#f7e4a3', '#8c6419', 1 - p);
      for (let i = 0; i < 8; i++) {
        const ang = -Math.PI * 0.7 + (i / 7) * Math.PI * 1.4;
        const r0 = 10 + ep * 12;
        const r1 = 20 + ep * 38;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = '#f5d787';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx + Math.cos(ang) * r0, ty + Math.sin(ang) * r0);
        ctx.lineTo(tx + Math.cos(ang) * r1, ty + Math.sin(ang) * r1);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'enemy_dodge': {
      const ep = easeOutCubic(p);
      // Missed slash slicing empty mist + swift billowing grey sidestep puff
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.65;
      ctx.strokeStyle = '#9aa6b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(from.x + (to.x - from.x) * 0.6, from.y - 34, 34, -0.8 + ep, 0.7 + ep);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        drawSmokePuff(
          ctx,
          to.x + Math.cos(ang) * ep * 28,
          to.y - 26 + Math.sin(ang) * ep * 18,
          7 + ep * 11,
          '#ced5db',
          (1 - p) * 0.65
        );
      }
      break;
    }
  }
}

/**
 * Draw all active tactical combat skill animations in isometric world space.
 */
export function drawCombatSkillAnims(
  ctx: CanvasRenderingContext2D,
  anims: CombatSkillAnim[],
  gridToIso: IsoProjectFn,
  now: number
): void {
  if (!anims || anims.length === 0) return;
  for (const a of anims) {
    drawAnimatedSkill(ctx, a, gridToIso, now);
  }
}

export type { GridPoint };
