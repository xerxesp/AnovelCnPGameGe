/**
 * 1940s Woodcut Noir Projected Cast-Shadow Engine
 *
 * Renders physically grounded ground-plane silhouette shadows for isometric buildings,
 * props, swaying trees, procedural masonry walls, and live 60fps articulated characters:
 * - Primary sky/moonlight direction rotates smoothly across Dusk -> Evening -> Midnight -> Predawn.
 * - Nearby practical gaslamps dynamically override/blend cast shadows radially AWAY from each bulb,
 *   so characters & props pivot their shadows naturally in 360° as they pass beneath streetlamps.
 * - Uses WeakMap-cached pure-ink silhouette masks (`source-in`) projected via exact ground-plane
 *   affine shear (`transform(1, 0, -dx/H, -dy/H, 0, 0)`) so feet/bases remain strictly pinned.
 */

import type { ProcessedSprite } from './isoSprites';
import type { TimePhaseId } from './clockSchedule';
import type { LightSource } from './districtMaps';
import type { RiggedCharacterSprite, WalkAnimParams } from './spriteAnimator';

export interface SkyShadowState {
  /** Normalized-ish screen-space direction of cast shadow from base -> tip */
  dirX: number;
  dirY: number;
  /** Length multiplier relative to sprite height */
  lenMul: number;
  /** Base silhouette opacity on ground */
  alpha: number;
}

export const SKY_SHADOW_PRESETS: Record<TimePhaseId, SkyShadowState> = {
  // Low warm setting sun from West-South-West -> long crisp shadows toward East-North-East
  dusk: {
    dirX: 0.88,
    dirY: -0.26,
    lenMul: 0.78,
    alpha: 0.34,
  },
  // Rising moon from Upper-Left -> balanced shadows stretching Lower-Right
  evening: {
    dirX: 0.76,
    dirY: 0.34,
    lenMul: 0.58,
    alpha: 0.36,
  },
  // High midnight moon from North-West -> compact anchored shadows toward South-East
  midnight: {
    dirX: 0.62,
    dirY: 0.42,
    lenMul: 0.46,
    alpha: 0.38,
  },
  // Low pale predawn horizon light from East-North-East -> long cool shadows toward West-South-West
  predawn: {
    dirX: -0.82,
    dirY: 0.3,
    lenMul: 0.72,
    alpha: 0.33,
  },
};

export interface ProjectedShadowVector {
  dx: number;
  dy: number;
  alpha: number;
  /** Optional softer secondary sky shadow when strongly lit by a nearby gaslamp */
  secondary?: {
    dx: number;
    dy: number;
    alpha: number;
  };
}

const MAX_SILHOUETTE_DIM = 176;
const SILHOUETTE_INK = '#070a10';
const silhouetteCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/**
 * Lazily build and cache a compact pure-ink silhouette canvas matching a sprite's alpha mask.
 * Avoids any per-frame pixel loop overhead while preserving tree branches, gables, spires, and coats.
 */
