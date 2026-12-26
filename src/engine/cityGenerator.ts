/**
 * 500x500 Fogbell City Procedural Urban Framework & Spatial Indexing Engine
 * - Compact Uint8Array(250_000) tile & walkability storage (~500KB total)
 * - 32x32 spatial chunk indexing for props, puddles, lights, and signposts
 * - 10 distinct urban quarters, arterial boulevards, river canal with 4 bridges,
 *   outer stone curtain wall with gatehouses, deepwater harbor & breakwaters
 * - Directional street signposts with exact tile distances
 * - Lazy 500x500 baked cartography canvas shared by live minimap & full world map
 *
 * Reuses existing terrain textures & architectural sprites — zero new image requests.
 */

import type { MapId } from '../data/crpgWorld';
import type { GridPoint } from './pathfinding';
import type { IsoProp, LightSource, TileType } from './districtMaps';

export const CITY_GRID_SIZE = 500;
export const CHUNK_SIZE = 32;
export const CHUNKS_PER_ROW = Math.ceil(CITY_GRID_SIZE / CHUNK_SIZE);

export const TILE_TYPE_LIST: readonly TileType[] = [
  'cobble',
  'stone',
  'wood',
  'mud',
  'water',
  'carpet',
  'grate',
  'wall',
  'void',
];

export const TILE_TO_CODE: Record<TileType, number> = {
  cobble: 0,
  stone: 1,
  wood: 2,
  mud: 3,
  water: 4,
  carpet: 5,
  grate: 6,
  wall: 7,
  void: 8,
};

export interface CityQuarterDef {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  /** Core story district id if this quarter maps to one of the 4 playable story zones */
  coreMapId?: MapId;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  center: GridPoint;
  isLandmark?: boolean;
  /** Approximate pin accent color on baked cartography map */
  accent: string;
}

export interface CitySignpost {
  id: string;
  name: string;
  gx: number;
  gy: number;
  /** Concise cardinal guidance lines */
  directions: string[];
}

export interface CitySpatialIndex {
  chunkSize: number;
  chunksPerRow: number;
  propChunks: IsoProp[][];
  puddleChunks: IsoProp[][];
  lightChunks: LightSource[][];
  signpostChunks: CitySignpost[][];
}

/**
 * Core 4 historic story districts sit harmoniously inside the walled Old Town center
 * so main-story walking stays brisk while surrounded by a massive 500x500 metropolis.
 */
export const CITY_CORE_ORIGINS: Record<MapId, GridPoint> = {
  yard: { x: 214, y: 214 }, // 214..237, 214..237
  cellar: { x: 214, y: 256 }, // 214..237, 256..279
  park: { x: 262, y: 256 }, // 262..285, 256..279
  harbor: { x: 262, y: 214 }, // 262..285, 214..237
};

export const CITY_QUARTERS: CityQuarterDef[] = [
  {
    id: 'core_yard',
    name: '旧院与雾钟街角',
    shortName: '旧院北巷',
    subtitle: '主角起步院落与暗巷情报摊，西拱门直通全城大道。',
    coreMapId: 'yard',
    x0: 214,
    y0: 214,
    x1: 237,
    y1: 237,
    center: { x: 225, y: 225 },
    accent: '#c59b45',
  },
  {
    id: 'core_cellar',
    name: '无名者地库',
    shortName: '无名者地库',
    subtitle: '藏于石阶铁门之下的旧印书坊集会密室。',
    coreMapId: 'cellar',
    x0: 214,
    y0: 256,
    x1: 237,
    y1: 279,
    center: { x: 225, y: 267 },
    accent: '#b85a4f',
  },
  {
    id: 'core_park',
    name: '钟楼公园与下水道口',
    shortName: '钟楼公园',
    subtitle: '中央雾钟广场南侧的古树林荫公园与暗渠检修闸。',
    coreMapId: 'park',
    x0: 262,
    y0: 256,
    x1: 285,
    y1: 279,
    center: { x: 273, y: 267 },
    accent: '#5ca385',
  },
  {
    id: 'core_harbor',
    name: '雾海码头与走私货船',
    shortName: '雾海码头',
    subtitle: '东侧核心港池与停泊的黑色走私货轮。',
    coreMapId: 'harbor',
    x0: 262,
    y0: 214,
    x1: 285,
    y1: 237,
    center: { x: 273, y: 225 },
    accent: '#5f9cb8',
  },
  {
    id: 'q_cathedral',
    name: '大教堂与老学区',
    shortName: '大教堂广场',
    subtitle: '北城双塔石砌教堂广场、旧图书馆与林荫回廊。',
    x0: 60,
    y0: 55,
    x1: 244,
    y1: 196,
    center: { x: 158, y: 124 },
    isLandmark: true,
    accent: '#d5b97d',
  },
  {
    id: 'q_civic',
    name: '市政官署与银行街',
    shortName: '市政官署',
    subtitle: '东北对称柱廊广场、法院银行街区与中央喷泉花园。',
    x0: 256,
    y0: 55,
    x1: 420,
    y1: 185,
    center: { x: 336, y: 122 },
    isLandmark: true,
    accent: '#c8a86b',
  },
  {
    id: 'q_market',
    name: '旧石市集与纺织坊',
    shortName: '旧石市集',
    subtitle: '西城商贩拱廊、织坊院落与石砌公会广场。',
    x0: 55,
    y0: 200,
    x1: 198,
    y1: 318,
    center: { x: 130, y: 258 },
    isLandmark: true,
    accent: '#cb9963',
  },
  {
    id: 'q_railyard',
    name: '铁路货运与工坊区',
    shortName: '铁路货运站',
    subtitle: '西南平行铁轨调车场、红砖货仓与蒸汽工坊群。',
    x0: 55,
    y0: 326,
    x1: 198,
    y1: 446,
    center: { x: 128, y: 386 },
    isLandmark: true,
    accent: '#9a8c76',
  },
  {
    id: 'q_cemetery',
    name: '静默墓园与旧城南门',
    shortName: '静默墓园',
    subtitle: '柏树石碑大道、铁栅纪念园与南城石砌城门楼。',
    x0: 202,
    y0: 300,
    x1: 344,
    y1: 448,
    center: { x: 268, y: 374 },
    isLandmark: true,
    accent: '#7c9386',
  },
  {
    id: 'q_outer_harbor',
    name: '东南深水港与防波堤',
    shortName: '深水防波堤',
    subtitle: '纵横入海的石砌栈桥长堤、海关仓库与灯塔海角。',
    x0: 304,
    y0: 192,
    x1: 468,
    y1: 448,
    center: { x: 392, y: 312 },
    isLandmark: true,
    accent: '#5a8ea6',
  },
  {
    id: 'q_outskirts',
    name: '旧城环墙与林荫郊野',
    shortName: '环城郊野',
    subtitle: '环绕雾钟市的外城石墙、城门哨楼与湿冷桦树林地。',
    x0: 0,
    y0: 0,
    x1: 499,
    y1: 499,
    center: { x: 250, y: 24 },
    accent: '#687562',
  },
];

