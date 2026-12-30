/**
 * Precise 2D Circle & Convex-Polygon Collision / Occlusion Geometry Engine
 * for Fogbell Nocturne's 2.5D Isometric World.
 *
 * All shapes live in continuous tile-space (gx, gy) where tile (tx, ty) occupies [tx, tx+1] x [ty, ty+1].
 * Characters pass their foot-center coordinates (e.g., sim.px + 0.5, sim.py + 0.5).
 */

import type { CitySignpost, CityTramStation, CorridorGate, IsoProp, TileType } from './districtMaps';
import type { CitySpatialIndex } from './cityGenerator';
import type { WalkabilityGrid } from './pathfinding';
import { isWalkInShellProp } from './multiLayerWorld';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CircleCollider {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface PolyCollider {
  kind: 'poly';
  /** Convex polygon vertices ordered consistently around the centroid */
  pts: ReadonlyArray<Vec2>;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export type CollisionShape = CircleCollider | PolyCollider;

function makeCircle(cx: number, cy: number, r: number): CircleCollider {
  return {
    kind: 'circle',
    cx,
    cy,
    r,
    minX: cx - r,
    minY: cy - r,
    maxX: cx + r,
    maxY: cy + r,
  };
}

function makePoly(pts: Vec2[]): PolyCollider {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { kind: 'poly', pts, minX, minY, maxX, maxY };
}

/** Build a convex chamfered rectangle (octagonal corners avoid snagging in tight alleys). */
function makeChamferedRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  chamfer: number
): PolyCollider {
  const maxC = Math.min(x1 - x0, y1 - y0) * 0.42;
  const c = Math.max(0, Math.min(chamfer, maxC));
  if (c <= 0.005) {
    return makePoly([
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ]);
  }
  return makePoly([
    { x: x0 + c, y: y0 },
    { x: x1 - c, y: y0 },
    { x: x1, y: y0 + c },
    { x: x1, y: y1 - c },
    { x: x1 - c, y: y1 },
    { x: x0 + c, y: y1 },
    { x: x0, y: y1 - c },
    { x: x0, y: y0 + c },
  ]);
}

/** Build an N-sided regular polygon inscribed around (cx, cy). */
function makeRegularPoly(cx: number, cy: number, rx: number, ry: number, sides: number, rotOffset = 0): PolyCollider {
  const pts: Vec2[] = [];
  for (let i = 0; i < sides; i++) {
    const ang = rotOffset + (i * Math.PI * 2) / sides;
    pts.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
  }
  return makePoly(pts);
}

const STOREFRONT_VARIANTS = new Set([
  'apothecary_shop',
  'bakery_cafe',
  'bookshop_facade',
  'tobacco_corner',
  'tailor_shop',
  'clockmaker_shop',
  'tavern_pub',
  'antique_shop',
]);

const propShapeCache = new WeakMap<IsoProp, ReadonlyArray<CollisionShape>>();

/**
 * Returns the cached list of precise circular and convex-polygon collision shapes for a prop.
 * Flat ground decals (puddles) return an empty list.
 */
export function getPropColliders(prop: IsoProp): ReadonlyArray<CollisionShape> {
  const cached = propShapeCache.get(prop);
  if (cached) return cached;
  if (isWalkInShellProp(prop.id)) {
    propShapeCache.set(prop, []);
    return [];
  }

  const w = prop.w ?? 1;
  const d = prop.d ?? 1;
  const x0 = prop.gx;
  const y0 = prop.gy;
  const x1 = x0 + w;
  const y1 = y0 + d;
  const cx = x0 + w * 0.5;
  const cy = y0 + d * 0.5;
  const minSpan = Math.min(w, d);

  let shapes: CollisionShape[];

  switch (prop.kind) {
    case 'puddle':
      shapes = [];
      break;

    // --- Buildings & large landmarks ---
    case 'house':
    case 'ship_cabin': {
      const variant = prop.spriteVariant ?? (prop.kind === 'ship_cabin' ? 'freighter' : 'townhouse');
      if (variant === 'lighthouse') {
        shapes = [makeCircle(cx, cy, Math.max(0.45, minSpan * 0.45))];
      } else if (STOREFRONT_VARIANTS.has(variant) && w >= 3) {
        // Chamfered main structure + two subtle front bay-window lobes staying clear of the walking row
        const body = makeChamferedRect(x0 + 0.04, y0 + 0.04, x1 - 0.04, y1 - 0.04, 0.16);
        const bayR = Math.min(0.28, w * 0.065);
        shapes = [
          body,
          makeCircle(x0 + w * 0.25, y1 - 0.16, bayR),
          makeCircle(x0 + w * 0.75, y1 - 0.16, bayR),
        ];
      } else {
        const chamfer = minSpan >= 3 ? 0.16 : 0.1;
        shapes = [makeChamferedRect(x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03, chamfer)];
      }
      break;
    }

    // --- Cylindrical trees, posts, wells & circular street furniture ---
    case 'tree':
      shapes = [makeCircle(cx, cy, 0.32)];
      break;
    case 'willow_tree':
      shapes = [makeCircle(cx, cy, 0.35)];
      break;
    case 'gaslamp':
      shapes = [makeCircle(cx, cy, 0.2)];
      break;
    case 'bollard':
      shapes = [makeCircle(cx, cy, 0.2)];
      break;
    case 'hydrant':
      shapes = [makeCircle(cx, cy, 0.21)];
      break;
    case 'hanging_sign':
      shapes = [makeCircle(cx, cy, 0.19)];
      break;
    case 'street_clock':
      shapes = [makeCircle(cx, cy, 0.23)];
      break;
    case 'mail_pillar':
      shapes = [makeCircle(cx, cy, 0.26)];
      break;
    case 'brazier':
      shapes = [makeCircle(cx, cy, 0.27)];
      break;
    case 'garden_urn':
      shapes = [makeCircle(cx, cy, 0.27)];
      break;
    case 'poster_kiosk':
      shapes = [makeCircle(cx, cy, 0.36)];
      break;
    case 'barrel_cluster':
      shapes = [makeCircle(cx, cy, 0.38)];
      break;
    case 'pillar':
      shapes = [makeCircle(cx, cy, Math.max(0.36, minSpan * 0.42))];
      break;
    case 'stone_well':
      shapes = [makeCircle(cx, cy, Math.max(0.4, minSpan * 0.44))];
      break;

    // --- Octagonal architectural centerpieces ---
    case 'fountain':
      shapes = [makeRegularPoly(cx, cy, w * 0.46, d * 0.46, 8, Math.PI / 8)];
      break;
    case 'park_gazebo':
      shapes = [makeRegularPoly(cx, cy, w * 0.45, d * 0.45, 8, Math.PI / 8)];
      break;
    case 'statue':
      shapes = [makeRegularPoly(cx, cy, w * 0.4, d * 0.4, 8, Math.PI / 8)];
      break;

    // --- Slim walls, fences & wrought-iron archway gates ---
    case 'alley_arch_gate': {
      // Closed iron gate panel flanked by two sturdy brick pillar circles
      if (w >= d) {
        const pillarR = Math.min(0.42, d * 0.44);
        shapes = [
          makeChamferedRect(x0 + 0.12, cy - 0.24, x1 - 0.12, cy + 0.24, 0.08),
          makeCircle(x0 + pillarR + 0.04, cy, pillarR),
          makeCircle(x1 - pillarR - 0.04, cy, pillarR),
        ];
      } else {
        const pillarR = Math.min(0.42, w * 0.44);
        shapes = [
          makeChamferedRect(cx - 0.24, y0 + 0.12, cx + 0.24, y1 - 0.12, 0.08),
          makeCircle(cx, y0 + pillarR + 0.04, pillarR),
          makeCircle(cx, y1 - pillarR - 0.04, pillarR),
        ];
      }
      break;
    }
    case 'iron_fence':
      if (w >= d) {
        shapes = [makeChamferedRect(x0 + 0.04, cy - 0.16, x1 - 0.04, cy + 0.16, 0.06)];
      } else {
        shapes = [makeChamferedRect(cx - 0.16, y0 + 0.04, cx + 0.16, y1 - 0.04, 0.06)];
      }
      break;
    case 'park_balustrade':
      if (w >= d) {
        shapes = [makeChamferedRect(x0 + 0.04, cy - 0.2, x1 - 0.04, cy + 0.2, 0.07)];
      } else {
        shapes = [makeChamferedRect(cx - 0.2, y0 + 0.04, cx + 0.2, y1 - 0.04, 0.07)];
      }
      break;
    case 'fishing_net_rack':
      if (w >= d) {
        shapes = [makeChamferedRect(x0 + 0.08, cy - 0.19, x1 - 0.08, cy + 0.19, 0.06)];
      } else {
        shapes = [makeChamferedRect(cx - 0.19, y0 + 0.08, cx + 0.19, y1 - 0.08, 0.06)];
      }
      break;

    // --- Elongated vehicles, boats, benches & furniture ---
    case 'tram_car':
      if (w >= d) {
        shapes = [makeChamferedRect(x0 + 0.06, cy - Math.min(0.46, d * 0.44), x1 - 0.06, cy + Math.min(0.46, d * 0.44), 0.2)];
      } else {
        shapes = [makeChamferedRect(cx - Math.min(0.46, w * 0.44), y0 + 0.06, cx + Math.min(0.46, w * 0.44), y1 - 0.06, 0.2)];
      }
      break;
    case 'moored_rowboat':
      shapes = [makeChamferedRect(x0 + 0.12, y0 + 0.16, x1 - 0.12, y1 - 0.16, Math.min(w, d) * 0.34)];
      break;
    case 'bench':
      shapes = [makeChamferedRect(x0 + 0.12, y0 + 0.22, x1 - 0.12, y1 - 0.22, 0.08)];
      break;
    case 'planter_box':
      shapes = [makeChamferedRect(x0 + 0.08, y0 + 0.1, x1 - 0.08, y1 - 0.1, 0.08)];
      break;
    case 'handcart':
      shapes = [makeChamferedRect(x0 + 0.1, y0 + 0.12, x1 - 0.1, y1 - 0.12, 0.1)];
      break;
    case 'gravestone':
      shapes = [makeChamferedRect(cx - 0.22, cy - 0.16, cx + 0.22, cy + 0.16, 0.06)];
      break;
    case 'notice_board':
      shapes = [makeChamferedRect(x0 + 0.12, cy - 0.18, x1 - 0.12, cy + 0.18, 0.06)];
      break;
    case 'bike_rack':
      shapes = [makeChamferedRect(x0 + 0.1, cy - 0.22, x1 - 0.1, cy + 0.22, 0.07)];
      break;
    case 'phone_booth':
      shapes = [makeChamferedRect(cx - 0.3, cy - 0.3, cx + 0.3, cy + 0.3, 0.08)];
      break;
    case 'wood_stove':
      shapes = [makeCircle(cx, cy, 0.34)];
      break;
    case 'gramophone_stand':
    case 'buoy_lantern':
    case 'lifebuoy_post':
    case 'brass_telescope':
      shapes = [makeCircle(cx, cy, 0.28)];
      break;
    case 'street_sign_clock':
      shapes = [makeCircle(cx, cy, 0.16)];
      break;
    case 'cellar_bulkhead':
      shapes = [makeChamferedRect(x0 + 0.15, y0 + 0.1, x1 - 0.15, y0 + 0.55, 0.08)];
      break;
    case 'conservatory_bench':
    case 'detective_desk':
    case 'boiler_tank':
    case 'attic_bed':
    case 'tavern_bar':
    case 'wine_vault':
    case 'wooden_stairs':
      shapes = [makeChamferedRect(x0 + 0.08, y0 + 0.12, x1 - 0.08, y1 - 0.12, 0.08)];
      break;

    // --- Default chamfered masonry/cargo boxes ---
    case 'coal_shed':
    case 'market_stall':
    case 'merchant_stall':
    case 'newsstand':
    case 'cask_rack':
    case 'crate':
    case 'tarp_cargo':
    case 'steam_winch':
    case 'wall_block':
    case 'cellar_bookshelf':
    case 'map_table':
    case 'printing_press':
    case 'table':
    default:
      shapes = [makeChamferedRect(x0 + 0.06, y0 + 0.06, x1 - 0.06, y1 - 0.06, 0.1)];
      break;
  }

  propShapeCache.set(prop, shapes);
  return shapes;
}

/** Compute tight combined bounding box of a prop's colliders (falls back to tile box). */
export function getPropOcclusionBounds(prop: IsoProp): { x0: number; y0: number; x1: number; y1: number } {
  const w = prop.w ?? 1;
  const d = prop.d ?? 1;
  // Buildings keep their full footprint AABB so facade/corner depth-sort stays exact.
  if (prop.kind === 'house' || prop.kind === 'ship_cabin') {
    return { x0: prop.gx, y0: prop.gy, x1: prop.gx + w, y1: prop.gy + d };
  }
  const shapes = getPropColliders(prop);
  if (shapes.length === 0) {
    return { x0: prop.gx, y0: prop.gy, x1: prop.gx + w, y1: prop.gy + d };
  }
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    if (s.minX < x0) x0 = s.minX;
    if (s.minY < y0) y0 = s.minY;
    if (s.maxX > x1) x1 = s.maxX;
    if (s.maxY > y1) y1 = s.maxY;
  }
  return { x0, y0, x1, y1 };
}

