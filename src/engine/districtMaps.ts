/**
 * 24x24 High-Density 2.5D Isometric District Blueprints for Fogbell Harbor
 * Includes terrain tiles, walkability collision matrix, Y-sorted 2.5D architectural props,
 * static nocturnal light sources, rest benches, and entity grid placements.
 */

import type { MapId } from '../data/crpgWorld';
import type { GridPoint, WalkabilityGrid } from './pathfinding';
import {
  CITY_CORE_ORIGINS,
  CITY_GRID_SIZE,
  CITY_QUARTERS,
  TILE_TO_CODE,
  TILE_TYPE_LIST,
  bakeCityCartographyCanvas,
  buildSpatialIndex,
  generateOuterMetropolis,
  resolveCityQuarter,
  setTileRect,
  type CityQuarterDef,
  type CitySignpost,
  type CitySpatialIndex,
} from './cityGenerator';

export {
  CITY_QUARTERS,
  resolveCityQuarter,
  type CityQuarterDef,
  type CitySignpost,
  type CitySpatialIndex,
};

export type TileType =
  | 'cobble'
  | 'stone'
  | 'wood'
  | 'mud'
  | 'water'
  | 'carpet'
  | 'grate'
  | 'wall'
  | 'void';

export type PropKind =
  | 'house'
  | 'pillar'
  | 'wall_block'
  | 'gaslamp'
  | 'tree'
  | 'crate'
  | 'table'
  | 'bench'
  | 'statue'
  | 'ship_cabin'
  | 'iron_gate'
  | 'phone_booth'
  | 'printing_press'
  | 'notice_board'
  | 'fountain'
  | 'bollard'
  | 'merchant_stall'
  | 'iron_fence'
  | 'mail_pillar'
  | 'cask_rack'
  | 'barrel_cluster'
  | 'newsstand'
  | 'bike_rack'
  | 'tram_car'
  | 'planter_box'
  | 'handcart'
  | 'hydrant'
  | 'brazier'
  | 'gravestone'
  | 'puddle';

export interface IsoProp {
  id: string;
  kind: PropKind;
  /** Anchor grid coordinates (integer or fractional) */
  gx: number;
  gy: number;
  /** Footprint width/depth in tiles (default 1x1) */
  w?: number;
  d?: number;
  /** Extrusion height in pixels */
  h?: number;
  roofColor?: string;
  wallColor?: string;
  litWindows?: boolean;
  /** Optional explicit architecture sprite variant */
  spriteVariant?:
    | 'townhouse'
    | 'gabled_shop'
    | 'clocktower'
    | 'warehouse'
    | 'cellar_arch'
    | 'cellar_vault_wall'
    | 'cellar_archive_bay'
    | 'freighter';
  /** Optional tree silhouette variant */
  treeVariant?: 'birch' | 'chestnut';
  /** Optional gaslamp fixture variant */
  lampVariant?: 'single' | 'double';
  /** Label shown if interactive (e.g. bench) */
  label?: string;
}

export interface LightSource {
  id: string;
  gx: number;
  gy: number;
  /** Radius in world isometric pixels */
  radius: number;
  color: string;
  intensity: number;
  flicker?: boolean;
}

export interface BenchSpot {
  id: string;
  name: string;
  subtitle: string;
  gx: number;
  gy: number;
}

export interface DistrictGridBlueprint {
  mapId: MapId;
  size: number; // 24x24
  tiles: TileType[][];
  walkable: boolean[][];
  spawn: GridPoint;
  props: IsoProp[];
  lights: LightSource[];
  bench: BenchSpot;
  /** Default grid positions for entities belonging to this map */
  entityPositions: Record<string, GridPoint>;
}

const GRID_SIZE = 24;

function makeBlankGrid(fill: TileType): TileType[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => fill)
  );
}

function paintRect(
  tiles: TileType[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  type: TileType
) {
  for (let y = Math.max(0, y0); y <= Math.min(GRID_SIZE - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(GRID_SIZE - 1, x1); x++) {
      tiles[y][x] = type;
    }
  }
}

function deriveWalkable(tiles: TileType[][], props: IsoProp[]): boolean[][] {
  const walkable: boolean[][] = tiles.map((row) =>
    row.map((t) => t !== 'wall' && t !== 'water' && t !== 'void')
  );

  // Mark solid prop footprints as blocked (except ground puddles & benches that can be approached)
  for (const p of props) {
    if (p.kind === 'puddle') continue;
    const w = p.w ?? 1;
    const d = p.d ?? 1;
    const sx = Math.floor(p.gx);
    const sy = Math.floor(p.gy);
    for (let dy = 0; dy < d; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        if (ty >= 0 && ty < GRID_SIZE && tx >= 0 && tx < GRID_SIZE) {
          // Benches, gaslamps, phone booths occupy just their exact tile so player walks right up to them
          walkable[ty][tx] = false;
        }
      }
    }
  }

  return walkable;
}

function ensureWalkable(walkable: boolean[][], pt: GridPoint) {
  if (pt.y >= 0 && pt.y < GRID_SIZE && pt.x >= 0 && pt.x < GRID_SIZE) {
    walkable[pt.y][pt.x] = true;
  }
}

