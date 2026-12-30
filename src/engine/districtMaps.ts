/**
 * Asymmetric Expanded 2.5D Isometric District Blueprints for Fogbell Harbor (Layout v2)
 *   - yard   (旧院北巷):   36x36 (1,296 tiles)
 *   - cellar (无名者地库): 34x32 (1,088 tiles)
 *   - park   (钟楼公园):   48x44 (2,112 tiles)
 *   - harbor (雾海码头):   52x44 (2,288 tiles)
 * Includes terrain tiles, walkability collision matrix, Y-sorted 2.5D architectural props,
 * static nocturnal light sources, rest benches, and entity grid placements.
 */

import type { MapId } from '../data/crpgWorld';
import type { GridPoint, WalkabilityGrid } from './pathfinding';
import { isWalkInShellProp } from './multiLayerWorld';
import {
  CITY_CORE_ORIGINS,
  CITY_CORE_SIZES,
  CITY_GRID_SIZE,
  CITY_QUARTERS,
  CITY_TRAM_STATIONS,
  LEGACY_CITY_CORE_ORIGINS_V1,
  LEGACY_CITY_CORE_SIZE_V1,
  TILE_TO_CODE,
  TILE_TYPE_LIST,
  WORLD_LAYOUT_VERSION,
  bakeCityCartographyCanvas,
  buildSpatialIndex,
  computeTramTravelMinutes,
  generateOuterMetropolis,
  resolveCityQuarter,
  setTileRect,
  type CityQuarterDef,
  type CitySignpost,
  type CitySpatialIndex,
  type CityTramStation,
} from './cityGenerator';

export {
  CITY_CORE_SIZES,
  CITY_QUARTERS,
  CITY_TRAM_STATIONS,
  LEGACY_CITY_CORE_ORIGINS_V1,
  LEGACY_CITY_CORE_SIZE_V1,
  WORLD_LAYOUT_VERSION,
  computeTramTravelMinutes,
  resolveCityQuarter,
  type CityQuarterDef,
  type CitySignpost,
  type CitySpatialIndex,
  type CityTramStation,
};

export const DISTRICT_SIZES: Record<MapId, { w: number; h: number }> = CITY_CORE_SIZES;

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
  | 'hanging_sign'
  | 'poster_kiosk'
  | 'street_clock'
  | 'cellar_bookshelf'
  | 'wood_stove'
  | 'map_table'
  | 'gramophone_stand'
  | 'park_gazebo'
  | 'willow_tree'
  | 'garden_urn'
  | 'park_balustrade'
  | 'moored_rowboat'
  | 'tarp_cargo'
  | 'steam_winch'
  | 'fishing_net_rack'
  | 'coal_shed'
  | 'market_stall'
  | 'stone_well'
  | 'alley_arch_gate'
  | 'cellar_bulkhead'
  | 'wine_vault'
  | 'boiler_tank'
  | 'detective_desk'
  | 'street_sign_clock'
  | 'lifebuoy_post'
  | 'buoy_lantern'
  | 'conservatory_bench'
  | 'wooden_stairs'
  | 'attic_bed'
  | 'tavern_bar'
  | 'brass_telescope'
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
    | 'freighter'
    | 'cathedral'
    | 'civic_hall'
    | 'lighthouse'
    | 'rail_depot'
    | 'harbor_crane'
    | 'cemetery_gate'
    | 'canal_bridge'
    | 'sentry_booth'
    | 'apothecary_shop'
    | 'bakery_cafe'
    | 'bookshop_facade'
    | 'tobacco_corner'
    | 'tailor_shop'
    | 'clockmaker_shop'
    | 'tavern_pub'
    | 'antique_shop';
  /** Optional tree silhouette variant */
  treeVariant?: 'birch' | 'chestnut';
  /** Optional gaslamp fixture variant */
  lampVariant?: 'single' | 'double' | 'triple';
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
  width: number;
  height: number;
  /** Legacy compatibility alias: max(width, height) */
  size: number;
  tiles: TileType[][];
  walkable: boolean[][];
  spawn: GridPoint;
  props: IsoProp[];
  lights: LightSource[];
  bench: BenchSpot;
  /** Default grid positions for entities belonging to this map */
  entityPositions: Record<string, GridPoint>;
}

function makeBlankGrid(w: number, h: number, fill: TileType): TileType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function paintRect(
  tiles: TileType[][],
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  type: TileType
) {
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
      tiles[y][x] = type;
    }
  }
}

function deriveWalkable(
  tiles: TileType[][],
  w: number,
  h: number,
  props: IsoProp[]
): boolean[][] {
  const walkable: boolean[][] = tiles.map((row) =>
    row.map((t) => t !== 'wall' && t !== 'water' && t !== 'void')
  );

  for (const p of props) {
    if (p.kind === 'puddle' || isWalkInShellProp(p.id)) continue;
    const pw = p.w ?? 1;
    const pd = p.d ?? 1;
    const sx = Math.floor(p.gx);
    const sy = Math.floor(p.gy);
    for (let dy = 0; dy < pd; dy++) {
      for (let dx = 0; dx < pw; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        if (ty >= 0 && ty < h && tx >= 0 && tx < w) {
          walkable[ty][tx] = false;
        }
      }
    }
  }

  return walkable;
}

function ensureWalkable(walkable: boolean[][], w: number, h: number, pt: GridPoint) {
  if (pt.y >= 0 && pt.y < h && pt.x >= 0 && pt.x < w) {
    walkable[pt.y][pt.x] = true;
  }
}

