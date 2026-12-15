/**
 * 1940s Woodcut Printmaking Isometric Sprite Atlas Loader & Alpha Extractor
 * Slices 2x2 generated sprite sheets on pure white paper into razor-sharp,
 * halo-free, tightly cropped offscreen HTMLCanvasElement sprites for 60fps Canvas 2D rendering.
 */

import castASheetUrl from '../assets/images/iso_sprites_cast_a_1796619645853.jpg';
import castBSheetUrl from '../assets/images/iso_sprites_cast_b_1796619655177.jpg';
import heroPropsSheetUrl from '../assets/images/iso_sprites_hero_props_1796619649891.jpg';
import buildingsSheetUrl from '../assets/images/iso_buildings_atlas_1796619652938.jpg';
import propsASheetUrl from '../assets/images/iso_props_atlas_a_1796619653473.jpg';
import propsBSheetUrl from '../assets/images/iso_props_atlas_b_1796619655150.jpg';
import sceneDetailsAtlasUrl from '../assets/images/iso_scene_details_atlas_1797332634157.jpg';
import walkProtagonistSheetUrl from '../assets/images/walk_sheet_protagonist_1797330245466.jpg';
import walkProtagonistBackSheetUrl from '../assets/images/walk_protagonist_back_1797332633343.jpg';
import walkFriendJudgeSheetUrl from '../assets/images/walk_sheet_friend_judge_1797330244806.jpg';
import walkPhdBloggerSheetUrl from '../assets/images/walk_sheet_phd_blogger_1797330246993.jpg';
import walkNeighborAstroSheetUrl from '../assets/images/walk_sheet_neighbor_astro_1797330249033.jpg';
import walkStreamerCaptainSheetUrl from '../assets/images/walk_sheet_streamer_captain_1797330258051.jpg';

export type CharacterSpriteKey =
  | 'char_protagonist'
  | 'char_friend'
  | 'char_judge'
  | 'char_phd'
  | 'char_neighbor'
  | 'char_astro'
  | 'char_streamer'
  | 'char_captain'
  | 'char_blogger';

export type IsoSpriteKey =
  // Characters (9 full cast)
  | CharacterSpriteKey
  // Scene Landmarks & Interactive Props (15)
  | 'prop_phone_booth'
  | 'prop_statue'
  | 'prop_bike'
  | 'prop_townhouse'
  | 'prop_clocktower'
  | 'prop_freighter'
  | 'prop_cellar_arch'
  | 'prop_gaslamp'
  | 'prop_tree'
  | 'prop_tv_radio'
  | 'prop_sewer_gate'
  | 'prop_warehouse'
  | 'prop_conference_table'
  | 'prop_bench'
  | 'prop_crates'
  | 'prop_archway_gate'
  | 'prop_dossier_stack'
  | 'prop_brick_wall'
  | 'prop_lion_fountain';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Natural horizontal facing direction in the source illustration (1 = right, -1 = left) */
  defaultFacing: 1 | -1;
  /** Optional normalized horizontal pivot ratio (0..1, defaults to 0.5) for jitter-free walk cycles */
  anchorX?: number;
  /** Optional shared reference height across animation frames to keep scale consistent */
  refHeight?: number;
}

interface CellSpec {
  key: IsoSpriteKey;
  col: number;
  row: number;
  defaultFacing: 1 | -1;
  /** Remove all enclosed pure-white gaps (ideal for spokes, rigging, bench slats, open frames) */
  removeAllInteriorWhite: boolean;
  /** Minimum pixel count for interior pure-white pockets when removeAllInteriorWhite is false */
  minInteriorPocketPx?: number;
}

interface SheetSpec {
  url: string;
  cols: number;
  rows: number;
  cells: CellSpec[];
}

interface WalkRowSpec {
  key: CharacterSpriteKey;
  row: number;
  defaultFacing: 1 | -1;
  minInteriorPocketPx: number;
  /** Optional explicit frame playback order across the 4 extracted columns */
  frameOrder?: [number, number, number, number];
}

interface WalkSheetSpec {
  url: string;
  cols: number;
  rows: number;
  entries: WalkRowSpec[];
}

