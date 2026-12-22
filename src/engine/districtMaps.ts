/**
 * 24x24 High-Density 2.5D Isometric District Blueprints for Fogbell Harbor
 * Includes terrain tiles, walkability collision matrix, Y-sorted 2.5D architectural props,
 * static nocturnal light sources, rest benches, and entity grid placements.
 */

import type { MapId } from '../data/crpgWorld';
import type { GridPoint } from './pathfinding';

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
// 5. UNIFIED 50x50 SEAMLESS FOGBELL TOWN OPEN-WORLD BLUEPRINT
//    2x2 Quadrant Layout:
//      yard   (0, 0)  |  harbor (26, 0)
//      ---------------+----------------
//      cellar (0, 26) |  park   (26, 26)
// =====================================================================

export const UNIFIED_GRID_SIZE = 50;

export const DISTRICT_ORIGINS: Record<MapId, GridPoint> = {
  yard: { x: 0, y: 0 },
  cellar: { x: 0, y: 26 },
  park: { x: 26, y: 26 },
  harbor: { x: 26, y: 0 },
};

export function localToWorldGrid(mapId: MapId, pt: GridPoint): GridPoint {
  const origin = DISTRICT_ORIGINS[mapId];
  return { x: origin.x + pt.x, y: origin.y + pt.y };
}

export function worldGridToDistrict(gx: number, gy: number): MapId {
  if (gx < 25) {
    return gy < 25 ? 'yard' : 'cellar';
  }
  return gy >= 25 ? 'park' : 'harbor';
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
  tiles: TileType[][];
  baseWalkable: boolean[][];
  props: IsoProp[];
  lights: LightSource[];
  benches: Array<BenchSpot & { mapId: MapId }>;
  entityPositions: Record<string, GridPoint>;
  gates: CorridorGate[];
}

function paintRectSized(
  tiles: TileType[][],
  size: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  type: TileType
) {
  for (let y = Math.max(0, y0); y <= Math.min(size - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(size - 1, x1); x++) {
      tiles[y][x] = type;
    }
  }
}