// =====================================================================
// 1. YARD: 旧院与雾钟街角 (36x36 Expanded Courtyard & Artisan Shop Alley)
// =====================================================================
function buildYardDistrict(): DistrictGridBlueprint {
  const W = DISTRICT_SIZES.yard.w;
  const H = DISTRICT_SIZES.yard.h;
  const tiles = makeBlankGrid(W, H, 'wall');

  // Spacious L-shaped cobbled courtyard & cross lanes
  paintRect(tiles, W, H, 3, 4, 32, 32, 'cobble');
  // North-west residential terrace (stone paving)
  paintRect(tiles, W, H, 4, 6, 15, 14, 'stone');
  // Muddy garden wall edge on north-east courtyard terrace
  paintRect(tiles, W, H, 18, 5, 31, 10, 'mud');
  // Main diagonal / east-west cobbled promenade
  paintRect(tiles, W, H, 0, 14, 35, 21, 'cobble');
  // Central stone square around starting bench & bike scene
  paintRect(tiles, W, H, 12, 15, 27, 25, 'stone');
  // South stone sidewalk apron
  paintRect(tiles, W, H, 9, 26, 30, 32, 'cobble');
  // South-east archway pocket paving
  paintRect(tiles, W, H, 26, 23, 31, 29, 'stone');
  // Outer building borders (later dissolved seamlessly into surrounding streets)
  paintRect(tiles, W, H, 0, 0, W - 1, 3, 'wall');
  paintRect(tiles, W, H, 0, 0, 2, H - 1, 'wall');
  paintRect(tiles, W, H, W - 3, 0, W - 1, H - 1, 'wall');
  paintRect(tiles, W, H, 0, H - 3, W - 1, H - 1, 'wall');
  // Re-open major street thresholds so player flows naturally to Cathedral & Clocktower Ave
  paintRect(tiles, W, H, 0, 14, 3, 21, 'cobble');
  paintRect(tiles, W, H, 32, 14, 35, 21, 'cobble');
  paintRect(tiles, W, H, 15, 0, 21, 3, 'cobble');
  paintRect(tiles, W, H, 10, 32, 28, 35, 'cobble');

  // Inner courtyard townhouse footprint (y_shop_tavern interior carved open to wood planks for true walk-in!)
  paintRect(tiles, W, H, 3, 22, 7, 30, 'wall');
  paintRect(tiles, W, H, 28, 29, 32, 32, 'wood');

  const props: IsoProp[] = [
    // North row: classic neighbor townhouse + newly generated artisan storefronts
    { id: 'y_house_nw', kind: 'house', gx: 3, gy: 1, w: 5, d: 3, h: 100, roofColor: '#252b34', wallColor: '#363b42', litWindows: true, spriteVariant: 'townhouse' },
    { id: 'y_shop_tailor', kind: 'house', gx: 9, gy: 1, w: 5, d: 3, h: 108, roofColor: '#2a2628', wallColor: '#3e3937', litWindows: true, spriteVariant: 'tailor_shop' },
    { id: 'y_shop_clockmaker', kind: 'house', gx: 22, gy: 1, w: 5, d: 3, h: 114, roofColor: '#262b33', wallColor: '#3b3c3f', litWindows: true, spriteVariant: 'clockmaker_shop' },
    { id: 'y_house_ne', kind: 'house', gx: 28, gy: 1, w: 5, d: 3, h: 132, roofColor: '#1f2630', wallColor: '#313740', litWindows: true, spriteVariant: 'clocktower' },

    // West courtyard brick warehouse & corner antique shop
    { id: 'y_house_sw', kind: 'house', gx: 3, gy: 22, w: 5, d: 5, h: 86, roofColor: '#272c33', wallColor: '#393d42', litWindows: false, spriteVariant: 'warehouse' },
    { id: 'y_shop_antique', kind: 'house', gx: 3, gy: 27, w: 5, d: 4, h: 98, roofColor: '#232830', wallColor: '#383635', litWindows: true, spriteVariant: 'antique_shop' },

    // East/south-east tavern pub anchoring the street corner
    { id: 'y_shop_tavern', kind: 'house', gx: 28, gy: 29, w: 5, d: 4, h: 104, roofColor: '#2e2521', wallColor: '#423832', litWindows: true, spriteVariant: 'tavern_pub' },

    // Mid-courtyard gabled bookshop pavilion backing the terrace
    { id: 'y_house_mid', kind: 'house', gx: 15, gy: 4, w: 3, d: 3, h: 92, roofColor: '#2b282b', wallColor: '#3d3a39', litWindows: true, spriteVariant: 'gabled_shop' },

    // Wrought-iron dividers framing terrace & alley
    { id: 'y_fence_mid1', kind: 'iron_fence', gx: 17, gy: 12, w: 3, d: 1, h: 38 },
    { id: 'y_wall_mid2', kind: 'wall_block', gx: 17, gy: 13, w: 1, d: 1, h: 34, wallColor: '#45484c' },
    { id: 'y_fence_ne', kind: 'iron_fence', gx: 25, gy: 5, w: 3, d: 1, h: 36 },
    { id: 'y_fence_w', kind: 'iron_fence', gx: 3, gy: 11, w: 1, d: 2, h: 36 },

    // Gaslamps distributed across expanded 36x36 yard
    { id: 'y_lamp_1', kind: 'gaslamp', gx: 10, gy: 14, h: 66, lampVariant: 'single' },
    { id: 'y_lamp_2', kind: 'gaslamp', gx: 22, gy: 18, h: 68, lampVariant: 'double' },
    { id: 'y_lamp_3', kind: 'gaslamp', gx: 27, gy: 26, h: 66, lampVariant: 'single' },
    { id: 'y_lamp_4', kind: 'gaslamp', gx: 5, gy: 6, h: 64, lampVariant: 'single' },
    { id: 'y_lamp_5', kind: 'gaslamp', gx: 30, gy: 14, h: 66, lampVariant: 'double' },
    { id: 'y_lamp_6', kind: 'gaslamp', gx: 13, gy: 26, h: 66, lampVariant: 'double' },
    { id: 'y_lamp_7', kind: 'gaslamp', gx: 21, gy: 6, h: 64, lampVariant: 'single' },

    // Autumn trees framing courtyards and street corners
    { id: 'y_tree_1', kind: 'tree', gx: 28, gy: 7, h: 80, treeVariant: 'chestnut' },
    { id: 'y_tree_2', kind: 'tree', gx: 5, gy: 19, h: 72, treeVariant: 'birch' },
    { id: 'y_tree_ne', kind: 'tree', gx: 31, gy: 6, h: 84, treeVariant: 'birch' },
    { id: 'y_tree_se', kind: 'tree', gx: 31, gy: 11, h: 76, treeVariant: 'chestnut' },
    { id: 'y_tree_w', kind: 'tree', gx: 4, gy: 9, h: 74, treeVariant: 'chestnut' },
    { id: 'y_tree_s', kind: 'tree', gx: 9, gy: 30, h: 78, treeVariant: 'birch' },
    { id: 'y_tree_s2', kind: 'tree', gx: 21, gy: 30, h: 74, treeVariant: 'chestnut' },

    // Street furniture, newsstand, clue merchant stall, benches, mailboxes
    { id: 'y_mail_1', kind: 'mail_pillar', gx: 11, gy: 18, h: 48 },
    { id: 'y_mail_2', kind: 'mail_pillar', gx: 26, gy: 29, h: 48 },
    { id: 'y_notice_1', kind: 'notice_board', gx: 20, gy: 11, h: 52 },
    { id: 'y_notice_2', kind: 'notice_board', gx: 17, gy: 29, h: 52 },
    { id: 'y_merchant_stall', kind: 'merchant_stall', gx: 23, gy: 9, h: 64, label: '暗巷情报摊' },
    { id: 'y_newsstand', kind: 'newsstand', gx: 26, gy: 13, h: 56 },
    { id: 'y_poster_kiosk', kind: 'poster_kiosk', gx: 11, gy: 26, h: 66 },
    { id: 'y_street_clock', kind: 'street_clock', gx: 19, gy: 17, h: 74 },
    { id: 'y_bench', kind: 'bench', gx: 15, gy: 17, h: 14, label: '旧院石凳（静候）' },
    { id: 'y_bench_2', kind: 'bench', gx: 21, gy: 24, h: 14, label: '酒馆街角长凳' },

    // Street clutter & cargo
    { id: 'y_crate_2', kind: 'barrel_cluster', gx: 25, gy: 8, h: 24 },
    { id: 'y_crate_nw', kind: 'crate', gx: 5, gy: 5, h: 22 },
    { id: 'y_barrel_nw', kind: 'barrel_cluster', gx: 7, gy: 5, h: 24 },
    { id: 'y_crate_se', kind: 'crate', gx: 26, gy: 29, h: 24 },
    { id: 'y_barrel_e', kind: 'barrel_cluster', gx: 31, gy: 9, h: 24 },
    { id: 'y_cask_tavern', kind: 'cask_rack', gx: 26, gy: 32, h: 42 },
    { id: 'y_handcart', kind: 'handcart', gx: 29, gy: 22, h: 32 },
    { id: 'y_planter_1', kind: 'planter_box', gx: 8, gy: 7, h: 22 },
    { id: 'y_planter_2', kind: 'planter_box', gx: 19, gy: 6, h: 22 },
    { id: 'y_planter_3', kind: 'planter_box', gx: 13, gy: 15, h: 22 },
    { id: 'y_hydrant', kind: 'hydrant', gx: 21, gy: 27, h: 24 },
    { id: 'y_brazier', kind: 'brazier', gx: 8, gy: 21, h: 32 },
    { id: 'y_bike_rack', kind: 'bike_rack', gx: 26, gy: 21, h: 34 },
    { id: 'y_coal_shed', kind: 'coal_shed', gx: 19, gy: 5, w: 2, d: 2, h: 66 },
    { id: 'y_market_stall', kind: 'market_stall', gx: 12, gy: 11, w: 2, d: 1, h: 58, label: '雨棚杂货摊' },
    { id: 'y_stone_well', kind: 'stone_well', gx: 8, gy: 11, h: 56 },
    { id: 'y_alley_arch', kind: 'alley_arch_gate', gx: 27, gy: 23, w: 3, d: 1, h: 64 },
    // Cellar bulkhead framing the north head of the real walk-down B1 stone stair trench (x:23..25.2, y:25..28.8)
    { id: 'y_cellar_bulkhead', kind: 'cellar_bulkhead', gx: 23, gy: 24, w: 2, d: 1, h: 72, label: '地库石阶 · 走入 B1' },
    { id: 'y_boiler_tank', kind: 'boiler_tank', gx: 22, gy: 5, w: 2, d: 1, h: 58 },
    { id: 'y_street_sign_clock', kind: 'street_sign_clock', gx: 21, gy: 14, h: 68 },
    { id: 'y_conservatory_1', kind: 'conservatory_bench', gx: 12, gy: 7, h: 46 },
    { id: 'y_detective_desk_yard', kind: 'detective_desk', gx: 7, gy: 12, h: 46, label: '旧院值班写字台' },

    // Puddles reflecting lamplight
    { id: 'y_puddle_1', kind: 'puddle', gx: 17, gy: 21 },
    { id: 'y_puddle_2', kind: 'puddle', gx: 24, gy: 22 },
    { id: 'y_puddle_3', kind: 'puddle', gx: 11, gy: 11 },
    { id: 'y_puddle_4', kind: 'puddle', gx: 19, gy: 24 },
    { id: 'y_puddle_5', kind: 'puddle', gx: 8, gy: 15 },
    { id: 'y_puddle_6', kind: 'puddle', gx: 28, gy: 18 },
    { id: 'y_puddle_7', kind: 'puddle', gx: 15, gy: 28 },
  ];

  const lights: LightSource[] = [
    { id: 'yl_1', gx: 10.5, gy: 14.5, radius: 205, color: '#e6a84c', intensity: 0.95, flicker: true },
    { id: 'yl_2', gx: 22.5, gy: 18.5, radius: 215, color: '#e6a84c', intensity: 0.96, flicker: true },
    { id: 'yl_3', gx: 27.5, gy: 26.5, radius: 195, color: '#dfa148', intensity: 0.88, flicker: true },
    { id: 'yl_4', gx: 5.5, gy: 6.5, radius: 165, color: '#df9e48', intensity: 0.82, flicker: true },
    { id: 'yl_5', gx: 30.5, gy: 14.5, radius: 180, color: '#e6aa52', intensity: 0.88, flicker: true },
    { id: 'yl_6', gx: 13.5, gy: 26.5, radius: 185, color: '#e4a44a', intensity: 0.86, flicker: true },
    { id: 'yl_7', gx: 21.5, gy: 6.5, radius: 170, color: '#e0a24b', intensity: 0.82, flicker: true },
    { id: 'yl_win_tailor', gx: 11.5, gy: 4.5, radius: 145, color: '#d49a4e', intensity: 0.6 },
    { id: 'yl_win_clock', gx: 24.5, gy: 4.5, radius: 145, color: '#d8a454', intensity: 0.58 },
    { id: 'yl_win_tavern', gx: 28.5, gy: 29.5, radius: 175, color: '#eb9d42', intensity: 0.72, flicker: true },
    { id: 'yl_bulkhead', gx: 26.5, gy: 27.5, radius: 150, color: '#f0b254', intensity: 0.84, flicker: true },
    { id: 'yl_desk', gx: 7.5, gy: 12.5, radius: 125, color: '#78bf8c', intensity: 0.56 },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_yard_bike: { x: 24, y: 20 },
    ent_yard_neighbor: { x: 9, y: 10 },
    ent_yard_friend_phone: { x: 12, y: 24 },
    ent_yard_dossier: { x: 20, y: 9 },
    ent_yard_clue_merchant: { x: 23, y: 11 },
    ent_puz_yard_lock: { x: 28, y: 16 },
    ent_puz_yard_wax: { x: 16, y: 21 },
    ent_puz_yard_phone: { x: 9, y: 23 },
    ent_portal_to_cellar: { x: 29, y: 27 },
  };

  const walkable = deriveWalkable(tiles, W, H, props);
  const spawn = { x: 16, y: 18 };
  ensureWalkable(walkable, W, H, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, W, H, pt));

  return {
    mapId: 'yard',
    width: W,
    height: H,
    size: Math.max(W, H),
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_yard',
      name: '旧院石凳',
      subtitle: '坐下静候至下一夜间时段',
      gx: 15,
      gy: 17,
    },
    entityPositions,
  };
}

