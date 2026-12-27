/**
 * 1940s Woodcut District-Differentiated Ground Texture Atlas Engine
 * Slices two 2x2 seamless woodcut ground atlases (8 distinct surface materials)
 * into pre-warped 2:1 isometric diamond variants (4 variants per material = 32 tiny canvases)
 * with tailored nocturnal Prussian-slate color grading so every quarter & main boulevard
 * of Fogbell City carries unmistakable material identity at 60fps.
 */

import urbanAtlasUrl from '../assets/images/atlas_ground_tiles_urban_1798388155885.jpg';
import fringeAtlasUrl from '../assets/images/atlas_ground_tiles_fringe_1798388158864.jpg';
import type { TileType } from './districtMaps';
import { ISO_TILE_H, ISO_TILE_W } from './pathfinding';

export type GroundTextureKey =
  | 'old_cobble'
  | 'civic_herringbone'
  | 'avenue_basalt'
  | 'market_terracotta'
  | 'cellar_brick'
  | 'harbor_timber'
  | 'park_moss_gravel'
  | 'rail_ballast';

interface QuadrantSpec {
  key: GroundTextureKey;
  col: 0 | 1;
  row: 0 | 1;
  /** Darkening veil applied after affine projection to balance bright woodcut plates for night play */
  shadeAlpha: number;
  /** Cool/warm nocturnal printmaking glaze preserving inter-district contrast */
  tintRgba: string;
  /** Subtle multiplicative CSS filter string applied while drawing source quadrant */
  filter: string;
}

const ATLAS_SPECS: Array<{ url: string; cells: QuadrantSpec[] }> = [
  {
    url: urbanAtlasUrl,
    cells: [
      {
        key: 'old_cobble',
        col: 0,
        row: 0,
        shadeAlpha: 0.24,
        tintRgba: 'rgba(54, 42, 28, 0.20)',
        filter: 'brightness(0.84) saturate(0.76) contrast(1.06)',
      },
      {
        key: 'civic_herringbone',
        col: 1,
        row: 0,
        // Ivory herringbone plate is naturally bright — grade down ~48% so plazas glow softly at night
        shadeAlpha: 0.36,
        tintRgba: 'rgba(28, 38, 52, 0.28)',
        filter: 'brightness(0.68) saturate(0.66) contrast(1.04)',
      },
      {
        key: 'avenue_basalt',
        col: 0,
        row: 1,
        shadeAlpha: 0.28,
        tintRgba: 'rgba(12, 22, 36, 0.32)',
        filter: 'brightness(0.78) saturate(0.84) contrast(1.12)',
      },
      {
        key: 'market_terracotta',
        col: 1,
        row: 1,
        shadeAlpha: 0.28,
        tintRgba: 'rgba(66, 36, 22, 0.24)',
        filter: 'brightness(0.78) saturate(0.74) contrast(1.06)',
      },
    ],
  },
  {
    url: fringeAtlasUrl,
    cells: [
      {
        key: 'cellar_brick',
        col: 0,
        row: 0,
        shadeAlpha: 0.26,
        tintRgba: 'rgba(34, 22, 16, 0.28)',
        filter: 'brightness(0.80) saturate(0.68) contrast(1.10)',
      },
      {
        key: 'harbor_timber',
        col: 1,
        row: 0,
        shadeAlpha: 0.24,
        tintRgba: 'rgba(22, 46, 56, 0.24)',
        filter: 'brightness(0.80) saturate(0.72) contrast(1.08)',
      },
      {
        key: 'park_moss_gravel',
        col: 0,
        row: 1,
        shadeAlpha: 0.24,
        tintRgba: 'rgba(22, 46, 34, 0.26)',
        filter: 'brightness(0.80) saturate(0.82) contrast(1.06)',
      },
      {
        key: 'rail_ballast',
        col: 1,
        row: 1,
        shadeAlpha: 0.28,
        tintRgba: 'rgba(34, 26, 22, 0.24)',
        filter: 'brightness(0.78) saturate(0.68) contrast(1.12)',
      },
    ],
  },
];

const groundCache: Partial<Record<GroundTextureKey, HTMLCanvasElement[]>> = {};
let startedLoading = false;

