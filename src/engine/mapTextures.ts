/**
 * 1940s Woodcut Printmaking Isometric Map Terrain & District Backdrop Engine
 * Pre-bakes 2:1 isometric-projected woodcut tile canvases (4 seamless variants per terrain type)
 * and crops panoramic nocturnal district backdrops for zero-allocation 60fps Canvas 2D rendering.
 */

import terrainAtlasAUrl from '../assets/images/map_terrain_atlas_a_1796626018315.jpg';
import terrainAtlasBUrl from '../assets/images/map_terrain_atlas_b_1796626042784.jpg';
import backdropYardUrl from '../assets/images/backdrop_old_yard_1797689184553.jpg';
import backdropParkUrl from '../assets/images/backdrop_clocktower_park_1797332633941.jpg';
import backdropCellarUrl from '../assets/images/backdrop_cellar_vault_1797690802632.jpg';
import backdropHarborUrl from '../assets/images/map_backdrop_harbor_1796626023702.jpg';
import worldOverviewMapUrl from '../assets/images/map_world_overview_1796626009039.jpg';

import type { MapId } from '../data/crpgWorld';
import type { TileType } from './districtMaps';
import { ISO_TILE_H, ISO_TILE_W } from './pathfinding';

export const FOGBELL_WORLD_MAP_URL = worldOverviewMapUrl;

export interface CroppedBackdrop {
  image: HTMLImageElement;
  /** Normalized crop rect (0..1) to trim outer paper margins cleanly */
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  /** Vertical focal bias when covering viewport (0 = top, 0.5 = center) */
  focusY: number;
  /** Base opacity multiplier before nocturnal dimming */
  baseAlpha: number;
}

type TexturedTileType = Exclude<TileType, 'void'>;

/**
 * Unified 1940s European woodcut printmaking filter presets shared across all districts
 * so brick masonry, park limestone, autumn foliage, storm-drain ironwork, and cargo props
 * hold one consistent nocturnal Prussian-slate ink value and saturation.
 */
export const SPRITE_PRINT_FILTERS = {
  cellarBrick: 'brightness(0.84) saturate(0.62)',
  parkStone: 'brightness(0.86) saturate(0.76)',
  foliageBirch: 'brightness(0.9) saturate(0.8) sepia(0.24)',
  foliageChestnut: 'brightness(0.88) saturate(0.84)',
  sewerIron: 'brightness(0.86) saturate(0.78)',
  printBase: 'brightness(0.92) saturate(0.88)',
} as const;

export type SpritePrintFilterKey = keyof typeof SPRITE_PRINT_FILTERS;

interface TerrainCellSpec {
  type: TexturedTileType;
  col: 0 | 1;
  row: 0 | 1;
  /** Subtle darkness veil so terrain sits naturally under bright woodcut characters/props */
  shadeAlpha: number;
  /** Cool Prussian-slate printmaking glaze unifying atlas tone across districts */
  tintRgba: string;
}

const TERRAIN_ATLAS_SPECS: Array<{ url: string; cells: TerrainCellSpec[] }> = [
  {
    url: terrainAtlasAUrl,
    cells: [
      { type: 'cobble', col: 0, row: 0, shadeAlpha: 0.24, tintRgba: 'rgba(14, 24, 38, 0.14)' },
      { type: 'stone', col: 1, row: 0, shadeAlpha: 0.44, tintRgba: 'rgba(22, 36, 52, 0.28)' },
      { type: 'wood', col: 0, row: 1, shadeAlpha: 0.26, tintRgba: 'rgba(18, 28, 38, 0.18)' },
      { type: 'water', col: 1, row: 1, shadeAlpha: 0.26, tintRgba: 'rgba(12, 26, 40, 0.16)' },
    ],
  },
  {
    url: terrainAtlasBUrl,
    cells: [
      { type: 'mud', col: 0, row: 0, shadeAlpha: 0.28, tintRgba: 'rgba(18, 30, 34, 0.18)' },
      { type: 'carpet', col: 1, row: 0, shadeAlpha: 0.26, tintRgba: 'rgba(18, 20, 28, 0.18)' },
      { type: 'grate', col: 0, row: 1, shadeAlpha: 0.24, tintRgba: 'rgba(14, 28, 38, 0.22)' },
      { type: 'wall', col: 1, row: 1, shadeAlpha: 0.52, tintRgba: 'rgba(12, 20, 30, 0.24)' },
    ],
  },
];

// 4 pre-warped 2:1 isometric diamond variants per terrain type (2x2 seamless tiling phase)
const isoTileCache: Partial<Record<TexturedTileType, HTMLCanvasElement[]>> = {};
const backdropCache: Partial<Record<MapId, CroppedBackdrop>> = {};

let startedLoading = false;

/**
 * Project a 2x2 grid of square sub-regions from a quadrant texture into 4 exact 2:1 isometric
 * diamond canvases using an affine transform matrix. Adjacent tiles at (gx, gy) pick
 * variant ((gx & 1) + (gy & 1) * 2) so seams flow organically without repetitive stamping.
 */
