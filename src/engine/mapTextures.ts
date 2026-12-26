/**
 * 1940s Woodcut Printmaking Isometric Map Terrain & District Backdrop Engine
 * Pre-bakes 2:1 isometric-projected woodcut tile canvases (4 seamless variants per terrain type)
 * and crops panoramic nocturnal district backdrops for zero-allocation 60fps Canvas 2D rendering.
 */

import terrainAtlasUrl from '../assets/images/atlas_map_terrain.jpg';
import backdropsAtlasUrl from '../assets/images/atlas_map_backdrops.jpg';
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
  col: 0 | 1 | 2 | 3;
  row: 0 | 1;
  /** Subtle darkness veil so terrain sits naturally under bright woodcut characters/props */
  shadeAlpha: number;
  /** Cool Prussian-slate printmaking glaze unifying atlas tone across districts */
  tintRgba: string;
}

// atlas_map_terrain.jpg (4x2 uniform grid inside 2048x1024)
const TERRAIN_ATLAS_SPECS: Array<{ url: string; cols: number; rows: number; cells: TerrainCellSpec[] }> = [
  {
    url: terrainAtlasUrl,
    cols: 4,
    rows: 2,
    cells: [
      { type: 'cobble', col: 0, row: 0, shadeAlpha: 0.16, tintRgba: 'rgba(14, 24, 38, 0.10)' },
      { type: 'stone', col: 1, row: 0, shadeAlpha: 0.24, tintRgba: 'rgba(26, 36, 48, 0.14)' },
      { type: 'wood', col: 0, row: 1, shadeAlpha: 0.16, tintRgba: 'rgba(24, 24, 28, 0.12)' },
      { type: 'water', col: 1, row: 1, shadeAlpha: 0.20, tintRgba: 'rgba(12, 26, 40, 0.14)' },
      { type: 'mud', col: 2, row: 0, shadeAlpha: 0.18, tintRgba: 'rgba(18, 34, 28, 0.14)' },
      { type: 'carpet', col: 3, row: 0, shadeAlpha: 0.20, tintRgba: 'rgba(24, 18, 22, 0.14)' },
      { type: 'grate', col: 2, row: 1, shadeAlpha: 0.18, tintRgba: 'rgba(14, 26, 36, 0.16)' },
      { type: 'wall', col: 3, row: 1, shadeAlpha: 0.28, tintRgba: 'rgba(16, 20, 28, 0.16)' },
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
  spec: TerrainCellSpec,
  cols: number,
  rows: number
): HTMLCanvasElement[] {
  const cellW = Math.floor(img.naturalWidth / cols);
  const cellH = Math.floor(img.naturalHeight / rows);
  // Generous 14px inset strips any faint divider hairline between quadrants
  const inset = Math.max(12, Math.floor(cellW * 0.03));
  const qx = spec.col * cellW + inset;
  const qy = spec.row * cellH + inset;
  const qw = cellW - inset * 2;
  const qh = cellH - inset * 2;
  const subW = Math.floor(qw / 2);
  const subH = Math.floor(qh / 2);

  // Oversize by 2px to completely eliminate subpixel cracks and grid seams between adjacent tiles
  const outW = ISO_TILE_W + 4;
  const outH = ISO_TILE_H + 4;
  const variants: HTMLCanvasElement[] = [];

  for (let vy = 0; vy < 2; vy++) {
    for (let vx = 0; vx < 2; vx++) {
      // Alternate mirror per quadrant for seamless non-repeating variation at half the canvas count & bake time
      const flipX = (vx ^ vy) === 1;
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

      // Pre-baked 1940s woodcut linework & surface-grain engraving per terrain type (zero runtime FPS cost)
      const qhw = ISO_TILE_W * 0.5;
      const qhh = ISO_TILE_H * 0.5;
      if (spec.type === 'stone') {
        // Ashlar flagstone cross-seams + subtle bevel highlight + corner print hatching
        ctx.strokeStyle = 'rgba(10, 14, 20, 0.42)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(cx - qhw * 0.5, cy - qhh * 0.5);
        ctx.lineTo(cx + qhw * 0.5, cy + qhh * 0.5);
        ctx.moveTo(cx + qhw * 0.5, cy - qhh * 0.5);
        ctx.lineTo(cx - qhw * 0.5, cy + qhh * 0.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(222, 214, 194, 0.14)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - qhw * 0.5 + 1, cy - qhh * 0.5 - 0.8);
        ctx.lineTo(cx + qhw * 0.5 + 1, cy + qhh * 0.5 - 0.8);
        ctx.stroke();

        // Subtle drypoint corner crosshatch
        ctx.strokeStyle = 'rgba(10, 12, 16, 0.22)';
        ctx.lineWidth = 0.7;
        for (let k = -2; k <= 2; k += 2) {
          ctx.beginPath();
          ctx.moveTo(cx - 10 + k * 2.5, cy + 4 + k);
          ctx.lineTo(cx - 4 + k * 2.5, cy + 7 + k);
          ctx.stroke();
        }
      } else if (spec.type === 'cobble') {
        // Staggered rounded cobblestone ink grooves + wet rain crest highlights
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.42)';
        ctx.lineWidth = 0.9;
        for (const r of [-0.5, 0, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(cx - qhw * 0.72, cy + r * qhh);
          ctx.lineTo(cx + qhw * 0.72, cy + r * qhh);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(206, 216, 228, 0.14)';
        ctx.lineWidth = 0.9;
        const crestOffset = flipX ? -2 : 2;
        ctx.beginPath();
        ctx.moveTo(cx - 9 + crestOffset, cy - 5);
        ctx.lineTo(cx - 3 + crestOffset, cy - 2);
        ctx.moveTo(cx + 4 - crestOffset, cy + 3);
        ctx.lineTo(cx + 11 - crestOffset, cy + 6);
        ctx.stroke();
      } else if (spec.type === 'wood') {
        // Deck plank seams + wood grain hatch + cast-iron nailheads
        ctx.strokeStyle = 'rgba(14, 10, 8, 0.54)';
        ctx.lineWidth = 1.0;
        for (const t of [-0.55, -0.18, 0.18, 0.55]) {
          const sx = cx + t * qhw * 0.8;
          const sy = cy - t * qhh * 0.8;
          ctx.beginPath();
          ctx.moveTo(sx - qhw * 0.42, sy - qhh * 0.42);
          ctx.lineTo(sx + qhw * 0.42, sy + qhh * 0.42);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(12, 10, 8, 0.62)';
        for (const [nx, ny] of [[-12, -3], [-6, 6], [6, -6], [12, 3]]) {
          ctx.beginPath();
          ctx.arc(cx + nx, cy + ny, 0.95, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (spec.type === 'mud') {
        // Woodcut drypoint earth hatching & tiny wind-bent grass blade strokes
        ctx.strokeStyle = 'rgba(24, 42, 30, 0.42)';
        ctx.lineWidth = 0.95;
        const shift = flipX ? -3 : 3;
        for (const [tx, ty] of [[-12, 2], [2, -5], [11, 4], [-3, 7]]) {
          ctx.beginPath();
          ctx.moveTo(cx + tx + shift, cy + ty);
          ctx.lineTo(cx + tx + shift - 1.5, cy + ty - 4.2);
          ctx.moveTo(cx + tx + shift + 2.2, cy + ty + 0.5);
          ctx.lineTo(cx + tx + shift + 3.4, cy + ty - 3.6);
          ctx.stroke();
        }
      } else if (spec.type === 'wall') {
        // Crisp running-bond brick mortar & woodcut diagonal crosshatch
        ctx.strokeStyle = 'rgba(8, 10, 14, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - qhw * 0.65, cy - qhh * 0.25);
        ctx.lineTo(cx + qhw * 0.65, cy + qhh * 0.25);
        ctx.moveTo(cx - qhw * 0.65, cy + qhh * 0.25);
        ctx.lineTo(cx + qhw * 0.65, cy - qhh * 0.25);
        ctx.stroke();
      }

      // Faint ink diamond outline enhances tile legibility across low-light districts
      ctx.strokeStyle =
        spec.type === 'stone'
          ? 'rgba(18, 22, 28, 0.22)'
          : spec.type === 'cobble'
          ? 'rgba(10, 14, 22, 0.26)'
          : 'rgba(10, 12, 16, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy - qhh);
      ctx.lineTo(cx + qhw, cy);
      ctx.lineTo(cx, cy + qhh);
      ctx.lineTo(cx - qhw, cy);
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

  // 1. Load & bake all 8 woodcut terrain textures from a single merged 4x2 atlas
  for (const atlas of TERRAIN_ATLAS_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // Bake core visible terrains immediately, yield before secondary terrains
      const primary = new Set<TexturedTileType>(['cobble', 'stone', 'wall', 'wood']);
      const primaryCells = atlas.cells.filter((c) => primary.has(c.type));
      const secondaryCells = atlas.cells.filter((c) => !primary.has(c.type));
      for (const cell of primaryCells) {
        const baked = bakeIsoTileVariants(img, cell, atlas.cols, atlas.rows);
        if (baked.length >= 4) {
          isoTileCache[cell.type] = baked;
        }
      }
      if (secondaryCells.length > 0) {
        window.setTimeout(() => {
          for (const cell of secondaryCells) {
            const baked = bakeIsoTileVariants(img, cell, atlas.cols, atlas.rows);
            if (baked.length >= 4) {
              isoTileCache[cell.type] = baked;
            }
          }
        }, 0);
      }
    };
    img.src = atlas.url;
  }

  // 2. Load all 4 panoramic nocturnal backdrops from a single merged 2x2 atlas
  const backdropImg = new Image();
  backdropImg.decoding = 'async';
  backdropImg.onload = () => {
    const setQuad = (
      mapId: MapId,
      qCol: 0 | 1,
      qRow: 0 | 1,
      crop: { cropX: number; cropY: number; cropW: number; cropH: number; focusY: number; baseAlpha: number }
    ) => {
      backdropCache[mapId] = {
        image: backdropImg,
        cropX: qCol * 0.5 + crop.cropX * 0.5,
        cropY: qRow * 0.5 + crop.cropY * 0.5,
        cropW: crop.cropW * 0.5,
        cropH: crop.cropH * 0.5,
        focusY: crop.focusY,
        baseAlpha: crop.baseAlpha,
      };
    };

    setQuad('yard', 0, 0, {
      cropX: 0.03,
      cropY: 0.04,
      cropW: 0.94,
      cropH: 0.92,
      focusY: 0.3,
      baseAlpha: 0.56,
    });
    setQuad('park', 1, 0, {
      cropX: 0.01,
      cropY: 0.01,
      cropW: 0.98,
      cropH: 0.98,
      focusY: 0.34,
      baseAlpha: 0.6,
    });
    setQuad('cellar', 0, 1, {
      cropX: 0.03,
      cropY: 0.04,
      cropW: 0.94,
      cropH: 0.92,
      focusY: 0.34,
      baseAlpha: 0.54,
    });
    setQuad('harbor', 1, 1, {
      cropX: 0.04,
      cropY: 0.05,
      cropW: 0.92,
      cropH: 0.88,
      focusY: 0.34,
      baseAlpha: 0.56,
    });
  };
  backdropImg.src = backdropsAtlasUrl;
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