const SHEET_SPECS: SheetSpec[] = [
  {
    url: castASheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_protagonist', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_friend', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_judge', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_phd', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 36 },
    ],
  },
  {
    url: castBSheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_neighbor', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_astro', col: 1, row: 0, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_streamer', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 26 },
      { key: 'char_captain', col: 1, row: 1, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 28 },
    ],
  },
  {
    url: heroPropsSheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'char_blogger', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 32 },
      { key: 'prop_phone_booth', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_statue', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_bike', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: buildingsSheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_townhouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_clocktower', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_freighter', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_cellar_arch', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: propsASheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_gaslamp', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_tree', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_tv_radio', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 160 },
      { key: 'prop_sewer_gate', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: propsBSheetUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_warehouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_conference_table', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 95 },
      { key: 'prop_bench', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_crates', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: sceneDetailsAtlasUrl,
    cols: 2,
    rows: 2,
    cells: [
      { key: 'prop_archway_gate', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_dossier_stack', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 65 },
      { key: 'prop_brick_wall', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_lion_fountain', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 90 },
    ],
  },
];

const WALK_SHEET_SPECS: WalkSheetSpec[] = [
  {
    url: walkProtagonistSheetUrl,
    cols: 4,
    rows: 1,
    entries: [
      { key: 'char_protagonist', row: 0, defaultFacing: 1, minInteriorPocketPx: 22 },
    ],
  },
  {
    url: walkFriendJudgeSheetUrl,
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_friend', row: 0, defaultFacing: 1, minInteriorPocketPx: 18 },
      { key: 'char_judge', row: 1, defaultFacing: 1, minInteriorPocketPx: 18 },
    ],
  },
  {
    url: walkPhdBloggerSheetUrl,
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_phd', row: 0, defaultFacing: 1, minInteriorPocketPx: 20 },
      { key: 'char_blogger', row: 1, defaultFacing: 1, minInteriorPocketPx: 18, frameOrder: [1, 0, 2, 3] },
    ],
  },
  {
    url: walkNeighborAstroSheetUrl,
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_neighbor', row: 0, defaultFacing: 1, minInteriorPocketPx: 18 },
      { key: 'char_astro', row: 1, defaultFacing: 1, minInteriorPocketPx: 20 },
    ],
  },
  {
    url: walkStreamerCaptainSheetUrl,
    cols: 4,
    rows: 2,
    entries: [
      { key: 'char_streamer', row: 0, defaultFacing: 1, minInteriorPocketPx: 16 },
      { key: 'char_captain', row: 1, defaultFacing: 1, minInteriorPocketPx: 18 },
    ],
  },
];

const BACK_WALK_SHEET_SPECS: WalkSheetSpec[] = [
  {
    url: walkProtagonistBackSheetUrl,
    cols: 4,
    rows: 1,
    entries: [
      { key: 'char_protagonist', row: 0, defaultFacing: 1, minInteriorPocketPx: 22 },
    ],
  },
];

const spriteCache: Partial<Record<IsoSpriteKey, ProcessedSprite>> = {};
const walkSpriteCache: Partial<Record<CharacterSpriteKey, ProcessedSprite[]>> = {};
const backWalkSpriteCache: Partial<Record<CharacterSpriteKey, ProcessedSprite[]>> = {};
let loadingStarted = false;
const listeners = new Set<() => void>();

/**
 * Flood-fill removes pure white background from any cols x rows sprite sheet cell,
 * clears interior white holes (spokes, rigging, between legs/arms), defringes light JPEG halos
 * against dark nocturnal stone, and returns a tightly cropped offscreen canvas.
 */