// =====================================================================
// 1. YARD: 旧院与雾钟街角 (Courtyard & Rain-Slick Fogbell Alley)
// =====================================================================
function buildYardDistrict(): DistrictGridBlueprint {
  const tiles = makeBlankGrid('wall');
  // Open courtyard & L-shaped cobbled street
  paintRect(tiles, 3, 4, 20, 20, 'cobble');
  // North-west residential terrace (stone paving)
  paintRect(tiles, 4, 5, 11, 10, 'stone');
  // Muddy garden wall edge on north-east
  paintRect(tiles, 12, 4, 19, 7, 'mud');
  // Rain-slick main street strip running south-east
  paintRect(tiles, 7, 12, 20, 18, 'cobble');
  paintRect(tiles, 14, 14, 20, 17, 'stone');
  // Border outer walls & buildings
  paintRect(tiles, 0, 0, 23, 3, 'wall');
  paintRect(tiles, 0, 0, 2, 23, 'wall');
  paintRect(tiles, 21, 0, 23, 23, 'wall');
  paintRect(tiles, 0, 21, 23, 23, 'wall');
  // Inner townhouse footprint blocks
  paintRect(tiles, 3, 15, 6, 20, 'wall');

  const props: IsoProp[] = [
    // North-west townhouse facade (neighbor's house)
    { id: 'y_house_nw', kind: 'house', gx: 3, gy: 1, w: 5, d: 3, h: 98, roofColor: '#252b34', wallColor: '#363b42', litWindows: true, spriteVariant: 'townhouse' },
    // North gabled bookshop with striped awning
    { id: 'y_house_n', kind: 'house', gx: 9, gy: 1, w: 5, d: 3, h: 112, roofColor: '#2b282b', wallColor: '#3d3a39', litWindows: true, spriteVariant: 'gabled_shop' },
    // North-east corner clocktower base
    { id: 'y_house_ne', kind: 'house', gx: 16, gy: 1, w: 4, d: 3, h: 126, roofColor: '#1f2630', wallColor: '#313740', litWindows: true, spriteVariant: 'clocktower' },
    // West courtyard brick wall & shed
    { id: 'y_house_sw', kind: 'house', gx: 3, gy: 15, w: 4, d: 5, h: 82, roofColor: '#272c33', wallColor: '#393d42', litWindows: false, spriteVariant: 'warehouse' },
    // Courtyard wrought-iron fence & arched brick divider
    { id: 'y_wall_mid1', kind: 'iron_fence', gx: 12, gy: 9, w: 2, d: 1, h: 38 },
    { id: 'y_wall_mid2', kind: 'wall_block', gx: 12, gy: 10, w: 1, d: 1, h: 34, wallColor: '#45484c' },
    // Gaslamps (mix of single pole and ornate double-arm wall lantern)
    { id: 'y_lamp_1', kind: 'gaslamp', gx: 7, gy: 11, h: 66, lampVariant: 'single' },
    { id: 'y_lamp_2', kind: 'gaslamp', gx: 15, gy: 13, h: 68, lampVariant: 'double' },
    { id: 'y_lamp_3', kind: 'gaslamp', gx: 18, gy: 18, h: 66, lampVariant: 'single' },
    // Mixed autumn trees, crimson pillar mailbox, notice board, clue merchant stall & barrel cluster
    { id: 'y_tree_1', kind: 'tree', gx: 18, gy: 6, h: 78, treeVariant: 'chestnut' },
    { id: 'y_tree_2', kind: 'tree', gx: 4, gy: 12, h: 68, treeVariant: 'birch' },
    { id: 'y_mail_1', kind: 'mail_pillar', gx: 8, gy: 12, h: 48 },
    { id: 'y_notice_1', kind: 'notice_board', gx: 14, gy: 8, h: 52 },
    { id: 'y_merchant_stall', kind: 'merchant_stall', gx: 15, gy: 7, h: 64, label: '暗巷情报摊' },
    { id: 'y_crate_2', kind: 'barrel_cluster', gx: 16, gy: 6, h: 24 },
    // Stone rest bench
    { id: 'y_bench', kind: 'bench', gx: 10, gy: 11, h: 14, label: '旧院石凳（静候）' },
    // Puddles reflecting lamplight
    { id: 'y_puddle_1', kind: 'puddle', gx: 11, gy: 14 },
    { id: 'y_puddle_2', kind: 'puddle', gx: 16, gy: 15 },
    { id: 'y_puddle_3', kind: 'puddle', gx: 8, gy: 8 },
    { id: 'y_puddle_4', kind: 'puddle', gx: 13, gy: 16 },
    { id: 'y_puddle_5', kind: 'puddle', gx: 6, gy: 10 },
    // Courtyard & archway street accents (clear of entities & west archway)
    { id: 'y_planter_1', kind: 'planter_box', gx: 6, gy: 5, h: 22 },
    { id: 'y_planter_2', kind: 'planter_box', gx: 13, gy: 4, h: 22 },
    { id: 'y_hydrant', kind: 'hydrant', gx: 14, gy: 18, h: 24 },
    { id: 'y_brazier', kind: 'brazier', gx: 4, gy: 14, h: 32 },
    { id: 'y_bike_rack', kind: 'bike_rack', gx: 17, gy: 17, h: 34 },
    // Extra courtyard atmosphere: outer trees, wrought-iron fencing, stacked cargo, gaslamp & notice board
    { id: 'y_tree_ne', kind: 'tree', gx: 19, gy: 5, h: 80, treeVariant: 'birch' },
    { id: 'y_tree_se', kind: 'tree', gx: 19, gy: 11, h: 74, treeVariant: 'chestnut' },
    { id: 'y_tree_w', kind: 'tree', gx: 3, gy: 7, h: 72, treeVariant: 'chestnut' },
    { id: 'y_fence_ne', kind: 'iron_fence', gx: 17, gy: 4, w: 2, d: 1, h: 36 },
    { id: 'y_fence_w', kind: 'iron_fence', gx: 3, gy: 10, w: 1, d: 2, h: 36 },
    { id: 'y_crate_nw', kind: 'crate', gx: 4, gy: 5, h: 22 },
    { id: 'y_barrel_nw', kind: 'barrel_cluster', gx: 5, gy: 4, h: 24 },
    { id: 'y_crate_se', kind: 'crate', gx: 20, gy: 19, h: 24 },
    { id: 'y_barrel_e', kind: 'barrel_cluster', gx: 20, gy: 8, h: 24 },
    { id: 'y_notice_2', kind: 'notice_board', gx: 12, gy: 19, h: 52 },
    { id: 'y_lamp_4', kind: 'gaslamp', gx: 4, gy: 4, h: 64, lampVariant: 'single' },
    { id: 'y_lamp_5', kind: 'gaslamp', gx: 19, gy: 13, h: 66, lampVariant: 'double' },
    { id: 'y_mail_2', kind: 'mail_pillar', gx: 18, gy: 20, h: 48 },
  ];

  const lights: LightSource[] = [
    { id: 'yl_1', gx: 7.2, gy: 11.2, radius: 195, color: '#e6a84c', intensity: 0.95, flicker: true },
    { id: 'yl_2', gx: 15.2, gy: 13.2, radius: 205, color: '#e6a84c', intensity: 0.95, flicker: true },
    { id: 'yl_3', gx: 18.2, gy: 18.2, radius: 185, color: '#dfa148', intensity: 0.85, flicker: true },
    { id: 'yl_4', gx: 4.2, gy: 4.2, radius: 155, color: '#df9e48', intensity: 0.78, flicker: true },
    { id: 'yl_5', gx: 19.2, gy: 13.2, radius: 170, color: '#e6aa52', intensity: 0.86, flicker: true },
    { id: 'yl_win1', gx: 5.5, gy: 4.2, radius: 135, color: '#d49a4e', intensity: 0.55 },
    { id: 'yl_win2', gx: 11.5, gy: 4.2, radius: 130, color: '#c88c42', intensity: 0.5 },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_yard_bike: { x: 16, y: 14 },
    ent_yard_neighbor: { x: 6, y: 7 },
    ent_yard_friend_phone: { x: 9, y: 16 },
    ent_yard_dossier: { x: 13, y: 6 },
    ent_yard_clue_merchant: { x: 15, y: 8 },
    ent_puz_yard_lock: { x: 18, y: 11 },
    ent_puz_yard_wax: { x: 11, y: 14 },
    ent_puz_yard_phone: { x: 6, y: 15 },
    ent_portal_to_cellar: { x: 19, y: 18 },
  };

  const walkable = deriveWalkable(tiles, props);
  const spawn = { x: 11, y: 12 };
  ensureWalkable(walkable, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, pt));

  return {
    mapId: 'yard',
    size: GRID_SIZE,
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_yard',
      name: '旧院石凳',
      subtitle: '坐下静候至下一夜间时段',
      gx: 10,
      gy: 11,
    },
    entityPositions,
  };
}