export function getShadowSilhouette(sourceCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const cached = silhouetteCache.get(sourceCanvas);
  if (cached) return cached;

  const srcW = Math.max(1, sourceCanvas.width);
  const srcH = Math.max(1, sourceCanvas.height);
  const scale = Math.min(1, MAX_SILHOUETTE_DIM / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext('2d');
  if (mctx) {
    mctx.drawImage(sourceCanvas, 0, 0, w, h);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = SILHOUETTE_INK;
    mctx.fillRect(0, 0, w, h);
    mctx.globalCompositeOperation = 'source-over';
  }

  silhouetteCache.set(sourceCanvas, mask);
  return mask;
}

export interface MovingPointLight {
  x: number;
  y: number;
  radius: number;
  intensity: number;
  color?: string;
}

/**
 * Compute the exact screen-space cast shadow tip offset `(dx, dy)` for a subject standing at
 * world isometric coordinates `(anchorX, anchorY)` with visual height `heightPx`.
 *
 * When inside a gaslamp's influence zone, the dominant practical light casts a radial shadow
 * strictly AWAY from the lamp position while smoothly blending with the ambient sky shadow.
 */
export function resolveShadowVector(
  anchorX: number,
  anchorY: number,
  heightPx: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>,
  gridToIsoFn: (gx: number, gy: number) => { x: number; y: number },
  lampIntensity: number,
  opts?: {
    /** Allow nearby lamps to drive radial shadow pivoting (true for characters & small props) */
    reactToLamps?: boolean;
    /** Multiplier for sky shadow length (e.g. shorter inside vaulted cellar) */
    lenScale?: number;
    /** Multiplier for opacity */
    alphaScale?: number;
    /** Ignore lamps closer than this distance in world px (prevents self-shadowing on gaslamp posts) */
    minLampDist?: number;
    /** Optional detective hand-lantern light casting real-time shadows off nearby props */
    playerLight?: MovingPointLight | null;
  }
): ProjectedShadowVector {
  const lenScale = opts?.lenScale ?? 1;
  const alphaScale = opts?.alphaScale ?? 1;

  const skyDx = skyShadow.dirX * skyShadow.lenMul * heightPx * lenScale;
  const skyDy = skyShadow.dirY * skyShadow.lenMul * heightPx * lenScale;
  const skyAlpha = skyShadow.alpha * alphaScale;

  if (!opts?.reactToLamps || (lampIntensity <= 0.1 && !opts.playerLight)) {
    return { dx: skyDx, dy: skyDy, alpha: skyAlpha };
  }

  const minLampDist = opts.minLampDist ?? 10;
  let bestScore = 0;
  let bestLamp: { vx: number; vy: number; dist: number; influence: number } | null = null;

  if (lampIntensity > 0.1 && lights.length > 0) {
    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      const lp = gridToIsoFn(light.gx, light.gy);
      const vx = anchorX - lp.x;
      const vy = anchorY - lp.y;
      const distSq = vx * vx + vy * vy;
      const maxR = Math.max(96, light.radius * 1.18);
      if (distSq > maxR * maxR) continue;

      const dist = Math.sqrt(distSq);
      if (dist < minLampDist) continue;

      const falloff = 1 - dist / maxR;
      const score = falloff * falloff * light.intensity * lampIntensity;
      if (score > bestScore) {
        bestScore = score;
        bestLamp = { vx, vy, dist, influence: Math.min(1, falloff * 1.55) };
      }
    }
  }

  // Factor in detective's moving kerosene hand-lantern so nearby crates/barrels/benches react live
  if (opts.playerLight && opts.playerLight.intensity > 0.08) {
    const pl = opts.playerLight;
    const vx = anchorX - pl.x;
    const vy = anchorY - pl.y;
    const distSq = vx * vx + vy * vy;
    const maxR = pl.radius;
    if (distSq <= maxR * maxR) {
      const dist = Math.sqrt(distSq);
      if (dist >= Math.max(12, minLampDist)) {
        const falloff = 1 - dist / maxR;
        const score = falloff * falloff * pl.intensity * 0.72;
        if (score > bestScore) {
          bestScore = score;
          bestLamp = { vx, vy, dist, influence: Math.min(0.92, falloff * 1.38) };
        }
      }
    }
  }

  if (!bestLamp) {
    return { dx: skyDx, dy: skyDy, alpha: skyAlpha };
  }

  const invD = 1 / Math.max(1, bestLamp.dist);
  const nx = bestLamp.vx * invD;
  const ny = bestLamp.vy * invD;

  // Isometric ground foreshortening keeps radial shadows flattened along Y to match 2:1 projection
  const normLen = Math.min(1.08, 0.2 + (bestLamp.dist / 135) * 0.82);
  const lampShadowLen = heightPx * normLen * lenScale;
  const lampDx = nx * lampShadowLen;
  const lampDy = ny * lampShadowLen * 0.54;

  const w = Math.min(0.92, bestLamp.influence * 0.94);
  const blendedDx = skyDx * (1 - w) + lampDx * w;
  const blendedDy = skyDy * (1 - w) + lampDy * w;
  const blendedAlpha = Math.min(0.54, (skyAlpha * (1 - w * 0.14) + 0.42 * w) * (0.92 + 0.1 * lampIntensity));

  // Stronger secondary moonlight shadow so dual light sources create authentic noir cross-shadows
  const secondary =
    w > 0.28
      ? {
          dx: skyDx * 0.9,
          dy: skyDy * 0.9,
          alpha: skyAlpha * 0.48,
        }
      : undefined;

  return {
    dx: blendedDx,
    dy: blendedDy,
    alpha: blendedAlpha,
    secondary,
  };
}

/**
 * Compute uniform world draw dimensions matching `drawAnchoredSprite`.
 */