function extractGridCellSprite(
  img: HTMLImageElement,
  col: number,
  row: number,
  cols: number,
  rows: number,
  opts: {
    defaultFacing: 1 | -1;
    removeAllInteriorWhite: boolean;
    minInteriorPocketPx?: number;
    computeTorsoAnchor?: boolean;
  }
): ProcessedSprite | null {
  const cellW = Math.floor(img.naturalWidth / cols);
  const cellH = Math.floor(img.naturalHeight / rows);
  if (cellW <= 8 || cellH <= 8) return null;

  // Slight inset avoids any pixel bleeding across grid midlines
  const padInset = 2;
  const sx = col * cellW + (col > 0 ? padInset : 0);
  const sy = row * cellH + (row > 0 ? padInset : 0);
  const sw = cellW - (col > 0 ? padInset : 0) - (col < cols - 1 ? padInset : 0);
  const sh = cellH - (row > 0 ? padInset : 0) - (row < rows - 1 ? padInset : 0);
  if (sw <= 8 || sh <= 8) return null;

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wCtx = work.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return null;

  wCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = wCtx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const total = sw * sh;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);

  const isExteriorWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const chroma = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= 224 && chroma <= 30;
  };

  // Pass 1: Border BFS flood-fill for all exterior paper pixels
  let qHead = 0;
  let qTail = 0;
  const enqueue = (idx: number) => {
    if (bgMask[idx]) return;
    if (!isExteriorWhite(idx)) return;
    bgMask[idx] = 1;
    queue[qTail++] = idx;
  };

  for (let x = 0; x < sw; x++) {
    enqueue(x);
    enqueue((sh - 1) * sw + x);
  }
  for (let y = 1; y < sh - 1; y++) {
    enqueue(y * sw);
    enqueue(y * sw + (sw - 1));
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % sw;
    const cy = (cur - cx) / sw;
    if (cx > 0) enqueue(cur - 1);
    if (cx < sw - 1) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - sw);
    if (cy < sh - 1) enqueue(cur + sw);
  }

  // Pass 2: Interior pure-white pocket removal (between spokes, legs, bench slats, rigging)
  const visitedInterior = new Uint8Array(total);
  const pocketIndices = new Int32Array(total);
  const minPocket = opts.removeAllInteriorWhite ? 1 : (opts.minInteriorPocketPx ?? 32);

  const isPureInteriorWhite = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    return minC >= 238 && maxC - minC <= 14;
  };

  for (let i = 0; i < total; i++) {
    if (bgMask[i] || visitedInterior[i] || !isPureInteriorWhite(i)) continue;
    let pHead = 0;
    let pTail = 0;
    visitedInterior[i] = 1;
    pocketIndices[pTail++] = i;

    while (pHead < pTail) {
      const cur = pocketIndices[pHead++];
      const cx = cur % sw;
      const cy = (cur - cx) / sw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < sw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - sw : -1,
        cy < sh - 1 ? cur + sw : -1,
      ];
      for (let n = 0; n < 4; n++) {
        const nb = neighbors[n];
        if (nb < 0 || bgMask[nb] || visitedInterior[nb]) continue;
        if (isPureInteriorWhite(nb)) {
          visitedInterior[nb] = 1;
          pocketIndices[pTail++] = nb;
        }
      }
    }

    if (pTail >= minPocket) {
      for (let k = 0; k < pTail; k++) {
        bgMask[pocketIndices[k]] = 1;
      }
    }
  }

  // Pass 3: Apply transparency & anti-aliased dark-ink edge defringing
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Smooth 1px outer contour fringe so white JPEG compression edges never halo on dark stone
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const idx = y * sw + x;
      if (bgMask[idx]) continue;

      const touchesBg =
        bgMask[idx - 1] ||
        bgMask[idx + 1] ||
        bgMask[idx - sw] ||
        bgMask[idx + sw] ||
        bgMask[idx - sw - 1] ||
        bgMask[idx - sw + 1] ||
        bgMask[idx + sw - 1] ||
        bgMask[idx + sw + 1];

      if (!touchesBg) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = maxC - minC;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (lum > 170 && chroma < 38) {
        const fade = Math.max(0, Math.min(1, (236 - lum) / 68));
        data[o] = Math.round(r * 0.45 + 20 * 0.55);
        data[o + 1] = Math.round(g * 0.45 + 22 * 0.55);
        data[o + 2] = Math.round(b * 0.45 + 26 * 0.55);
        data[o + 3] = Math.round(255 * fade);
      } else if (lum > 125 && chroma < 28) {
        data[o] = Math.round(r * 0.72);
        data[o + 1] = Math.round(g * 0.72);
        data[o + 2] = Math.round(b * 0.72);
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  // Pass 4: Compute tight bounding box of non-transparent artwork
  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  const pad = 2;
  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const cropW = contentW + pad * 2;
  const cropH = contentH + pad * 2;

  // Compute upper-body/head horizontal center of mass so walk frames never wobble sideways
  let anchorX: number | undefined;
  if (opts.computeTorsoAnchor) {
    const torsoMaxY = minY + Math.max(8, Math.floor(contentH * 0.42));
    let sumX = 0;
    let count = 0;
    for (let y = minY; y <= torsoMaxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (data[(y * sw + x) * 4 + 3] > 60) {
          sumX += x - minX + pad;
          count++;
        }
      }
    }
    if (count > 0) {
      anchorX = Math.max(0.32, Math.min(0.68, sumX / count / cropW));
    }
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = cropW;
  finalCanvas.height = cropH;
  const fCtx = finalCanvas.getContext('2d');
  if (!fCtx) return null;

  fCtx.drawImage(
    work,
    minX,
    minY,
    contentW,
    contentH,
    pad,
    pad,
    contentW,
    contentH
  );

  return {
    canvas: finalCanvas,
    width: cropW,
    height: cropH,
    defaultFacing: opts.defaultFacing,
    anchorX,
  };
}

/**
 * Kick off asynchronous loading & slicing of all idle/prop atlases AND 4-frame walk-cycle sheets.
 */
