/**
 * Multi-Layer World & Enterable Interior Spaces System
 * - Ground (1F) ↔ Basement (B1) real floor separation (Cellar lives underground with bulkhead stairs!)
 * - Enterable 1F ↔ 2F two-story interiors across Old Yard, Park, and Harbor
 * - Pure Canvas 2D 1940s European woodcut isometric room renderer reusing existing processed atlases
 */

import { gridToIso, isoToGrid, type GridPoint } from './pathfinding';
import { DISTRICT_ORIGINS } from './districtMaps';
import { getIsoSprite, getRiggedCharacter, type IsoSpriteKey } from './isoSprites';
import { drawRiggedCharacter } from './spriteAnimator';

export type FloorLevel = 'basement' | 'ground' | 'upper';

export type InteriorRoomId =
  | 'yard_bookshop_1f'
  | 'yard_bookshop_2f'
  | 'yard_tavern_1f'
  | 'yard_tavern_2f'
  | 'park_conservatory_1f'
  | 'harbor_customs_1f'
  | 'harbor_customs_2f';

export type InteriorFloorTile = 'wood' | 'stone' | 'carpet' | 'grate';

export interface InteriorFurnishing {
  id: string;
  spriteKey: IsoSpriteKey;
  gx: number;
  gy: number;
  w?: number;
  d?: number;
  targetH: number;
  flipX?: boolean;
  label?: string;
  /** Optional click/inspect flavor note shown as a diegetic woodcut caption */
  inspectNote?: string;
  /** Warm light glow emitted around this object (e.g. desk lamp, stove, candle bed) */
  glowColor?: string;
  glowRadius?: number;
  blocksMove?: boolean;
}

export interface InteriorPortal {
  id: string;
  gx: number;
  gy: number;
  label: string;
  targetKind: 'room' | 'world';
  targetRoomId?: InteriorRoomId;
  targetSpawn?: GridPoint;
  worldTarget?: GridPoint;
  floorHint: FloorLevel;
}

export interface InteriorRoomDef {
  id: InteriorRoomId;
  title: string;
  floorBadge: string;
  floorLevel: FloorLevel;
  width: number;
  height: number;
  defaultFloor: InteriorFloorTile;
  rugs: Array<{ x0: number; y0: number; x1: number; y1: number; tile: InteriorFloorTile }>;
  wallTopColor: string;
  wallLeftColor: string;
  wallRightColor: string;
  ambientDarkness: number;
  windowCount: number;
  spawn: GridPoint;
  furnishings: InteriorFurnishing[];
  portals: InteriorPortal[];
}

export interface WorldDoorway {
  id: string;
  /** World grid coordinate of the glowing doorway threshold */
  gx: number;
  gy: number;
  label: string;
  subtitle: string;
  floorBadge: string;
  targetKind: 'room' | 'world';
  targetRoomId?: InteriorRoomId;
  worldTarget?: GridPoint;
  targetFloorLevel: FloorLevel;
  triggerRadius: number;
}

function wp(mapId: 'yard' | 'cellar' | 'park' | 'harbor', lx: number, ly: number): GridPoint {
  const o = DISTRICT_ORIGINS[mapId];
  return { x: o.x + lx, y: o.y + ly };
}

function wDoor(mapId: 'yard' | 'cellar' | 'park' | 'harbor', lx: number, ly: number): { gx: number; gy: number } {
  const o = DISTRICT_ORIGINS[mapId];
  return { gx: o.x + lx, gy: o.y + ly };
}

/**
 * World-space enterable doorways and stairwell links:
 * - Old Yard ↔ B1 Cellar (real subterranean basement transition!)
 * - Old Yard: 钟影旧书铺 (1F ↔ 2F attic)
 * - Old Yard: 黑猫酒馆 (1F ↔ 2F inn room)
 * - Park: 守夜人温室亭 (1F glass conservatory)
 * - Harbor: 海关瞭望楼 (1F ↔ 2F lookout)
 */
