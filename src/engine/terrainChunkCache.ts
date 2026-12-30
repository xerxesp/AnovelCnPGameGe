import { ISO_TILE_H, ISO_TILE_W } from './pathfinding';

export const TERRAIN_CHUNK_TILES = 16;

const PAD_X = 64;
const PAD_TOP = 96;
const PAD_BOT = 48;

export const TERRAIN_CHUNK_WORLD_W = TERRAIN_CHUNK_TILES * ISO_TILE_W + PAD_X * 2; // 1280
export const TERRAIN_CHUNK_WORLD_H = TERRAIN_CHUNK_TILES * ISO_TILE_H + PAD_TOP + PAD_BOT; // 720

export type TerrainChunkLod = 'hi' | 'lo';

export interface WaterTileCoord {
  gx: number;
  gy: number;
}

export interface BakedTerrainChunk {
  key: string;
  cx: number;
  cy: number;
  lod: TerrainChunkLod;
  canvas: HTMLCanvasElement;
  worldMinX: number;
  worldMinY: number;
  worldW: number;
  worldH: number;
  tileCount: number;
  waterTiles: WaterTileCoord[];
  incomplete: boolean;
  lastBakedAt: number;
  lastUsedFrame: number;
}

export interface ChunkBakeStats {
  tileCount: number;
  waterTiles: WaterTileCoord[];
  incomplete: boolean;
}

const MAX_HI_CHUNKS = 48;
const MAX_LO_CHUNKS = 140;
const REBAKE_COOLDOWN_MS = 750;

export function getTerrainChunkWorldBounds(cx: number, cy: number): {
  cx0: number;
  cy0: number;
  worldMinX: number;
  worldMinY: number;
  worldW: number;
  worldH: number;
} {
  const cx0 = cx * TERRAIN_CHUNK_TILES;
  const cy0 = cy * TERRAIN_CHUNK_TILES;
  const halfW = ISO_TILE_W * 0.5;
  const halfH = ISO_TILE_H * 0.5;
  const minCenterX = (cx0 - (cy0 + TERRAIN_CHUNK_TILES - 1)) * halfW;
  const minCenterY = (cx0 + cy0 + 1) * halfH;
  return {
    cx0,
    cy0,
    worldMinX: minCenterX - halfW - PAD_X,
    worldMinY: minCenterY - halfH - PAD_TOP,
    worldW: TERRAIN_CHUNK_WORLD_W,
    worldH: TERRAIN_CHUNK_WORLD_H,
  };
}

/**
 * Dual-LOD LRU offscreen canvas cache for static 16x16 isometric terrain chunks.
 * Cuts max zoom-out CPU terrain work from ~13,510 tile draws/frame down to ~50 chunk blits.
 */
export class TerrainChunkCache {
  private mapRef: object | null = null;
  private hiCache = new Map<string, BakedTerrainChunk>();
  private loCache = new Map<string, BakedTerrainChunk>();
  private frameSeq = 0;

  public beginFrame(mapIdentity: object): void {
    if (this.mapRef !== mapIdentity) {
      this.clear();
      this.mapRef = mapIdentity;
    }
    this.frameSeq++;
  }

  public getOrBake(
    cx: number,
    cy: number,
    lod: TerrainChunkLod,
    now: number,
    bakeBudget: { remaining: number },
    bakeFn: (ctx: CanvasRenderingContext2D, cx0: number, cy0: number) => ChunkBakeStats
  ): BakedTerrainChunk | null {
    const cache = lod === 'hi' ? this.hiCache : this.loCache;
    const key = `${cx},${cy}`;
    const existing = cache.get(key);

    if (existing) {
      existing.lastUsedFrame = this.frameSeq;
      // Re-bake only if async woodcut/sprite art was still loading earlier and cooldown elapsed
      if (
        existing.incomplete &&
        bakeBudget.remaining > 0 &&
        now - existing.lastBakedAt > REBAKE_COOLDOWN_MS
      ) {
        bakeBudget.remaining--;
        this.bakeIntoEntry(existing, lod, now, bakeFn);
      }
      return existing;
    }

    if (bakeBudget.remaining <= 0) {
      return null;
    }
    bakeBudget.remaining--;

    const bounds = getTerrainChunkWorldBounds(cx, cy);
    const scale = lod === 'hi' ? 1.0 : 0.5;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(bounds.worldW * scale);
    canvas.height = Math.ceil(bounds.worldH * scale);

    const entry: BakedTerrainChunk = {
      key,
      cx,
      cy,
      lod,
      canvas,
      worldMinX: bounds.worldMinX,
      worldMinY: bounds.worldMinY,
      worldW: bounds.worldW,
      worldH: bounds.worldH,
      tileCount: 0,
      waterTiles: [],
      incomplete: false,
      lastBakedAt: now,
      lastUsedFrame: this.frameSeq,
    };

    this.bakeIntoEntry(entry, lod, now, bakeFn);
    cache.set(key, entry);
    this.evictIfNeeded(cache, lod === 'hi' ? MAX_HI_CHUNKS : MAX_LO_CHUNKS);
    return entry;
  }

  private bakeIntoEntry(
    entry: BakedTerrainChunk,
    lod: TerrainChunkLod,
    now: number,
    bakeFn: (ctx: CanvasRenderingContext2D, cx0: number, cy0: number) => ChunkBakeStats
  ): void {
    const ctx = entry.canvas.getContext('2d');
    if (!ctx) return;
    const scale = lod === 'hi' ? 1.0 : 0.5;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-entry.worldMinX, -entry.worldMinY);
    const stats = bakeFn(ctx, entry.cx * TERRAIN_CHUNK_TILES, entry.cy * TERRAIN_CHUNK_TILES);
    ctx.restore();

    entry.tileCount = stats.tileCount;
    entry.waterTiles = stats.waterTiles;
    entry.incomplete = stats.incomplete;
    entry.lastBakedAt = now;
  }

  private evictIfNeeded(cache: Map<string, BakedTerrainChunk>, maxEntries: number): void {
    while (cache.size > maxEntries) {
      let oldestKey: string | null = null;
      let oldestFrame = Infinity;
      for (const [k, v] of cache) {
        if (v.lastUsedFrame < oldestFrame) {
          oldestFrame = v.lastUsedFrame;
          oldestKey = k;
        }
      }
      if (!oldestKey) break;
      const evicted = cache.get(oldestKey);
      if (evicted) {
        evicted.canvas.width = 0;
        evicted.canvas.height = 0;
      }
      cache.delete(oldestKey);
    }
  }

  public clear(): void {
    for (const c of this.hiCache.values()) {
      c.canvas.width = 0;
      c.canvas.height = 0;
    }
    for (const c of this.loCache.values()) {
      c.canvas.width = 0;
      c.canvas.height = 0;
    }
    this.hiCache.clear();
    this.loCache.clear();
  }
}