// =====================================================================
// Narrow-Phase MTV Push-Out Helpers (zero allocations in hot path)
// =====================================================================

const mtvScratch = { dx: 0, dy: 0 };

function computeCircleVsCircle(
  px: number,
  py: number,
  pr: number,
  c: CircleCollider
): boolean {
  const minDist = pr + c.r;
  const dx = px - c.cx;
  const dy = py - c.cy;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return false;
  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const push = minDist - dist;
    mtvScratch.dx = (dx / dist) * push;
    mtvScratch.dy = (dy / dist) * push;
  } else {
    mtvScratch.dx = 0;
    mtvScratch.dy = minDist;
  }
  return true;
}

function isPointInPoly(px: number, py: number, pts: ReadonlyArray<Vec2>): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function computeCircleVsPoly(
  px: number,
  py: number,
  pr: number,
  poly: PolyCollider
): boolean {
  if (
    px + pr <= poly.minX ||
    px - pr >= poly.maxX ||
    py + pr <= poly.minY ||
    py - pr >= poly.maxY
  ) {
    return false;
  }

  const pts = poly.pts;
  let bestDistSq = Infinity;
  let bestQx = px;
  let bestQy = py;
  let bestEdgeDx = 1;
  let bestEdgeDy = 0;

  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ax = pts[j].x;
    const ay = pts[j].y;
    const bx = pts[i].x;
    const by = pts[i].y;
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;
    let t = abLenSq > 1e-12 ? ((px - ax) * abx + (py - ay) * aby) / abLenSq : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const qx = ax + abx * t;
    const qy = ay + aby * t;
    const dx = px - qx;
    const dy = py - qy;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestQx = qx;
      bestQy = qy;
      bestEdgeDx = abx;
      bestEdgeDy = aby;
    }
  }

  const inside = isPointInPoly(px, py, pts);
  if (!inside) {
    if (bestDistSq >= pr * pr) return false;
    if (bestDistSq > 1e-10) {
      const dist = Math.sqrt(bestDistSq);
      const push = pr - dist;
      mtvScratch.dx = ((px - bestQx) / dist) * push;
      mtvScratch.dy = ((py - bestQy) / dist) * push;
    } else {
      const eLen = Math.hypot(bestEdgeDx, bestEdgeDy) || 1;
      // Pick whichever perpendicular points away from the polygon centroid
      let nx = -bestEdgeDy / eLen;
      let ny = bestEdgeDx / eLen;
      const midX = (poly.minX + poly.maxX) * 0.5;
      const midY = (poly.minY + poly.maxY) * 0.5;
      if ((bestQx - midX) * nx + (bestQy - midY) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      mtvScratch.dx = nx * pr;
      mtvScratch.dy = ny * pr;
    }
    return true;
  }

  // Center is inside polygon: push outward through nearest boundary point + full radius
  const dx = bestQx - px;
  const dy = bestQy - py;
  const dist = Math.hypot(dx, dy);
  if (dist > 1e-6) {
    const push = dist + pr;
    mtvScratch.dx = (dx / dist) * push;
    mtvScratch.dy = (dy / dist) * push;
  } else {
    const eLen = Math.hypot(bestEdgeDx, bestEdgeDy) || 1;
    let nx = -bestEdgeDy / eLen;
    let ny = bestEdgeDx / eLen;
    const midX = (poly.minX + poly.maxX) * 0.5;
    const midY = (poly.minY + poly.maxY) * 0.5;
    if ((px - midX) * nx + (py - midY) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }
    mtvScratch.dx = nx * pr;
    mtvScratch.dy = ny * pr;
  }
  return true;
}