export const WORLD_DOORWAYS: WorldDoorway[] = [
  {
    id: 'door_yard_to_cellar_b1',
    ...wDoor('yard', 26.5, 27.9),
    label: '地库石阶',
    subtitle: '向下进入地下层 B1 · 无名者地库',
    floorBadge: '↓ B1',
    targetKind: 'world',
    worldTarget: wp('cellar', 13, 8.2),
    targetFloorLevel: 'basement',
    triggerRadius: 2.35,
  },
  {
    id: 'door_cellar_to_yard_1f',
    ...wDoor('cellar', 13.0, 6.4),
    label: '返回地面',
    subtitle: '沿木石阶梯上至 1F · 旧院',
    floorBadge: '↑ 1F',
    targetKind: 'world',
    worldTarget: wp('yard', 26.5, 28.8),
    targetFloorLevel: 'ground',
    triggerRadius: 2.4,
  },
  {
    id: 'door_yard_bookshop',
    ...wDoor('yard', 16.5, 7.6),
    label: '钟影旧书铺',
    subtitle: '进入室内 · 含 2F 阁楼密室',
    floorBadge: '1F / 2F',
    targetKind: 'room',
    targetRoomId: 'yard_bookshop_1f',
    targetFloorLevel: 'ground',
    triggerRadius: 2.35,
  },
  {
    id: 'door_yard_tavern',
    ...wDoor('yard', 29.0, 32.8),
    label: '黑猫酒馆',
    subtitle: '进入室内 · 含 2F 旅馆客房',
    floorBadge: '1F / 2F',
    targetKind: 'room',
    targetRoomId: 'yard_tavern_1f',
    targetFloorLevel: 'ground',
    triggerRadius: 2.45,
  },
  {
    id: 'door_park_conservatory',
    ...wDoor('park', 35.0, 33.4),
    label: '守夜人温室亭',
    subtitle: '进入室内 · 玻璃花棚与值班案',
    floorBadge: '1F',
    targetKind: 'room',
    targetRoomId: 'park_conservatory_1f',
    targetFloorLevel: 'ground',
    triggerRadius: 2.5,
  },
  {
    id: 'door_harbor_customs',
    ...wDoor('harbor', 4.5, 17.6),
    label: '海关瞭望楼',
    subtitle: '进入室内 · 含 2F 栈桥瞭望台',
    floorBadge: '1F / 2F',
    targetKind: 'room',
    targetRoomId: 'harbor_customs_1f',
    targetFloorLevel: 'ground',
    triggerRadius: 2.55,
  },
];