/** Deterministic fast hash in [0, 1) */
function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function setTileRect(
  tileCodes: Uint8Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  type: TileType
): void {
  const code = TILE_TO_CODE[type];
  const minX = Math.max(0, Math.floor(x0));
  const maxX = Math.min(CITY_GRID_SIZE - 1, Math.floor(x1));
  const minY = Math.max(0, Math.floor(y0));
  const maxY = Math.min(CITY_GRID_SIZE - 1, Math.floor(y1));
  for (let y = minY; y <= maxY; y++) {
    const rowOff = y * CITY_GRID_SIZE;
    for (let x = minX; x <= maxX; x++) {
      tileCodes[rowOff + x] = code;
    }
  }
}

export function resolveCityQuarter(gx: number, gy: number): CityQuarterDef {
  // Check core districts & inner named quarters before outskirts fallback
  for (let i = 0; i < CITY_QUARTERS.length - 1; i++) {
    const q = CITY_QUARTERS[i];
    if (gx >= q.x0 && gx <= q.x1 && gy >= q.y0 && gy <= q.y1) {
      return q;
    }
  }
  return CITY_QUARTERS[CITY_QUARTERS.length - 1];
}

export function buildSpatialIndex(
  props: IsoProp[],
  lights: LightSource[],
  signposts: CitySignpost[]
): CitySpatialIndex {
  const total = CHUNKS_PER_ROW * CHUNKS_PER_ROW;
  const propChunks: IsoProp[][] = Array.from({ length: total }, () => []);
  const puddleChunks: IsoProp[][] = Array.from({ length: total }, () => []);
  const lightChunks: LightSource[][] = Array.from({ length: total }, () => []);
  const signpostChunks: CitySignpost[][] = Array.from({ length: total }, () => []);

  const toChunk = (gx: number, gy: number) => {
    const cx = Math.max(0, Math.min(CHUNKS_PER_ROW - 1, Math.floor(gx / CHUNK_SIZE)));
    const cy = Math.max(0, Math.min(CHUNKS_PER_ROW - 1, Math.floor(gy / CHUNK_SIZE)));
    return cy * CHUNKS_PER_ROW + cx;
  };

  for (const p of props) {
    if (p.kind === 'puddle') {
      puddleChunks[toChunk(p.gx, p.gy)].push(p);
    } else {
      // Register multi-tile footprints into every overlapped chunk (deduped via Set at query time when needed)
      const w = p.w ?? 1;
      const d = p.d ?? 1;
      const cx0 = Math.max(0, Math.floor(p.gx / CHUNK_SIZE));
      const cy0 = Math.max(0, Math.floor(p.gy / CHUNK_SIZE));
      const cx1 = Math.min(CHUNKS_PER_ROW - 1, Math.floor((p.gx + w - 0.01) / CHUNK_SIZE));
      const cy1 = Math.min(CHUNKS_PER_ROW - 1, Math.floor((p.gy + d - 0.01) / CHUNK_SIZE));
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          propChunks[cy * CHUNKS_PER_ROW + cx].push(p);
        }
      }
    }
  }

  for (const l of lights) {
    lightChunks[toChunk(l.gx, l.gy)].push(l);
  }

  for (const s of signposts) {
    signpostChunks[toChunk(s.gx, s.gy)].push(s);
  }

  return {
    chunkSize: CHUNK_SIZE,
    chunksPerRow: CHUNKS_PER_ROW,
    propChunks,
    puddleChunks,
    lightChunks,
    signpostChunks,
  };
}

/**
 * Generates the entire 500x500 outer Fogbell Metropolis around the central core:
 * boulevards, ring road, Fogbell River + 4 bridges, outer curtain wall, harbor piers,
 * landmarks, street lamps, trees, and directional signposts.
 */