function bakeIsoTileVariants(
  img: HTMLImageElement,
  spec: TerrainCellSpec
): HTMLCanvasElement[] {
  const halfW = Math.floor(img.naturalWidth / 2);
  const halfH = Math.floor(img.naturalHeight / 2);
  // Generous 14px inset strips any faint divider hairline between quadrants
  const inset = Math.max(12, Math.floor(halfW * 0.03));
  const qx = spec.col * halfW + inset;
  const qy = spec.row * halfH + inset;
  const qw = halfW - inset * 2;
  const qh = halfH - inset * 2;
  const subW = Math.floor(qw / 2);
  const subH = Math.floor(qh / 2);

  // Oversize by 2px to completely eliminate subpixel cracks and grid seams between adjacent tiles
  const outW = ISO_TILE_W + 4;
  const outH = ISO_TILE_H + 4;
  const variants: HTMLCanvasElement[] = [];

  for (let vy = 0; vy < 2; vy++) {
    for (let vx = 0; vx < 2; vx++) {
      for (const flipX of [false, true]) {
        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d');
        if (!ctx) continue;

        const cx = outW * 0.5;
        const cy = outH * 0.5;
        const hw = ISO_TILE_W * 0.5 + 1.1;
        const hh = ISO_TILE_H * 0.5 + 1.1;

        // Clip to slightly oversized isometric diamond so neighbors overlap softly without seam lines
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy - hh);
        ctx.lineTo(cx + hw, cy);
        ctx.lineTo(cx, cy + hh);
        ctx.lineTo(cx - hw, cy);
        ctx.closePath();
        ctx.clip();

        // Exact 2:1 isometric affine projection mapping (0..subW, 0..subH) -> diamond
        if (flipX) {
          ctx.translate(outW, 0);
          ctx.scale(-1, 1);
        }
        const a = hw / subW;
        const b = hh / subW;
        const cMat = -hw / subH;
        const d = hh / subH;
        const e = cx;
        const f = cy - hh;
        ctx.transform(a, b, cMat, d, e, f);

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

        // Reset transform & apply unified nocturnal Prussian-slate printmaking glaze
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (spec.shadeAlpha > 0) {
          ctx.fillStyle = `rgba(10, 14, 20, ${spec.shadeAlpha})`;
          ctx.fillRect(0, 0, outW, outH);
        }
        if (spec.tintRgba) {
          ctx.fillStyle = spec.tintRgba;
          ctx.fillRect(0, 0, outW, outH);
        }

        ctx.restore();
        variants.push(c);
      }
    }
  }

  return variants;
}

/**
 * Kick off asynchronous loading & isometric pre-baking of all 8 terrain textures
 * and all 4 district atmospheric backdrops once per session.
 */
export function ensureMapArtLoaded(): void {
  if (startedLoading) return;
  startedLoading = true;

  // 1. Load & bake 8 woodcut terrain textures
  for (const atlas of TERRAIN_ATLAS_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const cell of atlas.cells) {
        const baked = bakeIsoTileVariants(img, cell);
        if (baked.length >= 4) {
          isoTileCache[cell.type] = baked;
        }
      }
    };
    img.src = atlas.url;
  }

  // 2. Load 4 dedicated panoramic nocturnal backdrops (Yard, Park Clocktower, Cellar, Harbor)
  const loadBackdrop = (
    url: string,
    targets: MapId[],
    crop: { cropX: number; cropY: number; cropW: number; cropH: number; focusY: number; baseAlpha: number }
  ) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const entry: CroppedBackdrop = { image: img, ...crop };
      targets.forEach((m) => {
        backdropCache[m] = entry;
      });
    };
    img.src = url;
  };

  loadBackdrop(backdropYardUrl, ['yard'], {
    cropX: 0.03,
    cropY: 0.04,
    cropW: 0.94,
    cropH: 0.92,
    focusY: 0.3,
    baseAlpha: 0.56,
  });

  loadBackdrop(backdropParkUrl, ['park'], {
    cropX: 0,
    cropY: 0,
    cropW: 1,
    cropH: 1,
    focusY: 0.34,
    baseAlpha: 0.6,
  });

  loadBackdrop(backdropCellarUrl, ['cellar'], {
    cropX: 0.03,
    cropY: 0.04,
    cropW: 0.94,
    cropH: 0.92,
    focusY: 0.34,
    baseAlpha: 0.54,
  });

  loadBackdrop(backdropHarborUrl, ['harbor'], {
    cropX: 0.04,
    cropY: 0.05,
    cropW: 0.92,
    cropH: 0.88,
    focusY: 0.34,
    baseAlpha: 0.56,
  });
}

export function getIsoTerrainTile(
  type: TileType,
  gx: number,
  gy: number
): HTMLCanvasElement | null {
  if (type === 'void') return null;
  const variants = isoTileCache[type];
  if (!variants || variants.length === 0) return null;
  // Deterministic spatial hash across all 8 variants (works for negative outskirt coords too)
  let h = Math.imul(gx | 0, 73856093) ^ Math.imul(gy | 0, 19349663) ^ Math.imul((gx + gy) | 0, 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  const idx = (h >>> 0) % variants.length;
  return variants[idx] ?? null;
}

export function getDistrictBackdrop(mapId: MapId): CroppedBackdrop | null {
  return backdropCache[mapId] ?? null;
}