// =====================================================================
// 2. CELLAR: 无名者地库 (34x32 Expanded Vaulted Underground Printshop)
// =====================================================================
function buildCellarDistrict(): DistrictGridBlueprint {
  const W = DISTRICT_SIZES.cellar.w;
  const H = DISTRICT_SIZES.cellar.h;
  const tiles = makeBlankGrid(W, H, 'wall');

  // Expansive subterranean vaulted hall
  paintRect(tiles, W, H, 3, 4, 30, 27, 'stone');
  // Grand worn central conference rug beneath the briefing map table
  paintRect(tiles, W, H, 12, 13, 22, 20, 'carpet');
  // Entry vestibule & north stairwell landing
  paintRect(tiles, W, H, 10, 5, 16, 9, 'cobble');
  // East drainage grates & smuggler passage
  paintRect(tiles, W, H, 26, 13, 30, 19, 'grate');
  // South-west wooden archive & lounge alcove
  paintRect(tiles, W, H, 4, 20, 11, 26, 'wood');
  // North-west reading/archive nook
  paintRect(tiles, W, H, 4, 5, 9, 10, 'wood');

  const props: IsoProp[] = [
    // Vaulted north bays split cleanly at x=12..14 for Yard -> Cellar front iron door
    { id: 'c_wall_n1', kind: 'house', gx: 3, gy: 1, w: 6, d: 3, h: 90, roofColor: '#1f2329', wallColor: '#323842', litWindows: false, spriteVariant: 'cellar_vault_wall' },
    { id: 'c_arch_main', kind: 'house', gx: 16, gy: 1, w: 6, d: 3, h: 90, roofColor: '#1f1c1d', wallColor: '#3a2d2b', litWindows: false, spriteVariant: 'cellar_arch' },
    { id: 'c_wall_archive', kind: 'house', gx: 23, gy: 1, w: 7, d: 3, h: 88, roofColor: '#1e2228', wallColor: '#2f353d', litWindows: false, spriteVariant: 'cellar_archive_bay' },

    // Brick vaulted columns supporting the expanded ceiling
    { id: 'c_pil_1', kind: 'pillar', gx: 11, gy: 11, h: 78, wallColor: '#3f3836' },
    { id: 'c_pil_2', kind: 'pillar', gx: 23, gy: 11, h: 78, wallColor: '#3f3836' },
    { id: 'c_pil_3', kind: 'pillar', gx: 11, gy: 21, h: 78, wallColor: '#3f3836' },
    { id: 'c_pil_4', kind: 'pillar', gx: 23, gy: 21, h: 78, wallColor: '#3f3836' },

    // NEW INTERIOR DECOR: central briefing map table, archive bookshelves, potbelly stove & gramophone stand
    { id: 'c_map_table', kind: 'map_table', gx: 16, gy: 15, w: 3, d: 2, h: 24, label: '行动海图简报桌' },
    { id: 'c_shelf_n1', kind: 'cellar_bookshelf', gx: 5, gy: 5, h: 62 },
    { id: 'c_shelf_n2', kind: 'cellar_bookshelf', gx: 7, gy: 5, h: 62 },
    { id: 'c_shelf_e1', kind: 'cellar_bookshelf', gx: 24, gy: 5, h: 62 },
    { id: 'c_shelf_e2', kind: 'cellar_bookshelf', gx: 26, gy: 5, h: 62 },
    { id: 'c_wood_stove', kind: 'wood_stove', gx: 6, gy: 21, h: 48, label: '铸铁取暖火炉' },
    { id: 'c_gramophone', kind: 'gramophone_stand', gx: 10, gy: 19, h: 42, label: '旧式留声机' },
    // NEW B1 Basement richness: iron-gated wine & archive vaults, heating boiler, detective desk & stairs to ground floor
    { id: 'c_wine_vault_w', kind: 'wine_vault', gx: 4, gy: 12, w: 2, d: 2, h: 72, label: '铁栅密封档案窖' },
    { id: 'c_wine_vault_e', kind: 'wine_vault', gx: 27, gy: 21, w: 2, d: 2, h: 72 },
    { id: 'c_boiler_tank', kind: 'boiler_tank', gx: 15, gy: 25, w: 2, d: 1, h: 58 },
    { id: 'c_detective_desk', kind: 'detective_desk', gx: 8, gy: 6, h: 46, label: '绿灯核查写字台' },
    { id: 'c_stairs_up', kind: 'wooden_stairs', gx: 12, gy: 5, w: 2, d: 2, h: 76, label: '木石阶梯 · 上至 1F 旧院' },
    { id: 'c_buoy_lantern', kind: 'buoy_lantern', gx: 26, gy: 16, h: 40 },

    // Secondary wooden conference desk
    { id: 'c_table_side', kind: 'table', gx: 22, gy: 24, w: 2, d: 1, h: 20, wallColor: '#4c3829' },

    // Clandestine printing workshop, cask racks, crates & notice boards
    { id: 'c_cask_1', kind: 'cask_rack', gx: 4, gy: 23, h: 42 },
    { id: 'c_cask_e', kind: 'cask_rack', gx: 28, gy: 6, h: 42 },
    { id: 'c_press_1', kind: 'printing_press', gx: 26, gy: 23, h: 48 },
    { id: 'c_press_2', kind: 'printing_press', gx: 4, gy: 16, h: 48 },
    { id: 'c_notice_1', kind: 'notice_board', gx: 5, gy: 25, h: 52 },
    { id: 'c_notice_2', kind: 'notice_board', gx: 20, gy: 5, h: 52 },
    { id: 'c_handcart', kind: 'handcart', gx: 24, gy: 25, h: 32 },

    // Cargo crates & barrel clusters tucked along walls
    { id: 'c_crate_1', kind: 'crate', gx: 5, gy: 24, h: 20 },
    { id: 'c_barrel_1', kind: 'barrel_cluster', gx: 28, gy: 9, h: 26 },
    { id: 'c_barrel_nw', kind: 'barrel_cluster', gx: 4, gy: 8, h: 26 },
    { id: 'c_crate_sw2', kind: 'crate', gx: 4, gy: 26, h: 22 },
    { id: 'c_barrel_se', kind: 'barrel_cluster', gx: 28, gy: 25, h: 24 },
    { id: 'c_crate_se', kind: 'crate', gx: 27, gy: 26, h: 20 },

    // Warm cellar lamps & braziers
    { id: 'c_lamp_1', kind: 'gaslamp', gx: 14, gy: 13, h: 58, lampVariant: 'single' },
    { id: 'c_lamp_2', kind: 'gaslamp', gx: 21, gy: 18, h: 60, lampVariant: 'double' },
    { id: 'c_lamp_3', kind: 'gaslamp', gx: 8, gy: 11, h: 56, lampVariant: 'single' },
    { id: 'c_lamp_4', kind: 'gaslamp', gx: 27, gy: 10, h: 58, lampVariant: 'single' },
    { id: 'c_lamp_5', kind: 'gaslamp', gx: 17, gy: 25, h: 58, lampVariant: 'double' },
    { id: 'c_brazier_1', kind: 'brazier', gx: 6, gy: 9, h: 32 },
    { id: 'c_brazier_2', kind: 'brazier', gx: 25, gy: 9, h: 32 },

    // Rest benches
    { id: 'c_bench', kind: 'bench', gx: 8, gy: 19, h: 14, label: '地库长木凳（静候）' },
    { id: 'c_bench_2', kind: 'bench', gx: 14, gy: 24, h: 14, label: '炉火旁靠椅' },

    // Damp subterranean puddles
    { id: 'c_puddle_1', kind: 'puddle', gx: 27, gy: 14 },
    { id: 'c_puddle_2', kind: 'puddle', gx: 28, gy: 18 },
    { id: 'c_puddle_3', kind: 'puddle', gx: 9, gy: 14 },
    { id: 'c_puddle_4', kind: 'puddle', gx: 19, gy: 11 },
  ];

  const lights: LightSource[] = [
    { id: 'cl_1', gx: 17.5, gy: 16.0, radius: 245, color: '#e6a54a', intensity: 1.0, flicker: true },
    { id: 'cl_2', gx: 8.5, gy: 11.5, radius: 185, color: '#d49543', intensity: 0.85, flicker: true },
    { id: 'cl_3', gx: 21.5, gy: 18.5, radius: 190, color: '#cb8d3f', intensity: 0.84, flicker: true },
    { id: 'cl_4', gx: 27.5, gy: 10.5, radius: 170, color: '#d89b44', intensity: 0.8, flicker: true },
    { id: 'cl_5', gx: 17.5, gy: 25.5, radius: 175, color: '#d49844', intensity: 0.78, flicker: true },
    { id: 'cl_stove', gx: 6.5, gy: 21.5, radius: 165, color: '#eb7a3a', intensity: 0.86, flicker: true },
    { id: 'cl_tv', gx: 17.0, gy: 7.5, radius: 155, color: '#7ea8b8', intensity: 0.74, flicker: true },
    { id: 'cl_stairs', gx: 13.0, gy: 6.0, radius: 150, color: '#f0b868', intensity: 0.88, flicker: true },
    { id: 'cl_desk', gx: 8.5, gy: 6.5, radius: 120, color: '#74c28e', intensity: 0.6 },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_cel_minutes: { x: 17, y: 19 },
    ent_cel_logbook: { x: 11, y: 9 },
    ent_cel_judge: { x: 20, y: 11 },
    ent_cel_astro: { x: 9, y: 24 },
    ent_cel_streamer: { x: 26, y: 13 },
    ent_cel_phd: { x: 23, y: 23 },
    ent_cel_friend: { x: 14, y: 23 },
    ent_cel_tv: { x: 17, y: 7 },
    ent_puz_cel_tape: { x: 21, y: 14 },
    ent_puz_cel_cabinet: { x: 8, y: 10 },
    ent_puz_cel_receipt: { x: 20, y: 24 },
    ent_puz_cel_astrolabe: { x: 11, y: 22 },
    ent_portal_cellar_to_yard: { x: 13, y: 7 },
    ent_portal_cellar_to_park: { x: 29, y: 16 },
  };

  const walkable = deriveWalkable(tiles, W, H, props);
  const spawn = { x: 7, y: 14 };
  ensureWalkable(walkable, W, H, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, W, H, pt));

  return {
    mapId: 'cellar',
    width: W,
    height: H,
    size: Math.max(W, H),
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_cellar',
      name: '地库长木凳',
      subtitle: '坐下静候至下一夜间时段',
      gx: 8,
      gy: 19,
    },
    entityPositions,
  };
}