export function generateOuterMetropolis(
  tileCodes: Uint8Array,
  props: IsoProp[],
  lights: LightSource[],
  signposts: CitySignpost[]
): void {
  const S = CITY_GRID_SIZE;
  let propSeq = 0;
  let lightSeq = 0;

  const nextPropId = (prefix: string) => `${prefix}_${propSeq++}`;
  const nextLightId = () => `ml_${lightSeq++}`;

  const addLamp = (gx: number, gy: number, color = '#e3a54c', radius = 185, dbl = false) => {
    props.push({
      id: nextPropId('m_lamp'),
      kind: 'gaslamp',
      gx,
      gy,
      h: dbl ? 68 : 64,
      lampVariant: dbl ? 'double' : 'single',
    });
    lights.push({
      id: nextLightId(),
      gx: gx + 0.3,
      gy: gy + 0.3,
      radius,
      color,
      intensity: 0.85,
      flicker: true,
    });
  };

  const addTree = (gx: number, gy: number, seed = 1) => {
    props.push({
      id: nextPropId('m_tree'),
      kind: 'tree',
      gx,
      gy,
      h: 70 + Math.floor(hash2(gx, gy, seed) * 18),
      treeVariant: hash2(gx, gy, seed + 5) > 0.45 ? 'chestnut' : 'birch',
    });
  };

  const addBuilding = (
    gx: number,
    gy: number,
    w: number,
    d: number,
    variant: IsoProp['spriteVariant'],
    h: number,
    lit = true
  ) => {
    setTileRect(tileCodes, gx, gy, gx + w - 1, gy + d - 1, 'wall');
    props.push({
      id: nextPropId('m_bldg'),
      kind: 'house',
      gx,
      gy,
      w,
      d,
      h,
      litWindows: lit,
      spriteVariant: variant,
      roofColor: variant === 'clocktower' ? '#1f2630' : '#262b33',
      wallColor: variant === 'warehouse' ? '#363b42' : '#3c3a37',
    });
  };

  const addSign = (id: string, name: string, gx: number, gy: number, directions: string[]) => {
    signposts.push({ id, name, gx, gy, directions });
  };

  // 1. Base outskirts mud meadow + eastern/southern deepwater harbor bay
  tileCodes.fill(TILE_TO_CODE.mud);
  setTileRect(tileCodes, 36, 36, 463, 463, 'stone');
  // Deepwater outer sea basin on East & Southeast edge
  setTileRect(tileCodes, 388, 175, S - 1, S - 1, 'water');
  setTileRect(tileCodes, 355, 435, S - 1, S - 1, 'water');
  setTileRect(tileCodes, 435, 35, S - 1, 175, 'water');

  // 2. Fogbell River canal flowing north -> east -> into Harbor Basin
  // Upper canal bend (x=354..364, y=0..205) with stone embankments
  setTileRect(tileCodes, 354, 0, 364, 210, 'water');
  setTileRect(tileCodes, 352, 0, 353, 210, 'stone');
  setTileRect(tileCodes, 365, 0, 366, 210, 'stone');
  // Lower harbor entrance mouth connecting to bay
  setTileRect(tileCodes, 354, 200, 395, 224, 'water');

  // 3. Outer Curtain Stone Wall (x=32..35 / 464..467, y=32..35 / 464..467)
  setTileRect(tileCodes, 32, 32, 467, 35, 'wall'); // North wall
  setTileRect(tileCodes, 32, 464, 355, 467, 'wall'); // South wall (ends at harbor bay)
  setTileRect(tileCodes, 32, 32, 35, 467, 'wall'); // West wall
  setTileRect(tileCodes, 464, 32, 467, 175, 'wall'); // East wall north of bay

  // Curtain wall buttress pillars every 28 tiles
  for (let i = 44; i <= 452; i += 28) {
    props.push({ id: nextPropId('cw_n'), kind: 'pillar', gx: i, gy: 32, w: 2, d: 2, h: 92 });
    if (i <= 340) {
      props.push({ id: nextPropId('cw_s'), kind: 'pillar', gx: i, gy: 465, w: 2, d: 2, h: 92 });
    }
    props.push({ id: nextPropId('cw_w'), kind: 'pillar', gx: 32, gy: i, w: 2, d: 2, h: 92 });
  }

  // 4. Primary Arterial Boulevards & Old Town Inner Ring Road
  // Grand North-South Axis (钟楼大道): x=246..253
  setTileRect(tileCodes, 246, 0, 253, 199, 'cobble');
  setTileRect(tileCodes, 246, 296, 253, S - 1, 'cobble');
  // Grand East-West Avenue (港湾大街): y=246..253 (west & east of historic core)
  setTileRect(tileCodes, 0, 246, 199, 253, 'cobble');
  setTileRect(tileCodes, 300, 246, 388, 253, 'cobble');
  // Outer Inner-Ring Boulevard (环城内环路): enclosing historic wards
  setTileRect(tileCodes, 108, 108, 115, 392, 'cobble');
  setTileRect(tileCodes, 380, 108, 387, 198, 'cobble');
  setTileRect(tileCodes, 108, 108, 387, 115, 'cobble');
  setTileRect(tileCodes, 108, 384, 354, 391, 'cobble');

  // Old Town Inner Loop framing the 4 central story districts cleanly
  setTileRect(tileCodes, 199, 199, 300, 206, 'cobble');
  setTileRect(tileCodes, 199, 288, 300, 295, 'cobble');
  setTileRect(tileCodes, 199, 199, 206, 295, 'cobble');
  setTileRect(tileCodes, 293, 199, 300, 295, 'cobble');

  // Harbor Quay Promenade running along eastern waterfront
  setTileRect(tileCodes, 336, 185, 386, 428, 'cobble');
  setTileRect(tileCodes, 376, 185, 387, 428, 'wood');

  // Secondary cross avenues
  setTileRect(tileCodes, 116, 174, 198, 179, 'cobble');
  setTileRect(tileCodes, 116, 320, 198, 325, 'cobble');
  setTileRect(tileCodes, 301, 174, 352, 179, 'cobble');
  setTileRect(tileCodes, 301, 320, 386, 325, 'cobble');

  // Open Arched City Gate Towers through the curtain wall
  // North Gate
  setTileRect(tileCodes, 245, 31, 254, 36, 'cobble');
  props.push({ id: nextPropId('gate_n_l'), kind: 'pillar', gx: 243, gy: 32, w: 2, d: 3, h: 112 });
  props.push({ id: nextPropId('gate_n_r'), kind: 'pillar', gx: 254, gy: 32, w: 2, d: 3, h: 112 });
  // South Gate
  setTileRect(tileCodes, 245, 463, 254, 468, 'cobble');
  props.push({ id: nextPropId('gate_s_l'), kind: 'pillar', gx: 243, gy: 464, w: 2, d: 3, h: 112 });
  props.push({ id: nextPropId('gate_s_r'), kind: 'pillar', gx: 254, gy: 464, w: 2, d: 3, h: 112 });
  // West Gate
  setTileRect(tileCodes, 31, 245, 36, 254, 'cobble');
  props.push({ id: nextPropId('gate_w_t'), kind: 'pillar', gx: 32, gy: 243, w: 3, d: 2, h: 112 });
  props.push({ id: nextPropId('gate_w_b'), kind: 'pillar', gx: 32, gy: 254, w: 3, d: 2, h: 112 });

  // 5. Four Stone Arch Bridges spanning Fogbell River (north canal & east bay)
  const bridgeYs = [64, 110, 174];
  for (const by of bridgeYs) {
    setTileRect(tileCodes, 352, by, 367, by + 6, 'stone');
    setTileRect(tileCodes, 353, by + 1, 366, by + 5, 'cobble');
    addLamp(352, by, '#e6b25b', 190, true);
    addLamp(366, by + 6, '#e6b25b', 190, true);
    props.push({ id: nextPropId('br_fn'), kind: 'iron_fence', gx: 354, gy: by, w: 4, d: 1, h: 34 });
    props.push({ id: nextPropId('br_fs'), kind: 'iron_fence', gx: 354, gy: by + 6, w: 4, d: 1, h: 34 });
    props.push({ id: nextPropId('br_brz1'), kind: 'brazier', gx: 351, gy: by + 6, h: 32 });
    props.push({ id: nextPropId('br_pl1'), kind: 'planter_box', gx: 367, gy: by, h: 22 });
    props.push({ id: nextPropId('br_bn'), kind: 'bench', gx: 350, gy: by + 2, h: 14 });
    lights.push({ id: nextLightId(), gx: 351.5, gy: by + 6.5, radius: 135, color: '#f09446', intensity: 0.72, flicker: true });
  }
  // Harbor mouth south footbridge
  setTileRect(tileCodes, 353, 212, 366, 216, 'wood');
  addLamp(353, 212, '#62a494', 180, false);
  props.push({ id: nextPropId('br_h_brz'), kind: 'brazier', gx: 366, gy: 212, h: 32 });
  props.push({ id: nextPropId('br_h_bol'), kind: 'bollard', gx: 352, gy: 216, h: 30 });

  // 6. Deepwater Harbor Stone Piers, Breakwaters & Moored Freighters
  const pierYs = [242, 290, 342, 392];
  for (const py of pierYs) {
    setTileRect(tileCodes, 386, py, 444, py + 7, 'wood');
    setTileRect(tileCodes, 386, py, 391, py + 7, 'stone');
    props.push({ id: nextPropId('pier_b'), kind: 'bollard', gx: 440, gy: py + 1, h: 30 });
    props.push({ id: nextPropId('pier_b2'), kind: 'bollard', gx: 428, gy: py + 1, h: 30 });
    props.push({ id: nextPropId('pier_c'), kind: 'crate', gx: 404, gy: py + 1, h: 24 });
    props.push({ id: nextPropId('pier_hc'), kind: 'handcart', gx: 410, gy: py + 2, h: 32 });
    props.push({ id: nextPropId('pier_bar'), kind: 'barrel_cluster', gx: 416, gy: py + 5, h: 24 });
    props.push({ id: nextPropId('pier_cask'), kind: 'cask_rack', gx: 394, gy: py + 5, h: 42 });
    props.push({ id: nextPropId('pier_brz'), kind: 'brazier', gx: 434, gy: py + 6, h: 32 });
    addLamp(396, py + 1, '#589c8a', 175, false);
    addLamp(438, py + 6, '#e6a84c', 185, false);
    lights.push({ id: nextLightId(), gx: 434.5, gy: py + 6.5, radius: 130, color: '#ef9a48', intensity: 0.72, flicker: true });
    if (py === 242 || py === 342) {
      props.push({
        id: nextPropId('pier_ship'),
        kind: 'ship_cabin',
        gx: 414,
        gy: py + 10,
        w: 6,
        d: 3,
        h: 98,
        spriteVariant: 'freighter',
      });
    }
  }
  // Harbor Quay Promenade customs clutter
  props.push({ id: nextPropId('quay_ph'), kind: 'phone_booth', gx: 378, gy: 244, h: 68 });
  props.push({ id: nextPropId('quay_nt'), kind: 'notice_board', gx: 378, gy: 262, h: 52 });
  props.push({ id: nextPropId('quay_news'), kind: 'newsstand', gx: 378, gy: 298, h: 68 });
  props.push({ id: nextPropId('quay_mail'), kind: 'mail_pillar', gx: 378, gy: 326, h: 48 });
  props.push({ id: nextPropId('quay_hyd'), kind: 'hydrant', gx: 378, gy: 356, h: 24 });
  props.push({ id: nextPropId('quay_bn'), kind: 'bench', gx: 378, gy: 372, h: 14 });

  // Long southern curved stone breakwater & Lighthouse point
  setTileRect(tileCodes, 340, 422, 466, 430, 'stone');
  setTileRect(tileCodes, 456, 360, 466, 430, 'stone');
  props.push({ id: nextPropId('lh_brz'), kind: 'brazier', gx: 452, gy: 423, h: 32 });
  props.push({ id: nextPropId('lh_bn'), kind: 'bench', gx: 444, gy: 423, h: 14 });
  props.push({ id: nextPropId('lh_bol1'), kind: 'bollard', gx: 432, gy: 428, h: 30 });
  props.push({ id: nextPropId('lh_bol2'), kind: 'bollard', gx: 416, gy: 428, h: 30 });
  props.push({
    id: nextPropId('lighthouse'),
    kind: 'house',
    gx: 458,
    gy: 418,
    w: 4,
    d: 4,
    h: 155,
    litWindows: true,
    spriteVariant: 'clocktower',
  });
  lights.push({
    id: nextLightId(),
    gx: 460,
    gy: 420,
    radius: 280,
    color: '#e8c474',
    intensity: 1.0,
    flicker: true,
  });

  // 7. Landmark Plazas & Urban Quarter Blocks (richly dressed with cohesive 1940s street furniture)

  // --- (A) Cathedral & University Quarter (NW-North) ---
  setTileRect(tileCodes, 134, 120, 186, 162, 'cobble');
  setTileRect(tileCodes, 146, 128, 174, 152, 'stone');
  // Cathedral Monumental Twin-Tower Nave
  addBuilding(148, 66, 8, 6, 'clocktower', 148, true);
  addBuilding(164, 66, 8, 6, 'clocktower', 148, true);
  addBuilding(154, 72, 12, 8, 'gabled_shop', 118, true);
  props.push({ id: nextPropId('cat_fnt'), kind: 'fountain', gx: 159, gy: 139, w: 2, d: 2, h: 48 });
  for (const px of [150, 156, 164, 170]) {
    props.push({ id: nextPropId('cat_pln'), kind: 'planter_box', gx: px, gy: 126, h: 22 });
    props.push({ id: nextPropId('cat_pls'), kind: 'planter_box', gx: px, gy: 153, h: 22 });
  }
  props.push({ id: nextPropId('cat_bn1'), kind: 'bench', gx: 152, gy: 139, h: 14 });
  props.push({ id: nextPropId('cat_bn2'), kind: 'bench', gx: 168, gy: 139, h: 14 });
  props.push({ id: nextPropId('cat_nt'), kind: 'notice_board', gx: 144, gy: 134, h: 52 });
  props.push({ id: nextPropId('cat_mail'), kind: 'mail_pillar', gx: 175, gy: 134, h: 48 });
  props.push({ id: nextPropId('cat_ph'), kind: 'phone_booth', gx: 175, gy: 146, h: 68 });
  props.push({ id: nextPropId('cat_brz1'), kind: 'brazier', gx: 154, gy: 118, h: 32 });
  props.push({ id: nextPropId('cat_brz2'), kind: 'brazier', gx: 166, gy: 118, h: 32 });
  props.push({ id: nextPropId('cat_bike'), kind: 'bike_rack', gx: 86, gy: 132, h: 34 });
  props.push({ id: nextPropId('cat_news'), kind: 'newsstand', gx: 142, gy: 156, h: 68 });
  addLamp(148, 128, '#e8b65c', 200, true);
  addLamp(172, 128, '#e8b65c', 200, true);
  addLamp(148, 150, '#e8b65c', 200, true);
  addLamp(172, 150, '#e8b65c', 200, true);
  // University Library & Cloister
  addBuilding(74, 128, 9, 5, 'townhouse', 112, true);
  addBuilding(74, 146, 9, 5, 'gabled_shop', 102, true);
  addTree(136, 126, 11);
  addTree(184, 126, 12);
  addTree(136, 154, 13);
  addTree(184, 154, 14);

  // --- (B) Civic & Chancery District (NE) ---
  setTileRect(tileCodes, 294, 118, 344, 164, 'stone');
  setTileRect(tileCodes, 306, 128, 332, 154, 'cobble');
  addBuilding(308, 70, 12, 6, 'townhouse', 124, true);
  addBuilding(326, 70, 9, 6, 'clocktower', 132, true);
  addBuilding(292, 128, 6, 8, 'gabled_shop', 106, true);
  props.push({ id: nextPropId('civ_stat'), kind: 'statue', gx: 318, gy: 140, h: 66 });
  for (const px of [310, 316, 322, 328]) {
    props.push({ id: nextPropId('civ_pln'), kind: 'planter_box', gx: px, gy: 126, h: 22 });
    props.push({ id: nextPropId('civ_pls'), kind: 'planter_box', gx: px, gy: 155, h: 22 });
  }
  props.push({ id: nextPropId('civ_bn1'), kind: 'bench', gx: 312, gy: 140, h: 14 });
  props.push({ id: nextPropId('civ_bn2'), kind: 'bench', gx: 325, gy: 140, h: 14 });
  props.push({ id: nextPropId('civ_news'), kind: 'newsstand', gx: 304, gy: 136, h: 68 });
  props.push({ id: nextPropId('civ_ph'), kind: 'phone_booth', gx: 334, gy: 136, h: 68 });
  props.push({ id: nextPropId('civ_mail'), kind: 'mail_pillar', gx: 334, gy: 146, h: 48 });
  props.push({ id: nextPropId('civ_nt'), kind: 'notice_board', gx: 304, gy: 146, h: 52 });
  props.push({ id: nextPropId('civ_hyd'), kind: 'hydrant', gx: 300, gy: 158, h: 24 });
  props.push({ id: nextPropId('civ_bike'), kind: 'bike_rack', gx: 336, gy: 124, h: 34 });
  addLamp(308, 130, '#e8c06e', 195, true);
  addLamp(330, 130, '#e8c06e', 195, true);
  addLamp(308, 152, '#e8c06e', 195, true);
  addLamp(330, 152, '#e8c06e', 195, true);
  addTree(296, 120, 21);
  addTree(342, 120, 22);
  addTree(296, 162, 23);
  addTree(342, 162, 24);

  // --- (C) Old Stone Market & Guild Ward (West) ---
  setTileRect(tileCodes, 122, 218, 186, 286, 'cobble');
  addBuilding(128, 200, 10, 5, 'gabled_shop', 102, true);
  addBuilding(152, 200, 10, 5, 'townhouse', 98, true);
  // Merchant stall rows across Market Square + bustling cargo clutter
  for (let mx = 132; mx <= 176; mx += 14) {
    props.push({ id: nextPropId('mkt_st1'), kind: 'merchant_stall', gx: mx, gy: 230, h: 62, label: '市集货摊' });
    props.push({ id: nextPropId('mkt_st2'), kind: 'merchant_stall', gx: mx, gy: 266, h: 62, label: '织坊布摊' });
    props.push({ id: nextPropId('mkt_hc'), kind: 'handcart', gx: mx + 4, gy: 224, h: 32 });
    props.push({ id: nextPropId('mkt_cr'), kind: 'crate', gx: mx + 5, gy: 272, h: 22 });
    props.push({ id: nextPropId('mkt_br'), kind: 'barrel_cluster', gx: mx - 4, gy: 272, h: 24 });
    addLamp(mx - 2, 232, '#e6a84c', 170, false);
  }
  props.push({ id: nextPropId('mkt_fnt'), kind: 'fountain', gx: 154, gy: 248, w: 2, d: 2, h: 46 });
  props.push({ id: nextPropId('mkt_news'), kind: 'newsstand', gx: 126, gy: 246, h: 68 });
  props.push({ id: nextPropId('mkt_cask'), kind: 'cask_rack', gx: 126, gy: 260, h: 42 });
  props.push({ id: nextPropId('mkt_mail'), kind: 'mail_pillar', gx: 180, gy: 244, h: 48 });
  props.push({ id: nextPropId('mkt_ph'), kind: 'phone_booth', gx: 180, gy: 256, h: 68 });
  props.push({ id: nextPropId('mkt_hyd'), kind: 'hydrant', gx: 146, gy: 242, h: 24 });
  props.push({ id: nextPropId('mkt_bn1'), kind: 'bench', gx: 148, gy: 252, h: 14 });
  props.push({ id: nextPropId('mkt_bn2'), kind: 'bench', gx: 162, gy: 252, h: 14 });
  props.push({ id: nextPropId('mkt_brz'), kind: 'brazier', gx: 170, gy: 244, h: 32 });
  props.push({ id: nextPropId('mkt_bike'), kind: 'bike_rack', gx: 140, gy: 222, h: 34 });
  props.push({ id: nextPropId('mkt_pud1'), kind: 'puddle', gx: 140, gy: 256 });
  props.push({ id: nextPropId('mkt_pud2'), kind: 'puddle', gx: 168, gy: 258 });

  // --- (D) Rail Yard & Industrial Quarter (SW) ---
  setTileRect(tileCodes, 58, 336, 190, 444, 'stone');
  // Parallel rail track grates running west-east
  for (const ry of [356, 368, 396, 408]) {
    setTileRect(tileCodes, 42, ry, 192, ry + 1, 'grate');
  }
  // Parked vintage railcar / streetcar carriages on the tracks!
  props.push({ id: nextPropId('rail_tr1'), kind: 'tram_car', gx: 76, gy: 356, w: 5, d: 1, h: 62 });
  props.push({ id: nextPropId('rail_tr2'), kind: 'tram_car', gx: 138, gy: 368, w: 5, d: 1, h: 62 });
  props.push({ id: nextPropId('rail_tr3'), kind: 'tram_car', gx: 96, gy: 396, w: 5, d: 1, h: 62 });
  props.push({ id: nextPropId('rail_tr4'), kind: 'tram_car', gx: 158, gy: 408, w: 5, d: 1, h: 62 });
  // Brick freight warehouses
  addBuilding(72, 338, 12, 6, 'warehouse', 92, false);
  addBuilding(110, 338, 14, 6, 'warehouse', 96, true);
  addBuilding(150, 338, 10, 6, 'warehouse', 88, false);
  addBuilding(78, 418, 14, 6, 'warehouse', 98, true);
  addBuilding(128, 418, 12, 6, 'warehouse', 90, false);
  for (let cx = 66; cx <= 182; cx += 22) {
    props.push({ id: nextPropId('rail_cr'), kind: 'crate', gx: cx, gy: 378, h: 24 });
    props.push({ id: nextPropId('rail_br'), kind: 'barrel_cluster', gx: cx + 6, gy: 382, h: 24 });
    if (cx % 44 === 22) {
      props.push({ id: nextPropId('rail_hc'), kind: 'handcart', gx: cx + 12, gy: 379, h: 32 });
      props.push({ id: nextPropId('rail_brz'), kind: 'brazier', gx: cx - 3, gy: 380, h: 32 });
    }
    addLamp(cx, 352, '#d89b45', 165, false);
  }
  props.push({ id: nextPropId('rail_nt'), kind: 'notice_board', gx: 102, gy: 376, h: 52 });
  props.push({ id: nextPropId('rail_ph'), kind: 'phone_booth', gx: 124, gy: 376, h: 68 });
  props.push({ id: nextPropId('rail_hyd'), kind: 'hydrant', gx: 146, gy: 376, h: 24 });
  props.push({ id: nextPropId('rail_cask'), kind: 'cask_rack', gx: 162, gy: 344, h: 42 });

  // --- (E) Silent Cemetery & South Gate (South) ---
  setTileRect(tileCodes, 208, 316, 330, 442, 'mud');
  setTileRect(tileCodes, 246, 300, 253, 463, 'cobble'); // South gate axis
  setTileRect(tileCodes, 212, 370, 326, 376, 'stone');
  // Iron fence perimeter around memorial ground
  for (let gx = 212; gx <= 324; gx += 12) {
    if (Math.abs(gx - 249) > 8) {
      props.push({ id: nextPropId('cem_fn'), kind: 'iron_fence', gx, gy: 316, w: 3, d: 1, h: 36 });
      props.push({ id: nextPropId('cem_fs'), kind: 'iron_fence', gx, gy: 440, w: 3, d: 1, h: 36 });
    }
  }
  props.push({ id: nextPropId('cem_mon'), kind: 'statue', gx: 274, gy: 362, h: 72 });
  props.push({ id: nextPropId('cem_pl1'), kind: 'planter_box', gx: 268, gy: 368, h: 22 });
  props.push({ id: nextPropId('cem_pl2'), kind: 'planter_box', gx: 280, gy: 368, h: 22 });
  props.push({ id: nextPropId('cem_bn1'), kind: 'bench', gx: 260, gy: 372, h: 14 });
  props.push({ id: nextPropId('cem_bn2'), kind: 'bench', gx: 288, gy: 372, h: 14 });
  props.push({ id: nextPropId('cem_brz1'), kind: 'brazier', gx: 243, gy: 318, h: 32 });
  props.push({ id: nextPropId('cem_brz2'), kind: 'brazier', gx: 256, gy: 318, h: 32 });
  for (let gy = 328; gy <= 432; gy += 14) {
    for (let gx = 218; gx <= 322; gx += 14) {
      if (Math.abs(gx - 249) < 10 || Math.abs(gy - 373) < 8) continue;
      if (hash2(gx, gy, 41) > 0.68) {
        addTree(gx, gy, gx + gy);
      } else if (hash2(gx, gy, 43) > 0.25) {
        props.push({ id: nextPropId('cem_gv'), kind: 'gravestone', gx, gy, h: 36 });
      }
    }
  }
  addLamp(244, 340, '#8ba89c', 165, false);
  addLamp(255, 340, '#8ba89c', 165, false);
  addLamp(244, 410, '#8ba89c', 165, false);
  addLamp(255, 410, '#8ba89c', 165, false);

  // --- (F) Old Town Inner Loop & West Courtyard Archway Entrance Showcase ---
  // Immediately greets players walking out of the starting yard!
  props.push({ id: nextPropId('ot_news'), kind: 'newsstand', gx: 208, gy: 221, h: 68 });
  props.push({ id: nextPropId('ot_ph'), kind: 'phone_booth', gx: 208, gy: 230, h: 68 });
  props.push({ id: nextPropId('ot_mail'), kind: 'mail_pillar', gx: 211, gy: 229, h: 48 });
  props.push({ id: nextPropId('ot_brz1'), kind: 'brazier', gx: 211, gy: 222, h: 32 });
  props.push({ id: nextPropId('ot_pl1'), kind: 'planter_box', gx: 200, gy: 221, h: 22 });
  props.push({ id: nextPropId('ot_pl2'), kind: 'planter_box', gx: 200, gy: 230, h: 22 });
  props.push({ id: nextPropId('ot_bn1'), kind: 'bench', gx: 199, gy: 225, h: 14 });
  props.push({ id: nextPropId('ot_hyd'), kind: 'hydrant', gx: 198, gy: 242, h: 24 });
  props.push({ id: nextPropId('ot_bike'), kind: 'bike_rack', gx: 200, gy: 212, h: 34 });
  props.push({ id: nextPropId('ot_nt'), kind: 'notice_board', gx: 204, gy: 208, h: 52 });
  props.push({ id: nextPropId('ot_tram_w'), kind: 'tram_car', gx: 190, gy: 247, w: 5, d: 1, h: 62 });
  props.push({ id: nextPropId('ot_tram_e'), kind: 'tram_car', gx: 306, gy: 251, w: 5, d: 1, h: 62 });
  props.push({ id: nextPropId('ot_tram_n'), kind: 'tram_car', gx: 247, gy: 184, w: 1, d: 5, h: 62 });
  props.push({ id: nextPropId('ot_tram_s'), kind: 'tram_car', gx: 251, gy: 302, w: 1, d: 5, h: 62 });
  // Loop corner accent furnishings
  props.push({ id: nextPropId('ot_c_nw'), kind: 'phone_booth', gx: 197, gy: 200, h: 68 });
  props.push({ id: nextPropId('ot_c_ne'), kind: 'mail_pillar', gx: 301, gy: 200, h: 48 });
  props.push({ id: nextPropId('ot_c_sw'), kind: 'newsstand', gx: 197, gy: 292, h: 68 });
  props.push({ id: nextPropId('ot_c_se'), kind: 'handcart', gx: 301, gy: 292, h: 32 });
  lights.push({ id: nextLightId(), gx: 211.5, gy: 222.5, radius: 135, color: '#f09446', intensity: 0.72, flicker: true });

  // 8. Procedural Urban Townhouse Blocks filling remaining city grid cleanly
  // Ensures zero empty void inside city walls while preserving clear streets
  const blockSize = 32;
  for (let by = 52; by <= 440; by += blockSize) {
    for (let bx = 52; bx <= 410; bx += blockSize) {
      const cx = bx + blockSize * 0.5;
      const cy = by + blockSize * 0.5;

      // Skip Central Historic Core (4 story districts + inner loop)
      if (cx > 190 && cx < 308 && cy > 190 && cy < 305) continue;
      // Skip Fogbell River & Harbor Bay
      if (cx > 346 && cy > 170) continue;
      if (cx > 342 && cx < 374) continue;
      // Skip special plazas & rail yard & cemetery centers
      if (cx > 128 && cx < 194 && cy > 58 && cy < 168) continue; // Cathedral plaza
      if (cx > 286 && cx < 350 && cy > 62 && cy < 170) continue; // Civic plaza
      if (cx > 116 && cx < 192 && cy > 210 && cy < 292) continue; // Market square
      if (cx > 54 && cx < 198 && cy > 328 && cy < 448) continue; // Rail yard
      if (cx > 204 && cx < 338 && cy > 308 && cy < 448) continue; // Cemetery
      // Skip major arterial boulevards
      if (Math.abs(cx - 249.5) < 16 || Math.abs(cy - 249.5) < 16) continue;
      if (Math.abs(cx - 111.5) < 12 || Math.abs(cy - 111.5) < 12) continue;
      if (Math.abs(cy - 387.5) < 12) continue;

      // Place cobbled sub-street frame + 1–2 atmospheric European building silhouettes
      setTileRect(tileCodes, bx, by, bx + 24, by + 24, 'cobble');
      const r = hash2(bx, by, 707);
      const variant: IsoProp['spriteVariant'] =
        bx > 315
          ? 'warehouse'
          : r > 0.65
          ? 'gabled_shop'
          : r > 0.25
          ? 'townhouse'
          : 'warehouse';
      const w = 5 + Math.floor(hash2(bx, by, 708) * 3);
      const d = 4 + Math.floor(hash2(bx, by, 709) * 2);
      const h = 88 + Math.floor(hash2(bx, by, 710) * 34);
      addBuilding(bx + 3, by + 3, w, d, variant, h, r > 0.35);

      if (hash2(bx, by, 711) > 0.35) {
        addBuilding(bx + 13, by + 13, 5, 4, variant === 'warehouse' ? 'warehouse' : 'townhouse', h - 8, r > 0.5);
      }

      if (hash2(bx, by, 712) > 0.36) {
        addTree(bx + 19, by + 4, bx + by);
      }
      if (hash2(bx, by, 713) > 0.45) {
        addLamp(bx + 2, by + 14, bx > 315 ? '#5f9e8e' : '#e3a54c', 165, false);
      }
      if (hash2(bx, by, 714) > 0.58) {
        props.push({ id: nextPropId('m_pud'), kind: 'puddle', gx: bx + 10, gy: by + 21 });
      }
      // Rich block-level street furniture (varied deterministically by hash)
      const fRoll = hash2(bx, by, 715);
      if (variant === 'warehouse') {
        props.push({ id: nextPropId('m_cr'), kind: 'crate', gx: bx + 3, gy: by + 19, h: 24 });
        if (fRoll > 0.4) {
          props.push({ id: nextPropId('m_bar'), kind: 'barrel_cluster', gx: bx + 5, gy: by + 21, h: 24 });
        }
        if (fRoll > 0.65) {
          props.push({ id: nextPropId('m_hc'), kind: 'handcart', gx: bx + 20, gy: by + 18, h: 32 });
        }
      } else {
        props.push({ id: nextPropId('m_pl'), kind: 'planter_box', gx: bx + 2, gy: by + 9, h: 22 });
        if (fRoll > 0.72) {
          props.push({ id: nextPropId('m_news'), kind: 'newsstand', gx: bx + 20, gy: by + 19, h: 68 });
        } else if (fRoll > 0.52) {
          props.push({ id: nextPropId('m_mail'), kind: 'mail_pillar', gx: bx + 21, gy: by + 18, h: 48 });
        } else if (fRoll > 0.34) {
          props.push({ id: nextPropId('m_ph'), kind: 'phone_booth', gx: bx + 21, gy: by + 18, h: 68 });
        } else {
          props.push({ id: nextPropId('m_nt'), kind: 'notice_board', gx: bx + 20, gy: by + 18, h: 52 });
        }
        if (hash2(bx, by, 716) > 0.55) {
          props.push({ id: nextPropId('m_bn'), kind: 'bench', gx: bx + 11, gy: by + 4, h: 14 });
        }
        if (hash2(bx, by, 717) > 0.5) {
          props.push({ id: nextPropId('m_hyd'), kind: 'hydrant', gx: bx + 1, gy: by + 22, h: 24 });
        }
        if (hash2(bx, by, 718) > 0.68) {
          props.push({ id: nextPropId('m_bk'), kind: 'bike_rack', gx: bx + 16, gy: by + 21, h: 34 });
        }
      }
    }
  }

  // 9. Boulevard Streetlamps, Curbside Furniture & Outskirts Woodland Groves
  for (let i = 48; i <= 452; i += 28) {
    if (i < 194 || i > 304) {
      addLamp(244, i, '#e6ae54', 180, true);
      addLamp(254, i + 10, '#e6ae54', 180, false);
      if (i % 56 === 48) {
        props.push({ id: nextPropId('bv_ns_pl'), kind: 'planter_box', gx: 244, gy: i + 6, h: 22 });
        props.push({ id: nextPropId('bv_ns_bn'), kind: 'bench', gx: 254, gy: i + 18, h: 14 });
        props.push({ id: nextPropId('bv_ns_hy'), kind: 'hydrant', gx: 244, gy: i + 16, h: 24 });
      }
    }
    if (i < 194 || (i > 304 && i < 382)) {
      addLamp(i, 244, '#e6ae54', 180, false);
      addLamp(i + 12, 254, '#e6ae54', 180, true);
      if (i % 56 === 48) {
        props.push({ id: nextPropId('bv_ew_pl'), kind: 'planter_box', gx: i + 6, gy: 244, h: 22 });
        props.push({ id: nextPropId('bv_ew_mail'), kind: 'mail_pillar', gx: i + 4, gy: 254, h: 48 });
      }
    }
  }
  // Old Town Inner Loop Lamps & Curbside Accents
  for (let i = 200; i <= 296; i += 16) {
    addLamp(i, 198, '#e3a54c', 170, false);
    addLamp(i, 296, '#e3a54c', 170, false);
    addLamp(198, i, '#e3a54c', 170, false);
    addLamp(301, i, '#e3a54c', 170, false);
    if (i % 32 === 8) {
      props.push({ id: nextPropId('lp_pl_n'), kind: 'planter_box', gx: i + 4, gy: 198, h: 22 });
      props.push({ id: nextPropId('lp_pl_s'), kind: 'planter_box', gx: i + 4, gy: 296, h: 22 });
    }
  }
  // City Gatehouse Watch Braziers & Customs Posts
  for (const [gx, gy] of [
    [243, 38],
    [255, 38],
    [243, 458],
    [255, 458],
    [38, 243],
    [38, 255],
  ]) {
    props.push({ id: nextPropId('gt_brz'), kind: 'brazier', gx, gy, h: 32 });
    lights.push({ id: nextLightId(), gx: gx + 0.5, gy: gy + 0.5, radius: 135, color: '#f09446', intensity: 0.75, flicker: true });
  }
  props.push({ id: nextPropId('gt_n_nt'), kind: 'notice_board', gx: 241, gy: 40, h: 52 });
  props.push({ id: nextPropId('gt_s_nt'), kind: 'notice_board', gx: 257, gy: 456, h: 52 });
  props.push({ id: nextPropId('gt_w_nt'), kind: 'notice_board', gx: 40, gy: 241, h: 52 });
  props.push({ id: nextPropId('gt_w_hc'), kind: 'handcart', gx: 42, gy: 256, h: 32 });

  // Outskirts birch & chestnut forest fringe
  for (let gx = 8; gx < S - 8; gx += 18) {
    for (let gy = 8; gy < S - 8; gy += 18) {
      const insideCity = gx > 26 && gx < 474 && gy > 26 && gy < 474;
      if (insideCity) continue;
      if (Math.abs(gx - 249.5) < 12 || Math.abs(gy - 249.5) < 12) continue;
      if (gx > 350 && gy > 170) continue; // open sea
      if (hash2(gx, gy, 919) > 0.42) {
        addTree(gx + Math.floor(hash2(gx, gy, 920) * 6), gy + Math.floor(hash2(gx, gy, 921) * 6), gx);
      }
    }
  }

  // 10. Directional Street Signposts at every key intersection, gatehouse, bridge & core exit
  addSign('sp_yard_exit', '旧院西拱门路牌', 213, 224, [
    '→ 东入：旧院北巷（初始调查区）',
    '← 西行 65 格：旧石市集与纺织坊',
    '↑ 北行 95 格：大教堂广场与北城门',
    '↓ 南行 145 格：静默墓园与南城门',
  ]);
  addSign('sp_old_nw', '旧城环道西北口', 201, 202, [
    '↑ 北行 85 格：大教堂与老学区',
    '← 西行 70 格：旧石市集与公会厅',
    '→ 东行 135 格：市政官署与银行街',
  ]);
  addSign('sp_old_ne', '旧城环道东北口', 298, 202, [
    '↑ 北行 80 格：市政官署与银行街',
    '→ 东行 90 格：雾钟河石桥与深水外港',
    '↓ 南行 55 格：旧钟楼公园外围',
  ]);
  addSign('sp_old_sw', '旧城环道西南口', 201, 293, [
    '← 西行 75 格：铁路货运站与工坊区',
    '↓ 南行 80 格：静默墓园与南城门',
    '↑ 北行 65 格：旧院西拱门入口',
  ]);
  addSign('sp_old_se', '旧城环道东南口', 298, 293, [
    '→ 东行 95 格：深水防波堤与灯塔海角',
    '↓ 南行 80 格：静默墓园与南城门',
    '← 西行 165 格：铁路货运站',
  ]);
  addSign('sp_axis_north', '钟楼北大道交叉口', 245, 114, [
    '↑ 北行 78 格：北城石门与环墙郊野',
    '← 西行 90 格：大教堂广场',
    '→ 东行 85 格：市政官署与喷泉花园',
    '↓ 南行 90 格：中央旧城核心（旧院北巷）',
  ]);
  addSign('sp_axis_south', '钟楼南大道墓园口', 245, 372, [
    '↓ 南行 92 格：旧城南门与南郊林地',
    '← 西行 115 格：铁路货运与蒸汽工坊',
    '→ 东行 135 格：东南深水防波堤',
    '↑ 北行 80 格：中央旧城核心',
  ]);
  addSign('sp_market', '旧石市集中心路牌', 150, 244, [
    '↑ 北行 120 格：大教堂与老学区',
    '↓ 南行 140 格：铁路货运站',
    '→ 东行 63 格：旧院西拱门',
    '← 西行 116 格：西城门',
  ]);
  addSign('sp_bridge_mid', '雾钟河中桥桥头', 350, 173, [
    '← 西行 35 格：市政官署与银行街',
    '→ 东行 40 格：东岸海关仓与码头栈桥',
    '↓ 南行 135 格：灯塔海角与深水防波堤',
  ]);
  addSign('sp_cathedral', '大教堂广场导览牌', 156, 160, [
    '↑ 北方：双塔雾钟大教堂正立面',
    '→ 东行 92 格：钟楼北大道',
    '↓ 南行 95 格：旧石市集与纺织坊',
  ]);
  addSign('sp_civic', '市政广场导览牌', 316, 158, [
    '↑ 北方：市政官署与雾钟银行大楼',
    '← 西行 68 格：钟楼北大道',
    '→ 东行 36 格：雾钟河石桥',
  ]);
  addSign('sp_railyard', '货运站月台路牌', 120, 384, [
    '↑ 北行 130 格：旧石市集',
    '→ 东行 130 格：静默墓园与南门大道',
    '↓ 南方：红砖货仓与调车线',
  ]);
  addSign('sp_lighthouse', '灯塔防波堤路牌', 392, 420, [
    '→ 东行 66 格：东南海角灯塔',
    '↑ 北行 125 格：深水泊船栈桥',
    '← 西行 140 格：静默墓园',
  ]);
  addSign('sp_gate_north', '北城门楼路牌', 244, 42, [
    '↓ 南入：钟楼北大道（直通旧城核心）',
    '↑ 北出：林荫郊野',
  ]);
  addSign('sp_gate_south', '南城门楼路牌', 244, 456, [
    '↑ 北入：静默墓园与钟楼大道',
    '↓ 南出：南郊荒地',
  ]);
  addSign('sp_gate_west', '西城门楼路牌', 42, 244, [
    '→ 东入：旧石市集与中央旧城',
    '← 西出：西郊林道',
  ]);
}