function bakeQuadrantVariants(
  img: HTMLImageElement,
  spec: QuadrantSpec
): HTMLCanvasElement[] {
  const cellW = Math.floor(img.naturalWidth / 2);
  const cellH = Math.floor(img.naturalHeight / 2);
  // Generous 4% inset guarantees divider lines between 2x2 quadrants never bleed into tiles
  const insetX = Math.max(12, Math.floor(cellW * 0.042));
  const insetY = Math.max(12, Math.floor(cellH * 0.042));
  const qx = spec.col * cellW + insetX;
  const qy = spec.row * cellH + insetY;
  const qw = Math.max(32, cellW - insetX * 2);
  const qh = Math.max(32, cellH - insetY * 2);
  const subW = Math.floor(qw / 2);
  const subH = Math.floor(qh / 2);

  // Oversize by 4px to eliminate subpixel hairline cracks between adjacent isometric diamonds
  const outW = ISO_TILE_W + 4;
  const outH = ISO_TILE_H + 4;
  const variants: HTMLCanvasElement[] = [];

  for (let vy = 0; vy < 2; vy++) {
    for (let vx = 0; vx < 2; vx++) {
      const idx = vy * 2 + vx;
      const flipX = (vx ^ vy) === 1;
      const c = document.createElement('canvas');
      c.width = outW;
      c.height = outH;
      const ctx = c.getContext('2d');
      if (!ctx) continue;

      const cx = outW * 0.5;
      const cy = outH * 0.5;
      const hw = ISO_TILE_W * 0.5 + 1.15;
      const hh = ISO_TILE_H * 0.5 + 1.15;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.clip();

      // Exact 2:1 isometric affine projection mapping quadrant sub-tile -> diamond
      ctx.save();
      if (flipX) {
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
      }
      ctx.filter = spec.filter;
      const a = hw / subW;
      const b = hh / subW;
      const cMat = -hw / subH;
      const d = hh / subH;
      ctx.transform(a, b, cMat, d, cx, cy - hh);

      ctx.drawImage(
        img,
        qx + vx * subW,
        qy + vy * subH,
        subW,
        subH,
        0,
        0,
        subW,
        subH
      );
      ctx.restore();

      // Nocturnal printmaking glaze & quarter color balance
      ctx.fillStyle = `rgba(10, 14, 20, ${spec.shadeAlpha})`;
      ctx.fillRect(0, 0, outW, outH);
      ctx.fillStyle = spec.tintRgba;
      ctx.fillRect(0, 0, outW, outH);

      // Subtle per-variant value break to eliminate mechanical checkerboard tiling
      const microTone = [0.03, -0.02, 0.0, 0.025][idx] ?? 0;
      if (microTone > 0) {
        ctx.fillStyle = `rgba(218, 206, 180, ${microTone})`;
        ctx.fillRect(0, 0, outW, outH);
      } else if (microTone < 0) {
        ctx.fillStyle = `rgba(6, 10, 16, ${Math.abs(microTone)})`;
        ctx.fillRect(0, 0, outW, outH);
      }

      // Delicate woodcut stone bevel rim along upper edges for crisp nocturnal legibility
      ctx.strokeStyle = 'rgba(214, 206, 186, 0.05)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - hw + 1, cy);
      ctx.lineTo(cx, cy - hh + 1);
      ctx.lineTo(cx + hw - 1, cy);
      ctx.stroke();

      ctx.restore();
      variants.push(c);
    }
  }

  return variants;
}

export function ensureGroundTexturesLoaded(): void {
  if (startedLoading || typeof Image === 'undefined') return;
  startedLoading = true;

  for (const atlas of ATLAS_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const spec of atlas.cells) {
        try {
          groundCache[spec.key] = bakeQuadrantVariants(img, spec);
        } catch {
          // Graceful fallback to existing terrain tiles if canvas slicing fails
        }
      }
    };
    img.src = atlas.url;
  }
}