function computeCircleVsAABB(
  px: number,
  py: number,
  pr: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const qx = px < x0 ? x0 : px > x1 ? x1 : px;
  const qy = py < y0 ? y0 : py > y1 ? y1 : py;
  const dx = px - qx;
  const dy = py - qy;
  const distSq = dx * dx + dy * dy;

  if (distSq > 1e-10) {
    if (distSq >= pr * pr) return false;
    const dist = Math.sqrt(distSq);
    const push = pr - dist;
    mtvScratch.dx = (dx / dist) * push;
    mtvScratch.dy = (dy / dist) * push;
    return true;
  }

  // Inside tile AABB: eject out of the closest edge
  const dLeft = px - x0;
  const dRight = x1 - px;
  const dTop = py - y0;
  const dBottom = y1 - py;
  const minD = Math.min(dLeft, dRight, dTop, dBottom);
  if (minD === dLeft) {
    mtvScratch.dx = -(dLeft + pr);
    mtvScratch.dy = 0;
  } else if (minD === dRight) {
    mtvScratch.dx = dRight + pr;
    mtvScratch.dy = 0;
  } else if (minD === dTop) {
    mtvScratch.dx = 0;
    mtvScratch.dy = -(dTop + pr);
  } else {
    mtvScratch.dx = 0;
    mtvScratch.dy = dBottom + pr;
  }
  return true;
}

