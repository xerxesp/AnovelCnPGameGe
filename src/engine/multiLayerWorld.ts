/**
 * True Seamless Multi-Layer (B1 / 1F / 2F) Cutaway World Engine
 * - ZERO portals, ZERO black-screen fade teleports!
 * - Real walkable stone stair trench descending directly beneath Old Yard into B1 underground cellar.
 * - 4 real walk-in 1F cutaway buildings on the actual 500x500 world map whose roofs fade smoothly on entry.
 * - 3 real 2F upper floor decks floating +96px above their 1F footprints with open stairways & railings
 *   so the live rainy street, gaslamps, trams, and pedestrians stay visible below you.
 */

import { gridToIso, type GridPoint } from './pathfinding';
import { CITY_CORE_ORIGINS } from './cityGenerator';
import { getIsoSprite, type IsoSpriteKey } from './isoSprites';

export type FloorLayer = -1 | 0 | 1;

/** Vertical isometric pixel height per floor level (1F <-> B1 or 1F <-> 2F) */
export const LAYER_HEIGHT_PX = 96;

export type InteriorFloorKind = 'wood' | 'stone' | 'carpet' | 'grate';

export interface LayerFurnishing {
  id: string;
  spriteKey: IsoSpriteKey;
  gx: number;
  gy: number;
  w?: number;
  d?: number;
  targetH: number;
  flipX?: boolean;
  label?: string;
  inspectNote?: string;
  glowColor?: string;
  glowRadius?: number;
  blocksMove?: boolean;
}

export interface WallSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface StairRamp {
  id: string;
  label: string;
  /** World-space walkable stair rectangle */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  axis: 'x' | 'y';
  /** Layer at coordinate `fromVal` */
  fromLayer: FloorLayer;
  /** Layer at coordinate `toVal` */
  toLayer: FloorLayer;
  fromVal: number;
  toVal: number;
  material: 'stone' | 'wood';
  steps: number;
  /** Linked upper deck or subterranean deck id */
  deckId: string;
  /** Linked 1F cutaway building id if applicable */
  buildingId?: string;
}

export interface CutawayBuilding {
  id: string;
  name: string;
  /** Prop IDs on the 1F map whose roof/facade fades away when player walks inside */
  roofPropIds: string[];
  /** World-space interior floor rectangle */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Open walkable doorway indicator */
  doorLabel: string;
  doorwayX: number;
  doorwayY: number;
  floorKind: InteriorFloorKind;
  rugs: Array<{ x0: number; y0: number; x1: number; y1: number; tile: InteriorFloorKind }>;
  wallLeftColor: string;
  wallRightColor: string;
  /** Solid thin wall colliders (leaving the doorway & stair mouth wide open!) */
  walls: WallSegment[];
  furnishings: LayerFurnishing[];
  upperDeckId?: string;
  stairId?: string;
}

export interface WalkableDeck {
  id: string;
  name: string;
  floorBadge: 'B1' | '2F';
  layer: -1 | 1;
  /** World-space deck footprint sharing exact (gx, gy) coordinates with 1F */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  floorKind: InteriorFloorKind;
  rugs: Array<{ x0: number; y0: number; x1: number; y1: number; tile: InteriorFloorKind }>;
  wallLeftColor: string;
  wallRightColor: string;
  trimColor: string;
  /** Optional stair cutout hole in the slab (for 2F looking down to 1F, or B1 rim opening) */
  stairHole?: { x0: number; y0: number; x1: number; y1: number };
  stairId: string;
  buildingId?: string;
  furnishings: LayerFurnishing[];
}

function wx(mapId: 'yard' | 'park' | 'harbor', lx: number): number {
  return CITY_CORE_ORIGINS[mapId].x + lx;
}
function wy(mapId: 'yard' | 'park' | 'harbor', ly: number): number {
  return CITY_CORE_ORIGINS[mapId].y + ly;
}

/**
 * Prop IDs representing the outer shells of walk-in buildings (collision handled by exact
 * interior wall segments with open doorways instead of a solid bounding box).
 */
export const WALK_IN_SHELL_PROP_IDS = new Set([
  'y_house_mid',
  'y_shop_tavern',
  'p_gazebo',
  'h_shop_tavern',
  'y_cellar_bulkhead',
]);

export function isWalkInShellProp(propId: string): boolean {
  return WALK_IN_SHELL_PROP_IDS.has(propId);
}

// =========================================================================
// 1. REAL CONTINUOUS WALKABLE STAIR RAMPS (ZERO TELEPORT!)
// =========================================================================
export const STAIR_RAMPS: StairRamp[] = [
  // Old Yard -> B1 underground cellar stone stair trench (walking South descends 1F -> B1)
  {
    id: 'stair_yard_b1',
    label: '地库石阶 · 1F ⇄ B1',
    x0: wx('yard', 23.0),
    y0: wy('yard', 25.0),
    x1: wx('yard', 25.2),
    y1: wy('yard', 28.8),
    axis: 'y',
    fromLayer: 0,
    toLayer: -1,
    fromVal: wy('yard', 25.0),
    toVal: wy('yard', 28.8),
    material: 'stone',
    steps: 10,
    deckId: 'deck_yard_b1',
  },
  // 钟影旧书铺 1F -> 2F wooden stairs (walking North ascends 1F -> 2F)
  {
    id: 'stair_bookshop_2f',
    label: '阁楼木梯 · 1F ⇄ 2F',
    x0: wx('yard', 17.2),
    y0: wy('yard', 4.35),
    x1: wx('yard', 18.45),
    y1: wy('yard', 7.35),
    axis: 'y',
    fromLayer: 0,
    toLayer: 1,
    fromVal: wy('yard', 7.35),
    toVal: wy('yard', 4.35),
    material: 'wood',
    steps: 9,
    deckId: 'deck_bookshop_2f',
    buildingId: 'bldg_bookshop',
  },
  // 黑猫酒馆 1F -> 2F wooden stairs (walking North ascends 1F -> 2F)
  {
    id: 'stair_tavern_2f',
    label: '客房木梯 · 1F ⇄ 2F',
    x0: wx('yard', 31.35),
    y0: wy('yard', 29.15),
    x1: wx('yard', 32.65),
    y1: wy('yard', 32.05),
    axis: 'y',
    fromLayer: 0,
    toLayer: 1,
    fromVal: wy('yard', 32.05),
    toVal: wy('yard', 29.15),
    material: 'wood',
    steps: 9,
    deckId: 'deck_tavern_2f',
    buildingId: 'bldg_tavern',
  },
  // 海关瞭望楼 1F -> 2F wooden stairs (walking North ascends 1F -> 2F)
  {
    id: 'stair_customs_2f',
    label: '瞭望木梯 · 1F ⇄ 2F',
    x0: wx('harbor', 2.25),
    y0: wy('harbor', 13.1),
    x1: wx('harbor', 3.5),
    y1: wy('harbor', 16.0),
    axis: 'y',
    fromLayer: 0,
    toLayer: 1,
    fromVal: wy('harbor', 16.0),
    toVal: wy('harbor', 13.1),
    material: 'wood',
    steps: 9,
    deckId: 'deck_customs_2f',
    buildingId: 'bldg_customs',
  },
];

