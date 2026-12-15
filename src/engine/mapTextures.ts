/**
 * 1940s Woodcut Printmaking Isometric Map Terrain & District Backdrop Engine
 * Pre-bakes 2:1 isometric-projected woodcut tile canvases (4 seamless variants per terrain type)
 * and crops panoramic nocturnal district backdrops for zero-allocation 60fps Canvas 2D rendering.
 */

import terrainAtlasAUrl from '../assets/images/map_terrain_atlas_a_1796626018315.jpg';
import terrainAtlasBUrl from '../assets/images/map_terrain_atlas_b_1796626042784.jpg';
import backdropYardUrl from '../assets/images/map_backdrop_yard_park_1796626025314.jpg';
import backdropParkUrl from '../assets/images/backdrop_clocktower_park_1797332633941.jpg';
import backdropCellarUrl from '../assets/images/map_backdrop_cellar_1796626009140.jpg';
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

interface TerrainCellSpec {
  type: TexturedTileType;
  col: 0 | 1;
  row: 0 | 1;
  /** Subtle darkness veil so terrain sits naturally under bright woodcut characters/props */
  shadeAlpha: number;
}

const TERRAIN_ATLAS_SPECS: Array<{ url: string; cells: TerrainCellSpec[] }> = [
  {
    url: terrainAtlasAUrl,
    cells: [
      { type: 'cobble', col: 0, row: 0, shadeAlpha: 0.24 },
      { type: 'stone', col: 1, row: 0, shadeAlpha: 0.34 },
      { type: 'wood', col: 0, row: 1, shadeAlpha: 0.22 },
      { type: 'water', col: 1, row: 1, shadeAlpha: 0.26 },
    ],
  },
  {
    url: terrainAtlasBUrl,
    cells: [
      { type: 'mud', col: 0, row: 0, shadeAlpha: 0.28 },
      { type: 'carpet', col: 1, row: 0, shadeAlpha: 0.16 },
      { type: 'grate', col: 0, row: 1, shadeAlpha: 0.18 },
      { type: 'wall', col: 1, row: 1, shadeAlpha: 0.52 },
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

  // Oversize by 1px to eliminate subpixel hairline cracks between adjacent diamonds
  const outW = ISO_TILE_W + 2;
  const outH = ISO_TILE_H + 2;
  const variants: HTMLCanvasElement[] = [];

  for (let vy = 0; vy < 2; vy++) {
    for (let vx = 0; vx < 2; vx++) {
      const c = document.createElement('canvas');
      c.width = outW;
      c.height = outH;
      const ctx = c.getContext('2d');
      if (!ctx) continue;

      const cx = outW * 0.5;
      const cy = outH * 0.5;
      const hw = ISO_TILE_W * 0.5 + 0.6;
      const hh = ISO_TILE_H * 0.5 + 0.6;

      // Clip to exact isometric diamond
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.clip();

      // Exact 2:1 isometric affine projection mapping (0..subW, 0..subH) -> diamond
      const a = hw / subW;
      const b = hh / subW;
      const cMat = -hw / subH;
      const d = hh / subH;
      const e = cx;
      const f = cy - hh;
      ctx.setTransform(a, b, cMat, d, e, f);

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

      // Reset transform & apply nocturnal tonal harmony veil
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (spec.shadeAlpha > 0) {
        ctx.fillStyle = `rgba(10, 14, 20, ${spec.shadeAlpha})`;
        ctx.fillRect(0, 0, outW, outH);
      }

      // Crisp subtle dark-ink engraving edge around tile diamond
      ctx.strokeStyle =
        spec.type === 'water'
          ? 'rgba(120, 174, 202, 0.08)'
          : 'rgba(10, 12, 16, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh + 0.5);
      ctx.lineTo(cx + hw - 0.5, cy);
      ctx.lineTo(cx, cy + hh - 0.5);
      ctx.lineTo(cx - hw + 0.5, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
      variants.push(c);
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
        if (baked.length === 4) {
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
    cropX: 0,
    cropY: 0,
    cropW: 1,
    cropH: 1,
    focusY: 0.28,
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
    cropX: 0.04,
    cropY: 0.04,
    cropW: 0.92,
    cropH: 0.86,
    focusY: 0.2,
    baseAlpha: 0.44,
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
  if (!variants || variants.length < 4) return null;
  const idx = (Math.abs(gx) & 1) + (Math.abs(gy) & 1) * 2;
  return variants[idx] ?? null;
}

export function getDistrictBackdrop(mapId: MapId): CroppedBackdrop | null {
  return backdropCache[mapId] ?? null;
}