function isHardTerrainTile(tile: TileType): boolean {
  return tile === 'wall' || tile === 'water' || tile === 'void';
}

export interface WorldCollisionContext {
  readonly size: number;
  readonly spatialIndex: CitySpatialIndex;
  readonly getTile: (gx: number, gy: number) => TileType;
  readonly walkable: WalkabilityGrid;
  readonly gates: ReadonlyArray<CorridorGate>;
  readonly unlockedMaps: ReadonlySet<string>;
  readonly unlockedTruths: ReadonlySet<string>;
}

const seenPropSet = new Set<string>();
const seenSpSet = new Set<string>();
const seenTsSet = new Set<string>();

function resolveShapeHit(px: number, py: number, pr: number, shape: CollisionShape): boolean {
  return shape.kind === 'circle'
    ? computeCircleVsCircle(px, py, pr, shape)
    : computeCircleVsPoly(px, py, pr, shape);
}

function buildGatePoly(gate: CorridorGate): PolyCollider {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < gate.barrierTiles.length; i++) {
    const bt = gate.barrierTiles[i];
    if (bt.x < minX) minX = bt.x;
    if (bt.y < minY) minY = bt.y;
    if (bt.x + 1 > maxX) maxX = bt.x + 1;
    if (bt.y + 1 > maxY) maxY = bt.y + 1;
  }
  if (!Number.isFinite(minX)) {
    minX = gate.center.x;
    minY = gate.center.y;
    maxX = gate.center.x + 1;
    maxY = gate.center.y + 1;
  }
  return makeChamferedRect(minX + 0.04, minY + 0.04, maxX - 0.04, maxY - 0.04, 0.08);
}