function buildUnifiedWorldBlueprint(): UnifiedWorldBlueprint {
  const size = UNIFIED_GRID_SIZE;
  const tiles: TileType[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'wall' as TileType)
  );

  // Fill Harbor quadrant & its southern waterfront border with sea water first
  paintRectSized(tiles, size, 26, 0, 49, 25, 'water');

  const props: IsoProp[] = [];
  const lights: LightSource[] = [];
  const benches: Array<BenchSpot & { mapId: MapId }> = [];
  const entityPositions: Record<string, GridPoint> = {};

  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const bp = DISTRICT_BLUEPRINTS[mapId];
    const origin = DISTRICT_ORIGINS[mapId];

    // Copy 24x24 terrain tiles
    for (let ly = 0; ly < bp.size; ly++) {
      for (let lx = 0; lx < bp.size; lx++) {
        tiles[origin.y + ly][origin.x + lx] = bp.tiles[ly][lx];
      }
    }

    // Offset props
    for (const p of bp.props) {
      props.push({
        ...p,
        gx: p.gx + origin.x,
        gy: p.gy + origin.y,
      });
    }

    // Offset lights
    for (const l of bp.lights) {
      lights.push({
        ...l,
        gx: l.gx + origin.x,
        gy: l.gy + origin.y,
      });
    }

    // Offset rest bench
    benches.push({
      ...bp.bench,
      mapId,
      gx: bp.bench.gx + origin.x,
      gy: bp.bench.gy + origin.y,
    });

    // Offset entity anchors
    Object.entries(bp.entityPositions).forEach(([eid, pt]) => {
      entityPositions[eid] = { x: pt.x + origin.x, y: pt.y + origin.y };
    });
  });

  // --- Carve 3 Physical Lamp-Lit Connecting Corridors ---
  // 1) Yard <-> Cellar: South Fogbell Cellar Stairwell (x=8..10, y=19..30)
  paintRectSized(tiles, size, 8, 19, 10, 30, 'stone');
  paintRectSized(tiles, size, 8, 22, 10, 26, 'cobble');

  // 2) Cellar <-> Park: East Vaulted Drainage Alley (x=20..29, y=37..39)
  paintRectSized(tiles, size, 20, 37, 29, 39, 'cobble');
  paintRectSized(tiles, size, 21, 37, 26, 39, 'grate');

  // 3) Park <-> Harbor: Fogbell Storm-Drain Tunnel to Quay (x=30..32, y=19..36)
  paintRectSized(tiles, size, 30, 19, 32, 36, 'stone');
  paintRectSized(tiles, size, 30, 22, 32, 27, 'grate');

  // Corridor flanking gaslamps, cargo, trees & ironwork accents
  const corridorProps: IsoProp[] = [
    { id: 'cor_lamp_yc_1', kind: 'gaslamp', gx: 7, gy: 23, h: 64, lampVariant: 'single' },
    { id: 'cor_lamp_yc_2', kind: 'gaslamp', gx: 11, gy: 25, h: 66, lampVariant: 'double' },
    { id: 'cor_barrel_yc1', kind: 'barrel_cluster', gx: 6, gy: 25, h: 24 },
    { id: 'cor_crate_yc2', kind: 'crate', gx: 12, gy: 23, h: 22 },
    { id: 'cor_fence_yc', kind: 'iron_fence', gx: 6, gy: 22, w: 1, d: 2, h: 36 },
    { id: 'cor_lamp_cp_1', kind: 'gaslamp', gx: 23, gy: 36, h: 66, lampVariant: 'double' },
    { id: 'cor_lamp_cp_2', kind: 'gaslamp', gx: 26, gy: 40, h: 64, lampVariant: 'single' },
    { id: 'cor_crate_cp1', kind: 'crate', gx: 22, gy: 40, h: 22 },
    { id: 'cor_barrel_cp2', kind: 'barrel_cluster', gx: 27, gy: 36, h: 24 },
    { id: 'cor_tree_cp', kind: 'tree', gx: 24, gy: 41, h: 74, treeVariant: 'birch' },
    { id: 'cor_lamp_ph_1', kind: 'gaslamp', gx: 29, gy: 23, h: 64, lampVariant: 'single' },
    { id: 'cor_lamp_ph_2', kind: 'gaslamp', gx: 33, gy: 25, h: 66, lampVariant: 'double' },
    { id: 'cor_bollard_ph1', kind: 'bollard', gx: 29, gy: 25, h: 34 },
    { id: 'cor_crate_ph2', kind: 'crate', gx: 33, gy: 23, h: 22 },
    { id: 'cor_puddle_ph', kind: 'puddle', gx: 31, gy: 25 },
  ];
  props.push(...corridorProps);

  lights.push(
    { id: 'cor_l_yc_1', gx: 7.5, gy: 23.5, radius: 170, color: '#e6a84c', intensity: 0.9, flicker: true },
    { id: 'cor_l_yc_2', gx: 11.5, gy: 25.5, radius: 170, color: '#dfa148', intensity: 0.85, flicker: true },
    { id: 'cor_l_cp_1', gx: 23.5, gy: 36.5, radius: 175, color: '#e3a54c', intensity: 0.88, flicker: true },
    { id: 'cor_l_cp_2', gx: 26.5, gy: 40.5, radius: 175, color: '#d89b45', intensity: 0.85, flicker: true },
    { id: 'cor_l_ph_1', gx: 29.5, gy: 23.5, radius: 175, color: '#589c8a', intensity: 0.88, flicker: true },
    { id: 'cor_l_ph_2', gx: 33.5, gy: 25.5, radius: 175, color: '#e6a84c', intensity: 0.88, flicker: true }
  );

  // Derive base walkable matrix across the entire 50x50 map
  const baseWalkable: boolean[][] = tiles.map((row) =>
    row.map((t) => t !== 'wall' && t !== 'water' && t !== 'void')
  );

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
          baseWalkable[ty][tx] = false;
        }
      }
    }
  }

  // Ensure every district spawn & entity anchor is walkable
  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const sp = localToWorldGrid(mapId, DISTRICT_BLUEPRINTS[mapId].spawn);
    if (sp.y >= 0 && sp.y < size && sp.x >= 0 && sp.x < size) {
      baseWalkable[sp.y][sp.x] = true;
    }
  });
  Object.values(entityPositions).forEach((pt) => {
    if (pt.y >= 0 && pt.y < size && pt.x >= 0 && pt.x < size) {
      baseWalkable[pt.y][pt.x] = true;
    }
  });

  // Explicitly ensure the 3 corridor paths are clear & walkable
  for (let y = 19; y <= 30; y++) {
    for (let x = 8; x <= 10; x++) baseWalkable[y][x] = true;
  }
  for (let y = 37; y <= 39; y++) {
    for (let x = 20; x <= 29; x++) baseWalkable[y][x] = true;
  }
  for (let y = 19; y <= 36; y++) {
    for (let x = 30; x <= 32; x++) baseWalkable[y][x] = true;
  }

  const gates: CorridorGate[] = [
    {
      id: 'gate_yard_cellar',
      name: '雾钟南街 · 地库铁门',
      fromMap: 'yard',
      toMap: 'cellar',
      orientation: 'horizontal',
      center: { x: 9, y: 24 },
      barrierTiles: [
        { x: 8, y: 24 },
        { x: 9, y: 24 },
        { x: 10, y: 24 },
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
      center: { x: 24, y: 38 },
      barrierTiles: [
        { x: 24, y: 37 },
        { x: 24, y: 38 },
        { x: 24, y: 39 },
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
      center: { x: 31, y: 24 },
      barrierTiles: [
        { x: 30, y: 24 },
        { x: 31, y: 24 },
        { x: 32, y: 24 },
      ],
      lockedHint: '暗渠封锁：请先破解钟楼公园东侧的「下水道检修闸」开启码头通道。',
      openSubtitle: '钟楼公园 ⇄ 雾海码头（步行直通）',
      isUnlocked: (unlockedMaps) => unlockedMaps.has('harbor'),
    },
  ];

  return {
    size,
    tiles,
    baseWalkable,
    props,
    lights,
    benches,
    entityPositions,
    gates,
  };
}

export const UNIFIED_WORLD_BLUEPRINT: UnifiedWorldBlueprint = buildUnifiedWorldBlueprint();

/**
 * Compute live 50x50 walkability matrix by applying currently locked corridor gate barriers.
 */
export function computeUnifiedWalkable(
  unlockedMaps: Set<MapId>,
  unlockedTruths: Set<string>
): boolean[][] {
  const walkable = UNIFIED_WORLD_BLUEPRINT.baseWalkable.map((row) => [...row]);
  for (const gate of UNIFIED_WORLD_BLUEPRINT.gates) {
    if (!gate.isUnlocked(unlockedMaps, unlockedTruths)) {
      for (const bt of gate.barrierTiles) {
        if (walkable[bt.y]?.[bt.x] !== undefined) {
          walkable[bt.y][bt.x] = false;
        }
      }
    }
  }
  return walkable;
}