// =====================================================================
// 2. CELLAR: 无名者地库 (Vaulted Underground Printshop Cellar)
// =====================================================================
function buildCellarDistrict(): DistrictGridBlueprint {
  const tiles = makeBlankGrid('wall');
  // Main subterranean chamber
  paintRect(tiles, 3, 4, 20, 19, 'stone');
  // Worn central conference rug
  paintRect(tiles, 9, 9, 15, 14, 'carpet');
  // Entry vestibule & drainage grates
  paintRect(tiles, 4, 5, 7, 9, 'cobble');
  paintRect(tiles, 17, 11, 20, 15, 'grate');
  // Storage alcove
  paintRect(tiles, 5, 15, 8, 18, 'wood');

  const props: IsoProp[] = [
    // Distinct subterranean north bays (split cleanly at x=7..10 for Yard->Cellar stairwell)
    { id: 'c_wall_n1', kind: 'house', gx: 3, gy: 1, w: 4, d: 3, h: 86, roofColor: '#1f2329', wallColor: '#323842', litWindows: false, spriteVariant: 'cellar_vault_wall' },
    { id: 'c_arch_main', kind: 'house', gx: 11, gy: 1, w: 4, d: 3, h: 86, roofColor: '#1f1c1d', wallColor: '#3a2d2b', litWindows: false, spriteVariant: 'cellar_arch' },
    { id: 'c_wall_archive', kind: 'house', gx: 15, gy: 1, w: 5, d: 3, h: 84, roofColor: '#1e2228', wallColor: '#2f353d', litWindows: false, spriteVariant: 'cellar_archive_bay' },
    // Brick vaulted columns supporting the cellar ceiling
    { id: 'c_pil_1', kind: 'pillar', gx: 8, gy: 8, h: 74, wallColor: '#3f3836' },
    { id: 'c_pil_2', kind: 'pillar', gx: 16, gy: 8, h: 74, wallColor: '#3f3836' },
    { id: 'c_pil_3', kind: 'pillar', gx: 8, gy: 15, h: 74, wallColor: '#3f3836' },
    { id: 'c_pil_4', kind: 'pillar', gx: 16, gy: 15, h: 74, wallColor: '#3f3836' },
    // Long wooden conference table in center
    { id: 'c_table_1', kind: 'table', gx: 11, gy: 11, w: 3, d: 2, h: 20, wallColor: '#4c3829' },
    // Wine cask rack, shipping crate, barrel cluster, one letterpress & clandestine flyer board
    { id: 'c_crate_1', kind: 'cask_rack', gx: 5, gy: 16, h: 42 },
    { id: 'c_crate_2', kind: 'crate', gx: 6, gy: 17, h: 18 },
    { id: 'c_crate_3', kind: 'barrel_cluster', gx: 18, gy: 6, h: 26 },
    { id: 'c_press_1', kind: 'printing_press', gx: 17, gy: 17, h: 48 },
    { id: 'c_notice_1', kind: 'notice_board', gx: 5, gy: 18, h: 52 },
    // Hanging warm cellar lamps mounted on posts
    { id: 'c_lamp_1', kind: 'gaslamp', gx: 10, gy: 10, h: 58, lampVariant: 'single' },
    { id: 'c_lamp_2', kind: 'gaslamp', gx: 15, gy: 13, h: 60, lampVariant: 'double' },
    { id: 'c_lamp_3', kind: 'gaslamp', gx: 6, gy: 7, h: 56, lampVariant: 'single' },
    // Rest bench in quiet alcove
    { id: 'c_bench', kind: 'bench', gx: 6, gy: 13, h: 14, label: '地库长木凳（静候）' },
    { id: 'c_puddle_1', kind: 'puddle', gx: 18, gy: 12 },
    { id: 'c_puddle_2', kind: 'puddle', gx: 19, gy: 14 },
    { id: 'c_puddle_3', kind: 'puddle', gx: 7, gy: 11 },
    // Cellar atmosphere braziers & handcart
    { id: 'c_brazier_1', kind: 'brazier', gx: 4, gy: 7, h: 32 },
    { id: 'c_brazier_2', kind: 'brazier', gx: 17, gy: 6, h: 32 },
    { id: 'c_handcart', kind: 'handcart', gx: 15, gy: 18, h: 32 },
    // Extra cellar printshop & smuggling storage props tucked along perimeter walls
    { id: 'c_cask_e', kind: 'cask_rack', gx: 19, gy: 5, h: 42 },
    { id: 'c_barrel_nw', kind: 'barrel_cluster', gx: 3, gy: 5, h: 26 },
    { id: 'c_crate_nw2', kind: 'crate', gx: 4, gy: 4, h: 20 },
    { id: 'c_crate_sw2', kind: 'crate', gx: 3, gy: 18, h: 22 },
    { id: 'c_barrel_se', kind: 'barrel_cluster', gx: 19, gy: 18, h: 24 },
    { id: 'c_crate_se', kind: 'crate', gx: 18, gy: 19, h: 20 },
    { id: 'c_press_2', kind: 'printing_press', gx: 4, gy: 15, h: 48 },
    { id: 'c_lamp_4', kind: 'gaslamp', gx: 19, gy: 7, h: 58, lampVariant: 'single' },
    { id: 'c_lamp_5', kind: 'gaslamp', gx: 12, gy: 18, h: 58, lampVariant: 'single' },
    { id: 'c_notice_2', kind: 'notice_board', gx: 14, gy: 4, h: 52 },
  ];

  const lights: LightSource[] = [
    { id: 'cl_1', gx: 12.2, gy: 11.5, radius: 225, color: '#e6a54a', intensity: 1.0, flicker: true },
    { id: 'cl_2', gx: 6.2, gy: 7.2, radius: 170, color: '#d49543', intensity: 0.85, flicker: true },
    { id: 'cl_3', gx: 16.2, gy: 15.2, radius: 170, color: '#cb8d3f', intensity: 0.8 },
    { id: 'cl_4', gx: 19.2, gy: 7.2, radius: 155, color: '#d89b44', intensity: 0.78, flicker: true },
    { id: 'cl_5', gx: 12.2, gy: 18.2, radius: 155, color: '#d49844', intensity: 0.76, flicker: true },
    { id: 'cl_tv', gx: 12.0, gy: 5.5, radius: 145, color: '#7ea8b8', intensity: 0.72, flicker: true },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_cel_minutes: { x: 12, y: 13 },
    ent_cel_logbook: { x: 8, y: 6 },
    ent_cel_judge: { x: 14, y: 8 },
    ent_cel_astro: { x: 7, y: 17 },
    ent_cel_streamer: { x: 18, y: 9 },
    ent_cel_phd: { x: 16, y: 16 },
    ent_cel_friend: { x: 10, y: 16 },
    ent_cel_tv: { x: 12, y: 5 },
    ent_puz_cel_tape: { x: 15, y: 10 },
    ent_puz_cel_cabinet: { x: 6, y: 8 },
    ent_puz_cel_receipt: { x: 14, y: 17 },
    ent_puz_cel_astrolabe: { x: 8, y: 15 },
    ent_portal_cellar_to_yard: { x: 4, y: 8 },
    ent_portal_cellar_to_park: { x: 19, y: 14 },
  };

  const walkable = deriveWalkable(tiles, props);
  const spawn = { x: 5, y: 10 };
  ensureWalkable(walkable, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, pt));

  return {
    mapId: 'cellar',
    size: GRID_SIZE,
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_cellar',
      name: '地库长木凳',
      subtitle: '坐下静候至下一夜间时段',
      gx: 6,
      gy: 13,
    },
    entityPositions,
  };
}