const gatePolyCache = new WeakMap<CorridorGate, PolyCollider>();
function getGatePoly(gate: CorridorGate): PolyCollider {
  let poly = gatePolyCache.get(gate);
  if (!poly) {
    poly = buildGatePoly(gate);
    gatePolyCache.set(gate, poly);
  }
  return poly;
}

function isTileCoveredByProps(
  tx: number,
  ty: number,
  spIdx: CitySpatialIndex
): boolean {
  const cs = spIdx.chunkSize;
  const cpr = spIdx.chunksPerRow;
  const cx = Math.floor(tx / cs);
  const cy = Math.floor(ty / cs);
  if (cx < 0 || cy < 0 || cx >= cpr || cy >= cpr) return false;
  const bucket = spIdx.propChunks[cy * cpr + cx];
  for (let i = 0; i < bucket.length; i++) {
    const p = bucket[i];
    if (p.kind === 'puddle') continue;
    const w = p.w ?? 1;
    const d = p.d ?? 1;
    if (tx >= Math.floor(p.gx) && tx < Math.floor(p.gx) + w && ty >= Math.floor(p.gy) && ty < Math.floor(p.gy) + d) {
      return true;
    }
  }
  return false;
}

/**
 * Pure boolean overlap test against all nearby props (circles/polygons), locked gates,
 * signposts, tram station posts, and hard terrain tiles. Coordinates are foot-center (x, y).
 */