// =========================================================================
// 2. FOUR REAL WALK-IN 1F CUTAWAY BUILDINGS (OPEN DOORWAYS, ROOF FADES!)
// =========================================================================
export const CUTAWAY_BUILDINGS: CutawayBuilding[] = [
  // A. 钟影旧书铺 (Old Yard mid gabled shop: open south doorway!)
  {
    id: 'bldg_bookshop',
    name: '钟影旧书铺',
    roofPropIds: ['y_house_mid'],
    x0: wx('yard', 14.0),
    y0: wy('yard', 4.0),
    x1: wx('yard', 18.6),
    y1: wy('yard', 8.0),
    doorLabel: '钟影旧书铺',
    doorwayX: wx('yard', 15.9),
    doorwayY: wy('yard', 8.0),
    floorKind: 'wood',
    rugs: [{ x0: wx('yard', 14.6), y0: wy('yard', 4.9), x1: wx('yard', 17.0), y1: wy('yard', 7.1), tile: 'carpet' }],
    wallLeftColor: '#3a3026',
    wallRightColor: '#2d251d',
    // Open south doorway between x = 15.2..16.7
    walls: [
      { x0: wx('yard', 14.0), y0: wy('yard', 4.0), x1: wx('yard', 18.6), y1: wy('yard', 4.0) },
      { x0: wx('yard', 14.0), y0: wy('yard', 4.0), x1: wx('yard', 14.0), y1: wy('yard', 8.0) },
      { x0: wx('yard', 18.6), y0: wy('yard', 4.0), x1: wx('yard', 18.6), y1: wy('yard', 8.0) },
      { x0: wx('yard', 14.0), y0: wy('yard', 8.0), x1: wx('yard', 15.2), y1: wy('yard', 8.0) },
      { x0: wx('yard', 16.7), y0: wy('yard', 8.0), x1: wx('yard', 18.6), y1: wy('yard', 8.0) },
    ],
    furnishings: [
      { id: 'bs_shelf1', spriteKey: 'prop_cellar_bookshelf', gx: wx('yard', 14.9), gy: wy('yard', 4.6), targetH: 76, blocksMove: true, inspectNote: '书脊间夹着发黄的北线末班电车票根（1941 冬）。' },
      { id: 'bs_shelf2', spriteKey: 'prop_cellar_bookshelf', gx: wx('yard', 16.2), gy: wy('yard', 4.6), targetH: 76, blocksMove: true },
      { id: 'bs_desk', spriteKey: 'prop_detective_desk', gx: wx('yard', 15.1), gy: wy('yard', 6.1), w: 1.0, d: 0.8, targetH: 60, glowColor: '#78d294', glowRadius: 120, blocksMove: true, inspectNote: '绿灯下的借阅簿最后一页被齐根撕去，只剩钢笔压痕。' },
      { id: 'bs_stove', spriteKey: 'prop_wood_stove', gx: wx('yard', 14.6), gy: wy('yard', 7.3), targetH: 58, glowColor: '#f08642', glowRadius: 105, blocksMove: true, inspectNote: '炉膛尚温，边沿散落着半截蜡封信角。' },
    ],
    upperDeckId: 'deck_bookshop_2f',
    stairId: 'stair_bookshop_2f',
  },

  // B. 黑猫酒馆 (Old Yard SE corner pub: open west doorway!)
  {
    id: 'bldg_tavern',
    name: '黑猫酒馆',
    roofPropIds: ['y_shop_tavern'],
    x0: wx('yard', 27.8),
    y0: wy('yard', 28.8),
    x1: wx('yard', 33.0),
    y1: wy('yard', 33.0),
    doorLabel: '黑猫酒馆',
    doorwayX: wx('yard', 27.8),
    doorwayY: wy('yard', 31.0),
    floorKind: 'wood',
    rugs: [{ x0: wx('yard', 28.6), y0: wy('yard', 30.2), x1: wx('yard', 31.0), y1: wy('yard', 32.2), tile: 'carpet' }],
    wallLeftColor: '#423025',
    wallRightColor: '#33241c',
    // Open west doorway between y = 30.2..31.9
    walls: [
      { x0: wx('yard', 27.8), y0: wy('yard', 28.8), x1: wx('yard', 33.0), y1: wy('yard', 28.8) },
      { x0: wx('yard', 27.8), y0: wy('yard', 33.0), x1: wx('yard', 33.0), y1: wy('yard', 33.0) },
      { x0: wx('yard', 33.0), y0: wy('yard', 28.8), x1: wx('yard', 33.0), y1: wy('yard', 33.0) },
      { x0: wx('yard', 27.8), y0: wy('yard', 28.8), x1: wx('yard', 27.8), y1: wy('yard', 30.2) },
      { x0: wx('yard', 27.8), y0: wy('yard', 31.9), x1: wx('yard', 27.8), y1: wy('yard', 33.0) },
    ],
    furnishings: [
      { id: 'tv_bar', spriteKey: 'prop_tavern_bar', gx: wx('yard', 29.7), gy: wy('yard', 29.6), w: 2.0, d: 1.0, targetH: 82, glowColor: '#f5b04f', glowRadius: 145, blocksMove: true, inspectNote: '酒保留下的便签：“深灰大衣的乘客半小时前刚往港口方向走。”' },
      { id: 'tv_stove', spriteKey: 'prop_wood_stove', gx: wx('yard', 28.5), gy: wy('yard', 32.3), targetH: 60, glowColor: '#ef7f3a', glowRadius: 120, blocksMove: true },
      { id: 'tv_table', spriteKey: 'prop_map_table', gx: wx('yard', 30.0), gy: wy('yard', 31.4), w: 1.1, d: 0.9, targetH: 48, blocksMove: true, inspectNote: '桌上留着半杯黑啤酒与一张写着货船舷号的纸巾。' },
      { id: 'tv_gram', spriteKey: 'prop_gramophone_stand', gx: wx('yard', 28.5), gy: wy('yard', 29.5), targetH: 58, blocksMove: true },
    ],
    upperDeckId: 'deck_tavern_2f',
    stairId: 'stair_tavern_2f',
  },

  // C. 守夜人温室亭 (Clocktower Park conservatory: open south glass doorway!)
  {
    id: 'bldg_conservatory',
    name: '守夜人温室亭',
    roofPropIds: ['p_gazebo'],
    x0: wx('park', 33.2),
    y0: wy('park', 29.2),
    x1: wx('park', 37.6),
    y1: wy('park', 33.6),
    doorLabel: '守夜人温室亭',
    doorwayX: wx('park', 35.4),
    doorwayY: wy('park', 33.6),
    floorKind: 'stone',
    rugs: [{ x0: wx('park', 34.0), y0: wy('park', 30.1), x1: wx('park', 36.8), y1: wy('park', 32.8), tile: 'wood' }],
    wallLeftColor: '#2d3b37',
    wallRightColor: '#232e2b',
    // Open south doorway between x = 34.6..36.2
    walls: [
      { x0: wx('park', 33.2), y0: wy('park', 29.2), x1: wx('park', 37.6), y1: wy('park', 29.2) },
      { x0: wx('park', 33.2), y0: wy('park', 29.2), x1: wx('park', 33.2), y1: wy('park', 33.6) },
      { x0: wx('park', 37.6), y0: wy('park', 29.2), x1: wx('park', 37.6), y1: wy('park', 33.6) },
      { x0: wx('park', 33.2), y0: wy('park', 33.6), x1: wx('park', 34.6), y1: wy('park', 33.6) },
      { x0: wx('park', 36.2), y0: wy('park', 33.6), x1: wx('park', 37.6), y1: wy('park', 33.6) },
    ],
    furnishings: [
      { id: 'pk_c1', spriteKey: 'prop_conservatory_bench', gx: wx('park', 34.1), gy: wy('park', 30.0), targetH: 64, blocksMove: true, inspectNote: '湿润的玻璃花棚里培育着夜开白鸢尾，土里混着铁锈。' },
      { id: 'pk_c2', spriteKey: 'prop_conservatory_bench', gx: wx('park', 36.8), gy: wy('park', 30.0), targetH: 64, blocksMove: true },
      { id: 'pk_desk', spriteKey: 'prop_detective_desk', gx: wx('park', 35.4), gy: wy('park', 30.4), w: 1.0, d: 0.8, targetH: 58, glowColor: '#77cb92', glowRadius: 125, blocksMove: true, inspectNote: '巡夜日志：“零点十分，东侧排水铁栅下传出两次闷响。”' },
      { id: 'pk_stove', spriteKey: 'prop_wood_stove', gx: wx('park', 36.9), gy: wy('park', 32.1), targetH: 58, glowColor: '#f08642', glowRadius: 115, blocksMove: true },
    ],
  },

  // D. 海关瞭望楼 (Fogbell Harbor west quay: open east doorway straight onto the pier!)
  {
    id: 'bldg_customs',
    name: '海关瞭望楼',
    roofPropIds: ['h_shop_tavern'],
    x0: wx('harbor', 2.0),
    y0: wy('harbor', 12.8),
    x1: wx('harbor', 6.4),
    y1: wy('harbor', 17.2),
    doorLabel: '海关瞭望楼',
    doorwayX: wx('harbor', 6.4),
    doorwayY: wy('harbor', 15.0),
    floorKind: 'stone',
    rugs: [{ x0: wx('harbor', 3.9), y0: wy('harbor', 14.3), x1: wx('harbor', 5.8), y1: wy('harbor', 16.4), tile: 'grate' }],
    wallLeftColor: '#2c3640',
    wallRightColor: '#222b34',
    // Open east doorway between y = 14.1..15.9
    walls: [
      { x0: wx('harbor', 2.0), y0: wy('harbor', 12.8), x1: wx('harbor', 6.4), y1: wy('harbor', 12.8) },
      { x0: wx('harbor', 2.0), y0: wy('harbor', 17.2), x1: wx('harbor', 6.4), y1: wy('harbor', 17.2) },
      { x0: wx('harbor', 2.0), y0: wy('harbor', 12.8), x1: wx('harbor', 2.0), y1: wy('harbor', 17.2) },
      { x0: wx('harbor', 6.4), y0: wy('harbor', 12.8), x1: wx('harbor', 6.4), y1: wy('harbor', 14.1) },
      { x0: wx('harbor', 6.4), y0: wy('harbor', 15.9), x1: wx('harbor', 6.4), y1: wy('harbor', 17.2) },
    ],
    furnishings: [
      { id: 'hb_vault', spriteKey: 'prop_wine_vault', gx: wx('harbor', 4.6), gy: wy('harbor', 13.5), w: 1.4, d: 1.0, targetH: 82, glowColor: '#e9ad56', glowRadius: 120, blocksMove: true, inspectNote: '铁栅后的查扣箱贴着红封条：申报“玻璃灯罩”，实际异常沉重。' },
      { id: 'hb_desk', spriteKey: 'prop_detective_desk', gx: wx('harbor', 4.9), gy: wy('harbor', 16.2), w: 1.1, d: 0.8, targetH: 58, glowColor: '#76c992', glowRadius: 120, blocksMove: true, inspectNote: '夜航放行单少了一个印章，码头灯号却已提前切换。' },
      { id: 'hb_buoy', spriteKey: 'prop_buoy_lantern', gx: wx('harbor', 2.9), gy: wy('harbor', 16.5), targetH: 50, glowColor: '#f2b85e', glowRadius: 115, blocksMove: true },
    ],
    upperDeckId: 'deck_customs_2f',
    stairId: 'stair_customs_2f',
  },
];

