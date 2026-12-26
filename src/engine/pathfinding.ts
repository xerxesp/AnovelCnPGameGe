/**
 * 2.5D Isometric Projection & Binary-Heap 8-Directional A* Pathfinding Engine
 * Optimized for large CRPG cities (500x500+) via WalkabilityGrid interface,
 * binary min-heap open set, and node expansion budget protection.
 */

export interface GridPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Lightweight walkability accessor (avoids cloning 250k-cell matrices) */
export interface WalkabilityGrid {
  readonly width: number;
  readonly height: number;
  isWalkable(x: number, y: number): boolean;
}

export type WalkableSource = boolean[][] | WalkabilityGrid;

function toWalkabilityGrid(src: WalkableSource): WalkabilityGrid {
  if (Array.isArray(src)) {
    const height = src.length;
    const width = height > 0 ? src[0].length : 0;
    return {
      width,
      height,
      isWalkable: (x: number, y: number) => Boolean(src[y]?.[x]),
    };
  }
  return src;
}

/** Standard 2:1 crisp isometric diamond dimensions (logical pixels before camera zoom) */
export const ISO_TILE_W = 72;
export const ISO_TILE_H = 36;

/** Convert fractional or integer grid coordinates to isometric world-space pixels */
export function gridToIso(gx: number, gy: number): ScreenPoint {
  return {
    x: (gx - gy) * (ISO_TILE_W * 0.5),
    y: (gx + gy) * (ISO_TILE_H * 0.5),
  };
}

/** Convert isometric world-space pixels back to fractional grid coordinates */
export function isoToGrid(sx: number, sy: number): GridPoint {
  const halfW = ISO_TILE_W * 0.5;
  const halfH = ISO_TILE_H * 0.5;
  const gx = (sx / halfW + sy / halfH) * 0.5;
  const gy = (sy / halfH - sx / halfW) * 0.5;
  return { x: gx, y: gy };
}

export function isInsideGrid(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && y >= 0 && x < width && y < height;
}

/**
 * Find the closest walkable integer tile to `target`, breaking ties toward `from`.
 */
export function findNearestWalkable(
  source: WalkableSource,
  target: GridPoint,
  from: GridPoint,
  maxRadius = 6
): GridPoint | null {
  const grid = toWalkabilityGrid(source);
  const { width, height } = grid;
  if (width === 0 || height === 0) return null;

  const tx = Math.max(0, Math.min(width - 1, Math.round(target.x)));
  const ty = Math.max(0, Math.min(height - 1, Math.round(target.y)));

  if (grid.isWalkable(tx, ty)) {
    return { x: tx, y: ty };
  }

  let best: GridPoint | null = null;
  let bestScore = Infinity;

  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (!isInsideGrid(nx, ny, width, height) || !grid.isWalkable(nx, ny)) continue;
        const distToTarget = Math.hypot(dx, dy);
        const distToFrom = Math.hypot(nx - from.x, ny - from.y);
        const score = distToTarget * 10 + distToFrom * 0.35;
        if (score < bestScore) {
          bestScore = score;
          best = { x: nx, y: ny };
        }
      }
    }
    if (best) return best;
  }

  return null;
}

interface HeapNode {
  x: number;
  y: number;
  g: number;
  f: number;
  key: number;
}

class MinHeap {
  private data: HeapNode[] = [];

  get size(): number {
    return this.data.length;
  }

  push(node: HeapNode): void {
    const data = this.data;
    data.push(node);
    let idx = data.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (data[parent].f <= data[idx].f) break;
      const tmp = data[parent];
      data[parent] = data[idx];
      data[idx] = tmp;
      idx = parent;
    }
  }

  pop(): HeapNode | undefined {
    const data = this.data;
    if (data.length === 0) return undefined;
    const top = data[0];
    const last = data.pop()!;
    if (data.length > 0) {
      data[0] = last;
      let idx = 0;
      const len = data.length;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && data[left].f < data[smallest].f) smallest = left;
        if (right < len && data[right].f < data[smallest].f) smallest = right;
        if (smallest === idx) break;
        const tmp = data[smallest];
        data[smallest] = data[idx];
        data[idx] = tmp;
        idx = smallest;
      }
    }
    return top;
  }
}