export function isCircleClear(
  cx: number,
  cy: number,
  r: number,
  ctx: WorldCollisionContext
): boolean {
  const { size, spatialIndex: spIdx, getTile, walkable, gates, unlockedMaps, unlockedTruths } = ctx;
  const cs = spIdx.chunkSize;
  const cpr = spIdx.chunksPerRow;

  // 1. Hard terrain tiles + unmarked non-walkable tiles in local grid window
  const tx0 = Math.floor(cx - r);
  const ty0 = Math.floor(cy - r);
  const tx1 = Math.floor(cx + r);
  const ty1 = Math.floor(cy + r);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 0 || ty < 0 || tx >= size || ty >= size) return false;
      const tile = getTile(tx, ty);
      if (isHardTerrainTile(tile) && !walkable.isWalkable(tx, ty)) {
        if (computeCircleVsAABB(cx, cy, r, tx, ty, tx + 1, ty + 1)) return false;
      } else if (!walkable.isWalkable(tx, ty) && !isTileCoveredByProps(tx, ty, spIdx)) {
        if (computeCircleVsAABB(cx, cy, r, tx, ty, tx + 1, ty + 1)) return false;
      }
    }
  }

  // 2. Prop circular & convex-polygon colliders from intersecting chunks
  const c0x = Math.max(0, Math.floor((cx - r - 1) / cs));
  const c0y = Math.max(0, Math.floor((cy - r - 1) / cs));
  const c1x = Math.min(cpr - 1, Math.floor((cx + r + 1) / cs));
  const c1y = Math.min(cpr - 1, Math.floor((cy + r + 1) / cs));

  seenPropSet.clear();
  for (let chy = c0y; chy <= c1y; chy++) {
    for (let chx = c0x; chx <= c1x; chx++) {
      const bucket = spIdx.propChunks[chy * cpr + chx];
      for (let i = 0; i < bucket.length; i++) {
        const p = bucket[i];
        if (seenPropSet.has(p.id)) continue;
        seenPropSet.add(p.id);
        const w = p.w ?? 1;
        const d = p.d ?? 1;
        if (cx + r <= p.gx - 0.5 || cx - r >= p.gx + w + 0.5 || cy + r <= p.gy - 0.5 || cy - r >= p.gy + d + 0.5) {
          continue;
        }
        const shapes = getPropColliders(p);
        for (let si = 0; si < shapes.length; si++) {
          if (resolveShapeHit(cx, cy, r, shapes[si])) return false;
        }
      }
    }
  }

  // 3. Signpost and tram-station slim circular posts
  seenSpSet.clear();
  for (let chy = c0y; chy <= c1y; chy++) {
    for (let chx = c0x; chx <= c1x; chx++) {
      const bucket = spIdx.signpostChunks[chy * cpr + chx];
      for (let i = 0; i < bucket.length; i++) {
        const sp: CitySignpost = bucket[i];
        if (seenSpSet.has(sp.id)) continue;
        seenSpSet.add(sp.id);
        if (computeCircleVsCircle(cx, cy, r, makeCircle(sp.gx + 0.5, sp.gy + 0.5, 0.22))) return false;
      }
    }
  }
  seenTsSet.clear();
  for (let chy = c0y; chy <= c1y; chy++) {
    for (let chx = c0x; chx <= c1x; chx++) {
      const bucket = spIdx.tramChunks[chy * cpr + chx];
      for (let i = 0; i < bucket.length; i++) {
        const ts: CityTramStation = bucket[i];
        if (seenTsSet.has(ts.id)) continue;
        seenTsSet.add(ts.id);
        if (computeCircleVsCircle(cx, cy, r, makeCircle(ts.gx + 0.5, ts.gy + 0.5, 0.24))) return false;
      }
    }
  }

  // 4. Locked corridor gates
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    if (g.isUnlocked(unlockedMaps as Set<never>, unlockedTruths as Set<never>)) continue;
    if (computeCircleVsPoly(cx, cy, r, getGatePoly(g))) return false;
  }

  return true;
}

