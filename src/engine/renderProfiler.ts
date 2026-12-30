/**
 * Zero-UI performance diagnostic ring buffer for Stage 3 profiling.
 * Exposes read-only stats via `window.__FOGBELL_PERF__` without adding any visible HUD chrome
 * or triggering React re-renders.
 */

export interface FrameSample {
  terrainMs: number;
  outskirtsMs?: number;
  macroClutterMs?: number;
  puddlesMs: number;
  shadowsMs?: number;
  entitiesMs: number;
  pixiMs: number;
  labelsMs?: number;
  totalMs: number;
  visibleLights: number;
  visiblePuddles: number;
  visibleTiles: number;
  waterTiles: number;
  usingPixi: boolean;
}

export interface PerfReport {
  frames: number;
  avgTotalMs: number;
  p95TotalMs: number;
  estimatedFps: number;
  avgOutskirtsMs: number;
  avgTerrainMs: number;
  avgMacroClutterMs: number;
  avgPuddlesMs: number;
  avgShadowsMs: number;
  avgEntitiesMs: number;
  avgPixiMs: number;
  avgLabelsMs: number;
  terrainSharePct: number;
  avgVisibleLights: number;
  avgVisiblePuddles: number;
  avgVisibleTiles: number;
  avgWaterTiles: number;
  usingPixi: boolean;
}

const RING_CAPACITY = 120;

const outskirtsBuf = new Float32Array(RING_CAPACITY);
const terrainBuf = new Float32Array(RING_CAPACITY);
const macroClutterBuf = new Float32Array(RING_CAPACITY);
const puddlesBuf = new Float32Array(RING_CAPACITY);
const shadowsBuf = new Float32Array(RING_CAPACITY);
const entitiesBuf = new Float32Array(RING_CAPACITY);
const pixiBuf = new Float32Array(RING_CAPACITY);
const labelsBuf = new Float32Array(RING_CAPACITY);
const totalBuf = new Float32Array(RING_CAPACITY);
const sortScratch = new Float32Array(RING_CAPACITY);

const lightsBuf = new Uint16Array(RING_CAPACITY);
const puddleCntBuf = new Uint16Array(RING_CAPACITY);
const tileCntBuf = new Uint16Array(RING_CAPACITY);
const waterCntBuf = new Uint16Array(RING_CAPACITY);

let writeIdx = 0;
let sampleCount = 0;
let lastUsingPixi = false;

export function recordRenderFrameSample(s: FrameSample): void {
  outskirtsBuf[writeIdx] = s.outskirtsMs ?? 0;
  terrainBuf[writeIdx] = s.terrainMs;
  macroClutterBuf[writeIdx] = s.macroClutterMs ?? 0;
  puddlesBuf[writeIdx] = s.puddlesMs;
  shadowsBuf[writeIdx] = s.shadowsMs ?? 0;
  entitiesBuf[writeIdx] = s.entitiesMs;
  pixiBuf[writeIdx] = s.pixiMs;
  labelsBuf[writeIdx] = s.labelsMs ?? 0;
  totalBuf[writeIdx] = s.totalMs;
  lightsBuf[writeIdx] = s.visibleLights;
  puddleCntBuf[writeIdx] = s.visiblePuddles;
  tileCntBuf[writeIdx] = s.visibleTiles;
  waterCntBuf[writeIdx] = s.waterTiles;
  lastUsingPixi = s.usingPixi;

  writeIdx = (writeIdx + 1) % RING_CAPACITY;
  if (sampleCount < RING_CAPACITY) sampleCount++;
}

export function resetRenderProfiler(): void {
  writeIdx = 0;
  sampleCount = 0;
}