// =========================================================================
// 3. REAL B1 UNDERGROUND & 2F UPPER FLOOR DECKS (SAME WORLD X,Y COORDS!)
// =========================================================================
export const LAYER_DECKS: WalkableDeck[] = [
  // B1 Subterranean Vaulted Cellar — LITERALLY directly underneath Old Yard!
  {
    id: 'deck_yard_b1',
    name: '旧院地库',
    floorBadge: 'B1',
    layer: -1,
    x0: wx('yard', 13.5),
    y0: wy('yard', 18.5),
    x1: wx('yard', 27.5),
    y1: wy('yard', 29.8),
    floorKind: 'stone',
    rugs: [
      { x0: wx('yard', 16.5), y0: wy('yard', 21.5), x1: wx('yard', 22.5), y1: wy('yard', 26.5), tile: 'carpet' },
      { x0: wx('yard', 14.0), y0: wy('yard', 25.0), x1: wx('yard', 17.0), y1: wy('yard', 29.2), tile: 'wood' },
      { x0: wx('yard', 23.0), y0: wy('yard', 19.2), x1: wx('yard', 26.8), y1: wy('yard', 24.0), tile: 'grate' },
    ],
    wallLeftColor: '#2c2927',
    wallRightColor: '#211e1c',
    trimColor: '#8d6e3f',
    stairHole: {
      x0: wx('yard', 23.0),
      y0: wy('yard', 25.0),
      x1: wx('yard', 25.2),
      y1: wy('yard', 28.8),
    },
    stairId: 'stair_yard_b1',
    furnishings: [
      { id: 'b1_vault', spriteKey: 'prop_wine_vault', gx: wx('yard', 15.1), gy: wy('yard', 19.8), w: 1.8, d: 1.4, targetH: 96, glowColor: '#e9ad56', glowRadius: 155, blocksMove: true, inspectNote: '砖窖铁栅内锁着成箱旧案卷与无标酒瓶，锁孔带着新油迹。' },
      { id: 'b1_boiler', spriteKey: 'prop_boiler_tank', gx: wx('yard', 25.6), gy: wy('yard', 20.4), w: 1.6, d: 1.1, targetH: 80, glowColor: '#df8846', glowRadius: 135, blocksMove: true, inspectNote: '铸铁锅炉仍在低声轰鸣，铁管一路穿向上方的钟楼旧院。' },
      { id: 'b1_shelf1', spriteKey: 'prop_cellar_bookshelf', gx: wx('yard', 17.9), gy: wy('yard', 19.4), targetH: 84, blocksMove: true },
      { id: 'b1_shelf2', spriteKey: 'prop_cellar_bookshelf', gx: wx('yard', 19.7), gy: wy('yard', 19.4), targetH: 84, blocksMove: true },
      { id: 'b1_desk', spriteKey: 'prop_detective_desk', gx: wx('yard', 15.5), gy: wy('yard', 26.8), w: 1.3, d: 0.9, targetH: 68, glowColor: '#76ce92', glowRadius: 145, blocksMove: true, inspectNote: '地库暗桌上的煤油灯刚熄不久，旧城下水道拓图压在镇纸下。' },
      { id: 'b1_map', spriteKey: 'prop_map_table', gx: wx('yard', 19.4), gy: wy('yard', 24.0), w: 2.0, d: 1.3, targetH: 56, glowColor: '#f0b65e', glowRadius: 175, blocksMove: true, inspectNote: '桌上红线将旧院地库、钟楼公园铁栅与港口暗舱连成一线。' },
      { id: 'b1_stove', spriteKey: 'prop_wood_stove', gx: wx('yard', 14.6), gy: wy('yard', 23.2), targetH: 68, glowColor: '#f0823e', glowRadius: 145, blocksMove: true },
      { id: 'b1_gram', spriteKey: 'prop_gramophone_stand', gx: wx('yard', 18.2), gy: wy('yard', 28.0), targetH: 62, blocksMove: true },
      { id: 'b1_buoy', spriteKey: 'prop_buoy_lantern', gx: wx('yard', 26.0), gy: wy('yard', 28.2), targetH: 56, glowColor: '#f5be60', glowRadius: 155, blocksMove: true },
    ],
  },

  // 2F 钟影阁楼 — floating +96px directly over bldg_bookshop!
  {
    id: 'deck_bookshop_2f',
    name: '钟影阁楼',
    floorBadge: '2F',
    layer: 1,
    x0: wx('yard', 14.0),
    y0: wy('yard', 4.0),
    x1: wx('yard', 18.6),
    y1: wy('yard', 8.0),
    floorKind: 'wood',
    rugs: [{ x0: wx('yard', 14.7), y0: wy('yard', 4.8), x1: wx('yard', 16.9), y1: wy('yard', 7.2), tile: 'carpet' }],
    wallLeftColor: '#312924',
    wallRightColor: '#251f1c',
    trimColor: '#d0ae6a',
    stairHole: {
      x0: wx('yard', 17.2),
      y0: wy('yard', 4.35),
      x1: wx('yard', 18.45),
      y1: wy('yard', 7.35),
    },
    stairId: 'stair_bookshop_2f',
    buildingId: 'bldg_bookshop',
    furnishings: [
      { id: 'bs2_bed', spriteKey: 'prop_attic_bed', gx: wx('yard', 15.0), gy: wy('yard', 4.8), w: 1.2, d: 1.0, targetH: 72, glowColor: '#f2bd62', glowRadius: 115, blocksMove: true, inspectNote: '床头蜡烛刚刚熄灭，灯油还带着温热的松香。' },
      { id: 'bs2_tele', spriteKey: 'prop_brass_telescope', gx: wx('yard', 16.4), gy: wy('yard', 4.6), targetH: 82, glowColor: '#a6c6de', glowRadius: 110, blocksMove: true, inspectNote: '铜镜俯瞰整座旧院广场与南巷路口——有人在此记录巡警换岗。' },
      { id: 'bs2_map', spriteKey: 'prop_map_table', gx: wx('yard', 15.6), gy: wy('yard', 6.8), w: 1.2, d: 0.9, targetH: 52, blocksMove: true, inspectNote: '摊开的旧城地图用红铅笔圈出脚下地库的砖阶入口。' },
    ],
  },

  // 2F 黑猫客房 — floating +96px directly over bldg_tavern!
  {
    id: 'deck_tavern_2f',
    name: '黑猫客房',
    floorBadge: '2F',
    layer: 1,
    x0: wx('yard', 27.8),
    y0: wy('yard', 28.8),
    x1: wx('yard', 33.0),
    y1: wy('yard', 33.0),
    floorKind: 'wood',
    rugs: [{ x0: wx('yard', 28.5), y0: wy('yard', 29.6), x1: wx('yard', 31.0), y1: wy('yard', 32.1), tile: 'carpet' }],
    wallLeftColor: '#3a2f29',
    wallRightColor: '#2c231f',
    trimColor: '#d0ae6a',
    stairHole: {
      x0: wx('yard', 31.35),
      y0: wy('yard', 29.15),
      x1: wx('yard', 32.65),
      y1: wy('yard', 32.05),
    },
    stairId: 'stair_tavern_2f',
    buildingId: 'bldg_tavern',
    furnishings: [
      { id: 'tv2_bed', spriteKey: 'prop_attic_bed', gx: wx('yard', 28.9), gy: wy('yard', 29.7), w: 1.2, d: 1.0, targetH: 74, glowColor: '#f2be6b', glowRadius: 120, blocksMove: true, inspectNote: '毛毯下藏着一把磨旧的黄铜老钥匙，没有刻号。' },
      { id: 'tv2_desk', spriteKey: 'prop_detective_desk', gx: wx('yard', 30.4), gy: wy('yard', 29.5), w: 1.1, d: 0.9, targetH: 60, glowColor: '#75ce90', glowRadius: 125, blocksMove: true, inspectNote: '住客登记簿夹着一封未寄出的港务明信片。' },
      { id: 'tv2_stove', spriteKey: 'prop_wood_stove', gx: wx('yard', 28.5), gy: wy('yard', 32.1), targetH: 60, glowColor: '#eb803d', glowRadius: 115, blocksMove: true },
    ],
  },

  // 2F 栈桥瞭望台 — floating +96px directly over bldg_customs!
  {
    id: 'deck_customs_2f',
    name: '栈桥瞭望台',
    floorBadge: '2F',
    layer: 1,
    x0: wx('harbor', 2.0),
    y0: wy('harbor', 12.8),
    x1: wx('harbor', 6.4),
    y1: wy('harbor', 17.2),
    floorKind: 'wood',
    rugs: [{ x0: wx('harbor', 3.7), y0: wy('harbor', 13.7), x1: wx('harbor', 5.8), y1: wy('harbor', 16.3), tile: 'carpet' }],
    wallLeftColor: '#263440',
    wallRightColor: '#1e2933',
    trimColor: '#c9a967',
    stairHole: {
      x0: wx('harbor', 2.25),
      y0: wy('harbor', 13.1),
      x1: wx('harbor', 3.5),
      y1: wy('harbor', 16.0),
    },
    stairId: 'stair_customs_2f',
    buildingId: 'bldg_customs',
    furnishings: [
      { id: 'hb2_tele', spriteKey: 'prop_brass_telescope', gx: wx('harbor', 5.4), gy: wy('harbor', 14.0), targetH: 86, glowColor: '#a8cce6', glowRadius: 135, blocksMove: true, inspectNote: '镜筒锁死在雾海货船的舷灯上——每隔十一秒闪烁一次暗码。' },
      { id: 'hb2_map', spriteKey: 'prop_map_table', gx: wx('harbor', 4.6), gy: wy('harbor', 15.8), w: 1.2, d: 0.9, targetH: 52, blocksMove: true, inspectNote: '潮汐表旁注：“凌晨三点退潮，暗舱可通外海。”' },
      { id: 'hb2_buoy', spriteKey: 'prop_buoy_lantern', gx: wx('harbor', 5.7), gy: wy('harbor', 16.5), targetH: 50, glowColor: '#f5be60', glowRadius: 130, blocksMove: true },
    ],
  },
];

