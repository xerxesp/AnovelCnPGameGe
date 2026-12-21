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
 * Compute crisp attacker lunge + target hit-stop recoil displacement, subtle impact tilt & woodcut flash tint.
 */
export function computeHitFlash(
  anims: CombatSkillAnim[],
  target: 'player' | 'enemy',
  now: number
): { recoilX: number; recoilY: number; flashAlpha: number; flashColor: string; tiltRad: number } {
  let recoilX = 0;
  let recoilY = 0;
  let flashAlpha = 0;
  let flashColor = '#f4ead2';
  let tiltRad = 0;

  for (const a of anims) {
    const age = now - a.createdAt;
    if (age < 0 || age > a.durationMs) continue;
    const p = age / a.durationMs;

    const dirX = a.toGx - a.fromGx;
    const dirY = a.toGy - a.fromGy;
    const isoDx = dirX - dirY;
    const sign = isoDx >= 0 ? 1 : -1;

    // 1) Attacker lunge forward toward opponent!
    const isPlayerAct =
      target === 'player' &&
      (a.kind === 'strike' ||
        a.kind === 'offer_drink' ||
        a.kind === 'distraction' ||
        a.kind === 'persuade_ok' ||
        a.kind === 'persuade_fail');
    const isEnemyAct =
      target === 'enemy' &&
      (a.kind === 'enemy_baton' || a.kind === 'enemy_block' || a.kind === 'enemy_dodge' || a.kind === 'whistle');

    if (isPlayerAct || isEnemyAct) {
      const lungeSign = isPlayerAct ? sign : -sign;
      const lp = clamp01(p / 0.34);
      const lungeCurve = Math.sin(lp * Math.PI);
      const dist = a.kind === 'strike' || a.kind === 'enemy_baton' ? 16 : 9;
      recoilX += lungeCurve * dist * lungeSign;
      recoilY -= lungeCurve * 4.5;
      tiltRad += lungeCurve * 0.085 * lungeSign;
    }

    // 2) Victim recoil, stagger tilt & impact flash!
    if (a.hitTarget !== target) continue;
    const startP = a.kind === 'offer_drink' ? 0.36 : 0;
    if (p < startP) continue;
    const lp = clamp01((p - startP) / (1 - startP));
    const decay = Math.pow(1 - lp, 2.15);

    if (a.kind === 'strike' || a.kind === 'enemy_baton' || a.kind === 'tripwire_trigger') {
      const heavy = a.variant === 'crit' || a.variant === 'elite';
      const mag = (heavy ? 15 : 9) * decay;
      const hitSign = a.kind === 'tripwire_trigger' ? -0.45 : sign;
      recoilX += Math.sin(lp * Math.PI) * mag * hitSign;
      recoilY -= Math.sin(lp * Math.PI) * mag * 0.36;
      tiltRad += Math.sin(lp * Math.PI * 1.5) * (heavy ? 0.14 : 0.09) * hitSign * decay;
      if (lp < 0.42) {
        const fa = (1 - lp / 0.42) * (heavy ? 0.78 : 0.62);
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = a.kind === 'strike' ? '#fff4d4' : '#d14338';
        }
      }
    } else if (a.kind === 'poison_tick' || (a.kind === 'offer_drink' && a.variant?.startsWith('poison'))) {
      recoilX += Math.sin(lp * Math.PI * 4.5) * 4.5 * decay;
      tiltRad += Math.sin(lp * Math.PI * 3) * 0.06 * decay;
      if (lp < 0.52) {
        const fa = (1 - lp / 0.52) * 0.52;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#89c452';
        }
      }
    } else if (a.kind === 'offer_drink') {
      recoilX += Math.sin(lp * Math.PI * 3) * 3.5 * decay;
      if (lp < 0.46) {
        const fa = (1 - lp / 0.46) * 0.44;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = a.variant?.startsWith('sleep') ? '#96bfd6' : '#e39a54';
        }
      }
    } else if (a.kind === 'persuade_ok') {
      recoilX += Math.sin(lp * Math.PI) * 6.5 * decay * sign;
      tiltRad += Math.sin(lp * Math.PI) * 0.065 * sign * decay;
      if (lp < 0.46) {
        const fa = (1 - lp / 0.46) * 0.56;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = a.variant === 'truth' ? '#f0c47a' : '#ecc86c';
        }
      }
    } else if (a.kind === 'whistle') {
      recoilX += Math.sin(lp * Math.PI * 7) * 6.4 * decay;
      tiltRad += Math.sin(lp * Math.PI * 6) * 0.075 * decay;
      if (lp < 0.52) {
        const fa = (1 - lp / 0.52) * 0.48;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#d45a4a';
        }
      }
    } else if (a.kind === 'enemy_block') {
      recoilX += Math.sin(lp * Math.PI) * 5 * decay * sign;
      if (lp < 0.35) {
        const fa = (1 - lp / 0.35) * 0.5;
        if (fa > flashAlpha) {
          flashAlpha = fa;
          flashColor = '#f0cc75';
        }
      }
    }
  }

  return { recoilX, recoilY, flashAlpha, flashColor, tiltRad };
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