// =====================================================================
// 3. PARK: 钟楼公园与下水道口 (Clocktower Plaza & Storm Drain)
// =====================================================================
function buildParkDistrict(): DistrictGridBlueprint {
  const tiles = makeBlankGrid('wall');
  // Park muddy lawns + radial stone plaza
  paintRect(tiles, 3, 4, 20, 20, 'mud');
  // Grand cross-shaped cobbled promenades
  paintRect(tiles, 9, 4, 14, 20, 'cobble');
  paintRect(tiles, 3, 10, 20, 14, 'cobble');
  // Central octagonal-feel stone plaza around shattered statue
  paintRect(tiles, 8, 8, 15, 15, 'stone');
  // East drainage channel & iron grates
  paintRect(tiles, 17, 9, 20, 14, 'grate');
  paintRect(tiles, 18, 4, 20, 8, 'water');

  const props: IsoProp[] = [
    // Distant civic clocktower hall along north border
    { id: 'p_hall_n', kind: 'house', gx: 8, gy: 1, w: 7, d: 3, h: 128, roofColor: '#1f2731', wallColor: '#343c47', litWindows: true, spriteVariant: 'clocktower' },
    // Park kiosk/shop pavilion west
    { id: 'p_pav_w', kind: 'house', gx: 1, gy: 1, w: 3, d: 3, h: 78, roofColor: '#242c33', wallColor: '#373e45', litWindows: true, spriteVariant: 'gabled_shop' },
    // Shattered central statue plinth
    { id: 'p_statue_base', kind: 'statue', gx: 11, gy: 11, w: 2, d: 2, h: 52 },
    // Mixed bare & amber chestnut park trees
    { id: 'p_tree_1', kind: 'tree', gx: 3, gy: 6, h: 82, treeVariant: 'birch' },
    { id: 'p_tree_2', kind: 'tree', gx: 6, gy: 18, h: 80, treeVariant: 'chestnut' },
    { id: 'p_tree_3', kind: 'tree', gx: 16, gy: 6, h: 86, treeVariant: 'chestnut' },
    { id: 'p_tree_4', kind: 'tree', gx: 16, gy: 18, h: 76, treeVariant: 'birch' },
    // Wrought-iron Victorian park fence segments & crimson pillar mailbox
    { id: 'p_fence_1', kind: 'iron_fence', gx: 5, gy: 6, w: 2, d: 1, h: 36 },
    { id: 'p_fence_2', kind: 'iron_fence', gx: 17, gy: 15, w: 2, d: 1, h: 36 },
    { id: 'p_mail_1', kind: 'mail_pillar', gx: 9, gy: 15, h: 48 },
    // Park iron gaslamps (mixed single & double-arm brackets)
    { id: 'p_lamp_1', kind: 'gaslamp', gx: 8, gy: 9, h: 68, lampVariant: 'single' },
    { id: 'p_lamp_2', kind: 'gaslamp', gx: 15, gy: 9, h: 70, lampVariant: 'double' },
    { id: 'p_lamp_3', kind: 'gaslamp', gx: 8, gy: 15, h: 70, lampVariant: 'double' },
    { id: 'p_lamp_4', kind: 'gaslamp', gx: 16, gy: 14, h: 68, lampVariant: 'single' },
    // Gothic lion fountain & neighborhood notice board
    { id: 'p_fountain_1', kind: 'fountain', gx: 15, gy: 6, h: 52 },
    { id: 'p_notice_1', kind: 'notice_board', gx: 6, gy: 9, h: 52 },
    // Stone bench overlooking plaza
    { id: 'p_bench', kind: 'bench', gx: 7, gy: 11, h: 14, label: '公园石凳（静候）' },
    // Rain puddles
    { id: 'p_puddle_1', kind: 'puddle', gx: 10, gy: 14 },
    { id: 'p_puddle_2', kind: 'puddle', gx: 14, gy: 10 },
    { id: 'p_puddle_3', kind: 'puddle', gx: 13, gy: 17 },
    { id: 'p_puddle_4', kind: 'puddle', gx: 7, gy: 13 },
    { id: 'p_puddle_5', kind: 'puddle', gx: 11, gy: 6 },
    // Park promenade planters, bike rack, hydrant & brazier
    { id: 'p_planter_1', kind: 'planter_box', gx: 9, gy: 16, h: 22 },
    { id: 'p_planter_2', kind: 'planter_box', gx: 14, gy: 16, h: 22 },
    { id: 'p_bike_rack', kind: 'bike_rack', gx: 5, gy: 8, h: 34 },
    { id: 'p_hydrant', kind: 'hydrant', gx: 17, gy: 19, h: 24 },
    { id: 'p_brazier', kind: 'brazier', gx: 16, gy: 5, h: 32 },
    // Extra park flora, Victorian railings, maintenance props & southern promenade lantern
    { id: 'p_tree_nw', kind: 'tree', gx: 3, gy: 4, h: 80, treeVariant: 'chestnut' },
    { id: 'p_tree_sw', kind: 'tree', gx: 4, gy: 18, h: 78, treeVariant: 'birch' },
    { id: 'p_tree_sw2', kind: 'tree', gx: 3, gy: 15, h: 72, treeVariant: 'chestnut' },
    { id: 'p_tree_se', kind: 'tree', gx: 19, gy: 19, h: 84, treeVariant: 'chestnut' },
    { id: 'p_tree_s1', kind: 'tree', gx: 8, gy: 19, h: 74, treeVariant: 'birch' },
    { id: 'p_tree_s2', kind: 'tree', gx: 15, gy: 20, h: 76, treeVariant: 'birch' },
    { id: 'p_fence_3', kind: 'iron_fence', gx: 15, gy: 4, w: 2, d: 1, h: 36 },
    { id: 'p_fence_4', kind: 'iron_fence', gx: 3, gy: 19, w: 2, d: 1, h: 36 },
    { id: 'p_fence_5', kind: 'iron_fence', gx: 19, gy: 16, w: 1, d: 2, h: 36 },
    { id: 'p_crate_sewer', kind: 'crate', gx: 20, gy: 9, h: 22 },
    { id: 'p_barrel_park', kind: 'barrel_cluster', gx: 4, gy: 8, h: 22 },
    { id: 'p_lamp_5', kind: 'gaslamp', gx: 11, gy: 18, h: 68, lampVariant: 'double' },
    { id: 'p_lamp_6', kind: 'gaslamp', gx: 15, gy: 19, h: 64, lampVariant: 'single' },
    { id: 'p_mail_2', kind: 'mail_pillar', gx: 14, gy: 16, h: 48 },
    { id: 'p_bench_2', kind: 'bench', gx: 15, gy: 11, h: 14, label: '东径石凳' },
  ];

  const lights: LightSource[] = [
    { id: 'pl_1', gx: 8.2, gy: 9.2, radius: 190, color: '#e5a74a', intensity: 0.9, flicker: true },
    { id: 'pl_2', gx: 15.2, gy: 9.2, radius: 190, color: '#e5a74a', intensity: 0.9, flicker: true },
    { id: 'pl_3', gx: 8.2, gy: 15.2, radius: 185, color: '#d89b45', intensity: 0.85, flicker: true },
    { id: 'pl_4', gx: 11.2, gy: 18.2, radius: 175, color: '#e6a84c', intensity: 0.84, flicker: true },
    { id: 'pl_police', gx: 12.0, gy: 12.0, radius: 165, color: '#c44b45', intensity: 0.65, flicker: true },
    { id: 'pl_sewer', gx: 18.5, gy: 12.0, radius: 150, color: '#589c8a', intensity: 0.72 },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_park_statue: { x: 11, y: 13 },
    ent_park_press: { x: 7, y: 8 },
    ent_park_blogger: { x: 8, y: 16 },
    ent_park_sewer: { x: 18, y: 12 },
    ent_puz_park_statue: { x: 13, y: 13 },
    ent_puz_park_cipher: { x: 10, y: 8 },
    ent_puz_park_watch: { x: 15, y: 13 },
    ent_portal_park_to_cellar: { x: 4, y: 10 },
    ent_portal_park_to_harbor: { x: 19, y: 17 },
  };

  const walkable = deriveWalkable(tiles, props);
  const spawn = { x: 5, y: 12 };
  ensureWalkable(walkable, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, pt));

  return {
    mapId: 'park',
    size: GRID_SIZE,
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_park',
      name: '钟楼石凳',
      subtitle: '在雨雾中静候至下一夜间时段',
      gx: 7,
      gy: 11,
    },
    entityPositions,
  };
}

