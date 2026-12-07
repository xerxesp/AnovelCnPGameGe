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

export type IsoSpriteKey =
  // Characters (9 full cast)
  | 'char_protagonist'
  | 'char_friend'
  | 'char_judge'
  | 'char_phd'
  | 'char_neighbor'
  | 'char_astro'
  | 'char_streamer'
  | 'char_captain'
  | 'char_blogger'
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
  | 'prop_crates';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Natural horizontal facing direction in the source illustration (1 = right, -1 = left) */
  defaultFacing: 1 | -1;
}

interface CellSpec {
  key: IsoSpriteKey;
  col: 0 | 1;
  row: 0 | 1;
  defaultFacing: 1 | -1;
  /** Remove all enclosed pure-white gaps (ideal for spokes, rigging, bench slats, open frames) */
  removeAllInteriorWhite: boolean;
  /** Minimum pixel count for interior pure-white pockets when removeAllInteriorWhite is false */
  minInteriorPocketPx?: number;
}

interface SheetSpec {
  url: string;
  cells: CellSpec[];
}

const SHEET_SPECS: SheetSpec[] = [
  {
    url: castASheetUrl,
    cells: [
      { key: 'char_protagonist', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_friend', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_judge', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_phd', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 36 },
    ],
  },
  {
    url: castBSheetUrl,
    cells: [
      { key: 'char_neighbor', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_astro', col: 1, row: 0, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 30 },
      { key: 'char_streamer', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 26 },
      { key: 'char_captain', col: 1, row: 1, defaultFacing: -1, removeAllInteriorWhite: false, minInteriorPocketPx: 28 },
    ],
  },
  {
    url: heroPropsSheetUrl,
    cells: [
      { key: 'char_blogger', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 32 },
      { key: 'prop_phone_booth', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_statue', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_bike', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: buildingsSheetUrl,
    cells: [
      { key: 'prop_townhouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_clocktower', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 140 },
      { key: 'prop_freighter', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_cellar_arch', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: propsASheetUrl,
    cells: [
      { key: 'prop_gaslamp', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 80 },
      { key: 'prop_tree', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_tv_radio', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 160 },
      { key: 'prop_sewer_gate', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
  {
    url: propsBSheetUrl,
    cells: [
      { key: 'prop_warehouse', col: 0, row: 0, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_conference_table', col: 1, row: 0, defaultFacing: 1, removeAllInteriorWhite: false, minInteriorPocketPx: 95 },
      { key: 'prop_bench', col: 0, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
      { key: 'prop_crates', col: 1, row: 1, defaultFacing: 1, removeAllInteriorWhite: true },
    ],
  },
];

const spriteCache: Partial<Record<IsoSpriteKey, ProcessedSprite>> = {};
let loadingStarted = false;
const listeners = new Set<() => void>();

/**
 * Flood-fill removes pure white background from a 2x2 cell, clears interior white holes
 * (spokes, rigging, between legs/arms), defringes light JPEG halos against dark nocturnal stone,
 * and returns a tightly cropped offscreen canvas.
 */
function extractCellSprite(
  img: HTMLImageElement,
  spec: CellSpec
): ProcessedSprite | null {
  const halfW = Math.floor(img.naturalWidth / 2);
  const halfH = Math.floor(img.naturalHeight / 2);
  if (halfW <= 8 || halfH <= 8) return null;

  // Slight inset avoids any pixel bleeding across the 2x2 midline
  const padInset = 3;
  const sx = spec.col * halfW + (spec.col === 1 ? padInset : 0);
  const sy = spec.row * halfH + (spec.row === 1 ? padInset : 0);
  const sw = halfW - padInset;
  const sh = halfH - padInset;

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
  const minPocket = spec.removeAllInteriorWhite ? 1 : (spec.minInteriorPocketPx ?? 32);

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
  const cropW = maxX - minX + 1 + pad * 2;
  const cropH = maxY - minY + 1 + pad * 2;
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = cropW;
  finalCanvas.height = cropH;
  const fCtx = finalCanvas.getContext('2d');
  if (!fCtx) return null;

  fCtx.drawImage(
    work,
    minX,
    minY,
    maxX - minX + 1,
    maxY - minY + 1,
    pad,
    pad,
    maxX - minX + 1,
    maxY - minY + 1
  );

  return {
    canvas: finalCanvas,
    width: cropW,
    height: cropH,
    defaultFacing: spec.defaultFacing,
  };
}

/**
 * Kick off asynchronous loading & slicing of all 6 sprite sheets once per session.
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
        const processed = extractCellSprite(img, cell);
        if (processed) {
          spriteCache[cell.key] = processed;
        }
      }
      listeners.forEach((fn) => fn());
    };
    img.src = sheet.url;
  }
}

export function getIsoSprite(key: IsoSpriteKey): ProcessedSprite | null {
  return spriteCache[key] ?? null;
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