export const INTERIOR_ROOMS: Record<InteriorRoomId, InteriorRoomDef> = {
  // ---------------- 1. 钟影旧书铺 (1F ↔ 2F) ----------------
  yard_bookshop_1f: {
    id: 'yard_bookshop_1f',
    title: '钟影旧书铺 · 书肆大厅',
    floorBadge: '1F',
    floorLevel: 'ground',
    width: 10,
    height: 8,
    defaultFloor: 'wood',
    rugs: [{ x0: 2, y0: 2, x1: 7, y1: 5, tile: 'carpet' }],
    wallTopColor: '#231e19',
    wallLeftColor: '#3a3027',
    wallRightColor: '#2f2720',
    ambientDarkness: 0.22,
    windowCount: 2,
    spawn: { x: 4.5, y: 6.2 },
    furnishings: [
      { id: 'bs1_shelf1', spriteKey: 'prop_cellar_bookshelf', gx: 1.4, gy: 1.1, targetH: 96, blocksMove: true, inspectNote: '书脊间夹着一张发黄的电车票根：北线末班车，1941 年冬。' },
      { id: 'bs1_shelf2', spriteKey: 'prop_cellar_bookshelf', gx: 3.1, gy: 1.1, targetH: 96, blocksMove: true },
      { id: 'bs1_shelf3', spriteKey: 'prop_cellar_bookshelf', gx: 4.8, gy: 1.1, targetH: 96, blocksMove: true },
      { id: 'bs1_desk', spriteKey: 'prop_detective_desk', gx: 2.6, gy: 3.6, w: 1.4, d: 1, targetH: 76, glowColor: '#78d294', glowRadius: 150, blocksMove: true, inspectNote: '绿色银行家灯下的借阅簿最后一页被齐根撕去，只剩模糊钢笔压痕。' },
      { id: 'bs1_stove', spriteKey: 'prop_wood_stove', gx: 1.3, gy: 5.5, targetH: 78, glowColor: '#f08642', glowRadius: 145, blocksMove: true, inspectNote: '炉火尚温，炉膛边散落着半截尚未烧尽的蜡封信角。' },
      { id: 'bs1_gram', spriteKey: 'prop_gramophone_stand', gx: 7.4, gy: 5.4, targetH: 72, blocksMove: true, inspectNote: '铜喇叭里积着薄灰，唱针仍停在第三轨小夜曲的尾音。' },
      { id: 'bs1_stairs', spriteKey: 'prop_wooden_stairs', gx: 8.1, gy: 1.6, w: 1.6, d: 2, targetH: 132, label: '上至 · 2F 阁楼密室', blocksMove: true },
    ],
    portals: [
      {
        id: 'bs1_up',
        gx: 7.5,
        gy: 2.4,
        label: '上至 · 2F 阁楼密室',
        targetKind: 'room',
        targetRoomId: 'yard_bookshop_2f',
        targetSpawn: { x: 6.8, y: 2.9 },
        floorHint: 'upper',
      },
      {
        id: 'bs1_out',
        gx: 4.5,
        gy: 7.1,
        label: '出门 · 返回 1F 旧院',
        targetKind: 'world',
        worldTarget: wp('yard', 16.5, 8.6),
        floorHint: 'ground',
      },
    ],
  },

  yard_bookshop_2f: {
    id: 'yard_bookshop_2f',
    title: '钟影旧书铺 · 阁楼密室',
    floorBadge: '2F',
    floorLevel: 'upper',
    width: 9,
    height: 7,
    defaultFloor: 'wood',
    rugs: [{ x0: 2, y0: 2, x1: 6, y1: 4, tile: 'carpet' }],
    wallTopColor: '#1d1c22',
    wallLeftColor: '#322b26',
    wallRightColor: '#272220',
    ambientDarkness: 0.28,
    windowCount: 2,
    spawn: { x: 6.6, y: 2.8 },
    furnishings: [
      { id: 'bs2_bed', spriteKey: 'prop_attic_bed', gx: 1.8, gy: 1.7, w: 1.5, d: 1.2, targetH: 88, glowColor: '#f2bd62', glowRadius: 120, blocksMove: true, inspectNote: '床头蜡烛刚刚熄灭，灯油还带着温热的松香。' },
      { id: 'bs2_tele', spriteKey: 'prop_brass_telescope', gx: 3.6, gy: 1.4, targetH: 100, glowColor: '#a6c6de', glowRadius: 110, blocksMove: true, inspectNote: '铜镜正对着雾钟广场与南巷路口——有人每晚都在此记录巡警换岗。' },
      { id: 'bs2_table', spriteKey: 'prop_map_table', gx: 3.8, gy: 3.7, w: 1.6, d: 1.1, targetH: 64, blocksMove: true, inspectNote: '摊开的旧城地图用红铅笔圈出三处井盖与地库暗道。' },
      { id: 'bs2_shelf', spriteKey: 'prop_cellar_bookshelf', gx: 1.2, gy: 4.5, targetH: 90, blocksMove: true },
      { id: 'bs2_stairs', spriteKey: 'prop_wooden_stairs', gx: 7.4, gy: 1.8, w: 1.4, d: 1.8, targetH: 124, flipX: true, label: '下至 · 1F 书肆大厅', blocksMove: true },
    ],
    portals: [
      {
        id: 'bs2_down',
        gx: 6.8,
        gy: 2.4,
        label: '下至 · 1F 书肆大厅',
        targetKind: 'room',
        targetRoomId: 'yard_bookshop_1f',
        targetSpawn: { x: 7.2, y: 2.9 },
        floorHint: 'ground',
      },
    ],
  },

  // ---------------- 2. 黑猫酒馆 (1F ↔ 2F) ----------------
  yard_tavern_1f: {
    id: 'yard_tavern_1f',
    title: '黑猫酒馆 · 橡木大厅',
    floorBadge: '1F',
    floorLevel: 'ground',
    width: 11,
    height: 8,
    defaultFloor: 'wood',
    rugs: [{ x0: 3, y0: 4, x1: 7, y1: 6, tile: 'carpet' }],
    wallTopColor: '#251b15',
    wallLeftColor: '#423025',
    wallRightColor: '#36261d',
    ambientDarkness: 0.16,
    windowCount: 2,
    spawn: { x: 5.0, y: 6.5 },
    furnishings: [
      { id: 'tv1_bar', spriteKey: 'prop_tavern_bar', gx: 3.1, gy: 1.8, w: 2.6, d: 1.4, targetH: 108, glowColor: '#f5b04f', glowRadius: 175, blocksMove: true, inspectNote: '酒保留下的便签：“穿深灰大衣的乘客半小时前刚往港口方向走了。”' },
      { id: 'tv1_cask', spriteKey: 'prop_cask_rack', gx: 1.3, gy: 1.5, targetH: 82, blocksMove: true },
      { id: 'tv1_stove', spriteKey: 'prop_wood_stove', gx: 1.3, gy: 5.2, targetH: 80, glowColor: '#ef7f3a', glowRadius: 155, blocksMove: true },
      { id: 'tv1_gram', spriteKey: 'prop_gramophone_stand', gx: 6.8, gy: 1.6, targetH: 74, blocksMove: true },
      { id: 'tv1_table', spriteKey: 'prop_map_table', gx: 6.3, gy: 4.5, w: 1.4, d: 1, targetH: 60, blocksMove: true, inspectNote: '桌面留着半杯黑啤酒与一张写着货船舷号的数字纸巾。' },
      { id: 'tv1_stairs', spriteKey: 'prop_wooden_stairs', gx: 9.0, gy: 1.6, w: 1.6, d: 2, targetH: 132, label: '上至 · 2F 旅馆客房', blocksMove: true },
    ],
    portals: [
      {
        id: 'tv1_up',
        gx: 8.3,
        gy: 2.4,
        label: '上至 · 2F 旅馆客房',
        targetKind: 'room',
        targetRoomId: 'yard_tavern_2f',
        targetSpawn: { x: 6.8, y: 2.9 },
        floorHint: 'upper',
      },
      {
        id: 'tv1_out',
        gx: 5.0,
        gy: 7.2,
        label: '出门 · 返回 1F 旧院酒馆街角',
        targetKind: 'world',
        worldTarget: wp('yard', 27.2, 32.8),
        floorHint: 'ground',
      },
    ],
  },

  yard_tavern_2f: {
    id: 'yard_tavern_2f',
    title: '黑猫酒馆 · 2F 旅馆客房',
    floorBadge: '2F',
    floorLevel: 'upper',
    width: 9,
    height: 7,
    defaultFloor: 'wood',
    rugs: [{ x0: 2, y0: 2, x1: 6, y1: 5, tile: 'carpet' }],
    wallTopColor: '#211b19',
    wallLeftColor: '#3b302a',
    wallRightColor: '#2e2521',
    ambientDarkness: 0.22,
    windowCount: 2,
    spawn: { x: 6.6, y: 2.9 },
    furnishings: [
      { id: 'tv2_bed', spriteKey: 'prop_attic_bed', gx: 2.0, gy: 1.9, w: 1.5, d: 1.2, targetH: 90, glowColor: '#f2be6b', glowRadius: 135, blocksMove: true, inspectNote: '叠得整齐的毛毯下藏着一把磨旧的黄铜老钥匙，没有刻号。' },
      { id: 'tv2_desk', spriteKey: 'prop_detective_desk', gx: 4.5, gy: 1.6, w: 1.3, d: 1, targetH: 76, glowColor: '#75ce90', glowRadius: 140, blocksMove: true, inspectNote: '住客登记簿里夹着一封未寄出的港务明信片。' },
      { id: 'tv2_stove', spriteKey: 'prop_wood_stove', gx: 1.4, gy: 4.6, targetH: 76, glowColor: '#eb803d', glowRadius: 130, blocksMove: true },
      { id: 'tv2_stairs', spriteKey: 'prop_wooden_stairs', gx: 7.4, gy: 1.8, w: 1.4, d: 1.8, targetH: 124, flipX: true, label: '下至 · 1F 橡木大厅', blocksMove: true },
    ],
    portals: [
      {
        id: 'tv2_down',
        gx: 6.8,
        gy: 2.4,
        label: '下至 · 1F 橡木大厅',
        targetKind: 'room',
        targetRoomId: 'yard_tavern_1f',
        targetSpawn: { x: 8.1, y: 3.1 },
        floorHint: 'ground',
      },
    ],
  },

  // ---------------- 3. 公园 · 守夜人温室亭 (1F) ----------------
  park_conservatory_1f: {
    id: 'park_conservatory_1f',
    title: '钟楼公园 · 守夜人温室亭',
    floorBadge: '1F',
    floorLevel: 'ground',
    width: 9,
    height: 7,
    defaultFloor: 'stone',
    rugs: [{ x0: 2, y0: 2, x1: 6, y1: 5, tile: 'wood' }],
    wallTopColor: '#192221',
    wallLeftColor: '#2d3b37',
    wallRightColor: '#24302d',
    ambientDarkness: 0.2,
    windowCount: 3,
    spawn: { x: 4.5, y: 5.8 },
    furnishings: [
      { id: 'pk_flower1', spriteKey: 'prop_conservatory_bench', gx: 1.6, gy: 1.5, targetH: 82, blocksMove: true, inspectNote: '湿润的玻璃花棚里培育着夜开的白色鸢尾，泥土里混着新鲜铁锈。' },
      { id: 'pk_flower2', spriteKey: 'prop_conservatory_bench', gx: 6.7, gy: 1.5, targetH: 82, blocksMove: true },
      { id: 'pk_flower3', spriteKey: 'prop_conservatory_bench', gx: 1.5, gy: 4.3, targetH: 78, blocksMove: true },
      { id: 'pk_desk', spriteKey: 'prop_detective_desk', gx: 4.4, gy: 1.8, w: 1.3, d: 1, targetH: 76, glowColor: '#77cb92', glowRadius: 155, blocksMove: true, inspectNote: '巡夜日志：“午夜零点十分，东侧排水铁栅下传出两次闷响。”' },
      { id: 'pk_stove', spriteKey: 'prop_wood_stove', gx: 7.0, gy: 4.2, targetH: 78, glowColor: '#f08642', glowRadius: 145, blocksMove: true },
    ],
    portals: [
      {
        id: 'pk_out',
        gx: 4.5,
        gy: 6.3,
        label: '出门 · 返回 1F 钟楼公园',
        targetKind: 'world',
        worldTarget: wp('park', 35.0, 34.4),
        floorHint: 'ground',
      },
    ],
  },

  // ---------------- 4. 港口 · 海关瞭望楼 (1F ↔ 2F) ----------------
  harbor_customs_1f: {
    id: 'harbor_customs_1f',
    title: '雾海港口 · 海关货运值班室',
    floorBadge: '1F',
    floorLevel: 'ground',
    width: 10,
    height: 8,
    defaultFloor: 'stone',
    rugs: [{ x0: 4, y0: 4, x1: 7, y1: 6, tile: 'grate' }],
    wallTopColor: '#1a2026',
    wallLeftColor: '#2c3640',
    wallRightColor: '#232b34',
    ambientDarkness: 0.24,
    windowCount: 2,
    spawn: { x: 4.8, y: 6.4 },
    furnishings: [
      { id: 'hb1_vault', spriteKey: 'prop_wine_vault', gx: 1.8, gy: 1.7, w: 1.8, d: 1.5, targetH: 106, glowColor: '#e9ad56', glowRadius: 140, blocksMove: true, inspectNote: '铁栅后的查扣箱贴着红色封条：申报品名“玻璃灯罩”，实际分量沉得异常。' },
      { id: 'hb1_boiler', spriteKey: 'prop_boiler_tank', gx: 1.6, gy: 4.9, w: 1.6, d: 1, targetH: 88, blocksMove: true },
      { id: 'hb1_desk', spriteKey: 'prop_detective_desk', gx: 4.8, gy: 2.0, w: 1.4, d: 1, targetH: 76, glowColor: '#76c992', glowRadius: 150, blocksMove: true, inspectNote: '夜航放行单上少了一个印章，码头灯号却已提前切换。' },
      { id: 'hb1_buoy', spriteKey: 'prop_buoy_lantern', gx: 6.9, gy: 5.5, targetH: 64, glowColor: '#f2b85e', glowRadius: 135, blocksMove: true },
      { id: 'hb1_stairs', spriteKey: 'prop_wooden_stairs', gx: 8.2, gy: 1.6, w: 1.6, d: 2, targetH: 132, label: '上至 · 2F 栈桥瞭望台', blocksMove: true },
    ],
    portals: [
      {
        id: 'hb1_up',
        gx: 7.5,
        gy: 2.4,
        label: '上至 · 2F 栈桥瞭望台',
        targetKind: 'room',
        targetRoomId: 'harbor_customs_2f',
        targetSpawn: { x: 6.2, y: 2.8 },
        floorHint: 'upper',
      },
      {
        id: 'hb1_out',
        gx: 4.8,
        gy: 7.2,
        label: '出门 · 返回 1F 雾海码头',
        targetKind: 'world',
        worldTarget: wp('harbor', 6.4, 17.8),
        floorHint: 'ground',
      },
    ],
  },

  harbor_customs_2f: {
    id: 'harbor_customs_2f',
    title: '雾海港口 · 2F 栈桥瞭望台',
    floorBadge: '2F',
    floorLevel: 'upper',
    width: 8,
    height: 7,
    defaultFloor: 'wood',
    rugs: [{ x0: 1, y0: 1, x1: 5, y1: 4, tile: 'carpet' }],
    wallTopColor: '#161f27',
    wallLeftColor: '#263440',
    wallRightColor: '#1f2b35',
    ambientDarkness: 0.2,
    windowCount: 3,
    spawn: { x: 6.0, y: 2.8 },
    furnishings: [
      { id: 'hb2_tele', spriteKey: 'prop_brass_telescope', gx: 1.8, gy: 1.5, targetH: 108, glowColor: '#a8cce6', glowRadius: 150, blocksMove: true, inspectNote: '镜筒锁死在东侧泊位：雾海货船的舷灯每隔十一秒闪一次暗码。' },
      { id: 'hb2_map', spriteKey: 'prop_map_table', gx: 3.6, gy: 3.6, w: 1.6, d: 1.1, targetH: 64, blocksMove: true, inspectNote: '潮汐表旁标注着“凌晨三点退潮，暗舱可通外海”。' },
      { id: 'hb2_buoy', spriteKey: 'prop_buoy_lantern', gx: 1.4, gy: 4.7, targetH: 60, glowColor: '#f5be60', glowRadius: 145, blocksMove: true },
      { id: 'hb2_stairs', spriteKey: 'prop_wooden_stairs', gx: 6.7, gy: 1.8, w: 1.4, d: 1.8, targetH: 124, flipX: true, label: '下至 · 1F 货运值班室', blocksMove: true },
    ],
    portals: [
      {
        id: 'hb2_down',
        gx: 6.1,
        gy: 2.4,
        label: '下至 · 1F 货运值班室',
        targetKind: 'room',
        targetRoomId: 'harbor_customs_1f',
        targetSpawn: { x: 7.2, y: 3.1 },
        floorHint: 'ground',
      },
    ],
  },
};