// =========================================================================
// 4. FAST SPATIAL QUERIES & CONTINUOUS ELEVATION
// =========================================================================
function pointInRect(gx: number, gy: number, x0: number, y0: number, x1: number, y1: number): boolean {
  return gx >= x0 && gx <= x1 && gy >= y0 && gy <= y1;
}

export function findBuildingAt(gx: number, gy: number, pad = 0): CutawayBuilding | null {
  for (const b of CUTAWAY_BUILDINGS) {
    if (pointInRect(gx, gy, b.x0 - pad, b.y0 - pad, b.x1 + pad, b.y1 + pad)) {
      return b;
    }
  }
  return null;
}

export function findDeckById(id: string): WalkableDeck | null {
  for (const d of LAYER_DECKS) {
    if (d.id === id) return d;
  }
  return null;
}

export function findStairAt(gx: number, gy: number, pad = 0.08): StairRamp | null {
  for (const s of STAIR_RAMPS) {
    if (pointInRect(gx, gy, s.x0 - pad, s.y0 - pad, s.x1 + pad, s.y1 + pad)) {
      return s;
    }
  }
  return null;
}

/** Smooth continuous elevationZ along any stair ramp (zero teleport!) */
export function sampleStairElevation(s: StairRamp, gx: number, gy: number): number {
  const coord = s.axis === 'x' ? gx : gy;
  const rawT = (coord - s.fromVal) / (s.toVal - s.fromVal);
  const t = Math.max(0, Math.min(1, rawT));
  return s.fromLayer + (s.toLayer - s.fromLayer) * t;
}

