/**
 * 60fps 1940s Woodcut Cutout-Rig & 2-Bone Articulated Gait Animator
 *
 * Eliminates AI sprite-sheet frame-flicker and foot-sliding by combining:
 * 1. A razor-sharp, flicker-free hand-inked upper body & coat cutout (excising static frozen legs)
 * 2. True 60fps 2-bone forward-kinematics woodcut legs + hinged boots styled to match each character
 * 3. Distance-locked stride phase, smooth start/stop walkBlend, 2.5D turn easing,
 *    torso vertical bounce, forward lean, coat-tail trailing shear, and subtle idle breathing.
 */

import type { ProcessedSprite } from './isoSprites';

export interface CharacterRigSpec {
  /** Fraction of sprite height (0..1 from top) where static legs are excised beneath the coat/jacket hem (left edge) */
  legCutY: number;
  /** Optional right-edge legCutY to follow a slanted 3/4 isometric coat hem cleanly */
  legCutYRight?: number;
  /** Normalized horizontal range [minX, maxX] within the sprite where legs live (preserves side cloaks/briefcases/lanterns) */
  legBandX: [number, number];
  /** Optional Y fraction below which the entire sprite width [0, 1] is erased (clears protruding boots below cloaks/briefcases/lanterns) */
  fullCutBelowY?: number;
  /** Normalized hip center X (0..1) in the source sprite's natural facing orientation */
  hipCenterX: number;
  /** Horizontal hip separation as fraction of targetH */
  hipSpacingRatio: number;
  /** Vertical start of articulated thighs relative to bottom anchor (fraction of targetH) */
  hipHeightRatio: number;
  /** Trouser / slacks primary color (1940s muted ink wash) */
  trouserColor: string;
  /** Darker trouser shading / back-leg tone */
  trouserShadow: string;
  /** Boot / shoe fill color */
  bootColor: string;
  /** Optional boot cuff / sneaker highlight accent */
  bootAccent?: string;
  /** True for tall sea-boots / riding boots (Captain, Astrologer) */
  tallBoots?: boolean;
  /** Leg thickness multiplier (default 1.0) */
  legWidthScale?: number;
  /** Coat-tail trailing shear intensity when walking */
  coatShear?: number;
}

export interface RiggedCharacterSprite {
  /** Full original standing sprite (used as reference & fallback) */
  full: ProcessedSprite;
  /** Upper body + coat/props cutout with static lower legs cleanly removed */
  torsoCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  defaultFacing: 1 | -1;
  anchorX: number;
  spec: CharacterRigSpec;
}

export interface WalkAnimParams {
  /** Distance-locked gait phase in radians (one full left+right cycle = 2*PI) */
  stridePhase: number;
  /** Smooth 0..1 blend between idle stance (0) and full stride (1) */
  walkBlend: number;
  /** Smoothly interpolated horizontal facing in [-1, 1] for 2.5D card-turn ease */
  facingBlend: number;
  /** Target character height in world pixels */
  targetH: number;
  /** Current timestamp in ms for subtle idle breathing & sway */
  nowMs: number;
  /** Per-entity phase offset so NPCs don't breathe in eerie lockstep */
  seed?: number;
  /** Rear-view mode slightly adjusts knee bend direction & toe orientation */
  isBackView?: boolean;
  /** Optional opacity override */
  alpha?: number;
}

/**
 * Create a clean upper-body/coat cutout canvas from a full standing woodcut sprite
 * by cleanly excising all static legs and shoes below the coat hem (including slanted
 * 3/4 hems and protruding boots beneath cloaks/briefcases/lanterns).
 */