export function findNearestWorldDoorway(
  gx: number,
  gy: number,
  maxDistMultiplier = 1
): WorldDoorway | null {
  let best: WorldDoorway | null = null;
  let bestD = Infinity;
  for (const d of WORLD_DOORWAYS) {
    const dist = Math.hypot(gx - d.gx, gy - d.gy);
    if (dist <= d.triggerRadius * maxDistMultiplier && dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}

export function isInsideInteriorBounds(room: InteriorRoomDef, gx: number, gy: number): boolean {
  return gx >= 0.65 && gx <= room.width - 0.65 && gy >= 0.95 && gy <= room.height - 0.55;
}

export function isInteriorPointBlocked(room: InteriorRoomDef, gx: number, gy: number): boolean {
  if (!isInsideInteriorBounds(room, gx, gy)) return true;
  for (const f of room.furnishings) {
    if (!f.blocksMove) continue;
    const hw = (f.w ?? 0.9) * 0.44;
    const hd = (f.d ?? 0.85) * 0.42;
    if (Math.abs(gx - f.gx) < hw + 0.2 && Math.abs(gy - f.gy) < hd + 0.18) {
      return true;
    }
  }
  return false;
}

export function findNearestInteriorPortal(
  room: InteriorRoomDef,
  gx: number,
  gy: number,
  maxDist = 1.45
): InteriorPortal | null {
  let best: InteriorPortal | null = null;
  let bestD = Infinity;
  for (const p of room.portals) {
    const d = Math.hypot(gx - p.gx, gy - p.gy);
    if (d <= maxDist && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function findNearestInteriorNote(
  room: InteriorRoomDef,
  gx: number,
  gy: number,
  maxDist = 2.0
): InteriorFurnishing | null {
  let best: InteriorFurnishing | null = null;
  let bestD = Infinity;
  for (const f of room.furnishings) {
    if (!f.inspectNote) continue;
    const d = Math.hypot(gx - f.gx, gy - f.gy);
    if (d <= maxDist && d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

export function drawInteriorRoomScene(
  ctx: CanvasRenderingContext2D,
  room: InteriorRoomDef,
  viewW: number,
  viewH: number,
  playerGx: number,
  playerGy: number,
  playerFacingBlend: number,
  playerIsBackView: boolean,
  playerStridePhase: number,
  playerWalkBlend: number,
  hoverTile: GridPoint | null,
  nowMs: number,
  rainIntensity: number,
  activeNoteText: string | null
): { centerX: number; centerY: number; zoom: number } {
  const centerIso = gridToIso(room.width * 0.5, room.height * 0.5);
  const zoom = Math.max(0.88, Math.min(1.48, Math.min(viewW / 920, viewH / 620) * 1.18));

  // Rich nocturnal woodcut backdrop framing the cutaway diorama
  ctx.fillStyle = room.floorLevel === 'upper' ? '#0d1016' : '#0f0e0d';
  ctx.fillRect(0, 0, viewW, viewH);

  // Faint lithograph vignette halo behind the cutaway room
  const bg = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.14,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.72
  );
  bg.addColorStop(0, room.floorLevel === 'upper' ? 'rgba(42, 50, 62, 0.34)' : 'rgba(54, 42, 30, 0.28)');
  bg.addColorStop(1, 'rgba(6, 7, 9, 0.92)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(viewW * 0.5, viewH * 0.5 + 32 * zoom);
  ctx.scale(zoom, zoom);
  ctx.translate(-centerIso.x, -centerIso.y);

  const wallH = room.floorLevel === 'upper' ? 112 : 132;

  // Back-left wall (x = 0, y = 0..H)
  const p00 = gridToIso(0, 0);
  const p0H = gridToIso(0, room.height);
  const pW0 = gridToIso(room.width, 0);
  const pWH = gridToIso(room.width, room.height);

  // Subtle floor slab drop foundation giving true architectural cutaway mass
  const slabH = room.floorLevel === 'upper' ? 22 : 18;
  ctx.fillStyle = '#181411';
  ctx.beginPath();
  ctx.moveTo(p0H.x, p0H.y);
  ctx.lineTo(pWH.x, pWH.y);
  ctx.lineTo(pWH.x, pWH.y + slabH);
  ctx.lineTo(p0H.x, p0H.y + slabH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#120f0d';
  ctx.beginPath();
  ctx.moveTo(pW0.x, pW0.y);
  ctx.lineTo(pWH.x, pWH.y);
  ctx.lineTo(pWH.x, pWH.y + slabH);
  ctx.lineTo(pW0.x, pW0.y + slabH);
  ctx.closePath();
  ctx.fill();

  // Back walls
  ctx.fillStyle = room.wallLeftColor;
  ctx.strokeStyle = '#12100e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - wallH);
  ctx.lineTo(p0H.x, p0H.y - wallH);
  ctx.lineTo(p0H.x, p0H.y);
  ctx.lineTo(p00.x, p00.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = room.wallRightColor;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - wallH);
  ctx.lineTo(pW0.x, pW0.y - wallH);
  ctx.lineTo(pW0.x, pW0.y);
  ctx.lineTo(p00.x, p00.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woodcut wainscoting dado rail along both back walls
  ctx.strokeStyle = 'rgba(210, 178, 126, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p00.x, p00.y - 36);
  ctx.lineTo(p0H.x, p0H.y - 36);
  ctx.moveTo(p00.x, p00.y - 36);
  ctx.lineTo(pW0.x, pW0.y - 36);
  ctx.stroke();

  // Glowing rainy mullion windows along the back-right wall
  for (let i = 0; i < room.windowCount; i++) {
    const frac0 = (i + 0.35) / (room.windowCount + 0.15);
    const frac1 = frac0 + 0.18;
    const wx0 = p00.x + (pW0.x - p00.x) * frac0;
    const wy0 = p00.y + (pW0.y - p00.y) * frac0;
    const wx1 = p00.x + (pW0.x - p00.x) * frac1;
    const wy1 = p00.y + (pW0.y - p00.y) * frac1;
    ctx.fillStyle = `rgba(116, 152, 184, ${(0.34 + rainIntensity * 0.22).toFixed(2)})`;
    ctx.strokeStyle = '#1b1815';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wx0, wy0 - wallH + 22);
    ctx.lineTo(wx1, wy1 - wallH + 22);
    ctx.lineTo(wx1, wy1 - 44);
    ctx.lineTo(wx0, wy0 - 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Window crossbars
    const mx = (wx0 + wx1) * 0.5;
    const my = (wy0 + wy1) * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx, my - wallH + 22);
    ctx.lineTo(mx, my - 44);
    ctx.moveTo(wx0, wy0 - wallH * 0.5 - 10);
    ctx.lineTo(wx1, wy1 - wallH * 0.5 - 10);
    ctx.stroke();
  }

  // Isometric floor tiles with subtle wood plank / stone / rug grain
  for (let gy = 0; gy < room.height; gy++) {
    for (let gx = 0; gx < room.width; gx++) {
      let tile: InteriorFloorTile = room.defaultFloor;
      for (const rug of room.rugs) {
        if (gx >= rug.x0 && gx <= rug.x1 && gy >= rug.y0 && gy <= rug.y1) {
          tile = rug.tile;
        }
      }
      const c0 = gridToIso(gx, gy);
      const c1 = gridToIso(gx + 1, gy);
      const c2 = gridToIso(gx + 1, gy + 1);
      const c3 = gridToIso(gx, gy + 1);
      const checker = (gx + gy) % 2 === 0;
      ctx.fillStyle =
        tile === 'carpet'
          ? checker
            ? '#522926'
            : '#4a2421'
          : tile === 'stone'
          ? checker
            ? '#3c4045'
            : '#35393e'
          : tile === 'grate'
          ? checker
            ? '#2a3035'
            : '#24292e'
          : checker
          ? '#4b3828'
          : '#433223';
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle =
        tile === 'carpet' ? 'rgba(218, 178, 108, 0.16)' : 'rgba(18, 14, 10, 0.34)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      if (hoverTile && Math.floor(hoverTile.x) === gx && Math.floor(hoverTile.y) === gy) {
        ctx.strokeStyle = 'rgba(244, 206, 126, 0.6)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }

  // Soft warm ambient light pools under lamps/stoves/windows
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of room.furnishings) {
    if (!f.glowColor || !f.glowRadius) continue;
    const fp = gridToIso(f.gx, f.gy);
    const pulse = 0.92 + Math.sin(nowMs * 0.005 + f.gx * 2.1) * 0.08;
    const g = ctx.createRadialGradient(fp.x, fp.y - 18, 6, fp.x, fp.y - 18, f.glowRadius * pulse);
    g.addColorStop(0, `${f.glowColor}55`);
    g.addColorStop(0.5, `${f.glowColor}22`);
    g.addColorStop(1, `${f.glowColor}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fp.x, fp.y - 18, f.glowRadius * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Glowing floor markers on exits & stairs
  for (const p of room.portals) {
    const pp = gridToIso(p.gx, p.gy);
    const pulse = 0.72 + Math.sin(nowMs * 0.004 + p.gx) * 0.28;
    ctx.save();
    ctx.strokeStyle = `rgba(246, 208, 120, ${(0.58 * pulse).toFixed(2)})`;
    ctx.fillStyle = `rgba(246, 198, 98, ${(0.14 * pulse).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pp.x, pp.y - 14);
    ctx.lineTo(pp.x + 28, pp.y);
    ctx.lineTo(pp.x, pp.y + 14);
    ctx.lineTo(pp.x - 28, pp.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Depth-sorted interior furnishings + player rig
  const queue: Array<{ depth: number; draw: () => void }> = [];
  for (const f of room.furnishings) {
    queue.push({
      depth: f.gx + f.gy,
      draw: () => {
        const sp = getIsoSprite(f.spriteKey);
        const p = gridToIso(f.gx, f.gy);
        // Ground contact AO
        ctx.fillStyle = 'rgba(8, 7, 6, 0.42)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 3, (f.w ?? 1) * 28, (f.d ?? 1) * 12, 0, 0, Math.PI * 2);
        ctx.fill();
        if (sp) {
          const scale = f.targetH / (sp.refHeight ?? sp.height);
          const dw = sp.width * scale;
          const dh = sp.height * scale;
          ctx.save();
          ctx.translate(p.x, p.y + 10);
          if (f.flipX) ctx.scale(-1, 1);
          ctx.drawImage(sp.canvas, -dw * 0.5, -dh, dw, dh);
          ctx.restore();
        }
      },
    });
  }

  queue.push({
    depth: playerGx + playerGy + 0.08,
    draw: () => {
      const p = gridToIso(playerGx, playerGy);
      ctx.fillStyle = 'rgba(6, 6, 5, 0.48)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const rigKey = playerIsBackView ? 'char_protagonist_back' : 'char_protagonist';
      const rig = getRiggedCharacter(rigKey) ?? getRiggedCharacter('char_protagonist');
      if (rig) {
        drawRiggedCharacter(ctx, rig, p.x, p.y + 4, {
          targetH: 82,
          facingBlend: playerFacingBlend,
          stridePhase: playerStridePhase,
          walkBlend: playerWalkBlend,
          nowMs,
          seed: 0.4,
          isBackView: rigKey === 'char_protagonist_back',
        });
      }
    },
  });

  queue.sort((a, b) => a.depth - b.depth);
  for (const item of queue) item.draw();

  // Floating subtle world-space doorway/stair labels inside the room
  for (const p of room.portals) {
    const pp = gridToIso(p.gx, p.gy);
    ctx.save();
    ctx.font = 'bold 11px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(p.label).width;
    ctx.fillStyle = 'rgba(18, 15, 11, 0.86)';
    ctx.strokeStyle = 'rgba(222, 184, 108, 0.55)';
    ctx.lineWidth = 1;
    ctx.fillRect(pp.x - textW * 0.5 - 8, pp.y - 44, textW + 16, 20);
    ctx.strokeRect(pp.x - textW * 0.5 - 8, pp.y - 44, textW + 16, 20);
    ctx.fillStyle = '#f6dfb0';
    ctx.fillText(p.label, pp.x, pp.y - 34);
    ctx.restore();
  }

  ctx.restore();

  // Soft interior warm vignette
  const vig = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.25,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.72
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(8, 7, 6, ${(0.34 + room.ambientDarkness).toFixed(2)})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);

  // Optional diegetic inspection caption along lower center (ephemeral, zero chrome bloat)
  if (activeNoteText) {
    ctx.save();
    ctx.font = '13px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const padX = 20;
    const w = Math.min(viewW - 48, ctx.measureText(activeNoteText).width + padX * 2);
    const x = viewW * 0.5 - w * 0.5;
    const y = viewH - 122;
    ctx.fillStyle = 'rgba(18, 14, 10, 0.9)';
    ctx.strokeStyle = 'rgba(218, 180, 106, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, w, 34);
    ctx.strokeRect(x, y, w, 34);
    ctx.fillStyle = '#f4e4c4';
    ctx.fillText(activeNoteText, viewW * 0.5, y + 17);
    ctx.restore();
  }

  return { centerX: centerIso.x, centerY: centerIso.y, zoom };
}

export function screenToInteriorGrid(
  room: InteriorRoomDef,
  screenX: number,
  screenY: number,
  viewW: number,
  viewH: number
): GridPoint {
  const centerIso = gridToIso(room.width * 0.5, room.height * 0.5);
  const zoom = Math.max(0.88, Math.min(1.48, Math.min(viewW / 920, viewH / 620) * 1.18));
  const worldX = (screenX - viewW * 0.5) / zoom + centerIso.x;
  const worldY = (screenY - viewH * 0.5 - 32 * zoom) / zoom + centerIso.y;
  return isoToGrid(worldX, worldY);
}