export function resolveSpriteDrawSize(
  sprite: ProcessedSprite,
  opts: { targetH?: number; targetW?: number }
): { drawW: number; drawH: number; pivotX: number } {
  let drawW: number;
  let drawH: number;
  if (opts.targetW && !opts.targetH) {
    drawW = opts.targetW;
    drawH = (sprite.height / sprite.width) * drawW;
  } else if (opts.targetH && !opts.targetW) {
    const scale = opts.targetH / (sprite.refHeight ?? sprite.height);
    drawH = sprite.height * scale;
    drawW = sprite.width * scale;
  } else {
    drawW = opts.targetW ?? sprite.width;
    drawH = opts.targetH ?? sprite.height;
  }
  return { drawW, drawH, pivotX: sprite.anchorX ?? 0.5 };
}

/**
 * Soft tight contact ambient occlusion directly beneath an object's base footprint or character's soles.
 */
export function drawContactAo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.42
): void {
  if (rx <= 1 || ry <= 1 || alpha <= 0.01) return;
  const grad = ctx.createRadialGradient(cx, cy, Math.max(1, Math.min(rx, ry) * 0.18), cx, cy, Math.max(rx, ry));
  grad.addColorStop(0, `rgba(6, 9, 14, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.65, `rgba(6, 9, 14, ${(alpha * 0.52).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(6, 9, 14, 0)');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Project a cached pure-ink sprite silhouette onto the ground plane using exact affine skew:
 * Point `(0, 0)` stays strictly pinned at `(anchorX, anchorY)`;
 * Top `(0, -drawH)` lands strictly at `(anchorX + dx, anchorY + dy)`.
 */
export function drawProjectedSpriteShadow(
  ctx: CanvasRenderingContext2D,
  sprite: ProcessedSprite,
  anchorX: number,
  anchorY: number,
  opts: {
    targetH?: number;
    targetW?: number;
    flipX?: boolean;
    tiltRad?: number;
    dx: number;
    dy: number;
    alpha: number;
    /** Optional vertical lift offset in px for floating dossiers (separates shadow slightly) */
    liftPx?: number;
  }
): void {
  if (opts.alpha <= 0.01) return;
  const { drawW, drawH, pivotX } = resolveSpriteDrawSize(sprite, opts);
  if (drawH <= 1 || drawW <= 1) return;

  const mask = getShadowSilhouette(sprite.canvas);
  const skewX = opts.dx / drawH;
  // Avoid singular zero-height squash when light lies dead-horizontal on screen
  const rawScaleY = -opts.dy / drawH;
  const scaleY = Math.abs(rawScaleY) < 0.08 ? (rawScaleY >= 0 ? 0.08 : -0.08) : rawScaleY;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  // Subtle lift shift for bobbing dossiers
  if (opts.liftPx) {
    ctx.translate(opts.liftPx * 0.4, -opts.liftPx * 0.15);
  }

  // 3-stage soft penumbra falloff: wide faded tail -> mid shadow -> tight dark core umbra
  const stages = [
    { len: 1.05, alphaMul: 0.32, spreadX: 1.05 },
    { len: 0.72, alphaMul: 0.44, spreadX: 1.01 },
    { len: 0.36, alphaMul: 0.56, spreadX: 0.98 },
  ];
  for (const s of stages) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.75, opts.alpha * s.alphaMul);
    ctx.transform(1, 0, -skewX * s.len, scaleY * s.len, 0, 0);
    if (opts.tiltRad) ctx.rotate(opts.tiltRad);
    ctx.scale((opts.flipX ? -1 : 1) * s.spreadX, 1);
    ctx.drawImage(mask, -drawW * pivotX, -drawH, drawW, drawH);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Project a true ground shadow for a procedural isometric box (fallback walls/houses/crates).
 */
export function drawProjectedBoxShadow(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  wTiles: number,
  dTiles: number,
  heightPx: number,
  dx: number,
  dy: number,
  alpha: number,
  gridToIsoFn: (gx: number, gy: number) => { x: number; y: number }
): void {
  if (alpha <= 0.01 || heightPx <= 1) return;
  const yOff = -16; // -ISO_TILE_H * 0.5
  const n = gridToIsoFn(gx, gy);
  const e = gridToIsoFn(gx + wTiles, gy);
  const s = gridToIsoFn(gx + wTiles, gy + dTiles);
  const w = gridToIsoFn(gx, gy + dTiles);

  const base = [
    { x: n.x, y: n.y + yOff },
    { x: e.x, y: e.y + yOff },
    { x: s.x, y: s.y + yOff },
    { x: w.x, y: w.y + yOff },
  ];
  const top = base.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));

  ctx.save();
  ctx.fillStyle = SILHOUETTE_INK;
  ctx.globalAlpha = alpha;
  // Fill displaced roof polygon + all 4 extruded side quads seamlessly
  ctx.beginPath();
  ctx.moveTo(top[0].x, top[0].y);
  ctx.lineTo(top[1].x, top[1].y);
  ctx.lineTo(top[2].x, top[2].y);
  ctx.lineTo(top[3].x, top[3].y);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    ctx.beginPath();
    ctx.moveTo(base[i].x, base[i].y);
    ctx.lineTo(base[j].x, base[j].y);
    ctx.lineTo(top[j].x, top[j].y);
    ctx.lineTo(top[i].x, top[i].y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Project a live 60fps articulated character shadow (matching coat cutout + swinging 2-bone legs)
 * strictly onto the ground plane pinned at `(anchorX, anchorY)`.
 */
export function drawProjectedRigShadow(
  ctx: CanvasRenderingContext2D,
  rig: RiggedCharacterSprite,
  anchorX: number,
  anchorY: number,
  params: WalkAnimParams,
  dx: number,
  dy: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const { stridePhase, walkBlend, facingBlend, targetH, nowMs, seed = 0 } = params;

  const wb = Math.max(0, Math.min(1, walkBlend));
  const breath = Math.sin(nowMs * 0.0028 + seed);
  const strideSin = Math.sin(stridePhase);
  const strideCos = Math.cos(stridePhase);
  const walkBob = (Math.abs(strideCos) * 2.65 - 0.85) * wb;
  const idleBob = breath * 0.75 * (1 - wb * 0.7);
  const totalBob = walkBob + idleBob;

  const absTurn = Math.max(0.24, Math.abs(facingBlend));
  const facingSign = facingBlend >= 0 ? 1 : -1;
  const flipSign = facingSign * rig.defaultFacing;
  const drawScaleX = flipSign * absTurn;

  const scale = targetH / rig.height;
  const drawW = rig.width * scale;
  const drawH = rig.height * scale;
  const legLen = targetH * rig.spec.hipHeightRatio;
  const hipBaseY = -legLen - 1.5;
  const hipGap = targetH * rig.spec.hipSpacingRatio;
  const leanRad =
    0.045 * wb + strideSin * 0.022 * wb + Math.sin(nowMs * 0.0017 + seed) * 0.008 * (1 - wb);

  const mask = getShadowSilhouette(rig.torsoCanvas);
  const skewX = dx / targetH;
  const rawScaleY = -dy / targetH;
  const scaleY = Math.abs(rawScaleY) < 0.08 ? (rawScaleY >= 0 ? 0.08 : -0.08) : rawScaleY;

  const drawLegStroke = (legPhase: number, isFront: boolean) => {
    const s = Math.sin(legPhase);
    const c = Math.cos(legPhase);
    const thigh = (isFront ? 0.14 : -0.11) * (1 - wb) + (s * 0.54 + 0.06) * wb;
    const knee = (isFront ? 0.05 : 0.09) * (1 - wb) + (0.08 + Math.max(0, c) * 0.62 + Math.max(0, -s) * 0.26) * wb;
    const hipX = isFront ? hipGap * 0.58 : -hipGap * 0.62;
    const hipY = hipBaseY - totalBob * 0.45 - Math.max(0, c) * 1.4 * wb;

    const thighLen = legLen * 0.49;
    const shinLen = legLen * 0.51;
    const kneeX = hipX + Math.sin(thigh) * thighLen;
    const kneeY = hipY + Math.cos(thigh) * thighLen;
    const shinRad = thigh - knee;
    const ankleX = kneeX + Math.sin(shinRad) * shinLen;
    const ankleY = kneeY + Math.cos(shinRad) * shinLen;

    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(ankleX, ankleY);
    ctx.stroke();
  };

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.globalAlpha = alpha;
  // Exact ground-plane projection pinned at boots (0, 0)
  ctx.transform(1, 0, -skewX, scaleY, 0, 0);
  ctx.scale(drawScaleX, 1);

  // Articulated shadow legs
  ctx.save();
  if (rig.defaultFacing < 0) ctx.scale(-1, 1);
  ctx.strokeStyle = SILHOUETTE_INK;
  ctx.lineWidth = Math.max(4.4, legLen * 0.26) * (rig.spec.legWidthScale ?? 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawLegStroke(stridePhase + Math.PI, false);
  drawLegStroke(stridePhase, true);
  ctx.restore();

  // Articulated torso/coat silhouette
  ctx.save();
  ctx.translate(0, -totalBob + 1.5);
  ctx.rotate(leanRad * rig.defaultFacing);
  ctx.drawImage(mask, -drawW * rig.anchorX, -drawH, drawW, drawH);
  ctx.restore();

  ctx.restore();
}