/** True for Fogbell City's primary arterial avenues, ring boulevards, and Central Crossroads Plaza */
export function isMainBoulevardTile(gx: number, gy: number): boolean {
  const onClocktowerAve = gx >= 245 && gx <= 254 && gy >= 28 && gy <= 472;
  const onHarborAve = gy >= 245 && gy <= 254 && gx >= 28 && gx <= 406;
  const inCentralPlaza = gx >= 238 && gx <= 261 && gy >= 238 && gy <= 261;
  const onWestRing = gx >= 107 && gx <= 116 && gy >= 106 && gy <= 394;
  const onEastRing = gx >= 379 && gx <= 388 && gy >= 106 && gy <= 198;
  const onNorthRing = gy >= 107 && gy <= 116 && gx >= 106 && gx <= 388;
  const onSouthRing = gy >= 383 && gy <= 392 && gx >= 106 && gx <= 354;
  return (
    onClocktowerAve ||
    onHarborAve ||
    inCentralPlaza ||
    onWestRing ||
    onEastRing ||
    onNorthRing ||
    onSouthRing
  );
}

/** Returns true if the tile belongs to the Central Crossroads Plaza frame around (250, 250) */
export function isCentralCrossroadsPlaza(gx: number, gy: number): boolean {
  return gx >= 238 && gx <= 261 && gy >= 238 && gy <= 261;
}

/**
 * Deterministic spatial resolver assigning one of the 8 distinct woodcut ground materials
 * across ALL 4 core story districts, ALL 6 landmark/outskirt quarters, and main avenues.
 */
export function resolveGroundTextureKey(
  gx: number,
  gy: number,
  tile: TileType,
  quarterId: string,
  inCellarRoom: boolean
): GroundTextureKey | null {
  if (tile === 'void' || tile === 'water' || tile === 'wall' || tile === 'carpet') {
    return null;
  }

  // Interior cellar takes strict priority over surrounding district grounds
  if (inCellarRoom) {
    return tile === 'wood' ? null : 'cellar_brick';
  }

  // Steel tram tracks rest over crushed rail ballast in the rail yard, basalt elsewhere
  if (tile === 'grate') {
    return quarterId === 'q_railyard' ? 'rail_ballast' : 'avenue_basalt';
  }

  // Harbor boardwalk planks (preserve cellar & inland warm oak wood floorboards)
  if (tile === 'wood') {
    return quarterId === 'core_harbor' || quarterId === 'q_outer_harbor' || gx >= 360
      ? 'harbor_timber'
      : null;
  }

  // Earth/mud surfaces shift cleanly between mossy park gravel and industrial cinder ballast
  if (tile === 'mud') {
    return quarterId === 'q_railyard' ? 'rail_ballast' : 'park_moss_gravel';
  }

  // Cobble roadways: unmistakable dark wet basalt on main boulevards vs quarter-tuned side lanes
  if (tile === 'cobble') {
    if (isMainBoulevardTile(gx, gy)) {
      return 'avenue_basalt';
    }
    switch (quarterId) {
      case 'q_railyard':
        return 'rail_ballast';
      case 'q_market':
        return 'market_terracotta';
      case 'core_harbor':
      case 'q_outer_harbor':
        return 'avenue_basalt';
      case 'core_park':
      case 'q_cemetery':
        return 'park_moss_gravel';
      case 'q_civic':
      case 'q_cathedral':
      case 'core_yard':
      default:
        return 'old_cobble';
    }
  }

  // Stone sidewalks, plazas & courtyards — strongest inter-district visual signature
  if (tile === 'stone') {
    if (isCentralCrossroadsPlaza(gx, gy)) {
      return 'civic_herringbone';
    }
    switch (quarterId) {
      case 'q_cathedral':
      case 'q_civic':
        return 'civic_herringbone';
      case 'q_market':
        return 'market_terracotta';
      case 'q_railyard':
        return 'rail_ballast';
      case 'core_cellar':
        return 'cellar_brick';
      case 'core_park':
      case 'q_cemetery':
      case 'q_outskirts':
        return 'park_moss_gravel';
      case 'core_harbor':
      case 'q_outer_harbor':
        return 'avenue_basalt';
      case 'core_yard':
      default:
        return 'old_cobble';
    }
  }

  return null;
}

/** Deterministic non-periodic variant picker in [0..3] so adjacent tiles never form visible grids */
export function getGroundDiamondVariant(
  key: GroundTextureKey,
  gx: number,
  gy: number
): HTMLCanvasElement | null {
  const arr = groundCache[key];
  if (!arr || arr.length === 0) return null;
  let h = Math.imul(gx, 374761393) ^ Math.imul(gy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return arr[h & 3] ?? arr[0];
}