// =====================================================================
// 4. HARBOR: 雾海码头与走私货船 (Fogsea Pier & Smuggler Freighter)
// =====================================================================
function buildHarborDistrict(): DistrictGridBlueprint {
  const tiles = makeBlankGrid('water');
  // West stone seawall embankment
  paintRect(tiles, 2, 4, 8, 20, 'cobble');
  paintRect(tiles, 3, 5, 7, 19, 'stone');
  // Wooden pier jutting out into the fogsea
  paintRect(tiles, 8, 9, 13, 15, 'wood');
  // Gangplank bridge to moored smuggler ship deck
  paintRect(tiles, 13, 11, 14, 13, 'wood');
  // Moored freighter main wooden deck
  paintRect(tiles, 14, 6, 20, 18, 'wood');
  // Outer sea borders remain water
  paintRect(tiles, 0, 0, 1, 23, 'wall');
  paintRect(tiles, 0, 0, 23, 3, 'water');

  const props: IsoProp[] = [
    // Stone harbor customs warehouse on west quay
    { id: 'h_ware_1', kind: 'house', gx: 2, gy: 4, w: 3, d: 5, h: 96, roofColor: '#1d252e', wallColor: '#313942', litWindows: true, spriteVariant: 'warehouse' },
    // Ship bridge / wheelhouse cabin on north end of freighter
    { id: 'h_cabin', kind: 'ship_cabin', gx: 15, gy: 6, w: 4, d: 3, h: 78, roofColor: '#25313c', wallColor: '#3b4854', litWindows: true, spriteVariant: 'freighter' },
    // Varied harbor cargo: barrels/tarp cluster, wine cask rack, and stenciled crates
    { id: 'h_crate_1', kind: 'barrel_cluster', gx: 15, gy: 15, h: 26 },
    { id: 'h_crate_2', kind: 'crate', gx: 16, gy: 16, h: 26 },
    { id: 'h_crate_3', kind: 'barrel_cluster', gx: 7, gy: 16, h: 24 },
    { id: 'h_crate_4', kind: 'cask_rack', gx: 18, gy: 11, h: 42 },
    // Pier & deck lanterns
    { id: 'h_lamp_1', kind: 'gaslamp', gx: 8, gy: 10, h: 64, lampVariant: 'single' },
    { id: 'h_lamp_2', kind: 'gaslamp', gx: 14, gy: 10, h: 62, lampVariant: 'double' },
    { id: 'h_lamp_3', kind: 'gaslamp', gx: 18, gy: 15, h: 58, lampVariant: 'single' },
    // Cast-iron mooring bollards, coiled hawser rope & rusted ship anchors
    { id: 'h_bollard_1', kind: 'bollard', gx: 9, gy: 14, h: 34 },
    { id: 'h_bollard_2', kind: 'bollard', gx: 12, gy: 9, h: 34 },
    { id: 'h_bollard_3', kind: 'bollard', gx: 19, gy: 17, h: 36 },
    // Quay bollard rest bench
    { id: 'h_bench', kind: 'bench', gx: 6, gy: 14, h: 14, label: '堤岸木凳（静候）' },
    { id: 'h_puddle_1', kind: 'puddle', gx: 6, gy: 11 },
    { id: 'h_puddle_2', kind: 'puddle', gx: 5, gy: 16 },
    { id: 'h_puddle_3', kind: 'puddle', gx: 7, gy: 8 },
    // Harbor dockside handcart, brazier & fire hydrant
    { id: 'h_handcart', kind: 'handcart', gx: 4, gy: 6, h: 32 },
    { id: 'h_brazier_1', kind: 'brazier', gx: 11, gy: 17, h: 32 },
    { id: 'h_hydrant', kind: 'hydrant', gx: 4, gy: 15, h: 24 },
    // Extra harbor quay & freighter cargo, mooring bollards, notice board & seawall lamp
    { id: 'h_crate_quay1', kind: 'crate', gx: 3, gy: 10, h: 24 },
    { id: 'h_barrel_quay2', kind: 'barrel_cluster', gx: 3, gy: 16, h: 26 },
    { id: 'h_cask_quay', kind: 'cask_rack', gx: 2, gy: 18, h: 42 },
    { id: 'h_notice_1', kind: 'notice_board', gx: 5, gy: 5, h: 52 },
    { id: 'h_crate_deck1', kind: 'crate', gx: 19, gy: 7, h: 24 },
    { id: 'h_barrel_deck2', kind: 'barrel_cluster', gx: 19, gy: 13, h: 24 },
    { id: 'h_crate_deck3', kind: 'crate', gx: 14, gy: 17, h: 22 },
    { id: 'h_bollard_4', kind: 'bollard', gx: 8, gy: 18, h: 34 },
    { id: 'h_bollard_5', kind: 'bollard', gx: 11, gy: 15, h: 34 },
    { id: 'h_bollard_6', kind: 'bollard', gx: 20, gy: 10, h: 34 },
    { id: 'h_lamp_4', kind: 'gaslamp', gx: 4, gy: 18, h: 64, lampVariant: 'single' },
    { id: 'h_lamp_5', kind: 'gaslamp', gx: 19, gy: 8, h: 60, lampVariant: 'single' },
  ];

  const lights: LightSource[] = [
    { id: 'hl_1', gx: 8.2, gy: 10.2, radius: 195, color: '#e6a84c', intensity: 0.95, flicker: true },
    { id: 'hl_2', gx: 14.2, gy: 10.2, radius: 205, color: '#f0b65c', intensity: 1.0, flicker: true },
    { id: 'hl_3', gx: 18.2, gy: 15.2, radius: 190, color: '#e3a24a', intensity: 0.9, flicker: true },
    { id: 'hl_4', gx: 4.2, gy: 18.2, radius: 165, color: '#df9e48', intensity: 0.82, flicker: true },
    { id: 'hl_5', gx: 19.2, gy: 8.2, radius: 155, color: '#e8b058', intensity: 0.8, flicker: true },
    { id: 'hl_cabin', gx: 17.0, gy: 9.2, radius: 165, color: '#5fa091', intensity: 0.7 },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_harbor_captain: { x: 14, y: 10 },
    ent_harbor_friend: { x: 16, y: 15 },
    ent_harbor_ledger: { x: 11, y: 14 },
    ent_harbor_secret_doc: { x: 18, y: 10 },
    ent_harbor_radio: { x: 15, y: 9 },
    ent_puz_harb_crate: { x: 17, y: 13 },
    ent_puz_harb_photo: { x: 10, y: 12 },
    ent_puz_harb_radio: { x: 16, y: 11 },
    ent_portal_harbor_to_park: { x: 5, y: 10 },
  };

  const walkable = deriveWalkable(tiles, props);
  const spawn = { x: 6, y: 12 };
  ensureWalkable(walkable, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, pt));

  return {
    mapId: 'harbor',
    size: GRID_SIZE,
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_harbor',
      name: '堤岸木凳',
      subtitle: '听着雾海潮声静候至下一时段',
      gx: 6,
      gy: 14,
    },
    entityPositions,
  };
}