export function getRenderPerfReport(): PerfReport {
  const n = sampleCount;
  if (n === 0) {
    return {
      frames: 0,
      avgTotalMs: 0,
      p95TotalMs: 0,
      estimatedFps: 0,
      avgOutskirtsMs: 0,
      avgTerrainMs: 0,
      avgMacroClutterMs: 0,
      avgPuddlesMs: 0,
      avgShadowsMs: 0,
      avgEntitiesMs: 0,
      avgPixiMs: 0,
      avgLabelsMs: 0,
      terrainSharePct: 0,
      avgVisibleLights: 0,
      avgVisiblePuddles: 0,
      avgVisibleTiles: 0,
      avgWaterTiles: 0,
      usingPixi: lastUsingPixi,
    };
  }

  let sOutskirts = 0;
  let sTerrain = 0;
  let sMacroClutter = 0;
  let sPuddles = 0;
  let sShadows = 0;
  let sEntities = 0;
  let sPixi = 0;
  let sLabels = 0;
  let sTotal = 0;
  let sLights = 0;
  let sPuddleCnt = 0;
  let sTiles = 0;
  let sWater = 0;

  for (let i = 0; i < n; i++) {
    sOutskirts += outskirtsBuf[i];
    sTerrain += terrainBuf[i];
    sMacroClutter += macroClutterBuf[i];
    sPuddles += puddlesBuf[i];
    sShadows += shadowsBuf[i];
    sEntities += entitiesBuf[i];
    sPixi += pixiBuf[i];
    sLabels += labelsBuf[i];
    sTotal += totalBuf[i];
    sortScratch[i] = totalBuf[i];
    sLights += lightsBuf[i];
    sPuddleCnt += puddleCntBuf[i];
    sTiles += tileCntBuf[i];
    sWater += waterCntBuf[i];
  }

  const sorted = sortScratch.subarray(0, n);
  sorted.sort();
  const p95Idx = Math.min(n - 1, Math.floor(n * 0.95));
  const avgTotal = sTotal / n;
  const round2 = (v: number) => Math.round(v * 100) / 100;

  return {
    frames: n,
    avgTotalMs: round2(avgTotal),
    p95TotalMs: round2(sorted[p95Idx]),
    estimatedFps: avgTotal > 0.01 ? Math.round(Math.min(240, 1000 / avgTotal)) : 0,
    avgOutskirtsMs: round2(sOutskirts / n),
    avgTerrainMs: round2(sTerrain / n),
    avgMacroClutterMs: round2(sMacroClutter / n),
    avgPuddlesMs: round2(sPuddles / n),
    avgShadowsMs: round2(sShadows / n),
    avgEntitiesMs: round2(sEntities / n),
    avgPixiMs: round2(sPixi / n),
    avgLabelsMs: round2(sLabels / n),
    terrainSharePct: avgTotal > 0.01 ? Math.round((sTerrain / sTotal) * 100) : 0,
    avgVisibleLights: round2(sLights / n),
    avgVisiblePuddles: round2(sPuddleCnt / n),
    avgVisibleTiles: Math.round(sTiles / n),
    avgWaterTiles: Math.round(sWater / n),
    usingPixi: lastUsingPixi,
  };
}

export interface FogbellPerfApi {
  report: () => PerfReport;
  reset: () => void;
  recommendation: () => string;
}

declare global {
  interface Window {
    __FOGBELL_PERF__?: FogbellPerfApi;
  }
}

export function attachRenderProfilerGlobal(): void {
  if (typeof window === 'undefined') return;
  window.__FOGBELL_PERF__ = {
    report: getRenderPerfReport,
    reset: resetRenderProfiler,
    recommendation: () => {
      const r = getRenderPerfReport();
      if (r.frames < 15) return 'Insufficient samples — move around for a second and re-run.';
      if (r.terrainSharePct >= 45 && r.avgTotalMs > 12) {
        return `Terrain loop uses ${r.terrainSharePct}% (${r.avgTerrainMs}ms/${r.avgTotalMs}ms) — Stage 4 chunked terrain baking recommended.`;
      }
      return `Healthy frame budget: avg ${r.avgTotalMs}ms (p95 ${r.p95TotalMs}ms, ~${r.estimatedFps} FPS), terrain share ${r.terrainSharePct}%.`;
    },
  };
}

// Auto-register on module load so DevTools can inspect immediately (even before world mount)
attachRenderProfilerGlobal();