export function buildRiggedCharacterSprite(
  base: ProcessedSprite,
  spec: CharacterRigSpec
): RiggedCharacterSprite {
  const w = base.width;
  const h = base.height;
  const torsoCanvas = document.createElement('canvas');
  torsoCanvas.width = w;
  torsoCanvas.height = h;
  const ctx = torsoCanvas.getContext('2d', { willReadFrequently: true });

  if (ctx) {
    ctx.drawImage(base.canvas, 0, 0);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const cutYLeft = spec.legCutY;
    const cutYRight = spec.legCutYRight ?? spec.legCutY;
    const minCutStartY = Math.floor(h * Math.min(cutYLeft, cutYRight));
    const featherPx = Math.max(2, Math.round(h * 0.02));
    const bandMinX = Math.floor(w * spec.legBandX[0]);
    const bandMaxX = Math.ceil(w * spec.legBandX[1]);
    const featherLeft = spec.legBandX[0] > 0.005;
    const featherRight = spec.legBandX[1] < 0.995;
    const edgeFeatherX = Math.max(2, Math.round(w * 0.025));
    const fullCutY = spec.fullCutBelowY !== undefined ? Math.floor(h * spec.fullCutBelowY) : h + 1;

    for (let y = minCutStartY; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const xNorm = w > 1 ? x / (w - 1) : 0.5;
        const localCutY = h * (cutYLeft + (cutYRight - cutYLeft) * xNorm);

        let eraseAmt = 0;

        // 1. Primary leg band beneath the slanted coat hem
        if (y >= localCutY && x >= bandMinX && x <= bandMaxX) {
          const yFade = Math.min(1, (y - localCutY) / featherPx);
          const leftFade = featherLeft ? Math.min(1, (x - bandMinX) / edgeFeatherX) : 1;
          const rightFade = featherRight ? Math.min(1, (bandMaxX - x) / edgeFeatherX) : 1;
          eraseAmt = yFade * Math.min(leftFade, rightFade);
        }

        // 2. Full-width lower shoe clear (removes any protruding shoe toes/heels below cloaks or lanterns)
        if (y >= fullCutY) {
          const fullFade = Math.min(1, (y - fullCutY) / featherPx);
          if (fullFade > eraseAmt) eraseAmt = fullFade;
        }

        if (eraseAmt <= 0) continue;

        const aIdx = (y * w + x) * 4 + 3;
        data[aIdx] = eraseAmt >= 0.98 ? 0 : Math.round(data[aIdx] * (1 - eraseAmt));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return {
    full: base,
    torsoCanvas,
    width: w,
    height: h,
    defaultFacing: base.defaultFacing,
    anchorX: spec.hipCenterX,
    spec,
  };
}

/**
 * Draw a single 2-bone articulated 1940s woodcut leg (thigh + knee + shin + hinged boot)
 * in character-local coordinates where +X is forward (character's facing direction) and Y=0 is ground.
 */
function drawWoodcutLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  legLen: number,
  thighRad: number,
  kneeRad: number,
  footPitchRad: number,
  spec: CharacterRigSpec,
  isBackLeg: boolean,
  isBackView: boolean
) {
  const thighLen = legLen * 0.49;
  const shinLen = legLen * 0.51;
  const wScale = spec.legWidthScale ?? 1;
  const thighW = Math.max(4.4, legLen * 0.27) * wScale;
  const shinW = Math.max(3.6, legLen * 0.22) * wScale;

  // Forward kinematics (angle 0 = straight down; +angle = swinging forward toward +X)
  const kneeX = hipX + Math.sin(thighRad) * thighLen;
  const kneeY = hipY + Math.cos(thighRad) * thighLen;

  // Knee bends backward (negative relative to forward swing)
  const shinTotalRad = thighRad - kneeRad;
  const ankleX = kneeX + Math.sin(shinTotalRad) * shinLen;
  const ankleY = kneeY + Math.cos(shinTotalRad) * shinLen;

  const trouserFill = isBackLeg ? spec.trouserShadow : spec.trouserColor;
  const inkStroke = '#13110e';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Thick woodcut outer silhouette ink pass (thigh + shin)
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = thighW + 2.4;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();

  ctx.lineWidth = shinW + 2.3;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.lineTo(ankleX, ankleY);
  ctx.stroke();

  // 2. Trouser inner ink-wash fill
  ctx.strokeStyle = trouserFill;
  ctx.lineWidth = thighW;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();

  ctx.strokeStyle = spec.tallBoots ? spec.bootColor : trouserFill;
  ctx.lineWidth = shinW;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.lineTo(ankleX, ankleY);
  ctx.stroke();

  // Subtle woodcut front highlight crease along shin for front leg
  if (!isBackLeg) {
    ctx.strokeStyle = 'rgba(235, 222, 198, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hipX + 1, hipY + 1);
    ctx.lineTo(kneeX + 1, kneeY);
    ctx.lineTo(ankleX + 0.8, ankleY - 1);
    ctx.stroke();
  }

  // 3. Hinged 1940s Boot / Oxford / Sneaker anchored at ankle
  const bootLen = Math.max(6.8, legLen * 0.34);
  const bootH = Math.max(3.6, legLen * 0.175);
  ctx.save();
  ctx.translate(ankleX, ankleY);
  ctx.rotate(footPitchRad);

  const toeDir = isBackView ? 0.72 : 1.0;

  ctx.fillStyle = spec.bootColor;
  ctx.strokeStyle = inkStroke;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-bootLen * 0.36, -bootH * 0.55);
  ctx.lineTo(bootLen * 0.22 * toeDir, -bootH * 0.45);
  ctx.quadraticCurveTo(bootLen * 0.86 * toeDir, -bootH * 0.15, bootLen * 0.84 * toeDir, bootH * 0.45);
  ctx.lineTo(-bootLen * 0.36, bootH * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Optional sneaker sole / toe-cap or cuff highlight
  if (spec.bootAccent) {
    ctx.fillStyle = spec.bootAccent;
    ctx.fillRect(-bootLen * 0.3, bootH * 0.14, bootLen * 1.04 * toeDir, 1.3);
  } else if (!isBackLeg) {
    // Subtle leather boot shine
    ctx.strokeStyle = 'rgba(240, 226, 200, 0.24)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -bootH * 0.2);
    ctx.lineTo(bootLen * 0.52 * toeDir, -bootH * 0.02);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Render an articulated 60fps rigged character sprite with smooth idle breathing,
 * realistic 2-bone alternating leg stride, weight bounce, coat trailing shear,
 * and 2.5D horizontal turn easing.
 *
 * Returns current vertical bob offset (px) and active facing sign so callers
 * can attach lanterns/breath wisps/monogram badges in exact visual sync!
 */
export function drawRiggedCharacter(
  ctx: CanvasRenderingContext2D,
  rig: RiggedCharacterSprite,
  anchorX: number,
  anchorY: number,
  params: WalkAnimParams
): { bobPx: number; facingSign: number; strideSpread: number } {
  const {
    stridePhase,
    walkBlend,
    facingBlend,
    targetH,
    nowMs,
    seed = 0,
    isBackView = false,
    alpha,
  } = params;

  const wb = Math.max(0, Math.min(1, walkBlend));
  const breath = Math.sin(nowMs * 0.0028 + seed);

  // Double-frequency gait vertical bounce: lowest on wide contact (sin=±1), highest on passing (cos=±1)
  const strideSin = Math.sin(stridePhase);
  const strideCos = Math.cos(stridePhase);
  const walkBob = (Math.abs(strideCos) * 2.65 - 0.85) * wb;
  const idleBob = breath * 0.75 * (1 - wb * 0.7);
  const totalBob = walkBob + idleBob;

  // Dynamic upper-body squash/stretch & forward stride lean
  const breathScaleY = 1 + breath * 0.011 * (1 - wb * 0.65);
  const strideScaleY = 1 + (Math.abs(strideCos) - 0.5) * 0.022 * wb;
  const scaleY = breathScaleY * strideScaleY;
  const scaleXBody = 1 / Math.sqrt(scaleY);

  // Smooth 2.5D card-turn horizontal squeeze (never hits 0 so character never disappears mid-turn)
  const absTurn = Math.max(0.24, Math.abs(facingBlend));
  const facingSign = facingBlend >= 0 ? 1 : -1;
  const flipSign = facingSign * rig.defaultFacing;
  const drawScaleX = flipSign * absTurn;

  // Compute uniform scale from targetH
  const scale = targetH / rig.height;
  const drawW = rig.width * scale;
  const drawH = rig.height * scale;

  // Local hip & leg geometry (anchorY = ground contact plane)
  const legLen = targetH * rig.spec.hipHeightRatio;
  const hipBaseY = -legLen - 1.5;
  const hipGap = targetH * rig.spec.hipSpacingRatio;

  // 2-bone gait kinematics for Back Leg (phase + PI) and Front Leg (phase)
  // Idle stance: subtle natural 3/4 staggered feet
  const computeLegPose = (legPhase: number, isFront: boolean) => {
    const s = Math.sin(legPhase);
    const c = Math.cos(legPhase);

    // Idle relaxed stance angles
    const idleThigh = isFront ? 0.14 : -0.11;
    const idleKnee = isFront ? 0.05 : 0.09;
    const idleFoot = 0;

    // Active walk stride angles (amplified cleanly for 74px isometric readability!)
    const walkThigh = s * 0.54 + 0.06;
    // Knee flexes strongly during forward swing recovery (c > 0) and gently on push-off
    const swingFlex = Math.max(0, c) * 0.62;
    const pushFlex = Math.max(0, -s) * 0.26;
    const walkKnee = 0.08 + swingFlex + pushFlex;
    // Boot pitches heel-up on push-off and toe-up slightly before heel strike
    const walkFoot = Math.max(0, -s) * 0.32 - Math.max(0, c * s) * 0.16;

    return {
      thigh: idleThigh * (1 - wb) + walkThigh * wb,
      knee: idleKnee * (1 - wb) + walkKnee * wb,
      foot: idleFoot * (1 - wb) + walkFoot * wb,
      // Subtle vertical lift at hip during passing phase
      liftY: -Math.max(0, c) * 1.4 * wb,
    };
  };

  const frontLeg = computeLegPose(stridePhase, true);
  const backLeg = computeLegPose(stridePhase + Math.PI, false);

  // Subtle torso tilt: slight forward lean + alternating gait sway
  const leanRad = (0.045 * wb + strideSin * 0.022 * wb + Math.sin(nowMs * 0.0017 + seed) * 0.008 * (1 - wb));
  // Subtle coat-tail trailing shear when striding forward
  const coatShear = -(rig.spec.coatShear ?? 0.045) * wb * (0.65 + 0.35 * Math.abs(strideSin));

  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (alpha !== undefined) ctx.globalAlpha = alpha;

  // Apply facing flip + smooth 2.5D card-turn scale
  ctx.scale(drawScaleX, 1);

  // If the source sprite faces left (-1), leg kinematics in local space must still swing toward its forward side
  const localForward = rig.defaultFacing;
  ctx.save();
  if (localForward < 0) {
    ctx.scale(-1, 1);
  }

  // Draw BACK leg first (behind torso & front leg)
  drawWoodcutLeg(
    ctx,
    -hipGap * 0.62,
    hipBaseY - totalBob * 0.45 + backLeg.liftY,
    legLen,
    backLeg.thigh,
    backLeg.knee,
    backLeg.foot,
    rig.spec,
    true,
    isBackView
  );

  // Draw FRONT leg (still tucked cleanly beneath coat hem)
  drawWoodcutLeg(
    ctx,
    hipGap * 0.58,
    hipBaseY - totalBob * 0.45 + frontLeg.liftY,
    legLen,
    frontLeg.thigh,
    frontLeg.knee,
    frontLeg.foot,
    rig.spec,
    false,
    isBackView
  );
  ctx.restore();

  // Draw razor-sharp upper-body & coat cutout anchored at hip pivot with bob, lean, breathing & coat shear
  ctx.save();
  ctx.translate(0, -totalBob + 1.5);
  ctx.rotate(leanRad * localForward);
  // Subtle coat-tail trailing shear relative to waist
  if (Math.abs(coatShear) > 0.002) {
    ctx.transform(1, 0, coatShear * localForward, 1, 0, 0);
  }
  ctx.scale(scaleXBody, scaleY);
  ctx.drawImage(
    rig.torsoCanvas,
    -drawW * rig.anchorX,
    -drawH,
    drawW,
    drawH
  );
  ctx.restore();

  ctx.restore();

  return {
    bobPx: totalBob,
    facingSign,
    strideSpread: Math.abs(strideSin) * wb,
  };
}