// =====================================================================
// 3. PARK: 钟楼公园与下水道口 (48x44 Grand Civic Park & Storm Drain)
// =====================================================================
function buildParkDistrict(): DistrictGridBlueprint {
  const W = DISTRICT_SIZES.park.w;
  const H = DISTRICT_SIZES.park.h;
  const tiles = makeBlankGrid(W, H, 'mud');

  // Grand cross-shaped cobbled promenades
  paintRect(tiles, W, H, 21, 0, 27, 43, 'cobble');
  paintRect(tiles, W, H, 0, 19, 47, 24, 'cobble');
  // Outer perimeter stone walking paths
  paintRect(tiles, W, H, 4, 5, 43, 7, 'stone');
  paintRect(tiles, W, H, 4, 35, 43, 37, 'stone');
  // Central octagonal-feel stone plaza around shattered statue (22, 20, w:2, d:2)
  paintRect(tiles, W, H, 15, 14, 31, 29, 'stone');
  // East drainage basin & iron grates
  paintRect(tiles, W, H, 36, 6, 44, 15, 'water');
  paintRect(tiles, W, H, 35, 16, 44, 27, 'grate');
  // Keep main east road open through the southern apron of the grate zone
  paintRect(tiles, W, H, 35, 20, 47, 23, 'grate');
  // Small decorative pond in SW lawn
  paintRect(tiles, W, H, 6, 29, 12, 33, 'water');

  const props: IsoProp[] = [
    // Distant civic clocktower hall along north border
    { id: 'p_hall_n', kind: 'house', gx: 17, gy: 1, w: 7, d: 3, h: 138, roofColor: '#1f2731', wallColor: '#343c47', litWindows: true, spriteVariant: 'clocktower' },
    // Park pavilion shops flanking north-west & north-east corners
    { id: 'p_pav_w', kind: 'house', gx: 3, gy: 1, w: 4, d: 3, h: 86, roofColor: '#242c33', wallColor: '#373e45', litWindows: true, spriteVariant: 'gabled_shop' },
    { id: 'p_shop_bakery', kind: 'house', gx: 9, gy: 1, w: 4, d: 3, h: 92, roofColor: '#2b2421', wallColor: '#403832', litWindows: true, spriteVariant: 'bakery_cafe' },
    { id: 'p_shop_antique', kind: 'house', gx: 29, gy: 1, w: 4, d: 3, h: 98, roofColor: '#232830', wallColor: '#383635', litWindows: true, spriteVariant: 'antique_shop' },

    // Shattered central statue plinth — matches police tape at (20.5, 18.5) -> (25.5, 23.5) in CanvasIsoWorld.tsx
    { id: 'p_statue_base', kind: 'statue', gx: 22, gy: 20, w: 2, d: 2, h: 56 },

    // Two gothic fountains framing the north-east and south-west plazas
    { id: 'p_fountain_1', kind: 'fountain', gx: 29, gy: 11, h: 52 },
    { id: 'p_fountain_2', kind: 'fountain', gx: 11, gy: 12, h: 50 },

    // Mixed birch & amber chestnut park groves across the 48x44 lawns
    { id: 'p_tree_1', kind: 'tree', gx: 5, gy: 10, h: 82, treeVariant: 'birch' },
    { id: 'p_tree_2', kind: 'tree', gx: 8, gy: 16, h: 78, treeVariant: 'chestnut' },
    { id: 'p_tree_3', kind: 'tree', gx: 14, gy: 9, h: 84, treeVariant: 'chestnut' },
    { id: 'p_tree_4', kind: 'tree', gx: 31, gy: 8, h: 86, treeVariant: 'birch' },
    { id: 'p_tree_5', kind: 'tree', gx: 32, gy: 15, h: 76, treeVariant: 'chestnut' },
    { id: 'p_tree_6', kind: 'tree', gx: 6, gy: 26, h: 80, treeVariant: 'chestnut' },
    { id: 'p_tree_7', kind: 'tree', gx: 15, gy: 32, h: 78, treeVariant: 'birch' },
    { id: 'p_tree_8', kind: 'tree', gx: 10, gy: 39, h: 84, treeVariant: 'chestnut' },
    { id: 'p_tree_9', kind: 'tree', gx: 31, gy: 31, h: 80, treeVariant: 'birch' },
    { id: 'p_tree_10', kind: 'tree', gx: 38, gy: 32, h: 86, treeVariant: 'chestnut' },
    { id: 'p_tree_11', kind: 'tree', gx: 42, gy: 38, h: 78, treeVariant: 'birch' },
    { id: 'p_tree_12', kind: 'tree', gx: 17, gy: 39, h: 76, treeVariant: 'birch' },
    { id: 'p_tree_13', kind: 'tree', gx: 31, gy: 39, h: 82, treeVariant: 'chestnut' },
    { id: 'p_tree_14', kind: 'tree', gx: 43, gy: 28, h: 78, treeVariant: 'birch' },

    // Wrought-iron Victorian park railings
    { id: 'p_fence_1', kind: 'iron_fence', gx: 10, gy: 18, w: 3, d: 1, h: 36 },
    { id: 'p_fence_2', kind: 'iron_fence', gx: 34, gy: 15, w: 2, d: 1, h: 36 },
    { id: 'p_fence_3', kind: 'iron_fence', gx: 34, gy: 28, w: 3, d: 1, h: 36 },
    { id: 'p_fence_4', kind: 'iron_fence', gx: 5, gy: 34, w: 3, d: 1, h: 36 },
    { id: 'p_fence_5', kind: 'iron_fence', gx: 44, gy: 16, w: 1, d: 3, h: 36 },

    // Park iron gaslamps (grand boulevard rhythm)
    { id: 'p_lamp_1', kind: 'gaslamp', gx: 16, gy: 16, h: 68, lampVariant: 'double' },
    { id: 'p_lamp_2', kind: 'gaslamp', gx: 30, gy: 16, h: 70, lampVariant: 'double' },
    { id: 'p_lamp_3', kind: 'gaslamp', gx: 16, gy: 27, h: 70, lampVariant: 'double' },
    { id: 'p_lamp_4', kind: 'gaslamp', gx: 30, gy: 27, h: 68, lampVariant: 'double' },
    { id: 'p_lamp_5', kind: 'gaslamp', gx: 20, gy: 8, h: 68, lampVariant: 'single' },
    { id: 'p_lamp_6', kind: 'gaslamp', gx: 28, gy: 8, h: 68, lampVariant: 'single' },
    { id: 'p_lamp_7', kind: 'gaslamp', gx: 20, gy: 34, h: 68, lampVariant: 'single' },
    { id: 'p_lamp_8', kind: 'gaslamp', gx: 28, gy: 34, h: 68, lampVariant: 'single' },
    { id: 'p_lamp_9', kind: 'gaslamp', gx: 7, gy: 19, h: 66, lampVariant: 'single' },
    { id: 'p_lamp_10', kind: 'gaslamp', gx: 37, gy: 19, h: 68, lampVariant: 'single' },

    // Promenade benches, newsstand, kiosks, mailboxes, planters
    { id: 'p_bench', kind: 'bench', gx: 15, gy: 21, h: 14, label: '钟楼石凳（静候）' },
    { id: 'p_bench_2', kind: 'bench', gx: 31, gy: 21, h: 14, label: '东径石凳' },
    { id: 'p_bench_3', kind: 'bench', gx: 22, gy: 30, h: 14, label: '南门长椅' },
    { id: 'p_bench_4', kind: 'bench', gx: 22, gy: 12, h: 14, label: '北庭石凳' },
    { id: 'p_notice_1', kind: 'notice_board', gx: 14, gy: 16, h: 52 },
    { id: 'p_poster_kiosk', kind: 'poster_kiosk', gx: 18, gy: 28, h: 66 },
    { id: 'p_street_clock', kind: 'street_clock', gx: 26, gy: 15, h: 74 },
    { id: 'p_mail_1', kind: 'mail_pillar', gx: 18, gy: 27, h: 48 },
    { id: 'p_mail_2', kind: 'mail_pillar', gx: 29, gy: 28, h: 48 },
    { id: 'p_planter_1', kind: 'planter_box', gx: 19, gy: 19, h: 22 },
    { id: 'p_planter_2', kind: 'planter_box', gx: 27, gy: 19, h: 22 },
    { id: 'p_planter_3', kind: 'planter_box', gx: 19, gy: 25, h: 22 },
    { id: 'p_planter_4', kind: 'planter_box', gx: 27, gy: 25, h: 22 },
    { id: 'p_bike_rack', kind: 'bike_rack', gx: 10, gy: 17, h: 34 },
    { id: 'p_hydrant', kind: 'hydrant', gx: 33, gy: 26, h: 24 },
    { id: 'p_brazier', kind: 'brazier', gx: 34, gy: 17, h: 32 },
    { id: 'p_crate_sewer', kind: 'crate', gx: 42, gy: 18, h: 22 },
    { id: 'p_barrel_sewer', kind: 'barrel_cluster', gx: 41, gy: 26, h: 24 },
    { id: 'p_handcart', kind: 'handcart', gx: 38, gy: 26, h: 32 },
    { id: 'p_gazebo', kind: 'park_gazebo', gx: 34, gy: 30, w: 3, d: 3, h: 98 },
    { id: 'p_willow_pond', kind: 'willow_tree', gx: 13, gy: 29, h: 86 },
    { id: 'p_willow_basin', kind: 'willow_tree', gx: 34, gy: 9, h: 90 },
    { id: 'p_willow_sw', kind: 'willow_tree', gx: 4, gy: 30, h: 82 },
    { id: 'p_urn_nw', kind: 'garden_urn', gx: 18, gy: 15, h: 42 },
    { id: 'p_urn_ne', kind: 'garden_urn', gx: 28, gy: 15, h: 42 },
    { id: 'p_urn_sw', kind: 'garden_urn', gx: 18, gy: 29, h: 42 },
    { id: 'p_urn_se', kind: 'garden_urn', gx: 28, gy: 29, h: 42 },
    { id: 'p_bal_basin_1', kind: 'park_balustrade', gx: 37, gy: 15, w: 2, d: 1, h: 30 },
    { id: 'p_bal_basin_2', kind: 'park_balustrade', gx: 41, gy: 15, w: 2, d: 1, h: 30 },
    { id: 'p_bal_pond_n', kind: 'park_balustrade', gx: 8, gy: 28, w: 2, d: 1, h: 30 },
    { id: 'p_bal_pond_s', kind: 'park_balustrade', gx: 8, gy: 34, w: 2, d: 1, h: 30 },
    // NEW Park richness: Victorian conservatory flower benches, ivy clock brackets, pondside buoy lantern & watch desk
    { id: 'p_cons_1', kind: 'conservatory_bench', gx: 31, gy: 32, h: 48 },
    { id: 'p_cons_2', kind: 'conservatory_bench', gx: 14, gy: 30, h: 48 },
    { id: 'p_cons_3', kind: 'conservatory_bench', gx: 26, gy: 9, h: 48 },
    { id: 'p_sign_clock_1', kind: 'street_sign_clock', gx: 15, gy: 12, h: 68 },
    { id: 'p_sign_clock_2', kind: 'street_sign_clock', gx: 30, gy: 29, h: 68 },
    { id: 'p_buoy_pond', kind: 'buoy_lantern', gx: 12, gy: 34, h: 40 },
    { id: 'p_desk_park', kind: 'detective_desk', gx: 31, gy: 29, h: 44 },

    // Rain puddles
    { id: 'p_puddle_1', kind: 'puddle', gx: 20, gy: 23 },
    { id: 'p_puddle_2', kind: 'puddle', gx: 26, gy: 20 },
    { id: 'p_puddle_3', kind: 'puddle', gx: 24, gy: 32 },
    { id: 'p_puddle_4', kind: 'puddle', gx: 13, gy: 22 },
    { id: 'p_puddle_5', kind: 'puddle', gx: 23, gy: 10 },
    { id: 'p_puddle_6', kind: 'puddle', gx: 36, gy: 22 },
  ];

  const lights: LightSource[] = [
    { id: 'pl_1', gx: 16.5, gy: 16.5, radius: 215, color: '#e5a74a', intensity: 0.92, flicker: true },
    { id: 'pl_2', gx: 30.5, gy: 16.5, radius: 215, color: '#e5a74a', intensity: 0.92, flicker: true },
    { id: 'pl_3', gx: 16.5, gy: 27.5, radius: 210, color: '#d89b45', intensity: 0.88, flicker: true },
    { id: 'pl_4', gx: 30.5, gy: 27.5, radius: 205, color: '#e6a84c', intensity: 0.86, flicker: true },
    { id: 'pl_5', gx: 20.5, gy: 8.5, radius: 190, color: '#e2a34b', intensity: 0.84, flicker: true },
    { id: 'pl_6', gx: 28.5, gy: 8.5, radius: 190, color: '#e2a34b', intensity: 0.84, flicker: true },
    { id: 'pl_7', gx: 20.5, gy: 34.5, radius: 195, color: '#e0a049', intensity: 0.84, flicker: true },
    { id: 'pl_8', gx: 28.5, gy: 34.5, radius: 195, color: '#e0a049', intensity: 0.84, flicker: true },
    { id: 'pl_police', gx: 23.0, gy: 21.0, radius: 195, color: '#c44b45', intensity: 0.7, flicker: true },
    { id: 'pl_sewer', gx: 40.0, gy: 21.0, radius: 175, color: '#589c8a', intensity: 0.78 },
    { id: 'pl_pond_buoy', gx: 12.5, gy: 34.5, radius: 145, color: '#f0b65e', intensity: 0.72, flicker: true },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_park_statue: { x: 22, y: 24 },
    ent_park_press: { x: 15, y: 15 },
    ent_park_blogger: { x: 16, y: 28 },
    ent_park_sewer: { x: 40, y: 21 },
    ent_puz_park_statue: { x: 25, y: 24 },
    ent_puz_park_cipher: { x: 19, y: 14 },
    ent_puz_park_watch: { x: 28, y: 24 },
    ent_portal_park_to_cellar: { x: 6, y: 19 },
    ent_portal_park_to_harbor: { x: 42, y: 29 },
  };

  const walkable = deriveWalkable(tiles, W, H, props);
  const spawn = { x: 8, y: 21 };
  ensureWalkable(walkable, W, H, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, W, H, pt));

  return {
    mapId: 'park',
    width: W,
    height: H,
    size: Math.max(W, H),
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_park',
      name: '钟楼石凳',
      subtitle: '在雨雾中静候至下一夜间时段',
      gx: 15,
      gy: 21,
    },
    entityPositions,
  };
}

