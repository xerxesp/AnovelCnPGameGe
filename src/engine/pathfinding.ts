/**
 * 2.5D Isometric Projection & 8-Directional A* Pathfinding Engine
 */

export interface GridPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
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
  walkable: boolean[][],
  target: GridPoint,
  from: GridPoint,
  maxRadius = 6
): GridPoint | null {
  const height = walkable.length;
  const width = height > 0 ? walkable[0].length : 0;
  const tx = Math.max(0, Math.min(width - 1, Math.round(target.x)));
  const ty = Math.max(0, Math.min(height - 1, Math.round(target.y)));

  if (walkable[ty]?.[tx]) {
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
        if (!isInsideGrid(nx, ny, width, height) || !walkable[ny][nx]) continue;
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

interface AStarNode {
  x: number;
  y: number;
  g: number;
  f: number;
  key: number;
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

/**
 * 8-Directional A* pathfinder with diagonal corner-cutting prevention.
 * Returns a sequence of tile centers (excluding the starting tile) up to the resolved goal.
 */
export function findAStarPath(
  walkable: boolean[][],
  startFloat: GridPoint,
  goalFloat: GridPoint
): GridPoint[] {
  const height = walkable.length;
  const width = height > 0 ? walkable[0].length : 0;
  if (width === 0 || height === 0) return [];

  const start = findNearestWalkable(walkable, startFloat, startFloat, 4);
  const goal = findNearestWalkable(walkable, goalFloat, startFloat, 6);
  if (!start || !goal) return [];
  if (start.x === goal.x && start.y === goal.y) return [];

  const toKey = (x: number, y: number) => y * width + x;
  const startKey = toKey(start.x, start.y);
  const goalKey = toKey(goal.x, goal.y);

  const open: AStarNode[] = [
    {
      x: start.x,
      y: start.y,
      g: 0,
      f: octileHeuristic(start.x, start.y, goal.x, goal.y),
      key: startKey,
    },
  ];
  const gScore = new Map<number, number>([[startKey, 0]]);
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();

  while (open.length > 0) {
    // Pick lowest f-score node
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open[bestIdx];
    open.splice(bestIdx, 1);

    if (current.key === goalKey) {
      const path: GridPoint[] = [];
      let curr: number | undefined = goalKey;
      while (curr !== undefined && curr !== startKey) {
        const py = Math.floor(curr / width);
        const px = curr % width;
        path.push({ x: px, y: py });
        curr = cameFrom.get(curr);
      }
      path.reverse();
      return path;
    }

    if (closed.has(current.key)) continue;
    closed.add(current.key);

    for (const dir of DIRS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (!isInsideGrid(nx, ny, width, height) || !walkable[ny][nx]) continue;

      // Prevent diagonal corner cutting around solid walls/pillars
      if (dir.diag) {
        if (!walkable[current.y][nx] || !walkable[ny][current.x]) continue;
      }

      const nKey = toKey(nx, ny);
      if (closed.has(nKey)) continue;

      const tentativeG = current.g + dir.cost;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, current.key);
        gScore.set(nKey, tentativeG);
        const f = tentativeG + octileHeuristic(nx, ny, goal.x, goal.y);
        open.push({ x: nx, y: ny, g: tentativeG, f, key: nKey });
      }
    }
  }

  return [];
}
