import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Compass, Lock, Map as MapIcon, MessageSquare, Search, TrainFront, X } from 'lucide-react';
import { CrpgDistrictIcon, CrpgPhaseIcon } from './CrpgIcons';
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DOSSIER_MAP,
  type MapEntityDef,
  type MapId,
} from '../data/crpgWorld';
import {
  ISO_TILE_H,
  ISO_TILE_W,
  findAStarPath,
  findNearestWalkable,
  gridToIso,
  isoToGrid,
  type GridPoint,
} from '../engine/pathfinding';
import {
  formatNocturnalClock,
  getAllUnifiedWorldEntities,
  type TimePhaseVisuals,
} from '../engine/clockSchedule';
import {
  PixiAtmosphereLayer,
  type PixiLightCutout,
  type PixiLightGlow,
  type PixiPuddleShimmer,
} from '../engine/pixiAtmosphere';
import {
  attachRenderProfilerGlobal,
  recordRenderFrameSample,
} from '../engine/renderProfiler';
import {
  TERRAIN_CHUNK_TILES,
  TerrainChunkCache,
  getTerrainChunkWorldBounds,
  type TerrainChunkLod,
  type WaterTileCoord,
} from '../engine/terrainChunkCache';
import {
  CITY_QUARTERS,
  CITY_TRAM_STATIONS,
  DISTRICT_BLUEPRINTS,
  DISTRICT_ORIGINS,
  DISTRICT_SIZES,
  UNIFIED_WORLD_BLUEPRINT,
  computeTramTravelMinutes,
  computeUnifiedWalkable,
  isInsideCellarInterior,
  localToWorldGrid,
  resolveCityQuarter,
  resolveCoreDistrictAt,
  type BenchSpot,
  type CitySignpost,
  type CityTramStation,
  type CorridorGate,
  type IsoProp,
  type LightSource,
  type TileType,
  type UnifiedWorldBlueprint,
} from '../engine/districtMaps';
import type { NpcAttitudeResult } from '../engine/worldEchoEngine';
import {
  getCommandChainForEntity,
  getEntitySabotageSpec,
  getEntitySocialConflict,
  type ChaosFloorKind,
  type ChaosFloorTile,
  type ChaosWorldState,
} from '../engine/chaosSystem';
import type { ChaosSkillId } from '../data/skillArchive';
import {
  ensureIsoSpritesLoaded,
  getIsoSprite,
  getRiggedCharacter,
  resolveEntitySpriteKey,
  type IsoSpriteKey,
  type ProcessedSprite,
  type RiggedCharacterKey,
} from '../engine/isoSprites';
import { drawRiggedCharacter } from '../engine/spriteAnimator';
import {
  SPRITE_PRINT_FILTERS,
  ensureMapArtLoaded,
  getIsoTerrainTile,
} from '../engine/mapTextures';
import {
  ensureGroundTexturesLoaded,
  getGroundDiamondVariant,
  isCentralCrossroadsPlaza,
  isMainBoulevardTile,
  resolveGroundTextureKey,
} from '../engine/groundTextures';
import {
  SKY_SHADOW_PRESETS,
  drawContactAo,
  drawProjectedBoxShadow,
  drawProjectedRigShadow,
  drawProjectedSpriteShadow,
  resolveShadowVector,
  type MovingPointLight,
  type SkyShadowState,
} from '../engine/shadowEngine';
import {
  PATROL_OFFICERS,
  PATROL_OFFICER_WORLD_WAYPOINTS,
  computeTargetTiles,
  type CombatState,
  type PatrolOfficerDef,
} from '../engine/tacticalCombat';
import {
  computeCombatScreenShake,
  computeHitFlash,
  drawCombatScreenOverlay,
  drawCombatSkillAnims,
} from '../engine/combatVfx';
import {
  drawGroundClutterProps,
  drawInfiniteOutskirtsTerrain,
  drawMacroGroundPatches,
  drawOrganicGroundDetails,
  drawOutskirtLandmarks,
  tileHash,
} from '../engine/infiniteGround';
import {
  playDoorTransition,
  playFootstep,
  playTramBellDing,
  updateSpatialAmbience,
  type FootstepSurface,
} from '../utils/sound';
import {
  INTERIOR_ROOMS,
  WORLD_DOORWAYS,
  drawInteriorRoomScene,
  findNearestInteriorNote,
  findNearestInteriorPortal,
  findNearestWorldDoorway,
  isInteriorPointBlocked,
  screenToInteriorGrid,
  type InteriorPortal,
  type InteriorRoomId,
  type WorldDoorway,
} from '../engine/interiorSpaces';
import {
  computeMicroWeatherMod,
  createLivingYardState,
  drawAmbientPedestrian,
  drawLivingTram,
  drawLocalizedYardMist,
  drawStorefrontWetReflection,
  drawStreetSteamWisps,
  getTramGridPos,
  stepLivingYardState,
} from '../engine/livingYardShowcase';
import {
  getPropOcclusionBounds,
  isCircleClear,
  moveCircleWithCollision,
  resolveCirclePosition,
  type WorldCollisionContext,
} from '../engine/collisionShapes';

interface CanvasIsoWorldProps {
  mapId: MapId;
  unlockedMaps: Set<MapId>;
  unlockedTruths: Set<string>;
  activeQuestMaps?: Set<MapId>;
  teleportNonce: number;
  playerGridPos: GridPoint;
  onSyncPlayerPos: (pos: GridPoint) => void;
  onDistrictZoneChange: (nextMap: MapId) => void;
  onTravelToMap?: (mapId: MapId) => void;
  onTramTravel?: (station: CityTramStation, travelMinutes: number) => void;
  onLockedGateInteract: (gate: CorridorGate) => void;
  onInteractEntity: (entity: MapEntityDef) => void;
  onWaitNextPhase: (sourceLabel?: string) => void;
  onOpenWorldMap?: () => void;
  day: number;
  minutes: number;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  interactedEntities: Set<string>;
  verifiedTargetIds: Set<string>;
  completedBranchKeys: Set<string>;
  activeEntityId: string | null;
  npcAttitudes?: Record<string, NpcAttitudeResult>;
  resolvedPoliceIds?: Set<string>;
  combatState?: CombatState | null;
  hoveredCombatEnemyId?: string | null;
  chaosFloorTiles?: ChaosFloorTile[];
  chaosState?: ChaosWorldState | null;
  unlockedChaosSkills?: ChaosSkillId[];
  onEncounterPolice?: (
    officer: PatrolOfficerDef,
    playerWorldPos: GridPoint,
    officerWorldPos: GridPoint
  ) => void;
  onCombatTileClick?: (tile: GridPoint) => void;
  controlsDisabled: boolean;
}

interface ResolvedEntity {
  def: MapEntityDef;
  gx: number;
  gy: number;
  patrolPos?: GridPoint;
  scheduleNote?: string;
  isVisiting?: boolean;
  hasBranchBeacon: boolean;
  hasUnreadDossier: boolean;
  isInteracted: boolean;
  attitude?: NpcAttitudeResult;
  chaosBadges?: Array<{ kind: ChaosSkillId; label: string; color: string }>;
}

interface NpcMotionState {
  gx: number;
  gy: number;
  homeX: number;
  homeY: number;
  patrolClock: number;
  dir: 1 | -1;
  facingBlend: number;
  stridePhase: number;
  walkBlend: number;
  lastStepIndex: number;
}

/**
 * Smooth ease-in / steady-cruise / ease-out patrol progress in [0, 1] with natural
 * pauses at both ends of the patrol route (period = 10.4 seconds).
 */
function samplePatrolProgress(clockSec: number): number {
  const period = 10.4;
  const u = ((clockSec % period) + period) % period;
  const pause = 1.9;
  const walk = (period - pause * 2) * 0.5; // 3.3s each way

  const smooth = (x: number) => x * x * (3 - 2 * x);
  if (u < pause) return 0;
  if (u < pause + walk) return smooth((u - pause) / walk);
  if (u < pause * 2 + walk) return 1;
  return 1 - smooth((u - (pause * 2 + walk)) / walk);
}

interface ClickRipple {
  gx: number;
  gy: number;
  bornAt: number;
}

interface StepRipple {
  gx: number;
  gy: number;
  bornAt: number;
  isPlayer: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  depth: number; // 0.45 (far misty drizzle) .. 1.0 (near crisp streak)
}

interface RainSplash {
  gx: number;
  gy: number;
  phase: number;
  speed: number;
}

interface AtmosphereMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  warm: boolean;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbCss(rgb: [number, number, number], alpha = 1): string {
  const r = Math.round(rgb[0]);
  const g = Math.round(rgb[1]);
  const b = Math.round(rgb[2]);
  return alpha >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

let cachedPuddleBasinStamp: HTMLCanvasElement | null = null;
function getPuddleBasinStamp(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedPuddleBasinStamp) return cachedPuddleBasinStamp;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 48;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(40, 21, 2, 44, 22, 34);
  grad.addColorStop(0, 'rgba(20, 34, 52, 0.72)');
  grad.addColorStop(0.6, 'rgba(14, 24, 38, 0.66)');
  grad.addColorStop(1, 'rgba(8, 15, 24, 0.24)');
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(44, 22, 27, 11.5, -0.06, 0, Math.PI * 2);
  g.ellipse(59, 26, 13, 6.2, 0.24, 0, Math.PI * 2);
  g.fill();
  cachedPuddleBasinStamp = c;
  return c;
}

let cachedPuddleSheenStamp: HTMLCanvasElement | null = null;
function getPuddleSheenStamp(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedPuddleSheenStamp) return cachedPuddleSheenStamp;
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 20;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(20, 10, 1, 20, 10, 14);
  grad.addColorStop(0, 'rgba(232, 186, 110, 1)');
  grad.addColorStop(1, 'rgba(232, 186, 110, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(20, 10, 14, 5.5, -0.06, 0, Math.PI * 2);
  g.fill();
  cachedPuddleSheenStamp = c;
  return c;
}

let cachedArchivalGrainCanvas: HTMLCanvasElement | null = null;
function getArchivalGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedArchivalGrainCanvas) return cachedArchivalGrainCanvas;
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(size, size);
  const data = img.data;
  let seed = 19471109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < data.length; i += 4) {
    const v = 108 + Math.floor((rand() - 0.5) * 90);
    data[i] = v + 6;
    data[i + 1] = v + 2;
    data[i + 2] = v - 6;
    data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Subtle diagonal copperplate woodcut etching hatching
  g.strokeStyle = 'rgba(22, 18, 14, 0.22)';
  g.lineWidth = 0.7;
  for (let x = -size; x < size * 2; x += 12) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + size * 0.45, size);
    g.stroke();
  }
  cachedArchivalGrainCanvas = c;
  return c;
}

/** Soft drifting 1940s woodcut-style smoke / steam plume rising from chimneys, winches & stoves. */
function drawRisingSmokePlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  now: number,
  seed: number,
  opts: { count?: number; rise?: number; radius?: number; color?: string; alpha?: number } = {}
) {
  const count = opts.count ?? 4;
  const rise = opts.rise ?? 42;
  const baseR = opts.radius ?? 6.5;
  const color = opts.color ?? '196, 208, 220';
  const maxAlpha = opts.alpha ?? 0.26;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const t = ((now * 0.00028 + seed * 0.37 + i / count) % 1 + 1) % 1;
    const sway = Math.sin(now * 0.0014 + seed * 2.1 + i * 1.7) * (4 + t * 14) + t * 16;
    const px = x + sway;
    const py = y - t * rise;
    const r = baseR * (0.65 + t * 1.55);
    const a = maxAlpha * Math.sin(t * Math.PI);
    if (a <= 0.01) continue;
    const pg = ctx.createRadialGradient(px, py, 1, px, py, r);
    pg.addColorStop(0, `rgba(${color}, ${a.toFixed(3)})`);
    pg.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.15, r * 0.85, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 1940s European woodcut sidewalk greenery bed (绿化带) rendered via crisp hand-inked
 * isometric sprites (long boulevard hedge median or compact square pocket flowerbed)
 * with soft ground contact occlusion and subtle rain-damp tint.
 */
function drawSidewalkGreeneryBed(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  orient: 'ns' | 'ew',
  gx: number,
  gy: number,
  _now: number,
  compact = false
) {
  const spriteKey: IsoSpriteKey = compact ? 'prop_pocket_flowerbed' : 'prop_greenery_strip';
  const sprite = getIsoSprite(spriteKey);

  ctx.save();
  // Soft ambient occlusion beneath the dressed limestone planter curb
  ctx.fillStyle = 'rgba(5, 8, 12, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4.5, compact ? 22 : 28, compact ? 10 : 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprite) {
    // prop_greenery_strip runs SW->NE (ns) by default; flipX aligns it NW->SE (ew)
    const flipX = compact ? ((gx + gy) & 1) === 1 : orient === 'ew';
    const targetW = compact ? 52 : 66;
    const anchorY = cy + (compact ? 17 : 18);
    drawAnchoredSprite(ctx, sprite, cx, anchorY, { targetW, flipX, alpha: 0.94, skipRim: true });
    ctx.restore();
    return;
  }

  // Minimal slate-limestone loading fallback (never flat bright green dots)
  const hw = ISO_TILE_W * 0.34;
  const hh = ISO_TILE_H * 0.34;
  ctx.fillStyle = '#383a36';
  ctx.strokeStyle = 'rgba(200, 194, 176, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** 1940s engraved cast-iron street manhole cover or recessed roadside storm drain grate */
function drawStreetUtilityMetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'manhole' | 'drain_ns' | 'drain_ew'
) {
  ctx.save();
  if (kind === 'manhole') {
    const sprite = getIsoSprite('prop_manhole_cover');
    if (sprite) {
      const targetW = 32;
      const drawH = (sprite.height / sprite.width) * targetW;
      drawAnchoredSprite(ctx, sprite, x, y + drawH * 0.5, { targetW, alpha: 0.88, skipRim: true });
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#2b3038';
    ctx.strokeStyle = 'rgba(162, 172, 184, 0.28)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(x, y, 8.2, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const sprite = getIsoSprite('prop_iron_tree_grate');
    if (sprite) {
      const targetW = 28;
      const drawH = (sprite.height / sprite.width) * targetW;
      drawAnchoredSprite(ctx, sprite, x, y + drawH * 0.5, {
        targetW,
        flipX: kind === 'drain_ew',
        alpha: 0.9,
        skipRim: true,
      });
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(12, 16, 20, 0.82)';
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

interface RenderItem {
  depth: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  draw: (ctx: CanvasRenderingContext2D, now: number) => void;
}

interface IsoSortScratch {
  largeIdx: number[];
  edgeHead: number[];
  edgeTo: number[];
  edgeNext: number[];
  visit: number[];
  order: RenderItem[];
}

/**
 * Exact cycle-safe isometric painter's-algorithm sort for mixed 1x1 actors and multi-tile buildings/walls.
 * Base order uses scalar footprint-center depth; overlapping iso-X pairs involving any multi-tile item
 * enforce strict AABB separation (A.x1 <= B.x0 or A.y1 <= B.y0 => A behind B) via DFS topological sort.
 */
function sortRenderQueueIso(queue: RenderItem[], scratch: IsoSortScratch): void {
  const n = queue.length;
  if (n <= 1) return;

  queue.sort((a, b) => a.depth - b.depth);

  const largeIdx = scratch.largeIdx;
  largeIdx.length = 0;
  for (let i = 0; i < n; i++) {
    const it = queue[i];
    if (it.x1 - it.x0 > 1.05 || it.y1 - it.y0 > 1.05) {
      largeIdx.push(i);
    }
  }
  if (largeIdx.length === 0) return;

  const edgeHead = scratch.edgeHead;
  const edgeTo = scratch.edgeTo;
  const edgeNext = scratch.edgeNext;
  const visit = scratch.visit;
  if (edgeHead.length < n) {
    edgeHead.length = n;
    visit.length = n;
  }
  for (let i = 0; i < n; i++) {
    edgeHead[i] = -1;
    visit[i] = 0;
  }
  edgeTo.length = 0;
  edgeNext.length = 0;

  const eps = 0.04;
  let hasAnyEdge = false;
  const addPrereq = (before: number, after: number) => {
    edgeTo.push(before);
    edgeNext.push(edgeHead[after]);
    edgeHead[after] = edgeTo.length - 1;
    hasAnyEdge = true;
  };

  for (let li = 0; li < largeIdx.length; li++) {
    const aIdx = largeIdx[li];
    const a = queue[aIdx];
    const aMinIsoX = a.x0 - a.y1;
    const aMaxIsoX = a.x1 - a.y0;
    for (let bIdx = 0; bIdx < n; bIdx++) {
      if (bIdx === aIdx) continue;
      const b = queue[bIdx];
      const bIsLarge = b.x1 - b.x0 > 1.05 || b.y1 - b.y0 > 1.05;
      if (bIsLarge && bIdx < aIdx) continue;

      const bMinIsoX = b.x0 - b.y1;
      const bMaxIsoX = b.x1 - b.y0;
      if (aMaxIsoX <= bMinIsoX + eps || bMaxIsoX <= aMinIsoX + eps) continue;

      const aBehindB = a.x1 <= b.x0 + eps || a.y1 <= b.y0 + eps;
      const bBehindA = b.x1 <= a.x0 + eps || b.y1 <= a.y0 + eps;
      if (aBehindB && !bBehindA) {
        addPrereq(aIdx, bIdx);
      } else if (bBehindA && !aBehindB) {
        addPrereq(bIdx, aIdx);
      }
    }
  }
  if (!hasAnyEdge) return;

  const order = scratch.order;
  order.length = 0;
  const dfs = (idx: number) => {
    if (visit[idx] !== 0) return;
    visit[idx] = 1;
    for (let e = edgeHead[idx]; e !== -1; e = edgeNext[e]) {
      dfs(edgeTo[e]);
    }
    visit[idx] = 2;
    order.push(queue[idx]);
  };
  for (let i = 0; i < n; i++) {
    if (visit[i] === 0) dfs(i);
  }
  for (let i = 0; i < n; i++) {
    queue[i] = order[i];
  }
}

const TILE_PALETTES: Record<
  TileType,
  { fillA: string; fillB: string; stroke: string; specular?: string }
> = {
  cobble: { fillA: '#232a35', fillB: '#1d232d', stroke: 'rgba(154, 174, 198, 0.13)', specular: 'rgba(218, 188, 134, 0.08)' },
  stone: { fillA: '#2d343e', fillB: '#262d36', stroke: 'rgba(196, 202, 210, 0.14)' },
  wood: { fillA: '#3a2b21', fillB: '#31241c', stroke: 'rgba(198, 158, 112, 0.18)' },
  mud: { fillA: '#1e2420', fillB: '#191f1b', stroke: 'rgba(110, 134, 114, 0.10)' },
  carpet: { fillA: '#422427', fillB: '#381e21', stroke: 'rgba(210, 166, 98, 0.22)' },
  grate: { fillA: '#1f282b', fillB: '#182023', stroke: 'rgba(118, 172, 158, 0.22)' },
  water: { fillA: '#0e1d2b', fillB: '#0b1824', stroke: 'rgba(104, 156, 186, 0.14)' },
  wall: { fillA: '#141920', fillB: '#11161c', stroke: 'rgba(214, 198, 168, 0.05)' },
  void: { fillA: '#080b0f', fillB: '#080b0f', stroke: 'transparent' },
};

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w = ISO_TILE_W,
  h = ISO_TILE_H
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.5);
  ctx.lineTo(cx + w * 0.5, cy);
  ctx.lineTo(cx, cy + h * 0.5);
  ctx.lineTo(cx - w * 0.5, cy);
  ctx.closePath();
}

/**
 * Draw diegetic 1940s woodcut debuff floor decals directly on isometric cobblestones.
 * Works identically during overworld exploration and in-place tactical combat.
 */
function drawChaosFloorTileOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: ChaosFloorKind,
  enhanced: boolean,
  now: number
): void {
  ctx.save();
  if (kind === 'oil_slick') {
    const rad = enhanced ? 32 : 25;
    const og = ctx.createRadialGradient(cx, cy, 3, cx, cy, rad);
    og.addColorStop(0, 'rgba(18, 15, 12, 0.85)');
    og.addColorStop(0.65, 'rgba(54, 42, 24, 0.62)');
    og.addColorStop(1, 'rgba(24, 18, 10, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad, rad * 0.48, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Iridescent antique-brass oil sheen rim
    const sheen = 0.45 + Math.sin(now * 0.0028) * 0.2;
    ctx.strokeStyle = `rgba(212, 174, 88, ${sheen.toFixed(2)})`;
    ctx.lineWidth = enhanced ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy - 1, rad * 0.62, rad * 0.27, -0.1, 0.2, Math.PI * 1.45);
    ctx.stroke();
  } else if (kind === 'broken_glass') {
    const spread = enhanced ? 20 : 15;
    // Soft rubble shadow base
    ctx.fillStyle = 'rgba(26, 28, 30, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, spread + 8, (spread + 6) * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jagged ink-outlined glass shards
    const shards = [
      { dx: -10, dy: -2, s: 7, a: 0.4 },
      { dx: 6, dy: 2, s: 6.5, a: -0.7 },
      { dx: -2, dy: 5, s: 5.5, a: 1.1 },
      { dx: 11, dy: -4, s: 5, a: 0.15 },
      { dx: -12, dy: 4, s: 4.5, a: -0.35 },
      ...(enhanced ? [{ dx: 1, dy: -5, s: 6.5, a: 0.8 }, { dx: 15, dy: 3, s: 5, a: -1.1 }] : []),
    ];
    shards.forEach((sh, i) => {
      const glint = 0.62 + Math.sin(now * 0.005 + i * 1.7) * 0.28;
      ctx.save();
      ctx.translate(cx + sh.dx, cy + sh.dy);
      ctx.rotate(sh.a);
      ctx.fillStyle = `rgba(218, 232, 238, ${glint.toFixed(2)})`;
      ctx.strokeStyle = '#191714';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -sh.s * 0.6);
      ctx.lineTo(sh.s * 0.8, sh.s * 0.35);
      ctx.lineTo(-sh.s * 0.45, sh.s * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (kind === 'gloom_steam') {
    const pulse = 0.9 + Math.sin(now * 0.0032) * 0.1;
    const rad = (enhanced ? 42 : 34) * pulse;
    const gg = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 2, rad);
    gg.addColorStop(0, 'rgba(30, 38, 46, 0.72)');
    gg.addColorStop(0.55, 'rgba(84, 102, 118, 0.42)');
    gg.addColorStop(1, 'rgba(28, 34, 40, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3, rad, rad * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const ang = now * 0.0012 + i * 2.1;
      const sx = cx + Math.cos(ang) * 14;
      const sy = cy - 6 + Math.sin(ang) * 6;
      ctx.fillStyle = 'rgba(182, 200, 212, 0.28)';
      ctx.beginPath();
      ctx.arc(sx, sy, enhanced ? 11 : 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'acid_ink') {
    const rad = enhanced ? 31 : 24;
    const ag = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    ag.addColorStop(0, 'rgba(136, 198, 72, 0.68)');
    ag.addColorStop(0.55, 'rgba(42, 72, 36, 0.62)');
    ag.addColorStop(1, 'rgba(18, 28, 16, 0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad, rad * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bubbling ink-acid droplets
    for (let i = 0; i < (enhanced ? 4 : 3); i++) {
      const cyc = (now * 0.0018 + i * 0.29) % 1;
      const bx = cx + Math.sin(i * 2.3 + 0.4) * 12;
      const by = cy - cyc * 8 + Math.cos(i * 1.6) * 3;
      ctx.globalAlpha = (1 - cyc) * 0.85;
      ctx.fillStyle = '#c4f082';
      ctx.strokeStyle = '#191714';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(bx, by, 2 + cyc * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw a bottom-center anchored 1940s woodcut sprite with optional flip, gait sway, and scale.
 */
function drawAnchoredSprite(
  ctx: CanvasRenderingContext2D,
  sprite: ProcessedSprite,
  anchorX: number,
  anchorY: number,
  opts: {
    targetH?: number;
    targetW?: number;
    flipX?: boolean;
    tiltRad?: number;
    alpha?: number;
    skipRim?: boolean;
  }
) {
  let drawW: number;
  let drawH: number;
  if (opts.targetW && !opts.targetH) {
    drawW = opts.targetW;
    drawH = (sprite.height / sprite.width) * drawW;
  } else if (opts.targetH && !opts.targetW) {
    const scale = opts.targetH / (sprite.refHeight ?? sprite.height);
    drawH = sprite.height * scale;
    drawW = sprite.width * scale;
  } else {
    drawW = opts.targetW ?? sprite.width;
    drawH = opts.targetH ?? sprite.height;
  }

  const pivotX = sprite.anchorX ?? 0.5;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (opts.tiltRad) ctx.rotate(opts.tiltRad);
  if (opts.flipX) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(sprite.canvas, -drawW * pivotX, -drawH, drawW, drawH);
  ctx.restore();
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  wTiles: number,
  dTiles: number,
  heightPx: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor = 'rgba(8, 11, 16, 0.65)'
) {
  const pN = gridToIso(gx, gy);
  const pE = gridToIso(gx + wTiles, gy);
  const pS = gridToIso(gx + wTiles, gy + dTiles);
  const pW = gridToIso(gx, gy + dTiles);

  const yOff = -ISO_TILE_H * 0.5;
  const nX = pN.x, nY = pN.y + yOff;
  const eX = pE.x, eY = pE.y + yOff;
  const sX = pS.x, sY = pS.y + yOff;
  const wX = pW.x, wY = pW.y + yOff;

  // Left face (W -> S)
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(wX, wY);
  ctx.lineTo(sX, sY);
  ctx.lineTo(sX, sY - heightPx);
  ctx.lineTo(wX, wY - heightPx);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Right face (S -> E)
  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(sX, sY);
  ctx.lineTo(eX, eY);
  ctx.lineTo(eX, eY - heightPx);
  ctx.lineTo(sX, sY - heightPx);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top face (N -> E -> S -> W elevated by heightPx)
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(nX, nY - heightPx);
  ctx.lineTo(eX, eY - heightPx);
  ctx.lineTo(sX, sY - heightPx);
  ctx.lineTo(wX, wY - heightPx);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(222, 206, 174, 0.22)';
  ctx.stroke();

  return { nX, nY, eX, eY, sX, sY, wX, wY };
}

function getFootprintAnchor(gx: number, gy: number, w: number, d: number) {
  const pN = gridToIso(gx, gy);
  const pE = gridToIso(gx + w, gy);
  const pS = gridToIso(gx + w, gy + d);
  const pW = gridToIso(gx, gy + d);
  const yOff = -ISO_TILE_H * 0.5;
  return {
    cx: (pW.x + pE.x) * 0.5,
    by: pS.y + yOff,
    footprintW: Math.max(48, pE.x - pW.x),
    pN,
    pE,
    pS,
    pW,
  };
}

function drawHarmonizedSprite(
  ctx: CanvasRenderingContext2D,
  sprite: ProcessedSprite,
  cx: number,
  by: number,
  opts: Parameters<typeof drawAnchoredSprite>[4],
  filter?: string
) {
  if (!filter) {
    drawAnchoredSprite(ctx, sprite, cx, by, opts);
    return;
  }
  ctx.save();
  ctx.filter = filter;
  drawAnchoredSprite(ctx, sprite, cx, by, opts);
  ctx.restore();
}

// Shared empty list passed to shadow projection at far zoom-out (skips O(props * lights) lamp lookups).
const EMPTY_SHADOW_LIGHTS: ReadonlyArray<LightSource> = [];

/**
 * Cast-shadow helper for a single scene prop / building / landmark rendered strictly on the ground plane.
 * Mirrors the exact anchor, flipX, targetW/targetH, and tree wind sway of `drawProp`.
 */
function drawPropShadow(
  ctx: CanvasRenderingContext2D,
  prop: IsoProp,
  now: number,
  lampGlow: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>,
  playerLight?: MovingPointLight | null
) {
  const w = prop.w ?? 1;
  const d = prop.d ?? 1;
  const h = prop.h ?? 40;
  const inCellar = isInsideCellarInterior(prop.gx, prop.gy);
  const cellarLen = inCellar ? 0.56 : 1;

  const drawDualSpriteShadow = (
    sprite: ProcessedSprite,
    ax: number,
    ay: number,
    baseH: number,
    opts: {
      targetH?: number;
      targetW?: number;
      flipX?: boolean;
      tiltRad?: number;
      reactToLamps?: boolean;
      lenScale?: number;
      alphaScale?: number;
      minLampDist?: number;
    }
  ) => {
    const sv = resolveShadowVector(ax, ay, baseH, skyShadow, lights, gridToIso, lampGlow, {
      reactToLamps: opts.reactToLamps,
      lenScale: opts.lenScale ?? cellarLen,
      alphaScale: (opts.alphaScale ?? 1) * 1.12,
      minLampDist: opts.minLampDist,
      playerLight: opts.reactToLamps ? playerLight : null,
    });
    // Soft shadow-side directional base grounding occlusion
    const biasRx = Math.max(12, Math.min(44, baseH * 0.24));
    drawContactAo(
      ctx,
      ax + Math.max(-10, Math.min(10, sv.dx * 0.09)),
      ay + Math.max(-5, Math.min(6, sv.dy * 0.09)),
      biasRx,
      biasRx * 0.44,
      0.34
    );
    if (sv.secondary) {
      drawProjectedSpriteShadow(ctx, sprite, ax, ay, {
        targetH: opts.targetH,
        targetW: opts.targetW,
        flipX: opts.flipX,
        tiltRad: opts.tiltRad,
        dx: sv.secondary.dx,
        dy: sv.secondary.dy,
        alpha: sv.secondary.alpha,
      });
    }
    drawProjectedSpriteShadow(ctx, sprite, ax, ay, {
      targetH: opts.targetH,
      targetW: opts.targetW,
      flipX: opts.flipX,
      tiltRad: opts.tiltRad,
      dx: sv.dx,
      dy: sv.dy,
      alpha: sv.alpha,
    });
  };

  // --- BUILDINGS & LANDMARKS ---
  if (prop.kind === 'house' || prop.kind === 'ship_cabin') {
    const variant = prop.spriteVariant ?? (prop.kind === 'ship_cabin' ? 'freighter' : 'townhouse');

    if (variant === 'cellar_vault_wall') {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const brickWall = getIsoSprite('prop_brick_wall');
      const barrelSprite = getIsoSprite('prop_barrel_cluster');
      const fenceSprite = getIsoSprite('prop_iron_fence');
      drawContactAo(ctx, anchor.cx, anchor.by - 4, anchor.footprintW * 0.44, 18, 0.44);
      if (brickWall) {
        const tw = Math.min(185, anchor.footprintW * 0.78);
        const th = (brickWall.height / brickWall.width) * tw;
        drawDualSpriteShadow(brickWall, anchor.cx - 10, anchor.by + 2, th, {
          targetW: tw,
          lenScale: 0.48,
          alphaScale: 0.9,
        });
      }
      if (fenceSprite) {
        const th = (fenceSprite.height / fenceSprite.width) * 92;
        drawDualSpriteShadow(fenceSprite, anchor.cx + 28, anchor.by + 1, th, {
          targetW: 92,
          flipX: true,
          lenScale: 0.52,
          alphaScale: 0.72,
        });
      }
      if (barrelSprite) {
        drawDualSpriteShadow(barrelSprite, anchor.cx - 6, anchor.by + 10, 52, {
          targetH: 52,
          reactToLamps: true,
          lenScale: 0.72,
        });
      }
      return;
    }

    if (variant === 'cellar_archive_bay') {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const brickWall = getIsoSprite('prop_brick_wall');
      const cabinetSprite = getIsoSprite('prop_filing_cabinet');
      const deskSprite = getIsoSprite('prop_typewriter_desk');
      const caskSprite = getIsoSprite('prop_cask_rack');
      drawContactAo(ctx, anchor.cx, anchor.by - 4, anchor.footprintW * 0.45, 20, 0.46);
      if (brickWall) {
        const tw = Math.min(205, anchor.footprintW * 0.8);
        const th = (brickWall.height / brickWall.width) * tw;
        drawDualSpriteShadow(brickWall, anchor.cx + 6, anchor.by + 2, th, {
          targetW: tw,
          flipX: true,
          lenScale: 0.46,
          alphaScale: 0.88,
        });
      }
      if (cabinetSprite) {
        drawDualSpriteShadow(cabinetSprite, anchor.cx - 34, anchor.by + 10, 68, {
          targetH: 68,
          reactToLamps: true,
          lenScale: 0.68,
        });
      }
      if (deskSprite) {
        drawDualSpriteShadow(deskSprite, anchor.cx + 12, anchor.by + 12, 58, {
          targetH: 58,
          reactToLamps: true,
          lenScale: 0.68,
        });
      }
      if (caskSprite) {
        drawDualSpriteShadow(caskSprite, anchor.cx + 58, anchor.by + 8, 54, {
          targetH: 54,
          reactToLamps: true,
          lenScale: 0.68,
        });
      }
      return;
    }

    const keyMap: Record<
      Exclude<NonNullable<IsoProp['spriteVariant']>, 'cellar_vault_wall' | 'cellar_archive_bay'>,
      IsoSpriteKey
    > = {
      townhouse: 'prop_townhouse',
      gabled_shop: 'prop_gabled_shop',
      clocktower: 'prop_clocktower',
      warehouse: 'prop_warehouse',
      cellar_arch: 'prop_cellar_arch',
      freighter: 'prop_freighter',
      cathedral: 'prop_cathedral',
      civic_hall: 'prop_civic_hall',
      lighthouse: 'prop_lighthouse',
      rail_depot: 'prop_rail_depot',
      harbor_crane: 'prop_harbor_crane',
      cemetery_gate: 'prop_cemetery_gate',
      canal_bridge: 'prop_canal_bridge',
      sentry_booth: 'prop_sentry_booth',
      apothecary_shop: 'prop_apothecary_shop',
      bakery_cafe: 'prop_bakery_cafe',
      bookshop_facade: 'prop_bookshop_facade',
      tobacco_corner: 'prop_tobacco_corner',
      tailor_shop: 'prop_tailor_shop',
      clockmaker_shop: 'prop_clockmaker_shop',
      tavern_pub: 'prop_tavern_pub',
      antique_shop: 'prop_antique_shop',
    };
    const sprite = getIsoSprite(keyMap[variant]);
    if (sprite) {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const maxCap =
        variant === 'cathedral'
          ? 580
          : variant === 'civic_hall'
          ? 520
          : variant === 'rail_depot'
          ? 540
          : variant === 'clocktower'
          ? 340
          : variant === 'cemetery_gate'
          ? 305
          : variant === 'freighter'
          ? 355
          : variant === 'lighthouse'
          ? 315
          : variant === 'canal_bridge'
          ? 275
          : variant === 'harbor_crane'
          ? 295
          : variant === 'cellar_arch'
          ? 245
          : variant === 'sentry_booth'
          ? 136
          : 290;
      const targetW = Math.min(
        maxCap,
        anchor.footprintW * (variant === 'freighter' || variant === 'lighthouse' ? 1.24 : variant === 'rail_depot' ? 1.16 : variant === 'cathedral' || variant === 'harbor_crane' ? 1.12 : variant === 'civic_hall' || variant === 'clocktower' || variant === 'sentry_booth' ? 1.08 : 1.06)
      );
      const estH = (sprite.height / sprite.width) * targetW;
      const groundBy = anchor.by + (variant === 'freighter' ? 12 : 4);

      drawContactAo(
        ctx,
        anchor.cx,
        anchor.by - 4,
        Math.min(185, anchor.footprintW * 0.44),
        Math.min(48, (w + d) * 4.2),
        variant === 'freighter' ? 0.34 : 0.44
      );
      drawDualSpriteShadow(sprite, anchor.cx, groundBy, estH * 0.85, {
        targetW,
        lenScale:
          variant === 'clocktower' || variant === 'cathedral' || variant === 'lighthouse'
            ? 0.92
            : variant === 'freighter'
            ? 0.48
            : variant === 'cellar_arch' || variant === 'canal_bridge'
            ? 0.46
            : 0.72,
        alphaScale: variant === 'freighter' ? 0.72 : 0.96,
      });
      return;
    }

    const sv = resolveShadowVector(
      gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5).x,
      gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5).y,
      h,
      skyShadow,
      lights,
      gridToIso,
      lampGlow,
      { lenScale: cellarLen }
    );
    drawProjectedBoxShadow(ctx, prop.gx, prop.gy, w, d, h, sv.dx, sv.dy, sv.alpha, gridToIso);
    return;
  }

  // --- BRICK PILLAR ---
  if (prop.kind === 'pillar') {
    const pillarSprite = getIsoSprite('prop_brick_pillar');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (pillarSprite) {
      const pilH = Math.max(118, h * 1.45);
      drawContactAo(ctx, p.x, p.y + 4, 24, 11, 0.45);
      drawDualSpriteShadow(pillarSprite, p.x, p.y + 4, pilH, {
        targetH: pilH,
        reactToLamps: true,
        lenScale: cellarLen * 0.82,
        minLampDist: 18,
      });
      return;
    }
  }

  // --- BRICK WALL / PROCEDURAL WALL ---
  if (prop.kind === 'pillar' || prop.kind === 'wall_block') {
    const wallSprite = prop.kind === 'wall_block' ? getIsoSprite('prop_brick_wall') : null;
    if (wallSprite && w <= 3.2 && d <= 3.2) {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const tw = Math.min(168, Math.max(86, anchor.footprintW * 1.12));
      const th = (wallSprite.height / wallSprite.width) * tw;
      drawContactAo(ctx, anchor.cx, anchor.by - 2, anchor.footprintW * 0.46, 14, 0.42);
      drawDualSpriteShadow(wallSprite, anchor.cx, anchor.by + 3, th, {
        targetW: tw,
        flipX: d > w,
        lenScale: cellarLen * 0.68,
      });
      return;
    }
    const mid = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    const sv = resolveShadowVector(mid.x, mid.y, h, skyShadow, lights, gridToIso, lampGlow, {
      lenScale: cellarLen * 0.78,
    });
    drawProjectedBoxShadow(ctx, prop.gx, prop.gy, w, d, h, sv.dx, sv.dy, sv.alpha, gridToIso);
    return;
  }

  if (prop.kind === 'table') {
    const sprite = getIsoSprite('prop_conference_table');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      const tw = anchor.footprintW * 0.96;
      const th = (sprite.height / sprite.width) * tw;
      drawContactAo(ctx, anchor.cx, anchor.by - 6, anchor.footprintW * 0.42, 18, 0.42);
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 2, th, {
        targetW: tw,
        reactToLamps: true,
        lenScale: cellarLen * 0.72,
      });
      return;
    }
    const sv = resolveShadowVector(anchor.cx, anchor.by, h, skyShadow, lights, gridToIso, lampGlow);
    drawProjectedBoxShadow(ctx, prop.gx, prop.gy, w, d, h, sv.dx, sv.dy, sv.alpha, gridToIso);
    return;
  }

  if (prop.kind === 'crate') {
    const sprite = getIsoSprite('prop_crates');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const targetH = Math.max(46, Math.min(62, h * 2.2));
    drawContactAo(ctx, p.x, p.y + 3, 22, 10, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, targetH, {
        targetH,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
        reactToLamps: true,
        lenScale: cellarLen * 0.85,
      });
      return;
    }
    const sv = resolveShadowVector(p.x, p.y, h, skyShadow, lights, gridToIso, lampGlow);
    drawProjectedBoxShadow(ctx, prop.gx + 0.15, prop.gy + 0.15, 0.7, 0.7, h, sv.dx, sv.dy, sv.alpha, gridToIso);
    return;
  }

  if (prop.kind === 'statue') {
    const sprite = getIsoSprite('prop_statue');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    drawContactAo(ctx, anchor.cx, anchor.by - 5, 48, 20, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 4, 164, {
        targetH: 164,
        reactToLamps: true,
        lenScale: 0.92,
      });
      return;
    }
    const sv = resolveShadowVector(anchor.cx, anchor.by, 24, skyShadow, lights, gridToIso, lampGlow);
    drawProjectedBoxShadow(ctx, prop.gx, prop.gy, w, d, 24, sv.dx, sv.dy, sv.alpha, gridToIso);
    return;
  }

  if (prop.kind === 'bench') {
    const sprite = getIsoSprite('prop_bench');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 20, 8.5, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 42, {
        targetH: 42,
        reactToLamps: true,
        lenScale: 0.78,
      });
      return;
    }
    return;
  }

  if (prop.kind === 'gaslamp') {
    const isTriple = prop.lampVariant === 'triple';
    const isDouble = prop.lampVariant === 'double';
    const sprite =
      getIsoSprite(isTriple ? 'prop_triple_lamp' : isDouble ? 'prop_double_lamp' : 'prop_gaslamp') ??
      getIsoSprite('prop_gaslamp');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 2, isTriple ? 18 : 13, isTriple ? 8 : 6, isTriple ? 0.48 : 0.42);
    if (sprite) {
      const lampH = isTriple ? Math.max(142, h * 1.8) : Math.max(114, h * 1.65);
      // Sky-only slender iron post shadow (ignores its own flame!)
      drawDualSpriteShadow(sprite, p.x + (isDouble ? 2 : 0), p.y + 3, lampH, {
        targetH: isDouble ? lampH * 0.85 : lampH,
        reactToLamps: false,
        lenScale: isTriple ? 0.88 : 0.84,
        alphaScale: 0.62,
      });
      return;
    }
    return;
  }

  if (prop.kind === 'hanging_sign') {
    const sprite = getIsoSprite('prop_hanging_sign');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x - 4, p.y + 2, 11, 5, 0.38);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 3, Math.max(114, h * 1.5), {
        targetH: Math.max(114, h * 1.5),
        flipX: (Math.round(prop.gx + prop.gy) & 1) === 1,
        reactToLamps: true,
        lenScale: 0.72,
        alphaScale: 0.58,
      });
    }
    return;
  }

  if (prop.kind === 'poster_kiosk') {
    const sprite = getIsoSprite('prop_poster_kiosk');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 21, 9.5, 0.46);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(102, h * 1.38), {
        targetH: Math.max(102, h * 1.38),
        reactToLamps: true,
        lenScale: 0.86,
      });
    }
    return;
  }

  if (prop.kind === 'street_clock') {
    const sprite = getIsoSprite('prop_street_clock');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 15, 7, 0.44);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(118, h * 1.42), {
        targetH: Math.max(118, h * 1.42),
        reactToLamps: false,
        lenScale: 0.82,
        alphaScale: 0.62,
      });
    }
    return;
  }

  if (prop.kind === 'cellar_bookshelf') {
    const sprite = getIsoSprite('prop_cellar_bookshelf');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 24, 11, 0.52);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(82, h * 1.15), {
        targetH: Math.max(82, h * 1.15),
        reactToLamps: true,
        lenScale: cellarLen * 0.85,
      });
    }
    return;
  }

  if (prop.kind === 'wood_stove') {
    const sprite = getIsoSprite('prop_wood_stove');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 17, 8, 0.5);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(88, h * 1.22), {
        targetH: Math.max(88, h * 1.22),
        reactToLamps: true,
        lenScale: cellarLen * 0.78,
      });
    }
    return;
  }

  if (prop.kind === 'map_table') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    drawContactAo(ctx, anchor.cx, anchor.by + 2, Math.max(36, anchor.footprintW * 0.44), 17, 0.52);
    if (getIsoSprite('prop_map_table')) {
      drawDualSpriteShadow(getIsoSprite('prop_map_table')!, anchor.cx, anchor.by + 2, Math.max(76, h * 1.5), {
        targetW: Math.max(106, anchor.footprintW * 0.94),
        reactToLamps: true,
        lenScale: cellarLen * 0.75,
      });
    }
    return;
  }

  if (prop.kind === 'gramophone_stand') {
    const sprite = getIsoSprite('prop_gramophone_stand');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 15, 7, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(66, h * 1.15), {
        targetH: Math.max(66, h * 1.15),
        reactToLamps: true,
        lenScale: cellarLen * 0.8,
      });
    }
    return;
  }

  // --- EXPANDED SCENE ATMOSPHERE PROPS (Park, Harbor, Alley) ---
  if (prop.kind === 'park_gazebo') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    const sprite = getIsoSprite('prop_park_gazebo');
    drawContactAo(ctx, anchor.cx, anchor.by + 2, Math.max(54, anchor.footprintW * 0.52), 25, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 2, Math.max(168, h * 1.6), {
        targetW: Math.max(168, anchor.footprintW * 1.12),
        reactToLamps: true,
        lenScale: 1.05,
      });
    }
    return;
  }

  if (prop.kind === 'willow_tree') {
    const sprite = getIsoSprite('prop_willow_tree');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const swayRad = Math.sin(now * 0.0011 + prop.gx * 1.5) * 0.022;
    const treeH = Math.max(156, h * 1.82);
    drawContactAo(ctx, p.x, p.y + 4, 34, 14, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, treeH, {
        targetH: treeH,
        flipX: (Math.round(prop.gy) % 2) === 1,
        tiltRad: swayRad,
        reactToLamps: true,
        lenScale: 1.1,
      });
    }
    return;
  }

  if (prop.kind === 'garden_urn') {
    const sprite = getIsoSprite('prop_garden_urn');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 15, 7, 0.44);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(58, h * 1.32), {
        targetH: Math.max(58, h * 1.32),
        reactToLamps: true,
        lenScale: 0.92,
      });
    }
    return;
  }

  if (prop.kind === 'park_balustrade') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    const sprite = getIsoSprite('prop_park_balustrade');
    drawContactAo(ctx, anchor.cx, anchor.by + 2, Math.max(30, anchor.footprintW * 0.42), 12, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 2, Math.max(48, h * 1.35), {
        targetW: Math.max(66, anchor.footprintW * 0.95),
        reactToLamps: true,
        lenScale: 0.85,
      });
    }
    return;
  }

  if (prop.kind === 'tarp_cargo') {
    const sprite = getIsoSprite('prop_tarp_cargo');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 28, 13, 0.5);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(66, h * 1.85), {
        targetH: Math.max(66, h * 1.85),
        reactToLamps: true,
        lenScale: 0.88,
      });
    }
    return;
  }

  if (prop.kind === 'steam_winch') {
    const sprite = getIsoSprite('prop_steam_winch');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 24, 11, 0.5);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(76, h * 1.3), {
        targetH: Math.max(76, h * 1.3),
        reactToLamps: true,
        lenScale: 0.96,
      });
    }
    return;
  }

  if (prop.kind === 'fishing_net_rack') {
    const sprite = getIsoSprite('prop_fishing_net_rack');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 26, 11, 0.36);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(62, h * 1.38), {
        targetH: Math.max(62, h * 1.38),
        reactToLamps: true,
        lenScale: 0.94,
      });
    }
    return;
  }

  if (prop.kind === 'coal_shed') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    const sprite = getIsoSprite('prop_coal_shed');
    drawContactAo(ctx, anchor.cx, anchor.by + 2, Math.max(46, anchor.footprintW * 0.48), 20, 0.52);
    if (sprite) {
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 2, Math.max(120, h * 1.62), {
        targetW: Math.max(126, anchor.footprintW * 1.06),
        reactToLamps: true,
        lenScale: 1.0,
      });
    }
    return;
  }

  if (prop.kind === 'market_stall') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    const sprite = getIsoSprite('prop_market_stall');
    drawContactAo(ctx, anchor.cx, anchor.by + 2, Math.max(42, anchor.footprintW * 0.48), 18, 0.46);
    if (sprite) {
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 2, Math.max(102, h * 1.55), {
        targetW: Math.max(108, anchor.footprintW * 1.05),
        reactToLamps: true,
        lenScale: 0.92,
      });
    }
    return;
  }

  if (prop.kind === 'stone_well') {
    const sprite = getIsoSprite('prop_stone_well');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 28, 12.5, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(92, h * 1.48), {
        targetH: Math.max(92, h * 1.48),
        reactToLamps: true,
        lenScale: 0.95,
      });
    }
    return;
  }

  if (prop.kind === 'alley_arch_gate') {
    const sprite = getIsoSprite('prop_alley_arch_gate');
    const p = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 48, 18, 0.44);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(134, h * 1.65), {
        targetH: Math.max(134, h * 1.65),
        reactToLamps: true,
        lenScale: 1.0,
      });
    }
    return;
  }

  if (prop.kind === 'moored_rowboat') {
    return;
  }

  // --- Stage 6 Living City & District Riches Prop Shadows ---
  if (
    prop.kind === 'cellar_bulkhead' ||
    prop.kind === 'wine_vault' ||
    prop.kind === 'boiler_tank' ||
    prop.kind === 'detective_desk' ||
    prop.kind === 'street_sign_clock' ||
    prop.kind === 'lifebuoy_post' ||
    prop.kind === 'buoy_lantern' ||
    prop.kind === 'conservatory_bench' ||
    prop.kind === 'wooden_stairs' ||
    prop.kind === 'attic_bed' ||
    prop.kind === 'tavern_bar' ||
    prop.kind === 'brass_telescope'
  ) {
    const spriteKeyMap = {
      cellar_bulkhead: ['prop_cellar_bulkhead', 112, 46, 18],
      wine_vault: ['prop_wine_vault', 110, 44, 17],
      boiler_tank: ['prop_boiler_tank', 88, 38, 15],
      detective_desk: ['prop_detective_desk', 76, 36, 14],
      street_sign_clock: ['prop_street_sign_clock', 124, 22, 9],
      lifebuoy_post: ['prop_lifebuoy_post', 92, 18, 8],
      buoy_lantern: ['prop_buoy_lantern', 64, 20, 9],
      conservatory_bench: ['prop_conservatory_bench', 80, 34, 13],
      wooden_stairs: ['prop_wooden_stairs', 128, 42, 16],
      attic_bed: ['prop_attic_bed', 88, 42, 16],
      tavern_bar: ['prop_tavern_bar', 106, 52, 19],
      brass_telescope: ['prop_brass_telescope', 104, 24, 10],
    } as const;
    const [key, sh, rx, ry] = spriteKeyMap[prop.kind];
    const sprite = getIsoSprite(key);
    const p = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    drawContactAo(ctx, p.x, p.y + 4, rx, ry, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, Math.max(sh, h * 1.4), {
        targetH: Math.max(sh, h * 1.4),
        reactToLamps: true,
        lenScale: 0.92,
      });
    }
    return;
  }

  if (prop.kind === 'tree') {
    const isChestnut = prop.treeVariant === 'chestnut';
    const sprite =
      getIsoSprite(isChestnut ? 'prop_chestnut_tree' : 'prop_tree') ?? getIsoSprite('prop_tree');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const swayRad = Math.sin(now * 0.0014 + prop.gx * 1.9) * 0.018;
    const treeH = Math.max(142, h * 1.75);
    drawContactAo(ctx, p.x, p.y + 4, 30, 12.5, 0.44);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, treeH, {
        targetH: treeH,
        flipX: (Math.round(prop.gx) % 2) === 1,
        tiltRad: swayRad,
        reactToLamps: true,
        lenScale: 0.92,
        alphaScale: 0.94,
      });
      return;
    }
    return;
  }

  if (prop.kind === 'printing_press') {
    const sprite = getIsoSprite('prop_printing_press');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 25, 11, 0.45);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 64, {
        targetH: 64,
        flipX: (Math.round(prop.gx) % 2) === 1,
        reactToLamps: true,
        lenScale: cellarLen * 0.85,
      });
    }
    return;
  }

  if (prop.kind === 'notice_board') {
    const sprite = getIsoSprite('prop_notice_board');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 25, 11, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 84, {
        targetH: 84,
        flipX: prop.gx > 12,
        reactToLamps: true,
        lenScale: cellarLen * 0.85,
      });
    }
    return;
  }

  if (prop.kind === 'fountain') {
    const sprite = getIsoSprite('prop_lion_fountain');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 32, 14.5, 0.45);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 5, 86, {
        targetH: 86,
        reactToLamps: true,
        lenScale: 0.84,
      });
    }
    return;
  }

  if (prop.kind === 'bollard') {
    const sprite = getIsoSprite('prop_bollard_anchor');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 16, 7.2, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 36, {
        targetH: 36,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
        reactToLamps: true,
        lenScale: 0.82,
      });
    }
    return;
  }

  if (prop.kind === 'merchant_stall') {
    const sprite = getIsoSprite('prop_merchant_stall');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 38, 16, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 108, {
        targetH: 108,
        reactToLamps: true,
        lenScale: 0.82,
        minLampDist: 24,
      });
    }
    return;
  }

  if (prop.kind === 'iron_fence') {
    const sprite = getIsoSprite('prop_iron_fence');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    drawContactAo(ctx, anchor.cx, anchor.by - 1, anchor.footprintW * 0.42, 9, 0.36);
    if (sprite) {
      const tw = Math.min(118, Math.max(66, anchor.footprintW * 1.0));
      const th = (sprite.height / sprite.width) * tw;
      drawDualSpriteShadow(sprite, anchor.cx, anchor.by + 3, th, {
        targetW: tw,
        flipX: d > w,
        reactToLamps: true,
        lenScale: cellarLen * 0.72,
        alphaScale: 0.68,
      });
    }
    return;
  }

  if (prop.kind === 'mail_pillar') {
    const sprite = getIsoSprite('prop_mail_pillar');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 14, 6.8, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 62, {
        targetH: 62,
        reactToLamps: true,
        lenScale: 0.9,
      });
    }
    return;
  }

  if (prop.kind === 'cask_rack') {
    const sprite = getIsoSprite('prop_cask_rack');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 24, 11, 0.45);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 60, {
        targetH: 60,
        flipX: (Math.round(prop.gx) % 2) === 1,
        reactToLamps: true,
        lenScale: cellarLen * 0.85,
        minLampDist: 20,
      });
    }
    return;
  }

  if (prop.kind === 'barrel_cluster') {
    const sprite = getIsoSprite('prop_barrel_cluster');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 25, 11.5, 0.45);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 52, {
        targetH: 52,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
        reactToLamps: true,
        lenScale: cellarLen * 0.82,
      });
    }
    return;
  }

  if (prop.kind === 'newsstand') {
    const sprite = getIsoSprite('prop_newsstand');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 4, 34, 14.5, 0.48);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 94, {
        targetH: 94,
        reactToLamps: true,
        lenScale: 0.88,
      });
    }
    return;
  }

  if (prop.kind === 'phone_booth') {
    const sprite = getIsoSprite('prop_phone_booth');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 18, 8, 0.46);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 94, {
        targetH: 94,
        reactToLamps: true,
        lenScale: 0.92,
      });
    }
    return;
  }

  if (prop.kind === 'bike_rack') {
    const sprite = getIsoSprite('prop_bike');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 21, 9, 0.42);
    if (sprite) {
      drawDualSpriteShadow(sprite, p.x, p.y + 4, 46, {
        targetH: 46,
        flipX: (Math.round(prop.gx) % 2) === 1,
        reactToLamps: true,
        lenScale: 0.78,
      });
    }
    return;
  }

  const castBoxShadow = (
    gx: number,
    gy: number,
    bw: number,
    bd: number,
    bh: number,
    lenScale = 0.82
  ) => {
    const center = gridToIso(gx + bw * 0.5, gy + bd * 0.5);
    const sv = resolveShadowVector(
      center.x,
      center.y,
      bh,
      skyShadow,
      lights,
      gridToIso,
      lampGlow,
      { reactToLamps: true, lenScale: cellarLen * lenScale }
    );
    drawProjectedBoxShadow(ctx, gx, gy, bw, bd, bh, sv.dx, sv.dy, sv.alpha, gridToIso);
  };

  if (prop.kind === 'tram_car') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    drawContactAo(ctx, anchor.cx, anchor.by - 4, anchor.footprintW * 0.54, 22, 0.58);
    castBoxShadow(prop.gx, prop.gy, w, d, 76, 0.88);
    return;
  }

  if (prop.kind === 'planter_box') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 2, 17, 8, 0.44);
    castBoxShadow(prop.gx + 0.15, prop.gy + 0.15, 0.7, 0.7, 22, 0.72);
    return;
  }

  if (prop.kind === 'handcart') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 3, 22, 9.5, 0.46);
    castBoxShadow(prop.gx + 0.1, prop.gy + 0.15, 0.8, 0.7, 24, 0.78);
    return;
  }

  if (prop.kind === 'hydrant') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 2, 8, 4, 0.42);
    castBoxShadow(prop.gx + 0.35, prop.gy + 0.35, 0.3, 0.3, 22, 0.78);
    return;
  }

  if (prop.kind === 'brazier') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 2, 12, 5.5, 0.46);
    castBoxShadow(prop.gx + 0.25, prop.gy + 0.25, 0.5, 0.5, 26, 0.65);
    return;
  }

  if (prop.kind === 'gravestone') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    drawContactAo(ctx, p.x, p.y + 2, 13, 5.8, 0.44);
    castBoxShadow(prop.gx + 0.3, prop.gy + 0.3, 0.4, 0.4, 32, 0.86);
    return;
  }
}

function drawPlayerShadow(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  facingBlend: number,
  isBackView: boolean,
  stridePhase: number,
  walkBlend: number,
  now: number,
  lampGlow: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>
) {
  const p = gridToIso(gx + 0.5, gy + 0.5);
  const rigKey: RiggedCharacterKey = isBackView ? 'char_protagonist_back' : 'char_protagonist';
  const rig = getRiggedCharacter(rigKey) ?? getRiggedCharacter('char_protagonist');
  const strideSpread = Math.abs(Math.sin(stridePhase)) * walkBlend;
  const inCellar = isInsideCellarInterior(gx, gy);

  // Tight stride-responsive contact AO directly underfoot
  drawContactAo(ctx, p.x, p.y + 2, 12.0 + strideSpread * 1.9, 5.2 - strideSpread * 0.35, 0.52);

  if (rig) {
    const sv = resolveShadowVector(p.x, p.y + 2, 66, skyShadow, lights, gridToIso, lampGlow, {
      reactToLamps: true,
      lenScale: inCellar ? 0.72 : 1.0,
      alphaScale: 1.05,
    });
    const walkParams = {
      stridePhase,
      walkBlend,
      facingBlend,
      targetH: 66,
      nowMs: now,
      seed: 0.4,
      isBackView: rigKey === 'char_protagonist_back',
    };
    if (sv.secondary) {
      drawProjectedRigShadow(
        ctx,
        rig,
        p.x,
        p.y + 3,
        walkParams,
        sv.secondary.dx,
        sv.secondary.dy,
        sv.secondary.alpha
      );
    }
    drawProjectedRigShadow(ctx, rig, p.x, p.y + 3, walkParams, sv.dx, sv.dy, sv.alpha);
  }
}

function drawWorldEntityShadow(
  ctx: CanvasRenderingContext2D,
  ent: ResolvedEntity,
  motion: NpcMotionState | null,
  now: number,
  lampGlow: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>
) {
  const liveGx = motion ? motion.gx : ent.gx;
  const liveGy = motion ? motion.gy : ent.gy;
  const p = gridToIso(liveGx + 0.5, liveGy + 0.5);
  const inCellar = isInsideCellarInterior(liveGx, liveGy);
  const lenScale = inCellar ? 0.72 : 1.0;

  // Phone booth entity
  if (ent.def.id === 'ent_yard_friend_phone') {
    const boothSprite = getIsoSprite('prop_phone_booth');
    drawContactAo(ctx, p.x, p.y + 3, 21, 9.5, 0.48);
    if (boothSprite) {
      const sv = resolveShadowVector(p.x, p.y + 3, 94, skyShadow, lights, gridToIso, lampGlow, {
        reactToLamps: true,
        lenScale,
      });
      if (sv.secondary) {
        drawProjectedSpriteShadow(ctx, boothSprite, p.x, p.y + 3, {
          targetH: 94,
          dx: sv.secondary.dx,
          dy: sv.secondary.dy,
          alpha: sv.secondary.alpha,
        });
      }
      drawProjectedSpriteShadow(ctx, boothSprite, p.x, p.y + 3, {
        targetH: 94,
        dx: sv.dx,
        dy: sv.dy,
        alpha: sv.alpha,
      });
    }
    return;
  }

  // Articulated 60fps NPC characters
  if (ent.def.kind === 'npc') {
    const spriteKey = resolveEntitySpriteKey(ent.def.id) as RiggedCharacterKey | null;
    const rig = spriteKey ? getRiggedCharacter(spriteKey) : null;
    const stridePhase = motion?.stridePhase ?? 0;
    const walkBlend = motion?.walkBlend ?? 0;
    const facingBlend = motion?.facingBlend ?? (rig?.defaultFacing ?? 1);
    const strideSpread = Math.abs(Math.sin(stridePhase)) * walkBlend;
    const targetH = ent.def.id === 'ent_cel_streamer' ? 58 : 65;

    drawContactAo(ctx, p.x, p.y + 2, 11.8 + strideSpread * 1.8, 5.0 - strideSpread * 0.35, 0.5);

    if (rig) {
      const sv = resolveShadowVector(p.x, p.y + 2, targetH, skyShadow, lights, gridToIso, lampGlow, {
        reactToLamps: true,
        lenScale,
        alphaScale: 1.0,
      });
      const walkParams = {
        stridePhase,
        walkBlend,
        facingBlend,
        targetH,
        nowMs: now,
        seed: ent.gx * 1.7 + ent.gy * 0.9,
      };
      if (sv.secondary) {
        drawProjectedRigShadow(
          ctx,
          rig,
          p.x,
          p.y + 3,
          walkParams,
          sv.secondary.dx,
          sv.secondary.dy,
          sv.secondary.alpha
        );
      }
      drawProjectedRigShadow(ctx, rig, p.x, p.y + 3, walkParams, sv.dx, sv.dy, sv.alpha);
    }
    return;
  }

  // Archival dossier stations
  if (ent.def.kind === 'dossier') {
    const dossierKey = resolveEntitySpriteKey(ent.def.id) ?? 'prop_dossier_stack';
    const dossierSprite = getIsoSprite(dossierKey) ?? getIsoSprite('prop_dossier_stack');
    const isFloatingFolio = dossierKey === 'prop_dossier_stack';
    const bob = isFloatingFolio ? Math.sin(now * 0.0038 + ent.gx) * 2.2 : 0;
    const targetH =
      dossierKey === 'prop_filing_cabinet'
        ? 64
        : dossierKey === 'prop_newsstand'
        ? 62
        : dossierKey === 'prop_typewriter_desk'
        ? 58
        : dossierKey === 'prop_smuggler_ledger'
        ? 56
        : dossierKey === 'prop_secret_strongbox'
        ? 48
        : 40;
    const liftPx = isFloatingFolio ? Math.max(0, 4 - bob) : 0;
    drawContactAo(
      ctx,
      p.x,
      p.y + 3,
      (isFloatingFolio ? 19 : 24) * (1 - liftPx * 0.03),
      (isFloatingFolio ? 8.5 : 10.5) * (1 - liftPx * 0.03),
      isFloatingFolio ? 0.36 : 0.44
    );
    if (dossierSprite) {
      const sv = resolveShadowVector(p.x, p.y + 3, targetH, skyShadow, lights, gridToIso, lampGlow, {
        reactToLamps: true,
        lenScale: lenScale * 0.82,
      });
      drawProjectedSpriteShadow(ctx, dossierSprite, p.x, p.y + 4, {
        targetH,
        dx: sv.dx,
        dy: sv.dy,
        alpha: sv.alpha * (isFloatingFolio ? 0.82 : 1),
        liftPx,
      });
    }
    return;
  }

  // Portal archway
  if (ent.def.kind === 'portal') {
    const archSprite = getIsoSprite('prop_archway_gate');
    drawContactAo(ctx, p.x, p.y + 4, 42, 17, 0.42);
    if (archSprite) {
      const sv = resolveShadowVector(p.x, p.y + 4, 128, skyShadow, lights, gridToIso, lampGlow, {
        lenScale: 0.78,
      });
      drawProjectedSpriteShadow(ctx, archSprite, p.x, p.y + 4, {
        targetH: 128,
        dx: sv.dx,
        dy: sv.dy,
        alpha: sv.alpha,
      });
    }
    return;
  }

  // Physical evidence objects (Bike, TV, Radio, Crime Scene, Sewer Gate)
  const objSpriteKey = resolveEntitySpriteKey(ent.def.id);
  const objSprite = objSpriteKey ? getIsoSprite(objSpriteKey) : null;
  if (objSprite) {
    const targetH =
      objSpriteKey === 'prop_sewer_gate'
        ? 68
        : objSpriteKey === 'prop_crime_scene'
        ? 64
        : objSpriteKey === 'prop_shortwave_radio'
        ? 56
        : objSpriteKey === 'prop_tv_radio'
        ? 56
        : 54;
    drawContactAo(
      ctx,
      p.x,
      p.y + 3,
      objSpriteKey === 'prop_crime_scene' ? 28 : 22,
      objSpriteKey === 'prop_crime_scene' ? 12 : 9.5,
      0.44
    );
    const sv = resolveShadowVector(p.x, p.y + 3, targetH, skyShadow, lights, gridToIso, lampGlow, {
      reactToLamps: true,
      lenScale: lenScale * (objSpriteKey === 'prop_crime_scene' ? 0.56 : 0.86),
    });
    drawProjectedSpriteShadow(ctx, objSprite, p.x, p.y + 4, {
      targetH,
      dx: sv.dx,
      dy: sv.dy,
      alpha: sv.alpha,
    });
  }
}

function drawCorridorGateShadow(
  ctx: CanvasRenderingContext2D,
  gate: CorridorGate,
  isUnlocked: boolean,
  lampGlow: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>
) {
  const first = gate.barrierTiles[0];
  const last = gate.barrierTiles[gate.barrierTiles.length - 1];
  const pStart = gridToIso(first.x + 0.5, first.y + 0.5);
  const pEnd = gridToIso(last.x + 0.5, last.y + 0.5);
  const pMid = gridToIso(gate.center.x + 0.5, gate.center.y + 0.5);

  if (isUnlocked) {
    const postSprite = getIsoSprite('prop_gate_post');
    const posts = [
      {
        x: pStart.x + (gate.orientation === 'horizontal' ? -24 : -18),
        y: pStart.y + (gate.orientation === 'horizontal' ? -10 : -12),
        flip: false,
      },
      {
        x: pEnd.x + (gate.orientation === 'horizontal' ? 24 : 18),
        y: pEnd.y + (gate.orientation === 'horizontal' ? 10 : 12),
        flip: true,
      },
    ];
    for (const post of posts) {
      drawContactAo(ctx, post.x, post.y + 3, 14, 6.5, 0.44);
      if (postSprite) {
        const sv = resolveShadowVector(post.x, post.y + 3, 84, skyShadow, lights, gridToIso, lampGlow, {
          lenScale: 0.86,
        });
        drawProjectedSpriteShadow(ctx, postSprite, post.x, post.y + 4, {
          targetH: 84,
          flipX: post.flip,
          dx: sv.dx,
          dy: sv.dy,
          alpha: sv.alpha * 0.88,
        });
      }
    }
    return;
  }

  const archGateSprite = getIsoSprite('prop_archway_gate');
  if (archGateSprite) {
    const tw = 172;
    const th = (archGateSprite.height / archGateSprite.width) * tw;
    drawContactAo(ctx, pMid.x, pMid.y + 6, 68, 24, 0.46);
    const sv = resolveShadowVector(pMid.x, pMid.y + 6, th, skyShadow, lights, gridToIso, lampGlow, {
      lenScale: 0.82,
    });
    drawProjectedSpriteShadow(ctx, archGateSprite, pMid.x, pMid.y + 10, {
      targetW: tw,
      flipX: gate.orientation === 'horizontal',
      dx: sv.dx,
      dy: sv.dy,
      alpha: sv.alpha * 0.92,
    });
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: IsoProp,
  now: number,
  lampGlow: number,
  rainIntensity = 0.5
) {
  const w = prop.w ?? 1;
  const d = prop.d ?? 1;
  const h = prop.h ?? 40;

  // --- BUILDINGS & LANDMARKS (Townhouse, Clocktower, Warehouse, Cellar Arch, Freighter) ---
  if (prop.kind === 'house' || prop.kind === 'ship_cabin') {
    const variant = prop.spriteVariant ?? (prop.kind === 'ship_cabin' ? 'freighter' : 'townhouse');

    // Distinct Cellar North-West Vaulted Masonry Wall Nook (replaces duplicate cellar_arch)
    if (variant === 'cellar_vault_wall') {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const brickWall = getIsoSprite('prop_brick_wall');
      const barrelSprite = getIsoSprite('prop_barrel_cluster');
      const fenceSprite = getIsoSprite('prop_iron_fence');
      if (brickWall) {
        drawHarmonizedSprite(
          ctx,
          brickWall,
          anchor.cx - 10,
          anchor.by + 6,
          { targetW: Math.min(185, anchor.footprintW * 0.78) },
          SPRITE_PRINT_FILTERS.cellarBrick
        );
      }
      if (fenceSprite) {
        drawHarmonizedSprite(
          ctx,
          fenceSprite,
          anchor.cx + 28,
          anchor.by + 2,
          { targetW: 92, flipX: true },
          SPRITE_PRINT_FILTERS.sewerIron
        );
      }
      if (barrelSprite) {
        drawHarmonizedSprite(
          ctx,
          barrelSprite,
          anchor.cx - 6,
          anchor.by + 14,
          { targetH: 52 },
          SPRITE_PRINT_FILTERS.printBase
        );
      }
      return;
    }

    // Distinct Cellar North-East Archival Storage Bay (replaces second cloned cellar_arch)
    if (variant === 'cellar_archive_bay') {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const brickWall = getIsoSprite('prop_brick_wall');
      const cabinetSprite = getIsoSprite('prop_filing_cabinet');
      const deskSprite = getIsoSprite('prop_typewriter_desk');
      const caskSprite = getIsoSprite('prop_cask_rack');
      if (brickWall) {
        drawHarmonizedSprite(
          ctx,
          brickWall,
          anchor.cx + 6,
          anchor.by + 4,
          { targetW: Math.min(205, anchor.footprintW * 0.8), flipX: true },
          SPRITE_PRINT_FILTERS.cellarBrick
        );
      }
      if (cabinetSprite) {
        drawHarmonizedSprite(
          ctx,
          cabinetSprite,
          anchor.cx - 34,
          anchor.by + 14,
          { targetH: 68 },
          SPRITE_PRINT_FILTERS.printBase
        );
      }
      if (deskSprite) {
        drawHarmonizedSprite(
          ctx,
          deskSprite,
          anchor.cx + 12,
          anchor.by + 16,
          { targetH: 58 },
          SPRITE_PRINT_FILTERS.printBase
        );
      }
      if (caskSprite) {
        drawHarmonizedSprite(
          ctx,
          caskSprite,
          anchor.cx + 58,
          anchor.by + 12,
          { targetH: 54 },
          SPRITE_PRINT_FILTERS.printBase
        );
      }
      if (lampGlow > 0.15) {
        const flick = 0.9 + Math.sin(now * 0.007 + prop.gx) * 0.1;
        const g = ctx.createRadialGradient(anchor.cx + 22, anchor.by - 30, 2, anchor.cx + 22, anchor.by - 30, 38);
        g.addColorStop(0, `rgba(255, 214, 134, ${(0.34 * flick * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(anchor.cx + 22, anchor.by - 30, 38, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    const keyMap: Record<
      Exclude<NonNullable<IsoProp['spriteVariant']>, 'cellar_vault_wall' | 'cellar_archive_bay'>,
      IsoSpriteKey
    > = {
      townhouse: 'prop_townhouse',
      gabled_shop: 'prop_gabled_shop',
      clocktower: 'prop_clocktower',
      warehouse: 'prop_warehouse',
      cellar_arch: 'prop_cellar_arch',
      freighter: 'prop_freighter',
      cathedral: 'prop_cathedral',
      civic_hall: 'prop_civic_hall',
      lighthouse: 'prop_lighthouse',
      rail_depot: 'prop_rail_depot',
      harbor_crane: 'prop_harbor_crane',
      cemetery_gate: 'prop_cemetery_gate',
      canal_bridge: 'prop_canal_bridge',
      sentry_booth: 'prop_sentry_booth',
      apothecary_shop: 'prop_apothecary_shop',
      bakery_cafe: 'prop_bakery_cafe',
      bookshop_facade: 'prop_bookshop_facade',
      tobacco_corner: 'prop_tobacco_corner',
      tailor_shop: 'prop_tailor_shop',
      clockmaker_shop: 'prop_clockmaker_shop',
      tavern_pub: 'prop_tavern_pub',
      antique_shop: 'prop_antique_shop',
    };
    const sprite = getIsoSprite(keyMap[variant]);

    if (sprite) {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      const maxCap =
        variant === 'cathedral'
          ? 580
          : variant === 'civic_hall'
          ? 520
          : variant === 'rail_depot'
          ? 540
          : variant === 'clocktower'
          ? 340
          : variant === 'cemetery_gate'
          ? 305
          : variant === 'freighter'
          ? 355
          : variant === 'lighthouse'
          ? 315
          : variant === 'canal_bridge'
          ? 275
          : variant === 'harbor_crane'
          ? 295
          : variant === 'cellar_arch'
          ? 245
          : variant === 'sentry_booth'
          ? 136
          : 290;
      const targetW = Math.min(
        maxCap,
        anchor.footprintW * (variant === 'freighter' || variant === 'lighthouse' ? 1.24 : variant === 'rail_depot' ? 1.16 : variant === 'cathedral' || variant === 'harbor_crane' ? 1.12 : variant === 'civic_hall' || variant === 'clocktower' || variant === 'sentry_booth' ? 1.08 : 1.06)
      );
      drawHarmonizedSprite(
        ctx,
        sprite,
        anchor.cx,
        anchor.by + (variant === 'freighter' ? 24 : variant === 'canal_bridge' ? 14 : 10),
        { targetW },
        SPRITE_PRINT_FILTERS.printBase
      );

      // Subtle warm lantern glow on the redrawn cellar arch's wall bulkhead lantern
      if (variant === 'cellar_arch' && lampGlow > 0.15) {
        const flick = 0.88 + Math.sin(now * 0.008 + prop.gx * 1.7) * 0.12;
        const lx = anchor.cx - targetW * 0.285;
        const ly = anchor.by - targetW * 0.43;
        const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
        lg.addColorStop(0, `rgba(255, 214, 128, ${(0.52 * flick * lampGlow).toFixed(2)})`);
        lg.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 28, 0, Math.PI * 2);
        ctx.fill();
      } else if (
        (variant === 'apothecary_shop' ||
          variant === 'bakery_cafe' ||
          variant === 'bookshop_facade' ||
          variant === 'tobacco_corner' ||
          variant === 'tailor_shop' ||
          variant === 'clockmaker_shop' ||
          variant === 'tavern_pub' ||
          variant === 'antique_shop') &&
        lampGlow > 0.14
      ) {
        const flick = 0.92 + Math.sin(now * 0.005 + prop.gx * 1.9 + prop.gy * 0.7) * 0.08;
        const wx = anchor.cx - targetW * 0.14;
        const wy = anchor.by - targetW * 0.22;
        const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, Math.max(38, targetW * 0.34));
        wg.addColorStop(0, `rgba(255, 208, 118, ${(0.28 * flick * lampGlow).toFixed(3)})`);
        wg.addColorStop(0.55, `rgba(224, 158, 68, ${(0.1 * flick * lampGlow).toFixed(3)})`);
        wg.addColorStop(1, 'rgba(224, 158, 68, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wx, wy, Math.max(38, targetW * 0.34), 0, Math.PI * 2);
        ctx.fill();
        // Wet-cobblestone amber window reflection rippling right outside the shopfront
        drawStorefrontWetReflection(
          ctx,
          anchor.cx,
          anchor.by,
          targetW,
          lampGlow,
          rainIntensity,
          now,
          prop.gx * 1.7 + prop.gy
        );
      }

      // Rotating coastal beacon pulse & volumetric sweeping light beam atop the Fogbell Lighthouse
      if (variant === 'lighthouse') {
        const estH = (sprite.height / sprite.width) * targetW;
        const pulse = 0.78 + Math.sin(now * 0.0032) * 0.22;
        const lx = anchor.cx;
        const ly = anchor.by - estH * 0.74;
        const sweepAngle = Math.sin(now * 0.00055) * 0.75 + 0.35;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const beamLen = 290;
        const spread = 0.14;
        const bx1 = lx + Math.cos(sweepAngle - spread) * beamLen;
        const by1 = ly + Math.sin(sweepAngle - spread) * beamLen * 0.52;
        const bx2 = lx + Math.cos(sweepAngle + spread) * beamLen;
        const by2 = ly + Math.sin(sweepAngle + spread) * beamLen * 0.52;
        const bg = ctx.createLinearGradient(lx, ly, (bx1 + bx2) * 0.5, (by1 + by2) * 0.5);
        bg.addColorStop(0, `rgba(255, 232, 162, ${(0.28 * Math.max(0.4, lampGlow)).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 232, 162, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(bx1, by1);
        ctx.lineTo(bx2, by2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, 96 * pulse);
        lg.addColorStop(0, `rgba(255, 236, 170, ${(0.68 * Math.max(0.45, lampGlow)).toFixed(2)})`);
        lg.addColorStop(1, 'rgba(235, 192, 96, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 96 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft woodcut chimney smoke drifting from cozy town facades & freighters
      if (variant === 'tavern_pub' || variant === 'bakery_cafe' || variant === 'freighter') {
        const estH = (sprite.height / sprite.width) * targetW;
        drawRisingSmokePlume(
          ctx,
          anchor.cx + (variant === 'freighter' ? targetW * 0.08 : -targetW * 0.16),
          anchor.by - estH * (variant === 'freighter' ? 0.88 : 0.92),
          now,
          prop.gx * 1.3 + prop.gy * 0.7,
          { count: 4, rise: 48, radius: variant === 'freighter' ? 9.5 : 7, alpha: variant === 'freighter' ? 0.28 : 0.19 }
        );
      }

      // Subtle warm nocturnal pulse over clocktower clock face / lit windows
      if (prop.litWindows && lampGlow > 0.2 && variant !== 'lighthouse') {
        const pulse = 0.78 + Math.sin(now * 0.002 + prop.gx) * 0.12;
        const glowY = anchor.by - targetW * 0.42;
        const grad = ctx.createRadialGradient(anchor.cx, glowY, 4, anchor.cx, glowY, targetW * 0.34);
        grad.addColorStop(0, `rgba(244, 188, 96, ${(0.18 * lampGlow * pulse).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(244, 188, 96, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(anchor.cx, glowY, targetW * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Fallback while image decodes
    drawIsoBox(ctx, prop.gx, prop.gy, w, d, h, prop.roofColor ?? '#212730', prop.wallColor ?? '#343a42', '#262b33');
    return;
  }

  // --- VAULTED BRICK PILLARS & COURTYARD BRICK WALLS (Illustrated Woodcut Masonry) ---
  if (prop.kind === 'pillar') {
    const pillarSprite = getIsoSprite('prop_brick_pillar');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (pillarSprite) {
      const pilH = Math.max(118, h * 1.45);
      drawHarmonizedSprite(
        ctx,
        pillarSprite,
        p.x,
        p.y + 10,
        { targetH: pilH },
        SPRITE_PRINT_FILTERS.cellarBrick
      );

      // Warm brass wall-sconce lantern glow mounted on vaulted brick pillar
      if (lampGlow > 0.15) {
        const flick = 0.88 + Math.sin(now * 0.009 + prop.gx * 2.1 + prop.gy) * 0.12;
        const sx = p.x + 14;
        const sy = p.y - pilH * 0.48;
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, 22);
        g.addColorStop(0, `rgba(255, 222, 146, ${(0.58 * flick * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'pillar' || prop.kind === 'wall_block') {
    const wallSprite = prop.kind === 'wall_block' ? getIsoSprite('prop_brick_wall') : null;
    if (wallSprite && w <= 3.2 && d <= 3.2) {
      const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
      drawHarmonizedSprite(
        ctx,
        wallSprite,
        anchor.cx,
        anchor.by + 10,
        {
          targetW: Math.min(168, Math.max(86, anchor.footprintW * 1.12)),
          flipX: d > w,
        },
        SPRITE_PRINT_FILTERS.cellarBrick
      );
      return;
    }

    const col = prop.wallColor ?? '#483a36';
    const box = drawIsoBox(ctx, prop.gx, prop.gy, w, d, h, '#64584f', col, '#2b2421');
    const courses = Math.max(3, Math.floor(h / 10));

    // Damp soot/moss base plinth gradient hugging street level
    const skirtH = Math.min(h * 0.28, 16);
    ctx.fillStyle = 'rgba(10, 12, 14, 0.38)';
    ctx.beginPath();
    ctx.moveTo(box.wX, box.wY);
    ctx.lineTo(box.sX, box.sY);
    ctx.lineTo(box.eX, box.eY);
    ctx.lineTo(box.eX, box.eY - skirtH);
    ctx.lineTo(box.sX, box.sY - skirtH);
    ctx.lineTo(box.wX, box.wY - skirtH);
    ctx.closePath();
    ctx.fill();

    // Inked masonry courses + staggered running-bond vertical ashlar/brick joints
    ctx.strokeStyle = 'rgba(12, 10, 9, 0.58)';
    ctx.lineWidth = 1.0;
    for (let i = 1; i < courses; i++) {
      const yStep = (h * i) / courses;
      const yPrev = (h * (i - 1)) / courses;
      ctx.beginPath();
      ctx.moveTo(box.wX, box.wY - yStep);
      ctx.lineTo(box.sX, box.sY - yStep);
      ctx.lineTo(box.eX, box.eY - yStep);
      ctx.stroke();

      // Staggered vertical mortar joints on both front faces
      const segL = Math.max(2, Math.round(Math.hypot(box.sX - box.wX, box.sY - box.wY) / 18));
      const off = (i & 1) * 0.5;
      for (let j = 1; j < segL; j++) {
        const t = (j + off) / segL;
        if (t <= 0.06 || t >= 0.94) continue;
        const jx = box.wX + (box.sX - box.wX) * t;
        const jy = box.wY + (box.sY - box.wY) * t;
        ctx.beginPath();
        ctx.moveTo(jx, jy - yPrev);
        ctx.lineTo(jx, jy - yStep);
        ctx.stroke();
      }
      const segR = Math.max(2, Math.round(Math.hypot(box.eX - box.sX, box.eY - box.sY) / 18));
      for (let j = 1; j < segR; j++) {
        const t = (j + off) / segR;
        if (t <= 0.06 || t >= 0.94) continue;
        const jx = box.sX + (box.eX - box.sX) * t;
        const jy = box.sY + (box.eY - box.sY) * t;
        ctx.beginPath();
        ctx.moveTo(jx, jy - yPrev);
        ctx.lineTo(jx, jy - yStep);
        ctx.stroke();
      }
    }

    // Fine diagonal 1940s woodcut crosshatching on the shaded right-hand wall face
    ctx.strokeStyle = 'rgba(8, 8, 10, 0.30)';
    ctx.lineWidth = 0.85;
    const hatchStep = Math.max(3, Math.floor(h / 9));
    for (let i = 0; i < hatchStep; i++) {
      const f0 = i / hatchStep;
      const f1 = Math.min(1, f0 + 0.32);
      ctx.beginPath();
      ctx.moveTo(box.sX, box.sY - h * f0);
      ctx.lineTo(box.eX, box.eY - h * f1);
      ctx.stroke();
    }

    // Bold woodcut ink silhouette edge & vertical corner highlight
    ctx.strokeStyle = '#11100e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(box.wX, box.wY);
    ctx.lineTo(box.sX, box.sY);
    ctx.lineTo(box.eX, box.eY);
    ctx.lineTo(box.eX, box.eY - h);
    ctx.moveTo(box.sX, box.sY);
    ctx.lineTo(box.sX, box.sY - h);
    ctx.moveTo(box.wX, box.wY);
    ctx.lineTo(box.wX, box.wY - h);
    ctx.stroke();

    // Carved stone coping rim along top edge (double-bevel highlight + dark underside)
    ctx.strokeStyle = 'rgba(12, 10, 9, 0.55)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(box.wX, box.wY - h + 1.8);
    ctx.lineTo(box.sX, box.sY - h + 1.8);
    ctx.lineTo(box.eX, box.eY - h + 1.8);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 210, 180, 0.44)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(box.wX, box.wY - h);
    ctx.lineTo(box.sX, box.sY - h);
    ctx.lineTo(box.eX, box.eY - h);
    ctx.stroke();
    return;
  }

  // --- CELLAR OAK CONFERENCE TABLE ---
  if (prop.kind === 'table') {
    const sprite = getIsoSprite('prop_conference_table');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, anchor.cx, anchor.by + 6, {
        targetW: anchor.footprintW * 0.96,
      });
      return;
    }
    drawIsoBox(ctx, prop.gx, prop.gy, w, d, h, '#5a4331', '#3f2e21', '#2f2218');
    return;
  }

  // --- STENCILED SHIPPING CRATES & BARREL ---
  if (prop.kind === 'crate') {
    const sprite = getIsoSprite('prop_crates');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, {
        targetH: Math.max(46, Math.min(62, h * 2.2)),
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
      });
      return;
    }
    drawIsoBox(ctx, prop.gx + 0.15, prop.gy + 0.15, 0.7, 0.7, h, '#59422e', '#413021', '#2e2116');
    return;
  }

  // --- SHATTERED CIVIC STATUE MONUMENT ---
  if (prop.kind === 'statue') {
    const sprite = getIsoSprite('prop_statue');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      drawHarmonizedSprite(
        ctx,
        sprite,
        anchor.cx,
        anchor.by + 10,
        { targetH: 164 },
        SPRITE_PRINT_FILTERS.parkStone
      );
      return;
    }
    drawIsoBox(ctx, prop.gx, prop.gy, w, d, 24, '#565c64', '#3f454d', '#2b3038');
    return;
  }

  // --- WROUGHT-IRON & WOOD REST BENCH ---
  if (prop.kind === 'bench') {
    const sprite = getIsoSprite('prop_bench');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, { targetH: 42 });
      return;
    }
    drawIsoBox(ctx, prop.gx + 0.15, prop.gy + 0.25, 0.75, 0.45, 11, '#5d5448', '#3c362e', '#2a2620');
    return;
  }

  // --- 1940s WROUGHT-IRON GASLAMP (Single Pole, Double-Arm Bracket & Grand Triple Candelabra) ---
  if (prop.kind === 'gaslamp') {
    const isTriple = prop.lampVariant === 'triple';
    const isDouble = prop.lampVariant === 'double';
    const sprite =
      getIsoSprite(isTriple ? 'prop_triple_lamp' : isDouble ? 'prop_double_lamp' : 'prop_gaslamp') ??
      getIsoSprite('prop_gaslamp');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const flicker = 0.9 + Math.sin(now * 0.008 + prop.gx * 3.1) * 0.1;
    if (sprite) {
      const lampH = isTriple ? Math.max(142, h * 1.8) : Math.max(114, h * 1.65);
      const poleBaseX = isDouble ? p.x - 10 : p.x;
      const poolCenterX = isDouble ? p.x + 2 : p.x;
      // Warm isometric ground gaslight pool illuminating nearby cobbles & wet stones
      const poolRx = isTriple ? 132 : isDouble ? 104 : 90;
      const poolRy = isTriple ? 62 : isDouble ? 48 : 42;
      const poolGrad = ctx.createRadialGradient(poolCenterX, p.y + 4, 6, poolCenterX, p.y + 4, poolRx);
      poolGrad.addColorStop(0, `rgba(248, 200, 108, ${((isTriple ? 0.28 : 0.22) * flicker * lampGlow).toFixed(3)})`);
      poolGrad.addColorStop(0.48, `rgba(226, 168, 78, ${((isTriple ? 0.13 : 0.09) * flicker * lampGlow).toFixed(3)})`);
      poolGrad.addColorStop(1, 'rgba(226, 168, 78, 0)');
      ctx.save();
      ctx.translate(poolCenterX, p.y + 4);
      ctx.scale(1, poolRy / poolRx);
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(0, 0, poolRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Soft feathered wet-cobblestone sheen directly beneath the iron lamp post
      const reflGrad = ctx.createRadialGradient(poleBaseX, p.y + 6, 1, poleBaseX, p.y + 8, isTriple ? 22 : 16);
      reflGrad.addColorStop(0, `rgba(244, 192, 98, ${((isTriple ? 0.18 : 0.13) * flicker * lampGlow).toFixed(3)})`);
      reflGrad.addColorStop(1, 'rgba(244, 186, 86, 0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.ellipse(poleBaseX, p.y + 7, isTriple ? 20 : 14, isTriple ? 11 : 8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isDouble) {
        // slender iron mounting post grounding the double-arm bracket lamp
        ctx.strokeStyle = '#1f2328';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p.x - 10, p.y + 4);
        ctx.lineTo(p.x - 10, p.y - lampH * 0.72);
        ctx.stroke();
        ctx.fillStyle = '#2d3238';
        ctx.beginPath();
        ctx.ellipse(p.x - 10, p.y + 4, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        drawAnchoredSprite(ctx, sprite, p.x + 8, p.y - lampH * 0.34, {
          targetH: lampH * 0.68,
          skipRim: true,
        });
      } else {
        drawAnchoredSprite(ctx, sprite, p.x, p.y + 5, { targetH: lampH, skipRim: true });
      }
      // Subtle extra glowing halo on the three candelabra globes
      if (isTriple && lampGlow > 0.14) {
        for (const [ox, oy, rr] of [
          [-18, -lampH * 0.68, 20],
          [0, -lampH * 0.80, 24],
          [18, -lampH * 0.68, 20],
        ]) {
          const gg = ctx.createRadialGradient(p.x + ox, p.y + oy, 2, p.x + ox, p.y + oy, rr);
          gg.addColorStop(0, `rgba(255, 224, 146, ${(0.42 * flicker * lampGlow).toFixed(3)})`);
          gg.addColorStop(1, 'rgba(240, 174, 72, 0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.arc(p.x + ox, p.y + oy, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Volumetric downward gaslamp mist cone anchored symmetrically to the lantern head
      const ly = isTriple ? p.y - lampH * 0.78 : isDouble ? p.y - lampH * 0.72 : p.y - lampH * 0.78;
      const coneGrad = ctx.createLinearGradient(poolCenterX, ly, poolCenterX, p.y + 14);
      coneGrad.addColorStop(0, `rgba(255, 224, 148, ${((isTriple ? 0.24 : 0.2) * flicker * lampGlow).toFixed(3)})`);
      coneGrad.addColorStop(0.55, `rgba(232, 174, 84, ${(0.07 * flicker * lampGlow).toFixed(3)})`);
      coneGrad.addColorStop(1, 'rgba(232, 174, 84, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(poolCenterX - (isDouble ? 14 : 5), ly);
      ctx.lineTo(poolCenterX + (isDouble ? 14 : 5), ly);
      ctx.lineTo(poolCenterX + (isDouble ? 38 : 34), p.y + 14);
      ctx.lineTo(poolCenterX - (isDouble ? 38 : 34), p.y + 14);
      ctx.closePath();
      ctx.fill();

      // Warm animated gas flame halo inside lantern glass
      const haloCenters = isDouble
        ? [
            { x: p.x - 1, y: ly + 4 },
            { x: p.x + 19, y: ly - 4 },
          ]
        : [{ x: p.x, y: ly }];
      for (const hc of haloCenters) {
        const g = ctx.createRadialGradient(hc.x, hc.y, 2, hc.x, hc.y, 24);
        g.addColorStop(0, `rgba(255, 228, 158, ${(0.76 * flicker * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(244, 178, 76, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hc.x, hc.y, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    ctx.strokeStyle = '#242b33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - h);
    ctx.stroke();
    return;
  }

  // --- GNARLED NOCTURNAL AUTUMN TREE (Seasonally Harmonized Birch & Chestnut Variants) ---
  if (prop.kind === 'tree') {
    const isChestnut = prop.treeVariant === 'chestnut';
    const sprite =
      getIsoSprite(isChestnut ? 'prop_chestnut_tree' : 'prop_tree') ?? getIsoSprite('prop_tree');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const swayRad = Math.sin(now * 0.0014 + prop.gx * 1.9) * 0.018;
    if (sprite) {
      drawHarmonizedSprite(
        ctx,
        sprite,
        p.x,
        p.y + 8,
        {
          targetH: Math.max(142, h * 1.75),
          flipX: (Math.round(prop.gx) % 2) === 1,
          tiltRad: swayRad,
        },
        isChestnut ? SPRITE_PRINT_FILTERS.foliageChestnut : SPRITE_PRINT_FILTERS.foliageBirch
      );
      return;
    }
    ctx.strokeStyle = '#2c2520';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - h * 0.62);
    ctx.stroke();
    return;
  }

  // --- 1940s SUBTERRANEAN LETTERPRESS PRINTING PRESS ---
  if (prop.kind === 'printing_press') {
    const sprite = getIsoSprite('prop_printing_press');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 10, {
        targetH: 64,
        flipX: (Math.round(prop.gx) % 2) === 1,
      });
      return;
    }
  }

  // --- CROW-PERCHED NEIGHBORHOOD NOTICE BULLETIN BOARD ---
  if (prop.kind === 'notice_board') {
    const sprite = getIsoSprite('prop_notice_board');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, {
        targetH: 84,
        flipX: prop.gx > 12,
      });
      return;
    }
  }

  // --- GOTHIC LION STONE FOUNTAIN (Clocktower Park) ---
  if (prop.kind === 'fountain') {
    const sprite = getIsoSprite('prop_lion_fountain');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(
        ctx,
        sprite,
        p.x,
        p.y + 10,
        { targetH: 86 },
        SPRITE_PRINT_FILTERS.parkStone
      );
      // Subtle animated water shimmer ripple inside basin
      const rip = (now * 0.0012 + prop.gx) % 1;
      ctx.strokeStyle = `rgba(176, 212, 224, ${((1 - rip) * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x - 1, p.y - 16, 4 + rip * 11, 2 + rip * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
  }

  // --- HARBOR MOORING BOLLARD, COILED ROPE & SHIP ANCHOR ---
  if (prop.kind === 'bollard') {
    const sprite = getIsoSprite('prop_bollard_anchor');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 7, {
        targetH: 36,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
      });
      return;
    }
  }

  // --- CLUE MERCHANT RAINY-NIGHT KIOSK STALL ---
  if (prop.kind === 'merchant_stall') {
    const sprite = getIsoSprite('prop_merchant_stall');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 10, { targetH: 108 });
      if (lampGlow > 0.15) {
        const flick = 0.9 + Math.sin(now * 0.009 + prop.gx) * 0.1;
        const g = ctx.createRadialGradient(p.x + 28, p.y - 48, 2, p.x + 28, p.y - 48, 32);
        g.addColorStop(0, `rgba(255, 214, 122, ${(0.62 * flick * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x + 28, p.y - 48, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- WROUGHT-IRON VICTORIAN PARK / COURTYARD FENCE ---
  if (prop.kind === 'iron_fence') {
    const sprite = getIsoSprite('prop_iron_fence');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      drawHarmonizedSprite(
        ctx,
        sprite,
        anchor.cx,
        anchor.by + 10,
        {
          targetW: Math.min(118, Math.max(66, anchor.footprintW * 1.0)),
          flipX: d > w,
        },
        SPRITE_PRINT_FILTERS.sewerIron
      );
      return;
    }
  }

  // --- 1940s CRIMSON PILLAR MAILBOX ---
  if (prop.kind === 'mail_pillar') {
    const sprite = getIsoSprite('prop_mail_pillar');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, { targetH: 62 });
      return;
    }
  }

  // --- CELLAR & HARBOR WINE CASK RACK ---
  if (prop.kind === 'cask_rack') {
    const sprite = getIsoSprite('prop_cask_rack');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 10, {
        targetH: 60,
        flipX: (Math.round(prop.gx) % 2) === 1,
      });
      if (lampGlow > 0.15) {
        const flick = 0.88 + Math.sin(now * 0.0085 + prop.gy * 1.7) * 0.12;
        const g = ctx.createRadialGradient(p.x + 12, p.y - 34, 1, p.x + 12, p.y - 34, 18);
        g.addColorStop(0, `rgba(255, 212, 126, ${(0.55 * flick * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x + 12, p.y - 34, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- OAK BARREL, TARP CRATE & COILED ROPE CLUSTER ---
  if (prop.kind === 'barrel_cluster') {
    const sprite = getIsoSprite('prop_barrel_cluster');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, {
        targetH: 52,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
      });
      return;
    }
  }

  // --- 1940s CORNER NEWSSTAND KIOSK (REUSES EXISTING ATLAS SPRITE) ---
  if (prop.kind === 'newsstand') {
    const sprite = getIsoSprite('prop_newsstand');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 10, { targetH: 94 });
      if (lampGlow > 0.14) {
        const flick = 0.92 + Math.sin(now * 0.006 + prop.gx * 1.3) * 0.08;
        const g = ctx.createRadialGradient(p.x, p.y - 48, 2, p.x, p.y - 48, 34);
        g.addColorStop(0, `rgba(255, 214, 128, ${(0.48 * flick * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 48, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- 1940s ORNATE HANGING SHOP SIGNBOARD POST WITH LANTERN CAP ---
  if (prop.kind === 'hanging_sign') {
    const sprite = getIsoSprite('prop_hanging_sign');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const targetH = Math.max(114, h * 1.5);
      const flip = (Math.round(prop.gx + prop.gy) & 1) === 1;
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 6, { targetH, flipX: flip });
      if (lampGlow > 0.14) {
        const flick = 0.9 + Math.sin(now * 0.007 + prop.gx * 2.1 + prop.gy) * 0.1;
        const lx = p.x + (flip ? 18 : -18);
        const ly = p.y - targetH * 0.86;
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
        g.addColorStop(0, `rgba(255, 218, 134, ${(0.48 * flick * lampGlow).toFixed(3)})`);
        g.addColorStop(1, 'rgba(240, 174, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- 1940s EUROPEAN MORRIS POSTER ADVERTISING KIOSK PILLAR ---
  if (prop.kind === 'poster_kiosk') {
    const sprite = getIsoSprite('prop_poster_kiosk');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 9, { targetH: Math.max(102, h * 1.38) });
      return;
    }
  }

  // --- 1940s CAST-IRON SIDEWALK STREET CLOCK POST ---
  if (prop.kind === 'street_clock') {
    const sprite = getIsoSprite('prop_street_clock');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const targetH = Math.max(118, h * 1.42);
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 7, { targetH });
      if (lampGlow > 0.14) {
        const g = ctx.createRadialGradient(p.x, p.y - targetH * 0.68, 2, p.x, p.y - targetH * 0.68, 30);
        g.addColorStop(0, `rgba(252, 232, 184, ${(0.36 * lampGlow).toFixed(3)})`);
        g.addColorStop(1, 'rgba(240, 198, 108, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y - targetH * 0.68, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- EXPANDED 1940s CELLAR & INTERIOR DECOR PROPS ---
  if (prop.kind === 'cellar_bookshelf') {
    const sprite = getIsoSprite('prop_cellar_bookshelf');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH: Math.max(84, h * 1.18) }, SPRITE_PRINT_FILTERS.cellarBrick);
      return;
    }
  }

  if (prop.kind === 'wood_stove') {
    const sprite = getIsoSprite('prop_wood_stove');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const targetH = Math.max(90, h * 1.25);
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.1) {
        const flick = 0.84 + Math.sin(now * 0.009 + prop.gx * 2.1) * 0.16;
        const eg = ctx.createRadialGradient(p.x - 4, p.y - targetH * 0.28, 2, p.x - 4, p.y - targetH * 0.28, 36);
        eg.addColorStop(0, `rgba(255, 166, 76, ${(0.44 * flick).toFixed(3)})`);
        eg.addColorStop(0.55, `rgba(218, 96, 36, ${(0.16 * flick).toFixed(3)})`);
        eg.addColorStop(1, 'rgba(218, 96, 36, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(p.x - 4, p.y - targetH * 0.28, 36, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'map_table') {
    const sprite = getIsoSprite('prop_map_table');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      const targetW = Math.max(108, anchor.footprintW * 0.96);
      drawHarmonizedSprite(ctx, sprite, anchor.cx, anchor.by + 10, { targetW }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.12) {
        const lg = ctx.createRadialGradient(anchor.cx - targetW * 0.18, anchor.by - targetW * 0.34, 2, anchor.cx - targetW * 0.18, anchor.by - targetW * 0.34, 34);
        lg.addColorStop(0, `rgba(176, 232, 162, ${(0.32 * lampGlow).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(130, 200, 120, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(anchor.cx - targetW * 0.18, anchor.by - targetW * 0.34, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'gramophone_stand') {
    const sprite = getIsoSprite('prop_gramophone_stand');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH: Math.max(68, h * 1.18) }, SPRITE_PRINT_FILTERS.printBase);
      return;
    }
  }

  // --- EXPANDED 1940s PARK, HARBOR & ALLEY ATMOSPHERE PROPS ---
  if (prop.kind === 'park_gazebo') {
    const sprite = getIsoSprite('prop_park_gazebo');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      const targetW = Math.max(168, anchor.footprintW * 1.12);
      drawHarmonizedSprite(ctx, sprite, anchor.cx, anchor.by + 12, { targetW }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.14) {
        const estH = (sprite.height / sprite.width) * targetW;
        const g = ctx.createRadialGradient(anchor.cx, anchor.by - estH * 0.36, 3, anchor.cx, anchor.by - estH * 0.36, 54);
        g.addColorStop(0, `rgba(244, 194, 108, ${(0.22 * lampGlow).toFixed(3)})`);
        g.addColorStop(1, 'rgba(244, 194, 108, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(anchor.cx, anchor.by - estH * 0.36, 54, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'willow_tree') {
    const sprite = getIsoSprite('prop_willow_tree');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const swayRad = Math.sin(now * 0.0011 + prop.gx * 1.5) * 0.022;
      drawHarmonizedSprite(
        ctx,
        sprite,
        p.x,
        p.y + 8,
        {
          targetH: Math.max(156, h * 1.82),
          flipX: (Math.round(prop.gy) % 2) === 1,
          tiltRad: swayRad,
        },
        SPRITE_PRINT_FILTERS.printBase
      );
      return;
    }
  }

  if (prop.kind === 'garden_urn') {
    const sprite = getIsoSprite('prop_garden_urn');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH: Math.max(58, h * 1.32) }, SPRITE_PRINT_FILTERS.printBase);
      return;
    }
  }

  if (prop.kind === 'park_balustrade') {
    const sprite = getIsoSprite('prop_park_balustrade');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      drawHarmonizedSprite(
        ctx,
        sprite,
        anchor.cx,
        anchor.by + 8,
        { targetW: Math.max(70, anchor.footprintW * 0.98) },
        SPRITE_PRINT_FILTERS.printBase
      );
      return;
    }
  }

  if (prop.kind === 'moored_rowboat') {
    const sprite = getIsoSprite('prop_moored_rowboat');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const bobY = Math.sin(now * 0.0019 + prop.gx * 1.4) * 2.2;
      const tilt = Math.sin(now * 0.0014 + prop.gy * 1.1) * 0.025;
      // Expanding hull water ripple ellipse
      const rip = ((now * 0.0005 + prop.gx * 0.37) % 1 + 1) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(176, 214, 232, ${(0.34 * (1 - rip)).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 24 + rip * 18, 10 + rip * 8, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const targetW = 74;
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 10 + bobY, { targetW, tiltRad: tilt }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.1) {
        const flick = 0.85 + Math.sin(now * 0.008 + prop.gx) * 0.15;
        const lg = ctx.createRadialGradient(p.x - 21, p.y - 6 + bobY, 2, p.x - 21, p.y - 6 + bobY, 34);
        lg.addColorStop(0, `rgba(255, 198, 96, ${(0.52 * lampGlow * flick).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(255, 178, 72, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(p.x - 21, p.y - 6 + bobY, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'tarp_cargo') {
    const sprite = getIsoSprite('prop_tarp_cargo');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 10, { targetH: Math.max(66, h * 1.88) }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.1) {
        const flick = 0.86 + Math.sin(now * 0.007 + prop.gx * 1.9) * 0.14;
        const lg = ctx.createRadialGradient(p.x + 14, p.y - 10, 2, p.x + 14, p.y - 10, 32);
        lg.addColorStop(0, `rgba(250, 190, 92, ${(0.44 * lampGlow * flick).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(240, 152, 58, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(p.x + 14, p.y - 10, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'steam_winch') {
    const sprite = getIsoSprite('prop_steam_winch');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      const targetH = Math.max(76, h * 1.32);
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH }, SPRITE_PRINT_FILTERS.printBase);
      drawRisingSmokePlume(ctx, p.x + 14, p.y - targetH * 0.88, now, prop.gx + prop.gy, {
        count: 4,
        rise: 44,
        radius: 6.5,
        color: '214, 224, 232',
        alpha: 0.28,
      });
      return;
    }
  }

  if (prop.kind === 'fishing_net_rack') {
    const sprite = getIsoSprite('prop_fishing_net_rack');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH: Math.max(62, h * 1.38) }, SPRITE_PRINT_FILTERS.printBase);
      return;
    }
  }

  if (prop.kind === 'coal_shed') {
    const sprite = getIsoSprite('prop_coal_shed');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      const targetW = Math.max(126, anchor.footprintW * 1.06);
      const estH = (sprite.height / sprite.width) * targetW;
      drawHarmonizedSprite(ctx, sprite, anchor.cx, anchor.by + 10, { targetW }, SPRITE_PRINT_FILTERS.cellarBrick);
      drawRisingSmokePlume(ctx, anchor.cx - targetW * 0.22, anchor.by - estH * 0.82, now, prop.gx * 1.7 + prop.gy, {
        count: 3,
        rise: 38,
        radius: 5.5,
        color: '188, 194, 204',
        alpha: 0.22,
      });
      return;
    }
  }

  if (prop.kind === 'market_stall') {
    const sprite = getIsoSprite('prop_market_stall');
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    if (sprite) {
      const targetW = Math.max(108, anchor.footprintW * 1.05);
      drawHarmonizedSprite(ctx, sprite, anchor.cx, anchor.by + 10, { targetW }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.1) {
        const flick = 0.88 + Math.sin(now * 0.008 + prop.gx) * 0.12;
        const lg = ctx.createRadialGradient(anchor.cx + targetW * 0.24, anchor.by - targetW * 0.36, 2, anchor.cx + targetW * 0.24, anchor.by - targetW * 0.36, 40);
        lg.addColorStop(0, `rgba(255, 198, 98, ${(0.48 * lampGlow * flick).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(240, 162, 62, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(anchor.cx + targetW * 0.24, anchor.by - targetW * 0.36, 40, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  if (prop.kind === 'stone_well') {
    const sprite = getIsoSprite('prop_stone_well');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 8, { targetH: Math.max(92, h * 1.48) }, SPRITE_PRINT_FILTERS.printBase);
      return;
    }
  }

  if (prop.kind === 'alley_arch_gate') {
    const sprite = getIsoSprite('prop_alley_arch_gate');
    const p = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    if (sprite) {
      const targetH = Math.max(134, h * 1.65);
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + 10, { targetH }, SPRITE_PRINT_FILTERS.printBase);
      if (lampGlow > 0.1) {
        const flick = 0.87 + Math.sin(now * 0.0075 + prop.gx * 1.5) * 0.13;
        const lg = ctx.createRadialGradient(p.x + 2, p.y - targetH * 0.62, 2, p.x + 2, p.y - targetH * 0.62, 46);
        lg.addColorStop(0, `rgba(255, 202, 102, ${(0.52 * lampGlow * flick).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(244, 168, 66, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(p.x + 2, p.y - targetH * 0.62, 46, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- STAGE 6: RICHER CORE DISTRICT & MULTI-FLOOR PROPS ---
  if (
    prop.kind === 'cellar_bulkhead' ||
    prop.kind === 'wine_vault' ||
    prop.kind === 'boiler_tank' ||
    prop.kind === 'detective_desk' ||
    prop.kind === 'street_sign_clock' ||
    prop.kind === 'lifebuoy_post' ||
    prop.kind === 'buoy_lantern' ||
    prop.kind === 'conservatory_bench' ||
    prop.kind === 'wooden_stairs' ||
    prop.kind === 'attic_bed' ||
    prop.kind === 'tavern_bar' ||
    prop.kind === 'brass_telescope'
  ) {
    const specMap = {
      cellar_bulkhead: ['prop_cellar_bulkhead', 112, 10, '#f2b458', 0.48, 56, 0.34],
      wine_vault: ['prop_wine_vault', 110, 10, '#e9ad56', 0.32, 46, 0.42],
      boiler_tank: ['prop_boiler_tank', 88, 9, null, 0, 0, 0],
      detective_desk: ['prop_detective_desk', 76, 8, '#78d294', 0.46, 44, 0.56],
      street_sign_clock: ['prop_street_sign_clock', 124, 9, '#f6cc76', 0.4, 38, 0.72],
      lifebuoy_post: ['prop_lifebuoy_post', 92, 8, null, 0, 0, 0],
      buoy_lantern: ['prop_buoy_lantern', 64, 7, '#f5ba5c', 0.54, 48, 0.58],
      conservatory_bench: ['prop_conservatory_bench', 80, 9, null, 0, 0, 0],
      wooden_stairs: ['prop_wooden_stairs', 128, 10, null, 0, 0, 0],
      attic_bed: ['prop_attic_bed', 88, 9, '#f2bd62', 0.36, 40, 0.48],
      tavern_bar: ['prop_tavern_bar', 106, 10, '#f5b04f', 0.38, 54, 0.52],
      brass_telescope: ['prop_brass_telescope', 104, 9, '#a6c6de', 0.24, 36, 0.62],
    } as const;
    const [key, baseH, yOff, haloColor, haloAlpha, haloR, haloLift] = specMap[prop.kind];
    const sprite = getIsoSprite(key);
    const p = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    if (sprite) {
      const targetH = Math.max(baseH, h * 1.45);
      drawHarmonizedSprite(ctx, sprite, p.x, p.y + yOff, { targetH }, SPRITE_PRINT_FILTERS.printBase);
      if (haloColor && lampGlow > 0.08) {
        const flick = 0.9 + Math.sin(now * 0.006 + prop.gx * 1.7) * 0.1;
        const hy = p.y - targetH * haloLift;
        const lg = ctx.createRadialGradient(p.x, hy, 2, p.x, hy, haloR);
        const a = (haloAlpha * lampGlow * flick).toFixed(3);
        const hr = parseInt(haloColor.slice(1, 3), 16);
        const hg = parseInt(haloColor.slice(3, 5), 16);
        const hb = parseInt(haloColor.slice(5, 7), 16);
        lg.addColorStop(0, `rgba(${hr}, ${hg}, ${hb}, ${a})`);
        lg.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(p.x, hy, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- 1940s ENAMEL TELEPHONE BOOTH (REUSES EXISTING ATLAS SPRITE) ---
  if (prop.kind === 'phone_booth') {
    const sprite = getIsoSprite('prop_phone_booth');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 9, { targetH: 94 });
      if (lampGlow > 0.16) {
        const g = ctx.createRadialGradient(p.x, p.y - 54, 2, p.x, p.y - 54, 26);
        g.addColorStop(0, `rgba(246, 206, 128, ${(0.38 * lampGlow).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 54, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
  }

  // --- PARKED VINTAGE BICYCLE RACK (1940s WOODCUT SPRITE) ---
  if (prop.kind === 'bike_rack') {
    const sprite = getIsoSprite('prop_bike_rack') ?? getIsoSprite('prop_bike');
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    if (sprite) {
      drawAnchoredSprite(ctx, sprite, p.x, p.y + 8, {
        targetH: 46,
        flipX: (Math.round(prop.gx) % 2) === 1,
      });
      return;
    }
  }

  // --- VINTAGE 1940s FOGBELL ELECTRIC STREETCAR / TRAM CAR ---
  if (prop.kind === 'tram_car') {
    const anchor = getFootprintAnchor(prop.gx, prop.gy, w, d);
    const dirAlongX = w >= d;
    const tramSprite = getIsoSprite('prop_tram_car');
    if (tramSprite) {
      drawHarmonizedSprite(
        ctx,
        tramSprite,
        anchor.cx,
        anchor.by + 12,
        { targetW: Math.min(265, Math.max(195, anchor.footprintW * 1.12)), flipX: dirAlongX },
        SPRITE_PRINT_FILTERS.printBase
      );
      if (lampGlow > 0.15) {
        const tg = ctx.createRadialGradient(anchor.cx, anchor.by - 52, 4, anchor.cx, anchor.by - 52, 74);
        tg.addColorStop(0, `rgba(255, 206, 120, ${(0.24 * lampGlow).toFixed(2)})`);
        tg.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(anchor.cx, anchor.by - 52, 74, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const p0 = gridToIso(prop.gx + (dirAlongX ? 0.15 : 0.5), prop.gy + (dirAlongX ? 0.5 : 0.15));
    const p1 = gridToIso(prop.gx + (dirAlongX ? w - 0.15 : 0.5), prop.gy + (dirAlongX ? 0.5 : d - 0.15));
    const side = dirAlongX ? { x: -12, y: 6 } : { x: 12, y: 6 };
    const bodyH = 44;
    const skirtY = -8;
    ctx.save();

    // Bogie wheels / iron undercarriage
    ctx.fillStyle = '#18191b';
    for (const frac of [0.22, 0.78]) {
      const wx = p0.x + (p1.x - p0.x) * frac;
      const wy = p0.y + (p1.y - p0.y) * frac;
      ctx.beginPath();
      ctx.ellipse(wx, wy + 1, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back-side extruded wall
    ctx.fillStyle = '#2d3b34';
    ctx.strokeStyle = '#141210';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p0.x + side.x, p0.y + side.y + skirtY);
    ctx.lineTo(p1.x + side.x, p1.y + side.y + skirtY);
    ctx.lineTo(p1.x + side.x, p1.y + side.y + skirtY - bodyH);
    ctx.lineTo(p0.x + side.x, p0.y + side.y + skirtY - bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front-side lower oxblood trim & upper muted sage-olive hull
    ctx.fillStyle = '#3b4a41';
    ctx.beginPath();
    ctx.moveTo(p0.x - side.x, p0.y - side.y + skirtY);
    ctx.lineTo(p1.x - side.x, p1.y - side.y + skirtY);
    ctx.lineTo(p1.x - side.x, p1.y - side.y + skirtY - bodyH);
    ctx.lineTo(p0.x - side.x, p0.y - side.y + skirtY - bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower oxblood stripe
    ctx.fillStyle = '#6c2924';
    ctx.beginPath();
    ctx.moveTo(p0.x - side.x, p0.y - side.y + skirtY);
    ctx.lineTo(p1.x - side.x, p1.y - side.y + skirtY);
    ctx.lineTo(p1.x - side.x, p1.y - side.y + skirtY - 14);
    ctx.lineTo(p0.x - side.x, p0.y - side.y + skirtY - 14);
    ctx.closePath();
    ctx.fill();

    // Glowing passenger windows (4 arched woodcut panes)
    const winAlpha = Math.max(0.28, Math.min(0.95, 0.35 + lampGlow * 0.65));
    for (let i = 0; i < 4; i++) {
      const t0 = 0.12 + i * 0.2;
      const t1 = t0 + 0.14;
      const x0 = p0.x - side.x + (p1.x - p0.x) * t0;
      const y0 = p0.y - side.y + (p1.y - p0.y) * t0 + skirtY - 20;
      const x1 = p0.x - side.x + (p1.x - p0.x) * t1;
      const y1 = p0.y - side.y + (p1.y - p0.y) * t1 + skirtY - 20;
      ctx.fillStyle = `rgba(242, 198, 114, ${winAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1, y1 - 16);
      ctx.lineTo(x0, y0 - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // End cab face + round brass headlamp
    const endX = p1.x;
    const endY = p1.y + skirtY;
    ctx.fillStyle = '#4f221e';
    ctx.beginPath();
    ctx.moveTo(endX - side.x, endY);
    ctx.lineTo(endX + side.x, endY + side.y * 2);
    ctx.lineTo(endX + side.x, endY + side.y * 2 - bodyH);
    ctx.lineTo(endX - side.x, endY - bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#141210';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass headlamp glow
    const hx = endX;
    const hy = endY + side.y - 10;
    if (lampGlow > 0.14) {
      const hg = ctx.createRadialGradient(hx, hy, 1, hx, hy, 22);
      hg.addColorStop(0, `rgba(255, 232, 168, ${(0.72 * lampGlow).toFixed(2)})`);
      hg.addColorStop(1, 'rgba(240, 184, 88, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, hy, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f4d68c';
    ctx.strokeStyle = '#241e18';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clerestory roof
    ctx.fillStyle = '#24292e';
    ctx.beginPath();
    ctx.moveTo(p0.x - side.x * 1.05, p0.y - side.y * 1.05 + skirtY - bodyH);
    ctx.lineTo(p1.x - side.x * 1.05, p1.y - side.y * 1.05 + skirtY - bodyH);
    ctx.lineTo(p1.x + side.x * 1.05, p1.y + side.y * 1.05 + skirtY - bodyH);
    ctx.lineTo(p0.x + side.x * 1.05, p0.y + side.y * 1.05 + skirtY - bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Roof clerestory ridge & folded iron pantograph
    const midX = anchor.cx;
    const midY = (p0.y + p1.y) * 0.5 + skirtY - bodyH - 4;
    ctx.strokeStyle = '#181a1c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(midX - 10, midY);
    ctx.lineTo(midX, midY - 16);
    ctx.lineTo(midX + 10, midY);
    ctx.moveTo(midX - 11, midY - 16);
    ctx.lineTo(midX + 11, midY - 16);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- CARVED STONE STREET PLANTER TROUGH WITH DAMP FERNS ---
  if (prop.kind === 'planter_box') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const planterSprite = getIsoSprite('prop_planter_box');
    if (planterSprite) {
      drawAnchoredSprite(ctx, planterSprite, p.x, p.y + 8, {
        targetH: 42,
        flipX: (Math.round(prop.gx + prop.gy) % 2) === 1,
      });
      return;
    }
    ctx.save();
    // Carved limestone planter box (left & right faces)
    ctx.fillStyle = '#5e5a50';
    ctx.strokeStyle = '#161411';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(p.x - 16, p.y - 2);
    ctx.lineTo(p.x, p.y + 6);
    ctx.lineTo(p.x, p.y - 8);
    ctx.lineTo(p.x - 16, p.y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#47443c';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 6);
    ctx.lineTo(p.x + 16, p.y - 2);
    ctx.lineTo(p.x + 16, p.y - 16);
    ctx.lineTo(p.x, p.y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim & dark damp soil
    ctx.fillStyle = '#7c7669';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 24);
    ctx.lineTo(p.x + 17, p.y - 16);
    ctx.lineTo(p.x, p.y - 8);
    ctx.lineTo(p.x - 17, p.y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#24201a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 21);
    ctx.lineTo(p.x + 12, p.y - 15.5);
    ctx.lineTo(p.x, p.y - 10.5);
    ctx.lineTo(p.x - 12, p.y - 15.5);
    ctx.closePath();
    ctx.fill();

    // Muted sage/pinewood woodcut foliage tufts
    const sway = Math.sin(now * 0.002 + prop.gx * 1.1) * 1.2;
    const leaves = [
      { ox: -7, oy: -20, rx: 6, ry: 4.5, col: '#2f4536' },
      { ox: 6, oy: -19, rx: 6.5, ry: 4.5, col: '#3a5442' },
      { ox: 0, oy: -24, rx: 8, ry: 5.5, col: '#47634d' },
      { ox: -3, oy: -22, rx: 4, ry: 3.5, col: '#5c785c' },
    ];
    for (const lf of leaves) {
      ctx.fillStyle = lf.col;
      ctx.beginPath();
      ctx.ellipse(p.x + lf.ox + sway * 0.5, p.y + lf.oy, lf.rx, lf.ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#141a15';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TWO-WHEELED WOODEN CARGO HANDCART WITH BURLAP SACKS ---
  if (prop.kind === 'handcart') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const cartSprite = getIsoSprite('prop_handcart');
    if (cartSprite) {
      drawAnchoredSprite(ctx, cartSprite, p.x, p.y + 10, {
        targetH: 48,
        flipX: (Math.round(prop.gx) % 2) === 1,
      });
      return;
    }
    ctx.save();
    // Wooden handles extending to the left
    ctx.strokeStyle = '#3b2d20';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(p.x - 22, p.y - 4);
    ctx.lineTo(p.x - 6, p.y - 10);
    ctx.moveTo(p.x - 18, p.y + 1);
    ctx.lineTo(p.x - 2, p.y - 5);
    ctx.stroke();

    // Cart plank bed
    ctx.fillStyle = '#5c432c';
    ctx.strokeStyle = '#19140f';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(p.x - 14, p.y - 9);
    ctx.lineTo(p.x + 8, p.y - 18);
    ctx.lineTo(p.x + 20, p.y - 11);
    ctx.lineTo(p.x - 2, p.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heaped burlap sacks & tied crate
    ctx.fillStyle = '#9a8460';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y - 16, 10, 6.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#856e4d';
    ctx.beginPath();
    ctx.ellipse(p.x + 9, p.y - 14, 7.5, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6c4d32';
    ctx.fillRect(p.x - 8, p.y - 21, 9, 9);
    ctx.strokeRect(p.x - 8, p.y - 21, 9, 9);

    // Front spoked iron-rimmed wheel
    ctx.strokeStyle = '#1c1814';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(p.x + 8, p.y - 1, 7, 9, -0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#4e3926';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(p.x + 2, p.y - 1);
    ctx.lineTo(p.x + 14, p.y - 1);
    ctx.moveTo(p.x + 8, p.y - 9);
    ctx.lineTo(p.x + 8, p.y + 7);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- CAST-IRON CRIMSON FIRE HYDRANT ---
  if (prop.kind === 'hydrant') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const hydSprite = getIsoSprite('prop_hydrant');
    if (hydSprite) {
      drawAnchoredSprite(ctx, hydSprite, p.x, p.y + 6, { targetH: 34 });
      return;
    }
    ctx.save();
    ctx.fillStyle = '#201e1d';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7e2a24';
    ctx.strokeStyle = '#14110f';
    ctx.lineWidth = 1.3;
    ctx.fillRect(p.x - 4.2, p.y - 18, 8.4, 18);
    ctx.strokeRect(p.x - 4.2, p.y - 18, 8.4, 18);

    // Side brass nozzles
    ctx.fillStyle = '#c59b45';
    ctx.fillRect(p.x - 6.8, p.y - 14.5, 2.8, 4.2);
    ctx.fillRect(p.x + 4.0, p.y - 14.5, 2.8, 4.2);

    // Domed cap + top nut
    ctx.fillStyle = '#92342c';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 18, 4.6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dfc07b';
    ctx.fillRect(p.x - 1.5, p.y - 24, 3, 2.5);
    ctx.restore();
    return;
  }

  // --- WROUGHT-IRON NIGHTWATCH COAL BRAZIER (WITH LIVE FLICKERING EMBERS) ---
  if (prop.kind === 'brazier') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const flick = 0.86 + Math.sin(now * 0.011 + prop.gx * 2.1) * 0.14;
    const brazierSprite = getIsoSprite('prop_brazier');
    if (brazierSprite) {
      if (lampGlow > 0.08) {
        const bg = ctx.createRadialGradient(p.x, p.y - 4, 2, p.x, p.y - 4, 42 * flick);
        bg.addColorStop(0, `rgba(255, 148, 56, ${(0.36 * flick * Math.max(0.45, lampGlow)).toFixed(2)})`);
        bg.addColorStop(1, 'rgba(200, 82, 24, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 2, 42 * flick, 20 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawAnchoredSprite(ctx, brazierSprite, p.x, p.y + 6, { targetH: 40 });
      const fg = ctx.createRadialGradient(p.x, p.y - 22, 1, p.x, p.y - 22, 18 * flick);
      fg.addColorStop(0, `rgba(255, 214, 112, ${(0.58 * flick).toFixed(2)})`);
      fg.addColorStop(1, 'rgba(240, 128, 36, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 22, 18 * flick, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.save();
    // Warm ember bounce light pool on wet cobble
    if (lampGlow > 0.08) {
      const bg = ctx.createRadialGradient(p.x, p.y - 4, 2, p.x, p.y - 4, 38 * flick);
      bg.addColorStop(0, `rgba(255, 148, 56, ${(0.34 * flick * Math.max(0.45, lampGlow)).toFixed(2)})`);
      bg.addColorStop(1, 'rgba(200, 82, 24, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2, 38 * flick, 18 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron tripod legs
    ctx.strokeStyle = '#1b1a18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y + 2);
    ctx.lineTo(p.x - 2, p.y - 14);
    ctx.moveTo(p.x + 8, p.y + 2);
    ctx.lineTo(p.x + 2, p.y - 14);
    ctx.moveTo(p.x, p.y + 4);
    ctx.lineTo(p.x, p.y - 14);
    ctx.stroke();

    // Iron fire basket
    ctx.fillStyle = '#252320';
    ctx.strokeStyle = '#141210';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y - 24);
    ctx.lineTo(p.x + 10, p.y - 24);
    ctx.lineTo(p.x + 7, p.y - 13);
    ctx.lineTo(p.x - 7, p.y - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing coal bed & lively woodcut flame tongues
    ctx.fillStyle = '#ff9238';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 24, 8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffd06b';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 24);
    ctx.quadraticCurveTo(p.x - 2, p.y - 36 * flick - 4, p.x, p.y - 34 * flick - 6);
    ctx.quadraticCurveTo(p.x + 4, p.y - 30 * flick - 4, p.x + 6, p.y - 24);
    ctx.closePath();
    ctx.fill();

    // Iron cage bars across basket
    ctx.strokeStyle = '#191714';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y - 24);
    ctx.lineTo(p.x - 3, p.y - 13);
    ctx.moveTo(p.x + 4, p.y - 24);
    ctx.lineTo(p.x + 3, p.y - 13);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- WEATHERED GOTHIC LIMESTONE GRAVESTONE / CROSS SLAB ---
  if (prop.kind === 'gravestone') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const graveSprite = getIsoSprite('prop_gravestone');
    if (graveSprite) {
      drawAnchoredSprite(ctx, graveSprite, p.x, p.y + 8, {
        targetH: 44,
        flipX: (Math.abs(Math.floor(prop.gx * 7 + prop.gy * 13)) % 2) === 1,
      });
      return;
    }
    const variant = Math.abs(Math.floor(prop.gx * 7 + prop.gy * 13)) % 3;
    ctx.save();
    // Mossy stone plinth
    ctx.fillStyle = '#3d4239';
    ctx.strokeStyle = '#151614';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(p.x - 11, p.y);
    ctx.lineTo(p.x, p.y + 5);
    ctx.lineTo(p.x + 11, p.y);
    ctx.lineTo(p.x, p.y - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.translate(p.x, p.y - 1);
    if (variant === 0) {
      // Slightly tilted cross
      ctx.rotate(-0.07);
      ctx.fillStyle = '#70716b';
      ctx.fillRect(-2.8, -32, 5.6, 32);
      ctx.strokeRect(-2.8, -32, 5.6, 32);
      ctx.fillRect(-9.5, -24, 19, 5);
      ctx.strokeRect(-9.5, -24, 19, 5);
    } else if (variant === 1) {
      // Rounded Gothic headstone
      ctx.rotate(0.04);
      ctx.fillStyle = '#666862';
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-8, -22);
      ctx.arc(0, -22, 8, Math.PI, 0);
      ctx.lineTo(8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(28, 30, 26, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(4, -18);
      ctx.moveTo(-4, -13);
      ctx.lineTo(3, -13);
      ctx.stroke();
    } else {
      // Tapered obelisk stele
      ctx.fillStyle = '#5e615c';
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-3.8, -30);
      ctx.lineTo(0, -37);
      ctx.lineTo(3.8, -30);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
}

function drawPlayerInvestigator(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  facingBlend: number,
  isBackView: boolean,
  stridePhase: number,
  walkBlend: number,
  now: number
) {
  const p = gridToIso(gx + 0.5, gy + 0.5);
  const rigKey: RiggedCharacterKey = isBackView ? 'char_protagonist_back' : 'char_protagonist';
  const rig = getRiggedCharacter(rigKey) ?? getRiggedCharacter('char_protagonist');

  // Ground warm brass lantern reflection pool (projected cast shadow & contact AO drawn in ground shadow pass)
  const flick = 0.9 + Math.sin(now * 0.011) * 0.1;
  const poolGrad = ctx.createRadialGradient(p.x, p.y + 3, 2, p.x, p.y + 3, 30);
  poolGrad.addColorStop(0, `rgba(238, 184, 96, ${(0.24 * flick).toFixed(3)})`);
  poolGrad.addColorStop(1, 'rgba(238, 184, 96, 0)');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (rig) {
    const { bobPx, facingSign } = drawRiggedCharacter(ctx, rig, p.x, p.y + 3, {
      stridePhase,
      walkBlend,
      facingBlend,
      targetH: 66,
      nowMs: now,
      seed: 0.4,
      isBackView: rigKey === 'char_protagonist_back',
    });

    // Warm flickering brass-lantern glow synced smoothly with stride bob & turn
    const lanternSide = facingSign;
    const lx = p.x + lanternSide * (isBackView ? 15 : 13) * Math.max(0.35, Math.abs(facingBlend));
    const ly = p.y - (isBackView ? 30 : 33) - bobPx;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 20);
    lg.addColorStop(0, `rgba(255, 228, 148, ${(0.64 * flick).toFixed(2)})`);
    lg.addColorStop(0.5, `rgba(240, 178, 78, ${(0.22 * flick).toFixed(2)})`);
    lg.addColorStop(1, 'rgba(240, 172, 72, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 20, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cold midnight breath wisp near collar
    const breathT = (now * 0.00055) % 1;
    if (breathT < 0.72) {
      const bt = breathT / 0.72;
      ctx.fillStyle = `rgba(218, 228, 238, ${((1 - bt) * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(
        p.x + lanternSide * (3.5 + bt * 8),
        p.y - 54 - bt * 7 - bobPx,
        2.2 + bt * 4.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    return;
  }

  // Fallback silhouette while sprite decodes
  const bob = Math.abs(Math.cos(stridePhase)) * 2.5 * walkBlend;
  ctx.fillStyle = '#232a34';
  ctx.beginPath();
  ctx.moveTo(p.x - 10, p.y - 6 - bob);
  ctx.lineTo(p.x - 7, p.y - 29 - bob);
  ctx.lineTo(p.x + 7, p.y - 29 - bob);
  ctx.lineTo(p.x + 11, p.y - 6 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e5d4bc';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 35 - bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawWorldEntity(
  ctx: CanvasRenderingContext2D,
  ent: ResolvedEntity,
  motion: NpcMotionState | null,
  isHovered: boolean,
  isActive: boolean,
  now: number
) {
  const liveGx = motion ? motion.gx : ent.gx;
  const liveGy = motion ? motion.gy : ent.gy;
  const p = gridToIso(liveGx + 0.5, liveGy + 0.5);
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);

  // Special rotating branch quest beacon ring
  if (ent.hasBranchBeacon) {
    ctx.strokeStyle = `rgba(218, 168, 86, ${(0.58 + pulse * 0.38).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 24 + pulse * 4, 11 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hover or active selection halo
  if (isHovered || isActive) {
    ctx.strokeStyle = isActive ? '#e6b25c' : 'rgba(242, 232, 210, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 20, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // --- ICONIC PHONE BOOTH ENTITY (ent_yard_friend_phone) ---
  if (ent.def.id === 'ent_yard_friend_phone') {
    const boothSprite = getIsoSprite('prop_phone_booth');
    if (boothSprite) {
      drawAnchoredSprite(ctx, boothSprite, p.x, p.y + 7, { targetH: 94 });
      const ringT = (now * 0.0014) % 1;
      ctx.strokeStyle = `rgba(232, 164, 84, ${((1 - ringT) * 0.58).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 62, 8 + ringT * 18, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
  }

  // --- FULL-BODY 1940s WOODCUT NPC ARTICULATED RIGS (Silky 60fps Stride + Idle Breathing) ---
  if (ent.def.kind === 'npc') {
    const spriteKey = resolveEntitySpriteKey(ent.def.id) as RiggedCharacterKey | null;
    const rig = spriteKey ? getRiggedCharacter(spriteKey) : null;
    const stridePhase = motion?.stridePhase ?? 0;
    const walkBlend = motion?.walkBlend ?? 0;
    const facingBlend = motion?.facingBlend ?? (rig?.defaultFacing ?? 1);
    const accent = ent.def.accent ?? '#4e7a8c';
    const seed = ent.gx * 1.7 + ent.gy * 0.9;

    // Ground attitude ring when Truth Canvas / factions shift NPC to hostile or allied
    if (ent.attitude && (ent.attitude.level === 'hostile' || ent.attitude.level === 'allied')) {
      ctx.strokeStyle = ent.attitude.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 16, 7.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const targetH = ent.def.id === 'ent_cel_streamer' ? 58 : 65;

    if (rig) {
      const { bobPx, facingSign } = drawRiggedCharacter(ctx, rig, p.x, p.y + 3, {
        stridePhase,
        walkBlend,
        facingBlend,
        targetH,
        nowMs: now,
        seed,
      });

      const absFace = Math.max(0.35, Math.abs(facingBlend));

      // Captain's glowing storm lantern, Merchant's raised brass lantern & Streamer's glowing camera screen accents
      if (ent.def.id === 'ent_harbor_captain') {
        const lx = p.x + facingSign * 12 * absFace;
        const ly = p.y - 21 - bobPx;
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
        g.addColorStop(0, 'rgba(252, 212, 126, 0.55)');
        g.addColorStop(1, 'rgba(252, 212, 126, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.def.id === 'ent_yard_clue_merchant') {
        const lx = p.x + facingSign * 16.5 * absFace;
        const ly = p.y - 35 - bobPx;
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
        g.addColorStop(0, 'rgba(255, 216, 118, 0.72)');
        g.addColorStop(1, 'rgba(244, 180, 70, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 18, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.def.id === 'ent_cel_streamer') {
        const lx = p.x + facingSign * 11.5 * absFace;
        const ly = p.y - 34 - bobPx;
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 13);
        g.addColorStop(0, 'rgba(148, 224, 242, 0.5)');
        g.addColorStop(1, 'rgba(148, 224, 242, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp archival wax-seal monogram badge above head when hovered, active, visiting, merchant, or carrying a branch quest
      if (
        isHovered ||
        isActive ||
        ent.hasBranchBeacon ||
        ent.isVisiting ||
        ent.def.id === 'ent_yard_clue_merchant'
      ) {
        const badgeY = p.y - targetH - 8 - bobPx;
        ctx.fillStyle = ent.hasBranchBeacon ? '#c88c32' : accent;
        ctx.beginPath();
        ctx.arc(p.x, badgeY, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f2e8d5';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#f7f1e3';
        ctx.font = 'bold 10px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.def.monogram ?? '人', p.x, badgeY + 0.5);
      }
      return;
    }

    // Fallback silhouette while sprite decodes
    const bob = Math.abs(Math.cos(stridePhase)) * 2.2 * walkBlend;
    ctx.fillStyle = '#1b2028';
    ctx.beginPath();
    ctx.moveTo(p.x - 9, p.y - 2);
    ctx.lineTo(p.x - 6, p.y - 26 - bob);
    ctx.lineTo(p.x + 6, p.y - 26 - bob);
    ctx.lineTo(p.x + 9, p.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }

  // --- ARCHIVAL DOSSIER STATIONS (Bespoke 1940s Physical Props per District!) ---
  if (ent.def.kind === 'dossier') {
    const dossierKey = resolveEntitySpriteKey(ent.def.id) ?? 'prop_dossier_stack';
    const dossierSprite = getIsoSprite(dossierKey) ?? getIsoSprite('prop_dossier_stack');
    const isFloatingFolio = dossierKey === 'prop_dossier_stack';
    const bob = isFloatingFolio ? Math.sin(now * 0.0038 + ent.gx) * 2.2 : 0;

    ctx.fillStyle = ent.hasUnreadDossier ? 'rgba(226, 176, 86, 0.24)' : 'rgba(130, 144, 158, 0.12)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, isFloatingFolio ? 22 : 26, isFloatingFolio ? 10 : 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ent.hasUnreadDossier) {
      ctx.strokeStyle = `rgba(232, 182, 92, ${(0.48 + pulse * 0.38).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(
        p.x,
        p.y + 3,
        (isFloatingFolio ? 23 : 27) + pulse * 3,
        (isFloatingFolio ? 10.5 : 12.5) + pulse * 1.4,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    if (dossierSprite) {
      const targetH =
        dossierKey === 'prop_filing_cabinet'
          ? 64
          : dossierKey === 'prop_newsstand'
          ? 62
          : dossierKey === 'prop_typewriter_desk'
          ? 58
          : dossierKey === 'prop_smuggler_ledger'
          ? 56
          : dossierKey === 'prop_secret_strongbox'
          ? 48
          : 40;
      drawAnchoredSprite(ctx, dossierSprite, p.x, p.y + (isFloatingFolio ? 6 : 9) + bob, {
        targetH,
        alpha: ent.hasUnreadDossier ? 1 : 0.84,
      });

      // Warm brass desk/oil-lamp flicker over lighted dossier stations
      if (dossierKey === 'prop_smuggler_ledger' || dossierKey === 'prop_typewriter_desk') {
        const flick = 0.86 + Math.sin(now * 0.011 + ent.gx) * 0.14;
        const lx = p.x + (dossierKey === 'prop_typewriter_desk' ? 14 : 6);
        const ly = p.y - (dossierKey === 'prop_typewriter_desk' ? 32 : 34);
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 24);
        g.addColorStop(0, `rgba(255, 224, 144, ${(0.56 * flick).toFixed(2)})`);
        g.addColorStop(1, 'rgba(240, 174, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Fallback tilted 1940s archival folder while atlas loads
    ctx.save();
    ctx.translate(p.x, p.y - 14 + bob);
    ctx.rotate(-0.08);
    ctx.fillStyle = ent.hasUnreadDossier ? '#ede0c2' : '#9c9382';
    ctx.fillRect(-10, -13, 20, 25);
    ctx.strokeStyle = '#1a1e24';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-10, -13, 20, 25);
    ctx.fillStyle = ent.hasUnreadDossier ? '#9e2e26' : '#5e4b45';
    ctx.beginPath();
    ctx.arc(4, 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- DISTRICT TRANSITION PORTAL ARCHWAY (Illustrated Wrought-Iron Archway) ---
  if (ent.def.kind === 'portal') {
    const glow = 0.42 + pulse * 0.34;
    ctx.fillStyle = `rgba(212, 163, 89, ${glow.toFixed(2)})`;
    drawIsoDiamond(ctx, p.x, p.y, 48, 24);
    ctx.fill();
    ctx.strokeStyle = '#f2dca9';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const archSprite = getIsoSprite('prop_archway_gate');
    if (archSprite) {
      drawAnchoredSprite(ctx, archSprite, p.x, p.y + 10, { targetH: 128 });
      return;
    }

    // Fallback archway
    ctx.strokeStyle = '#1a1f26';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(p.x - 16, p.y - 2);
    ctx.lineTo(p.x - 16, p.y - 26);
    ctx.quadraticCurveTo(p.x, p.y - 40, p.x + 16, p.y - 26);
    ctx.lineTo(p.x + 16, p.y - 2);
    ctx.stroke();
    return;
  }

  // --- PHYSICAL CLUE OBJECTS (Bicycle, Vintage TV, Shortwave Radio, Crime Scene, Sewer Hatch) ---
  const objSpriteKey = resolveEntitySpriteKey(ent.def.id);
  const objSprite = objSpriteKey ? getIsoSprite(objSpriteKey) : null;

  if (objSprite) {
    // Subtle interactive highlight ring beneath physical evidence prop
    ctx.strokeStyle = ent.isInteracted
      ? 'rgba(95, 160, 143, 0.5)'
      : objSpriteKey === 'prop_crime_scene'
      ? `rgba(218, 92, 74, ${(0.5 + pulse * 0.35).toFixed(2)})`
      : `rgba(226, 174, 86, ${(0.45 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, objSpriteKey === 'prop_crime_scene' ? 32 : 26, objSpriteKey === 'prop_crime_scene' ? 14 : 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    const targetH =
      objSpriteKey === 'prop_sewer_gate'
        ? 68
        : objSpriteKey === 'prop_crime_scene'
        ? 64
        : objSpriteKey === 'prop_shortwave_radio'
        ? 56
        : objSpriteKey === 'prop_tv_radio'
        ? 56
        : 54;
    const objFilter =
      objSpriteKey === 'prop_sewer_gate'
        ? SPRITE_PRINT_FILTERS.sewerIron
        : objSpriteKey === 'prop_crime_scene'
        ? SPRITE_PRINT_FILTERS.parkStone
        : SPRITE_PRINT_FILTERS.printBase;
    drawHarmonizedSprite(ctx, objSprite, p.x, p.y + 8, { targetH }, objFilter);

    // Flickering CRT glow on TV, warm amber dial on Shortwave Radio, or eerie teal mist on Sewer Gate
    if (objSpriteKey === 'prop_tv_radio') {
      const flick = 0.7 + Math.sin(now * 0.018) * 0.25;
      const g = ctx.createRadialGradient(p.x + 4, p.y - 28, 2, p.x + 4, p.y - 28, 24);
      g.addColorStop(0, `rgba(146, 206, 224, ${(0.42 * flick).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x + 4, p.y - 28, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (objSpriteKey === 'prop_shortwave_radio') {
      const flick = 0.8 + Math.sin(now * 0.014) * 0.2;
      const g = ctx.createRadialGradient(p.x + 2, p.y - 26, 2, p.x + 2, p.y - 26, 22);
      g.addColorStop(0, `rgba(246, 186, 86, ${(0.48 * flick).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x + 2, p.y - 26, 22, 0, Math.PI * 2);
      ctx.fill();
    } else if (objSpriteKey === 'prop_sewer_gate') {
      const g = ctx.createRadialGradient(p.x, p.y - 16, 4, p.x, p.y - 16, 30);
      g.addColorStop(0, `rgba(92, 172, 152, ${(0.28 + pulse * 0.14).toFixed(2)})`);
      g.addColorStop(1, 'rgba(92, 172, 152, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 16, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Fallback clue diamond while sprite decodes
  ctx.fillStyle = ent.isInteracted ? 'rgba(92, 138, 124, 0.26)' : 'rgba(212, 163, 89, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ent.isInteracted ? '#5fa08f' : '#e0aa53';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const bob = Math.sin(now * 0.0045 + ent.gy) * 2.2;
  ctx.fillStyle = ent.isInteracted ? '#4f8a7b' : '#c88c32';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 28 + bob);
  ctx.lineTo(p.x + 8, p.y - 18 + bob);
  ctx.lineTo(p.x, p.y - 8 + bob);
  ctx.lineTo(p.x - 8, p.y - 18 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f7f1e3';
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

/**
 * Render a 1940s wrought-iron corridor archway gate between two Fogbell Town districts.
 * Locked gates show dark barred iron grates + pulsing vermilion wax-seal barrier;
 * unlocked gates open into brass-capped lantern archways with warm floor guidance.
 */
function drawCorridorGate(
  ctx: CanvasRenderingContext2D,
  gate: CorridorGate,
  isUnlocked: boolean,
  isHovered: boolean,
  now: number
) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045);
  const first = gate.barrierTiles[0];
  const last = gate.barrierTiles[gate.barrierTiles.length - 1];
  const pStart = gridToIso(first.x + 0.5, first.y + 0.5);
  const pEnd = gridToIso(last.x + 0.5, last.y + 0.5);
  const pMid = gridToIso(gate.center.x + 0.5, gate.center.y + 0.5);

  if (isUnlocked) {
    // Warm open-passage threshold diamonds along the corridor
    for (const bt of gate.barrierTiles) {
      const tp = gridToIso(bt.x + 0.5, bt.y + 0.5);
      drawIsoDiamond(ctx, tp.x, tp.y, ISO_TILE_W - 10, ISO_TILE_H - 5);
      ctx.fillStyle = `rgba(212, 163, 89, ${(0.1 + pulse * 0.08).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(228, 190, 120, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Open illustrated limestone lantern gateposts (leaves center 100% clear to walk through)
    const postSprite = getIsoSprite('prop_gate_post');
    const posts = [
      {
        x: pStart.x + (gate.orientation === 'horizontal' ? -24 : -18),
        y: pStart.y + (gate.orientation === 'horizontal' ? -10 : -12),
        flip: false,
      },
      {
        x: pEnd.x + (gate.orientation === 'horizontal' ? 24 : 18),
        y: pEnd.y + (gate.orientation === 'horizontal' ? 10 : 12),
        flip: true,
      },
    ];
    for (const post of posts) {
      if (postSprite) {
        drawHarmonizedSprite(
          ctx,
          postSprite,
          post.x,
          post.y + 7,
          { targetH: 84, flipX: post.flip },
          SPRITE_PRINT_FILTERS.parkStone
        );
        const lg = ctx.createRadialGradient(post.x, post.y - 68, 1, post.x, post.y - 68, 20);
        lg.addColorStop(0, `rgba(255, 224, 142, ${(0.56 + pulse * 0.16).toFixed(2)})`);
        lg.addColorStop(1, 'rgba(242, 182, 84, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(post.x, post.y - 68, 20, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#242932';
        ctx.fillRect(post.x - 5, post.y - 54, 10, 54);
        ctx.strokeStyle = '#c9a054';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(post.x - 5, post.y - 54, 10, 54);
        ctx.fillStyle = '#f2c878';
        ctx.beginPath();
        ctx.arc(post.x, post.y - 58, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  // LOCKED STATE: Illustrated 1940s wrought-iron archway gate spanning the corridor + vermilion wax seal
  for (const bt of gate.barrierTiles) {
    const tp = gridToIso(bt.x + 0.5, bt.y + 0.5);
    drawIsoDiamond(ctx, tp.x, tp.y, ISO_TILE_W - 6, ISO_TILE_H - 3);
    ctx.fillStyle = isHovered ? 'rgba(176, 56, 46, 0.3)' : 'rgba(140, 46, 38, 0.18)';
    ctx.fill();
    ctx.strokeStyle = isHovered ? 'rgba(242, 186, 118, 0.8)' : 'rgba(176, 56, 46, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  const archGateSprite = getIsoSprite('prop_archway_gate');
  ctx.save();
  if (archGateSprite) {
    drawHarmonizedSprite(
      ctx,
      archGateSprite,
      pMid.x,
      pMid.y + 20,
      {
        targetW: 172,
        flipX: gate.orientation === 'horizontal',
      },
      SPRITE_PRINT_FILTERS.parkStone
    );
  } else {
    // Fallback procedural iron bars while sprite decodes
    const fenceH = 44;
    const barCount = 11;
    for (let i = 0; i <= barCount; i++) {
      const t = i / barCount;
      const bx = pStart.x + (pEnd.x - pStart.x) * t;
      const by = pStart.y + (pEnd.y - pStart.y) * t;
      ctx.strokeStyle = '#171b22';
      ctx.lineWidth = i === 0 || i === barCount ? 5.5 : 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - fenceH);
      ctx.stroke();
    }
  }

  // Central pulsing vermilion archival wax-seal lock crest
  ctx.fillStyle = isHovered ? '#b3382c' : '#8c2e26';
  ctx.beginPath();
  ctx.arc(pMid.x, pMid.y - 26, 10.5 + pulse * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2e4c6';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#f7f1e3';
  ctx.font = 'bold 10px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('封', pMid.x, pMid.y - 25.5);
  ctx.restore();
}

function drawCitySignpost(
  ctx: CanvasRenderingContext2D,
  sp: CitySignpost,
  isHovered: boolean,
  nowMs: number
) {
  const p = gridToIso(sp.gx + 0.5, sp.gy + 0.5);
  ctx.save();
  // Ground contact AO
  ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 12, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron & timber post
  ctx.fillStyle = isHovered ? '#3d3326' : '#241e18';
  ctx.fillRect(p.x - 2.6, p.y - 46, 5.2, 48);
  ctx.strokeStyle = isHovered ? '#e8c474' : 'rgba(197, 155, 69, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(p.x - 2.6, p.y - 46, 5.2, 48);

  // Top brass finial
  const pulse = isHovered ? 0.92 + Math.sin(nowMs * 0.008) * 0.08 : 1;
  ctx.fillStyle = `rgba(218, 178, 96, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 48, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Left directional blade
  ctx.fillStyle = isHovered ? '#4c3824' : '#302418';
  ctx.beginPath();
  ctx.moveTo(p.x + 1, p.y - 41);
  ctx.lineTo(p.x - 19, p.y - 41);
  ctx.lineTo(p.x - 25, p.y - 36.5);
  ctx.lineTo(p.x - 19, p.y - 32);
  ctx.lineTo(p.x + 1, p.y - 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isHovered ? '#f0cf82' : '#9c7d42';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Right directional blade
  ctx.fillStyle = isHovered ? '#594228' : '#392a1c';
  ctx.beginPath();
  ctx.moveTo(p.x - 1, p.y - 30);
  ctx.lineTo(p.x + 19, p.y - 30);
  ctx.lineTo(p.x + 25, p.y - 25.5);
  ctx.lineTo(p.x + 19, p.y - 21);
  ctx.lineTo(p.x - 1, p.y - 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny brass rivet strokes on blades
  ctx.fillStyle = '#e6c882';
  ctx.fillRect(p.x - 14, p.y - 37, 10, 1.4);
  ctx.fillRect(p.x + 4, p.y - 26, 10, 1.4);
  ctx.restore();
}

function drawCityTramStationShadow(
  ctx: CanvasRenderingContext2D,
  ts: CityTramStation,
  lampGlow: number,
  skyShadow: SkyShadowState,
  lights: ReadonlyArray<LightSource>,
  playerLight?: MovingPointLight | null
) {
  const p = gridToIso(ts.gx + 0.5, ts.gy + 0.5);
  const shelterSprite = getIsoSprite('prop_tram_shelter');
  if (shelterSprite) {
    const anchorX = p.x;
    const anchorY = p.y + 12;
    const scale = 146 / (shelterSprite.refHeight ?? shelterSprite.height);
    const drawW = shelterSprite.width * scale;
    const drawH = shelterSprite.height * scale;

    // 1. Directional cast silhouette shadow anchored strictly at the shelter's ground plane
    const sv = resolveShadowVector(anchorX, anchorY, 118, skyShadow, lights, gridToIso, lampGlow, {
      reactToLamps: true,
      alphaScale: 0.92,
      playerLight,
    });
    if (sv.secondary) {
      drawProjectedSpriteShadow(ctx, shelterSprite, anchorX, anchorY, {
        targetH: 146,
        dx: sv.secondary.dx,
        dy: sv.secondary.dy,
        alpha: sv.secondary.alpha * 0.85,
      });
    }
    drawProjectedSpriteShadow(ctx, shelterSprite, anchorX, anchorY, {
      targetH: 146,
      dx: sv.dx,
      dy: sv.dy,
      alpha: sv.alpha,
    });

    // 2. Soft isometric canopy footprint ambient occlusion aligned to the shelter's +X axis diagonal
    const feet = [
      { x: anchorX - drawW * 0.34, y: anchorY - drawH * 0.25 }, // back-left iron post
      { x: anchorX - drawW * 0.14, y: anchorY - drawH * 0.34 }, // back-center post
      { x: anchorX + drawW * 0.43, y: anchorY - drawH * 0.16 }, // far-right rear post
      { x: anchorX + drawW * 0.21, y: anchorY - drawH * 0.04 }, // front-right lowest post
    ];
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 15, 0.28)';
    ctx.beginPath();
    ctx.moveTo(feet[0].x, feet[0].y);
    ctx.lineTo(feet[1].x, feet[1].y);
    ctx.lineTo(feet[2].x, feet[2].y);
    ctx.lineTo(feet[3].x, feet[3].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Tight per-post contact AO dots right beneath each cast-iron plinth
    for (const f of feet) {
      drawContactAo(ctx, f.x, f.y + 1, 11, 5, 0.56);
    }
    return;
  }

  // Fallback shelter stone diamond contact AO
  drawContactAo(ctx, p.x, p.y + 2, 26, 12, 0.46);
}

function drawCityTramStation(
  ctx: CanvasRenderingContext2D,
  ts: CityTramStation,
  isHovered: boolean,
  nowMs: number
) {
  const p = gridToIso(ts.gx + 0.5, ts.gy + 0.5);
  const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.005);
  ctx.save();

  const shelterSprite = getIsoSprite('prop_tram_shelter');
  if (shelterSprite) {
    drawAnchoredSprite(ctx, shelterSprite, p.x, p.y + 12, { targetH: 146 });
    const glowR = isHovered ? 36 + pulse * 7 : 28 + pulse * 5;
    const lg = ctx.createRadialGradient(p.x - 26, p.y - 74, 1, p.x - 26, p.y - 74, glowR);
    lg.addColorStop(0, `rgba(255, 224, 138, ${(0.56 + pulse * 0.22).toFixed(2)})`);
    lg.addColorStop(1, 'rgba(235, 174, 72, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(p.x - 26, p.y - 74, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isHovered ? '#a6382f' : '#8c2e26';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 144, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isHovered ? '#f7dfa0' : '#f2e4c6';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#faf2df';
    ctx.font = 'bold 10.5px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('电', p.x, p.y - 143.5);
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#312c25';
  drawIsoDiamond(ctx, p.x, p.y + 1, 28, 13);
  ctx.fill();
  ctx.strokeStyle = isHovered ? '#ebd08b' : 'rgba(197, 155, 69, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Cast-iron shelter post + timetable box
  ctx.fillStyle = isHovered ? '#383028' : '#201c17';
  ctx.fillRect(p.x - 3.2, p.y - 62, 6.4, 62);
  ctx.strokeStyle = isHovered ? '#f0cf82' : '#8f7240';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(p.x - 3.2, p.y - 62, 6.4, 62);

  // Timetable plaque mounted mid-post
  ctx.fillStyle = '#ede1c8';
  ctx.fillRect(p.x - 10, p.y - 36, 20, 16);
  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(p.x - 10, p.y - 36, 20, 16);
  ctx.fillStyle = '#8c2e26';
  ctx.fillRect(p.x - 8, p.y - 34, 16, 3.2);
  ctx.fillStyle = '#2d261f';
  ctx.fillRect(p.x - 7, p.y - 28.5, 11, 1.4);
  ctx.fillRect(p.x - 7, p.y - 25.5, 13, 1.4);

  // Verdigris & brass mini canopy overhang
  ctx.fillStyle = isHovered ? '#3a574d' : '#283c35';
  ctx.beginPath();
  ctx.moveTo(p.x - 20, p.y - 54);
  ctx.lineTo(p.x, p.y - 65);
  ctx.lineTo(p.x + 20, p.y - 54);
  ctx.lineTo(p.x + 17, p.y - 50);
  ctx.lineTo(p.x - 17, p.y - 50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isHovered ? '#f2d389' : '#b89448';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Top amber route lantern beacon + circular brass "T" tram disc
  const glowR = isHovered ? 24 + pulse * 6 : 18 + pulse * 4;
  const lg = ctx.createRadialGradient(p.x, p.y - 68, 1, p.x, p.y - 68, glowR);
  lg.addColorStop(0, `rgba(255, 224, 138, ${(0.58 + pulse * 0.22).toFixed(2)})`);
  lg.addColorStop(1, 'rgba(235, 174, 72, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 68, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isHovered ? '#a6382f' : '#8c2e26';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 68, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2e4c6';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#faf2df';
  ctx.font = 'bold 9px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('电', p.x, p.y - 67.5);
  ctx.restore();
}

type PendingInteraction =
  | { type: 'entity'; entity: ResolvedEntity }
  | { type: 'bench'; bench: BenchSpot & { mapId: MapId } }
  | { type: 'gate'; gate: CorridorGate }
  | { type: 'signpost'; signpost: CitySignpost }
  | { type: 'tram'; station: CityTramStation };

export const CanvasIsoWorld: React.FC<CanvasIsoWorldProps> = ({
  mapId,
  unlockedMaps,
  unlockedTruths,
  activeQuestMaps,
  teleportNonce,
  playerGridPos,
  onSyncPlayerPos,
  onDistrictZoneChange,
  onTravelToMap,
  onTramTravel,
  onLockedGateInteract,
  onInteractEntity,
  onWaitNextPhase,
  onOpenWorldMap,
  day,
  minutes,
  collectedDossiers,
  extractedPassages,
  interactedEntities,
  verifiedTargetIds,
  completedBranchKeys,
  activeEntityId,
  npcAttitudes,
  resolvedPoliceIds,
  combatState,
  hoveredCombatEnemyId = null,
  chaosFloorTiles,
  chaosState,
  unlockedChaosSkills = [],
  onEncounterPolice,
  onCombatTileClick,
  controlsDisabled,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixiAtmoRef = useRef<PixiAtmosphereLayer | null>(null);
  const terrainChunkCacheRef = useRef<TerrainChunkCache | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastMinimapAtRef = useRef(0);
  const signpostTimerRef = useRef<number | null>(null);

  const [inspectHighlight, setInspectHighlight] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [activeQuarterLabel, setActiveQuarterLabel] = useState<string | null>(null);
  const [signpostBanner, setSignpostBanner] = useState<{
    title: string;
    directions: string[];
  } | null>(null);
  const [tramPanelStation, setTramPanelStation] = useState<CityTramStation | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<{
    id: string;
    name: string;
    subtitle: string;
    attitude?: NpcAttitudeResult;
    isBench?: boolean;
    isGate?: boolean;
    isSignpost?: boolean;
    isTram?: boolean;
    isDoorway?: boolean;
  } | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [floorStatus, setFloorStatus] = useState<{ badge: string; title: string | null }>({
    badge: '1F',
    title: null,
  });
  const floorStatusKeyRef = useRef('1F|');
  const activeInteriorRef = useRef<InteriorRoomId | null>(null);
  const pendingDoorwayRef = useRef<WorldDoorway | null>(null);
  const transitionFadeRef = useRef<{
    alpha: number;
    dir: 'in' | 'out' | 'idle';
    onMid?: () => void;
  }>({ alpha: 0, dir: 'idle' });
  const fadeOverlayElRef = useRef<HTMLDivElement | null>(null);
  const interiorSimRef = useRef<{
    gx: number;
    gy: number;
    targetX: number | null;
    targetY: number | null;
    facingDir: 1 | -1;
    facingBlend: number;
    isBackView: boolean;
    stridePhase: number;
    walkBlend: number;
    lastStepIndex: number;
    hoverTile: GridPoint | null;
    activeNote: string | null;
    noteUntil: number;
  }>({
    gx: 4.5,
    gy: 6.2,
    targetX: null,
    targetY: null,
    facingDir: 1,
    facingBlend: 1,
    isBackView: true,
    stridePhase: 0,
    walkBlend: 0,
    lastStepIndex: 0,
    hoverTile: null,
    activeNote: null,
    noteUntil: 0,
  });

  useEffect(() => {
    return () => {
      if (signpostTimerRef.current !== null) {
        window.clearTimeout(signpostTimerRef.current);
      }
    };
  }, []);

  // Stage 1-3 PixiJS v8 GPU lighting, shader & atmospheric overlay (zero-UI fallback to Canvas 2D)
  useEffect(() => {
    attachRenderProfilerGlobal();
    const chunkCache = new TerrainChunkCache();
    terrainChunkCacheRef.current = chunkCache;
    const host = containerRef.current;
    if (!host) {
      return () => {
        chunkCache.clear();
        if (terrainChunkCacheRef.current === chunkCache) {
          terrainChunkCacheRef.current = null;
        }
      };
    }
    const layer = new PixiAtmosphereLayer();
    pixiAtmoRef.current = layer;
    void layer.init(host);
    return () => {
      layer.destroy();
      if (pixiAtmoRef.current === layer) {
        pixiAtmoRef.current = null;
      }
      chunkCache.clear();
      if (terrainChunkCacheRef.current === chunkCache) {
        terrainChunkCacheRef.current = null;
      }
    };
  }, []);

  const showSignpostCard = useCallback((sp: CitySignpost) => {
    setSignpostBanner({ title: sp.name, directions: sp.directions });
    if (signpostTimerRef.current !== null) {
      window.clearTimeout(signpostTimerRef.current);
    }
    signpostTimerRef.current = window.setTimeout(() => {
      setSignpostBanner(null);
      signpostTimerRef.current = null;
    }, 6000);
  }, []);

  // Preload & slice all 1940s woodcut character sprites, scene props, terrain textures, ground atlases & district backdrops
  useEffect(() => {
    ensureIsoSpritesLoaded();
    ensureMapArtLoaded();
    ensureGroundTexturesLoaded();
  }, []);

  const worldBlueprint: UnifiedWorldBlueprint = UNIFIED_WORLD_BLUEPRINT;
  const unifiedWalkable = useMemo(
    () => computeUnifiedWalkable(unlockedMaps, unlockedTruths),
    [unlockedMaps, unlockedTruths]
  );
  const mapDef = CRPG_MAPS[mapId];
  const clockInfo = useMemo(() => formatNocturnalClock(day, minutes), [day, minutes]);

  // Resolve ALL visible entities across all 4 districts simultaneously on the 50x50 open world
  const resolvedEntities: ResolvedEntity[] = useMemo(() => {
    const phaseId = clockInfo.phase.id;
    const activeList = getAllUnifiedWorldEntities(CRPG_MAPS, phaseId, unlockedMaps);

    return activeList.map(({ def, activeMap, scheduledPos, patrolPos, scheduleNote, isVisiting }) => {
      const localFallback = DISTRICT_BLUEPRINTS[activeMap].spawn;
      const baseWorld =
        worldBlueprint.entityPositions[def.id] ?? localToWorldGrid(activeMap, localFallback);
      const rawWorldPt = scheduledPos ? localToWorldGrid(activeMap, scheduledPos) : baseWorld;
      const safePt =
        findNearestWalkable(worldBlueprint.baseWalkable, rawWorldPt, baseWorld, 4) ?? baseWorld;
      const safePatrol = patrolPos
        ? findNearestWalkable(
            worldBlueprint.baseWalkable,
            localToWorldGrid(activeMap, patrolPos),
            safePt,
            3
          ) ?? undefined
        : undefined;

      const hasBranchBeacon = Boolean(
        def.highlightOnTargets?.some((tid) => {
          if (!verifiedTargetIds.has(tid)) return false;
          const bq = BRANCH_QUESTS.find((q) => q.triggerTargetId === tid);
          return bq ? !completedBranchKeys.has(bq.completeByKey) : true;
        })
      );

      let hasUnreadDossier = false;
      if (def.kind === 'dossier' && def.dossierId) {
        const dos = DOSSIER_MAP[def.dossierId];
        if (!collectedDossiers.has(def.dossierId)) {
          hasUnreadDossier = true;
        } else if (dos && dos.passages.some((p) => !extractedPassages.has(p.id))) {
          hasUnreadDossier = true;
        }
      }

      const chaosBadges: Array<{ kind: ChaosSkillId; label: string; color: string }> = [];
      if (unlockedChaosSkills.includes('physical_chaos') && getEntitySabotageSpec(def.id)) {
        chaosBadges.push({ kind: 'physical_chaos', label: '破', color: '#c45b4e' });
      }
      if (unlockedChaosSkills.includes('power_chaos')) {
        const cmd = getCommandChainForEntity(def.id);
        if (cmd && !chaosState?.dismantledNodes.includes(cmd.node.id)) {
          chaosBadges.push({ kind: 'power_chaos', label: '拆', color: '#d4a359' });
        }
      }
      if (unlockedChaosSkills.includes('social_chaos')) {
        const conf = getEntitySocialConflict(def.id);
        if (conf && (chaosState?.socialStages[conf.id] ?? 'dormant') !== 'uproar') {
          chaosBadges.push({ kind: 'social_chaos', label: '煽', color: '#5fa89c' });
        }
      }

      return {
        def,
        gx: safePt.x,
        gy: safePt.y,
        patrolPos: safePatrol,
        scheduleNote: isVisiting && scheduleNote ? `【跨区现身】${scheduleNote}` : scheduleNote,
        isVisiting,
        hasBranchBeacon,
        hasUnreadDossier,
        isInteracted: interactedEntities.has(def.id),
        attitude: def.kind === 'npc' ? npcAttitudes?.[def.id] : undefined,
        chaosBadges: chaosBadges.length > 0 ? chaosBadges : undefined,
      };
    });
  }, [
    unlockedMaps,
    worldBlueprint,
    clockInfo.phase.id,
    verifiedTargetIds,
    completedBranchKeys,
    collectedDossiers,
    extractedPassages,
    interactedEntities,
    npcAttitudes,
    unlockedChaosSkills,
    chaosState,
  ]);

  // Keep latest playerGridPos in a ref so teleportNonce effect snaps cleanly without re-triggering on walk sync
  const playerGridPosRef = useRef(playerGridPos);
  playerGridPosRef.current = playerGridPos;

  // Mutable animation & simulation refs (kept outside React render loop for silky 60fps)
  const simRef = useRef({
    px: playerGridPos.x,
    py: playerGridPos.y,
    velX: 0,
    velY: 0,
    facingDir: 1 as 1 | -1,
    facingBlend: 1,
    isBackView: false,
    stridePhase: 0,
    walkBlend: 0,
    lastStepIndex: 0,
    path: [] as GridPoint[],
    pendingInteract: null as PendingInteraction | null,
    camX: 0,
    camY: 0,
    prevCamX: 0,
    prevCamY: 0,
    camPanOffsetX: 0,
    camPanOffsetY: 0,
    isDraggingCam: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    hoverTile: null as GridPoint | null,
    hoverEntityId: null as string | null,
    hoverBenchId: null as string | null,
    hoverGateId: null as string | null,
    hoverSignpostId: null as string | null,
    hoverTramId: null as string | null,
    ripples: [] as ClickRipple[],
    stepRipples: [] as StepRipple[],
    keysDown: new Set<string>(),
    lastSyncAt: 0,
    activeZone: mapId as MapId | null,
    activeQuarterId: 'core_yard',
    prevBackdropZone: mapId as MapId,
    backdropFade: 1,
  });

  // Reusable per-frame scratch buffers to eliminate GC churn inside the 60fps RAF loop
  const scratchRef = useRef({
    activeNpcIds: new Set<string>(),
    seenPuddles: new Set<string>(),
    seenProps: new Set<string>(),
    seenSignposts: new Set<string>(),
    seenTrams: new Set<string>(),
    seenLights: new Set<LightSource>(),
    renderQueue: [] as RenderItem[],
    visibleProps: [] as IsoProp[],
    visibleGates: [] as Array<{ gate: CorridorGate; isOpen: boolean }>,
    visibleEntities: [] as Array<{ ent: ResolvedEntity; motion: NpcMotionState | null }>,
    visibleSignposts: [] as CitySignpost[],
    visibleTrams: [] as CityTramStation[],
    visibleLights: [] as LightSource[],
    pixiCutouts: [] as PixiLightCutout[],
    pixiGlows: [] as PixiLightGlow[],
    pixiPuddles: [] as PixiPuddleShimmer[],
    isoSort: {
      largeIdx: [] as number[],
      edgeHead: [] as number[],
      edgeTo: [] as number[],
      edgeNext: [] as number[],
      visit: [] as number[],
      order: [] as RenderItem[],
    } satisfies IsoSortScratch,
  });

  // Persistent per-NPC patrol, turn, and distance-locked stride state (prevents teleporting on dialogue)
  const npcMotionRef = useRef<Map<string, NpcMotionState>>(new Map());

  // Persistent patrolling police officers state across the unified 50x50 map
  const policeMotionRef = useRef<
    Map<
      string,
      {
        gx: number;
        gy: number;
        wpIdx: number;
        dir: 1 | -1;
        facingBlend: number;
        stridePhase: number;
        walkBlend: number;
        angleRad: number;
        pauseTimer: number;
      }
    >
  >(new Map());
  const encounterCooldownRef = useRef<number>(0);
  const prevCombatActiveRef = useRef<boolean>(false);

  const getNpcPos = useCallback((ent: ResolvedEntity) => {
    const m = npcMotionRef.current.get(ent.def.id);
    return m ? { gx: m.gx, gy: m.gy } : { gx: ent.gx, gy: ent.gy };
  }, []);

  // Smoothly interpolated nocturnal day/night visual state for atmospheric phase crossfading
  const atmoRef = useRef({
    darknessAlpha: clockInfo.phase.darknessAlpha,
    shadowTint: [...clockInfo.phase.shadowTint] as [number, number, number],
    skyTopRgb: parseHexRgb(clockInfo.phase.skyTop),
    skyBottomRgb: parseHexRgb(clockInfo.phase.skyBottom),
    lampIntensity: clockInfo.phase.lampIntensity,
    rainIntensity: clockInfo.phase.rainIntensity,
    fogIntensity: clockInfo.phase.fogIntensity,
    skyShadow: { ...SKY_SHADOW_PRESETS[clockInfo.phase.id] },
  });

  // Snap position, clear path, and snap camera ONLY on intentional teleport (fast travel / new game / load save / arrest return)
  useEffect(() => {
    const sim = simRef.current;
    const rawPos = playerGridPosRef.current;
    const liveWalkable = latestRef.current.walkable;
    const pos =
      findNearestWalkable(liveWalkable, rawPos, rawPos, 5) ??
      findNearestWalkable(worldBlueprint.baseWalkable, rawPos, rawPos, 5) ??
      rawPos;
    sim.px = pos.x;
    sim.py = pos.y;
    sim.velX = 0;
    sim.velY = 0;
    sim.walkBlend = 0;
    sim.path = [];
    sim.pendingInteract = null;
    sim.stepRipples = [];
    sim.camPanOffsetX = 0;
    sim.camPanOffsetY = 0;
    const iso = gridToIso(pos.x + 0.5, pos.y + 0.5);
    sim.camX = iso.x;
    sim.camY = iso.y;
    const zone = resolveCoreDistrictAt(pos.x, pos.y);
    sim.activeZone = zone;
    if (zone) sim.prevBackdropZone = zone;
    sim.backdropFade = 1;
    if (pos.x !== rawPos.x || pos.y !== rawPos.y) {
      latestRef.current.onSyncPlayerPos({ x: pos.x, y: pos.y });
    }
  }, [teleportNonce, worldBlueprint.baseWalkable]);

  // Keep latest props accessible inside requestAnimationFrame without restarting loop
  const latestRef = useRef({
    worldBlueprint,
    walkable: unifiedWalkable,
    unlockedMaps,
    unlockedTruths,
    resolvedEntities,
    phase: clockInfo.phase as TimePhaseVisuals,
    zoom,
    inspectHighlight,
    activeEntityId,
    controlsDisabled,
    onSyncPlayerPos,
    onDistrictZoneChange,
    onLockedGateInteract,
    onInteractEntity,
    onWaitNextPhase,
    onOpenWorldMap,
    showSignpostCard,
    openTramPanel: (station: CityTramStation) => setTramPanelStation(station),
    resolvedPoliceIds,
    combatState: combatState ?? null,
    hoveredCombatEnemyId: hoveredCombatEnemyId ?? null,
    chaosFloorTiles: chaosFloorTiles ?? [],
    onEncounterPolice,
    onCombatTileClick,
  });

  latestRef.current = {
    worldBlueprint,
    walkable: unifiedWalkable,
    unlockedMaps,
    unlockedTruths,
    resolvedEntities,
    phase: clockInfo.phase,
    zoom,
    inspectHighlight,
    activeEntityId,
    controlsDisabled,
    onSyncPlayerPos,
    onDistrictZoneChange,
    onLockedGateInteract,
    onInteractEntity,
    onWaitNextPhase,
    onOpenWorldMap,
    showSignpostCard,
    openTramPanel: (station: CityTramStation) => setTramPanelStation(station),
    resolvedPoliceIds,
    combatState: combatState ?? null,
    hoveredCombatEnemyId: hoveredCombatEnemyId ?? null,
    chaosFloorTiles: chaosFloorTiles ?? [],
    onEncounterPolice,
    onCombatTileClick,
  };

  // Weather & atmospheric particle pools (dual-depth parallax rain, ground splashes, floating lantern motes)
  const livingYardRef = useRef(createLivingYardState());
  const lastSpatialAudioAtRef = useRef(0);
  const weatherRef = useRef<{
    drops: RainDrop[];
    splashes: RainSplash[];
    motes: AtmosphereMote[];
  }>({
    drops: Array.from({ length: 135 }, (_, idx) => {
      const depth = idx < 55 ? 0.48 + Math.random() * 0.22 : 0.74 + Math.random() * 0.34;
      return {
        x: Math.random() * 1600,
        y: Math.random() * 960,
        len: (10 + Math.random() * 14) * depth,
        speed: (460 + Math.random() * 290) * depth,
        alpha: (0.12 + Math.random() * 0.24) * depth,
        depth,
      };
    }),
    splashes: Array.from({ length: 28 }, () => ({
      gx: playerGridPos.x + (Math.random() - 0.5) * 20,
      gy: playerGridPos.y + (Math.random() - 0.5) * 20,
      phase: Math.random(),
      speed: 0.8 + Math.random() * 0.9,
    })),
    motes: Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * 1600,
      y: Math.random() * 960,
      vx: (Math.random() - 0.35) * 14,
      vy: -6 - Math.random() * 14,
      size: 1.1 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
      warm: i % 3 !== 0,
    })),
  });

  // Convert client pointer event to isometric world-space & grid-space coordinates
  const pointerToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const sim = simRef.current;
    const z = latestRef.current.zoom;
    const wx = (sx - rect.width * 0.5) / z + sim.camX + sim.camPanOffsetX;
    const wy = (sy - rect.height * 0.5) / z + sim.camY + sim.camPanOffsetY;
    const g = isoToGrid(wx, wy);
    return { sx, sy, wx, wy, gx: g.x - 0.5, gy: g.y - 0.5 };
  }, []);

  // Hit-test entities, all 4 district benches, and locked corridor gates in world space
  const hitTestInteractive = useCallback(
    (wx: number, wy: number): PendingInteraction | null => {
      const {
        resolvedEntities: ents,
        worldBlueprint: wb,
        unlockedMaps: uMaps,
        unlockedTruths: uTruths,
      } = latestRef.current;
      const withLive = ents.map((ent) => ({
        ent,
        live: getNpcPos(ent),
      }));
      const sorted = withLive.sort((a, b) => b.live.gx + b.live.gy - (a.live.gx + a.live.gy));
      for (const { ent, live } of sorted) {
        const p = gridToIso(live.gx + 0.5, live.gy + 0.5);
        const dx = wx - p.x;
        const hitLift = ent.def.kind === 'npc' ? 32 : 24;
        const dy = wy - (p.y - hitLift);
        if (Math.hypot(dx * 0.92, dy * 0.65) <= 32) {
          return { type: 'entity', entity: ent };
        }
      }
      // Check all 4 rest benches
      for (const bench of wb.benches) {
        const bpPos = gridToIso(bench.gx + 0.5, bench.gy + 0.5);
        if (Math.hypot(wx - bpPos.x, wy - (bpPos.y - 10)) <= 26) {
          return { type: 'bench', bench };
        }
      }
      // Check locked corridor gates (clicking an unlocked corridor walks right through!)
      for (const gate of wb.gates) {
        if (gate.isUnlocked(uMaps, uTruths)) continue;
        const gp = gridToIso(gate.center.x + 0.5, gate.center.y + 0.5);
        if (Math.hypot((wx - gp.x) * 0.72, wy - (gp.y - 20)) <= 44) {
          return { type: 'gate', gate };
        }
      }
      // Check directional street signposts near the click
      for (const sp of wb.signposts) {
        const spp = gridToIso(sp.gx + 0.5, sp.gy + 0.5);
        if (Math.hypot(wx - spp.x, wy - (spp.y - 26)) <= 30) {
          return { type: 'signpost', signpost: sp };
        }
      }
      // Check interactive brass tram station kiosks
      for (const ts of wb.tramStations) {
        const tsp = gridToIso(ts.gx + 0.5, ts.gy + 0.5);
        if (Math.hypot(wx - tsp.x, wy - (tsp.y - 34)) <= 36) {
          return { type: 'tram', station: ts };
        }
      }
      return null;
    },
    [getNpcPos]
  );

  // Trigger walk-and-interact or immediate interaction
  const commandInteract = useCallback(
    (target: PendingInteraction) => {
      const sim = simRef.current;
      const { walkable } = latestRef.current;
      const livePos =
        target.type === 'entity'
          ? getNpcPos(target.entity)
          : target.type === 'bench'
          ? { gx: target.bench.gx, gy: target.bench.gy }
          : target.type === 'signpost'
          ? { gx: target.signpost.gx, gy: target.signpost.gy }
          : target.type === 'tram'
          ? { gx: target.station.gx, gy: target.station.gy }
          : { gx: target.gate.center.x, gy: target.gate.center.y };
      const tx = livePos.gx;
      const ty = livePos.gy;
      const dist = Math.hypot(sim.px - tx, sim.py - ty);

      if (
        dist <=
        (target.type === 'gate'
          ? 2.6
          : target.type === 'signpost' || target.type === 'tram'
          ? 3.6
          : 2.15)
      ) {
        sim.path = [];
        sim.pendingInteract = null;
        if (target.type === 'entity') {
          latestRef.current.onInteractEntity(target.entity.def);
        } else if (target.type === 'bench') {
          latestRef.current.onWaitNextPhase(target.bench.name);
        } else if (target.type === 'signpost') {
          latestRef.current.showSignpostCard(target.signpost);
        } else if (target.type === 'tram') {
          latestRef.current.openTramPanel(target.station);
        } else {
          latestRef.current.onLockedGateInteract(target.gate);
        }
        return;
      }

      const goal = findNearestWalkable(walkable, { x: tx, y: ty }, { x: sim.px, y: sim.py }, 5);
      if (!goal) {
        if (target.type === 'gate') {
          latestRef.current.onLockedGateInteract(target.gate);
        } else if (target.type === 'signpost') {
          latestRef.current.showSignpostCard(target.signpost);
        } else if (target.type === 'tram') {
          latestRef.current.openTramPanel(target.station);
        }
        return;
      }
      const path = findAStarPath(walkable, { x: sim.px, y: sim.py }, goal);
      if (path.length === 0 && target.type === 'gate') {
        latestRef.current.onLockedGateInteract(target.gate);
        return;
      }
      if (path.length === 0 && target.type === 'signpost') {
        latestRef.current.showSignpostCard(target.signpost);
        return;
      }
      if (path.length === 0 && target.type === 'tram') {
        latestRef.current.openTramPanel(target.station);
        return;
      }
      sim.path = path;
      sim.pendingInteract = target;
      sim.camPanOffsetX = 0;
      sim.camPanOffsetY = 0;
      sim.ripples.push({ gx: goal.x, gy: goal.y, bornAt: performance.now() });
    },
    [getNpcPos]
  );

  const syncFloorStatus = useCallback((badge: string, title: string | null) => {
    const key = `${badge}|${title ?? ''}`;
    if (floorStatusKeyRef.current === key) return;
    floorStatusKeyRef.current = key;
    setFloorStatus({ badge, title });
  }, []);

  const beginFadeTransition = useCallback((onMid: () => void) => {
    const tr = transitionFadeRef.current;
    tr.dir = 'in';
    tr.onMid = onMid;
    if (tr.alpha <= 0.01) tr.alpha = 0.02;
  }, []);

  const triggerWorldDoorway = useCallback(
    (door: WorldDoorway) => {
      const sim = simRef.current;
      sim.path = [];
      sim.pendingInteract = null;
      sim.keysDown.clear();
      pendingDoorwayRef.current = null;

      if (door.targetKind === 'world' && door.worldTarget) {
        playDoorTransition('cellar');
        const target = door.worldTarget;
        const isGoingDown = door.targetFloorLevel === 'basement';
        beginFadeTransition(() => {
          activeInteriorRef.current = null;
          sim.px = target.x;
          sim.py = target.y;
          sim.velX = 0;
          sim.velY = 0;
          const iso = gridToIso(target.x + 0.5, target.y + 0.5);
          sim.camX = iso.x;
          sim.camY = iso.y;
          sim.prevCamX = iso.x;
          sim.prevCamY = iso.y;
          sim.camPanOffsetX = 0;
          sim.camPanOffsetY = 0;
          const nextCore = resolveCoreDistrictAt(target.x, target.y);
          if (nextCore && nextCore !== sim.activeZone) {
            if (sim.activeZone) sim.prevBackdropZone = sim.activeZone;
            sim.activeZone = nextCore;
            sim.backdropFade = 0;
            latestRef.current.onDistrictZoneChange(nextCore);
          }
          latestRef.current.onSyncPlayerPos({
            x: Math.round(target.x * 10) / 10,
            y: Math.round(target.y * 10) / 10,
          });
          syncFloorStatus(isGoingDown ? 'B1' : '1F', isGoingDown ? '无名者地库' : null);
          setHoveredTarget(null);
          setNearbyPrompt(null);
        });
        return;
      }

      if (door.targetKind === 'room' && door.targetRoomId) {
        const room = INTERIOR_ROOMS[door.targetRoomId];
        if (!room) return;
        playDoorTransition('door');
        beginFadeTransition(() => {
          activeInteriorRef.current = room.id;
          const iSim = interiorSimRef.current;
          iSim.gx = room.spawn.x;
          iSim.gy = room.spawn.y;
          iSim.targetX = null;
          iSim.targetY = null;
          iSim.walkBlend = 0;
          iSim.isBackView = true;
          iSim.activeNote = null;
          iSim.noteUntil = 0;
          iSim.hoverTile = null;
          syncFloorStatus(room.floorBadge, room.title);
          setHoveredTarget(null);
          setNearbyPrompt(null);
        });
      }
    },
    [beginFadeTransition, syncFloorStatus]
  );

  const triggerInteriorPortal = useCallback(
    (portal: InteriorPortal) => {
      const sim = simRef.current;
      sim.keysDown.clear();
      const iSim = interiorSimRef.current;
      iSim.targetX = null;
      iSim.targetY = null;
      if (portal.targetKind === 'room' && portal.targetRoomId) {
        const nextRoom = INTERIOR_ROOMS[portal.targetRoomId];
        if (!nextRoom) return;
        playDoorTransition('stairs');
        beginFadeTransition(() => {
          activeInteriorRef.current = nextRoom.id;
          iSim.gx = portal.targetSpawn?.x ?? nextRoom.spawn.x;
          iSim.gy = portal.targetSpawn?.y ?? nextRoom.spawn.y;
          iSim.walkBlend = 0;
          iSim.activeNote = null;
          iSim.noteUntil = 0;
          iSim.hoverTile = null;
          syncFloorStatus(nextRoom.floorBadge, nextRoom.title);
        });
        return;
      }
      if (portal.targetKind === 'world' && portal.worldTarget) {
        const out = portal.worldTarget;
        playDoorTransition('door');
        beginFadeTransition(() => {
          activeInteriorRef.current = null;
          sim.px = out.x;
          sim.py = out.y;
          sim.velX = 0;
          sim.velY = 0;
          const iso = gridToIso(out.x + 0.5, out.y + 0.5);
          sim.camX = iso.x;
          sim.camY = iso.y;
          sim.prevCamX = iso.x;
          sim.prevCamY = iso.y;
          sim.camPanOffsetX = 0;
          sim.camPanOffsetY = 0;
          latestRef.current.onSyncPlayerPos({
            x: Math.round(out.x * 10) / 10,
            y: Math.round(out.y * 10) / 10,
          });
          syncFloorStatus(isInsideCellarInterior(out.x, out.y) ? 'B1' : '1F', null);
          setHoveredTarget(null);
          setNearbyPrompt(null);
        });
      }
    },
    [beginFadeTransition, syncFloorStatus]
  );

  // Keyboard controls: WASD / Arrows walking, Space Inspect Highlight, E Interact nearest
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (latestRef.current.controlsDisabled) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (k === 'm') {
        e.preventDefault();
        latestRef.current.onOpenWorldMap?.();
        return;
      }
      if (k === 'escape') {
        const activeId = activeInteriorRef.current;
        if (activeId) {
          e.preventDefault();
          const room = INTERIOR_ROOMS[activeId];
          const preferred =
            room.portals.find((p) => p.targetKind === 'world') ??
            room.portals.find((p) => p.floorHint === 'ground') ??
            room.portals[0];
          if (preferred) triggerInteriorPortal(preferred);
          return;
        }
      }
      if (k === ' ') {
        e.preventDefault();
        setInspectHighlight((v) => !v);
        return;
      }
      if (k === 'e') {
        e.preventDefault();
        const activeRoomId = activeInteriorRef.current;
        if (activeRoomId) {
          const room = INTERIOR_ROOMS[activeRoomId];
          const iSim = interiorSimRef.current;
          const portal = findNearestInteriorPortal(room, iSim.gx, iSim.gy, 1.85);
          if (portal) {
            triggerInteriorPortal(portal);
            return;
          }
          const noteItem = findNearestInteriorNote(room, iSim.gx, iSim.gy, 2.35);
          if (noteItem?.inspectNote) {
            iSim.activeNote = noteItem.inspectNote;
            iSim.noteUntil = performance.now() + 5200;
          }
          return;
        }
        const sim = simRef.current;
        const {
          resolvedEntities: ents,
          worldBlueprint: wb,
          unlockedMaps: uMaps,
          unlockedTruths: uTruths,
        } = latestRef.current;
        let bestDist = 2.6;
        let bestTarget: PendingInteraction | null = null;
        for (const ent of ents) {
          const live = getNpcPos(ent);
          const d = Math.hypot(sim.px - live.gx, sim.py - live.gy);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = { type: 'entity', entity: ent };
          }
        }
        for (const bench of wb.benches) {
          const benchDist = Math.hypot(sim.px - bench.gx, sim.py - bench.gy);
          if (benchDist < bestDist) {
            bestDist = benchDist;
            bestTarget = { type: 'bench', bench };
          }
        }
        for (const gate of wb.gates) {
          if (gate.isUnlocked(uMaps, uTruths)) continue;
          const gateDist = Math.hypot(sim.px - gate.center.x, sim.py - gate.center.y);
          if (gateDist < bestDist) {
            bestDist = gateDist;
            bestTarget = { type: 'gate', gate };
          }
        }
        for (const sp of wb.signposts) {
          const spDist = Math.hypot(sim.px - sp.gx, sim.py - sp.gy);
          if (spDist < Math.min(bestDist, 2.9)) {
            bestDist = spDist;
            bestTarget = { type: 'signpost', signpost: sp };
          }
        }
        for (const ts of wb.tramStations) {
          const tsDist = Math.hypot(sim.px - ts.gx, sim.py - ts.gy);
          if (tsDist < Math.min(bestDist, 3.4)) {
            bestDist = tsDist;
            bestTarget = { type: 'tram', station: ts };
          }
        }
        const nearDoor = findNearestWorldDoorway(sim.px, sim.py, 1.05);
        if (nearDoor) {
          const doorDist = Math.hypot(sim.px - nearDoor.gx, sim.py - nearDoor.gy);
          if (!bestTarget || doorDist < bestDist + 0.35) {
            triggerWorldDoorway(nearDoor);
            return;
          }
        }
        if (bestTarget) commandInteract(bestTarget);
        return;
      }

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        simRef.current.keysDown.add(k);
        if (activeInteriorRef.current) {
          interiorSimRef.current.targetX = null;
          interiorSimRef.current.targetY = null;
        } else {
          simRef.current.path = [];
          simRef.current.pendingInteract = null;
          pendingDoorwayRef.current = null;
          simRef.current.camPanOffsetX = 0;
          simRef.current.camPanOffsetY = 0;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keysDown.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      simRef.current.keysDown.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [commandInteract, triggerInteriorPortal, triggerWorldDoorway]);

  // Main 60fps Canvas Render & Simulation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (!lightCanvasRef.current) {
      lightCanvasRef.current = document.createElement('canvas');
    }
    const lightCanvas = lightCanvasRef.current;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;
    let lastTime = performance.now();
    let lastPromptCheck = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      if (lightCanvas.width !== w || lightCanvas.height !== h) {
        lightCanvas.width = w;
        lightCanvas.height = h;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        worldBlueprint: wb,
        walkable,
        unlockedMaps: uMaps,
        unlockedTruths: uTruths,
        resolvedEntities: ents,
        phase,
        zoom: z,
        inspectHighlight: showAllLabels,
        activeEntityId: activeId,
        controlsDisabled: disabled,
        resolvedPoliceIds: resPolice,
        combatState: liveCombat,
      } = latestRef.current;

      // Grant brief stealth grace period right after disengaging from combat
      if (prevCombatActiveRef.current && !liveCombat) {
        encounterCooldownRef.current = now + 4500;
      }
      prevCombatActiveRef.current = Boolean(liveCombat);

      const sim = simRef.current;

      // Smooth fade transition between floors/rooms/cellar
      const tr = transitionFadeRef.current;
      if (tr.dir === 'in') {
        tr.alpha = Math.min(1, tr.alpha + dt * 5.2);
        if (tr.alpha >= 1) {
          const mid = tr.onMid;
          tr.onMid = undefined;
          tr.dir = 'out';
          mid?.();
        }
      } else if (tr.dir === 'out') {
        tr.alpha = Math.max(0, tr.alpha - dt * 4.1);
        if (tr.alpha <= 0) tr.dir = 'idle';
      }
      if (fadeOverlayElRef.current) {
        fadeOverlayElRef.current.style.opacity = tr.alpha > 0.005 ? tr.alpha.toFixed(3) : '0';
      }

      // Dedicated cutaway room loop when player is inside an enterable 1F/2F interior
      const activeRoomId = activeInteriorRef.current;
      if (activeRoomId) {
        const room = INTERIOR_ROOMS[activeRoomId];
        const iSim = interiorSimRef.current;
        pixiAtmoRef.current?.setVisible(false);

        let movedDist = 0;
        let dx = 0;
        let dy = 0;
        if (!disabled && tr.dir === 'idle') {
          let kx = 0;
          let ky = 0;
          if (sim.keysDown.has('w') || sim.keysDown.has('arrowup')) { kx -= 1; ky -= 1; }
          if (sim.keysDown.has('s') || sim.keysDown.has('arrowdown')) { kx += 1; ky += 1; }
          if (sim.keysDown.has('a') || sim.keysDown.has('arrowleft')) { kx -= 1; ky += 1; }
          if (sim.keysDown.has('d') || sim.keysDown.has('arrowright')) { kx += 1; ky -= 1; }
          const speed = 3.45;
          if (kx !== 0 || ky !== 0) {
            const len = Math.hypot(kx, ky);
            dx = (kx / len) * speed * dt;
            dy = (ky / len) * speed * dt;
            iSim.targetX = null;
            iSim.targetY = null;
          } else if (iSim.targetX !== null && iSim.targetY !== null) {
            const tx = iSim.targetX - iSim.gx;
            const ty = iSim.targetY - iSim.gy;
            const d = Math.hypot(tx, ty);
            if (d <= 0.14) {
              iSim.targetX = null;
              iSim.targetY = null;
            } else {
              const step = Math.min(d, speed * dt);
              dx = (tx / d) * step;
              dy = (ty / d) * step;
            }
          }
          if (dx !== 0 || dy !== 0) {
            const tryX = iSim.gx + dx;
            const tryY = iSim.gy + dy;
            if (!isInteriorPointBlocked(room, tryX, iSim.gy)) {
              movedDist += Math.abs(dx);
              iSim.gx = tryX;
            }
            if (!isInteriorPointBlocked(room, iSim.gx, tryY)) {
              movedDist += Math.abs(dy);
              iSim.gy = tryY;
            }
            const isoV = gridToIso(dx, dy);
            if (Math.abs(isoV.x) > 0.008) iSim.facingDir = isoV.x >= 0 ? 1 : -1;
            if (isoV.y < -0.015) iSim.isBackView = true;
            else if (isoV.y > 0.012) iSim.isBackView = false;
          }
        }
        const instSpeed = dt > 0.0001 ? movedDist / dt : 0;
        iSim.facingBlend += (iSim.facingDir - iSim.facingBlend) * (1 - Math.exp(-15 * dt));
        iSim.stridePhase += movedDist * 4.4;
        const targetBlend = Math.min(1, instSpeed / 1.5);
        iSim.walkBlend += (targetBlend - iSim.walkBlend) * (1 - Math.exp(-13 * dt));
        if (iSim.walkBlend < 0.005) iSim.walkBlend = 0;

        const stepIdx = Math.floor((iSim.stridePhase + Math.PI * 0.5) / Math.PI);
        if (stepIdx !== iSim.lastStepIndex) {
          iSim.lastStepIndex = stepIdx;
          if (iSim.walkBlend > 0.28) {
            let floorType: FootstepSurface = room.defaultFloor;
            for (const rug of room.rugs) {
              if (iSim.gx >= rug.x0 && iSim.gx <= rug.x1 && iSim.gy >= rug.y0 && iSim.gy <= rug.y1) {
                floorType = rug.tile;
              }
            }
            playFootstep(floorType);
          }
        }

        if (iSim.activeNote && now > iSim.noteUntil) {
          iSim.activeNote = null;
        }

        if (now - lastPromptCheck > 200) {
          lastPromptCheck = now;
          const pNear = findNearestInteriorPortal(room, iSim.gx, iSim.gy, 1.7);
          if (pNear) {
            setNearbyPrompt((prev) => (prev === pNear.label ? prev : pNear.label));
          } else {
            const noteNear = findNearestInteriorNote(room, iSim.gx, iSim.gy, 2.2);
            const promptText = noteNear ? '查看细节' : null;
            setNearbyPrompt((prev) => (prev === promptText ? prev : promptText));
          }
        }

        if (now - lastSpatialAudioAtRef.current > 220) {
          lastSpatialAudioAtRef.current = now;
          updateSpatialAmbience({
            rainIntensity: atmoRef.current.rainIntensity * 0.65,
            harborProximity: activeRoomId.startsWith('harbor_') ? 0.72 : 0.1,
            inCellar: true,
            tramProximity: 0,
            tramSpeed: 0,
          });
        }

        const ctxInt = canvas.getContext('2d');
        if (ctxInt) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const viewW = canvas.width / dpr;
          const viewH = canvas.height / dpr;
          ctxInt.save();
          ctxInt.scale(dpr, dpr);
          drawInteriorRoomScene(
            ctxInt,
            room,
            viewW,
            viewH,
            iSim.gx,
            iSim.gy,
            iSim.facingBlend,
            iSim.isBackView,
            iSim.stridePhase,
            iSim.walkBlend,
            iSim.hoverTile,
            now,
            atmoRef.current.rainIntensity,
            iSim.activeNote
          );
          ctxInt.restore();
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      let isWalking = false;

      // 1. Update player movement with smooth accel/decel, A* cornering, distance-locked stride & 2.5D turning
      let targetVx = 0;
      let targetVy = 0;
      const moveSpeed = 5.35; // tiles per second

      if (liveCombat) {
        // Smoothly glide player token onto their live tactical grid coordinate
        const tdx = liveCombat.player.gx - sim.px;
        const tdy = liveCombat.player.gy - sim.py;
        const moveLerp = 1 - Math.exp(-12 * dt);
        if (Math.hypot(tdx, tdy) > 0.015) {
          sim.px += tdx * moveLerp;
          sim.py += tdy * moveLerp;
          sim.path = [];
          sim.pendingInteract = null;
        } else {
          sim.px = liveCombat.player.gx;
          sim.py = liveCombat.player.gy;
        }
        // Keep facing toward the officer during combat
        const toOfficerIso = gridToIso(liveCombat.enemy.gx - sim.px, liveCombat.enemy.gy - sim.py);
        if (Math.abs(toOfficerIso.x) > 4) sim.facingDir = toOfficerIso.x >= 0 ? 1 : -1;
        sim.isBackView = toOfficerIso.y < -18;
      } else if (!disabled) {
        let kx = 0;
        let ky = 0;
        if (sim.keysDown.has('w') || sim.keysDown.has('arrowup')) {
          kx -= 1;
          ky -= 1;
        }
        if (sim.keysDown.has('s') || sim.keysDown.has('arrowdown')) {
          kx += 1;
          ky += 1;
        }
        if (sim.keysDown.has('a') || sim.keysDown.has('arrowleft')) {
          kx -= 1;
          ky += 1;
        }
        if (sim.keysDown.has('d') || sim.keysDown.has('arrowright')) {
          kx += 1;
          ky -= 1;
        }

        if (kx !== 0 || ky !== 0) {
          const len = Math.hypot(kx, ky);
          targetVx = (kx / len) * moveSpeed;
          targetVy = (ky / len) * moveSpeed;
        } else if (sim.path.length > 0) {
          // Smooth corner lookahead: advance intermediate waypoints before stalling on grid centers
          while (
            sim.path.length > 1 &&
            Math.hypot(sim.path[0].x - sim.px, sim.path[0].y - sim.py) < 0.28
          ) {
            sim.path.shift();
          }

          const wp = sim.path[0];
          const dx = wp.x - sim.px;
          const dy = wp.y - sim.py;
          const dist = Math.hypot(dx, dy);

          if (sim.path.length === 1 && dist <= 0.08) {
            sim.px = wp.x;
            sim.py = wp.y;
            sim.path.shift();
            if (sim.pendingInteract) {
              const pending = sim.pendingInteract;
              sim.pendingInteract = null;
              if (pending.type === 'entity') {
                latestRef.current.onInteractEntity(pending.entity.def);
              } else if (pending.type === 'bench') {
                latestRef.current.onWaitNextPhase(pending.bench.name);
              } else if (pending.type === 'signpost') {
                latestRef.current.showSignpostCard(pending.signpost);
              } else if (pending.type === 'tram') {
                latestRef.current.openTramPanel(pending.station);
              } else {
                latestRef.current.onLockedGateInteract(pending.gate);
              }
            }
          } else if (dist > 0.001) {
            const arriveScale =
              sim.path.length === 1 ? Math.max(0.32, Math.min(1, dist / 0.48)) : 1;
            targetVx = (dx / dist) * moveSpeed * arriveScale;
            targetVy = (dy / dist) * moveSpeed * arriveScale;
          }
        }
      }

      const hasInput = Math.abs(targetVx) > 0.01 || Math.abs(targetVy) > 0.01;
      const velLerp = 1 - Math.exp(-(hasInput ? 18 : 16) * dt);
      sim.velX += (targetVx - sim.velX) * velLerp;
      sim.velY += (targetVy - sim.velY) * velLerp;
      if (!hasInput && Math.hypot(sim.velX, sim.velY) < 0.04) {
        sim.velX = 0;
        sim.velY = 0;
      }

      const prevPx = sim.px;
      const prevPy = sim.py;
      const BODY_R = 0.28;
      const colCtx: WorldCollisionContext = {
        size: wb.size,
        spatialIndex: wb.spatialIndex,
        getTile: wb.getTile,
        walkable,
        gates: wb.gates,
        unlockedMaps: uMaps,
        unlockedTruths: uTruths,
      };

      if (!liveCombat && !disabled) {
        const depen = resolveCirclePosition(sim.px + 0.5, sim.py + 0.5, BODY_R, colCtx, 4);
        if (depen.collided) {
          sim.px = depen.x - 0.5;
          sim.py = depen.y - 0.5;
          if (!isCircleClear(sim.px + 0.5, sim.py + 0.5, BODY_R * 0.9, colCtx)) {
            const safe = findNearestWalkable(walkable, { x: sim.px, y: sim.py }, { x: sim.px, y: sim.py }, 5);
            if (safe) {
              sim.px = safe.x;
              sim.py = safe.y;
              sim.velX = 0;
              sim.velY = 0;
            }
          }
        }
      }
      if (!liveCombat && (Math.abs(sim.velX) > 0.001 || Math.abs(sim.velY) > 0.001)) {
        const nextX = sim.px + sim.velX * dt;
        const nextY = sim.py + sim.velY * dt;
        const movedRes = moveCircleWithCollision(
          sim.px + 0.5,
          sim.py + 0.5,
          nextX + 0.5,
          nextY + 0.5,
          BODY_R,
          colCtx
        );
        const rx = movedRes.x - 0.5;
        const ry = movedRes.y - 0.5;
        if (movedRes.collided) {
          // Damp blocked velocity component so corner sliding stays crisp and responsive
          if (Math.abs(rx - nextX) > 0.002 && Math.abs(rx - sim.px) < Math.abs(sim.velX * dt) * 0.25) {
            sim.velX = 0;
          }
          if (Math.abs(ry - nextY) > 0.002 && Math.abs(ry - sim.py) < Math.abs(sim.velY * dt) * 0.25) {
            sim.velY = 0;
          }
        }
        sim.px = rx;
        sim.py = ry;
      }

      const actualDx = sim.px - prevPx;
      const actualDy = sim.py - prevPy;
      const movedDist = Math.hypot(actualDx, actualDy);
      const instSpeed = dt > 0.0001 ? movedDist / dt : 0;
      isWalking = instSpeed > 0.18;

      if (instSpeed > 0.25) {
        const isoV = gridToIso(actualDx / dt, actualDy / dt);
        if (Math.abs(isoV.x) > 10) {
          sim.facingDir = isoV.x >= 0 ? 1 : -1;
        }
        // Hysteresis avoids front/back flicker when walking near pure screen-horizontal diagonals
        if (isoV.y < -22) {
          sim.isBackView = true;
        } else if (isoV.y > 16) {
          sim.isBackView = false;
        }
      } else if (activeId) {
        // When standing still in dialogue, gently face the active NPC
        const talkEnt = ents.find((e) => e.def.id === activeId);
        if (talkEnt) {
          const talkPos = getNpcPos(talkEnt);
          const toNpcIso = gridToIso(talkPos.gx - sim.px, talkPos.gy - sim.py);
          if (Math.abs(toNpcIso.x) > 4) {
            sim.facingDir = toNpcIso.x >= 0 ? 1 : -1;
          }
          sim.isBackView = toNpcIso.y < -18;
        }
      }

      // Smooth 2.5D card-turn facing interpolation & distance-locked gait phase (zero foot sliding)
      const turnLerp = 1 - Math.exp(-15 * dt);
      sim.facingBlend += (sim.facingDir - sim.facingBlend) * turnLerp;

      sim.stridePhase += movedDist * 3.85;
      const targetWalkBlend = Math.min(1, instSpeed / 2.2);
      const blendRate = targetWalkBlend > sim.walkBlend ? 14 : 11;
      sim.walkBlend += (targetWalkBlend - sim.walkBlend) * (1 - Math.exp(-blendRate * dt));
      if (sim.walkBlend < 0.005) sim.walkBlend = 0;

      // Trigger crisp footstep sound & ground mist/puddle ripple exactly on visual heel-strike
      const stepIdx = Math.floor((sim.stridePhase + Math.PI * 0.5) / Math.PI);
      if (stepIdx !== sim.lastStepIndex) {
        sim.lastStepIndex = stepIdx;
        if (sim.walkBlend > 0.26) {
          const rPx = Math.round(sim.px);
          const rPy = Math.round(sim.py);
          const tile = wb.getTile(rPx, rPy);
          let steppedInPuddle = false;
          if (tile === 'cobble' || tile === 'stone' || tile === 'mud') {
            const pIdx = wb.spatialIndex;
            const pcx = Math.max(0, Math.min(pIdx.chunksPerRow - 1, Math.floor(rPx / pIdx.chunkSize)));
            const pcy = Math.max(0, Math.min(pIdx.chunksPerRow - 1, Math.floor(rPy / pIdx.chunkSize)));
            const bucket = pIdx.puddleChunks[pcy * pIdx.chunksPerRow + pcx];
            for (const pud of bucket) {
              const dx = sim.px - (pud.gx + 0.5);
              const dy = sim.py - (pud.gy + 0.5);
              if (dx * dx + dy * dy < 0.85) {
                steppedInPuddle = true;
                break;
              }
            }
          }
          const footSurface: FootstepSurface = steppedInPuddle
            ? 'puddle'
            : tile === 'wood'
            ? 'wood'
            : tile === 'grate'
            ? 'grate'
            : tile === 'mud'
            ? 'mud'
            : tile === 'carpet'
            ? 'carpet'
            : 'stone';
          playFootstep(footSurface);
          if (!reducedMotion) {
            sim.stepRipples.push({ gx: sim.px, gy: sim.py, bornAt: now, isPlayer: true });
            if (sim.stepRipples.length > 24) sim.stepRipples.shift();
          }
        }
      }

      if (!disabled) {
        // Trigger pending clicked doorway once player walks near threshold
        const pDoor = pendingDoorwayRef.current;
        if (pDoor && Math.hypot(sim.px - pDoor.gx, sim.py - pDoor.gy) <= pDoor.triggerRadius * 0.95) {
          triggerWorldDoorway(pDoor);
        }

        // Only trigger core district transitions when actually inside a historic core area
        // (outer-city roaming updates activeQuarterLabel silently without deducting time or unlocking truths)
        const nextCoreZone = resolveCoreDistrictAt(sim.px, sim.py);
        if (nextCoreZone && nextCoreZone !== sim.activeZone) {
          if (sim.activeZone) sim.prevBackdropZone = sim.activeZone;
          sim.activeZone = nextCoreZone;
          sim.backdropFade = 0;
          latestRef.current.onDistrictZoneChange(nextCoreZone);
        }
        if (isInsideCellarInterior(sim.px, sim.py)) {
          syncFloorStatus('B1', '无名者地库');
        } else {
          syncFloorStatus('1F', null);
        }

        // Throttled position sync to App state for localStorage persistence
        if (now - sim.lastSyncAt > 450 && !isWalking) {
          sim.lastSyncAt = now;
          latestRef.current.onSyncPlayerPos({
            x: Math.round(sim.px * 10) / 10,
            y: Math.round(sim.py * 10) / 10,
          });
        }
      }

      // 1B. Persistent 60fps NPC patrol, stride-sync & gaze-turn simulation
      const npcMap = npcMotionRef.current;
      const scratch = scratchRef.current;
      const activeNpcIds = scratch.activeNpcIds;
      activeNpcIds.clear();
      for (const ent of ents) {
        if (ent.def.kind !== 'npc') continue;
        activeNpcIds.add(ent.def.id);
        let m = npcMap.get(ent.def.id);
        if (!m || m.homeX !== ent.gx || m.homeY !== ent.gy) {
          const seedOffset = ((ent.gx * 1.9 + ent.gy * 1.1) % 10.4 + 10.4) % 10.4;
          const initProg = ent.patrolPos ? samplePatrolProgress(seedOffset) : 0;
          const initGx = ent.patrolPos ? ent.gx + (ent.patrolPos.x - ent.gx) * initProg : ent.gx;
          const initGy = ent.patrolPos ? ent.gy + (ent.patrolPos.y - ent.gy) * initProg : ent.gy;
          const initDir: 1 | -1 = ent.patrolPos
            ? gridToIso(ent.patrolPos.x - ent.gx, ent.patrolPos.y - ent.gy).x >= 0
              ? 1
              : -1
            : 1;
          m = {
            gx: initGx,
            gy: initGy,
            homeX: ent.gx,
            homeY: ent.gy,
            patrolClock: seedOffset,
            dir: initDir,
            facingBlend: initDir,
            stridePhase: 0,
            walkBlend: 0,
            lastStepIndex: 0,
          };
          npcMap.set(ent.def.id, m);
        }

        const isTalking = activeId === ent.def.id;
        let npcMovedDist = 0;

        if (isTalking) {
          // Stay right where intercepted (never teleport back to home tile) & turn smoothly toward player
          const toPlayerIso = gridToIso(sim.px - m.gx, sim.py - m.gy);
          if (Math.abs(toPlayerIso.x) > 4) {
            m.dir = toPlayerIso.x >= 0 ? 1 : -1;
          }
        } else if (ent.patrolPos) {
          m.patrolClock += dt;
          const prog = samplePatrolProgress(m.patrolClock);
          const targetGx = ent.gx + (ent.patrolPos.x - ent.gx) * prog;
          const targetGy = ent.gy + (ent.patrolPos.y - ent.gy) * prog;
          const dx = targetGx - m.gx;
          const dy = targetGy - m.gy;
          const npcRes = moveCircleWithCollision(
            m.gx + 0.5,
            m.gy + 0.5,
            targetGx + 0.5,
            targetGy + 0.5,
            0.24,
            colCtx
          );
          const nx = npcRes.x - 0.5;
          const ny = npcRes.y - 0.5;
          npcMovedDist = Math.hypot(nx - m.gx, ny - m.gy);
          m.gx = nx;
          m.gy = ny;
          if (npcMovedDist > 0.0012) {
            const isoDelta = gridToIso(dx, dy);
            if (Math.abs(isoDelta.x) > 0.06) {
              m.dir = isoDelta.x >= 0 ? 1 : -1;
            }
          }
        } else {
          // Stationary NPC gently turns toward the detective when standing nearby
          const distToPlayer = Math.hypot(sim.px - m.gx, sim.py - m.gy);
          if (distToPlayer < 2.6) {
            const toPlayerIso = gridToIso(sim.px - m.gx, sim.py - m.gy);
            if (Math.abs(toPlayerIso.x) > 6) {
              m.dir = toPlayerIso.x >= 0 ? 1 : -1;
            }
          }
        }

        const npcSpeed = dt > 0.0001 ? npcMovedDist / dt : 0;
        m.stridePhase += npcMovedDist * 4.4;
        const targetNpcBlend = isTalking ? 0 : Math.min(1, npcSpeed / 0.55);
        const npcBlendRate = targetNpcBlend > m.walkBlend ? 12 : 9;
        m.walkBlend += (targetNpcBlend - m.walkBlend) * (1 - Math.exp(-npcBlendRate * dt));
        if (m.walkBlend < 0.005) m.walkBlend = 0;

        const npcTurnLerp = 1 - Math.exp(-11 * dt);
        m.facingBlend += (m.dir - m.facingBlend) * npcTurnLerp;

        const npcStepIdx = Math.floor((m.stridePhase + Math.PI * 0.5) / Math.PI);
        if (npcStepIdx !== m.lastStepIndex) {
          m.lastStepIndex = npcStepIdx;
          if (!reducedMotion && m.walkBlend > 0.35 && Math.hypot(sim.px - m.gx, sim.py - m.gy) < 12) {
            sim.stepRipples.push({ gx: m.gx, gy: m.gy, bornAt: now, isPlayer: false });
            if (sim.stepRipples.length > 24) sim.stepRipples.shift();
          }
        }
      }
      for (const id of npcMap.keys()) {
        if (!activeNpcIds.has(id)) npcMap.delete(id);
      }

      if (sim.backdropFade < 1) {
        sim.backdropFade = Math.min(1, sim.backdropFade + dt * 1.6);
      }

      // Check nearby interactive entity, bench, or locked gate for contextual E-key hint (throttled)
      if (now - lastPromptCheck > 220) {
        lastPromptCheck = now;
        let closestName: string | null = null;
        let bestD = 2.4;
        for (const ent of ents) {
          const live = getNpcPos(ent);
          const d = Math.hypot(sim.px - live.gx, sim.py - live.gy);
          if (d < bestD) {
            bestD = d;
            closestName = ent.def.name;
          }
        }
        for (const bench of wb.benches) {
          const benchD = Math.hypot(sim.px - bench.gx, sim.py - bench.gy);
          if (benchD < bestD) {
            bestD = benchD;
            closestName = bench.name;
          }
        }
        for (const gate of wb.gates) {
          if (gate.isUnlocked(uMaps, uTruths)) continue;
          const gateD = Math.hypot(sim.px - gate.center.x, sim.py - gate.center.y);
          if (gateD < bestD + 0.3) {
            bestD = gateD;
            closestName = gate.name;
          }
        }
        for (const sp of wb.signposts) {
          const spD = Math.hypot(sim.px - sp.gx, sim.py - sp.gy);
          if (spD < bestD + 0.5) {
            bestD = spD;
            closestName = sp.name;
          }
        }
        for (const ts of wb.tramStations) {
          const tsD = Math.hypot(sim.px - ts.gx, sim.py - ts.gy);
          if (tsD < bestD + 0.8) {
            bestD = tsD;
            closestName = `${ts.name}（乘车）`;
          }
        }
        const nearDoor = findNearestWorldDoorway(sim.px, sim.py, 1.0);
        if (nearDoor) {
          const dDoor = Math.hypot(sim.px - nearDoor.gx, sim.py - nearDoor.gy);
          if (dDoor < bestD + 0.45) {
            bestD = dDoor;
            closestName = `${nearDoor.floorBadge} ${nearDoor.label}`;
          }
        }
        setNearbyPrompt((prev) => (prev === closestName ? prev : closestName));

        // Update current urban quarter display when roaming outside core story compounds
        const curQ = resolveCityQuarter(sim.px, sim.py);
        if (curQ.id !== sim.activeQuarterId) {
          sim.activeQuarterId = curQ.id;
          const nextLabel = curQ.coreMapId ? null : curQ.shortName;
          setActiveQuarterLabel((prev) => (prev === nextLabel ? prev : nextLabel));
        }
      }

      // 1C. Patrolling Police Officers 60fps route walking & contact combat trigger
      const pMotionMap = policeMotionRef.current;
      let encounteredThisFrame: { officer: PatrolOfficerDef; gx: number; gy: number } | null = null;
      for (const off of PATROL_OFFICERS) {
        if (resPolice?.has(off.id)) continue;
        const wps = PATROL_OFFICER_WORLD_WAYPOINTS[off.id];
        if (!wps || wps.length === 0) continue;
        let pm = pMotionMap.get(off.id);
        if (!pm) {
          const start = wps[0];
          pm = {
            gx: start.x,
            gy: start.y,
            wpIdx: wps.length > 1 ? 1 : 0,
            dir: 1,
            facingBlend: 1,
            stridePhase: 0,
            walkBlend: 0,
            angleRad: 0,
            pauseTimer: 0,
          };
          pMotionMap.set(off.id, pm);
        }

        const inCombatWithThis = liveCombat?.officer.id === off.id;
        let moved = 0;
        if (inCombatWithThis && liveCombat) {
          const leaderUnit = liveCombat.enemies.find((u) => u.isLeader) ?? liveCombat.enemy;
          const tx = leaderUnit.gx;
          const ty = leaderUnit.gy;
          const dx = tx - pm.gx;
          const dy = ty - pm.gy;
          const lerp = 1 - Math.exp(-10 * dt);
          moved = Math.hypot(dx * lerp, dy * lerp);
          pm.gx += dx * lerp;
          pm.gy += dy * lerp;
          const toPlayer = gridToIso(sim.px - pm.gx, sim.py - pm.gy);
          if (Math.abs(toPlayer.x) > 4) pm.dir = toPlayer.x >= 0 ? 1 : -1;
          pm.angleRad = Math.atan2(sim.py - pm.gy, sim.px - pm.gx);
        } else if (!liveCombat && !disabled) {
          if (pm.pauseTimer > 0) {
            pm.pauseTimer -= dt;
          } else {
            const target = wps[pm.wpIdx % wps.length];
            const dx = target.x - pm.gx;
            const dy = target.y - pm.gy;
            const d = Math.hypot(dx, dy);
            if (d < 0.08) {
              pm.gx = target.x;
              pm.gy = target.y;
              pm.wpIdx = (pm.wpIdx + 1) % wps.length;
              pm.pauseTimer = 0.65;
            } else {
              const speed = off.tier === 'elite' ? 1.85 : 1.65;
              const step = Math.min(d, speed * dt);
              const nextGx = pm.gx + (dx / d) * step;
              const nextGy = pm.gy + (dy / d) * step;
              const copRes = moveCircleWithCollision(
                pm.gx + 0.5,
                pm.gy + 0.5,
                nextGx + 0.5,
                nextGy + 0.5,
                0.24,
                colCtx
              );
              const nx = copRes.x - 0.5;
              const ny = copRes.y - 0.5;
              moved = Math.hypot(nx - pm.gx, ny - pm.gy);
              pm.gx = nx;
              pm.gy = ny;
              if (copRes.collided && moved < step * 0.2) {
                // Step smoothly to next waypoint instead of pressing against an obstacle corner
                pm.wpIdx = (pm.wpIdx + 1) % wps.length;
                pm.pauseTimer = 0.5;
              }
              pm.angleRad = Math.atan2(dy, dx);
              const isoD = gridToIso(dx, dy);
              if (Math.abs(isoD.x) > 0.08) pm.dir = isoD.x >= 0 ? 1 : -1;
            }
          }
          // Check contact / detection cone encounter (must be genuinely reachable — never aggro through locked gates/walls)
          if (now > encounterCooldownRef.current && latestRef.current.onEncounterPolice) {
            const distToPlayer = Math.hypot(sim.px - pm.gx, sim.py - pm.gy);
            if (distToPlayer <= off.detectRadius) {
              const pTile = findNearestWalkable(walkable, { x: sim.px, y: sim.py }, { x: sim.px, y: sim.py }, 2);
              const oTile = findNearestWalkable(walkable, { x: pm.gx, y: pm.gy }, { x: pm.gx, y: pm.gy }, 2);
              if (pTile && oTile) {
                const reachPath = findAStarPath(walkable, pTile, oTile);
                const sameTile = pTile.x === oTile.x && pTile.y === oTile.y;
                if (sameTile || (reachPath.length > 0 && reachPath.length <= Math.ceil(off.detectRadius) + 2)) {
                  encounteredThisFrame = { officer: off, gx: oTile.x, gy: oTile.y };
                }
              }
            }
          }
        }

        const pSpeed = dt > 0.0001 ? moved / dt : 0;
        pm.stridePhase += moved * 4.1;
        const tBlend = inCombatWithThis && pSpeed < 0.15 ? 0 : Math.min(1, pSpeed / 0.85);
        pm.walkBlend += (tBlend - pm.walkBlend) * (1 - Math.exp(-12 * dt));
        if (pm.walkBlend < 0.005) pm.walkBlend = 0;
        pm.facingBlend += (pm.dir - pm.facingBlend) * (1 - Math.exp(-11 * dt));
      }

      if (encounteredThisFrame && latestRef.current.onEncounterPolice) {
        const pSnap =
          findNearestWalkable(walkable, { x: sim.px, y: sim.py }, { x: sim.px, y: sim.py }, 2) ?? {
            x: Math.round(sim.px),
            y: Math.round(sim.py),
          };
        sim.path = [];
        sim.pendingInteract = null;
        encounterCooldownRef.current = now + 2000;
        latestRef.current.onEncounterPolice(
          encounteredThisFrame.officer,
          pSnap,
          { x: Math.round(encounteredThisFrame.gx), y: Math.round(encounteredThisFrame.gy) }
        );
      }

      // 2. Smooth spring-damped camera tracking & day/night atmosphere interpolation
      const playerIso = gridToIso(sim.px + 0.5, sim.py + 0.5);
      let camGoalX = playerIso.x;
      let camGoalY = playerIso.y;
      if (liveCombat) {
        const enemyIso = gridToIso(liveCombat.enemy.gx + 0.5, liveCombat.enemy.gy + 0.5);
        camGoalX = (playerIso.x + enemyIso.x) * 0.5;
        camGoalY = (playerIso.y + enemyIso.y) * 0.5 + 16;
      }
      const camLerp = 1 - Math.exp(-7.5 * dt);
      sim.prevCamX = sim.camX;
      sim.prevCamY = sim.camY;
      sim.camX += (camGoalX - sim.camX) * camLerp;
      sim.camY += (camGoalY - sim.camY) * camLerp;
      const camVelX = (sim.camX - sim.prevCamX) * z;
      const camVelY = (sim.camY - sim.prevCamY) * z;

      const atmo = atmoRef.current;
      const atmoLerp = 1 - Math.exp(-2.4 * dt);
      const targetSkyTop = parseHexRgb(phase.skyTop);
      const targetSkyBottom = parseHexRgb(phase.skyBottom);
      const microWeather = reducedMotion
        ? { rain: phase.rainIntensity, fog: phase.fogIntensity }
        : computeMicroWeatherMod(now, phase.rainIntensity, phase.fogIntensity);
      atmo.darknessAlpha += (phase.darknessAlpha - atmo.darknessAlpha) * atmoLerp;
      atmo.lampIntensity += (phase.lampIntensity - atmo.lampIntensity) * atmoLerp;
      atmo.rainIntensity += (microWeather.rain - atmo.rainIntensity) * atmoLerp;
      atmo.fogIntensity += (microWeather.fog - atmo.fogIntensity) * atmoLerp;
      const targetShadow = SKY_SHADOW_PRESETS[phase.id];
      atmo.skyShadow.dirX += (targetShadow.dirX - atmo.skyShadow.dirX) * atmoLerp;
      atmo.skyShadow.dirY += (targetShadow.dirY - atmo.skyShadow.dirY) * atmoLerp;
      atmo.skyShadow.lenMul += (targetShadow.lenMul - atmo.skyShadow.lenMul) * atmoLerp;
      atmo.skyShadow.alpha += (targetShadow.alpha - atmo.skyShadow.alpha) * atmoLerp;
      for (let ci = 0; ci < 3; ci++) {
        atmo.shadowTint[ci] += (phase.shadowTint[ci] - atmo.shadowTint[ci]) * atmoLerp;
        atmo.skyTopRgb[ci] += (targetSkyTop[ci] - atmo.skyTopRgb[ci]) * atmoLerp;
        atmo.skyBottomRgb[ci] += (targetSkyBottom[ci] - atmo.skyBottomRgb[ci]) * atmoLerp;
      }

      if (!reducedMotion) {
        stepLivingYardState(
          livingYardRef.current,
          dt,
          sim.px,
          sim.py,
          atmo.rainIntensity,
          {
            getTile: (gx, gy) => wb.getTile(gx, gy),
            isTileBlocked: (gx, gy) => !wb.isBaseWalkable(gx, gy),
            isCircleBlocked: (gx, gy, r) => !isCircleClear(gx, gy, r, colCtx),
          },
          (proximity) => playTramBellDing(proximity)
        );
      }

      // Throttled (~6Hz) spatial ambience sync: cellar muffling, harbor wave proximity & moving tram rail rumble
      if (now - lastSpatialAudioAtRef.current > 165) {
        lastSpatialAudioAtRef.current = now;
        const inCellarNow = isInsideCellarInterior(sim.px, sim.py);
        // Smooth wave swell toward Fogbell River (x~354) and East Deepwater Harbor Bay (x>=388, y>=175)
        const riverDist = Math.abs(sim.px - 356) + (sim.py > 224 ? 48 : 0);
        const bayDist = Math.hypot(Math.max(0, 388 - sim.px), Math.max(0, 175 - sim.py));
        const nearestWaterDist = Math.min(riverDist, bayDist);
        const harborProximity = Math.max(0, Math.min(1, 1 - nearestWaterDist / 175));
        let nearestTramProx = 0;
        let nearestTramSpeed = 0;
        for (const tram of livingYardRef.current.trams) {
          if (tram.speed < 0.25) continue;
          const pos = getTramGridPos(tram);
          const d = Math.hypot(sim.px - (pos.gx + 0.5), sim.py - (pos.gy + 0.5));
          if (d < 26) {
            const p = Math.max(0, 1 - d / 26);
            if (p > nearestTramProx) {
              nearestTramProx = p;
              nearestTramSpeed = tram.speed;
            }
          }
        }
        updateSpatialAmbience({
          rainIntensity: atmo.rainIntensity,
          harborProximity,
          inCellar: inCellarNow,
          tramProximity: nearestTramProx,
          tramSpeed: nearestTramSpeed,
        });
      }

      // 3. Draw main scene
      const perfFrameStart = performance.now();
      let perfVisibleTiles = 0;
      let perfWaterTiles = 0;
      let perfVisiblePuddles = 0;
      let perfOutskirtsMs = 0;
      let perfTerrainMs = 0;
      let perfMacroClutterMs = 0;
      let perfPuddlesMs = 0;
      let perfShadowsMs = 0;
      let perfEntitiesMs = 0;
      let perfPixiMs = 0;
      let perfLabelsMs = 0;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;

      const pixiAtmo = pixiAtmoRef.current;
      const usePixiAtmo = Boolean(pixiAtmo && pixiAtmo.isReady);
      pixiAtmo?.setVisible(true);
      const inCellarFrame = isInsideCellarInterior(sim.px, sim.py);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Nocturnal sky/abyss base gradient (smoothly interpolated across dusk/evening/midnight/predawn)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      skyGrad.addColorStop(0, rgbCss(atmo.skyTopRgb));
      skyGrad.addColorStop(1, rgbCss(atmo.skyBottomRgb));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      const combatShake =
        liveCombat && !reducedMotion
          ? computeCombatScreenShake(liveCombat.skillAnims, now)
          : { x: 0, y: 0 };
      const camCenterX = sim.camX + sim.camPanOffsetX + combatShake.x;
      const camCenterY = sim.camY + sim.camPanOffsetY + combatShake.y;

      // Backdrop radial fog/veil gradients run on GPU via Stage 3 GLSL FogVeilShader when PixiJS is ready
      if (!usePixiAtmo) {
        if (atmo.fogIntensity > 0.08) {
          ctx.save();
          for (let i = 0; i < 4; i++) {
            const speed = 0.008 + i * 0.004;
            const parallaxShift = (-camCenterX * (0.1 + i * 0.025)) % (viewW + 520);
            const rawX = (reducedMotion ? i * 260 : now * speed + i * 320) + parallaxShift;
            const fx = ((rawX % (viewW + 560)) + (viewW + 560)) % (viewW + 560) - 280;
            const fy = viewH * (0.18 + i * 0.22);
            const rx = 260 + i * 55;
            const bgFog = ctx.createRadialGradient(fx, fy, 16, fx, fy, rx);
            bgFog.addColorStop(0, `rgba(168, 190, 210, ${(0.075 * atmo.fogIntensity).toFixed(3)})`);
            bgFog.addColorStop(1, 'rgba(168, 190, 210, 0)');
            ctx.fillStyle = bgFog;
            ctx.fillRect(0, 0, viewW, viewH);
          }
          ctx.restore();
        }

        // Atmospheric nocturnal veil so the playable isometric town pops cleanly above the backdrop
        const veil = ctx.createRadialGradient(
          viewW * 0.5,
          viewH * 0.52,
          Math.min(viewW, viewH) * 0.14,
          viewW * 0.5,
          viewH * 0.52,
          Math.max(viewW, viewH) * 0.74
        );
        veil.addColorStop(0, rgbCss(atmo.shadowTint, 0.36));
        veil.addColorStop(1, rgbCss(atmo.shadowTint, 0.2));
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // World camera transform
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(z, z);
      ctx.translate(-camCenterX, -camCenterY);

      // 3A-0. Seamless Infinite CRPG Outskirts Terrain & Distant Fog-Shrouded Landmarks
      // Replaces the floating finite chessboard slab with a continuous misty 1940s European world
      const horizonFogRgb: [number, number, number] = [
        Math.round(atmo.skyBottomRgb[0]),
        Math.round(atmo.skyBottomRgb[1]),
        Math.round(atmo.skyBottomRgb[2]),
      ];
      const perfOutskirtsStart = performance.now();
      drawInfiniteOutskirtsTerrain(
        ctx,
        camCenterX,
        camCenterY,
        viewW,
        viewH,
        z,
        wb.size,
        now,
        horizonFogRgb,
        atmo.fogIntensity
      );
      perfOutskirtsMs = performance.now() - perfOutskirtsStart;

      // Compute visible isometric grid bounds from viewport corners so 500x500 renders at steady 60fps
      const halfWWorld = (viewW * 0.5) / z;
      const halfHWorld = (viewH * 0.5) / z;
      const vCorners = [
        isoToGrid(camCenterX - halfWWorld, camCenterY - halfHWorld),
        isoToGrid(camCenterX + halfWWorld, camCenterY - halfHWorld),
        isoToGrid(camCenterX - halfWWorld, camCenterY + halfHWorld),
        isoToGrid(camCenterX + halfWWorld, camCenterY + halfHWorld),
      ];
      let visMinGx = Infinity;
      let visMaxGx = -Infinity;
      let visMinGy = Infinity;
      let visMaxGy = -Infinity;
      for (const vc of vCorners) {
        if (vc.x < visMinGx) visMinGx = vc.x;
        if (vc.x > visMaxGx) visMaxGx = vc.x;
        if (vc.y < visMinGy) visMinGy = vc.y;
        if (vc.y > visMaxGy) visMaxGy = vc.y;
      }
      const tileMinGx = Math.max(0, Math.floor(visMinGx) - 4);
      const tileMaxGx = Math.min(wb.size - 1, Math.ceil(visMaxGx) + 4);
      const tileMinGy = Math.max(0, Math.floor(visMinGy) - 4);
      const tileMaxGy = Math.min(wb.size - 1, Math.ceil(visMaxGy) + 6);

      // 3A. Stage 4 Dual-LOD Chunked Offscreen Terrain Cache (16x16 tiles/chunk)
      const perfTerrainStart = performance.now();
      const renderSingleTerrainTile = (
        ctx: CanvasRenderingContext2D,
        gx: number,
        gy: number,
        isBaking: boolean,
        outWater?: WaterTileCoord[]
      ): boolean => {
        const tile = wb.getTile(gx, gy);
        if (tile === 'void') return true;
        const p = gridToIso(gx + 0.5, gy + 0.5);
        let tileArtReady = true;
        if (isBaking && tile === 'water' && outWater) {
          outWater.push({ gx, gy });
        }

        // District-aware woodcut ground textures across ALL quarters, core story zones & main boulevards
        const yOrig = DISTRICT_ORIGINS.yard;
        const ySize = DISTRICT_SIZES.yard;
        const pOrig = DISTRICT_ORIGINS.park;
        const pSize = DISTRICT_SIZES.park;
        const hOrig = DISTRICT_ORIGINS.harbor;
        const hSize = DISTRICT_SIZES.harbor;
        const inYardBlock = gx >= yOrig.x && gx < yOrig.x + ySize.w && gy >= yOrig.y && gy < yOrig.y + ySize.h;
        const inCellarRoom = isInsideCellarInterior(gx, gy);
        const inParkBlock = gx >= pOrig.x && gx < pOrig.x + pSize.w && gy >= pOrig.y && gy < pOrig.y + pSize.h;
        const inHarborZone =
          (gx >= hOrig.x && gx < hOrig.x + hSize.w && gy >= hOrig.y && gy < hOrig.y + hSize.h) ||
          (tile === 'wood' && gx >= 376);
        const quarterId = resolveCityQuarter(gx, gy).id;
        const groundKey = resolveGroundTextureKey(gx, gy, tile, quarterId, inCellarRoom);
        const districtTile = groundKey ? getGroundDiamondVariant(groundKey, gx, gy) : null;
        const texTile = districtTile ?? getIsoTerrainTile(tile, gx, gy);

        if (texTile) {
          ctx.drawImage(
            texTile,
            p.x - texTile.width * 0.5,
            p.y - texTile.height * 0.5
          );
        } else {
          tileArtReady = false;
          const pal = TILE_PALETTES[tile];
          drawIsoDiamond(ctx, p.x, p.y);
          ctx.fillStyle = tileHash(gx, gy, 5) > 0.5 ? pal.fillA : pal.fillB;
          ctx.fill();
        }

          // Subtle procedural weathering, mortar seams & quarter-tuned surface glazes layered over woodcut plates
          if (inCellarRoom && (tile === 'stone' || tile === 'cobble' || tile === 'carpet')) {
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = 'rgba(38, 22, 14, 0.24)';
            ctx.fill();
            if (((gx + gy) & 1) === 0) {
              ctx.strokeStyle = 'rgba(14, 10, 8, 0.30)';
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(p.x - 10, p.y - 3);
              ctx.lineTo(p.x + 8, p.y + 5);
              ctx.stroke();
            }
          } else if (inYardBlock && (tile === 'stone' || tile === 'cobble')) {
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = tile === 'stone' ? 'rgba(176, 142, 92, 0.11)' : 'rgba(128, 98, 66, 0.08)';
            ctx.fill();
          } else if (quarterId === 'q_cathedral' || quarterId === 'q_civic') {
            if (tile === 'stone') {
              drawIsoDiamond(ctx, p.x, p.y);
              ctx.fillStyle = 'rgba(182, 194, 210, 0.07)';
              ctx.fill();
              // Delicate geometric ashlar border every 4th tile along civic/cathedral plazas
              if (gx % 4 === 0 || gy % 4 === 0) {
                ctx.strokeStyle = 'rgba(218, 214, 200, 0.14)';
                ctx.lineWidth = 0.7;
                ctx.stroke();
              }
            }
          } else if (quarterId === 'q_market' && (tile === 'stone' || tile === 'cobble')) {
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = ((gx + gy) & 1) === 0
              ? 'rgba(168, 94, 52, 0.09)'
              : 'rgba(116, 76, 48, 0.05)';
            ctx.fill();
          } else if (quarterId === 'q_railyard' && (tile === 'stone' || tile === 'cobble' || tile === 'mud')) {
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = tileHash(gx, gy, 19) > 0.65
              ? 'rgba(98, 48, 30, 0.14)'
              : 'rgba(24, 20, 18, 0.12)';
            ctx.fill();
          } else if (inParkBlock || quarterId === 'q_cemetery') {
            if (tile === 'mud') {
              drawIsoDiamond(ctx, p.x, p.y);
              ctx.fillStyle = quarterId === 'q_cemetery'
                ? 'rgba(44, 78, 66, 0.20)'
                : 'rgba(54, 98, 72, 0.18)';
              ctx.fill();
            } else if (tile === 'stone') {
              drawIsoDiamond(ctx, p.x, p.y);
              ctx.fillStyle = quarterId === 'q_cemetery'
                ? 'rgba(154, 170, 162, 0.10)'
                : 'rgba(182, 184, 160, 0.10)';
              ctx.fill();
            }
          } else if (inHarborZone || quarterId === 'q_outer_harbor') {
            if (tile === 'wood' || tile === 'stone') {
              drawIsoDiamond(ctx, p.x, p.y);
              ctx.fillStyle = tile === 'wood' ? 'rgba(42, 92, 102, 0.15)' : 'rgba(44, 76, 92, 0.13)';
              ctx.fill();
              // Faint iron deck nail/plank joints on harbor wood piers
              if (tile === 'wood' && tileHash(gx, gy, 11) > 0.55) {
                ctx.strokeStyle = 'rgba(12, 20, 26, 0.34)';
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                ctx.moveTo(p.x - 12, p.y - 2);
                ctx.lineTo(p.x + 12, p.y + 6);
                ctx.stroke();
              }
            }
          }

          // Central Crossroads Plaza concentric limestone compass banding
          if (tile === 'stone' && isCentralCrossroadsPlaza(gx, gy)) {
            const distFromHub = Math.max(Math.abs(gx - 249.5), Math.abs(gy - 249.5));
            if (distFromHub >= 9.5 && distFromHub <= 11.5) {
              drawIsoDiamond(ctx, p.x, p.y);
              ctx.fillStyle = 'rgba(218, 204, 172, 0.14)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(222, 206, 166, 0.24)';
              ctx.lineWidth = 0.85;
              ctx.stroke();
            }
          }

          // Animated wave crests are drawn live over cached chunks (!isBaking)
          if (!isBaking && tile === 'water') {
            const h = tileHash(gx, gy, 37);
            if (h > 0.42) {
              const drift = Math.sin(now * 0.0014 + gx * 0.9 + gy * 0.6) * 5;
              const crestAlpha = 0.14 + Math.sin(now * 0.002 + gx * 1.3 + gy * 1.1) * 0.06;
              ctx.strokeStyle = `rgba(176, 212, 232, ${crestAlpha.toFixed(3)})`;
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(p.x - 10 + drift, p.y - 2 + (h - 0.7) * 10);
              ctx.quadraticCurveTo(
                p.x + drift,
                p.y - 5 + (h - 0.7) * 10,
                p.x + 11 + drift,
                p.y - 1 + (h - 0.7) * 10
              );
              ctx.stroke();
            }
            if (h > 0.84) {
              const glintA = Math.max(0, Math.sin(now * 0.0028 + gx * 2.1 + gy * 1.7)) * 0.2;
              if (glintA > 0.03) {
                ctx.fillStyle = `rgba(232, 206, 152, ${(glintA * atmo.lampIntensity).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y + 3, 5.5, 1.5, 0, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // 1940s European street readability: clear wet-basalt avenue vs quarter sidewalk contrast,
          // raised curbs, dashed center lane markings, intersection zebra crosswalks & steel tram rails.
          if (tile === 'cobble') {
            const onBoulevard = isMainBoulevardTile(gx, gy);
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = onBoulevard ? 'rgba(10, 18, 32, 0.22)' : 'rgba(16, 20, 28, 0.10)';
            ctx.fill();

            // Subtle rain-slick sheen streaks catching gaslamp light along primary basalt boulevards
            if (onBoulevard && tileHash(gx, gy, 29) > 0.62) {
              ctx.strokeStyle = 'rgba(166, 194, 218, 0.11)';
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(p.x - 10, p.y - 2);
              ctx.lineTo(p.x + 9, p.y + 3);
              ctx.stroke();
            }

            const hw = ISO_TILE_W * 0.5;
            const hh = ISO_TILE_H * 0.5;
            // Only leave the small (246..253, 246..253) central intersection box clear of lane dashes
            const inCoreNS = gy >= 244 && gy <= 255;
            const inCoreEW = gx >= 244 && gx <= 255;

            const isCrossY =
              gy === 106 || gy === 117 || gy === 172 || gy === 181 || gy === 243 || gy === 256 ||
              gy === 318 || gy === 327 || gy === 382 || gy === 393;
            const isCrossX =
              gx === 106 || gx === 117 || gx === 243 || gx === 256 ||
              gx === 378 || gx === 389;
            const isSecondaryCrossY = gy === 174 || gy === 179 || gy === 320 || gy === 325;
            const isSecondaryCrossX = gx === 108 || gx === 115;

            // Zebra crosswalk stripes at primary, ring-road & secondary avenue intersections
            const zebraNS =
              (isCrossY && gx >= 246 && gx <= 253) ||
              ((gy === 173 || gy === 180 || gy === 319 || gy === 326) && gx >= 108 && gx <= 115) ||
              ((gy === 244 || gy === 255) && gx >= 108 && gx <= 115);
            const zebraEW =
              (isCrossX && gy >= 246 && gy <= 253) ||
              ((gx === 107 || gx === 116 || gx === 244 || gx === 255) &&
                (gy >= 174 && gy <= 179 || gy >= 320 && gy <= 325)) ||
              ((gx === 107 || gx === 116) && gy >= 246 && gy <= 253);

            if (zebraNS || zebraEW) {
              ctx.strokeStyle = 'rgba(218, 210, 188, 0.30)';
              ctx.lineWidth = 4.2;
              ctx.beginPath();
              if (zebraNS) {
                ctx.moveTo(p.x + hw * 0.18, p.y - hh * 0.18);
                ctx.lineTo(p.x - hw * 0.18, p.y + hh * 0.18);
              } else {
                ctx.moveTo(p.x - hw * 0.18, p.y - hh * 0.18);
                ctx.lineTo(p.x + hw * 0.18, p.y + hh * 0.18);
              }
              ctx.stroke();
            } else {
              // Dashed ivory center lane markings along primary boulevards & ring roads
              const onNSLine =
                ((gx === 249 && !inCoreNS && gy > 36 && gy < 463 && gy % 2 === 0) ||
                 (gx === 111 && gy > 116 && gy < 383 && gy % 3 === 0) ||
                 (gx === 383 && gy > 116 && gy < 194 && gy % 3 === 0));
              const onEWLine =
                ((gy === 249 && !inCoreEW && gx > 36 && gx < 378 && gx % 2 === 0) ||
                 (gy === 111 && gx > 116 && gx < 348 && gx % 3 === 0) ||
                 (gy === 387 && gx > 116 && gx < 348 && gx % 3 === 0));

              if (onNSLine) {
                ctx.strokeStyle = 'rgba(222, 212, 186, 0.28)';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(p.x + hw * 0.22, p.y - hh * 0.22);
                ctx.lineTo(p.x - hw * 0.22, p.y + hh * 0.22);
                ctx.stroke();
              } else if (onEWLine) {
                ctx.strokeStyle = 'rgba(222, 212, 186, 0.28)';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(p.x - hw * 0.22, p.y - hh * 0.22);
                ctx.lineTo(p.x + hw * 0.22, p.y + hh * 0.22);
                ctx.stroke();
              }

              // Subtle worn white stop-bars just ahead of major crossings
              if (
                (isSecondaryCrossY && gx >= 246 && gx <= 253 && gx % 2 === 0) ||
                (isSecondaryCrossX && gy >= 246 && gy <= 253 && gy % 2 === 0)
              ) {
                ctx.strokeStyle = 'rgba(218, 210, 188, 0.20)';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                if (isSecondaryCrossY) {
                  ctx.moveTo(p.x - hw * 0.28, p.y - hh * 0.28);
                  ctx.lineTo(p.x + hw * 0.28, p.y + hh * 0.28);
                } else {
                  ctx.moveTo(p.x + hw * 0.28, p.y - hh * 0.28);
                  ctx.lineTo(p.x - hw * 0.28, p.y + hh * 0.28);
                }
                ctx.stroke();
              }
            }

            // Cast-iron sewer manhole covers along boulevard & cross-avenue centers
            const isManholeSpot =
              ((gx === 250 && !inCoreNS && gy > 44 && gy < 456 && gy % 19 === 7) ||
               (gy === 250 && !inCoreEW && gx > 44 && gx < 372 && gx % 19 === 7) ||
               (gx === 112 && gy > 122 && gy < 378 && gy % 21 === 9) ||
               (gy === 176 && gx > 122 && gx < 344 && gx % 23 === 11) ||
               (gy === 322 && gx > 122 && gx < 344 && gx % 23 === 11));
            if (isManholeSpot) {
              drawStreetUtilityMetal(ctx, p.x, p.y, 'manhole');
            }
          }

          // Continuous gleaming steel tram rails & timber crossties on 'grate' track tiles
          if (tile === 'grate') {
            const nG = gy > 0 && wb.getTile(gx, gy - 1) === 'grate';
            const sG = gy + 1 < wb.size && wb.getTile(gx, gy + 1) === 'grate';
            const eG = gx + 1 < wb.size && wb.getTile(gx + 1, gy) === 'grate';
            const wG = gx > 0 && wb.getTile(gx - 1, gy) === 'grate';
            const hasNS = nG || sG;
            const hasEW = eG || wG;
            const crossTrack = hasNS && hasEW;
            const drawNS = hasNS;
            const drawEW = hasEW || !hasNS;
            const hw = ISO_TILE_W * 0.5;
            const hh = ISO_TILE_H * 0.5;

            // Subtle dark ballast bed
            drawIsoDiamond(ctx, p.x, p.y);
            ctx.fillStyle = crossTrack ? 'rgba(10, 14, 20, 0.44)' : 'rgba(12, 16, 22, 0.34)';
            ctx.fill();

            if (!crossTrack) {
              // Wooden crossties perpendicular to single-axis rail bed
              ctx.strokeStyle = 'rgba(54, 40, 28, 0.72)';
              ctx.lineWidth = 2.6;
              if (drawNS) {
                for (const t of [-0.28, 0, 0.28]) {
                  const cx = p.x - t * hw;
                  const cy = p.y + t * hh;
                  ctx.beginPath();
                  ctx.moveTo(cx - hw * 0.3, cy - hh * 0.3);
                  ctx.lineTo(cx + hw * 0.3, cy + hh * 0.3);
                  ctx.stroke();
                }
              } else {
                for (const t of [-0.28, 0, 0.28]) {
                  const cx = p.x + t * hw;
                  const cy = p.y + t * hh;
                  ctx.beginPath();
                  ctx.moveTo(cx + hw * 0.3, cy - hh * 0.3);
                  ctx.lineTo(cx - hw * 0.3, cy + hh * 0.3);
                  ctx.stroke();
                }
              }
            }

            if (drawNS) {
              // N-S twin steel railheads (+Y axis runs from top-right to bottom-left)
              for (const off of [-0.2, 0.2]) {
                const ox = off * hw;
                const oy = off * hh;
                ctx.strokeStyle = 'rgba(8, 10, 14, 0.8)';
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(p.x + hw * 0.5 + ox, p.y - hh * 0.5 + oy + 1);
                ctx.lineTo(p.x - hw * 0.5 + ox, p.y + hh * 0.5 + oy + 1);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(182, 198, 212, 0.56)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(p.x + hw * 0.5 + ox, p.y - hh * 0.5 + oy);
                ctx.lineTo(p.x - hw * 0.5 + ox, p.y + hh * 0.5 + oy);
                ctx.stroke();
              }
            }
            if (drawEW) {
              // E-W twin steel railheads (+X axis runs from top-left to bottom-right)
              for (const off of [-0.2, 0.2]) {
                const ox = -off * hw;
                const oy = off * hh;
                ctx.strokeStyle = 'rgba(8, 10, 14, 0.8)';
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(p.x - hw * 0.5 + ox, p.y - hh * 0.5 + oy + 1);
                ctx.lineTo(p.x + hw * 0.5 + ox, p.y + hh * 0.5 + oy + 1);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(182, 198, 212, 0.56)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(p.x - hw * 0.5 + ox, p.y - hh * 0.5 + oy);
                ctx.lineTo(p.x + hw * 0.5 + ox, p.y + hh * 0.5 + oy);
                ctx.stroke();
              }
            }
          }

          // Seamless cross-terrain transition edges (muddy park lawns, storm-drain grates & 3D raised limestone curbs)
          if (tile === 'stone' || tile === 'cobble') {
            const nTile = gy > 0 ? wb.getTile(gx, gy - 1) : 'void';
            const eTile = gx + 1 < wb.size ? wb.getTile(gx + 1, gy) : 'void';
            const sTile = gy + 1 < wb.size ? wb.getTile(gx, gy + 1) : 'void';
            const wTile = gx > 0 ? wb.getTile(gx - 1, gy) : 'void';
            const hw = ISO_TILE_W * 0.5;
            const hh = ISO_TILE_H * 0.5;

            const drawSeam = (
              edge: 'n' | 'e' | 's' | 'w',
              color: string,
              width: number
            ) => {
              ctx.strokeStyle = color;
              ctx.lineWidth = width;
              ctx.beginPath();
              if (edge === 'n') {
                // gy - 1 (NE edge)
                ctx.moveTo(p.x, p.y - hh);
                ctx.lineTo(p.x + hw, p.y);
              } else if (edge === 'e') {
                // gx + 1 (SE edge)
                ctx.moveTo(p.x + hw, p.y);
                ctx.lineTo(p.x, p.y + hh);
              } else if (edge === 's') {
                // gy + 1 (SW edge)
                ctx.moveTo(p.x, p.y + hh);
                ctx.lineTo(p.x - hw, p.y);
              } else {
                // gx - 1 (NW edge)
                ctx.moveTo(p.x - hw, p.y);
                ctx.lineTo(p.x, p.y - hh);
              }
              ctx.stroke();
            };

            const neighbors: Array<[typeof nTile, 'n' | 'e' | 's' | 'w']> = [
              [nTile, 'n'],
              [eTile, 'e'],
              [sTile, 's'],
              [wTile, 'w'],
            ];
            let bordersCobble = false;
            let cobbleEdgeCount = 0;
            for (const [nb, edge] of neighbors) {
              if (!nb || nb === tile || nb === 'void' || nb === 'water') continue;
              if (nb === 'wall') {
                // Sharp building/wall base occlusion shadow + subtle chalk plinth line so boundaries pop
                drawSeam(edge, 'rgba(6, 8, 12, 0.76)', 4.2);
                drawSeam(edge, 'rgba(210, 198, 174, 0.24)', 1.0);
              } else if (nb === 'mud') {
                drawSeam(edge, 'rgba(34, 42, 32, 0.56)', 3.4);
                if (inParkBlock) {
                  drawSeam(edge, 'rgba(206, 200, 176, 0.22)', 1.0);
                }
              } else if (nb === 'grate') {
                drawSeam(edge, 'rgba(12, 18, 26, 0.65)', 2.4);
                drawSeam(edge, 'rgba(104, 128, 144, 0.2)', 0.9);
              } else if (tile === 'stone' && nb === 'cobble') {
                bordersCobble = true;
                cobbleEdgeCount++;
                // Raised 3D limestone sidewalk curb lip + dark wet asphalt gutter shadow
                drawSeam(edge, 'rgba(8, 12, 18, 0.72)', 4.2);
                drawSeam(edge, 'rgba(222, 214, 194, 0.50)', 1.9);
                // Curbstone masonry joint tick at midpoint so curb reads as dressed stone blocks
                const jx =
                  edge === 'n' ? p.x + hw * 0.5 : edge === 'e' ? p.x + hw * 0.5 : edge === 's' ? p.x - hw * 0.5 : p.x - hw * 0.5;
                const jy =
                  edge === 'n' ? p.y - hh * 0.5 : edge === 'e' ? p.y + hh * 0.5 : edge === 's' ? p.y + hh * 0.5 : p.y - hh * 0.5;
                ctx.strokeStyle = 'rgba(22, 24, 28, 0.55)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(jx - 2, jy - 1);
                ctx.lineTo(jx + 2, jy + 1);
                ctx.stroke();
              } else if (tile === 'cobble' && nb === 'stone' && !isMainBoulevardTile(gx, gy)) {
                // Dark wet gutter edge beside neighborhood curbs
                drawSeam(edge, 'rgba(8, 12, 18, 0.36)', 2.2);
              }
            }

            // Cast-iron storm drain grates tucked right against cobblestone curbs
            if (tile === 'cobble') {
              const alongNS = (wTile === 'stone' || eTile === 'stone') && gy % 7 === 3;
              const alongEW = (nTile === 'stone' || sTile === 'stone') && gx % 7 === 3;
              if (alongNS && !alongEW) {
                const shift = wTile === 'stone' ? -0.32 : 0.32;
                drawStreetUtilityMetal(ctx, p.x + shift * hw, p.y - shift * hh, 'drain_ns');
              } else if (alongEW && !alongNS) {
                const shift = nTile === 'stone' ? -0.32 : 0.32;
                drawStreetUtilityMetal(ctx, p.x + shift * hw, p.y + shift * hh, 'drain_ew');
              }
            }

            const isOuterBoulevardSidewalk =
              tile === 'stone' &&
              ((gx === 244 || gx === 255) && gy >= 36 && gy <= 463 ||
                (gy === 244 || gy === 255) && gx >= 36 && gx <= 380);

            if (tile === 'stone' && (bordersCobble || isOuterBoulevardSidewalk)) {
              drawIsoDiamond(ctx, p.x, p.y);
              const slabShade = ((gx + gy) & 1) === 0 ? 0.11 : 0.06;
              ctx.fillStyle = cobbleEdgeCount >= 2 ? 'rgba(226, 214, 186, 0.14)' : `rgba(218, 208, 184, ${slabShade})`;
              ctx.fill();

              // Subtle staggered ashlar flagstone mortar courses matching 2:1 isometric axes
              ctx.strokeStyle = 'rgba(18, 22, 26, 0.22)';
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              if (((gx + gy) & 1) === 0) {
                ctx.moveTo(p.x - hw * 0.5, p.y - hh * 0.5);
                ctx.lineTo(p.x + hw * 0.5, p.y + hh * 0.5);
              } else {
                ctx.moveTo(p.x + hw * 0.5, p.y - hh * 0.5);
                ctx.lineTo(p.x - hw * 0.5, p.y + hh * 0.5);
              }
              ctx.stroke();

              // Engraved ribbed granite curb-ramp apron slab at street corners
              if (cobbleEdgeCount >= 2) {
                ctx.strokeStyle = 'rgba(228, 216, 188, 0.30)';
                ctx.lineWidth = 1.05;
                for (const t of [-0.26, 0, 0.26]) {
                  ctx.beginPath();
                  ctx.moveTo(p.x + t * hw - 6, p.y + t * hh + 3);
                  ctx.lineTo(p.x + t * hw + 6, p.y + t * hh - 3);
                  ctx.stroke();
                }
              }

              // Rhythmic woodcut Boulevard & Inner-Ring Greenery Belts (alternating hedges & flowerbeds)
              const clearPlaza = gx >= 234 && gx <= 265 && gy >= 234 && gy <= 265;
              const clearNSIntersections =
                Math.abs(gy - 111.5) > 9 &&
                Math.abs(gy - 176.5) > 6 &&
                Math.abs(gy - 322.5) > 6 &&
                Math.abs(gy - 387.5) > 9 &&
                gy > 44 &&
                gy < 454;
              const clearEWIntersections =
                Math.abs(gx - 111.5) > 9 &&
                Math.abs(gx - 214) > 7 &&
                gx > 44 &&
                gx < 346;

              if (!clearPlaza && !inCellarRoom) {
                const onGrandNSBelt =
                  (gx === 244 || gx === 255) &&
                  clearNSIntersections &&
                  (gy % 8 === 2 || gy % 8 === 5);
                const onGrandEWBelt =
                  (gy === 244 || gy === 255) &&
                  clearEWIntersections &&
                  (gx % 8 === 2 || gx % 8 === 5);
                const onRingPocketNS =
                  bordersCobble &&
                  (gx === 107 || gx === 116) &&
                  clearNSIntersections &&
                  gy % 9 === 4 &&
                  gy > 120 &&
                  gy < 378;
                const onRingPocketEW =
                  bordersCobble &&
                  (gy === 107 || gy === 116 || gy === 383 || gy === 392) &&
                  clearEWIntersections &&
                  gx % 9 === 4 &&
                  gx > 120 &&
                  gx < 342;
                const onCrossAvePocket =
                  bordersCobble &&
                  (gy === 173 || gy === 180 || gy === 319 || gy === 326) &&
                  Math.abs(gx - 249.5) > 10 &&
                  Math.abs(gx - 111.5) > 9 &&
                  gx > 120 &&
                  gx < 344 &&
                  gx % 10 === 5;

                if (onGrandNSBelt) {
                  const compact = gy % 8 === 5;
                  if (isBaking && !getIsoSprite(compact ? 'prop_pocket_flowerbed' : 'prop_greenery_strip')) {
                    tileArtReady = false;
                  }
                  drawSidewalkGreeneryBed(ctx, p.x, p.y, 'ns', gx, gy, 0, compact);
                } else if (onGrandEWBelt) {
                  const compact = gx % 8 === 5;
                  if (isBaking && !getIsoSprite(compact ? 'prop_pocket_flowerbed' : 'prop_greenery_strip')) {
                    tileArtReady = false;
                  }
                  drawSidewalkGreeneryBed(ctx, p.x, p.y, 'ew', gx, gy, 0, compact);
                } else if (onRingPocketNS) {
                  if (isBaking && !getIsoSprite('prop_pocket_flowerbed')) tileArtReady = false;
                  drawSidewalkGreeneryBed(ctx, p.x, p.y, 'ns', gx, gy, 0, true);
                } else if (onRingPocketEW || onCrossAvePocket) {
                  if (isBaking && !getIsoSprite('prop_pocket_flowerbed')) tileArtReady = false;
                  drawSidewalkGreeneryBed(ctx, p.x, p.y, 'ew', gx, gy, 0, true);
                }
              }
            }
          }

          // 3D Pier Pilings / Seawall Drop-off edges wherever solid ground borders harbor water
          if (tile === 'wood' || tile === 'stone' || tile === 'cobble') {
            const southIsWater = gy + 1 < wb.size && wb.getTile(gx, gy + 1) === 'water';
            const eastIsWater = gx + 1 < wb.size && wb.getTile(gx + 1, gy) === 'water';
            const dropH = tile === 'wood' ? 14 : 16;

            if (southIsWater) {
              // Left-bottom face (W -> S)
              ctx.fillStyle = tile === 'wood' ? '#241912' : '#1b222a';
              ctx.beginPath();
              ctx.moveTo(p.x - ISO_TILE_W * 0.5, p.y);
              ctx.lineTo(p.x, p.y + ISO_TILE_H * 0.5);
              ctx.lineTo(p.x, p.y + ISO_TILE_H * 0.5 + dropH);
              ctx.lineTo(p.x - ISO_TILE_W * 0.5, p.y + dropH);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = 'rgba(8, 10, 14, 0.72)';
              ctx.lineWidth = 1;
              ctx.stroke();
              // Waterline foam highlight
              ctx.strokeStyle = 'rgba(166, 206, 224, 0.24)';
              ctx.beginPath();
              ctx.moveTo(p.x - ISO_TILE_W * 0.46, p.y + dropH + 1);
              ctx.lineTo(p.x - 2, p.y + ISO_TILE_H * 0.5 + dropH + 1);
              ctx.stroke();
            }
            if (eastIsWater) {
              // Right-bottom face (S -> E)
              ctx.fillStyle = tile === 'wood' ? '#1c130d' : '#151b22';
              ctx.beginPath();
              ctx.moveTo(p.x, p.y + ISO_TILE_H * 0.5);
              ctx.lineTo(p.x + ISO_TILE_W * 0.5, p.y);
              ctx.lineTo(p.x + ISO_TILE_W * 0.5, p.y + dropH);
              ctx.lineTo(p.x, p.y + ISO_TILE_H * 0.5 + dropH);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = 'rgba(8, 10, 14, 0.72)';
              ctx.lineWidth = 1;
              ctx.stroke();
              // Waterline foam highlight
              ctx.strokeStyle = 'rgba(166, 206, 224, 0.2)';
              ctx.beginPath();
              ctx.moveTo(p.x + 2, p.y + ISO_TILE_H * 0.5 + dropH + 1);
              ctx.lineTo(p.x + ISO_TILE_W * 0.46, p.y + dropH + 1);
              ctx.stroke();
            }
          }

          // Organic, non-repeating CRPG surface micro-details (eliminates tile grid crosses)
          drawOrganicGroundDetails(ctx, tile, gx, gy, p.x, p.y, isBaking ? 0 : now, wb);
          return tileArtReady;
      };

      const chunkCache = terrainChunkCacheRef.current;
      if (chunkCache) {
        chunkCache.beginFrame(wb);
        const lod: TerrainChunkLod = z < 0.72 ? 'lo' : 'hi';
        const bakeBudget = { remaining: lod === 'lo' ? 14 : 6 };
        const maxChunkIdx = Math.ceil(wb.size / TERRAIN_CHUNK_TILES) - 1;
        const cMinX = Math.max(0, Math.floor(tileMinGx / TERRAIN_CHUNK_TILES));
        const cMaxX = Math.min(maxChunkIdx, Math.floor(tileMaxGx / TERRAIN_CHUNK_TILES));
        const cMinY = Math.max(0, Math.floor(tileMinGy / TERRAIN_CHUNK_TILES));
        const cMaxY = Math.min(maxChunkIdx, Math.floor(tileMaxGy / TERRAIN_CHUNK_TILES));
        const viewLeft = camCenterX - halfWWorld - 120;
        const viewRight = camCenterX + halfWWorld + 120;
        const viewTop = camCenterY - halfHWorld - 100;
        const viewBottom = camCenterY + halfHWorld + 100;

        for (let cy = cMinY; cy <= cMaxY; cy++) {
          for (let cx = cMinX; cx <= cMaxX; cx++) {
            const b = getTerrainChunkWorldBounds(cx, cy);
            if (
              b.worldMinX + b.worldW < viewLeft ||
              b.worldMinX > viewRight ||
              b.worldMinY + b.worldH < viewTop ||
              b.worldMinY > viewBottom
            ) {
              continue;
            }
            const chunk = chunkCache.getOrBake(cx, cy, lod, now, bakeBudget, (bCtx, cx0, cy0) => {
              let tileCount = 0;
              let incomplete = false;
              const waterTiles: WaterTileCoord[] = [];
              const endY = Math.min(wb.size, cy0 + TERRAIN_CHUNK_TILES);
              const endX = Math.min(wb.size, cx0 + TERRAIN_CHUNK_TILES);
              for (let gy = cy0; gy < endY; gy++) {
                for (let gx = cx0; gx < endX; gx++) {
                  if (wb.getTile(gx, gy) !== 'void') tileCount++;
                  if (!renderSingleTerrainTile(bCtx, gx, gy, true, waterTiles)) {
                    incomplete = true;
                  }
                }
              }
              return { tileCount, waterTiles, incomplete };
            });

            if (chunk) {
              ctx.drawImage(chunk.canvas, chunk.worldMinX, chunk.worldMinY, chunk.worldW, chunk.worldH);
              perfVisibleTiles += chunk.tileCount;
              perfWaterTiles += chunk.waterTiles.length;
              // Lightweight live wave crests drawn only on actual water tiles (0 work inland!)
              for (let wi = 0; wi < chunk.waterTiles.length; wi++) {
                const wt = chunk.waterTiles[wi];
                const wp = gridToIso(wt.gx + 0.5, wt.gy + 0.5);
                const h = tileHash(wt.gx, wt.gy, 37);
                if (h > 0.42) {
                  const drift = Math.sin(now * 0.0014 + wt.gx * 0.9 + wt.gy * 0.6) * 5;
                  const crestAlpha = 0.14 + Math.sin(now * 0.002 + wt.gx * 1.3 + wt.gy * 1.1) * 0.06;
                  ctx.strokeStyle = `rgba(176, 212, 232, ${crestAlpha.toFixed(3)})`;
                  ctx.lineWidth = 1.0;
                  ctx.beginPath();
                  ctx.moveTo(wp.x - 10 + drift, wp.y - 2 + (h - 0.7) * 10);
                  ctx.quadraticCurveTo(
                    wp.x + drift,
                    wp.y - 5 + (h - 0.7) * 10,
                    wp.x + 11 + drift,
                    wp.y - 1 + (h - 0.7) * 10
                  );
                  ctx.stroke();
                }
                if (h > 0.84) {
                  const glintA = Math.max(0, Math.sin(now * 0.0028 + wt.gx * 2.1 + wt.gy * 1.7)) * 0.2;
                  if (glintA > 0.03) {
                    ctx.fillStyle = `rgba(232, 206, 152, ${(glintA * atmo.lampIntensity).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.ellipse(wp.x, wp.y + 3, 5.5, 1.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              }
            } else {
              // Over per-frame bake budget: draw this newly revealed chunk directly for 1 frame
              const endY = Math.min(wb.size, cy * TERRAIN_CHUNK_TILES + TERRAIN_CHUNK_TILES);
              const endX = Math.min(wb.size, cx * TERRAIN_CHUNK_TILES + TERRAIN_CHUNK_TILES);
              for (let gy = cy * TERRAIN_CHUNK_TILES; gy < endY; gy++) {
                for (let gx = cx * TERRAIN_CHUNK_TILES; gx < endX; gx++) {
                  const t = wb.getTile(gx, gy);
                  if (t === 'void') continue;
                  const p = gridToIso(gx + 0.5, gy + 0.5);
                  const sx = (p.x - camCenterX) * z + viewW * 0.5;
                  const sy = (p.y - camCenterY) * z + viewH * 0.5;
                  if (sx < -120 || sx > viewW + 120 || sy < -100 || sy > viewH + 100) continue;
                  perfVisibleTiles++;
                  if (t === 'water') perfWaterTiles++;
                  renderSingleTerrainTile(ctx, gx, gy, false);
                }
              }
            }
          }
        }
      } else {
        for (let gy = tileMinGy; gy <= tileMaxGy; gy++) {
          for (let gx = tileMinGx; gx <= tileMaxGx; gx++) {
            const tile = wb.getTile(gx, gy);
            if (tile === 'void') continue;
            const p = gridToIso(gx + 0.5, gy + 0.5);
            const sx = (p.x - camCenterX) * z + viewW * 0.5;
            const sy = (p.y - camCenterY) * z + viewH * 0.5;
            if (sx < -120 || sx > viewW + 120 || sy < -100 || sy > viewH + 100) continue;
            perfVisibleTiles++;
            if (tile === 'water') perfWaterTiles++;
            renderSingleTerrainTile(ctx, gx, gy, false);
          }
        }
      }
      perfTerrainMs = performance.now() - perfTerrainStart;

      const perfMacroClutterStart = performance.now();
      // 3A-1. Multi-tile organic weathering washes (damp sheen, mossy ground, soot wear)
      drawMacroGroundPatches(ctx, camCenterX, camCenterY, viewW, viewH, z, wb);

      // 3A-1a. Non-blocking 1940s environmental storytelling ground clutter (newspapers, ropes, leaves, lanterns)
      drawGroundClutterProps(ctx, camCenterX, camCenterY, viewW, viewH, z, wb, now, atmo.lampIntensity);

      // 3A-1b. Distant fog-shrouded outskirt silhouettes & rim mist wisps
      drawOutskirtLandmarks(
        ctx,
        camCenterX,
        camCenterY,
        viewW,
        viewH,
        z,
        wb.size,
        now,
        horizonFogRgb,
        atmo.lampIntensity
      );
      perfMacroClutterMs = performance.now() - perfMacroClutterStart;

      // 3A-2. District Environmental Accent Framing (Harbor Mooring Ropes & Park Police Tape at World Offsets)
      {
        const harborRopePairs: Array<[GridPoint, GridPoint]> = [
          [localToWorldGrid('harbor', { x: 28.8, y: 16.5 }), localToWorldGrid('harbor', { x: 31.3, y: 16.0 })],
          [localToWorldGrid('harbor', { x: 28.8, y: 26.8 }), localToWorldGrid('harbor', { x: 31.3, y: 27.6 })],
        ];
        ctx.strokeStyle = 'rgba(198, 166, 112, 0.65)';
        ctx.lineWidth = 2;
        for (const [a, b] of harborRopePairs) {
          const pa = gridToIso(a.x, a.y);
          const sx = (pa.x - camCenterX) * z + viewW * 0.5;
          const sy = (pa.y - camCenterY) * z + viewH * 0.5;
          if (sx < -240 || sx > viewW + 240 || sy < -200 || sy > viewH + 200) continue;
          const pb = gridToIso(b.x, b.y);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y - 6);
          ctx.quadraticCurveTo((pa.x + pb.x) * 0.5, (pa.y + pb.y) * 0.5 + 6, pb.x, pb.y - 5);
          ctx.stroke();
          ctx.fillStyle = '#1e252e';
          ctx.beginPath();
          ctx.arc(pa.x, pa.y - 5, 4, 0, Math.PI * 2);
          ctx.arc(pb.x, pb.y - 5, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        const pC0 = localToWorldGrid('park', { x: 20.5, y: 18.5 });
        const pCenterIso = gridToIso(pC0.x + 2.5, pC0.y + 2.5);
        const psx = (pCenterIso.x - camCenterX) * z + viewW * 0.5;
        const psy = (pCenterIso.y - camCenterY) * z + viewH * 0.5;
        if (psx >= -300 && psx <= viewW + 300 && psy >= -240 && psy <= viewH + 240) {
          const corners = [
            gridToIso(pC0.x, pC0.y),
            gridToIso(pC0.x + 5.0, pC0.y),
            gridToIso(pC0.x + 5.0, pC0.y + 5.0),
            gridToIso(pC0.x, pC0.y + 5.0),
          ];
          ctx.save();
          ctx.strokeStyle = 'rgba(178, 66, 56, 0.72)';
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(corners[0].x, corners[0].y - 12);
          ctx.lineTo(corners[1].x, corners[1].y - 12);
          ctx.lineTo(corners[2].x, corners[2].y - 12);
          ctx.stroke();
          ctx.setLineDash([]);
          for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = '#252b34';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(corners[i].x, corners[i].y);
            ctx.lineTo(corners[i].x, corners[i].y - 15);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Spatial chunk bounds helper for 500x500 fast queries
      const spIdx = wb.spatialIndex;
      const cs = spIdx.chunkSize;
      const cpr = spIdx.chunksPerRow;
      const maxC = cpr - 1;
      const queryChunkRange = (pad: number) => ({
        cx0: Math.max(0, Math.floor((tileMinGx - pad) / cs)),
        cx1: Math.min(maxC, Math.floor((tileMaxGx + pad) / cs)),
        cy0: Math.max(0, Math.floor((tileMinGy - pad) / cs)),
        cy1: Math.min(maxC, Math.floor((tileMaxGy + pad) / cs)),
      });

      // Chunk-culled visible lights gathered early so puddles, shadows & nocturnal mask share the exact light sources
      const visibleLights = scratch.visibleLights;
      visibleLights.length = 0;
      {
        const lightRange = queryChunkRange(10);
        const seenLights = scratch.seenLights;
        seenLights.clear();
        for (let cy = lightRange.cy0; cy <= lightRange.cy1; cy++) {
          for (let cx = lightRange.cx0; cx <= lightRange.cx1; cx++) {
            const bucket = spIdx.lightChunks[cy * cpr + cx];
            for (const light of bucket) {
              if (seenLights.has(light)) continue;
              seenLights.add(light);
              visibleLights.push(light);
            }
          }
        }
      }

      // 3B. Ground puddles: pre-baked rainwater basin stamps + GPU GLSL shimmer ripples
      const perfPuddlesStart = performance.now();
      const pixiPuddles = scratch.pixiPuddles;
      pixiPuddles.length = 0;
      const puddleBasinStamp = getPuddleBasinStamp();
      const puddleSheenStamp = getPuddleSheenStamp();
      {
        const pRange = queryChunkRange(2);
        const seenPuddles = scratch.seenPuddles;
        seenPuddles.clear();
        for (let cy = pRange.cy0; cy <= pRange.cy1; cy++) {
          for (let cx = pRange.cx0; cx <= pRange.cx1; cx++) {
            const bucket = spIdx.puddleChunks[cy * cpr + cx];
            for (const prop of bucket) {
              if (seenPuddles.has(prop.id)) continue;
              seenPuddles.add(prop.id);
              const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
              const sx = (p.x - camCenterX) * z + viewW * 0.5;
              const sy = (p.y - camCenterY) * z + viewH * 0.5;
              if (sx < -120 || sx > viewW + 120 || sy < -100 || sy > viewH + 100) continue;
              perfVisiblePuddles++;
              const shim = 0.8 + Math.sin(now * 0.0032 + prop.gx * 1.7) * 0.2;

              // Find strongest real illumination landing on this puddle (player lantern or nearest static lamp)
              let bestReflect = 0;
              let reflectDx = 0;
              let reflectDy = 0;
              const pPlayerIso = gridToIso(sim.px + 0.5, sim.py + 0.5);
              const dPlayer = Math.hypot(pPlayerIso.x - p.x, pPlayerIso.y - p.y);
              if (dPlayer < 165) {
                const f = 1 - dPlayer / 165;
                bestReflect = f * f * 0.65;
                reflectDx = pPlayerIso.x - p.x;
                reflectDy = pPlayerIso.y - p.y;
              }
              if (atmo.lampIntensity > 0.12) {
                for (const light of visibleLights) {
                  const lIso = gridToIso(light.gx, light.gy);
                  const d = Math.hypot(lIso.x - p.x, lIso.y - p.y);
                  const reach = light.radius * 0.92;
                  if (d < reach) {
                    const f = 1 - d / reach;
                    const strength = f * f * light.intensity * atmo.lampIntensity;
                    if (strength > bestReflect) {
                      bestReflect = strength;
                      reflectDx = lIso.x - p.x;
                      reflectDy = lIso.y - p.y;
                    }
                  }
                }
              }

              // Pre-baked dark slate rainwater basin stamp (eliminates per-frame createRadialGradient)
              if (puddleBasinStamp) {
                ctx.drawImage(puddleBasinStamp, p.x - 44, p.y - 22);
              } else {
                ctx.fillStyle = 'rgba(14, 24, 38, 0.62)';
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, 27, 11.5, -0.06, 0, Math.PI * 2);
                ctx.fill();
              }

              // Soft feathered specular sheen strictly biased toward the actual nearest lamp/lantern
              if (bestReflect > 0.08 && puddleSheenStamp) {
                const distLen = Math.max(1, Math.hypot(reflectDx, reflectDy));
                const ox = (reflectDx / distLen) * Math.min(8, distLen * 0.12);
                const oy = (reflectDy / distLen) * Math.min(3.5, distLen * 0.06);
                ctx.save();
                ctx.globalAlpha = Math.min(0.24, bestReflect * 0.28) * shim;
                ctx.drawImage(puddleSheenStamp, p.x + ox - 20, p.y + oy - 10);
                ctx.restore();
              }

              if (usePixiAtmo) {
                pixiPuddles.push({
                  sx,
                  sy,
                  rx: 27 * z,
                  ry: 12 * z,
                  alpha: Math.min(0.55, 0.22 + bestReflect * 0.45),
                });
              } else if (!reducedMotion && atmo.rainIntensity > 0.14) {
                // Expanding concentric raindrop ripple ring (Canvas 2D fallback)
                const rT = ((now * 0.00095 + prop.gx * 0.41 + prop.gy * 0.29) % 1 + 1) % 1;
                ctx.strokeStyle = `rgba(202, 224, 240, ${((1 - rT) * 0.26 * atmo.rainIntensity).toFixed(3)})`;
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                ctx.ellipse(p.x - 3, p.y + 1, 3 + rT * 13, 1.3 + rT * 5.2, 0, 0, Math.PI * 2);
                ctx.stroke();
              }

              // Subtle wet stone shoreline edge
              ctx.strokeStyle =
                bestReflect > 0.12
                  ? `rgba(182, 166, 134, ${(Math.min(0.18, bestReflect * 0.2) * shim).toFixed(3)})`
                  : 'rgba(116, 138, 160, 0.16)';
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.ellipse(p.x, p.y, 27, 11.5, -0.06, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
      }
      perfPuddlesMs = performance.now() - perfPuddlesStart;
      const perfEntitiesStart = performance.now();

      // 3C-COMBAT. In-place tactical grid highlights, mechanism tile FX & patrol alert cones
      if (!liveCombat) {
        for (const off of PATROL_OFFICERS) {
          if (resPolice?.has(off.id)) continue;
          const pm = pMotionMap.get(off.id);
          if (!pm) continue;
          const oIso = gridToIso(pm.gx + 0.5, pm.gy + 0.5);
          const osx = (oIso.x - camCenterX) * z + viewW * 0.5;
          const osy = (oIso.y - camCenterY) * z + viewH * 0.5;
          if (osx < -260 || osx > viewW + 260 || osy < -220 || osy > viewH + 220) continue;
          const pulse = 0.8 + Math.sin(now * 0.005 + pm.gx) * 0.2;
          const isElite = off.tier === 'elite';
          // Subtle crimson-brass lantern alert perimeter on wet cobblestones (double-dashed for elites)
          ctx.save();
          if (isElite) {
            ctx.strokeStyle = `rgba(196, 62, 52, ${(0.52 * pulse).toFixed(2)})`;
            ctx.lineWidth = 1.85;
            ctx.setLineDash([7, 4]);
            ctx.beginPath();
            ctx.ellipse(oIso.x, oIso.y, off.detectRadius * 36, off.detectRadius * 18, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = `rgba(218, 174, 86, ${(0.38 * pulse).toFixed(2)})`;
            ctx.lineWidth = 1.1;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.ellipse(
              oIso.x,
              oIso.y,
              off.detectRadius * 36 + 5,
              off.detectRadius * 18 + 2.5,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          } else {
            ctx.strokeStyle = `rgba(196, 86, 70, ${(0.34 * pulse).toFixed(2)})`;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.ellipse(oIso.x, oIso.y, off.detectRadius * 36, off.detectRadius * 18, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.restore();
        }
        // Diegetic overworld Physical Chaos floor decals (subtle woodcut stains, zero UI clutter!)
        const overworldFloors = latestRef.current.chaosFloorTiles;
        if (overworldFloors && overworldFloors.length > 0) {
          for (const ft of overworldFloors) {
            const ep = gridToIso(ft.gx + 0.5, ft.gy + 0.5);
            drawChaosFloorTileOverlay(ctx, ep.x, ep.y, ft.kind, ft.strength === 'enhanced', now);
          }
        }
      } else {
        // Draw enemy melee danger zones (under player tactical range diamonds for clean legibility)
        const hoveredEnemyId = latestRef.current.hoveredCombatEnemyId;
        const dangerPulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
        const dangerMap = new Map<string, { x: number; y: number; focused: boolean; onPlayer: boolean }>();
        for (const eu of liveCombat.enemies) {
          if (eu.defeated || eu.drowsyTurns > 0 || eu.stunnedTurns > 0 || eu.distractedTarget) continue;
          const isFocused = eu.id === hoveredEnemyId || (!hoveredEnemyId && eu.id === liveCombat.selectedEnemyId);
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              if (dx === 0 && dy === 0) continue;
              const tx = eu.gx + dx;
              const ty = eu.gy + dy;
              if (!walkable.isWalkable(tx, ty)) continue;
              const key = `${tx},${ty}`;
              const existing = dangerMap.get(key);
              const onPlayer = tx === liveCombat.player.gx && ty === liveCombat.player.gy;
              dangerMap.set(key, {
                x: tx,
                y: ty,
                focused: Boolean(existing?.focused || isFocused),
                onPlayer: Boolean(existing?.onPlayer || onPlayer),
              });
            }
          }
        }
        dangerMap.forEach((cell) => {
          const dp = gridToIso(cell.x + 0.5, cell.y + 0.5);
          drawIsoDiamond(ctx, dp.x, dp.y, ISO_TILE_W - 6, ISO_TILE_H - 3);
          const fillAlpha = cell.onPlayer
            ? 0.28 + dangerPulse * 0.14
            : cell.focused
            ? 0.17 + dangerPulse * 0.06
            : 0.11;
          ctx.fillStyle = `rgba(196, 58, 48, ${fillAlpha.toFixed(3)})`;
          ctx.fill();
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = cell.onPlayer
            ? `rgba(245, 118, 102, ${(0.72 + dangerPulse * 0.22).toFixed(2)})`
            : cell.focused
            ? 'rgba(224, 96, 82, 0.72)'
            : 'rgba(190, 74, 64, 0.42)';
          ctx.lineWidth = cell.onPlayer ? 1.7 : 1.05;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        });

        // Draw crisp in-place tactical grid diamonds directly on the original map floor!
        const tTiles = computeTargetTiles(liveCombat, walkable);
        const modeFill =
          liveCombat.actionMode === 'move'
            ? 'rgba(72, 118, 152, 0.26)'
            : liveCombat.actionMode === 'offer_drink'
            ? 'rgba(116, 178, 86, 0.34)'
            : liveCombat.actionMode === 'distraction'
            ? 'rgba(218, 172, 82, 0.28)'
            : liveCombat.actionMode === 'tripwire'
            ? 'rgba(202, 108, 62, 0.28)'
            : liveCombat.actionMode === 'sabotage'
            ? 'rgba(218, 128, 52, 0.34)'
            : 'rgba(182, 58, 52, 0.34)';
        const modeStroke =
          liveCombat.actionMode === 'move'
            ? 'rgba(136, 190, 224, 0.72)'
            : liveCombat.actionMode === 'offer_drink'
            ? 'rgba(168, 224, 128, 0.88)'
            : liveCombat.actionMode === 'distraction'
            ? 'rgba(236, 198, 108, 0.82)'
            : liveCombat.actionMode === 'tripwire'
            ? 'rgba(228, 146, 88, 0.82)'
            : liveCombat.actionMode === 'sabotage'
            ? 'rgba(244, 180, 92, 0.92)'
            : 'rgba(228, 102, 92, 0.88)';
        for (const tt of tTiles) {
          const tp = gridToIso(tt.x + 0.5, tt.y + 0.5);
          drawIsoDiamond(ctx, tp.x, tp.y, ISO_TILE_W - 4, ISO_TILE_H - 2);
          ctx.fillStyle = modeFill;
          ctx.fill();
          ctx.strokeStyle = modeStroke;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        // Highlight current combatant tiles (player & enemy)
        const plp = gridToIso(liveCombat.player.gx + 0.5, liveCombat.player.gy + 0.5);
        drawIsoDiamond(ctx, plp.x, plp.y, ISO_TILE_W - 4, ISO_TILE_H - 2);
        ctx.strokeStyle = 'rgba(128, 206, 166, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
        for (const eu of liveCombat.enemies) {
          if (eu.defeated) continue;
          const isSelectedTarget = eu.id === liveCombat.selectedEnemyId;
          const isHoveredTarget = eu.id === hoveredEnemyId;
          const enp = gridToIso(eu.gx + 0.5, eu.gy + 0.5);
          drawIsoDiamond(ctx, enp.x, enp.y, ISO_TILE_W - 4, ISO_TILE_H - 2);
          ctx.strokeStyle = isSelectedTarget || isHoveredTarget
            ? 'rgba(242, 198, 96, 0.96)'
            : 'rgba(204, 88, 74, 0.72)';
          ctx.lineWidth = isSelectedTarget || isHoveredTarget ? 2.4 : 1.5;
          ctx.stroke();
          if (isSelectedTarget || isHoveredTarget) {
            drawIsoDiamond(ctx, enp.x, enp.y, ISO_TILE_W - 10, ISO_TILE_H - 5);
            ctx.strokeStyle = 'rgba(218, 92, 78, 0.9)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          // Draw curved dashed intent trajectory & target crosshair toward enemy.intentTile
          if (eu.intentTile && (eu.intentTile.x !== eu.gx || eu.intentTile.y !== eu.gy)) {
            const tp = gridToIso(eu.intentTile.x + 0.5, eu.intentTile.y + 0.5);
            const isDistracted = Boolean(eu.distractedTarget);
            const emphasized = isHoveredTarget || (!hoveredEnemyId && isSelectedTarget);
            const midX = (enp.x + tp.x) * 0.5;
            const midY = (enp.y + tp.y) * 0.5 - (emphasized ? 20 : 14);
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.lineDashOffset = -(now * 0.025);
            ctx.strokeStyle = isDistracted
              ? `rgba(232, 190, 92, ${emphasized ? 0.86 : 0.46})`
              : `rgba(226, 86, 72, ${emphasized ? 0.86 : 0.42})`;
            ctx.lineWidth = emphasized ? 2.0 : 1.2;
            ctx.beginPath();
            ctx.moveTo(enp.x, enp.y - 6);
            ctx.quadraticCurveTo(midX, midY, tp.x, tp.y - 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Pulsing intent target ring / crosshair diamond
            const ringScale = 0.85 + dangerPulse * 0.25;
            ctx.strokeStyle = isDistracted
              ? `rgba(240, 200, 102, ${emphasized ? 0.9 : 0.5})`
              : `rgba(238, 96, 82, ${emphasized ? 0.92 : 0.52})`;
            ctx.lineWidth = emphasized ? 1.8 : 1.1;
            ctx.beginPath();
            ctx.ellipse(tp.x, tp.y, 12 * ringScale, 6 * ringScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw active mechanism floor effects: woodcut smoke cloud, bubbling poison spill, staked brass tripwire, tossed coin ripple
        for (const ef of liveCombat.tileEffects) {
          const ep = gridToIso(ef.gx + 0.5, ef.gy + 0.5);
          if (ef.kind === 'smoke') {
            const smokePuff = 0.88 + Math.sin(now * 0.004) * 0.12;
            const sg = ctx.createRadialGradient(ep.x, ep.y - 6, 4, ep.x, ep.y - 4, 52 * smokePuff);
            sg.addColorStop(0, 'rgba(220, 224, 226, 0.56)');
            sg.addColorStop(0.6, 'rgba(116, 126, 136, 0.34)');
            sg.addColorStop(1, 'rgba(54, 60, 68, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.ellipse(ep.x, ep.y - 6, 52 * smokePuff, 26 * smokePuff, 0, 0, Math.PI * 2);
            ctx.fill();
            // Layered ink-outlined drifting smoke curls
            for (let i = 0; i < 4; i++) {
              const ang = now * 0.0014 + (i * Math.PI) / 2;
              const sx = ep.x + Math.cos(ang) * 20;
              const sy = ep.y - 8 + Math.sin(ang) * 9;
              ctx.save();
              ctx.globalAlpha = 0.34;
              ctx.fillStyle = i % 2 === 0 ? '#e0dcd0' : '#9ca7b0';
              ctx.beginPath();
              ctx.arc(sx, sy, 13 * smokePuff, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(25,23,20,0.38)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(sx, sy, 13 * smokePuff, Math.PI * 0.15, Math.PI * 0.88);
              ctx.stroke();
              ctx.restore();
            }
          } else if (ef.kind === 'poison_spill') {
            const pg = ctx.createRadialGradient(ep.x, ep.y, 2, ep.x, ep.y, 28);
            pg.addColorStop(0, 'rgba(142, 198, 74, 0.58)');
            pg.addColorStop(0.7, 'rgba(84, 136, 42, 0.3)');
            pg.addColorStop(1, 'rgba(42, 78, 26, 0)');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.ellipse(ep.x, ep.y, 28, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 3; i++) {
              const cyc = ((now * 0.0016 + i * 0.33) % 1);
              const bx = ep.x + Math.sin(i * 2.4 + 0.5) * 14;
              const by = ep.y - cyc * 9 + Math.cos(i * 1.9) * 4;
              ctx.save();
              ctx.globalAlpha = (1 - cyc) * 0.8;
              ctx.fillStyle = '#b4e67a';
              ctx.strokeStyle = '#191714';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.arc(bx, by, 2.2 + cyc * 1.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          } else if (ef.kind === 'tripwire') {
            const glint = 0.65 + Math.sin(now * 0.008) * 0.35;
            ctx.save();
            // Twin brass stakes anchored at edges of the isometric tile
            ctx.fillStyle = '#c59b45';
            ctx.strokeStyle = '#191714';
            ctx.lineWidth = 1.2;
            ctx.fillRect(ep.x - 24, ep.y - 8, 4.5, 9);
            ctx.strokeRect(ep.x - 24, ep.y - 8, 4.5, 9);
            ctx.fillRect(ep.x + 19.5, ep.y - 4, 4.5, 9);
            ctx.strokeRect(ep.x + 19.5, ep.y - 4, 4.5, 9);
            // Taut copper filament with pulsing specular highlight
            ctx.strokeStyle = `rgba(242, 208, 121, ${glint.toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ep.x - 21, ep.y - 3);
            ctx.lineTo(ep.x + 21, ep.y + 1);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(202, 108, 62, 0.55)';
            ctx.lineWidth = 1.1;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(ep.x - 16, ep.y + 6);
            ctx.lineTo(ep.x + 16, ep.y - 6);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          } else if (ef.kind === 'distraction') {
            const rWave = (now * 0.0022) % 1;
            const rWave2 = (now * 0.0022 + 0.5) % 1;
            ctx.save();
            // Gleaming tossed brass coin on cobblestones
            ctx.fillStyle = '#e6be5e';
            ctx.strokeStyle = '#191714';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(ep.x, ep.y, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Dual concentric lure ripples
            ctx.strokeStyle = `rgba(238, 196, 102, ${(1 - rWave) * 0.85})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(ep.x, ep.y, 8 + rWave * 28, 4 + rWave * 14, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(241, 231, 210, ${(1 - rWave2) * 0.55})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(ep.x, ep.y, 6 + rWave2 * 22, 3 + rWave2 * 11, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else if (
            ef.kind === 'oil_slick' ||
            ef.kind === 'broken_glass' ||
            ef.kind === 'gloom_steam' ||
            ef.kind === 'acid_ink'
          ) {
            drawChaosFloorTileOverlay(ctx, ep.x, ep.y, ef.kind, ef.strength === 'enhanced', now);
          }
        }

        // Combat hover preview: dashed A* path + landing danger warning / skill-range arcs
        if (liveCombat.phase === 'player' && liveCombat.player.ap > 0 && sim.hoverTile) {
          const hx = Math.round(sim.hoverTile.x);
          const hy = Math.round(sim.hoverTile.y);
          const isValidHover = tTiles.some((t) => t.x === hx && t.y === hy);
          if (isValidHover) {
            const hp = gridToIso(hx + 0.5, hy + 0.5);
            const hPulse = 0.5 + 0.5 * Math.sin(now * 0.0085);

            const drawPreviewTag = (
              cx: number,
              cy: number,
              label: string,
              borderColor: string,
              textColor: string
            ) => {
              ctx.save();
              ctx.font = '700 11px "Noto Serif SC", "Songti SC", serif';
              const tw = ctx.measureText(label).width;
              const padX = 8;
              const bw = tw + padX * 2;
              const bh = 20;
              const bx = cx - bw * 0.5;
              const by = cy - bh;
              ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
              ctx.shadowBlur = 5;
              ctx.shadowOffsetY = 2;
              ctx.fillStyle = 'rgba(18, 15, 13, 0.92)';
              ctx.fillRect(bx, by, bw, bh);
              ctx.shadowBlur = 0;
              ctx.shadowOffsetY = 0;
              ctx.strokeStyle = borderColor;
              ctx.lineWidth = 1.25;
              ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
              ctx.fillStyle = textColor;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, cx, by + bh * 0.5 + 0.5);
              ctx.restore();
            };

            if (liveCombat.actionMode === 'move') {
              const landDanger = dangerMap.get(`${hx},${hy}`);
              const isDanger = Boolean(landDanger);
              const strokeCol = isDanger
                ? `rgba(244, 112, 98, ${(0.84 + hPulse * 0.16).toFixed(2)})`
                : `rgba(146, 214, 240, ${(0.8 + hPulse * 0.16).toFixed(2)})`;
              const fillCol = isDanger
                ? `rgba(208, 58, 48, ${(0.24 + hPulse * 0.12).toFixed(2)})`
                : `rgba(92, 168, 206, ${(0.18 + hPulse * 0.08).toFixed(2)})`;
              const pathPts = findAStarPath(
                walkable,
                { x: liveCombat.player.gx, y: liveCombat.player.gy },
                { x: hx, y: hy },
                400
              );
              const waypoints: GridPoint[] =
                pathPts.length > 0
                  ? [{ x: liveCombat.player.gx, y: liveCombat.player.gy }, ...pathPts]
                  : [
                      { x: liveCombat.player.gx, y: liveCombat.player.gy },
                      { x: hx, y: hy },
                    ];

              // Animated dashed movement path & stepping waypoint dots
              ctx.save();
              ctx.beginPath();
              waypoints.forEach((wp, idx) => {
                const wpi = gridToIso(wp.x + 0.5, wp.y + 0.5);
                if (idx === 0) ctx.moveTo(wpi.x, wpi.y);
                else ctx.lineTo(wpi.x, wpi.y);
              });
              ctx.strokeStyle = 'rgba(12, 10, 8, 0.55)';
              ctx.lineWidth = 4.2;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.stroke();

              ctx.setLineDash([6, 5]);
              ctx.lineDashOffset = -(now * 0.028);
              ctx.strokeStyle = strokeCol;
              ctx.lineWidth = 2.2;
              ctx.stroke();
              ctx.setLineDash([]);

              for (let i = 1; i < waypoints.length - 1; i++) {
                const wpi = gridToIso(waypoints[i].x + 0.5, waypoints[i].y + 0.5);
                ctx.fillStyle = strokeCol;
                ctx.beginPath();
                ctx.arc(wpi.x, wpi.y, 2.8, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();

              // Emphasized double landing diamond
              drawIsoDiamond(ctx, hp.x, hp.y, ISO_TILE_W - 4, ISO_TILE_H - 2);
              ctx.fillStyle = fillCol;
              ctx.fill();
              ctx.strokeStyle = strokeCol;
              ctx.lineWidth = isDanger ? 2.2 : 1.9;
              ctx.stroke();
              drawIsoDiamond(ctx, hp.x, hp.y, ISO_TILE_W - 14, ISO_TILE_H - 7);
              ctx.strokeStyle = isDanger
                ? 'rgba(252, 168, 152, 0.85)'
                : 'rgba(218, 240, 250, 0.72)';
              ctx.lineWidth = 1.1;
              ctx.stroke();

              drawPreviewTag(
                hp.x,
                hp.y - 20,
                isDanger ? '⚠ 危险落点' : '安全落点',
                isDanger ? 'rgba(244, 112, 98, 0.95)' : 'rgba(136, 198, 228, 0.88)',
                isDanger ? '#ffcec6' : '#dff3fc'
              );
            } else if (liveCombat.actionMode === 'distraction') {
              const luredEnemies = liveCombat.enemies.filter(
                (eu) =>
                  !eu.defeated &&
                  (Math.max(Math.abs(eu.gx - hx), Math.abs(eu.gy - hy)) <= 6 ||
                    eu.id === liveCombat.selectedEnemyId)
              );
              const midX = (plp.x + hp.x) * 0.5;
              const midY = (plp.y + hp.y) * 0.5 - 28;
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.lineDashOffset = -(now * 0.03);
              ctx.strokeStyle = 'rgba(240, 198, 102, 0.92)';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(plp.x, plp.y - 8);
              ctx.quadraticCurveTo(midX, midY, hp.x, hp.y);
              ctx.stroke();

              // Soft pulsing coin lure ring at landing tile
              const rScale = 0.88 + hPulse * 0.2;
              ctx.strokeStyle = 'rgba(240, 198, 102, 0.72)';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.ellipse(hp.x, hp.y, 26 * rScale, 13 * rScale, 0, 0, Math.PI * 2);
              ctx.stroke();

              // Preview links to enemies that will be lured
              ctx.lineWidth = 1.25;
              for (const eu of luredEnemies) {
                const ep = gridToIso(eu.gx + 0.5, eu.gy + 0.5);
                ctx.strokeStyle = 'rgba(240, 198, 102, 0.62)';
                ctx.beginPath();
                ctx.moveTo(hp.x, hp.y);
                ctx.lineTo(ep.x, ep.y - 4);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.strokeStyle = 'rgba(244, 206, 114, 0.92)';
                ctx.beginPath();
                ctx.ellipse(ep.x, ep.y, 20, 10, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([5, 4]);
              }
              ctx.setLineDash([]);
              ctx.restore();

              drawIsoDiamond(ctx, hp.x, hp.y, ISO_TILE_W - 6, ISO_TILE_H - 3);
              ctx.fillStyle = 'rgba(226, 180, 82, 0.22)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(246, 208, 116, 0.92)';
              ctx.lineWidth = 2.0;
              ctx.stroke();

              drawPreviewTag(
                hp.x,
                hp.y - 22,
                luredEnemies.length > 0 ? `引开 ×${luredEnemies.length}` : '空投声响',
                'rgba(238, 194, 96, 0.92)',
                '#fde8b2'
              );
            } else if (liveCombat.actionMode === 'strike') {
              const unitAtHover = liveCombat.enemies.find(
                (eu) => !eu.defeated && eu.gx === hx && eu.gy === hy
              );
              const isWeakpoint = Boolean(
                unitAtHover &&
                  (unitAtHover.drowsyTurns > 0 ||
                    unitAtHover.stunnedTurns > 0 ||
                    unitAtHover.poisonedTurns > 0 ||
                    unitAtHover.coughingTurns > 0 ||
                    Boolean(unitAtHover.distractedTarget))
              );
              const strokeCol = isWeakpoint
                ? 'rgba(248, 208, 96, 0.96)'
                : 'rgba(238, 102, 88, 0.92)';
              const midX = (plp.x + hp.x) * 0.5;
              const midY = (plp.y + hp.y) * 0.5 - 16;
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.lineDashOffset = -(now * 0.032);
              ctx.strokeStyle = strokeCol;
              ctx.lineWidth = isWeakpoint ? 2.4 : 2.0;
              ctx.beginPath();
              ctx.moveTo(plp.x, plp.y - 8);
              ctx.quadraticCurveTo(midX, midY, hp.x, hp.y - 4);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              drawIsoDiamond(ctx, hp.x, hp.y, ISO_TILE_W - 4, ISO_TILE_H - 2);
              ctx.fillStyle = isWeakpoint
                ? `rgba(244, 196, 78, ${(0.22 + hPulse * 0.12).toFixed(2)})`
                : 'rgba(210, 68, 56, 0.24)';
              ctx.fill();
              ctx.strokeStyle = strokeCol;
              ctx.lineWidth = isWeakpoint ? 2.5 : 2.0;
              ctx.stroke();

              if (unitAtHover) {
                drawPreviewTag(
                  hp.x,
                  hp.y - 44,
                  isWeakpoint ? '×2 破绽重击' : '强光近击',
                  isWeakpoint ? 'rgba(248, 208, 96, 0.96)' : 'rgba(236, 102, 88, 0.92)',
                  isWeakpoint ? '#fff0bd' : '#ffd2cc'
                );
              }
            } else {
              // tripwire | sabotage | offer_drink
              const modeCfg =
                liveCombat.actionMode === 'tripwire'
                  ? {
                      stroke: 'rgba(234, 152, 92, 0.92)',
                      fill: 'rgba(208, 114, 62, 0.22)',
                      text: '#ffe0c4',
                      label: '布设绊索',
                    }
                  : liveCombat.actionMode === 'sabotage'
                  ? {
                      stroke: 'rgba(246, 186, 94, 0.94)',
                      fill: 'rgba(222, 134, 54, 0.24)',
                      text: '#ffebc0',
                      label: '破坏地形',
                    }
                  : {
                      stroke: 'rgba(170, 228, 128, 0.94)',
                      fill: 'rgba(116, 178, 86, 0.24)',
                      text: '#e0f8cc',
                      label: '请喝特饮',
                    };
              const midX = (plp.x + hp.x) * 0.5;
              const midY = (plp.y + hp.y) * 0.5 - 22;
              ctx.save();
              ctx.setLineDash([5, 4]);
              ctx.lineDashOffset = -(now * 0.028);
              ctx.strokeStyle = modeCfg.stroke;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(plp.x, plp.y - 8);
              ctx.quadraticCurveTo(midX, midY, hp.x, hp.y);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              drawIsoDiamond(ctx, hp.x, hp.y, ISO_TILE_W - 6, ISO_TILE_H - 3);
              ctx.fillStyle = modeCfg.fill;
              ctx.fill();
              ctx.strokeStyle = modeCfg.stroke;
              ctx.lineWidth = 2.0;
              ctx.stroke();

              drawPreviewTag(
                hp.x,
                hp.y - 22,
                modeCfg.label,
                modeCfg.stroke,
                modeCfg.text
              );
            }
          }
        }
      }

      // 3C. Hover walkable tile highlight (exploration only; combat uses tactical preview above)
      if (
        !liveCombat &&
        sim.hoverTile &&
        !sim.hoverEntityId &&
        !sim.hoverBenchId &&
        !sim.hoverGateId &&
        !sim.hoverSignpostId &&
        !sim.hoverTramId
      ) {
        const hx = Math.round(sim.hoverTile.x);
        const hy = Math.round(sim.hoverTile.y);
        if (walkable.isWalkable(hx, hy)) {
          const p = gridToIso(hx + 0.5, hy + 0.5);
          drawIsoDiamond(ctx, p.x, p.y, ISO_TILE_W - 6, ISO_TILE_H - 3);
          ctx.fillStyle = 'rgba(212, 163, 89, 0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(212, 163, 89, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 3D. A* Path Breadcrumb Trail & Click Ripples
      if (sim.path.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 176, 98, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(playerIso.x, playerIso.y);
        for (const wp of sim.path) {
          const wpIso = gridToIso(wp.x + 0.5, wp.y + 0.5);
          ctx.lineTo(wpIso.x, wpIso.y);
        }
        ctx.stroke();
        const dest = sim.path[sim.path.length - 1];
        const destIso = gridToIso(dest.x + 0.5, dest.y + 0.5);
        ctx.setLineDash([]);
        ctx.strokeStyle = '#e6b25c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(destIso.x, destIso.y, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      sim.ripples = sim.ripples.filter((r) => now - r.bornAt < 650);
      for (const r of sim.ripples) {
        const t = (now - r.bornAt) / 650;
        const rp = gridToIso(r.gx + 0.5, r.gy + 0.5);
        ctx.strokeStyle = `rgba(226, 178, 98, ${(1 - t) * 0.85})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, 6 + t * 24, 3 + t * 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Subtle heel-strike footstep water/mist ripples on wet cobblestone
      sim.stepRipples = sim.stepRipples.filter((r) => now - r.bornAt < 420);
      for (const sr of sim.stepRipples) {
        const t = (now - sr.bornAt) / 420;
        const sp = gridToIso(sr.gx + 0.5, sr.gy + 0.5);
        const alpha = (1 - t) * (sr.isPlayer ? 0.36 : 0.22);
        ctx.strokeStyle = sr.isPlayer
          ? `rgba(222, 198, 152, ${alpha.toFixed(3)})`
          : `rgba(182, 200, 214, ${alpha.toFixed(3)})`;
        ctx.lineWidth = sr.isPlayer ? 1.15 : 0.9;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 2, 4 + t * 14, 2 + t * 6.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3E. Two-Pass Ground-Plane Cast Shadows + Y-Sort Upright Depth Occlusion Pass
      const renderQueue = scratch.renderQueue;
      const visibleProps = scratch.visibleProps;
      const visibleGates = scratch.visibleGates;
      const visibleEntities = scratch.visibleEntities;
      const visibleSignposts = scratch.visibleSignposts;
      const visibleTrams = scratch.visibleTrams;
      renderQueue.length = 0;
      visibleProps.length = 0;
      visibleGates.length = 0;
      visibleEntities.length = 0;
      visibleSignposts.length = 0;
      visibleTrams.length = 0;

      const propRange = queryChunkRange(8);
      const seenProps = scratch.seenProps;
      seenProps.clear();
      for (let cy = propRange.cy0; cy <= propRange.cy1; cy++) {
        for (let cx = propRange.cx0; cx <= propRange.cx1; cx++) {
          const bucket = spIdx.propChunks[cy * cpr + cx];
          for (const prop of bucket) {
            if (seenProps.has(prop.id)) continue;
            seenProps.add(prop.id);
            const w = prop.w ?? 1;
            const d = prop.d ?? 1;
            const anchorIso = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
            const sx = (anchorIso.x - camCenterX) * z + viewW * 0.5;
            const sy = (anchorIso.y - camCenterY) * z + viewH * 0.5;
            if (sx < -420 || sx > viewW + 420 || sy < -380 || sy > viewH + 460) continue;

            visibleProps.push(prop);
            const depth = prop.gx + w * 0.5 + prop.gy + d * 0.5;
            const occ = getPropOcclusionBounds(prop);
            renderQueue.push({
              depth,
              x0: occ.x0,
              y0: occ.y0,
              x1: occ.x1,
              y1: occ.y1,
              draw: (c, t) => drawProp(c, prop, t, atmo.lampIntensity, atmo.rainIntensity),
            });
          }
        }
      }

      // Chunk-culled directional city signposts
      const spRange = queryChunkRange(4);
      const seenSignposts = scratch.seenSignposts;
      seenSignposts.clear();
      for (let cy = spRange.cy0; cy <= spRange.cy1; cy++) {
        for (let cx = spRange.cx0; cx <= spRange.cx1; cx++) {
          const bucket = spIdx.signpostChunks[cy * cpr + cx];
          for (const sp of bucket) {
            if (seenSignposts.has(sp.id)) continue;
            seenSignposts.add(sp.id);
            const spIso = gridToIso(sp.gx + 0.5, sp.gy + 0.5);
            const sx = (spIso.x - camCenterX) * z + viewW * 0.5;
            const sy = (spIso.y - camCenterY) * z + viewH * 0.5;
            if (sx < -160 || sx > viewW + 160 || sy < -160 || sy > viewH + 160) continue;
            visibleSignposts.push(sp);
            renderQueue.push({
              depth: sp.gx + sp.gy + 0.84,
              x0: sp.gx + 0.2,
              y0: sp.gy + 0.2,
              x1: sp.gx + 0.8,
              y1: sp.gy + 0.8,
              draw: (c, t) => drawCitySignpost(c, sp, sim.hoverSignpostId === sp.id, t),
            });
          }
        }
      }

      // Chunk-culled interactive brass tram stations
      const tramRange = queryChunkRange(4);
      const seenTrams = scratch.seenTrams;
      seenTrams.clear();
      for (let cy = tramRange.cy0; cy <= tramRange.cy1; cy++) {
        for (let cx = tramRange.cx0; cx <= tramRange.cx1; cx++) {
          const bucket = spIdx.tramChunks[cy * cpr + cx];
          for (const ts of bucket) {
            if (seenTrams.has(ts.id)) continue;
            seenTrams.add(ts.id);
            const tsIso = gridToIso(ts.gx + 0.5, ts.gy + 0.5);
            const sx = (tsIso.x - camCenterX) * z + viewW * 0.5;
            const sy = (tsIso.y - camCenterY) * z + viewH * 0.5;
            if (sx < -160 || sx > viewW + 160 || sy < -180 || sy > viewH + 160) continue;
            visibleTrams.push(ts);
            renderQueue.push({
              depth: ts.gx + ts.gy + 0.88,
              x0: ts.gx,
              y0: ts.gy,
              x1: ts.gx + 1,
              y1: ts.gy + 1,
              draw: (c, t) => drawCityTramStation(c, ts, sim.hoverTramId === ts.id, t),
            });
          }
        }
      }

      // (visibleLights were already chunk-culled before Pass 3B puddles above)

      for (const gate of wb.gates) {
        const gIso = gridToIso(gate.center.x + 0.5, gate.center.y + 0.5);
        const sx = (gIso.x - camCenterX) * z + viewW * 0.5;
        const sy = (gIso.y - camCenterY) * z + viewH * 0.5;
        if (sx < -260 || sx > viewW + 260 || sy < -220 || sy > viewH + 240) continue;
        const isOpen = gate.isUnlocked(uMaps, uTruths);
        visibleGates.push({ gate, isOpen });
        let gMinX = gate.center.x;
        let gMaxX = gate.center.x;
        let gMinY = gate.center.y;
        let gMaxY = gate.center.y;
        for (const bt of gate.barrierTiles) {
          if (bt.x < gMinX) gMinX = bt.x;
          if (bt.x > gMaxX) gMaxX = bt.x;
          if (bt.y < gMinY) gMinY = bt.y;
          if (bt.y > gMaxY) gMaxY = bt.y;
        }
        renderQueue.push({
          depth: gate.center.x + gate.center.y + 0.9,
          x0: gMinX,
          y0: gMinY,
          x1: gMaxX + 1,
          y1: gMaxY + 1,
          draw: (c, t) => drawCorridorGate(c, gate, isOpen, sim.hoverGateId === gate.id, t),
        });
      }

      for (const ent of ents) {
        const motion = ent.def.kind === 'npc' ? (npcMotionRef.current.get(ent.def.id) ?? null) : null;
        const liveGx = motion ? motion.gx : ent.gx;
        const liveGy = motion ? motion.gy : ent.gy;
        const eIso = gridToIso(liveGx + 0.5, liveGy + 0.5);
        const sx = (eIso.x - camCenterX) * z + viewW * 0.5;
        const sy = (eIso.y - camCenterY) * z + viewH * 0.5;
        if (sx < -190 || sx > viewW + 190 || sy < -190 || sy > viewH + 240) continue;

        visibleEntities.push({ ent, motion });
        renderQueue.push({
          depth: liveGx + liveGy + 0.85,
          x0: liveGx + 0.22,
          y0: liveGy + 0.22,
          x1: liveGx + 0.78,
          y1: liveGy + 0.78,
          draw: (c, t) =>
            drawWorldEntity(
              c,
              ent,
              motion,
              sim.hoverEntityId === ent.def.id,
              activeId === ent.def.id,
              t
            ),
        });
      }

      renderQueue.push({
        depth: sim.px + sim.py + 0.88,
        x0: sim.px + 0.22,
        y0: sim.py + 0.22,
        x1: sim.px + 0.78,
        y1: sim.py + 0.78,
        draw: (c, t) => {
          const pHit = liveCombat ? computeHitFlash(liveCombat.skillAnims, 'player', t) : null;
          c.save();
          if (pHit && (pHit.recoilX !== 0 || pHit.recoilY !== 0 || pHit.tiltRad !== 0)) {
            const ppAnchor = gridToIso(sim.px + 0.5, sim.py + 0.5);
            c.translate(ppAnchor.x + pHit.recoilX, ppAnchor.y + pHit.recoilY);
            if (pHit.tiltRad !== 0) c.rotate(pHit.tiltRad);
            c.translate(-ppAnchor.x, -ppAnchor.y);
          }
          drawPlayerInvestigator(
            c,
            sim.px,
            sim.py,
            sim.facingBlend,
            sim.isBackView,
            sim.stridePhase,
            sim.walkBlend,
            t
          );
          if (pHit && pHit.flashAlpha > 0.02) {
            const pp = gridToIso(sim.px + 0.5, sim.py + 0.5);
            const fg = c.createRadialGradient(pp.x, pp.y - 33, 4, pp.x, pp.y - 33, 34);
            fg.addColorStop(0, pHit.flashColor);
            fg.addColorStop(1, 'rgba(25,23,20,0)');
            c.globalAlpha = pHit.flashAlpha;
            c.fillStyle = fg;
            c.beginPath();
            c.arc(pp.x, pp.y - 33, 34, 0, Math.PI * 2);
            c.fill();
          }
          c.restore();
          // Persistent subtle combat stance auras around the detective
          if (liveCombat) {
            const pp = gridToIso(sim.px + 0.5, sim.py + 0.5);
            if (liveCombat.player.guarding) {
              c.save();
              c.strokeStyle = 'rgba(224, 184, 96, 0.72)';
              c.lineWidth = 2;
              c.beginPath();
              c.ellipse(pp.x, pp.y + 1, 22 + Math.sin(t * 0.007) * 2, 11, 0, 0, Math.PI * 2);
              c.stroke();
              c.restore();
            }
            if (liveCombat.player.hiddenTurns > 0) {
              c.save();
              c.globalAlpha = 0.42 + Math.sin(t * 0.005) * 0.1;
              c.fillStyle = '#c8d2d9';
              for (let i = 0; i < 3; i++) {
                const ang = t * 0.002 + (i * Math.PI * 2) / 3;
                c.beginPath();
                c.arc(pp.x + Math.cos(ang) * 16, pp.y - 21 + Math.sin(ang) * 7, 11, 0, Math.PI * 2);
                c.fill();
              }
              c.restore();
            }
          }
        },
      });

      // Patrolling police officers Y-sorted upright & shadow pass
      const visiblePolice: Array<{
        off: PatrolOfficerDef;
        pm: { gx: number; gy: number; facingBlend: number; stridePhase: number; walkBlend: number };
      }> = [];
      for (const off of PATROL_OFFICERS) {
        if (resPolice?.has(off.id)) continue;
        const pm = pMotionMap.get(off.id);
        if (!pm) continue;
        const oIso = gridToIso(pm.gx + 0.5, pm.gy + 0.5);
        const sx = (oIso.x - camCenterX) * z + viewW * 0.5;
        const sy = (oIso.y - camCenterY) * z + viewH * 0.5;
        if (sx < -200 || sx > viewW + 200 || sy < -200 || sy > viewH + 240) continue;
        visiblePolice.push({ off, pm });
        const inCombatLeaderHere = liveCombat?.officer.id === off.id;
        const leaderUnit = inCombatLeaderHere && liveCombat
          ? liveCombat.enemies.find((u) => u.isLeader) ?? liveCombat.enemies[0]
          : null;
        if (leaderUnit?.defeated) continue;
        renderQueue.push({
          depth: pm.gx + pm.gy + 0.86,
          x0: pm.gx + 0.22,
          y0: pm.gy + 0.22,
          x1: pm.gx + 0.78,
          y1: pm.gy + 0.78,
          draw: (c, t) => {
            const isElite = off.tier === 'elite';
            const rigKey: RiggedCharacterKey = isElite ? 'char_police_elite' : 'char_police';
            const targetH = isElite ? 70 : 66;
            const rig = getRiggedCharacter(rigKey) ?? getRiggedCharacter('char_police');
            const p = gridToIso(pm.gx + 0.5, pm.gy + 0.5);
            if (!rig) return;
            const inCombatHere = Boolean(inCombatLeaderHere && liveCombat && leaderUnit);
            const isSelectedLeader = inCombatHere && leaderUnit?.id === liveCombat?.selectedEnemyId;
            const eHit = isSelectedLeader && liveCombat
              ? computeHitFlash(liveCombat.skillAnims, 'enemy', t)
              : null;
            c.save();
            if (eHit && (eHit.recoilX !== 0 || eHit.recoilY !== 0 || eHit.tiltRad !== 0)) {
              c.translate(p.x + eHit.recoilX, p.y + 3 + eHit.recoilY);
              if (eHit.tiltRad !== 0) c.rotate(eHit.tiltRad);
              c.translate(-p.x, -(p.y + 3));
            }
            c.filter = SPRITE_PRINT_FILTERS.printBase;
            const isPoisoned = Boolean(leaderUnit && leaderUnit.poisonedTurns > 0);
            const isDrowsy = Boolean(leaderUnit && leaderUnit.drowsyTurns > 0);
            const isStunned = Boolean(leaderUnit && leaderUnit.stunnedTurns > 0);
            const isCoughing = Boolean(leaderUnit && leaderUnit.coughingTurns > 0);
            drawRiggedCharacter(c, rig, p.x, p.y + 3, {
              targetH,
              facingBlend: pm.facingBlend,
              stridePhase: pm.stridePhase,
              walkBlend: pm.walkBlend,
              nowMs: t,
              seed: pm.gx * 0.7,
            });
            if (eHit && eHit.flashAlpha > 0.02) {
              c.filter = 'none';
              const fg = c.createRadialGradient(p.x, p.y - targetH * 0.5, 4, p.x, p.y - targetH * 0.5, 42);
              fg.addColorStop(0, eHit.flashColor);
              fg.addColorStop(1, 'rgba(25,23,20,0)');
              c.globalAlpha = eHit.flashAlpha;
              c.fillStyle = fg;
              c.beginPath();
              c.arc(p.x, p.y - targetH * 0.5, 42, 0, Math.PI * 2);
              c.fill();
            }
            c.restore();
            // Persistent diegetic poison/sleep/stun/cough auras above officer
            if (isPoisoned) {
              c.save();
              for (let i = 0; i < 3; i++) {
                const cyc = ((t * 0.028 + i * 7) % 18);
                c.fillStyle = i % 2 === 0 ? 'rgba(138, 198, 72, 0.88)' : 'rgba(92, 148, 48, 0.75)';
                c.strokeStyle = 'rgba(25,23,20,0.65)';
                c.lineWidth = 0.8;
                c.beginPath();
                c.arc(p.x + Math.sin(t * 0.006 + i * 2.1) * 10, p.y - targetH - cyc, 3.2 - cyc * 0.08, 0, Math.PI * 2);
                c.fill();
                c.stroke();
              }
              c.restore();
            }
            if (isDrowsy) {
              c.save();
              c.fillStyle = '#a8cce0';
              c.strokeStyle = '#191714';
              c.lineWidth = 2.2;
              c.font = 'bold 13px "Noto Serif SC", serif';
              const zy = p.y - targetH - 4 - Math.sin(t * 0.004) * 5;
              c.strokeText('Zzz', p.x + 8, zy);
              c.fillText('Zzz', p.x + 8, zy);
              c.restore();
            }
            if (isStunned) {
              c.save();
              for (let i = 0; i < 3; i++) {
                const ang = t * 0.006 + (i * Math.PI * 2) / 3;
                const sx = p.x + Math.cos(ang) * 16;
                const sy = p.y - targetH - 2 + Math.sin(ang) * 5;
                c.fillStyle = '#f0cc75';
                c.strokeStyle = '#191714';
                c.lineWidth = 1;
                c.beginPath();
                c.arc(sx, sy, 3.2, 0, Math.PI * 2);
                c.fill();
                c.stroke();
              }
              c.restore();
            }
            if (isCoughing) {
              c.save();
              const cyc = (t * 0.024) % 14;
              c.fillStyle = 'rgba(226, 152, 82, 0.78)';
              c.beginPath();
              c.arc(p.x - 10 + Math.cos(t * 0.008) * 5, p.y - targetH * 0.75 - cyc, 3.4, 0, Math.PI * 2);
              c.fill();
              c.restore();
            }
          },
        });
      }

      // Smoothly track and enqueue non-leader combat escort officers on the isometric grid
      const activeEscorts: Array<{ unit: CombatState['enemies'][number]; em: { gx: number; gy: number; dir: number; facingBlend: number; stridePhase: number; walkBlend: number } }> = [];
      if (liveCombat) {
        for (const unit of liveCombat.enemies) {
          if (unit.isLeader || unit.defeated) continue;
          let em = pMotionMap.get(unit.id);
          if (!em) {
            em = {
              gx: unit.gx,
              gy: unit.gy,
              wpIdx: 0,
              dir: 1,
              facingBlend: 1,
              stridePhase: 0,
              walkBlend: 0,
              angleRad: 0,
              pauseTimer: 0,
            };
            pMotionMap.set(unit.id, em);
          }
          const dx = unit.gx - em.gx;
          const dy = unit.gy - em.gy;
          const lerp = 1 - Math.exp(-10 * dt);
          const movedE = Math.hypot(dx * lerp, dy * lerp);
          em.gx += dx * lerp;
          em.gy += dy * lerp;
          const toPlayer = gridToIso(sim.px - em.gx, sim.py - em.gy);
          if (Math.abs(toPlayer.x) > 4) em.dir = toPlayer.x >= 0 ? 1 : -1;
          const eSpeed = dt > 0.0001 ? movedE / dt : 0;
          em.stridePhase += movedE * 4.1;
          const tBlend = eSpeed < 0.15 ? 0 : Math.min(1, eSpeed / 0.85);
          em.walkBlend += (tBlend - em.walkBlend) * (1 - Math.exp(-12 * dt));
          if (em.walkBlend < 0.005) em.walkBlend = 0;
          em.facingBlend += (em.dir - em.facingBlend) * (1 - Math.exp(-11 * dt));
          activeEscorts.push({ unit, em });

          const ex = em.gx;
          const ey = em.gy;
          const eFacing = em.facingBlend;
          const eStride = em.stridePhase;
          const eWalk = em.walkBlend;
          const isSelectedEscort = unit.id === liveCombat.selectedEnemyId;
          renderQueue.push({
            depth: ex + ey + 0.86,
            x0: ex + 0.22,
            y0: ey + 0.22,
            x1: ex + 0.78,
            y1: ey + 0.78,
            draw: (c, t) => {
              const rig = getRiggedCharacter('char_police');
              const p = gridToIso(ex + 0.5, ey + 0.5);
              if (!rig) return;
              const targetH = 62;
              const eHit = isSelectedEscort ? computeHitFlash(liveCombat.skillAnims, 'enemy', t) : null;
              c.save();
              if (eHit && (eHit.recoilX !== 0 || eHit.recoilY !== 0 || eHit.tiltRad !== 0)) {
                c.translate(p.x + eHit.recoilX, p.y + 3 + eHit.recoilY);
                if (eHit.tiltRad !== 0) c.rotate(eHit.tiltRad);
                c.translate(-p.x, -(p.y + 3));
              }
              c.filter = SPRITE_PRINT_FILTERS.printBase;
              drawRiggedCharacter(c, rig, p.x, p.y + 3, {
                targetH,
                facingBlend: eFacing,
                stridePhase: eStride,
                walkBlend: eWalk,
                nowMs: t,
                seed: ex * 1.13 + 3.7,
              });
              if (eHit && eHit.flashAlpha > 0.02) {
                c.filter = 'none';
                const fg = c.createRadialGradient(p.x, p.y - targetH * 0.5, 4, p.x, p.y - targetH * 0.5, 38);
                fg.addColorStop(0, eHit.flashColor);
                fg.addColorStop(1, 'rgba(25,23,20,0)');
                c.globalAlpha = eHit.flashAlpha;
                c.fillStyle = fg;
                c.beginPath();
                c.arc(p.x, p.y - targetH * 0.5, 38, 0, Math.PI * 2);
                c.fill();
              }
              c.restore();
              if (unit.poisonedTurns > 0) {
                c.save();
                for (let i = 0; i < 3; i++) {
                  const cyc = (t * 0.028 + i * 7) % 18;
                  c.fillStyle = i % 2 === 0 ? 'rgba(138, 198, 72, 0.88)' : 'rgba(92, 148, 48, 0.75)';
                  c.beginPath();
                  c.arc(p.x + Math.sin(t * 0.006 + i * 2.1) * 9, p.y - targetH - cyc, 3 - cyc * 0.08, 0, Math.PI * 2);
                  c.fill();
                }
                c.restore();
              }
              if (unit.drowsyTurns > 0) {
                c.save();
                c.fillStyle = '#a8cce0';
                c.strokeStyle = '#191714';
                c.lineWidth = 2;
                c.font = 'bold 12px "Noto Serif SC", serif';
                const zy = p.y - targetH - 4 - Math.sin(t * 0.004) * 5;
                c.strokeText('Zzz', p.x + 8, zy);
                c.fillText('Zzz', p.x + 8, zy);
                c.restore();
              }
              if (unit.stunnedTurns > 0) {
                c.save();
                for (let i = 0; i < 3; i++) {
                  const ang = t * 0.006 + (i * Math.PI * 2) / 3;
                  const sx = p.x + Math.cos(ang) * 14;
                  const sy = p.y - targetH - 2 + Math.sin(ang) * 4.5;
                  c.fillStyle = '#f0cc75';
                  c.strokeStyle = '#191714';
                  c.lineWidth = 1;
                  c.beginPath();
                  c.arc(sx, sy, 2.8, 0, Math.PI * 2);
                  c.fill();
                  c.stroke();
                }
                c.restore();
              }
              if (unit.coughingTurns > 0) {
                c.save();
                const cyc = (t * 0.024) % 14;
                c.fillStyle = 'rgba(226, 152, 82, 0.78)';
                c.beginPath();
                c.arc(p.x - 9 + Math.cos(t * 0.008) * 5, p.y - targetH * 0.75 - cyc, 3.1, 0, Math.PI * 2);
                c.fill();
                c.restore();
              }
            },
          });
        }
      }

      // Pass 3E-SHADOW: Project ALL cast shadows & contact AO strictly on the ground plane
      // before any standing building, tree, prop, NPC, or player sprite is painted.
      const perfShadowsStart = performance.now();
      const curSkyShadow = atmo.skyShadow;
      const curLampGlow = atmo.lampIntensity;
      const farShadowLod = z < 0.52;
      const skipTinyPropShadows = z < 0.36;
      const shadowLights: ReadonlyArray<LightSource> = farShadowLod
        ? EMPTY_SHADOW_LIGHTS
        : visibleLights;
      const activePlayerLight: MovingPointLight | null = farShadowLod
        ? null
        : {
            x: playerIso.x,
            y: playerIso.y,
            radius: 175,
            intensity: 0.92,
            color: '#f2ba62',
          };
      for (const prop of visibleProps) {
        if (
          skipTinyPropShadows &&
          (prop.w ?? 1) <= 2 &&
          (prop.d ?? 1) <= 2 &&
          (prop.h ?? 40) < 70
        ) {
          continue;
        }
        drawPropShadow(ctx, prop, now, curLampGlow, curSkyShadow, shadowLights, activePlayerLight);
      }
      for (const ts of visibleTrams) {
        drawCityTramStationShadow(ctx, ts, curLampGlow, curSkyShadow, shadowLights, activePlayerLight);
      }
      for (const { gate, isOpen } of visibleGates) {
        drawCorridorGateShadow(ctx, gate, isOpen, curLampGlow, curSkyShadow, shadowLights);
      }
      for (const { ent, motion } of visibleEntities) {
        drawWorldEntityShadow(ctx, ent, motion, now, curLampGlow, curSkyShadow, shadowLights);
      }
      for (const { off, pm } of visiblePolice) {
        const isElite = off.tier === 'elite';
        const rigKey: RiggedCharacterKey = isElite ? 'char_police_elite' : 'char_police';
        const targetH = isElite ? 70 : 66;
        const policeRig = getRiggedCharacter(rigKey) ?? getRiggedCharacter('char_police');
        const pp = gridToIso(pm.gx + 0.5, pm.gy + 0.5);
        const strideSpread = Math.abs(Math.sin(pm.stridePhase)) * pm.walkBlend;
        drawContactAo(
          ctx,
          pp.x,
          pp.y + 2,
          (isElite ? 12.8 : 11.8) + strideSpread * 1.8,
          (isElite ? 5.6 : 5.1) - strideSpread * 0.35,
          isElite ? 0.55 : 0.5
        );
        if (policeRig) {
          const sv = resolveShadowVector(
            pp.x,
            pp.y + 2,
            targetH,
            curSkyShadow,
            shadowLights,
            gridToIso,
            curLampGlow,
            {
              reactToLamps: !farShadowLod,
              lenScale: off.district === 'cellar' ? 0.72 : 1.0,
              alphaScale: 1.0,
            }
          );
          const walkParams = {
            targetH,
            facingBlend: pm.facingBlend,
            stridePhase: pm.stridePhase,
            walkBlend: pm.walkBlend,
            nowMs: now,
            seed: pm.gx * 0.7,
          };
          if (sv.secondary) {
            drawProjectedRigShadow(
              ctx,
              policeRig,
              pp.x,
              pp.y + 3,
              walkParams,
              sv.secondary.dx,
              sv.secondary.dy,
              sv.secondary.alpha
            );
          }
          drawProjectedRigShadow(ctx, policeRig, pp.x, pp.y + 3, walkParams, sv.dx, sv.dy, sv.alpha);
        }
      }
      for (const { em } of activeEscorts) {
        const escortRig = getRiggedCharacter('char_police');
        const ep = gridToIso(em.gx + 0.5, em.gy + 0.5);
        const strideSpread = Math.abs(Math.sin(em.stridePhase)) * em.walkBlend;
        drawContactAo(ctx, ep.x, ep.y + 2, 11.2 + strideSpread * 1.6, 4.9 - strideSpread * 0.3, 0.48);
        if (escortRig && liveCombat) {
          const sv = resolveShadowVector(
            ep.x,
            ep.y + 2,
            62,
            curSkyShadow,
            shadowLights,
            gridToIso,
            curLampGlow,
            { reactToLamps: !farShadowLod, lenScale: liveCombat.officer.district === 'cellar' ? 0.72 : 1.0, alphaScale: 1.0 }
          );
          const walkParams = {
            targetH: 62,
            facingBlend: em.facingBlend,
            stridePhase: em.stridePhase,
            walkBlend: em.walkBlend,
            nowMs: now,
            seed: em.gx * 1.13 + 3.7,
          };
          if (sv.secondary) {
            drawProjectedRigShadow(ctx, escortRig, ep.x, ep.y + 3, walkParams, sv.secondary.dx, sv.secondary.dy, sv.secondary.alpha);
          }
          drawProjectedRigShadow(ctx, escortRig, ep.x, ep.y + 3, walkParams, sv.dx, sv.dy, sv.alpha);
        }
      }
      drawPlayerShadow(
        ctx,
        sim.px,
        sim.py,
        sim.facingBlend,
        sim.isBackView,
        sim.stridePhase,
        sim.walkBlend,
        now,
        curLampGlow,
        curSkyShadow,
        shadowLights
      );
      perfShadowsMs = performance.now() - perfShadowsStart;

      // Enqueue Old Yard & Clocktower Ave living-city showcase (opposing vintage trams & ambient pedestrians)
      const livingTramSprite = getIsoSprite('prop_tram_car');
      const livingState = livingYardRef.current;
      for (const tram of livingState.trams) {
        const { gx: tgx, gy: tgy } = getTramGridPos(tram);
        const tp = gridToIso(tgx + 0.5, tgy + 0.5);
        const sx = (tp.x - camCenterX) * z + viewW * 0.5;
        const sy = (tp.y - camCenterY) * z + viewH * 0.5;
        if (sx < -220 || sx > viewW + 220 || sy < -180 || sy > viewH + 180) continue;
        renderQueue.push({
          depth: tgx + 0.5 + tgy + 0.5 + 0.25,
          x0: tram.axis === 'ns' ? tgx + 0.08 : tgx - 0.95,
          y0: tram.axis === 'ns' ? tgy - 0.95 : tgy + 0.08,
          x1: tram.axis === 'ns' ? tgx + 0.92 : tgx + 1.95,
          y1: tram.axis === 'ns' ? tgy + 1.95 : tgy + 0.92,
          draw: (c, t) =>
            drawLivingTram(c, tram, livingTramSprite, t, curLampGlow, atmo.rainIntensity),
        });
      }
      for (const ped of livingState.pedestrians) {
        const pp = gridToIso(ped.gx, ped.gy);
        const sx = (pp.x - camCenterX) * z + viewW * 0.5;
        const sy = (pp.y - camCenterY) * z + viewH * 0.5;
        if (sx < -140 || sx > viewW + 140 || sy < -120 || sy > viewH + 120) continue;
        renderQueue.push({
          depth: ped.gx + ped.gy,
          x0: ped.gx - 0.26,
          y0: ped.gy - 0.26,
          x1: ped.gx + 0.26,
          y1: ped.gy + 0.26,
          draw: (c, t) => drawAmbientPedestrian(c, ped, t, curLampGlow, atmo.rainIntensity),
        });
      }

      // Pass 3E-OBJECTS: Footprint-aware Y-sorted upright sprites, rigs, and architecture stand cleanly above shadows
      sortRenderQueueIso(renderQueue, scratch.isoSort);
      for (const item of renderQueue) {
        item.draw(ctx, now);
      }

      // Localized ground-hugging mist banks pooling across Old Yard, Crossroads, Park, Cellar & Harbor
      drawLocalizedYardMist(
        ctx,
        livingState.mistBanks,
        now,
        atmo.fogIntensity,
        camCenterX,
        camCenterY,
        viewW,
        viewH,
        z
      );
      // Cold-night rising street-grate steam wisps (skipped automatically below z < 0.45)
      if (!reducedMotion) {
        drawStreetSteamWisps(
          ctx,
          livingState.steamVents,
          now,
          atmo.lampIntensity,
          camCenterX,
          camCenterY,
          viewW,
          viewH,
          z
        );
      }

      // Glowing brass doorway threshold markers (enterable 1F/2F buildings & Yard ↔ B1 Cellar bulkhead)
      if (!liveCombat) {
        for (const door of WORLD_DOORWAYS) {
          const dp = gridToIso(door.gx + 0.5, door.gy + 0.5);
          const sx = (dp.x - camCenterX) * z + viewW * 0.5;
          const sy = (dp.y - camCenterY) * z + viewH * 0.5;
          if (sx < -90 || sx > viewW + 90 || sy < -90 || sy > viewH + 90) continue;
          const pulse = 0.72 + Math.sin(now * 0.004 + door.gx) * 0.28;
          const isBasementLink = door.targetKind === 'world';
          ctx.save();
          ctx.strokeStyle = isBasementLink
            ? `rgba(244, 182, 92, ${(0.72 * pulse).toFixed(2)})`
            : `rgba(238, 206, 126, ${(0.64 * pulse).toFixed(2)})`;
          ctx.fillStyle = isBasementLink
            ? `rgba(238, 162, 68, ${(0.2 * pulse).toFixed(2)})`
            : `rgba(236, 196, 108, ${(0.16 * pulse).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(dp.x, dp.y - 13);
          ctx.lineTo(dp.x + 26, dp.y);
          ctx.lineTo(dp.x, dp.y + 13);
          ctx.lineTo(dp.x - 26, dp.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pass 3E-VFX: 1940s woodcut tactical combat skill animations (projectiles, slashes, smoke plumes, dice & whistles)
      if (liveCombat && liveCombat.skillAnims.length > 0) {
        drawCombatSkillAnims(ctx, liveCombat.skillAnims, gridToIso, now);
      }

      // Ground raindrop splash ripples (suppressed inside subterranean B1 Cellar)
      if (!reducedMotion && !inCellarFrame && atmo.rainIntensity > 0.12) {
        for (const sp of weatherRef.current.splashes) {
          sp.phase += dt * sp.speed * (0.6 + atmo.rainIntensity);
          if (sp.phase >= 1) {
            sp.phase = 0;
            sp.gx = Math.max(1, Math.min(wb.size - 2, sim.px + (Math.random() - 0.5) * 20));
            sp.gy = Math.max(1, Math.min(wb.size - 2, sim.py + (Math.random() - 0.5) * 20));
          }
          const spIso = gridToIso(sp.gx, sp.gy);
          ctx.strokeStyle = `rgba(196, 214, 232, ${((1 - sp.phase) * 0.28 * atmo.rainIntensity).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(spIso.x, spIso.y, 2 + sp.phase * 11, 1 + sp.phase * 5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore(); // End world-space transform
      perfEntitiesMs = performance.now() - perfEntitiesStart;
      const perfPixiStart = performance.now();

      // 4 & 5. Stage 2 GPU Dynamic Lighting + Stage 1/3 GPU Atmosphere & GLSL Shaders (PixiJS WebGL) or Canvas 2D Fallback
      const lanternFlicker = 0.96 + Math.sin(now * 0.011) * 0.04;
      if (usePixiAtmo && pixiAtmo) {
        const cutouts = scratch.pixiCutouts;
        const glows = scratch.pixiGlows;
        cutouts.length = 0;
        glows.length = 0;

        const pushCutout = (gx: number, gy: number, radiusWorld: number, strength: number) => {
          const iso = gridToIso(gx, gy);
          const sx = (iso.x - camCenterX) * z + viewW * 0.5;
          const sy = (iso.y - camCenterY) * z + viewH * 0.5;
          const r = radiusWorld * z;
          if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) return;
          cutouts.push({ sx, sy, radius: r, strength });
        };

        const pushGlow = (
          gx: number,
          gy: number,
          rWorld: number,
          color: string,
          alpha: number,
          yLift = 12
        ) => {
          const iso = gridToIso(gx, gy);
          const sx = (iso.x - camCenterX) * z + viewW * 0.5;
          const sy = (iso.y - camCenterY) * z + viewH * 0.5 - yLift * z;
          const r = rWorld * z;
          if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) return;
          glows.push({ sx, sy, radius: r, color, alpha });
        };

        // Player moving hand-lantern cutout & warm glow
        pushCutout(sim.px + 0.5, sim.py + 0.5, 192 * lanternFlicker, 0.96);
        pushGlow(sim.px + 0.5, sim.py + 0.5, 118, 'rgba(242, 182, 86, 0.44)', 0.44, 18);

        // Static town & corridor gaslamps + lit windows (chunk-culled via visibleLights)
        for (const light of visibleLights) {
          const flick = light.flicker
            ? 0.93 + Math.sin(now * 0.007 + light.gx * 2.3) * 0.07
            : 1;
          pushCutout(
            light.gx,
            light.gy,
            light.radius * flick * atmo.lampIntensity,
            light.intensity
          );
          if (light.intensity >= 0.75) {
            pushGlow(light.gx, light.gy, light.radius * 0.58, light.color, 0.16 * atmo.lampIntensity, 46);
          }
          pushGlow(light.gx, light.gy, light.radius * 0.78, light.color, 0.14 * atmo.lampIntensity, 4);
        }

        // Subtle visibility aura around active branch beacons & dossiers
        for (const ent of ents) {
          if (ent.hasBranchBeacon || ent.hasUnreadDossier) {
            const live = getNpcPos(ent);
            pushCutout(live.gx + 0.5, live.gy + 0.5, 88, 0.64);
          }
        }

        pixiAtmo.render({
          viewW,
          viewH,
          dt,
          now,
          camCenterX,
          camCenterY,
          camVelX,
          camVelY,
          zoom: z,
          playerScreenX: (playerIso.x - camCenterX) * z + viewW * 0.5,
          playerScreenY: (playerIso.y - camCenterY) * z + viewH * 0.5 - 32 * z,
          fogIntensity: inCellarFrame ? atmo.fogIntensity * 0.45 : atmo.fogIntensity,
          rainIntensity: inCellarFrame ? 0 : atmo.rainIntensity,
          lampIntensity: atmo.lampIntensity,
          reducedMotion,
          darknessTint: atmo.shadowTint,
          darknessAlpha: atmo.darknessAlpha,
          cutouts,
          glows,
          puddles: pixiPuddles,
          fogRgb: horizonFogRgb,
        });
      } else {
        // Fallback: Offscreen Canvas 2D Dynamic Lighting & Darkness Mask Pass
        const lCtx = lightCanvas.getContext('2d');
        if (lCtx) {
          lCtx.clearRect(0, 0, viewW, viewH);
          lCtx.fillStyle = rgbCss(atmo.shadowTint, atmo.darknessAlpha);
          lCtx.fillRect(0, 0, viewW, viewH);

          lCtx.globalCompositeOperation = 'destination-out';

          const punchLight = (gx: number, gy: number, radiusWorld: number, strength: number) => {
            const iso = gridToIso(gx, gy);
            const sx = (iso.x - camCenterX) * z + viewW * 0.5;
            const sy = (iso.y - camCenterY) * z + viewH * 0.5;
            const r = radiusWorld * z;
            if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) return;
            const g = lCtx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
            g.addColorStop(0, `rgba(0,0,0,${Math.min(1, strength)})`);
            g.addColorStop(0.55, `rgba(0,0,0,${(strength * 0.54).toFixed(2)})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            lCtx.fillStyle = g;
            lCtx.beginPath();
            lCtx.arc(sx, sy, r, 0, Math.PI * 2);
            lCtx.fill();
          };

          punchLight(sim.px + 0.5, sim.py + 0.5, 192 * lanternFlicker, 0.96);

          for (const light of visibleLights) {
            const flick = light.flicker
              ? 0.93 + Math.sin(now * 0.007 + light.gx * 2.3) * 0.07
              : 1;
            punchLight(light.gx, light.gy, light.radius * flick * atmo.lampIntensity, light.intensity);
          }

          for (const ent of ents) {
            if (ent.hasBranchBeacon || ent.hasUnreadDossier) {
              const live = getNpcPos(ent);
              punchLight(live.gx + 0.5, live.gy + 0.5, 88, 0.64);
            }
          }

          lCtx.globalCompositeOperation = 'source-over';
          ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);

          // Additive warm glow cones over lamps & player lantern
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const drawGlow = (
            gx: number,
            gy: number,
            rWorld: number,
            color: string,
            alpha: number,
            yLift = 12
          ) => {
            const iso = gridToIso(gx, gy);
            const sx = (iso.x - camCenterX) * z + viewW * 0.5;
            const sy = (iso.y - camCenterY) * z + viewH * 0.5 - yLift * z;
            const r = rWorld * z;
            if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) return;
            const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
            grad.addColorStop(0, color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = alpha;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          };

          drawGlow(sim.px + 0.5, sim.py + 0.5, 118, 'rgba(242, 182, 86, 0.44)', 0.44, 18);
          for (const light of visibleLights) {
            const isBulb = light.intensity >= 0.75;
            if (isBulb) {
              drawGlow(light.gx, light.gy, light.radius * 0.58, light.color, 0.16 * atmo.lampIntensity, 46);
            }
            drawGlow(
              light.gx,
              light.gy,
              light.radius * 0.78,
              light.color,
              0.14 * atmo.lampIntensity,
              4
            );
          }

          if (!reducedMotion) {
            for (const m of weatherRef.current.motes) {
              m.x += m.vx * dt - camVelX * 0.32;
              m.y += m.vy * dt - camVelY * 0.32;
              if (m.y < -12) {
                m.y = viewH + 10;
                m.x = Math.random() * viewW;
              }
              if (m.x < -12) m.x = viewW + 10;
              if (m.x > viewW + 12) m.x = -10;
              const twinkle = 0.35 + 0.65 * Math.sin(now * 0.0024 + m.phase);
              ctx.globalAlpha = twinkle * (m.warm ? 0.34 * atmo.lampIntensity : 0.2 * atmo.fogIntensity);
              ctx.fillStyle = m.warm ? '#f4c977' : '#a8c6d8';
              ctx.beginPath();
              ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
        // Fallback: Foreground Parallax Harbor Fog Ribbons & Dual-Depth Slanted Rain Layer
        if (atmo.fogIntensity > 0.08) {
          ctx.save();
          for (let i = 0; i < 4; i++) {
            const parallaxShift = (-camCenterX * (0.24 + i * 0.06)) % (viewW + 580);
            const rawDrift = (reducedMotion ? i * 240 : now * (0.016 + i * 0.006) + i * 360) + parallaxShift;
            const drift = ((rawDrift % (viewW + 580)) + (viewW + 580)) % (viewW + 580) - 290;
            const fy = viewH * (0.2 + i * 0.24);
            const fogGrad = ctx.createRadialGradient(drift, fy, 18, drift, fy, 300);
            fogGrad.addColorStop(0, `rgba(182, 200, 218, ${(0.085 * atmo.fogIntensity).toFixed(3)})`);
            fogGrad.addColorStop(1, 'rgba(182, 200, 218, 0)');
            ctx.fillStyle = fogGrad;
            ctx.fillRect(0, 0, viewW, viewH);
          }
          ctx.restore();
        }

        if (!reducedMotion && !inCellarFrame && atmo.rainIntensity > 0.06) {
          ctx.save();
          const playerScreenX = (playerIso.x - camCenterX) * z + viewW * 0.5;
          const playerScreenY = (playerIso.y - camCenterY) * z + viewH * 0.5 - 32 * z;
          const activeCount = Math.floor(weatherRef.current.drops.length * atmo.rainIntensity);
          for (let i = 0; i < activeCount; i++) {
            const drop = weatherRef.current.drops[i];
            drop.x -= drop.speed * 0.24 * dt + camVelX * (0.18 + drop.depth * 0.25);
            drop.y += drop.speed * dt - camVelY * (0.18 + drop.depth * 0.25);
            if (drop.y > viewH + 24 || drop.x < -30 || drop.x > viewW + 180) {
              drop.x = Math.random() * (viewW + 200) - 20;
              drop.y = -24 - Math.random() * 90;
            }
            // Raindrops catching warm golden light near the detective's kerosene lantern
            const distToLantern = Math.hypot(drop.x - playerScreenX, drop.y - playerScreenY);
            const litByLantern = distToLantern < 135 * z;
            ctx.strokeStyle = litByLantern
              ? 'rgba(246, 208, 134, 0.58)'
              : drop.depth > 0.75
              ? 'rgba(196, 216, 236, 0.42)'
              : 'rgba(162, 184, 206, 0.26)';
            ctx.lineWidth = drop.depth > 0.85 ? 1.25 : 0.9;
            ctx.globalAlpha = drop.alpha * atmo.rainIntensity * (litByLantern ? 1.35 : 1);
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x - drop.len * 0.24, drop.y + drop.len);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 5A. Subtle drifting 1940s autumn leaves (warm ochre / burnt sienna silhouettes)
        if (!reducedMotion) {
          ctx.save();
          for (let i = 0; i < 14; i++) {
            const speed = 18 + (i % 5) * 6;
            const rawX = (viewW * 1.4 - ((now * 0.001 * speed + i * 197) % (viewW + 180)));
            const lx = rawX - 90;
            const ly = ((i * 113 + now * 0.022 * (0.7 + (i % 3) * 0.25) + Math.sin(now * 0.0018 + i) * 26) % (viewH + 60)) - 30;
            const rot = now * 0.002 + i * 1.3;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(rot);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(178, 112, 52, 0.56)' : 'rgba(146, 86, 44, 0.48)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 4.6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // 5B. Subtle 1940s Archival Lithograph Paper Grain & Printmaking Vignette Framing
        const grainCanvas = getArchivalGrainCanvas();
        if (grainCanvas) {
          const pat = ctx.createPattern(grainCanvas, 'repeat');
          if (pat) {
            ctx.save();
            ctx.globalAlpha = 0.055;
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, viewW, viewH);
            ctx.restore();
          }
        }
        const vig = ctx.createRadialGradient(
          viewW * 0.5,
          viewH * 0.5,
          Math.min(viewW, viewH) * 0.34,
          viewW * 0.5,
          viewH * 0.5,
          Math.max(viewW, viewH) * 0.72
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(8, 10, 14, 0.46)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      // Subterranean vaulted darkness framing when inside B1 Cellar
      if (inCellarFrame) {
        const subVig = ctx.createRadialGradient(
          viewW * 0.5,
          viewH * 0.5,
          Math.min(viewW, viewH) * 0.18,
          viewW * 0.5,
          viewH * 0.5,
          Math.max(viewW, viewH) * 0.68
        );
        subVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        subVig.addColorStop(1, 'rgba(6, 5, 4, 0.58)');
        ctx.fillStyle = subVig;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      perfPixiMs = performance.now() - perfPixiStart;
      const perfLabelsStart = performance.now();

      // 6. Crisp Screen-Space Floating Labels (Hovered, Active, Branch Beacons, or Inspect Highlight)
      const drawTag = (
        gx: number,
        gy: number,
        yLift: number,
        title: string,
        sub: string | undefined,
        accentColor: string,
        prominent: boolean
      ) => {
        const iso = gridToIso(gx + 0.5, gy + 0.5);
        const sx = (iso.x - camCenterX) * z + viewW * 0.5;
        const sy = (iso.y - camCenterY) * z + viewH * 0.5 - yLift * z;
        if (sx < -80 || sx > viewW + 80 || sy < -40 || sy > viewH + 40) return;

        ctx.save();
        ctx.font = prominent
          ? '600 12px "Noto Serif SC", serif'
          : '500 11px "Noto Serif SC", serif';
        const titleW = ctx.measureText(title).width;
        ctx.font = '400 10px "Noto Serif SC", serif';
        const subW = sub ? ctx.measureText(sub).width : 0;
        const boxW = Math.max(titleW, subW) + 18;
        const boxH = sub ? 34 : 22;
        const bx = Math.round(sx - boxW * 0.5);
        const by = Math.round(sy - boxH);

        ctx.fillStyle = prominent ? 'rgba(18, 23, 30, 0.94)' : 'rgba(18, 23, 30, 0.84)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = prominent ? 1.4 : 1;
        ctx.strokeRect(bx, by, boxW, boxH);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f2eadb';
        ctx.font = prominent
          ? '600 12px "Noto Serif SC", serif'
          : '500 11px "Noto Serif SC", serif';
        ctx.fillText(title, sx, sub ? by + 11 : by + boxH * 0.5);

        if (sub) {
          ctx.fillStyle = '#b9c2cc';
          ctx.font = '400 10px "Noto Serif SC", serif';
          ctx.fillText(sub, sx, by + 24);
        }
        ctx.restore();
      };

      for (const ent of ents) {
        const live = getNpcPos(ent);
        const isHov = sim.hoverEntityId === ent.def.id;
        const isAct = activeId === ent.def.id;
        const dist = Math.hypot(sim.px - live.gx, sim.py - live.gy);
        const shouldShow =
          showAllLabels || isHov || isAct || ent.hasBranchBeacon || ent.isVisiting || dist < 3.4;

        const yLift =
          ent.def.id === 'ent_yard_friend_phone'
            ? 88
            : ent.def.kind === 'npc'
            ? 84
            : ent.def.kind === 'portal'
            ? 76
            : ent.def.kind === 'object'
            ? 64
            : ent.def.id === 'ent_yard_dossier'
            ? 46
            : 62;

        // Draw subtle unlocked Chaos skill corner badges directly over actionable entities
        if (ent.chaosBadges && ent.chaosBadges.length > 0 && dist < 16) {
          const isoB = gridToIso(live.gx + 0.5, live.gy + 0.5);
          const bsx = (isoB.x - camCenterX) * z + viewW * 0.5;
          const bsy = (isoB.y - camCenterY) * z + viewH * 0.5 - (yLift + (shouldShow ? 28 : 4)) * z;
          if (bsx > -40 && bsx < viewW + 40 && bsy > -40 && bsy < viewH + 40) {
            const totalW = ent.chaosBadges.length * 18 - 2;
            ent.chaosBadges.forEach((b, bIdx) => {
              const bx = Math.round(bsx - totalW * 0.5 + bIdx * 18 + 8);
              const by = Math.round(bsy);
              ctx.save();
              ctx.fillStyle = 'rgba(20, 16, 12, 0.92)';
              ctx.beginPath();
              ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = b.color;
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.fillStyle = '#f6ecd6';
              ctx.font = 'bold 9.5px "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(b.label, bx, by + 0.5);
              ctx.restore();
            });
          }
        }

        if (!shouldShow) continue;

        const tagColor = ent.hasBranchBeacon
          ? '#d4a359'
          : ent.isVisiting
          ? '#82b4a5'
          : ent.def.kind === 'dossier'
          ? '#c89448'
          : ent.def.kind === 'portal'
          ? '#82b4a5'
          : '#6b7785';
        const subLine = ent.hasBranchBeacon
          ? '分歧后续 · 走近触发'
          : isHov || showAllLabels || ent.isVisiting
          ? ent.scheduleNote ?? ent.def.subtitle
          : undefined;
        drawTag(
          live.gx,
          live.gy,
          yLift,
          ent.def.name,
          subLine,
          tagColor,
          isHov || isAct || ent.hasBranchBeacon || Boolean(ent.isVisiting)
        );
      }

      // Rest bench labels across all 4 districts when hovered, close, or inspect highlight active
      for (const bench of wb.benches) {
        const benchDist = Math.hypot(sim.px - bench.gx, sim.py - bench.gy);
        const isHovBench = sim.hoverBenchId === bench.id;
        if (showAllLabels || isHovBench || benchDist < 2.8) {
          drawTag(
            bench.gx,
            bench.gy,
            44,
            bench.name,
            '点击或按 E 静候至下一时段',
            '#9e8b6a',
            isHovBench
          );
        }
      }

      // Directional street signpost labels
      for (const sp of visibleSignposts) {
        const spDist = Math.hypot(sim.px - sp.gx, sim.py - sp.gy);
        const isHovSp = sim.hoverSignpostId === sp.id;
        if (showAllLabels || isHovSp || spDist < 5.5) {
          drawTag(
            sp.gx,
            sp.gy,
            60,
            sp.name,
            sp.directions[0] ?? '点击查看街区指引',
            '#d5b166',
            isHovSp || spDist < 3.6
          );
        }
      }

      // Tram station world-space labels
      for (const ts of visibleTrams) {
        const tsDist = Math.hypot(sim.px - ts.gx, sim.py - ts.gy);
        const isHovTs = sim.hoverTramId === ts.id;
        if (showAllLabels || isHovTs || tsDist < 8.5) {
          drawTag(
            ts.gx,
            ts.gy,
            78,
            ts.name,
            '点击或按 E 乘坐电车快速移动',
            '#dfb868',
            isHovTs || tsDist < 4.5
          );
        }
      }

      // Corridor gate labels (show locked seal notice or open cross-district passage signpost)
      for (const gate of wb.gates) {
        const gateDist = Math.hypot(sim.px - gate.center.x, sim.py - gate.center.y);
        const isHovGate = sim.hoverGateId === gate.id;
        const isOpen = gate.isUnlocked(uMaps, uTruths);
        if (showAllLabels || isHovGate || gateDist < 4.5) {
          drawTag(
            gate.center.x,
            gate.center.y,
            isOpen ? 50 : 58,
            gate.name,
            isOpen ? gate.openSubtitle : '封锁中 · 点击查看解锁条件',
            isOpen ? '#82b4a5' : '#b84236',
            isHovGate || !isOpen
          );
        }
      }

      // World-space floating tags for enterable buildings & Yard ↔ B1 Cellar stone stairwell
      if (!liveCombat) {
        for (const door of WORLD_DOORWAYS) {
          const dd = Math.hypot(sim.px - door.gx, sim.py - door.gy);
          if (showAllLabels || dd < 8.5) {
            drawTag(
              door.gx,
              door.gy,
              door.targetKind === 'world' ? 68 : 74,
              `${door.floorBadge} · ${door.label}`,
              door.subtitle,
              door.targetKind === 'world' ? '#e8a84a' : '#d8ba72',
              dd < door.triggerRadius * 1.15
            );
          }
        }
      }

      // Patrolling police world-space labels OR combat mini HP/Resolve bars & floating numbers
      for (const off of PATROL_OFFICERS) {
        if (resPolice?.has(off.id)) continue;
        const pm = pMotionMap.get(off.id);
        if (!pm) continue;
        const dist = Math.hypot(sim.px - pm.gx, sim.py - pm.gy);
        if (!liveCombat && (showAllLabels || dist < 6.5)) {
          const isElite = off.tier === 'elite';
          drawTag(
            pm.gx,
            pm.gy,
            isElite ? 98 : 92,
            isElite ? `★ [精英] ${off.name} · ${off.rank}` : `${off.name} · ${off.rank}`,
            isElite ? '高危督察 · 靠近或点击触发对峙' : '夜巡中 · 靠近或点击触发战术对峙',
            isElite ? '#d65c4a' : '#b84d42',
            dist < (isElite ? 4.8 : 4)
          );
        }
      }

      if (liveCombat) {
        if (!reducedMotion) {
          drawCombatScreenOverlay(
            ctx,
            viewW,
            viewH,
            liveCombat.skillAnims,
            liveCombat.officer.tier === 'elite',
            liveCombat.player.hp / Math.max(1, liveCombat.player.maxHp),
            now
          );
        }

        // Diegetic HP & Resolve mini bars above every living squad member
        for (const eu of liveCombat.enemies) {
          if (eu.defeated) continue;
          const isSelected = eu.id === liveCombat.selectedEnemyId;
          const eIso = gridToIso(eu.gx + 0.5, eu.gy + 0.5);
          const esx = (eIso.x - camCenterX) * z + viewW * 0.5;
          const esy = (eIso.y - camCenterY) * z + viewH * 0.5 - (eu.isLeader ? 104 : 96) * z;
          const bw = isSelected ? 70 : 58;
          ctx.save();
          ctx.fillStyle = 'rgba(20, 18, 16, 0.92)';
          ctx.fillRect(esx - bw / 2, esy, bw, 12);
          ctx.strokeStyle = isSelected ? '#e0b861' : 'rgba(181, 144, 73, 0.45)';
          ctx.lineWidth = isSelected ? 1.4 : 1;
          ctx.strokeRect(esx - bw / 2, esy, bw, 12);
          ctx.fillStyle = '#9e342c';
          ctx.fillRect(esx - bw / 2 + 1, esy + 1, (bw - 2) * (eu.hp / Math.max(1, eu.maxHp)), 4.5);
          ctx.fillStyle = '#c59b45';
          ctx.fillRect(
            esx - bw / 2 + 1,
            esy + 6.5,
            (bw - 2) * (eu.resolve / Math.max(1, eu.maxResolve)),
            4.5
          );
          if (isSelected) {
            ctx.fillStyle = '#f0cc75';
            ctx.beginPath();
            ctx.moveTo(esx, esy - 2);
            ctx.lineTo(esx - 4.5, esy - 8);
            ctx.lineTo(esx + 4.5, esy - 8);
            ctx.closePath();
            ctx.fill();
          }
          ctx.font = isSelected ? 'bold 10.5px "Noto Serif SC", serif' : '10px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#141210';
          ctx.lineWidth = 3;
          const tag = eu.isLeader && eu.tier === 'elite' ? `精英 · ${eu.name}` : eu.name;
          ctx.strokeText(tag, esx, esy - (isSelected ? 11 : 4));
          ctx.fillStyle = isSelected ? '#f8e6bd' : '#d8ccb2';
          ctx.fillText(tag, esx, esy - (isSelected ? 11 : 4));
          ctx.restore();
        }

        // Floating combat damage, poison, persuasion & status popups
        for (const ft of liveCombat.floatingTexts) {
          const age = now - ft.createdAt;
          if (age < 0 || age > ft.durationMs) continue;
          const prog = age / ft.durationMs;
          const fi = gridToIso(ft.gx + 0.5, ft.gy + 0.5);
          const fx = (fi.x - camCenterX) * z + viewW * 0.5;
          const fy = (fi.y - camCenterY) * z + viewH * 0.5 - (96 + prog * 46) * z;
          ctx.save();
          ctx.globalAlpha = 1 - prog * prog;
          ctx.font = 'bold 14px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#141210';
          ctx.lineWidth = 3.5;
          ctx.strokeText(ft.text, fx, fy);
          ctx.fillStyle =
            ft.tone === 'damage'
              ? '#e67568'
              : ft.tone === 'poison'
              ? '#a8e06c'
              : ft.tone === 'persuade'
              ? '#f0d07a'
              : ft.tone === 'status'
              ? '#a6cde2'
              : '#f1e7d2';
          ctx.fillText(ft.text, fx, fy);
          ctx.restore();
        }
      }

      ctx.restore();

      // Throttled live corner minimap redraw (~10fps) from cached 500x500 baked cartography canvas
      const mmCanvas = minimapCanvasRef.current;
      if (mmCanvas && !liveCombat && now - lastMinimapAtRef.current > 95) {
        lastMinimapAtRef.current = now;
        const mCtx = mmCanvas.getContext('2d');
        if (mCtx) {
          const mw = mmCanvas.width;
          const mh = mmCanvas.height;
          const windowTiles = 156;
          const halfWin = windowTiles * 0.5;
          const sx = Math.max(0, Math.min(wb.size - windowTiles, sim.px - halfWin));
          const sy = Math.max(0, Math.min(wb.size - windowTiles, sim.py - halfWin));

          mCtx.fillStyle = '#141310';
          mCtx.fillRect(0, 0, mw, mh);
          mCtx.imageSmoothingEnabled = true;
          const baked = wb.getMinimapCanvas();
          if (baked) {
            mCtx.drawImage(baked, sx, sy, windowTiles, windowTiles, 0, 0, mw, mh);
          }

          // Subtle sepia engraving wash
          mCtx.fillStyle = 'rgba(18, 15, 11, 0.22)';
          mCtx.fillRect(0, 0, mw, mh);

          // Subtle quarter labels inside minimap window
          mCtx.font = 'bold 9px "Noto Serif SC", serif';
          mCtx.textAlign = 'center';
          mCtx.textBaseline = 'middle';
          for (const q of CITY_QUARTERS) {
            if (q.id === 'q_outskirts') continue;
            const qx = ((q.center.x - sx) / windowTiles) * mw;
            const qy = ((q.center.y - sy) / windowTiles) * mh;
            if (qx < 8 || qx > mw - 8 || qy < 8 || qy > mh - 8) continue;
            mCtx.fillStyle = 'rgba(14, 12, 10, 0.72)';
            mCtx.fillText(q.shortName, qx + 0.8, qy + 0.8);
            mCtx.fillStyle = q.coreMapId ? '#efd493' : '#b7ab94';
            mCtx.fillText(q.shortName, qx, qy);
          }

          // Story gate markers
          for (const gate of wb.gates) {
            const gx = ((gate.center.x - sx) / windowTiles) * mw;
            const gy = ((gate.center.y - sy) / windowTiles) * mh;
            if (gx < 0 || gx > mw || gy < 0 || gy > mh) continue;
            const open = gate.isUnlocked(uMaps, uTruths);
            mCtx.fillStyle = open ? '#6ec495' : '#d65c4a';
            mCtx.strokeStyle = '#141210';
            mCtx.lineWidth = 1.2;
            mCtx.beginPath();
            mCtx.arc(gx, gy, 3, 0, Math.PI * 2);
            mCtx.fill();
            mCtx.stroke();
          }

          // Tram station square brass markers
          for (const ts of wb.tramStations) {
            const tx = ((ts.gx - sx) / windowTiles) * mw;
            const ty = ((ts.gy - sy) / windowTiles) * mh;
            if (tx < -2 || tx > mw + 2 || ty < -2 || ty > mh + 2) continue;
            mCtx.fillStyle = '#dfb868';
            mCtx.strokeStyle = '#141210';
            mCtx.lineWidth = 1;
            mCtx.fillRect(tx - 2.6, ty - 2.6, 5.2, 5.2);
            mCtx.strokeRect(tx - 2.6, ty - 2.6, 5.2, 5.2);
          }

          // Player marker
          const pxm = ((sim.px - sx) / windowTiles) * mw;
          const pym = ((sim.py - sy) / windowTiles) * mh;
          mCtx.save();
          mCtx.translate(pxm, pym);
          mCtx.fillStyle = 'rgba(242, 198, 102, 0.28)';
          mCtx.beginPath();
          mCtx.arc(0, 0, 8, 0, Math.PI * 2);
          mCtx.fill();
          mCtx.fillStyle = '#fff3d4';
          mCtx.strokeStyle = '#8c2e26';
          mCtx.lineWidth = 1.8;
          mCtx.beginPath();
          mCtx.arc(0, 0, 3.6, 0, Math.PI * 2);
          mCtx.fill();
          mCtx.stroke();
          mCtx.restore();

          // Tiny compass ticks
          mCtx.strokeStyle = 'rgba(216, 183, 112, 0.45)';
          mCtx.lineWidth = 1;
          mCtx.strokeRect(1.5, 1.5, mw - 3, mh - 3);
        }
      }

      perfLabelsMs = performance.now() - perfLabelsStart;
      recordRenderFrameSample({
        outskirtsMs: perfOutskirtsMs,
        terrainMs: perfTerrainMs,
        macroClutterMs: perfMacroClutterMs,
        puddlesMs: perfPuddlesMs,
        shadowsMs: perfShadowsMs,
        entitiesMs: perfEntitiesMs,
        pixiMs: perfPixiMs,
        labelsMs: perfLabelsMs,
        totalMs: performance.now() - perfFrameStart,
        visibleLights: visibleLights.length,
        visiblePuddles: perfVisiblePuddles,
        visibleTiles: perfVisibleTiles,
        waterTiles: perfWaterTiles,
        usingPixi: usePixiAtmo,
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Mouse handlers (Left-click A* walk/interact, combat tile command, Right/Middle/Shift drag camera pan, Wheel zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const liveCombat = latestRef.current.combatState;
    if (liveCombat) {
      if (e.button !== 0) return;
      const pt = pointerToWorld(e.clientX, e.clientY);
      if (!pt || !latestRef.current.onCombatTileClick) return;
      latestRef.current.onCombatTileClick({ x: Math.round(pt.gx), y: Math.round(pt.gy) });
      return;
    }

    if (controlsDisabled) return;
    const sim = simRef.current;
    if (e.button === 1 || e.button === 2 || e.shiftKey) {
      e.preventDefault();
      sim.isDraggingCam = true;
      sim.dragStartX = e.clientX;
      sim.dragStartY = e.clientY;
      sim.dragMoved = false;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (e.button !== 0) return;

    // Cutaway interior room click handling (portal transition / inspect clue / floor walk)
    const activeRoomId = activeInteriorRef.current;
    if (activeRoomId) {
      const room = INTERIOR_ROOMS[activeRoomId];
      const rect = e.currentTarget.getBoundingClientRect();
      const gp = screenToInteriorGrid(
        room,
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height
      );
      const portal = findNearestInteriorPortal(room, gp.x, gp.y, 1.35);
      if (portal) {
        triggerInteriorPortal(portal);
        return;
      }
      const furn = findNearestInteriorNote(room, gp.x, gp.y, 1.35);
      if (furn?.inspectNote) {
        const iSim = interiorSimRef.current;
        iSim.activeNote = furn.inspectNote;
        iSim.noteUntil = performance.now() + 5200;
        return;
      }
      const clampedX = Math.max(0.75, Math.min(room.width - 0.75, gp.x));
      const clampedY = Math.max(1.0, Math.min(room.height - 0.6, gp.y));
      if (!isInteriorPointBlocked(room, clampedX, clampedY)) {
        interiorSimRef.current.targetX = clampedX;
        interiorSimRef.current.targetY = clampedY;
      }
      return;
    }

    const pt = pointerToWorld(e.clientX, e.clientY);
    if (!pt) return;

    // 0. Check clicking directly on a patrolling police officer to engage combat intentionally
    if (latestRef.current.onEncounterPolice) {
      const clickWalkable = latestRef.current.walkable;
      for (const off of PATROL_OFFICERS) {
        if (latestRef.current.resolvedPoliceIds?.has(off.id)) continue;
        const pm = policeMotionRef.current.get(off.id);
        if (!pm) continue;
        const oi = gridToIso(pm.gx + 0.5, pm.gy + 0.5);
        if (Math.hypot(pt.wx - oi.x, pt.wy - (oi.y - 36)) <= 40) {
          const pTile = findNearestWalkable(clickWalkable, { x: sim.px, y: sim.py }, { x: sim.px, y: sim.py }, 2);
          const oTile = findNearestWalkable(clickWalkable, { x: pm.gx, y: pm.gy }, { x: pm.gx, y: pm.gy }, 2);
          if (!pTile || !oTile) return;
          const reachPath = findAStarPath(clickWalkable, pTile, oTile);
          const dist = Math.hypot(sim.px - pm.gx, sim.py - pm.gy);
          if (dist <= 5.5 && (reachPath.length > 0 || (pTile.x === oTile.x && pTile.y === oTile.y))) {
            sim.path = [];
            sim.pendingInteract = null;
            latestRef.current.onEncounterPolice(off, pTile, oTile);
          } else if (reachPath.length > 0) {
            // Too far away: walk toward the officer so proximity aggro engages cleanly once close
            sim.pendingInteract = null;
            sim.path = reachPath;
          }
          // If locked gate blocks the path, ignore click rather than fighting through a closed iron gate
          return;
        }
      }
    }

    // 1. Check interactive entity, rest bench, or locked corridor gate hit
    const hit = hitTestInteractive(pt.wx, pt.wy);
    if (hit) {
      pendingDoorwayRef.current = null;
      commandInteract(hit);
      return;
    }

    // 1B. Check clicking an enterable doorway or Yard ↔ B1 Cellar stone stairwell
    for (const door of WORLD_DOORWAYS) {
      const dp = gridToIso(door.gx + 0.5, door.gy + 0.5);
      if (Math.hypot(pt.wx - dp.x, pt.wy - (dp.y - 12)) <= 46) {
        if (Math.hypot(sim.px - door.gx, sim.py - door.gy) <= door.triggerRadius * 1.1) {
          triggerWorldDoorway(door);
        } else {
          const walkableD = latestRef.current.walkable;
          const goalD = findNearestWalkable(walkableD, { x: door.gx, y: door.gy }, { x: sim.px, y: sim.py }, 4);
          if (goalD) {
            sim.path = findAStarPath(walkableD, { x: sim.px, y: sim.py }, goalD);
            sim.pendingInteract = null;
            pendingDoorwayRef.current = door;
            sim.camPanOffsetX = 0;
            sim.camPanOffsetY = 0;
          }
        }
        return;
      }
    }

    // 2. Otherwise compute A* path to clicked floor tile across the unified 50x50 map
    pendingDoorwayRef.current = null;
    const walkable = latestRef.current.walkable;
    const goal = findNearestWalkable(walkable, { x: pt.gx, y: pt.gy }, { x: sim.px, y: sim.py }, 4);
    if (!goal) return;
    const path = findAStarPath(walkable, { x: sim.px, y: sim.py }, goal);
    sim.path = path;
    sim.pendingInteract = null;
    sim.camPanOffsetX = 0;
    sim.camPanOffsetY = 0;
    sim.ripples.push({ gx: goal.x, gy: goal.y, bornAt: performance.now() });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.isDraggingCam) {
      const dx = (e.clientX - sim.dragStartX) / latestRef.current.zoom;
      const dy = (e.clientY - sim.dragStartY) / latestRef.current.zoom;
      sim.camPanOffsetX -= dx;
      sim.camPanOffsetY -= dy;
      sim.dragStartX = e.clientX;
      sim.dragStartY = e.clientY;
      sim.dragMoved = true;
      return;
    }

    // Interior hover tile & portal/furniture hint
    const activeRoomId = activeInteriorRef.current;
    if (activeRoomId) {
      const room = INTERIOR_ROOMS[activeRoomId];
      const rect = e.currentTarget.getBoundingClientRect();
      const gp = screenToInteriorGrid(
        room,
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height
      );
      interiorSimRef.current.hoverTile = gp;
      const portal = findNearestInteriorPortal(room, gp.x, gp.y, 1.35);
      if (portal) {
        setHoveredTarget((prev) =>
          prev?.id === portal.id
            ? prev
            : { id: portal.id, name: portal.label, subtitle: '点击或按 E 切换楼层', isDoorway: true }
        );
      } else {
        const furn = findNearestInteriorNote(room, gp.x, gp.y, 1.35);
        if (furn) {
          setHoveredTarget((prev) =>
            prev?.id === furn.id
              ? prev
              : { id: furn.id, name: furn.label ?? '室内物件', subtitle: '点击查看细节', isDoorway: false }
          );
        } else {
          setHoveredTarget((prev) => (prev === null ? prev : null));
        }
      }
      return;
    }

    const pt = pointerToWorld(e.clientX, e.clientY);
    if (!pt) return;
    sim.hoverTile = { x: pt.gx, y: pt.gy };

    const hit = hitTestInteractive(pt.wx, pt.wy);
    if (hit?.type === 'entity') {
      sim.hoverEntityId = hit.entity.def.id;
      sim.hoverBenchId = null;
      sim.hoverGateId = null;
      sim.hoverSignpostId = null;
      sim.hoverTramId = null;
      setHoveredTarget((prev) =>
        prev?.id === hit.entity.def.id && prev.attitude?.label === hit.entity.attitude?.label
          ? prev
          : {
              id: hit.entity.def.id,
              name: hit.entity.def.name,
              subtitle: hit.entity.scheduleNote ?? hit.entity.def.subtitle,
              attitude: hit.entity.attitude,
            }
      );
    } else if (hit?.type === 'bench') {
      sim.hoverEntityId = null;
      sim.hoverBenchId = hit.bench.id;
      sim.hoverGateId = null;
      sim.hoverSignpostId = null;
      sim.hoverTramId = null;
      setHoveredTarget((prev) =>
        prev?.id === hit.bench.id
          ? prev
          : {
              id: hit.bench.id,
              name: hit.bench.name,
              subtitle: hit.bench.subtitle,
              isBench: true,
            }
      );
    } else if (hit?.type === 'gate') {
      sim.hoverEntityId = null;
      sim.hoverBenchId = null;
      sim.hoverGateId = hit.gate.id;
      sim.hoverSignpostId = null;
      sim.hoverTramId = null;
      setHoveredTarget((prev) =>
        prev?.id === hit.gate.id
          ? prev
          : {
              id: hit.gate.id,
              name: hit.gate.name,
              subtitle: hit.gate.lockedHint,
              isGate: true,
            }
      );
    } else if (hit?.type === 'signpost') {
      sim.hoverEntityId = null;
      sim.hoverBenchId = null;
      sim.hoverGateId = null;
      sim.hoverSignpostId = hit.signpost.id;
      sim.hoverTramId = null;
      setHoveredTarget((prev) =>
        prev?.id === hit.signpost.id
          ? prev
          : {
              id: hit.signpost.id,
              name: hit.signpost.name,
              subtitle: hit.signpost.directions.join(' · '),
              isSignpost: true,
            }
      );
    } else if (hit?.type === 'tram') {
      sim.hoverEntityId = null;
      sim.hoverBenchId = null;
      sim.hoverGateId = null;
      sim.hoverSignpostId = null;
      sim.hoverTramId = hit.station.id;
      setHoveredTarget((prev) =>
        prev?.id === hit.station.id
          ? prev
          : {
              id: hit.station.id,
              name: hit.station.name,
              subtitle: `${hit.station.quarterLabel} · 点击查看电车时刻与路线`,
              isTram: true,
            }
      );
    } else {
      sim.hoverEntityId = null;
      sim.hoverBenchId = null;
      sim.hoverGateId = null;
      sim.hoverSignpostId = null;
      sim.hoverTramId = null;
      const hoveredDoor = WORLD_DOORWAYS.find((door) => {
        const dp = gridToIso(door.gx + 0.5, door.gy + 0.5);
        return Math.hypot(pt.wx - dp.x, pt.wy - (dp.y - 12)) <= 46;
      });
      if (hoveredDoor) {
        setHoveredTarget((prev) =>
          prev?.id === hoveredDoor.id
            ? prev
            : {
                id: hoveredDoor.id,
                name: `${hoveredDoor.floorBadge} · ${hoveredDoor.label}`,
                subtitle: hoveredDoor.subtitle,
                isDoorway: true,
              }
        );
      } else {
        setHoveredTarget((prev) => (prev === null ? prev : null));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.isDraggingCam) {
      sim.isDraggingCam = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (controlsDisabled) return;
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((prev) => Math.max(0.34, Math.min(1.55, Number((prev * factor).toFixed(2)))));
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#0a0e14] overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        onWheel={handleWheel}
        data-cursor={
          combatState
            ? combatState.actionMode === 'move'
              ? 'walk'
              : 'aim'
            : hoveredTarget
            ? hoveredTarget.attitude
              ? 'talk'
              : 'inspect'
            : 'walk'
        }
        className="w-full h-full block"
        aria-label={`2.5D 等距夜色探索地图：${mapDef.name}`}
      />
      <div
        ref={fadeOverlayElRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-30 bg-[#070605]"
      />

      {/* Compact Top-Left Nautical Brass Compass & Time Strip (hidden during tactical combat) */}
      {!combatState && (
      <div className="absolute top-3.5 left-3.5 z-20 flex flex-col items-start gap-1.5 max-w-[calc(100%-28px)] md:max-w-[calc(100%-296px)]">
        {/* Row 1: Translucent Obsidian Glass District & Chronometer Plaque */}
        <div className="relative crpg-hud-plate px-2.5 h-9 text-[#efe5d0] flex items-center gap-2.5">
          <span aria-hidden="true" className="crpg-brass-rim-sheen crpg-brass-rim-sheen-delayed" />
          <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px w-[5px] h-[5px] border-t border-l border-[#d8b770]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px w-[5px] h-[5px] border-t border-r border-[#d8b770]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px w-[5px] h-[5px] border-b border-l border-[#d8b770]/75" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px w-[5px] h-[5px] border-b border-r border-[#d8b770]/75" />

          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 h-5 shrink-0 flex items-center justify-center text-[#dfc07b]">
              <CrpgDistrictIcon mapId={mapId} className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[12.5px] font-semibold tracking-[0.06em] text-[#f6eedd]">
                {floorStatus.badge} · {floorStatus.title ?? activeQuarterLabel ?? mapDef.name.split('与')[0]}
              </span>
              <span aria-hidden="true" className="w-px h-3 bg-[#c59b45]/28 self-center" />
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[#bdb29d]">
                <CrpgPhaseIcon phase={clockInfo.phase.id} className="w-3 h-3 text-[#d5b166] shrink-0" />
                <span>{day}夜</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#e6c985] font-medium">{clockInfo.clock}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 border-l border-[#c59b45]/22 pl-2">
            {onOpenWorldMap && (
              <button
                type="button"
                onClick={onOpenWorldMap}
                title="全城手绘地图"
                className="px-2 py-0.5 text-[11px] font-medium text-[#e9ddbf] hover:text-[#fff3d6] hover:bg-[#c7a359]/14 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="w-3 h-3 text-[#d5b166]" />
                <span>地图</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onWaitNextPhase('街角静候')}
              title="静候至下一夜间时段"
              className="px-2 py-0.5 text-[11px] text-[#cfc4ae] hover:text-[#fff3d6] hover:bg-[#c7a359]/14 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3 h-3 text-[#d5b166]" />
              <span>静候</span>
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Directional Street Signpost Banner (auto-dismissing archival brass card) */}
      {!combatState && signpostBanner && (
        <div className="pointer-events-auto absolute top-24 left-3.5 z-20 crpg-hud-plate px-3.5 py-2.5 text-xs text-[#efe7d8] max-w-xs animate-fade-slide">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#c59b45]/25">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#f0d8a3]">
              <Compass className="w-3.5 h-3.5 text-[#d5b166] shrink-0" />
              <span>{signpostBanner.title}</span>
            </span>
            <button
              type="button"
              onClick={() => setSignpostBanner(null)}
              className="text-[10px] text-[#a99f8c] hover:text-[#f6eedd] cursor-pointer"
              aria-label="关闭路牌提示"
            >
              收起
            </button>
          </div>
          <ul className="mt-1.5 space-y-1 text-[11px] text-[#d9d0be]">
            {signpostBanner.directions.map((line, idx) => (
              <li key={idx} className="leading-snug">
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Corner Minimap (500x500 baked cartography window; click to open full city map) */}
      {!combatState && !activeEntityId && (
        <button
          type="button"
          onClick={() => onOpenWorldMap?.()}
          title="点击展开 500×500 全城舆图 [M]"
          className="hidden sm:flex flex-col absolute bottom-3.5 right-3.5 z-20 p-1 bg-[#14120f]/92 border border-[#c59b45]/55 shadow-[0_6px_18px_rgba(0,0,0,0.55)] hover:border-[#ebd08b] transition-colors cursor-pointer group"
        >
          <div className="relative w-[136px] h-[136px] overflow-hidden bg-[#161411]">
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-full h-full block"
            />
            <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono-num font-bold text-[#efd493] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              N
            </span>
          </div>
          <div className="mt-1 px-1 flex items-center justify-between text-[10px] font-mono-num text-[#c7bca7] group-hover:text-[#f6eedd]">
            <span className="truncate max-w-[92px]">
              {floorStatus.badge} · {floorStatus.title ?? activeQuarterLabel ?? mapDef.name.split('与')[0]}
            </span>
            <span className="text-[#d5b166]">M 全图</span>
          </div>
        </button>
      )}

      {/* Elevated Hover / Proximity Tooltip (Sits cleanly above Bottom-Center Floating Console, hidden in combat) */}
      {!combatState && (hoveredTarget || nearbyPrompt) && (
        <div className="pointer-events-none absolute bottom-[92px] left-1/2 -translate-x-1/2 z-20 crpg-hud-plate px-3.5 py-2 text-xs text-[#efe7d8] max-w-md animate-fade-slide">
          {hoveredTarget ? (
            <>
              <div className="font-bold text-[#f5efe2] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  {hoveredTarget.isGate ? (
                    <Lock className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                  ) : hoveredTarget.isBench ? (
                    <Clock className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                  ) : hoveredTarget.isSignpost ? (
                    <Compass className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                  ) : hoveredTarget.attitude ? (
                    <MessageSquare className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                  ) : (
                    <Search className="w-3.5 h-3.5 text-[#d4a359] shrink-0" />
                  )}
                  <span className="truncate">{hoveredTarget.name}</span>
                </span>
                {hoveredTarget.attitude && (
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      hoveredTarget.attitude.level === 'hostile'
                        ? 'text-[#ef8e85]'
                        : hoveredTarget.attitude.level === 'allied'
                        ? 'text-[#81cfa3]'
                        : 'text-[#d9b66c]'
                    }`}
                  >
                    {hoveredTarget.attitude.label}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#c2b8a3] mt-0.5">{hoveredTarget.subtitle}</div>
              {hoveredTarget.attitude && (
                <div className="text-[10.5px] text-[#a99f8c] mt-1.5 pt-1.5 border-t border-[#c59b45]/20">
                  {hoveredTarget.attitude.reason}
                </div>
              )}
            </>
          ) : (
            <div className="text-[#f0d8a3] inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
              <Search className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>按 E 或点击交互：{nearbyPrompt}</span>
            </div>
          )}
        </div>
      )}
      {/* 1940s Tram Station Timetable & Fast-Travel Board */}
      {!combatState && tramPanelStation && (
        <div
          className="fixed inset-0 z-40 bg-[#100e0b]/70 backdrop-blur-[1.5px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${tramPanelStation.name} 时刻与路线板`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setTramPanelStation(null);
          }}
        >
          <div className="w-full max-w-md broadsheet-surface overflow-hidden animate-fade-slide text-[#191714]">
            <div className="broadsheet-masthead px-4 py-3 text-[#f6eedb] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
                  <TrainFront className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold truncate">
                    {tramPanelStation.name}
                  </h3>
                  <p className="text-[11px] text-[#c4b89f] truncate">
                    {tramPanelStation.quarterLabel} · 城际电车线
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTramPanelStation(null)}
                className="px-2.5 py-1 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>关闭</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-3 notebook-ruled pl-8 max-h-[68vh] overflow-y-auto">
              <p className="text-xs text-[#4b4337] leading-relaxed">
                {tramPanelStation.description}
              </p>
              <div className="divide-y divide-dashed divide-[#9c8c72] border-y border-dashed border-[#9c8c72]">
                {CITY_TRAM_STATIONS.map((dest) => {
                  const isCurrent = dest.id === tramPanelStation.id;
                  const travelMins = isCurrent
                    ? 0
                    : computeTramTravelMinutes(tramPanelStation, dest);
                  return (
                    <div
                      key={dest.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#191714] truncate">
                          {dest.name}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#635847] mt-0.5 truncate">
                          {dest.quarterLabel}
                          <span aria-hidden="true"> · </span>
                          {isCurrent ? '当前停靠站' : `预计 ${travelMins} 分钟`}
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="text-[11px] font-semibold text-[#8c2e26] shrink-0 whitespace-nowrap">
                          在此站台
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTramPanelStation(null);
                            onTramTravel?.(dest, travelMins);
                          }}
                          className="px-3 py-1.5 text-[11px] font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer whitespace-nowrap shrink-0"
                        >
                          前往
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