/**
 * Iteratively depenetrate a foot-center circle (cx, cy, r) against all nearby
 * terrain tiles, prop circles/polygons, signpost/tram posts, and locked gates.
 */
export function resolveCirclePosition(
  cx: number,
  cy: number,
  r: number,
  ctx: WorldCollisionContext,
  iterations = 3
): { x: number; y: number; collided: boolean } {
  const { size, spatialIndex: spIdx, getTile, walkable, gates, unlockedMaps, unlockedTruths } = ctx;
  const cs = spIdx.chunkSize;
  const cpr = spIdx.chunksPerRow;

  let x = cx;
  let y = cy;
  let collided = false;

  for (let iter = 0; iter < iterations; iter++) {
    let iterHit = false;

    // 1. Prop circular & convex-polygon colliders
    const c0x = Math.max(0, Math.floor((x - r - 1) / cs));
    const c0y = Math.max(0, Math.floor((y - r - 1) / cs));
    const c1x = Math.min(cpr - 1, Math.floor((x + r + 1) / cs));
    const c1y = Math.min(cpr - 1, Math.floor((y + r + 1) / cs));

    seenPropSet.clear();
    for (let chy = c0y; chy <= c1y; chy++) {
      for (let chx = c0x; chx <= c1x; chx++) {
        const bucket = spIdx.propChunks[chy * cpr + chx];
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          if (seenPropSet.has(p.id)) continue;
          seenPropSet.add(p.id);
          const w = p.w ?? 1;
          const d = p.d ?? 1;
          if (x + r <= p.gx - 0.5 || x - r >= p.gx + w + 0.5 || y + r <= p.gy - 0.5 || y - r >= p.gy + d + 0.5) {
            continue;
          }
          const shapes = getPropColliders(p);
          for (let si = 0; si < shapes.length; si++) {
            if (resolveShapeHit(x, y, r, shapes[si])) {
              x += mtvScratch.dx;
              y += mtvScratch.dy;
              iterHit = true;
              collided = true;
            }
          }
        }
      }
    }

    // 2. Signpost & tram-station posts
    seenSpSet.clear();
    for (let chy = c0y; chy <= c1y; chy++) {
      for (let chx = c0x; chx <= c1x; chx++) {
        const bucket = spIdx.signpostChunks[chy * cpr + chx];
        for (let i = 0; i < bucket.length; i++) {
          const sp = bucket[i];
          if (seenSpSet.has(sp.id)) continue;
          seenSpSet.add(sp.id);
          const dx = x - (sp.gx + 0.5);
          const dy = y - (sp.gy + 0.5);
          const minD = r + 0.22;
          const dSq = dx * dx + dy * dy;
          if (dSq < minD * minD) {
            if (dSq > 1e-10) {
              const dist = Math.sqrt(dSq);
              const push = minD - dist;
              x += (dx / dist) * push;
              y += (dy / dist) * push;
            } else {
              y += minD;
            }
            iterHit = true;
            collided = true;
          }
        }
      }
    }
    seenTsSet.clear();
    for (let chy = c0y; chy <= c1y; chy++) {
      for (let chx = c0x; chx <= c1x; chx++) {
        const bucket = spIdx.tramChunks[chy * cpr + chx];
        for (let i = 0; i < bucket.length; i++) {
          const ts = bucket[i];
          if (seenTsSet.has(ts.id)) continue;
          seenTsSet.add(ts.id);
          const dx = x - (ts.gx + 0.5);
          const dy = y - (ts.gy + 0.5);
          const minD = r + 0.24;
          const dSq = dx * dx + dy * dy;
          if (dSq < minD * minD) {
            if (dSq > 1e-10) {
              const dist = Math.sqrt(dSq);
              const push = minD - dist;
              x += (dx / dist) * push;
              y += (dy / dist) * push;
            } else {
              y += minD;
            }
            iterHit = true;
            collided = true;
          }
        }
      }
    }

    // 3. Locked corridor gates
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      if (g.isUnlocked(unlockedMaps as Set<never>, unlockedTruths as Set<never>)) continue;
      if (computeCircleVsPoly(x, y, r, getGatePoly(g))) {
        x += mtvScratch.dx;
        y += mtvScratch.dy;
        iterHit = true;
        collided = true;
      }
    }

    // 4. Hard terrain tiles (walls, water, void) & unmarked non-walkable cells
    const tx0 = Math.floor(x - r);
    const ty0 = Math.floor(y - r);
    const tx1 = Math.floor(x + r);
    const ty1 = Math.floor(y + r);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (tx < 0 || ty < 0 || tx >= size || ty >= size) {
          if (x < r) { x = r; iterHit = true; collided = true; }
          if (y < r) { y = r; iterHit = true; collided = true; }
          if (x > size - r) { x = size - r; iterHit = true; collided = true; }
          if (y > size - r) { y = size - r; iterHit = true; collided = true; }
          continue;
        }
        const tile = getTile(tx, ty);
        if (isHardTerrainTile(tile) && !walkable.isWalkable(tx, ty)) {
          if (computeCircleVsAABB(x, y, r, tx, ty, tx + 1, ty + 1)) {
            x += mtvScratch.dx;
            y += mtvScratch.dy;
            iterHit = true;
            collided = true;
          }
        } else if (!walkable.isWalkable(tx, ty) && !isTileCoveredByProps(tx, ty, spIdx)) {
          if (computeCircleVsAABB(x, y, r, tx, ty, tx + 1, ty + 1)) {
            x += mtvScratch.dx;
            y += mtvScratch.dy;
            iterHit = true;
            collided = true;
          }
        }
      }
    }

    if (!iterHit) break;
  }

  return { x, y, collided };
}

/**
 * Sub-stepped continuous swept movement from (fromX, fromY) to (toX, toY) in foot-center coords.
 * Prevents corner tunneling even during framerate spikes inside narrow alleys.
 */
export function moveCircleWithCollision(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  r: number,
  ctx: WorldCollisionContext
): { x: number; y: number; collided: boolean } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) {
    return { x: fromX, y: fromY, collided: false };
  }
  const steps = Math.max(1, Math.min(6, Math.ceil(dist / 0.14)));
  const sx = dx / steps;
  const sy = dy / steps;
  let x = fromX;
  let y = fromY;
  let anyHit = false;
  for (let i = 0; i < steps; i++) {
    const res = resolveCirclePosition(x + sx, y + sy, r, ctx, 3);
    x = res.x;
    y = res.y;
    if (res.collided) anyHit = true;
  }
  return { x, y, collided: anyHit };
}