export const DISTRICT_BLUEPRINTS: Record<MapId, DistrictGridBlueprint> = {
  yard: buildYardDistrict(),
  cellar: buildCellarDistrict(),
  park: buildParkDistrict(),
  harbor: buildHarborDistrict(),
};

// =====================================================================
// 5. UNIFIED 500x500 SEAMLESS FOGBELL METROPOLIS BLUEPRINT
//    Core 4 historic story districts sit inside the walled Old Town center:
//      yard   (214, 214)  |  harbor (262, 214)
//      -------------------+-------------------
//      cellar (214, 256)  |  park   (262, 256)
//    Surrounded by 10 urban quarters, arterial avenues, canal bridges,
//    deepwater harbor piers, breakwaters, curtain walls & outskirts.
// =====================================================================

export const UNIFIED_GRID_SIZE = CITY_GRID_SIZE;

export const DISTRICT_ORIGINS: Record<MapId, GridPoint> = CITY_CORE_ORIGINS;

export function localToWorldGrid(mapId: MapId, pt: GridPoint): GridPoint {
  const origin = DISTRICT_ORIGINS[mapId];
  return { x: origin.x + pt.x, y: origin.y + pt.y };
}

export function worldGridToDistrict(gx: number, gy: number): MapId {
  // Check exact core district bounds first
  for (const id of ['yard', 'cellar', 'park', 'harbor'] as MapId[]) {
    const o = DISTRICT_ORIGINS[id];
    if (gx >= o.x && gx < o.x + 24 && gy >= o.y && gy < o.y + 24) {
      return id;
    }
  }
  // Smooth corridor & outer-quadrant fallback
  if (gx < 250) {
    return gy < 250 ? 'yard' : 'cellar';
  }
  return gy >= 250 ? 'park' : 'harbor';
}

export interface CorridorGate {
  id: string;
  name: string;
  fromMap: MapId;
  toMap: MapId;
  orientation: 'horizontal' | 'vertical';
  /** Center grid coordinates for label & hit-testing */
  center: GridPoint;
  /** Exact barrier tiles that become blocked when gate is locked */
  barrierTiles: GridPoint[];
  /** Hint shown on hover/click while locked */
  lockedHint: string;
  /** Subtitle shown on hover/inspect once unlocked */
  openSubtitle: string;
  /** Check whether this corridor gate is open given current progression */
  isUnlocked: (unlockedMaps: Set<MapId>, unlockedTruths: Set<string>) => boolean;
}

export interface UnifiedWorldBlueprint {
  size: number;
  /** Compact 500x500 Uint8Array tile code buffer (250KB) */
  tileCodes: Uint8Array;
  /** Compact 500x500 Uint8Array base walkability buffer (0/1, 250KB) */
  baseWalkableBits: Uint8Array;
  /** Fast zero-copy tile type lookup */
  getTile: (gx: number, gy: number) => TileType;
  /** Fast zero-copy base walkability lookup */
  isBaseWalkable: (gx: number, gy: number) => boolean;
  /** Reusable WalkabilityGrid view over base walkability */
  baseWalkable: WalkabilityGrid;
  /** Spatial chunk index (32x32) for O(visible) rendering */
  spatialIndex: CitySpatialIndex;
  props: IsoProp[];
  lights: LightSource[];
  signposts: CitySignpost[];
  quarters: CityQuarterDef[];
  benches: Array<BenchSpot & { mapId: MapId }>;
  entityPositions: Record<string, GridPoint>;
  gates: CorridorGate[];
  /** Lazily baked 500x500 offscreen cartography canvas shared by minimap & world map */
  getMinimapCanvas: () => HTMLCanvasElement | null;
}