export function getActiveDeckForLayer(gx: number, gy: number, layer: FloorLayer): WalkableDeck | null {
  if (layer === 0) return null;
  for (const d of LAYER_DECKS) {
    if (d.layer === layer && pointInRect(gx, gy, d.x0 - 0.5, d.y0 - 0.5, d.x1 + 0.5, d.y1 + 0.5)) {
      return d;
    }
  }
  return null;
}

/** Segment-vs-circle distance check for crisp thin interior walls */
function distToSegment(px: number, py: number, s: WallSegment): number {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - s.x0, py - s.y0);
  const t = Math.max(0, Math.min(1, ((px - s.x0) * dx + (py - s.y0) * dy) / lenSq));
  return Math.hypot(px - (s.x0 + dx * t), py - (s.y0 + dy * t));
}

function isFurnishingBlocked(list: LayerFurnishing[], gx: number, gy: number, radius: number): boolean {
  for (const f of list) {
    if (!f.blocksMove) continue;
    const hw = (f.w ?? 0.85) * 0.44 + radius * 0.65;
    const hd = (f.d ?? 0.85) * 0.42 + radius * 0.65;
    if (Math.abs(gx - f.gx) < hw && Math.abs(gy - f.gy) < hd) {
      return true;
    }
  }
  return false;
}

/**
 * Check collision on the player's current floor layer:
 * - layer 0 (1F): thin walls & furnishings inside the 4 walk-in buildings (doorways remain open!)
 * - layer -1 (B1): subterranean vault walls, furnishings, and allowed stair ramp opening
 * - layer +1 (2F): upper deck perimeter railings, furnishings, and allowed stair ramp opening
 */
export function isLayerWalkBlocked(
  gx: number,
  gy: number,
  layer: FloorLayer,
  activeDeck: WalkableDeck | null,
  radius = 0.24
): boolean {
  if (layer === 0) {
    for (const b of CUTAWAY_BUILDINGS) {
      if (!pointInRect(gx, gy, b.x0 - 0.6, b.y0 - 0.6, b.x1 + 0.6, b.y1 + 0.6)) continue;
      for (const wall of b.walls) {
        if (distToSegment(gx, gy, wall) < radius * 0.72) return true;
      }
      if (isFurnishingBlocked(b.furnishings, gx, gy, radius)) return true;
    }
    return false;
  }

  // On B1 or 2F deck: stay inside deck bounds OR inside its connected stair ramp!
  if (!activeDeck) return true;
  const stair = STAIR_RAMPS.find((s) => s.id === activeDeck.stairId);
  if (stair && pointInRect(gx, gy, stair.x0 - 0.08, stair.y0 - 0.08, stair.x1 + 0.08, stair.y1 + 0.08)) {
    return false;
  }
  if (!pointInRect(gx, gy, activeDeck.x0 + radius, activeDeck.y0 + radius, activeDeck.x1 - radius, activeDeck.y1 - radius)) {
    return true;
  }
  // Keep players from walking off the 2F open stair hole unless actually inside the stair ramp
  if (
    activeDeck.layer === 1 &&
    activeDeck.stairHole &&
    pointInRect(gx, gy, activeDeck.stairHole.x0 + 0.05, activeDeck.stairHole.y0 + 0.05, activeDeck.stairHole.x1 - 0.05, activeDeck.stairHole.y1 - 0.05)
  ) {
    return false;
  }
  return isFurnishingBlocked(activeDeck.furnishings, gx, gy, radius);
}