/**
 * Draw cinematic screen-space 1940s noir tension vignette + radial woodcut impact speed lines
 * during tactical combat encounters, elite crits, poison bursts, and piercing whistles.
 */
export function drawCombatScreenOverlay(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  anims: CombatSkillAnim[],
  isElite: boolean,
  lowHpRatio: number,
  now: number
): void {
  // 1) Persistent noir showdown framing vignette (subtle crimson breath when fighting Elite or low HP)
  const pulse = 0.5 + Math.sin(now * (lowHpRatio < 0.4 ? 0.0065 : 0.003)) * 0.5;
  const edgeAlpha = (isElite ? 0.44 : 0.32) + (lowHpRatio < 0.4 ? 0.14 * pulse : 0.04 * pulse);
  const edgeColor =
    isElite || lowHpRatio < 0.4
      ? `rgba(88, 22, 18, ${edgeAlpha.toFixed(3)})`
      : `rgba(18, 16, 13, ${edgeAlpha.toFixed(3)})`;
  const vg = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.28,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.72
  );
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vg.addColorStop(1, edgeColor);
  ctx.save();
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();

  // 2) Peak impact flashes & woodcut speed-lines from major actions
  for (const a of anims) {
    const age = now - a.createdAt;
    if (age < 0 || age > a.durationMs) continue;
    const p = age / a.durationMs;

    const isCritStrike = a.kind === 'strike' && a.variant === 'crit';
    const isEliteBaton = a.kind === 'enemy_baton' && a.variant === 'elite';
    const isWhistle = a.kind === 'whistle';
    const isTruth = a.kind === 'persuade_ok' && a.variant === 'truth';
    const isTrap = a.kind === 'tripwire_trigger';
    const isPoisonSplash = a.kind === 'offer_drink' && a.variant?.startsWith('poison');

    if (!isCritStrike && !isEliteBaton && !isWhistle && !isTruth && !isTrap && !isPoisonSplash) {
      continue;
    }

    const startP = isPoisonSplash ? 0.36 : 0;
    if (p < startP) continue;
    const lp = clamp01((p - startP) / (1 - startP));
    if (lp > 0.65) continue;
    const strength = Math.pow(1 - lp / 0.65, 1.85);

    const flashHex = isCritStrike || isTruth
      ? 'rgba(242, 206, 118,'
      : isPoisonSplash
      ? 'rgba(130, 198, 72,'
      : 'rgba(198, 56, 46,';

    // Impact border flash
    const fg = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.25,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.68
    );
    fg.addColorStop(0, `${flashHex} 0)`);
    fg.addColorStop(1, `${flashHex} ${(strength * 0.36).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Crisp woodcut radial focus lines around viewport perimeter!
    const rays = 20;
    const maxR = Math.hypot(viewW, viewH) * 0.56;
    const innerR = Math.min(viewW, viewH) * (0.36 + lp * 0.08);
    ctx.strokeStyle =
      isCritStrike || isTruth
        ? `rgba(247, 224, 152, ${(strength * 0.42).toFixed(3)})`
        : isPoisonSplash
        ? `rgba(176, 228, 112, ${(strength * 0.38).toFixed(3)})`
        : `rgba(232, 108, 92, ${(strength * 0.44).toFixed(3)})`;
    ctx.lineWidth = isEliteBaton || isCritStrike ? 2.4 : 1.7;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2 + hashSeed(a.id, i) * 0.16;
      const r0 = innerR + hashSeed(a.id, i + 40) * 60;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.5 + Math.cos(ang) * r0, viewH * 0.5 + Math.sin(ang) * r0);
      ctx.lineTo(viewW * 0.5 + Math.cos(ang) * maxR, viewH * 0.5 + Math.sin(ang) * maxR);
      ctx.stroke();
    }

    // Diagonal dramatic slash streak on crit / elite baton
    if ((isCritStrike || isEliteBaton) && lp < 0.3) {
      const sp = lp / 0.3;
      ctx.strokeStyle = isCritStrike
        ? `rgba(255, 240, 186, ${((1 - sp) * 0.65).toFixed(3)})`
        : `rgba(230, 82, 68, ${((1 - sp) * 0.65).toFixed(3)})`;
      ctx.lineWidth = 4.5 * (1 - sp);
      ctx.beginPath();
      ctx.moveTo(viewW * 0.22, isCritStrike ? viewH * 0.68 : viewH * 0.28);
      ctx.lineTo(viewW * 0.78, isCritStrike ? viewH * 0.3 : viewH * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export interface SkillCalloutMeta {
  title: string;
  subtitle: string;
  tone: 'gold' | 'crimson' | 'poison' | 'mist';
}

/** Short dramatic 1940s headline banner label for the latest combat skill animation */
export function getSkillCalloutMeta(anim: CombatSkillAnim): SkillCalloutMeta | null {
  switch (anim.kind) {
    case 'brew_drink':
      return {
        title:
          anim.variant === 'sleep_draft'
            ? '暗袋调饮 · 安眠茶'
            : anim.variant === 'spicy_tonic'
            ? '暗袋调饮 · 呛喉酒'
            : '暗袋调饮 · 苦艾毒',
        subtitle: '靠近三格即可劝饮破防',
        tone: anim.variant === 'sleep_draft' ? 'mist' : 'poison',
      };
    case 'offer_drink':
      return {
        title: anim.variant?.endsWith('_resist')
          ? '劝饮识破 · 浅尝中招'
          : anim.variant?.startsWith('sleep')
          ? '安眠薄荷茶 · 沉睡'
          : anim.variant?.startsWith('spicy')
          ? '烈性呛喉酒 · 破绽'
          : '剧毒苦艾酒 · 侵蚀',
        subtitle: '特饮机制生效',
        tone: anim.variant?.startsWith('sleep') ? 'mist' : 'poison',
      };
    case 'distraction':
      return { title: '声东击西 · 抛币引开', subtitle: '警戒下降并暴露破绽', tone: 'gold' };
    case 'tripwire':
      return { title: '黄铜绊索 · 设伏', subtitle: '踩中即摔伤并眩晕一回合', tone: 'gold' };
    case 'smoke':
      return { title: '硫磺烟丸 · 掩护隐匿', subtitle: '两回合内闪避近身挥棍', tone: 'mist' };
    case 'strike':
      return {
        title: anim.variant === 'crit' ? '强光突袭 · 趁虚重击！' : '黄铜手电 · 强光近击',
        subtitle: anim.variant === 'crit' ? '暴击增伤！' : '晃花视线抢攻',
        tone: anim.variant === 'crit' ? 'gold' : 'crimson',
      };
    case 'guard':
      return { title: '稳守警戒 · 格挡架势', subtitle: '大幅削弱下一次冲击', tone: 'gold' };
    case 'escape':
      return {
        title: anim.variant === 'ok' ? '趁隙脱身 · 隐入雨雾' : '脱身受阻',
        subtitle: anim.variant === 'ok' ? '成功脱离对峙' : '警棍拦住退路',
        tone: anim.variant === 'ok' ? 'mist' : 'crimson',
      };
    case 'persuade_ok':
      return {
        title:
          anim.variant === 'truth'
            ? '铁证如山 · 心理压制！'
            : anim.variant === 'bribe'
            ? '铜币打点 · 戒心松动'
            : '言辞交锋 · 说服生效',
        subtitle: '对方戒心大幅动摇',
        tone: anim.variant === 'truth' ? 'crimson' : 'gold',
      };
    case 'persuade_fail':
      return { title: '话术交锋 · 戒心犹存', subtitle: '仍略有动摇', tone: 'crimson' };
    case 'poison_tick':
      return { title: '毒性发作 · 绞痛蚀体', subtitle: '持续掉血并削减戒心', tone: 'poison' };
    case 'tripwire_trigger':
      return { title: '绊索触发 · 失衡摔倒！', subtitle: '额外重伤并眩晕跳过回合', tone: 'gold' };
    case 'sleep_wave':
      return { title: '药效发作 · 昏睡跳过', subtitle: '绝佳偷袭与劝退时机', tone: 'mist' };
    case 'stun_stars':
      return { title: '晕头转向 · 错失行动', subtitle: '对手陷入眩晕', tone: 'gold' };
    case 'whistle':
      return { title: '威压哨音 · 全场震慑！', subtitle: '下回合我方少 1 点行动', tone: 'crimson' };
    case 'enemy_baton':
      return {
        title: anim.variant === 'elite' ? '精英重击 · 铁头警杖！' : '巡警压制 · 警棍挥击',
        subtitle: anim.variant === 'elite' ? '高危重击！' : '受到近战冲击',
        tone: 'crimson',
      };
    case 'enemy_block':
      return { title: '稳健格挡 · 火花四溅！', subtitle: '冲击已被大幅化解', tone: 'gold' };
    case 'enemy_dodge':
      return { title: '烟雾掩护 · 挥棒落空', subtitle: '毫发无损！', tone: 'mist' };
    default:
      return null;
  }
}

export type { GridPoint };