function buildUnifiedWorldBlueprint(): UnifiedWorldBlueprint {
  const size = UNIFIED_GRID_SIZE;
  const tileCodes = new Uint8Array(size * size);
  const props: IsoProp[] = [];
  const lights: LightSource[] = [];
  const signposts: CitySignpost[] = [];
  const benches: Array<BenchSpot & { mapId: MapId }> = [];
  const entityPositions: Record<string, GridPoint> = {};

  // 1. Procedurally lay down the entire 500x500 outer Fogbell Metropolis
  generateOuterMetropolis(tileCodes, props, lights, signposts);

  // 2. Stamp solid historic retaining walls framing the 4 central 24x24 story compounds
  //    so players cannot bypass locked story gates via outer boulevards.
  setTileRect(tileCodes, 212, 212, 239, 213, 'wall');
  setTileRect(tileCodes, 212, 238, 239, 239, 'wall');
  setTileRect(tileCodes, 212, 212, 213, 239, 'wall');
  setTileRect(tileCodes, 238, 212, 239, 239, 'wall');

  setTileRect(tileCodes, 212, 254, 239, 255, 'wall');
  setTileRect(tileCodes, 212, 280, 239, 281, 'wall');
  setTileRect(tileCodes, 212, 254, 213, 281, 'wall');
  setTileRect(tileCodes, 238, 254, 239, 281, 'wall');

  setTileRect(tileCodes, 260, 254, 287, 255, 'wall');
  setTileRect(tileCodes, 260, 280, 287, 281, 'wall');
  setTileRect(tileCodes, 260, 254, 261, 281, 'wall');
  setTileRect(tileCodes, 286, 254, 287, 281, 'wall');

  setTileRect(tileCodes, 260, 212, 287, 213, 'wall');
  setTileRect(tileCodes, 260, 238, 287, 239, 'wall');
  setTileRect(tileCodes, 260, 212, 261, 239, 'wall');
  setTileRect(tileCodes, 286, 212, 287, 239, 'wall');

  // 3. Stamp the 4 preserved 24x24 core story districts verbatim
  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const bp = DISTRICT_BLUEPRINTS[mapId];
    const origin = DISTRICT_ORIGINS[mapId];

    for (let ly = 0; ly < bp.size; ly++) {
      const rowOff = (origin.y + ly) * size;
      for (let lx = 0; lx < bp.size; lx++) {
        tileCodes[rowOff + origin.x + lx] = TILE_TO_CODE[bp.tiles[ly][lx]];
      }
    }

    for (const p of bp.props) {
      props.push({
        ...p,
        gx: p.gx + origin.x,
        gy: p.gy + origin.y,
      });
    }

    for (const l of bp.lights) {
      lights.push({
        ...l,
        gx: l.gx + origin.x,
        gy: l.gy + origin.y,
      });
    }

    benches.push({
      ...bp.bench,
      mapId,
      gx: bp.bench.gx + origin.x,
      gy: bp.bench.gy + origin.y,
    });

    Object.entries(bp.entityPositions).forEach(([eid, pt]) => {
      entityPositions[eid] = { x: pt.x + origin.x, y: pt.y + origin.y };
    });
  });

  // 4. Carve the Open West Courtyard Archway connecting Yard directly to the 500x500 Metropolis
  //    (local x=0..4, y=10..12 => world x=206..218, y=224..226)
  setTileRect(tileCodes, 206, 224, 218, 226, 'cobble');
  // Also open a crisp avenue from the west archway onto the Old Town Loop
  setTileRect(tileCodes, 199, 223, 213, 227, 'cobble');

  // 5. Carve the 3 Physical Lamp-Lit Gated Story Corridors (sealed walls on sides)
  // (A) Yard <-> Cellar: South Fogbell Cellar Stairwell (x=222..224, y=233..261)
  setTileRect(tileCodes, 221, 234, 225, 259, 'wall');
  setTileRect(tileCodes, 222, 233, 224, 261, 'stone');
  setTileRect(tileCodes, 222, 244, 224, 248, 'cobble');

  // (B) Cellar <-> Park: East Vaulted Drainage Alley (x=233..266, y=267..269)
  setTileRect(tileCodes, 234, 266, 264, 270, 'wall');
  setTileRect(tileCodes, 233, 267, 266, 269, 'cobble');
  setTileRect(tileCodes, 244, 267, 254, 269, 'grate');

  // (C) Park <-> Harbor: Fogbell Storm-Drain Tunnel to Quay (x=266..268, y=233..261)
  setTileRect(tileCodes, 265, 234, 269, 259, 'wall');
  setTileRect(tileCodes, 266, 233, 268, 261, 'stone');
  setTileRect(tileCodes, 266, 244, 268, 248, 'grate');

  // Corridor flanking gaslamps & atmosphere props
  const corridorProps: IsoProp[] = [
    { id: 'cor_lamp_yw_1', kind: 'gaslamp', gx: 213, gy: 223, h: 66, lampVariant: 'double' },
    { id: 'cor_lamp_yc_1', kind: 'gaslamp', gx: 221, gy: 242, h: 64, lampVariant: 'single' },
    { id: 'cor_lamp_yc_2', kind: 'gaslamp', gx: 225, gy: 250, h: 66, lampVariant: 'double' },
    { id: 'cor_barrel_yc1', kind: 'barrel_cluster', gx: 221, gy: 249, h: 24 },
    { id: 'cor_crate_yc2', kind: 'crate', gx: 225, gy: 242, h: 22 },
    { id: 'cor_lamp_cp_1', kind: 'gaslamp', gx: 245, gy: 266, h: 66, lampVariant: 'double' },
    { id: 'cor_lamp_cp_2', kind: 'gaslamp', gx: 253, gy: 270, h: 64, lampVariant: 'single' },
    { id: 'cor_lamp_ph_1', kind: 'gaslamp', gx: 265, gy: 242, h: 64, lampVariant: 'single' },
    { id: 'cor_lamp_ph_2', kind: 'gaslamp', gx: 269, gy: 250, h: 66, lampVariant: 'double' },
    { id: 'cor_bollard_ph1', kind: 'bollard', gx: 265, gy: 248, h: 34 },
    { id: 'cor_puddle_ph', kind: 'puddle', gx: 267, gy: 246 },
  ];
  props.push(...corridorProps);

  lights.push(
    { id: 'cor_l_yw_1', gx: 213.5, gy: 223.5, radius: 185, color: '#e6b25b', intensity: 0.92, flicker: true },
    { id: 'cor_l_yc_1', gx: 221.5, gy: 242.5, radius: 170, color: '#e6a84c', intensity: 0.9, flicker: true },
    { id: 'cor_l_yc_2', gx: 225.5, gy: 250.5, radius: 170, color: '#dfa148', intensity: 0.85, flicker: true },
    { id: 'cor_l_cp_1', gx: 245.5, gy: 266.5, radius: 175, color: '#e3a54c', intensity: 0.88, flicker: true },
    { id: 'cor_l_cp_2', gx: 253.5, gy: 270.5, radius: 175, color: '#d89b45', intensity: 0.85, flicker: true },
    { id: 'cor_l_ph_1', gx: 265.5, gy: 242.5, radius: 175, color: '#589c8a', intensity: 0.88, flicker: true },
    { id: 'cor_l_ph_2', gx: 269.5, gy: 250.5, radius: 175, color: '#e6a84c', intensity: 0.88, flicker: true }
  );

  // 6. Derive compact 500x500 base walkability byte buffer (250KB)
  const baseWalkableBits = new Uint8Array(size * size);
  const wallCode = TILE_TO_CODE.wall;
  const waterCode = TILE_TO_CODE.water;
  const voidCode = TILE_TO_CODE.void;

  for (let i = 0; i < size * size; i++) {
    const c = tileCodes[i];
    baseWalkableBits[i] = c !== wallCode && c !== waterCode && c !== voidCode ? 1 : 0;
  }

  for (const p of props) {
    if (p.kind === 'puddle') continue;
    const w = p.w ?? 1;
    const d = p.d ?? 1;
    const sx = Math.floor(p.gx);
    const sy = Math.floor(p.gy);
    for (let dy = 0; dy < d; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        if (ty >= 0 && ty < size && tx >= 0 && tx < size) {
          baseWalkableBits[ty * size + tx] = 0;
        }
      }
    }
  }

  // Ensure signposts occupy 1 tile only (players walk right up next to them)
  for (const sp of signposts) {
    const sx = Math.floor(sp.gx);
    const sy = Math.floor(sp.gy);
    if (sy >= 0 && sy < size && sx >= 0 && sx < size) {
      baseWalkableBits[sy * size + sx] = 0;
    }
  }

  const markWalkableRect = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = Math.max(0, y0); y <= Math.min(size - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(size - 1, x1); x++) {
        baseWalkableBits[y * size + x] = 1;
      }
    }
  };

  // Guarantee every district spawn & entity anchor is walkable
  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const sp = localToWorldGrid(mapId, DISTRICT_BLUEPRINTS[mapId].spawn);
    baseWalkableBits[sp.y * size + sp.x] = 1;
  });
  Object.values(entityPositions).forEach((pt) => {
    if (pt.y >= 0 && pt.y < size && pt.x >= 0 && pt.x < size) {
      baseWalkableBits[pt.y * size + pt.x] = 1;
    }
  });

  // Guarantee open west archway & all 3 story corridor centerlines are walkable
  markWalkableRect(204, 224, 218, 226);
  markWalkableRect(222, 233, 224, 261);
  markWalkableRect(233, 267, 266, 269);
  markWalkableRect(266, 233, 268, 261);
  // Guarantee outer gate passages stay clear
  markWalkableRect(245, 30, 254, 38);
  markWalkableRect(245, 462, 254, 469);
  markWalkableRect(30, 245, 38, 254);

  const gates: CorridorGate[] = [
    {
      id: 'gate_yard_cellar',
      name: '雾钟南街 · 地库铁门',
      fromMap: 'yard',
      toMap: 'cellar',
      orientation: 'horizontal',
      center: { x: 223, y: 246 },
      barrierTiles: [
        { x: 222, y: 246 },
        { x: 223, y: 246 },
        { x: 224, y: 246 },
      ],
      lockedHint: '未解锁：请先检查旧院路沿的「损毁的脚踏车」触发第一份真相。',
      openSubtitle: '旧院北巷 ⇄ 无名者地库（步行直通）',
      isUnlocked: (unlockedMaps, unlockedTruths) =>
        unlockedMaps.has('cellar') || unlockedTruths.has('TRUTH_0'),
    },
    {
      id: 'gate_cellar_park',
      name: '地库东侧 · 暗巷铁栅',
      fromMap: 'cellar',
      toMap: 'park',
      orientation: 'vertical',
      center: { x: 249, y: 268 },
      barrierTiles: [
        { x: 249, y: 267 },
        { x: 249, y: 268 },
        { x: 249, y: 269 },
      ],
      lockedHint: '未解锁：请先在地库与成员交谈或查看黑白电视机，触发「案卷 02」。',
      openSubtitle: '无名者地库 ⇄ 钟楼公园（步行直通）',
      isUnlocked: (unlockedMaps, unlockedTruths) =>
        unlockedMaps.has('park') || unlockedTruths.has('TRUTH_1'),
    },
    {
      id: 'gate_park_harbor',
      name: '钟楼北渠 · 雾海检修闸',
      fromMap: 'park',
      toMap: 'harbor',
      orientation: 'horizontal',
      center: { x: 267, y: 246 },
      barrierTiles: [
        { x: 266, y: 246 },
        { x: 267, y: 246 },
        { x: 268, y: 246 },
      ],
      lockedHint: '暗渠封锁：请先破解钟楼公园东侧的「下水道检修闸」开启码头通道。',
      openSubtitle: '钟楼公园 ⇄ 雾海码头（步行直通）',
      isUnlocked: (unlockedMaps) => unlockedMaps.has('harbor'),
    },
  ];

  // 7. Build spatial chunks for O(screen) rendering
  const spatialIndex = buildSpatialIndex(props, lights, signposts);

  const getTile = (gx: number, gy: number): TileType => {
    if (gx < 0 || gy < 0 || gx >= size || gy >= size) return 'void';
    return TILE_TYPE_LIST[tileCodes[gy * size + gx]] ?? 'void';
  };

  const isBaseWalkable = (gx: number, gy: number): boolean => {
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    if (ix < 0 || iy < 0 || ix >= size || iy >= size) return false;
    return baseWalkableBits[iy * size + ix] === 1;
  };

  const baseWalkable: WalkabilityGrid = {
    width: size,
    height: size,
    isWalkable: isBaseWalkable,
  };

  let cachedMinimap: HTMLCanvasElement | null | undefined;
  const getMinimapCanvas = () => {
    if (cachedMinimap === undefined) {
      cachedMinimap = bakeCityCartographyCanvas(tileCodes);
    }
    return cachedMinimap;
  };

  return {
    size,
    tileCodes,
    baseWalkableBits,
    getTile,
    isBaseWalkable,
    baseWalkable,
    spatialIndex,
    props,
    lights,
    signposts,
    quarters: CITY_QUARTERS,
    benches,
    entityPositions,
    gates,
    getMinimapCanvas,
  };
}

export const UNIFIED_WORLD_BLUEPRINT: UnifiedWorldBlueprint = buildUnifiedWorldBlueprint();

/**
 * Compute live 500x500 WalkabilityGrid by overlaying currently locked corridor gate barriers
 * without cloning the 250,000-cell base walkability buffer.
 */
export function computeUnifiedWalkable(
  unlockedMaps: Set<MapId>,
  unlockedTruths: Set<string>
): WalkabilityGrid {
  const blockedKeys = new Set<number>();
  const size = UNIFIED_WORLD_BLUEPRINT.size;
  for (const gate of UNIFIED_WORLD_BLUEPRINT.gates) {
    if (!gate.isUnlocked(unlockedMaps, unlockedTruths)) {
      for (const bt of gate.barrierTiles) {
        blockedKeys.add(bt.y * size + bt.x);
      }
    }
  }
  const bits = UNIFIED_WORLD_BLUEPRINT.baseWalkableBits;
  return {
    width: size,
    height: size,
    isWalkable: (x: number, y: number) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || iy < 0 || ix >= size || iy >= size) return false;
      const key = iy * size + ix;
      if (blockedKeys.has(key)) return false;
      return bits[key] === 1;
    },
  };
}