const DIRS: ReadonlyArray<{ dx: number; dy: number; cost: number; diag: boolean }> = [
  { dx: 1, dy: 0, cost: 1, diag: false },
  { dx: -1, dy: 0, cost: 1, diag: false },
  { dx: 0, dy: 1, cost: 1, diag: false },
  { dx: 0, dy: -1, cost: 1, diag: false },
  { dx: 1, dy: 1, cost: 1.4142, diag: true },
  { dx: -1, dy: 1, cost: 1.4142, diag: true },
  { dx: 1, dy: -1, cost: 1.4142, diag: true },
  { dx: -1, dy: -1, cost: 1.4142, diag: true },
];

function octileHeuristic(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return dx + dy + (1.4142 - 2) * Math.min(dx, dy);
}

function reconstructPath(cameFrom: Map<number, number>, endKey: number, startKey: number, width: number): GridPoint[] {
  const path: GridPoint[] = [];
  let curr: number | undefined = endKey;
  while (curr !== undefined && curr !== startKey) {
    const py = Math.floor(curr / width);
    const px = curr - py * width;
    path.push({ x: px, y: py });
    curr = cameFrom.get(curr);
  }
  path.reverse();
  return path;
}

/**
 * 8-Directional Binary-Heap A* pathfinder with diagonal corner-cutting prevention
 * and node expansion budget guard so 500x500 long clicks stay lag-free.
 */
export function findAStarPath(
  source: WalkableSource,
  startFloat: GridPoint,
  goalFloat: GridPoint,
  maxIterations = 3200
): GridPoint[] {
  const grid = toWalkabilityGrid(source);
  const { width, height } = grid;
  if (width === 0 || height === 0) return [];

  const start = findNearestWalkable(grid, startFloat, startFloat, 4);
  const goal = findNearestWalkable(grid, goalFloat, startFloat, 6);
  if (!start || !goal) return [];
  if (start.x === goal.x && start.y === goal.y) return [];

  const toKey = (x: number, y: number) => y * width + x;
  const startKey = toKey(start.x, start.y);
  const goalKey = toKey(goal.x, goal.y);

  const open = new MinHeap();
  const startH = octileHeuristic(start.x, start.y, goal.x, goal.y);
  open.push({ x: start.x, y: start.y, g: 0, f: startH, key: startKey });

  const gScore = new Map<number, number>([[startKey, 0]]);
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();

  let closestKey = startKey;
  let closestH = startH;
  let iterations = 0;

  while (open.size > 0 && iterations < maxIterations) {
    const current = open.pop()!;
    if (current.key === goalKey) {
      return reconstructPath(cameFrom, goalKey, startKey, width);
    }

    if (closed.has(current.key)) continue;
    closed.add(current.key);
    iterations += 1;

    const curH = octileHeuristic(current.x, current.y, goal.x, goal.y);
    if (curH < closestH) {
      closestH = curH;
      closestKey = current.key;
    }

    for (const dir of DIRS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (!isInsideGrid(nx, ny, width, height) || !grid.isWalkable(nx, ny)) continue;

      if (dir.diag) {
        if (!grid.isWalkable(nx, current.y) || !grid.isWalkable(current.x, ny)) continue;
      }

      const nKey = toKey(nx, ny);
      if (closed.has(nKey)) continue;

      const tentativeG = current.g + dir.cost;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, current.key);
        gScore.set(nKey, tentativeG);
        const h = octileHeuristic(nx, ny, goal.x, goal.y);
        open.push({ x: nx, y: ny, g: tentativeG, f: tentativeG + h, key: nKey });
      }
    }
  }

  // Budget reached on very long click across a sprawling city: gracefully steer toward closest frontier
  if (closestKey !== startKey) {
    return reconstructPath(cameFrom, closestKey, startKey, width);
  }

  return [];
}
