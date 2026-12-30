import { Texture } from 'pixi.js';

/**
 * Stage 2 reusable GPU Texture bridge for migrating procedural Canvas 2D sprites
 * (isoSprites, groundTextures, mapTextures) onto PixiJS v8 WebGL without duplicate
 * uploads or memory leaks.
 */
const canvasTextureCache = new WeakMap<HTMLCanvasElement, Texture>();

let cachedTextureCount = 0;

/**
 * Returns a memoized PixiJS Texture backed by the given HTMLCanvasElement.
 * Uses a WeakMap so evicted procedural canvases are garbage-collected automatically.
 */
export function getCachedCanvasTexture(canvas: HTMLCanvasElement | null | undefined): Texture {
  if (!canvas || canvas.width === 0 || canvas.height === 0) {
    return Texture.EMPTY;
  }
  const existing = canvasTextureCache.get(canvas);
  if (existing && !existing.destroyed) {
    return existing;
  }
  const tex = Texture.from(canvas);
  canvasTextureCache.set(canvas, tex);
  cachedTextureCount++;
  return tex;
}

/**
 * Marks a previously cached procedural canvas texture for re-upload after its
 * 2D bitmap contents have been mutated.
 */
export function markCanvasTextureDirty(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  const existing = canvasTextureCache.get(canvas);
  if (existing && !existing.destroyed) {
    existing.source.update();
  }
}

export function getCachedCanvasTextureCount(): number {
  return cachedTextureCount;
}
