/**
 * Infinite CRPG Outskirts, Organic Surface Weathering & Misty Horizon Engine
 * Extends the 50x50 playable Fogbell districts seamlessly in every direction so
 * the world reads as a vast, living 1940s European noir city fading into fog
 * instead of a floating chessboard slab.
 */

import { ISO_TILE_H, ISO_TILE_W, gridToIso, isoToGrid } from './pathfinding';
import type { TileType, UnifiedWorldBlueprint } from './districtMaps';
import { getIsoTerrainTile } from './mapTextures';

/** Deterministic spatial integer hash in [0, 1) supporting negative outskirt coordinates */
export function tileHash(gx: number, gy: number, salt = 0): number {
  let h =
    Math.imul(gx | 0, 374761393) ^
    Math.imul(gy | 0, 668265263) ^
    Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise for organic terrain transitions & weathering washes */
function smoothNoise(x: number, y: number, salt = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = tileHash(ix, iy, salt);
  const b = tileHash(ix + 1, iy, salt);
  const c = tileHash(ix, iy + 1, salt);
  const d = tileHash(ix + 1, iy + 1, salt);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Determine natural continuation terrain for any coordinate outside the playable 50x50 grid.
 * Matches each quadrant seamlessly:
 *  - Northeast/East (harbor): endless nocturnal harbor sea
 *  - Northwest/West (yard): rain-slick cobbled outskirts & misty lanes
 *  - Southeast/South (park): mossy parklands & winding stone footpaths
 *  - Southwest/West (cellar): wet stone masonry & subterranean outer vaults
 */
export function resolveOutskirtTile(gx: number, gy: number, wbSize: number): TileType {
  // Distance beyond playable square border
  const dx = gx < 0 ? -gx : gx >= wbSize ? gx - (wbSize - 1) : 0;
  const dy = gy < 0 ? -gy : gy >= wbSize ? gy - (wbSize - 1) : 0;
  const edgeDist = Math.max(dx, dy);
  const n = smoothNoise(gx * 0.19, gy * 0.19, 11);
  const n2 = smoothNoise(gx * 0.09, gy * 0.09, 29);

  // Endless harbor bay stretching east & north from the Harbor quadrant
  if (gx >= 25 && gy < 25) {
    // Occasional dark breakwater stone ridge near the distant harbor mouth
    if (gx > 52 && gx < 55 && gy > 16 && gy < 22 && n > 0.56) {
      return 'stone';
    }
    return 'water';
  }

  // Harbor southern quay border continuing east into misty coastline
  if (gx >= wbSize && gy >= 25 && gy <= 27) {
    return n > 0.42 ? 'stone' : 'cobble';
  }

  // Parkland quadrant outskirts (east & south)
  if (gx >= 25 && gy >= 25) {
    // Gentle winding park footpath ribbons continuing outward
    const pathWave = Math.sin(gx * 0.18 + gy * 0.11) + Math.cos(gy * 0.17 - gx * 0.08);
    if (edgeDist <= 3 && Math.abs(pathWave) < 0.34) return 'stone';
    if (n2 > 0.66 && edgeDist > 2) return 'cobble';
    if (Math.abs(pathWave) < 0.24 && edgeDist <= 10) return 'cobble';
    return 'mud';
  }

  // Cellar quadrant outskirts (west & south)
  if (gx < 26 && gy >= 25) {
    if (edgeDist === 1 && n > 0.35) return 'stone';
    if (n > 0.62) return 'cobble';
    if (n2 < 0.34 && edgeDist > 3) return 'mud';
    return 'stone';
  }

  // Yard / Old Town outskirts (north & west) — endless cobbled European streets
  if (edgeDist <= 2) {
    return n > 0.32 ? 'cobble' : 'stone';
  }
  if (n2 > 0.68) return 'mud';
  if (n > 0.62) return 'stone';
  return 'cobble';
}

const FALLBACK_BASE: Record<Exclude<TileType, 'void'>, string> = {
  cobble: '#1e242e',
  stone: '#252c36',
  wood: '#2f231b',
  mud: '#19201c',
  carpet: '#381e21',
  grate: '#192124',
  water: '#0c1a27',
  wall: '#12171e',
};

/**
 * Compute exact visible world-grid bounding box from camera viewport corners.
 */
function getVisibleGridBounds(
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  pad = 3
): { minGx: number; maxGx: number; minGy: number; maxGy: number } {
  const halfW = viewW * 0.5 / zoom;
  const halfH = viewH * 0.5 / zoom;
  const corners = [
    isoToGrid(camCenterX - halfW, camCenterY - halfH),
    isoToGrid(camCenterX + halfW, camCenterY - halfH),
    isoToGrid(camCenterX + halfW, camCenterY + halfH),
    isoToGrid(camCenterX - halfW, camCenterY + halfH),
  ];
  let minGx = Infinity;
  let maxGx = -Infinity;
  let minGy = Infinity;
  let maxGy = -Infinity;
  for (const c of corners) {
    if (c.x < minGx) minGx = c.x;
    if (c.x > maxGx) maxGx = c.x;
    if (c.y < minGy) minGy = c.y;
    if (c.y > maxGy) maxGy = c.y;
  }
  return {
    minGx: Math.floor(minGx) - pad,
    maxGx: Math.ceil(maxGx) + pad,
    minGy: Math.floor(minGy) - pad,
    maxGy: Math.ceil(maxGy) + pad,
  };
}

/**
 * Render seamless infinite outskirt terrain filling the entire viewport beyond the 50x50 playable town,
 * fading organically into the nocturnal Prussian-slate mist with distance.
 */
export function drawInfiniteOutskirtsTerrain(
  ctx: CanvasRenderingContext2D,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  wbSize: number,
  now: number,
  fogRgb: [number, number, number],
  fogIntensity: number
): void {
  const { minGx, maxGx, minGy, maxGy } = getVisibleGridBounds(
    camCenterX,
    camCenterY,
    viewW,
    viewH,
    zoom,
    3
  );
  const hw = ISO_TILE_W * 0.5 + 1.0;
  const hh = ISO_TILE_H * 0.5 + 1.0;
  const maxVisibleDist = 26;

  // Skip entire outskirt pass when viewport sits fully inside playable bounds
  if (minGx >= 0 && maxGx < wbSize && minGy >= 0 && maxGy < wbSize) {
    return;
  }

  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      // Skip playable core (drawn in pass 3A)
      if (gx >= 0 && gx < wbSize && gy >= 0 && gy < wbSize) continue;

      const dx = gx < 0 ? -gx : gx >= wbSize ? gx - (wbSize - 1) : 0;
      const dy = gy < 0 ? -gy : gy >= wbSize ? gy - (wbSize - 1) : 0;
      const edgeDist = Math.hypot(dx, dy);
      if (edgeDist > maxVisibleDist) continue;

      const p = gridToIso(gx + 0.5, gy + 0.5);
      const tile = resolveOutskirtTile(gx, gy, wbSize);
      if (tile === 'void') continue;

      // Soft atmospheric distance fade so outskirts melt seamlessly into the live sky/fog gradient
      const distNorm = Math.min(1, edgeDist / maxVisibleDist);
      const tileAlpha = Math.max(0.05, 0.94 - Math.pow(distNorm, 0.82) * 0.89);

      const tex = getIsoTerrainTile(tile, gx, gy);
      ctx.save();
      ctx.globalAlpha = tileAlpha;

      if (tex) {
        ctx.drawImage(tex, p.x - tex.width * 0.5, p.y - tex.height * 0.5);
      } else {
        ctx.fillStyle = FALLBACK_BASE[tile];
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - hh);
        ctx.lineTo(p.x + hw, p.y);
        ctx.lineTo(p.x, p.y + hh);
        ctx.lineTo(p.x - hw, p.y);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle fog tint glaze increasing smoothly away from playable streets
      const mistAmt = Math.min(0.86, 0.14 + distNorm * (0.58 + fogIntensity * 0.22));
      ctx.fillStyle = `rgba(${fogRgb[0]}, ${fogRgb[1]}, ${fogRgb[2]}, ${mistAmt.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - hh);
      ctx.lineTo(p.x + hw, p.y);
      ctx.lineTo(p.x, p.y + hh);
      ctx.lineTo(p.x - hw, p.y);
      ctx.closePath();
      ctx.fill();

      // Gentle harbor wave shimmer extending across the endless nocturnal bay
      if (tile === 'water' && tileHash(gx, gy, 4) > 0.52 && edgeDist < 14) {
        const wave = Math.sin(now * 0.0014 + gx * 0.6 + gy * 0.5) * 5;
        ctx.strokeStyle = `rgba(148, 198, 222, ${(0.15 * (1 - distNorm)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x - 10 + wave, p.y - 1);
        ctx.lineTo(p.x + 11 + wave, p.y - 1);
        ctx.stroke();
      }

      // Soft organic outer seawall face wherever outskirt land meets the harbor bay
      if (tile !== 'water' && edgeDist <= 6) {
        const eastIsWater = resolveOutskirtTile(gx + 1, gy, wbSize) === 'water';
        const southIsWater = resolveOutskirtTile(gx, gy + 1, wbSize) === 'water';
        if (eastIsWater) {
          ctx.fillStyle = 'rgba(18, 25, 34, 0.86)';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + hh);
          ctx.lineTo(p.x + hw, p.y);
          ctx.lineTo(p.x + hw, p.y + 13);
          ctx.lineTo(p.x, p.y + hh + 13);
          ctx.closePath();
          ctx.fill();
        }
        if (southIsWater) {
          ctx.fillStyle = 'rgba(22, 30, 40, 0.86)';
          ctx.beginPath();
          ctx.moveTo(p.x - hw, p.y);
          ctx.lineTo(p.x, p.y + hh);
          ctx.lineTo(p.x, p.y + hh + 13);
          ctx.lineTo(p.x - hw, p.y + 13);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }
}

/**
 * Draw multi-tile organic weathering washes (damp patches, moss shadows, soot wear)
 * across the playable district ground so wide plazas read like a hand-painted CRPG map.
 */
type MacroPatchKind = 'water' | 'moss' | 'mudDark' | 'damp' | 'soot' | 'votive';
const macroStampCache: Partial<Record<MacroPatchKind, HTMLCanvasElement>> = {};

function getMacroPatchStamp(kind: MacroPatchKind): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = macroStampCache[kind];
  if (cached) return cached;
  const size = kind === 'votive' ? 32 : 128;
  const half = size * 0.5;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(half, half, kind === 'votive' ? 1 : half * 0.08, half, half, half);
  if (kind === 'water') {
    grad.addColorStop(0, 'rgba(6, 16, 26, 0.24)');
    grad.addColorStop(1, 'rgba(6, 16, 26, 0)');
  } else if (kind === 'moss') {
    grad.addColorStop(0, 'rgba(42, 54, 38, 0.24)');
    grad.addColorStop(1, 'rgba(20, 26, 20, 0)');
  } else if (kind === 'mudDark') {
    grad.addColorStop(0, 'rgba(20, 26, 20, 0.26)');
    grad.addColorStop(1, 'rgba(20, 26, 20, 0)');
  } else if (kind === 'damp') {
    grad.addColorStop(0, 'rgba(130, 152, 174, 0.075)');
    grad.addColorStop(1, 'rgba(130, 152, 174, 0)');
  } else if (kind === 'votive') {
    grad.addColorStop(0, 'rgba(242, 188, 96, 0.42)');
    grad.addColorStop(1, 'rgba(242, 188, 96, 0)');
  } else {
    grad.addColorStop(0, 'rgba(8, 12, 18, 0.22)');
    grad.addColorStop(1, 'rgba(8, 12, 18, 0)');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  macroStampCache[kind] = c;
  return c;
}

export function drawMacroGroundPatches(
  ctx: CanvasRenderingContext2D,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  wb: UnifiedWorldBlueprint
): void {
  const { minGx, maxGx, minGy, maxGy } = getVisibleGridBounds(
    camCenterX,
    camCenterY,
    viewW,
    viewH,
    zoom,
    4
  );
  // Adaptive stride prevents thousands of overlapping soft blotches when zoomed far out
  const stride = zoom < 0.45 ? 6 : 3;
  const startX = Math.max(0, Math.floor(minGx / stride) * stride);
  const startY = Math.max(0, Math.floor(minGy / stride) * stride);
  const endX = Math.min(wb.size - 1, maxGx);
  const endY = Math.min(wb.size - 1, maxGy);

  for (let gy = startY; gy <= endY; gy += stride) {
    for (let gx = startX; gx <= endX; gx += stride) {
      const h = tileHash(gx, gy, 77);
      if (h < 0.34) continue;
      const cx = gx + 0.5 + tileHash(gx, gy, 78) * 2.2;
      const cy = gy + 0.5 + tileHash(gx, gy, 79) * 2.2;
      const tx = Math.min(wb.size - 1, Math.floor(cx));
      const ty = Math.min(wb.size - 1, Math.floor(cy));
      const tile = wb.getTile(tx, ty);
      if (tile === 'void' || tile === 'wall' || tile === 'carpet') continue;

      const iso = gridToIso(cx, cy);
      const rx = 56 + tileHash(gx, gy, 80) * 86;
      const ry = rx * 0.48;

      const kind: MacroPatchKind =
        tile === 'water'
          ? 'water'
          : tile === 'mud'
          ? h > 0.68
            ? 'moss'
            : 'mudDark'
          : h > 0.72
          ? 'damp'
          : 'soot';
      const stamp = getMacroPatchStamp(kind);
      if (stamp) {
        ctx.drawImage(stamp, iso.x - rx, iso.y - ry, rx * 2, ry * 2);
      }
    }
  }
}

/**
 * Draw irregular, non-repeating organic micro-details on each playable ground tile
 * (replaces uniform repeating paver crosses that caused a chessboard appearance).
 */
export function drawOrganicGroundDetails(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  gx: number,
  gy: number,
  px: number,
  py: number,
  now: number,
  wb: UnifiedWorldBlueprint
): void {
  const r1 = tileHash(gx, gy, 101);
  const r2 = tileHash(gx, gy, 102);
  const r3 = tileHash(gx, gy, 103);

  if (tile === 'water') {
    if (r1 > 0.36) {
      const wave = Math.sin(now * 0.0017 + gx * 0.72 + gy * 0.55) * 4.5;
      const ox = (r2 - 0.5) * 20;
      const oy = (r3 - 0.5) * 8;
      ctx.strokeStyle = `rgba(142, 194, 220, ${(0.1 + r1 * 0.1).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + ox - 8 + wave, py + oy);
      ctx.lineTo(px + ox + 10 + wave, py + oy);
      ctx.stroke();
    }
    return;
  }

  if (tile === 'carpet') {
    // Keep ornate cellar rug gold border along outer carpet edges
    ctx.strokeStyle = 'rgba(212, 166, 94, 0.42)';
    ctx.lineWidth = 1.4;
    if (wb.getTile(gx, gy - 1) !== 'carpet') {
      ctx.beginPath();
      ctx.moveTo(px, py - ISO_TILE_H * 0.5 + 2);
      ctx.lineTo(px + ISO_TILE_W * 0.5 - 3, py);
      ctx.stroke();
    }
    if (wb.getTile(gx, gy + 1) !== 'carpet') {
      ctx.beginPath();
      ctx.moveTo(px - ISO_TILE_W * 0.5 + 3, py);
      ctx.lineTo(px, py + ISO_TILE_H * 0.5 - 2);
      ctx.stroke();
    }
    if (wb.getTile(gx - 1, gy) !== 'carpet') {
      ctx.beginPath();
      ctx.moveTo(px - ISO_TILE_W * 0.5 + 3, py);
      ctx.lineTo(px, py - ISO_TILE_H * 0.5 + 2);
      ctx.stroke();
    }
    if (wb.getTile(gx + 1, gy) !== 'carpet') {
      ctx.beginPath();
      ctx.moveTo(px, py + ISO_TILE_H * 0.5 - 2);
      ctx.lineTo(px + ISO_TILE_W * 0.5 - 3, py);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    return;
  }

  if (tile === 'cobble') {
    // Only occasional irregular chips, damp glints, and stray autumn leaves — NO grid crosses!
    if (r1 > 0.72) {
      ctx.fillStyle = 'rgba(214, 188, 140, 0.065)';
      ctx.beginPath();
      ctx.ellipse(
        px + (r2 - 0.5) * 26,
        py + (r3 - 0.5) * 10,
        3.5 + r2 * 4.5,
        1.4 + r3 * 1.4,
        (r2 - 0.5) * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else if (r1 < 0.2) {
      // Hairline irregular stone crack
      ctx.strokeStyle = 'rgba(10, 14, 20, 0.28)';
      ctx.lineWidth = 0.9;
      const sx = px + (r2 - 0.5) * 24;
      const sy = py + (r3 - 0.5) * 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 6 * (r2 - 0.4), sy + 3.5);
      ctx.lineTo(sx + 11 * (r2 - 0.3), sy + 1.5);
      ctx.stroke();
    }
    return;
  }

  if (tile === 'stone') {
    // Subtle organic weathering specks & faint moss tucked near flagstones
    if (r1 > 0.76) {
      ctx.fillStyle = 'rgba(196, 204, 210, 0.05)';
      ctx.beginPath();
      ctx.ellipse(px + (r2 - 0.5) * 24, py + (r3 - 0.5) * 10, 6, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (r1 < 0.16) {
      ctx.fillStyle = 'rgba(54, 72, 56, 0.26)';
      ctx.beginPath();
      ctx.ellipse(px + (r2 - 0.5) * 22, py + (r3 - 0.5) * 8, 4.5, 1.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (tile === 'wood') {
    if (r1 > 0.55) {
      ctx.strokeStyle = 'rgba(12, 8, 5, 0.24)';
      ctx.lineWidth = 0.9;
      const oy = (r2 - 0.5) * 8;
      ctx.beginPath();
      ctx.moveTo(px - 14 + r3 * 8, py - 5 + oy);
      ctx.lineTo(px + 10 + r3 * 8, py + 7 + oy);
      ctx.stroke();
    }
    return;
  }

  if (tile === 'mud') {
    // Scattered ochre autumn leaves & damp grass tufts
    if (r1 > 0.62) {
      ctx.fillStyle = r2 > 0.5 ? 'rgba(156, 118, 62, 0.26)' : 'rgba(118, 86, 46, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px + (r2 - 0.5) * 28, py + (r3 - 0.5) * 12, 3 + r3 * 2, 1.3, r1 * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (r3 > 0.78) {
      ctx.fillStyle = 'rgba(46, 62, 46, 0.34)';
      ctx.beginPath();
      ctx.ellipse(px + (r1 - 0.5) * 22, py + (r2 - 0.5) * 10, 4.2, 1.8, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (tile === 'grate') {
    ctx.strokeStyle = 'rgba(116, 178, 162, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(px - 11, py - 1);
    ctx.lineTo(px + 11, py - 1);
    ctx.moveTo(px - 9, py + 3);
    ctx.lineTo(px + 9, py + 3);
    ctx.stroke();
  }
}

/**
 * Draw atmospheric, fog-shrouded 1940s silhouette landmarks in the infinite outskirts
 * (distant gables, bare park trees, harbor pilings/buoys, cellar vault piers) + soft rim fog
 * so the playable town boundary dissolves organically into the endless noir world.
 */
export function drawOutskirtLandmarks(
  ctx: CanvasRenderingContext2D,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  wbSize: number,
  now: number,
  fogRgb: [number, number, number],
  lampIntensity: number
): void {
  const { minGx, maxGx, minGy, maxGy } = getVisibleGridBounds(
    camCenterX,
    camCenterY,
    viewW,
    viewH,
    zoom,
    5
  );

  // Sparse grid (stride 2) prevents clutter & keeps rendering silky at 60fps
  const gx0 = Math.floor(minGx / 2) * 2;
  const gy0 = Math.floor(minGy / 2) * 2;

  ctx.save();
  for (let gy = gy0; gy <= maxGy; gy += 2) {
    for (let gx = gx0; gx <= maxGx; gx += 2) {
      if (gx >= -1 && gx <= wbSize && gy >= -1 && gy <= wbSize) continue;

      const dx = gx < 0 ? -gx : gx >= wbSize ? gx - (wbSize - 1) : 0;
      const dy = gy < 0 ? -gy : gy >= wbSize ? gy - (wbSize - 1) : 0;
      const edgeDist = Math.hypot(dx, dy);
      if (edgeDist < 1.5 || edgeDist > 15) continue;

      const h = tileHash(gx, gy, 313);
      if (h < 0.62) continue;

      const p = gridToIso(gx + 0.5, gy + 0.5);
      const fade = Math.max(0.08, 0.72 * (1 - edgeDist / 16));
      const tile = resolveOutskirtTile(gx, gy, wbSize);

      ctx.save();
      ctx.globalAlpha = fade;

      if (tile === 'water') {
        // Distant weathered pier piling, red/amber channel buoy, or fog-shrouded barge
        if (h > 0.86 && edgeDist < 13) {
          // Foggy barge/hull silhouette
          ctx.fillStyle = `rgb(${Math.round(fogRgb[0] * 0.65)}, ${Math.round(fogRgb[1] * 0.72)}, ${Math.round(fogRgb[2] * 0.82)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 2, 36, 12, -0.25, 0, Math.PI * 2);
          ctx.fill();
          // Cabin hump + rigging
          ctx.fillRect(p.x + 6, p.y - 18, 16, 13);
          ctx.strokeStyle = 'rgba(18, 26, 36, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x - 12, p.y - 5);
          ctx.lineTo(p.x - 12, p.y - 40);
          ctx.moveTo(p.x - 12, p.y - 36);
          ctx.lineTo(p.x + 12, p.y - 18);
          ctx.stroke();
          // Tiny warm mast lantern glow
          if (lampIntensity > 0.2) {
            const flick = 0.72 + Math.sin(now * 0.004 + gx) * 0.28;
            ctx.fillStyle = `rgba(232, 184, 100, ${(0.62 * lampIntensity * flick).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x - 12, p.y - 41, 2.8, 0, Math.PI * 2);
            ctx.fill();
            const halo = ctx.createRadialGradient(p.x - 12, p.y - 41, 1, p.x - 12, p.y - 41, 18);
            halo.addColorStop(0, `rgba(232, 184, 100, ${(0.22 * lampIntensity * flick).toFixed(3)})`);
            halo.addColorStop(1, 'rgba(232, 184, 100, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(p.x - 12, p.y - 41, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (h > 0.74 && edgeDist < 12) {
          // Bobbing harbor channel buoy with muted red beacon
          const bob = Math.sin(now * 0.0028 + gx * 0.9 + gy) * 1.8;
          ctx.fillStyle = '#3a2220';
          ctx.beginPath();
          ctx.moveTo(p.x - 5, p.y + 1 + bob);
          ctx.lineTo(p.x - 2, p.y - 14 + bob);
          ctx.lineTo(p.x + 2, p.y - 14 + bob);
          ctx.lineTo(p.x + 5, p.y + 1 + bob);
          ctx.closePath();
          ctx.fill();
          const pulse = 0.4 + Math.max(0, Math.sin(now * 0.0022 + gx)) * 0.6;
          ctx.fillStyle = `rgba(218, 92, 74, ${(0.65 * pulse * lampIntensity).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 15 + bob, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 194, 218, 0.24)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 2, 11 + bob, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Timber mooring piling cluster in the mist
          const bob = Math.sin(now * 0.002 + gx * 1.1) * 1.0;
          ctx.fillStyle = 'rgba(20, 26, 34, 0.8)';
          ctx.fillRect(p.x - 5, p.y - 18 + bob, 5, 20);
          ctx.fillRect(p.x + 1, p.y - 13 + bob, 4, 15);
          ctx.strokeStyle = 'rgba(148, 194, 218, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 2, 10, 3.8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (gx >= 25 && gy >= 25) {
        // Park outskirts: gnarled misty birch/cypress silhouettes or mossy low park railings
        if (h > 0.72) {
          const treeH = 42 + tileHash(gx, gy, 314) * 34;
          ctx.fillStyle = 'rgba(15, 21, 24, 0.8)';
          ctx.beginPath();
          ctx.moveTo(p.x - 2.5, p.y + 2);
          ctx.lineTo(p.x - 1, p.y - treeH * 0.72);
          ctx.lineTo(p.x + 1.5, p.y - treeH * 0.72);
          ctx.lineTo(p.x + 3, p.y + 2);
          ctx.fill();
          ctx.fillStyle = tileHash(gx, gy, 318) > 0.55 ? 'rgba(32, 30, 22, 0.78)' : 'rgba(18, 25, 28, 0.78)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - treeH * 0.74, 20 + (h - 0.6) * 24, treeH * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Low stone plinth & wrought-iron park fence post
          ctx.fillStyle = 'rgba(20, 25, 30, 0.78)';
          ctx.fillRect(p.x - 8, p.y - 12, 16, 14);
          ctx.strokeStyle = 'rgba(128, 138, 144, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(p.x - 8, p.y - 12, 16, 14);
          ctx.fillStyle = 'rgba(18, 22, 26, 0.78)';
          ctx.fillRect(p.x - 14, p.y - 18, 2.5, 20);
          ctx.fillRect(p.x + 11, p.y - 18, 2.5, 20);
          ctx.fillRect(p.x - 14, p.y - 14, 27, 2);
        }
      } else if (gx < 26 && gy < 26) {
        // Yard outskirts: 1940s European pitched gable house silhouette or distant alley streetlamp
        if (h > 0.71) {
          const bw = 44 + tileHash(gx, gy, 315) * 26;
          const bh = 46 + tileHash(gx, gy, 316) * 42;
          ctx.fillStyle = 'rgba(14, 19, 27, 0.82)';
          ctx.beginPath();
          ctx.moveTo(p.x - bw * 0.5, p.y + 6);
          ctx.lineTo(p.x - bw * 0.5, p.y - bh * 0.62);
          ctx.lineTo(p.x, p.y - bh);
          ctx.lineTo(p.x + bw * 0.5, p.y - bh * 0.62);
          ctx.lineTo(p.x + bw * 0.5, p.y + 6);
          ctx.closePath();
          ctx.fill();
          // Chimney silhouette
          ctx.fillRect(p.x + bw * 0.16, p.y - bh * 0.96, 6, 18);
          // Subtle distant amber window gleam
          if (h > 0.79 && lampIntensity > 0.2 && edgeDist < 12) {
            ctx.fillStyle = `rgba(226, 178, 98, ${(0.42 * lampIntensity).toFixed(3)})`;
            ctx.fillRect(p.x - 6, p.y - bh * 0.45, 4, 6);
            ctx.fillRect(p.x + 3, p.y - bh * 0.45, 4, 6);
          }
        } else {
          // Distant crooked streetlamp pole with warm mist halo
          ctx.fillStyle = 'rgba(18, 22, 28, 0.82)';
          ctx.fillRect(p.x - 1.5, p.y - 34, 3, 36);
          ctx.fillRect(p.x - 4, p.y - 37, 8, 4);
          if (lampIntensity > 0.2 && edgeDist < 12) {
            const flick = 0.8 + Math.sin(now * 0.005 + gx * 1.7) * 0.2;
            const g = ctx.createRadialGradient(p.x, p.y - 34, 1, p.x, p.y - 34, 24);
            g.addColorStop(0, `rgba(228, 178, 94, ${(0.42 * lampIntensity * flick).toFixed(3)})`);
            g.addColorStop(1, 'rgba(228, 178, 94, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y - 34, 24, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Cellar outskirts: wet subterranean stone pillar / vault buttress fading into gloom
        const ph = 36 + tileHash(gx, gy, 317) * 28;
        ctx.fillStyle = 'rgba(16, 20, 26, 0.84)';
        ctx.fillRect(p.x - 10, p.y - ph, 20, ph + 6);
        ctx.strokeStyle = 'rgba(128, 138, 148, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x - 10, p.y - ph, 20, ph + 6);
        if (h > 0.82 && lampIntensity > 0.2 && edgeDist < 9) {
          ctx.fillStyle = `rgba(218, 154, 72, ${(0.34 * lampIntensity).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y - ph * 0.55, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  // Soft low drifting ground mist wisps hugging the outer rim of the playable town
  const rimPoints: Array<[number, number]> = [];
  for (let i = 0; i <= wbSize; i += 6) {
    rimPoints.push([i, -1.2], [i, wbSize + 1.2], [-1.2, i], [wbSize + 1.2, i]);
  }
  for (let i = 0; i < rimPoints.length; i++) {
    const [rx, ry] = rimPoints[i];
    const p = gridToIso(rx, ry);
    const sx = (p.x - camCenterX) * zoom + viewW * 0.5;
    const sy = (p.y - camCenterY) * zoom + viewH * 0.5;
    if (sx < -220 || sx > viewW + 220 || sy < -160 || sy > viewH + 160) continue;
    const drift = Math.sin(now * 0.0005 + i * 1.37) * 26;
    const mg = ctx.createRadialGradient(p.x + drift, p.y, 10, p.x + drift, p.y, 150);
    mg.addColorStop(0, `rgba(${fogRgb[0]}, ${fogRgb[1]}, ${fogRgb[2]}, 0.22)`);
    mg.addColorStop(1, `rgba(${fogRgb[0]}, ${fogRgb[1]}, ${fogRgb[2]}, 0)`);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(p.x + drift, p.y, 155, 68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw rich, 100% non-blocking 1940s environmental storytelling ground clutter inside all 4 districts:
 * discarded wet newspapers, coiled mooring ropes, scattered autumn leaf drifts, loose cellar bricks,
 * coal soot smudges, iron drain grates, and tiny storm-lantern votives.
 * Zero collision impact — adds lived-in CRPG visual density everywhere.
 */
export function drawGroundClutterProps(
  ctx: CanvasRenderingContext2D,
  camCenterX: number,
  camCenterY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  wb: UnifiedWorldBlueprint,
  now: number,
  lampIntensity: number
): void {
  // Sub-pixel litter (newspapers, bottles, fallen leaves) is invisible at extreme far zoom-out
  if (zoom < 0.5) return;
  const { minGx, maxGx, minGy, maxGy } = getVisibleGridBounds(
    camCenterX,
    camCenterY,
    viewW,
    viewH,
    zoom,
    2
  );
  const startX = Math.max(0, minGx);
  const startY = Math.max(0, minGy);
  const endX = Math.min(wb.size - 1, maxGx);
  const endY = Math.min(wb.size - 1, maxGy);

  ctx.save();
  for (let gy = startY; gy <= endY; gy++) {
    for (let gx = startX; gx <= endX; gx++) {
      const tile = wb.getTile(gx, gy);
      if (tile === 'void' || tile === 'wall' || tile === 'water') continue;

      const h = tileHash(gx, gy, 521);
      if (h < 0.72) continue;

      const r1 = tileHash(gx, gy, 522);
      const r2 = tileHash(gx, gy, 523);
      const iso = gridToIso(gx + 0.5, gy + 0.5);
      const px = iso.x + (r1 - 0.5) * 28;
      const py = iso.y + (r2 - 0.5) * 12;

      if (tile === 'cobble' || tile === 'stone') {
        if (h > 0.91) {
          // Damp folded 1940s newspaper / flyer fluttering subtly in wind + soft contact shadow
          const flutter = Math.sin(now * 0.0024 + gx * 1.3 + gy) * 0.08;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((r1 - 0.5) * 1.2 + flutter);
          ctx.fillStyle = 'rgba(6, 9, 14, 0.42)';
          ctx.fillRect(-3.8, -1.2, 10.6, 6.4);
          ctx.fillStyle = 'rgba(218, 206, 178, 0.54)';
          ctx.fillRect(-5, -3, 10, 6);
          ctx.strokeStyle = 'rgba(40, 34, 28, 0.36)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(-3, -1);
          ctx.lineTo(3, -1);
          ctx.moveTo(-3, 1);
          ctx.lineTo(2, 1);
          ctx.stroke();
          ctx.restore();
        } else if (h > 0.84) {
          // Tiny discarded glass bottle / tin shard with cast drop shadow & subtle glint
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(r1 * Math.PI);
          ctx.fillStyle = 'rgba(6, 9, 14, 0.48)';
          ctx.beginPath();
          ctx.ellipse(1.6, 1.6, 4.0, 1.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = r2 > 0.5 ? 'rgba(66, 98, 72, 0.76)' : 'rgba(92, 66, 44, 0.74)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.6, 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(246, 224, 168, ${(0.45 * Math.max(0.25, lampIntensity)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(-1.2, -0.5, 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (h > 0.78 && gx < 25 && gy >= 25) {
          // Cellar loose brick / rubble crumbs with soft cast shadow
          ctx.fillStyle = 'rgba(6, 9, 14, 0.48)';
          ctx.fillRect(px - 1.8, py - 0.1, 5.2, 2.8);
          ctx.fillRect(px + 3.0, py + 1.1, 3.5, 2.2);
          ctx.fillStyle = 'rgba(72, 48, 44, 0.8)';
          ctx.fillRect(px - 3, py - 1.5, 4.5, 2.5);
          ctx.fillStyle = 'rgba(48, 42, 38, 0.76)';
          ctx.fillRect(px + 2, py, 3, 2);
        } else {
          // Subtle iron sewer cover recessed into ground (shadow-defined, no hard stroke)
          if (r1 > 0.65 && (tile === 'cobble' || (gx < 26 && gy >= 25))) {
            ctx.fillStyle = 'rgba(6, 10, 16, 0.56)';
            ctx.beginPath();
            ctx.ellipse(px + 0.8, py + 0.9, 8.2, 4.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(20, 26, 32, 0.72)';
            ctx.beginPath();
            ctx.ellipse(px, py, 7.6, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (tile === 'wood') {
        if (h > 0.85) {
          // Coiled wet hemp mooring rope with grounded contact shadow
          ctx.fillStyle = 'rgba(6, 9, 14, 0.38)';
          ctx.beginPath();
          ctx.ellipse(px + 1.4, py + 1.4, 6.8, 3.4, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(170, 142, 96, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(px, py, 6.2, 3.1, 0.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(128, 102, 66, 0.64)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(px, py, 3.4, 1.7, 0.2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (h > 0.76) {
          // Weathered iron lantern / oil tin resting by planks with soft shadow & warm pool
          ctx.fillStyle = 'rgba(6, 9, 14, 0.45)';
          ctx.beginPath();
          ctx.ellipse(px + 1.6, py + 1.2, 4.6, 2.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(28, 32, 36, 0.82)';
          ctx.fillRect(px - 2.5, py - 5, 5, 6);
          if (lampIntensity > 0.2 && r1 > 0.55) {
            const votiveStamp = getMacroPatchStamp('votive');
            if (votiveStamp) {
              ctx.save();
              ctx.globalAlpha = lampIntensity;
              ctx.drawImage(votiveStamp, px - 14, py - 15, 28, 28);
              ctx.restore();
            }
            ctx.fillStyle = `rgba(255, 224, 138, ${(0.82 * lampIntensity).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(px, py - 2, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (tile === 'mud') {
        // Lush cluster of fallen amber/ochre/russet autumn leaves with micro shadows
        const count = h > 0.88 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const lx = px + (tileHash(gx, gy, 530 + i) - 0.5) * 18;
          const ly = py + (tileHash(gx, gy, 540 + i) - 0.5) * 8;
          ctx.fillStyle = 'rgba(6, 9, 14, 0.26)';
          ctx.beginPath();
          ctx.ellipse(lx + 0.8, ly + 0.9, 2.8, 1.3, (i * 1.1 + r1), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle =
            i % 3 === 0
              ? 'rgba(182, 128, 58, 0.56)'
              : i % 3 === 1
              ? 'rgba(138, 80, 44, 0.52)'
              : 'rgba(68, 90, 56, 0.48)';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 2.8, 1.3, (i * 1.1 + r1), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 'carpet' && h > 0.88) {
        // Stray archival ledger sheet dropped on the cellar rug with edge shadow
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate((r2 - 0.5) * 1.4);
        ctx.fillStyle = 'rgba(6, 9, 14, 0.32)';
        ctx.fillRect(-3.8, -1.5, 9, 5);
        ctx.fillStyle = 'rgba(228, 214, 184, 0.52)';
        ctx.fillRect(-4.5, -2.5, 9, 5);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