/**
 * Keep exterior NPCs, ambient pedestrians, and patrolling police officers cleanly outside
 * all walk-in 1F cutaway buildings and the open B1 stone stair trench.
 */
export function isExteriorEntityBlocked(gx: number, gy: number, radius = 0.25): boolean {
  for (const b of CUTAWAY_BUILDINGS) {
    if (pointInRect(gx, gy, b.x0 - radius, b.y0 - radius, b.x1 + radius, b.y1 + radius)) {
      return true;
    }
  }
  const b1Stair = STAIR_RAMPS[0]; // stair_yard_b1
  if (b1Stair && pointInRect(gx, gy, b1Stair.x0 - radius, b1Stair.y0 - radius, b1Stair.x1 + radius, b1Stair.y1 + radius)) {
    return true;
  }
  return false;
}

/** Check if player clicked on an inspectable furnishing note on the active layer */
export function findMultiLayerNoteAt(
  gx: number,
  gy: number,
  layer: FloorLayer,
  activeDeck: WalkableDeck | null,
  maxDist = 1.25
): LayerFurnishing | null {
  let pool: LayerFurnishing[] = [];
  if (layer === 0) {
    const b = findBuildingAt(gx, gy, 0.8);
    if (b) pool = b.furnishings;
  } else if (activeDeck) {
    pool = activeDeck.furnishings;
  }
  let best: LayerFurnishing | null = null;
  let bestD = Infinity;
  for (const f of pool) {
    if (!f.inspectNote) continue;
    const d = Math.hypot(gx - f.gx, gy - f.gy);
    if (d <= maxDist && d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

/** Nearest floor label for the compact top-left brass plaque */
export function resolveMultiLayerBadge(
  gx: number,
  gy: number,
  layer: FloorLayer,
  activeDeck: WalkableDeck | null
): { badge: string; title: string | null } {
  if (layer === -1 && activeDeck) return { badge: 'B1', title: activeDeck.name };
  if (layer === 1 && activeDeck) return { badge: '2F', title: activeDeck.name };
  const b = findBuildingAt(gx, gy, 0.15);
  if (b) return { badge: '1F', title: b.name };
  return { badge: '1F', title: null };
}

// =========================================================================
// 5. SEAMLESS WORLD-SPACE ISOMETRIC RENDERERS (TRUE VERTICAL ELEVATION!)
// =========================================================================
function fillIsoRect(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  yOffsetPx = 0
): void {
  const p0 = gridToIso(x0, y0);
  const p1 = gridToIso(x1, y0);
  const p2 = gridToIso(x1, y1);
  const p3 = gridToIso(x0, y1);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y + yOffsetPx);
  ctx.lineTo(p1.x, p1.y + yOffsetPx);
  ctx.lineTo(p2.x, p2.y + yOffsetPx);
  ctx.lineTo(p3.x, p3.y + yOffsetPx);
  ctx.closePath();
}

function drawTiledFloor(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  defaultTile: InteriorFloorKind,
  rugs: Array<{ x0: number; y0: number; x1: number; y1: number; tile: InteriorFloorKind }>,
  yOffsetPx = 0
): void {
  const gxStart = Math.floor(x0);
  const gyStart = Math.floor(y0);
  const gxEnd = Math.ceil(x1);
  const gyEnd = Math.ceil(y1);
  for (let gy = gyStart; gy < gyEnd; gy++) {
    for (let gx = gxStart; gx < gxEnd; gx++) {
      const tx0 = Math.max(x0, gx);
      const ty0 = Math.max(y0, gy);
      const tx1 = Math.min(x1, gx + 1);
      const ty1 = Math.min(y1, gy + 1);
      if (tx1 <= tx0 + 0.01 || ty1 <= ty0 + 0.01) continue;
      let tile: InteriorFloorKind = defaultTile;
      const cx = (tx0 + tx1) * 0.5;
      const cy = (ty0 + ty1) * 0.5;
      for (const r of rugs) {
        if (cx >= r.x0 && cx <= r.x1 && cy >= r.y0 && cy <= r.y1) tile = r.tile;
      }
      const checker = (gx + gy) % 2 === 0;
      ctx.fillStyle =
        tile === 'carpet'
          ? checker ? '#542a26' : '#4a2421'
          : tile === 'stone'
          ? checker ? '#3c4045' : '#35393e'
          : tile === 'grate'
          ? checker ? '#2a3035' : '#24292e'
          : checker ? '#533c29' : '#493524';
      fillIsoRect(ctx, tx0, ty0, tx1, ty1, yOffsetPx);
      ctx.fill();
      ctx.strokeStyle = tile === 'carpet' ? 'rgba(220, 182, 112, 0.16)' : 'rgba(16, 12, 9, 0.34)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }
  }
}

/** Draw real stepped stone/wood staircase treads rising smoothly from `fromLayer` to `toLayer` */
export function drawStairRampVisual(
  ctx: CanvasRenderingContext2D,
  s: StairRamp,
  baseYOffsetPx = 0
): void {
  const stepCount = s.steps;
  for (let i = 0; i < stepCount; i++) {
    const t0 = i / stepCount;
    const t1 = (i + 1) / stepCount;
    const elev = s.fromLayer + (s.toLayer - s.fromLayer) * ((t0 + t1) * 0.5);
    const yOff = baseYOffsetPx - elev * LAYER_HEIGHT_PX;
    const sx0 = s.axis === 'x' ? s.fromVal + (s.toVal - s.fromVal) * t0 : s.x0;
    const sx1 = s.axis === 'x' ? s.fromVal + (s.toVal - s.fromVal) * t1 : s.x1;
    const sy0 = s.axis === 'y' ? s.fromVal + (s.toVal - s.fromVal) * t0 : s.y0;
    const sy1 = s.axis === 'y' ? s.fromVal + (s.toVal - s.fromVal) * t1 : s.y1;

    const shade = i % 2 === 0 ? 1 : 0.88;
    ctx.fillStyle =
      s.material === 'stone'
        ? shade > 0.95 ? '#595550' : '#4b4844'
        : shade > 0.95 ? '#6d4e33' : '#5e422b';
    fillIsoRect(ctx, sx0, sy0, sx1, sy1, yOff);
    ctx.fill();
    ctx.strokeStyle = s.material === 'stone' ? 'rgba(220, 198, 152, 0.32)' : 'rgba(232, 196, 128, 0.36)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Vertical riser lip for authentic step thickness
    const a = gridToIso(Math.min(sx0, sx1), Math.max(sy0, sy1));
    const b = gridToIso(Math.max(sx0, sx1), Math.max(sy0, sy1));
    ctx.fillStyle = s.material === 'stone' ? '#2c2927' : '#332418';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + yOff);
    ctx.lineTo(b.x, b.y + yOff);
    ctx.lineTo(b.x, b.y + yOff + 10);
    ctx.lineTo(a.x, a.y + yOff + 10);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFurnishingList(
  ctx: CanvasRenderingContext2D,
  items: LayerFurnishing[],
  yOffsetPx: number,
  nowMs: number,
  extraDraw?: { depth: number; draw: (c: CanvasRenderingContext2D) => void }
): void {
  // Soft warm ambient light pools
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of items) {
    if (!f.glowColor || !f.glowRadius) continue;
    const fp = gridToIso(f.gx, f.gy);
    const pulse = 0.92 + Math.sin(nowMs * 0.005 + f.gx * 2.1) * 0.08;
    const g = ctx.createRadialGradient(
      fp.x,
      fp.y + yOffsetPx - 16,
      5,
      fp.x,
      fp.y + yOffsetPx - 16,
      f.glowRadius * pulse
    );
    g.addColorStop(0, `${f.glowColor}50`);
    g.addColorStop(0.5, `${f.glowColor}20`);
    g.addColorStop(1, `${f.glowColor}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fp.x, fp.y + yOffsetPx - 16, f.glowRadius * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const queue: Array<{ depth: number; draw: (c: CanvasRenderingContext2D) => void }> = [];
  for (const f of items) {
    queue.push({
      depth: f.gx + f.gy,
      draw: (c) => {
        const sp = getIsoSprite(f.spriteKey);
        const p = gridToIso(f.gx, f.gy);
        c.fillStyle = 'rgba(8, 7, 6, 0.42)';
        c.beginPath();
        c.ellipse(p.x, p.y + yOffsetPx + 3, (f.w ?? 0.9) * 24, (f.d ?? 0.9) * 10, 0, 0, Math.PI * 2);
        c.fill();
        if (sp) {
          const scale = f.targetH / (sp.refHeight ?? sp.height);
          const dw = sp.width * scale;
          const dh = sp.height * scale;
          c.save();
          c.translate(p.x, p.y + yOffsetPx + 8);
          if (f.flipX) c.scale(-1, 1);
          c.drawImage(sp.canvas, -dw * 0.5, -dh, dw, dh);
          c.restore();
        }
      },
    });
  }
  if (extraDraw) queue.push(extraDraw);
  queue.sort((a, b) => a.depth - b.depth);
  for (const q of queue) q.draw(ctx);
}

/**
 * Recessed open stone stairwell visible right on the 1F Old Yard street —
 * glowing warmly from the B1 underground cellar directly below!
 */
export function drawStairTrenchOpeningOn1F(
  ctx: CanvasRenderingContext2D,
  nowMs: number
): void {
  const s = STAIR_RAMPS[0]; // stair_yard_b1
  const pulse = 0.78 + Math.sin(nowMs * 0.004) * 0.22;

  ctx.save();
  // Dark excavated subterranean well opening directly below street cobbles
  ctx.fillStyle = '#0d0b0a';
  fillIsoRect(ctx, s.x0, s.y0, s.x1, s.y1, 0);
  ctx.fill();

  // Warm lantern glow rising out of the B1 vault!
  const mid = gridToIso((s.x0 + s.x1) * 0.5, s.y1 - 0.8);
  const g = ctx.createRadialGradient(mid.x, mid.y, 4, mid.x, mid.y, 68);
  g.addColorStop(0, `rgba(244, 178, 78, ${(0.58 * pulse).toFixed(2)})`);
  g.addColorStop(1, 'rgba(244, 178, 78, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(mid.x, mid.y, 68, 0, Math.PI * 2);
  ctx.fill();

  // Visible descending stone treads sinking right into the ground!
  const visSteps = 6;
  for (let i = 0; i < visSteps; i++) {
    const t0 = i / visSteps;
    const t1 = (i + 1) / visSteps;
    const sy0 = s.fromVal + (s.toVal - s.fromVal) * t0;
    const sy1 = s.fromVal + (s.toVal - s.fromVal) * t1;
    const drop = i * 9;
    ctx.fillStyle = i % 2 === 0 ? `rgba(116, 102, 84, ${(0.92 - i * 0.1).toFixed(2)})` : `rgba(92, 82, 68, ${(0.9 - i * 0.1).toFixed(2)})`;
    fillIsoRect(ctx, s.x0 + 0.08, sy0, s.x1 - 0.08, sy1, drop);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 198, 134, 0.32)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Carved stone curb rim framing the open trench
  ctx.strokeStyle = '#c8a66a';
  ctx.lineWidth = 2.1;
  fillIsoRect(ctx, s.x0, s.y0, s.x1, s.y1, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a real walk-in 1F cutaway building's interior floor, walls, stairs & furnishings
 * directly on the live world canvas beneath its smoothly fading roof!
 */
export function drawBuildingInteriorFloor(
  ctx: CanvasRenderingContext2D,
  b: CutawayBuilding,
  revealAlpha: number,
  nowMs: number
): void {
  if (revealAlpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = revealAlpha;

  drawTiledFloor(ctx, b.x0, b.y0, b.x1, b.y1, b.floorKind, b.rugs, 0);

  // Subtle back-wall dado framing the cutaway room
  const wallH = 66;
  const p00 = gridToIso(b.x0, b.y0);
  const p0H = gridToIso(b.x0, b.y1);
  const pW0 = gridToIso(b.x1, b.y0);

  ctx.fillStyle = b.wallLeftColor;
  ctx.strokeStyle = '#14110e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - wallH);
  ctx.lineTo(p0H.x, p0H.y - wallH);
  ctx.lineTo(p0H.x, p0H.y);
  ctx.lineTo(p00.x, p00.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = b.wallRightColor;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - wallH);
  ctx.lineTo(pW0.x, pW0.y - wallH);
  ctx.lineTo(pW0.x, pW0.y);
  ctx.lineTo(p00.x, p00.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm brass dado stripe
  ctx.strokeStyle = 'rgba(218, 182, 114, 0.34)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - 26);
  ctx.lineTo(p0H.x, p0H.y - 26);
  ctx.moveTo(p00.x, p00.y - 26);
  ctx.lineTo(pW0.x, pW0.y - 26);
  ctx.stroke();

  if (b.stairId) {
    const s = STAIR_RAMPS.find((st) => st.id === b.stairId);
    if (s) drawStairRampVisual(ctx, s, 0);
  }

  drawFurnishingList(ctx, b.furnishings, 0, nowMs);

  // Crisp glowing threshold stripe marking the open walk-in doorway
  const dp = gridToIso(b.doorwayX, b.doorwayY);
  const pulse = 0.65 + Math.sin(nowMs * 0.004) * 0.35;
  ctx.strokeStyle = `rgba(244, 206, 124, ${(0.72 * pulse).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(dp.x, dp.y, 18, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the REAL B1 underground subterranean deck directly underneath Old Yard!
 * Includes cross-hatched earth cutaway walls extending upward to the 1F cobblestone street rim.
 */
export function drawSubterraneanDeck(
  ctx: CanvasRenderingContext2D,
  deck: WalkableDeck,
  revealAlpha: number,
  nowMs: number,
  drawPlayerOnDeck?: (c: CanvasRenderingContext2D) => void,
  playerDepth = 0
): void {
  if (revealAlpha <= 0.01) return;
  const yOff = LAYER_HEIGHT_PX; // Sunk +96px down below 1F ground plane!
  ctx.save();
  ctx.globalAlpha = revealAlpha;

  // Cross-section excavated earth/brick walls rising up to meet the 1F street surface
  const p00 = gridToIso(deck.x0, deck.y0);
  const p0H = gridToIso(deck.x0, deck.y1);
  const pW0 = gridToIso(deck.x1, deck.y0);
  const pWH = gridToIso(deck.x1, deck.y1);

  // Back-left subterranean brick wall
  ctx.fillStyle = deck.wallLeftColor;
  ctx.strokeStyle = '#14110f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y);
  ctx.lineTo(p0H.x, p0H.y);
  ctx.lineTo(p0H.x, p0H.y + yOff);
  ctx.lineTo(p00.x, p00.y + yOff);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Back-right subterranean brick wall
  ctx.fillStyle = deck.wallRightColor;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y);
  ctx.lineTo(pW0.x, pW0.y);
  ctx.lineTo(pW0.x, pW0.y + yOff);
  ctx.lineTo(p00.x, p00.y + yOff);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cutaway earth rim along street edge (gives unmistakable "below ground" architectural cross-section!)
  ctx.strokeStyle = deck.trimColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(p0H.x, p0H.y);
  ctx.lineTo(p00.x, p00.y);
  ctx.lineTo(pW0.x, pW0.y);
  ctx.lineTo(pWH.x, pWH.y);
  ctx.lineTo(p0H.x, p0H.y);
  ctx.stroke();

  // Vaulted cellar stone/carpet/grate floor tiles
  drawTiledFloor(ctx, deck.x0, deck.y0, deck.x1, deck.y1, deck.floorKind, deck.rugs, yOff);

  // Continuous stone stair ramp climbing straight back up to 1F Old Yard!
  const stair = STAIR_RAMPS.find((s) => s.id === deck.stairId);
  if (stair) {
    drawStairRampVisual(ctx, stair, 0);
  }

  // Depth-sorted B1 furnishings + live detective sprite
  drawFurnishingList(
    ctx,
    deck.furnishings,
    yOff,
    nowMs,
    drawPlayerOnDeck ? { depth: playerDepth, draw: drawPlayerOnDeck } : undefined
  );

  // Subtle brass floor rim around bottom cutaway edge
  ctx.strokeStyle = 'rgba(208, 174, 106, 0.28)';
  ctx.lineWidth = 1.6;
  fillIsoRect(ctx, deck.x0, deck.y0, deck.x1, deck.y1, yOff);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a REAL 2F upper floor deck physically floating +96px above its 1F building & the live rainy street!
 */
export function drawUpperDeckLayer(
  ctx: CanvasRenderingContext2D,
  deck: WalkableDeck,
  revealAlpha: number,
  nowMs: number,
  drawPlayerOnDeck?: (c: CanvasRenderingContext2D) => void,
  playerDepth = 0
): void {
  if (revealAlpha <= 0.01) return;
  const yOff = -LAYER_HEIGHT_PX; // Lifted -96px upward in true isometric altitude!
  ctx.save();
  ctx.globalAlpha = revealAlpha;

  // Cast soft drop shadow onto the 1F room & street right underneath
  ctx.fillStyle = 'rgba(8, 7, 6, 0.38)';
  fillIsoRect(ctx, deck.x0 + 0.15, deck.y0 + 0.15, deck.x1 + 0.15, deck.y1 + 0.15, 0);
  ctx.fill();

  // Architectural floor-slab drop thickness (gives genuine 2nd-story mass!)
  const slabH = 18;
  const p0H = gridToIso(deck.x0, deck.y1);
  const pW0 = gridToIso(deck.x1, deck.y0);
  const pWH = gridToIso(deck.x1, deck.y1);
  ctx.fillStyle = '#201914';
  ctx.beginPath();
  ctx.moveTo(p0H.x, p0H.y + yOff);
  ctx.lineTo(pWH.x, pWH.y + yOff);
  ctx.lineTo(pWH.x, pWH.y + yOff + slabH);
  ctx.lineTo(p0H.x, p0H.y + yOff + slabH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16110e';
  ctx.beginPath();
  ctx.moveTo(pW0.x, pW0.y + yOff);
  ctx.lineTo(pWH.x, pWH.y + yOff);
  ctx.lineTo(pWH.x, pWH.y + yOff + slabH);
  ctx.lineTo(pW0.x, pW0.y + yOff + slabH);
  ctx.closePath();
  ctx.fill();

  // Low back attic/balcony walls
  const p00 = gridToIso(deck.x0, deck.y0);
  const wallH = 44;
  ctx.fillStyle = deck.wallLeftColor;
  ctx.strokeStyle = '#14110e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y + yOff - wallH);
  ctx.lineTo(p0H.x, p0H.y + yOff - wallH);
  ctx.lineTo(p0H.x, p0H.y + yOff);
  ctx.lineTo(p00.x, p00.y + yOff);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = deck.wallRightColor;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y + yOff - wallH);
  ctx.lineTo(pW0.x, pW0.y + yOff - wallH);
  ctx.lineTo(pW0.x, pW0.y + yOff);
  ctx.lineTo(p00.x, p00.y + yOff);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper timber floor planks & carpets
  drawTiledFloor(ctx, deck.x0, deck.y0, deck.x1, deck.y1, deck.floorKind, deck.rugs, yOff);

  // Open stair cutout looking straight down into 1F below!
  if (deck.stairHole) {
    ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
    fillIsoRect(ctx, deck.stairHole.x0, deck.stairHole.y0, deck.stairHole.x1, deck.stairHole.y1, yOff);
    ctx.fill();
    ctx.strokeStyle = deck.trimColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const stair = STAIR_RAMPS.find((s) => s.id === deck.stairId);
    if (stair) drawStairRampVisual(ctx, stair, 0);
  }

  // Depth-sorted 2F furnishings + detective
  drawFurnishingList(
    ctx,
    deck.furnishings,
    yOff,
    nowMs,
    drawPlayerOnDeck ? { depth: playerDepth, draw: drawPlayerOnDeck } : undefined
  );

  // Wrought-iron brass railing framing the live street overlook
  ctx.strokeStyle = deck.trimColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p0H.x, p0H.y + yOff - 16);
  ctx.lineTo(pWH.x, pWH.y + yOff - 16);
  ctx.lineTo(pW0.x, pW0.y + yOff - 16);
  ctx.stroke();

  ctx.restore();
}