/**
 * Lazily bakes a crisp 500x500 (1px/tile) 1940s ink-and-parchment cartography canvas
 * shared instantaneously by both the live corner Minimap and the Full-City Map Modal.
 */
export function bakeCityCartographyCanvas(tileCodes: Uint8Array): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = CITY_GRID_SIZE;
  canvas.height = CITY_GRID_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(CITY_GRID_SIZE, CITY_GRID_SIZE);
  const data = img.data;

  // Muted 1940s European woodcut archival cartography RGB palette
  const palette: Record<number, [number, number, number]> = {
    0: [198, 182, 148], // cobble — warm parchment avenues
    1: [152, 138, 114], // stone — plazas & paving
    2: [122, 98, 70],   // wood — harbor piers
    3: [74, 80, 62],    // mud — outskirts / parks / cemetery
    4: [34, 62, 78],    // water — steel-teal sea & river
    5: [134, 66, 56],   // carpet — cellar rug landmark
    6: [96, 102, 106],  // grate — rail tracks / storm drains
    7: [42, 36, 30],    // wall — city walls & building footprints
    8: [24, 21, 18],    // void
  };

  for (let y = 0; y < CITY_GRID_SIZE; y++) {
    const rowOff = y * CITY_GRID_SIZE;
    for (let x = 0; x < CITY_GRID_SIZE; x++) {
      const code = tileCodes[rowOff + x];
      const rgb = palette[code] ?? palette[8];
      // Subtle paper grain modulation
      const grain = ((Math.imul(x, 19) ^ Math.imul(y, 37)) & 7) - 3;
      const p = (rowOff + x) * 4;
      data[p] = Math.max(0, Math.min(255, rgb[0] + grain));
      data[p + 1] = Math.max(0, Math.min(255, rgb[1] + grain));
      data[p + 2] = Math.max(0, Math.min(255, rgb[2] + grain));
      data[p + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}