export function ensureIsoSpritesLoaded(onUpdate?: () => void): void {
  if (onUpdate) {
    listeners.add(onUpdate);
  }
  if (loadingStarted) return;
  loadingStarted = true;

  for (const sheet of SHEET_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const cell of sheet.cells) {
        const processed = extractGridCellSprite(img, cell.col, cell.row, sheet.cols, sheet.rows, {
          defaultFacing: cell.defaultFacing,
          removeAllInteriorWhite: cell.removeAllInteriorWhite,
          minInteriorPocketPx: cell.minInteriorPocketPx,
        });
        if (processed) {
          spriteCache[cell.key] = processed;
        }
      }
      listeners.forEach((fn) => fn());
    };
    img.src = sheet.url;
  }

  for (const walkSheet of WALK_SHEET_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const entry of walkSheet.entries) {
        const extracted: ProcessedSprite[] = [];
        for (let col = 0; col < walkSheet.cols; col++) {
          const frame = extractGridCellSprite(img, col, entry.row, walkSheet.cols, walkSheet.rows, {
            defaultFacing: entry.defaultFacing,
            removeAllInteriorWhite: false,
            minInteriorPocketPx: entry.minInteriorPocketPx,
            computeTorsoAnchor: true,
          });
          if (frame) extracted.push(frame);
        }
        if (extracted.length > 0) {
          // Normalize reference height across all 4 frames so scale remains rock-steady during strides
          const maxFrameH = Math.max(...extracted.map((f) => f.height));
          extracted.forEach((f) => {
            f.refHeight = maxFrameH;
          });
          const ordered =
            entry.frameOrder && extracted.length === 4
              ? entry.frameOrder.map((idx) => extracted[idx])
              : extracted;
          walkSpriteCache[entry.key] = ordered;
        }
      }
      listeners.forEach((fn) => fn());
    };
    img.src = walkSheet.url;
  }

  for (const walkSheet of BACK_WALK_SHEET_SPECS) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      for (const entry of walkSheet.entries) {
        const extracted: ProcessedSprite[] = [];
        for (let col = 0; col < walkSheet.cols; col++) {
          const frame = extractGridCellSprite(img, col, entry.row, walkSheet.cols, walkSheet.rows, {
            defaultFacing: entry.defaultFacing,
            removeAllInteriorWhite: false,
            minInteriorPocketPx: entry.minInteriorPocketPx,
            computeTorsoAnchor: true,
          });
          if (frame) extracted.push(frame);
        }
        if (extracted.length > 0) {
          const maxFrameH = Math.max(...extracted.map((f) => f.height));
          extracted.forEach((f) => {
            f.refHeight = maxFrameH;
          });
          const ordered =
            entry.frameOrder && extracted.length === 4
              ? entry.frameOrder.map((idx) => extracted[idx])
              : extracted;
          backWalkSpriteCache[entry.key] = ordered;
        }
      }
      listeners.forEach((fn) => fn());
    };
    img.src = walkSheet.url;
  }
}

export function getIsoSprite(key: IsoSpriteKey): ProcessedSprite | null {
  return spriteCache[key] ?? null;
}

export function getIsoWalkFrames(key: IsoSpriteKey): ProcessedSprite[] | null {
  return walkSpriteCache[key as CharacterSpriteKey] ?? null;
}

export function getIsoBackWalkFrames(key: IsoSpriteKey): ProcessedSprite[] | null {
  return backWalkSpriteCache[key as CharacterSpriteKey] ?? null;
}

/**
 * Map any world entity ID to its dedicated 1940s woodcut character or interactive prop sprite.
 */
export function resolveEntitySpriteKey(entityId: string): IsoSpriteKey | null {
  switch (entityId) {
    // NPCs
    case 'ent_yard_neighbor':
      return 'char_neighbor';
    case 'ent_cel_judge':
      return 'char_judge';
    case 'ent_cel_astro':
      return 'char_astro';
    case 'ent_cel_streamer':
      return 'char_streamer';
    case 'ent_cel_phd':
      return 'char_phd';
    case 'ent_cel_friend':
    case 'ent_harbor_friend':
      return 'char_friend';
    case 'ent_park_blogger':
      return 'char_blogger';
    case 'ent_harbor_captain':
      return 'char_captain';

    // Iconic Interactive Scene Objects
    case 'ent_yard_friend_phone':
      return 'prop_phone_booth';
    case 'ent_yard_bike':
      return 'prop_bike';
    case 'ent_cel_tv':
    case 'ent_harbor_radio':
      return 'prop_tv_radio';
    case 'ent_park_sewer':
      return 'prop_sewer_gate';

    default:
      return null;
  }
}