// =====================================================================
// 4. HARBOR: 雾海码头与走私货船 (52x44 Deepwater Pier & Smuggler Freighter)
// =====================================================================
function buildHarborDistrict(): DistrictGridBlueprint {
  const W = DISTRICT_SIZES.harbor.w;
  const H = DISTRICT_SIZES.harbor.h;
  const tiles = makeBlankGrid(W, H, 'water');

  // West stone seawall embankment & quay promenade
  paintRect(tiles, W, H, 2, 4, 15, 39, 'cobble');
  paintRect(tiles, W, H, 4, 6, 13, 37, 'stone');
  // Wide central wooden pier jutting out into the fogsea
  paintRect(tiles, W, H, 15, 15, 29, 28, 'wood');
  // Secondary north & south timber cargo loading spurs
  paintRect(tiles, W, H, 15, 8, 22, 12, 'wood');
  paintRect(tiles, W, H, 15, 31, 22, 35, 'wood');
  // Boarding gangplank connecting pier (x=29) to freighter deck (x=32) — aligns with mooring ropes
  paintRect(tiles, W, H, 29, 20, 32, 24, 'wood');
  // Expansive moored smuggler freighter main deck
  paintRect(tiles, W, H, 32, 8, 48, 36, 'wood');
  // North/south sea borders
  paintRect(tiles, W, H, 0, 0, 1, H - 1, 'wall');
  paintRect(tiles, W, H, 0, 0, W - 1, 3, 'water');

  const props: IsoProp[] = [
    // Harbor customs warehouse & dockside tavern/antique merchant buildings on west quay
    { id: 'h_ware_1', kind: 'house', gx: 2, gy: 5, w: 4, d: 6, h: 102, roofColor: '#1d252e', wallColor: '#313942', litWindows: true, spriteVariant: 'warehouse' },
    { id: 'h_shop_tavern', kind: 'house', gx: 2, gy: 13, w: 4, d: 4, h: 98, roofColor: '#2e2521', wallColor: '#423832', litWindows: true, spriteVariant: 'tavern_pub' },
    { id: 'h_ware_2', kind: 'house', gx: 2, gy: 28, w: 4, d: 6, h: 96, roofColor: '#1d252e', wallColor: '#313942', litWindows: true, spriteVariant: 'warehouse' },
    { id: 'h_shop_clock', kind: 'house', gx: 2, gy: 35, w: 4, d: 3, h: 92, roofColor: '#262b33', wallColor: '#3b3c3f', litWindows: true, spriteVariant: 'clockmaker_shop' },

    // Massive harbor crane overlooking the north cargo spur
    { id: 'h_crane_1', kind: 'house', gx: 12, gy: 6, w: 3, d: 3, h: 128, roofColor: '#252f38', wallColor: '#3d4650', litWindows: true, spriteVariant: 'harbor_crane' },

    // Ship bridge / wheelhouse cabin on north end of moored freighter
    { id: 'h_cabin', kind: 'ship_cabin', gx: 34, gy: 8, w: 9, d: 6, h: 92, roofColor: '#25313c', wallColor: '#3b4854', litWindows: true, spriteVariant: 'freighter' },

    // Freighter deck cargo holds, barrel clusters & cask racks
    { id: 'h_crate_1', kind: 'barrel_cluster', gx: 35, gy: 32, h: 26 },
    { id: 'h_crate_2', kind: 'crate', gx: 37, gy: 33, h: 26 },
    { id: 'h_crate_3', kind: 'cask_rack', gx: 44, gy: 22, h: 42 },
    { id: 'h_crate_4', kind: 'crate', gx: 44, gy: 16, h: 24 },
    { id: 'h_crate_5', kind: 'barrel_cluster', gx: 45, gy: 29, h: 24 },
    { id: 'h_crate_6', kind: 'crate', gx: 33, gy: 31, h: 24 },
    { id: 'h_crate_7', kind: 'crate', gx: 45, gy: 11, h: 24 },
    { id: 'h_table_deck', kind: 'map_table', gx: 41, gy: 28, w: 3, d: 2, h: 24, label: '甲板海图箱' },

    // Pier & quay cargo stacks
    { id: 'h_barrel_quay1', kind: 'barrel_cluster', gx: 10, gy: 15, h: 24 },
    { id: 'h_crate_quay1', kind: 'crate', gx: 8, gy: 18, h: 24 },
    { id: 'h_barrel_quay2', kind: 'barrel_cluster', gx: 7, gy: 28, h: 26 },
    { id: 'h_cask_quay', kind: 'cask_rack', gx: 7, gy: 33, h: 42 },
    { id: 'h_crate_spur_n', kind: 'crate', gx: 19, gy: 9, h: 24 },
    { id: 'h_barrel_spur_n', kind: 'barrel_cluster', gx: 21, gy: 10, h: 24 },
    { id: 'h_crate_spur_s', kind: 'crate', gx: 19, gy: 33, h: 24 },
    { id: 'h_barrel_spur_s', kind: 'barrel_cluster', gx: 21, gy: 32, h: 24 },
    { id: 'h_handcart', kind: 'handcart', gx: 9, gy: 11, h: 32 },
    { id: 'h_notice_1', kind: 'notice_board', gx: 8, gy: 6, h: 52 },
    { id: 'h_hydrant', kind: 'hydrant', gx: 8, gy: 25, h: 24 },

    // Mooring bollards along pier edges & ship hull
    { id: 'h_bollard_1', kind: 'bollard', gx: 16, gy: 27, h: 34 },
    { id: 'h_bollard_2', kind: 'bollard', gx: 26, gy: 16, h: 34 },
    { id: 'h_bollard_3', kind: 'bollard', gx: 26, gy: 27, h: 34 },
    { id: 'h_bollard_4', kind: 'bollard', gx: 13, gy: 34, h: 34 },
    { id: 'h_bollard_5', kind: 'bollard', gx: 13, gy: 12, h: 34 },
    { id: 'h_bollard_6', kind: 'bollard', gx: 47, gy: 15, h: 34 },
    { id: 'h_bollard_7', kind: 'bollard', gx: 47, gy: 26, h: 34 },
    { id: 'h_bollard_8', kind: 'bollard', gx: 42, gy: 35, h: 34 },

    // Quay & pier gaslamps and braziers
    { id: 'h_lamp_1', kind: 'gaslamp', gx: 13, gy: 17, h: 64, lampVariant: 'double' },
    { id: 'h_lamp_2', kind: 'gaslamp', gx: 27, gy: 18, h: 62, lampVariant: 'double' },
    { id: 'h_lamp_3', kind: 'gaslamp', gx: 38, gy: 17, h: 60, lampVariant: 'single' },
    { id: 'h_lamp_4', kind: 'gaslamp', gx: 38, gy: 31, h: 60, lampVariant: 'double' },
    { id: 'h_lamp_5', kind: 'gaslamp', gx: 9, gy: 32, h: 64, lampVariant: 'single' },
    { id: 'h_lamp_6', kind: 'gaslamp', gx: 9, gy: 12, h: 64, lampVariant: 'single' },
    { id: 'h_lamp_7', kind: 'gaslamp', gx: 21, gy: 26, h: 62, lampVariant: 'single' },
    { id: 'h_brazier_1', kind: 'brazier', gx: 18, gy: 16, h: 32 },
    { id: 'h_brazier_2', kind: 'brazier', gx: 33, gy: 27, h: 32 },

    // Rest benches
    { id: 'h_bench', kind: 'bench', gx: 11, gy: 26, h: 14, label: '堤岸木凳（静候）' },
    { id: 'h_bench_2', kind: 'bench', gx: 22, gy: 16, h: 14, label: '栈桥望海凳' },
    // Maritime atmosphere: moored rowboats, tarp cargo, steam winches & fishing net racks
    { id: 'h_rowboat_1', kind: 'moored_rowboat', gx: 19, gy: 14, h: 28 },
    { id: 'h_rowboat_2', kind: 'moored_rowboat', gx: 24, gy: 31, h: 28 },
    { id: 'h_rowboat_3', kind: 'moored_rowboat', gx: 29, gy: 31, h: 28 },
    { id: 'h_tarp_1', kind: 'tarp_cargo', gx: 16, gy: 17, h: 34 },
    { id: 'h_tarp_2', kind: 'tarp_cargo', gx: 24, gy: 23, h: 34 },
    { id: 'h_tarp_3', kind: 'tarp_cargo', gx: 42, gy: 12, h: 34 },
    { id: 'h_winch_1', kind: 'steam_winch', gx: 17, gy: 10, h: 58 },
    { id: 'h_winch_2', kind: 'steam_winch', gx: 17, gy: 33, h: 58 },
    { id: 'h_net_1', kind: 'fishing_net_rack', gx: 21, gy: 11, h: 42 },
    { id: 'h_net_2', kind: 'fishing_net_rack', gx: 20, gy: 34, h: 42 },
    { id: 'h_net_3', kind: 'fishing_net_rack', gx: 11, gy: 30, h: 42 },
    // NEW Harbor richness: glowing buoy lanterns, lifebuoy fog-bell posts, boiler tank, brass telescope & smuggler vault
    { id: 'h_buoy_1', kind: 'buoy_lantern', gx: 15, gy: 26, h: 42 },
    { id: 'h_buoy_2', kind: 'buoy_lantern', gx: 28, gy: 16, h: 42 },
    { id: 'h_buoy_3', kind: 'buoy_lantern', gx: 46, gy: 18, h: 42 },
    { id: 'h_lifebuoy_1', kind: 'lifebuoy_post', gx: 20, gy: 16, h: 58 },
    { id: 'h_lifebuoy_2', kind: 'lifebuoy_post', gx: 28, gy: 26, h: 58 },
    { id: 'h_lifebuoy_3', kind: 'lifebuoy_post', gx: 46, gy: 31, h: 58 },
    { id: 'h_boiler_dock', kind: 'boiler_tank', gx: 8, gy: 9, w: 2, d: 1, h: 58 },
    { id: 'h_telescope_deck', kind: 'brass_telescope', gx: 44, gy: 14, h: 54 },
    { id: 'h_vault_dock', kind: 'wine_vault', gx: 7, gy: 35, w: 2, d: 2, h: 68 },

    // Rain puddles on stone quay
    { id: 'h_puddle_1', kind: 'puddle', gx: 11, gy: 20 },
    { id: 'h_puddle_2', kind: 'puddle', gx: 9, gy: 29 },
    { id: 'h_puddle_3', kind: 'puddle', gx: 11, gy: 14 },
    { id: 'h_puddle_4', kind: 'puddle', gx: 12, gy: 36 },
  ];

  const lights: LightSource[] = [
    { id: 'hl_1', gx: 13.5, gy: 17.5, radius: 215, color: '#e6a84c', intensity: 0.95, flicker: true },
    { id: 'hl_2', gx: 27.5, gy: 18.5, radius: 220, color: '#f0b65c', intensity: 1.0, flicker: true },
    { id: 'hl_3', gx: 38.5, gy: 17.5, radius: 205, color: '#e3a24a', intensity: 0.9, flicker: true },
    { id: 'hl_4', gx: 38.5, gy: 31.5, radius: 210, color: '#e8b058', intensity: 0.92, flicker: true },
    { id: 'hl_5', gx: 9.5, gy: 32.5, radius: 180, color: '#df9e48', intensity: 0.84, flicker: true },
    { id: 'hl_6', gx: 9.5, gy: 12.5, radius: 180, color: '#e6a84c', intensity: 0.84, flicker: true },
    { id: 'hl_7', gx: 21.5, gy: 26.5, radius: 175, color: '#d89b45', intensity: 0.82, flicker: true },
    { id: 'hl_cabin', gx: 38.5, gy: 14.5, radius: 210, color: '#5fa091', intensity: 0.78 },
    { id: 'hl_buoy_1', gx: 15.5, gy: 26.5, radius: 135, color: '#f2b85e', intensity: 0.78, flicker: true },
    { id: 'hl_buoy_3', gx: 46.5, gy: 18.5, radius: 140, color: '#f2b85e', intensity: 0.78, flicker: true },
  ];

  const entityPositions: Record<string, GridPoint> = {
    ent_harbor_captain: { x: 31, y: 19 },
    ent_harbor_friend: { x: 36, y: 29 },
    ent_harbor_ledger: { x: 23, y: 25 },
    ent_harbor_secret_doc: { x: 41, y: 18 },
    ent_harbor_radio: { x: 34, y: 17 },
    ent_puz_harb_crate: { x: 39, y: 24 },
    ent_puz_harb_photo: { x: 21, y: 21 },
    ent_puz_harb_radio: { x: 37, y: 20 },
    ent_portal_harbor_to_park: { x: 7, y: 20 },
  };

  const walkable = deriveWalkable(tiles, W, H, props);
  const spawn = { x: 9, y: 22 };
  ensureWalkable(walkable, W, H, spawn);
  Object.values(entityPositions).forEach((pt) => ensureWalkable(walkable, W, H, pt));

  return {
    mapId: 'harbor',
    width: W,
    height: H,
    size: Math.max(W, H),
    tiles,
    walkable,
    spawn,
    props,
    lights,
    bench: {
      id: 'bench_harbor',
      name: '堤岸木凳',
      subtitle: '听着雾海潮声静候至下一时段',
      gx: 11,
      gy: 26,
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
//    Core 4 asymmetric historic story districts:
//      yard   (196, 124) 36x36 — NW Old Town (beside Cathedral Plaza)
//      cellar ( 58, 274) 34x32 — SW Industrial Printshop (near West Gate & Rail Yard)
//      park   (266, 262) 48x44 — Central-SE Grand Civic Park (north of Silent Cemetery)
//      harbor (374, 256) 52x44 — Far-East Deepwater Seafront Pier & Freighter
// =====================================================================

export const UNIFIED_GRID_SIZE = CITY_GRID_SIZE;

export const DISTRICT_ORIGINS: Record<MapId, GridPoint> = CITY_CORE_ORIGINS;

export function localToWorldGrid(mapId: MapId, pt: GridPoint): GridPoint {
  const origin = DISTRICT_ORIGINS[mapId];
  return { x: origin.x + pt.x, y: origin.y + pt.y };
}

/** Exact interior bounds for the expanded vaulted underground printshop cellar */
export function isInsideCellarInterior(gx: number, gy: number): boolean {
  const o = DISTRICT_ORIGINS.cellar;
  return gx >= o.x + 3 && gx <= o.x + 30 && gy >= o.y + 4 && gy <= o.y + 27;
}

/**
 * Returns a core story district ONLY when the player actually stands inside that
 * historic district (or the secured smuggler freighter deck). Returns null everywhere
 * else in the 500x500 metropolis so outer-city roaming never falsely triggers plot events.
 */
export function resolveCoreDistrictAt(gx: number, gy: number): MapId | null {
  const y = DISTRICT_ORIGINS.yard;
  const yS = DISTRICT_SIZES.yard;
  if (gx >= y.x && gx < y.x + yS.w && gy >= y.y && gy < y.y + yS.h) return 'yard';
  if (isInsideCellarInterior(gx, gy)) return 'cellar';
  const p = DISTRICT_ORIGINS.park;
  const pS = DISTRICT_SIZES.park;
  if (gx >= p.x && gx < p.x + pS.w && gy >= p.y && gy < p.y + pS.h) return 'park';
  // Trigger harbor core zone on the boarding deck / gangplank behind the boarding gate
  const h = DISTRICT_ORIGINS.harbor;
  const hS = DISTRICT_SIZES.harbor;
  if (gx >= h.x + 30 && gx < h.x + hS.w && gy >= h.y + 7 && gy <= h.y + 37) return 'harbor';
  return null;
}

export function worldGridToDistrict(gx: number, gy: number): MapId {
  const exact = resolveCoreDistrictAt(gx, gy);
  if (exact) return exact;
  let best: MapId = 'yard';
  let bestDist = Infinity;
  for (const id of ['yard', 'cellar', 'park', 'harbor'] as MapId[]) {
    const o = DISTRICT_ORIGINS[id];
    const sz = DISTRICT_SIZES[id];
    const d = Math.hypot(gx - (o.x + sz.w * 0.5), gy - (o.y + sz.h * 0.5));
    if (d < bestDist) {
      bestDist = d;
      best = id;
    }
  }
  return best;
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
  tramStations: CityTramStation[];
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
  const tramStations: CityTramStation[] = CITY_TRAM_STATIONS;
  const benches: Array<BenchSpot & { mapId: MapId }> = [];
  const entityPositions: Record<string, GridPoint> = {};

  // 1. Procedurally lay down the entire 500x500 outer Fogbell Metropolis
  generateOuterMetropolis(tileCodes, props, lights, signposts);

  // 2. Stamp the 4 expanded asymmetric core story districts into their city quarters
  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const bp = DISTRICT_BLUEPRINTS[mapId];
    const origin = DISTRICT_ORIGINS[mapId];

    for (let ly = 0; ly < bp.height; ly++) {
      const rowOff = (origin.y + ly) * size;
      for (let lx = 0; lx < bp.width; lx++) {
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

  const yO = DISTRICT_ORIGINS.yard;
  const yS = DISTRICT_SIZES.yard;
  const cO = DISTRICT_ORIGINS.cellar;
  const cS = DISTRICT_SIZES.cellar;
  const pO = DISTRICT_ORIGINS.park;
  const pS = DISTRICT_SIZES.park;
  const hO = DISTRICT_ORIGINS.harbor;
  const hS = DISTRICT_SIZES.harbor;

  // 3. Dissolve outer box edges so all 4 expanded districts blend seamlessly into their quarters

  // (A) YARD (36x36 NW Old Town next to Cathedral Plaza & Clocktower North Ave)
  setTileRect(tileCodes, yO.x - 2, yO.y, yO.x + 3, yO.y + yS.h - 1, 'cobble');
  setTileRect(tileCodes, yO.x + yS.w - 3, yO.y, yO.x + yS.w + 2, yO.y + yS.h - 1, 'cobble');
  setTileRect(tileCodes, yO.x + 14, yO.y - 2, yO.x + 22, yO.y + 3, 'cobble'); // north connector
  setTileRect(tileCodes, yO.x + 9, yO.y + yS.h - 4, yO.x + 28, yO.y + yS.h + 2, 'cobble'); // south connector
  setTileRect(tileCodes, yO.x - 10, yO.y + 14, yO.x + 4, yO.y + 21, 'cobble'); // direct avenue to Cathedral Plaza

  // (B) CELLAR (34x32 SW Industrial Printshop near West Gate & Rail Yard)
  setTileRect(tileCodes, cO.x - 2, cO.y - 2, cO.x + cS.w + 1, cO.y + 3, 'cobble');
  setTileRect(tileCodes, cO.x - 2, cO.y + cS.h - 4, cO.x + cS.w + 1, cO.y + cS.h + 2, 'cobble');
  setTileRect(tileCodes, cO.x - 2, cO.y - 2, cO.x + 2, cO.y + cS.h + 2, 'cobble');
  setTileRect(tileCodes, cO.x + cS.w - 3, cO.y - 2, cO.x + cS.w + 2, cO.y + cS.h + 2, 'cobble');
  // Thin 1-tile stone walls framing the vaulted printshop interior
  setTileRect(tileCodes, cO.x + 3, cO.y + 4, cO.x + 30, cO.y + 4, 'wall');
  setTileRect(tileCodes, cO.x + 3, cO.y + 27, cO.x + 30, cO.y + 27, 'wall');
  setTileRect(tileCodes, cO.x + 3, cO.y + 4, cO.x + 3, cO.y + 27, 'wall');
  setTileRect(tileCodes, cO.x + 30, cO.y + 4, cO.x + 30, cO.y + 27, 'wall');
  // Localized Building Doorway 1: North Iron Front Door (x=12..14, y=4)
  setTileRect(tileCodes, cO.x + 12, cO.y + 2, cO.x + 14, cO.y + 5, 'stone');
  setTileRect(tileCodes, cO.x + 12, cO.y + 3, cO.x + 14, cO.y + 4, 'cobble');
  // Localized Building Doorway 2: East Alley Iron Grate (x=30..31, y=14..17)
  setTileRect(tileCodes, cO.x + 29, cO.y + 14, cO.x + 33, cO.y + 17, 'cobble');
  setTileRect(tileCodes, cO.x + 30, cO.y + 14, cO.x + 31, cO.y + 17, 'grate');

  // (C) PARK (48x44 Central-SE Grand Civic Park)
  setTileRect(tileCodes, pO.x - 2, pO.y - 2, pO.x + pS.w + 1, pO.y + 3, 'mud');
  setTileRect(tileCodes, pO.x + 21, pO.y - 3, pO.x + 27, pO.y + 3, 'cobble'); // north promenade
  setTileRect(tileCodes, pO.x - 2, pO.y + pS.h - 3, pO.x + pS.w + 1, pO.y + pS.h + 2, 'mud');
  setTileRect(tileCodes, pO.x + 21, pO.y + pS.h - 3, pO.x + 27, pO.y + pS.h + 8, 'cobble'); // south promenade to Cemetery
  setTileRect(tileCodes, pO.x - 3, pO.y - 2, pO.x + 2, pO.y + pS.h + 2, 'mud');
  setTileRect(tileCodes, pO.x - 4, pO.y + 19, pO.x + 3, pO.y + 24, 'cobble'); // west promenade to Clocktower Ave
  setTileRect(tileCodes, pO.x + pS.w - 3, pO.y - 2, pO.x + pS.w + 2, pO.y + pS.h + 2, 'stone');
  setTileRect(tileCodes, pO.x + pS.w - 3, pO.y + 19, pO.x + pS.w + 8, pO.y + 24, 'cobble'); // east walkway toward Harbor Quay

  // (D) HARBOR (52x44 Far-East Deepwater Seafront Pier & Freighter)
  setTileRect(tileCodes, hO.x - 2, hO.y, hO.x + 2, hO.y + hS.h - 1, 'cobble');
  setTileRect(tileCodes, hO.x - 2, hO.y + hS.h - 4, hO.x + 15, hO.y + hS.h + 1, 'stone'); // south quay rim
  setTileRect(tileCodes, hO.x - 2, hO.y - 1, hO.x + 15, hO.y + 4, 'stone'); // north quay rim
  // Ensure wooden boarding gangplank stays crisp & unmistakably open
  setTileRect(tileCodes, hO.x + 28, hO.y + 20, hO.x + 32, hO.y + 24, 'wood');

  // Localized entrance lantern pairs framing the 3 building/facility locks
  const entranceProps: IsoProp[] = [
    { id: 'ent_lamp_yw_1', kind: 'gaslamp', gx: yO.x - 1, gy: yO.y + 14, h: 66, lampVariant: 'double' },
    { id: 'ent_lamp_cel_n1', kind: 'gaslamp', gx: cO.x + 11, gy: cO.y + 3, h: 64, lampVariant: 'single' },
    { id: 'ent_lamp_cel_n2', kind: 'gaslamp', gx: cO.x + 15, gy: cO.y + 3, h: 64, lampVariant: 'single' },
    { id: 'ent_barrel_cel_n', kind: 'barrel_cluster', gx: cO.x + 8, gy: cO.y + 2, h: 24 },
    { id: 'ent_lamp_cel_e1', kind: 'gaslamp', gx: cO.x + 32, gy: cO.y + 13, h: 64, lampVariant: 'single' },
    { id: 'ent_lamp_cel_e2', kind: 'gaslamp', gx: cO.x + 32, gy: cO.y + 18, h: 66, lampVariant: 'double' },
    { id: 'ent_lamp_harb_g1', kind: 'gaslamp', gx: hO.x + 28, gy: hO.y + 19, h: 64, lampVariant: 'single' },
    { id: 'ent_lamp_harb_g2', kind: 'gaslamp', gx: hO.x + 28, gy: hO.y + 25, h: 66, lampVariant: 'double' },
    { id: 'ent_bol_harb_g', kind: 'bollard', gx: hO.x + 28, gy: hO.y + 26, h: 32 },
    { id: 'ent_pud_harb_g', kind: 'puddle', gx: hO.x + 27, gy: hO.y + 22 },
  ];
  props.push(...entranceProps);

  lights.push(
    { id: 'ent_l_yw_1', gx: yO.x - 0.5, gy: yO.y + 14.5, radius: 195, color: '#e6b25b', intensity: 0.92, flicker: true },
    { id: 'ent_l_cel_n1', gx: cO.x + 11.5, gy: cO.y + 3.5, radius: 170, color: '#e6a84c', intensity: 0.88, flicker: true },
    { id: 'ent_l_cel_n2', gx: cO.x + 15.5, gy: cO.y + 3.5, radius: 170, color: '#dfa148', intensity: 0.84, flicker: true },
    { id: 'ent_l_cel_e1', gx: cO.x + 32.5, gy: cO.y + 13.5, radius: 170, color: '#e3a54c', intensity: 0.86, flicker: true },
    { id: 'ent_l_cel_e2', gx: cO.x + 32.5, gy: cO.y + 18.5, radius: 170, color: '#d89b45', intensity: 0.82, flicker: true },
    { id: 'ent_l_harb_g1', gx: hO.x + 28.5, gy: hO.y + 19.5, radius: 185, color: '#589c8a', intensity: 0.9, flicker: true },
    { id: 'ent_l_harb_g2', gx: hO.x + 28.5, gy: hO.y + 25.5, radius: 185, color: '#e6a84c', intensity: 0.88, flicker: true }
  );

  // 4. Derive compact 500x500 base walkability byte buffer (250KB)
  const baseWalkableBits = new Uint8Array(size * size);
  const wallCode = TILE_TO_CODE.wall;
  const waterCode = TILE_TO_CODE.water;
  const voidCode = TILE_TO_CODE.void;

  for (let i = 0; i < size * size; i++) {
    const c = tileCodes[i];
    baseWalkableBits[i] = c !== wallCode && c !== waterCode && c !== voidCode ? 1 : 0;
  }

  for (const p of props) {
    if (p.kind === 'puddle' || isWalkInShellProp(p.id)) continue;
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

  for (const sp of signposts) {
    const sx = Math.floor(sp.gx);
    const sy = Math.floor(sp.gy);
    if (sy >= 0 && sy < size && sx >= 0 && sx < size) {
      baseWalkableBits[sy * size + sx] = 0;
    }
  }
  for (const ts of tramStations) {
    const sx = Math.floor(ts.gx);
    const sy = Math.floor(ts.gy);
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

  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const sp = localToWorldGrid(mapId, DISTRICT_BLUEPRINTS[mapId].spawn);
    baseWalkableBits[sp.y * size + sp.x] = 1;
  });
  Object.values(entityPositions).forEach((pt) => {
    if (pt.y >= 0 && pt.y < size && pt.x >= 0 && pt.x < size) {
      baseWalkableBits[pt.y * size + pt.x] = 1;
    }
  });
  for (const ts of tramStations) {
    markWalkableRect(ts.dropOff.x, ts.dropOff.y, ts.dropOff.x, ts.dropOff.y);
  }

  // Guarantee open street thresholds, cellar doorways & harbor boarding gangplank are walkable
  markWalkableRect(yO.x - 8, yO.y + 15, yO.x + 5, yO.y + 20); // Yard west approach
  markWalkableRect(yO.x + yS.w - 4, yO.y + 15, yO.x + yS.w + 3, yO.y + 20); // Yard east approach
  markWalkableRect(cO.x + 12, cO.y, cO.x + 14, cO.y + 7); // Cellar north entrance doorway
  markWalkableRect(cO.x + 28, cO.y + 14, cO.x + 34, cO.y + 17); // Cellar east side doorway
  markWalkableRect(hO.x - 2, hO.y + 20, hO.x + 33, hO.y + 24); // Harbor quay -> pier -> boarding gangplank
  // Guarantee outer gate passages stay clear
  markWalkableRect(245, 30, 254, 38);
  markWalkableRect(245, 462, 254, 469);
  markWalkableRect(30, 245, 38, 254);

  // Re-stamp solid props after threshold clears so trees, pillars, gaslamps & cargo always block passage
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
        if (ty < 0 || ty >= size || tx < 0 || tx >= size) continue;
        // Never block arterial tram tracks
        const onNS = (tx === 247 || tx === 251) && ty >= 36 && ty <= 463;
        const onEW = (ty === 247 || ty === 251) && tx >= 36 && tx <= 380;
        if (onNS || onEW) continue;
        baseWalkableBits[ty * size + tx] = 0;
      }
    }
  }
  // Keep explicit spawns and tram drop-offs guaranteed walkable
  (Object.keys(DISTRICT_BLUEPRINTS) as MapId[]).forEach((mapId) => {
    const sp = localToWorldGrid(mapId, DISTRICT_BLUEPRINTS[mapId].spawn);
    baseWalkableBits[sp.y * size + sp.x] = 1;
  });
  Object.values(entityPositions).forEach((pt) => {
    if (pt.y >= 0 && pt.y < size && pt.x >= 0 && pt.x < size) {
      baseWalkableBits[pt.y * size + pt.x] = 1;
    }
  });
  for (const ts of tramStations) {
    markWalkableRect(ts.dropOff.x, ts.dropOff.y, ts.dropOff.x, ts.dropOff.y);
  }

  // Localized Building & Facility Entrance Locks
  const gates: CorridorGate[] = [
    {
      id: 'gate_yard_cellar',
      name: '无名者地库 · 铁铸正门',
      fromMap: 'yard',
      toMap: 'cellar',
      orientation: 'horizontal',
      center: { x: cO.x + 13, y: cO.y + 4 },
      barrierTiles: [
        { x: cO.x + 12, y: cO.y + 4 },
        { x: cO.x + 13, y: cO.y + 4 },
        { x: cO.x + 14, y: cO.y + 4 },
      ],
      lockedHint: '门锁紧闭：请先检查旧院北巷路沿的「损毁的脚踏车」触发第一份真相。',
      openSubtitle: '西城工坊街 ⇄ 无名者地库室内（已开启）',
      isUnlocked: (unlockedMaps, unlockedTruths) =>
        unlockedMaps.has('cellar') || unlockedTruths.has('TRUTH_0'),
    },
    {
      id: 'gate_cellar_park',
      name: '地库东侧 · 暗巷铁栅',
      fromMap: 'cellar',
      toMap: 'park',
      orientation: 'vertical',
      center: { x: cO.x + 31, y: cO.y + 16 },
      barrierTiles: [
        { x: cO.x + 31, y: cO.y + 14 },
        { x: cO.x + 31, y: cO.y + 15 },
        { x: cO.x + 31, y: cO.y + 16 },
        { x: cO.x + 31, y: cO.y + 17 },
      ],
      lockedHint: '铁栅反锁：请先在地库与成员交谈或查看黑白电视机，触发「案卷 02」。',
      openSubtitle: '无名者地库 ⇄ 西环内环道（已开启）',
      isUnlocked: (unlockedMaps, unlockedTruths) =>
        unlockedMaps.has('park') || unlockedTruths.has('TRUTH_1'),
    },
    {
      id: 'gate_park_harbor',
      name: '雾海码头 · 走私栈桥检修闸',
      fromMap: 'park',
      toMap: 'harbor',
      orientation: 'vertical',
      center: { x: hO.x + 30, y: hO.y + 22 },
      barrierTiles: [
        { x: hO.x + 30, y: hO.y + 20 },
        { x: hO.x + 30, y: hO.y + 21 },
        { x: hO.x + 30, y: hO.y + 22 },
        { x: hO.x + 30, y: hO.y + 23 },
        { x: hO.x + 30, y: hO.y + 24 },
      ],
      lockedHint: '栈桥封锁：请先破解钟楼公园东侧的「下水道检修闸」以放行登船通道。',
      openSubtitle: '深水港石堤 ⇄ 走私货船甲板（已开启）',
      isUnlocked: (unlockedMaps) => unlockedMaps.has('harbor'),
    },
  ];

  // 5. Build spatial chunks for O(screen) rendering
  const spatialIndex = buildSpatialIndex(props, lights, signposts, tramStations);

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
    tramStations,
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
