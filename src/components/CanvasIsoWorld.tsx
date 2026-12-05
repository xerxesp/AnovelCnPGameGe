import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Crosshair, Eye, Minus, Plus } from 'lucide-react';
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
  getActiveEntitiesForMap,
  type TimePhaseVisuals,
} from '../engine/clockSchedule';
import {
  DISTRICT_BLUEPRINTS,
  type DistrictGridBlueprint,
  type IsoProp,
  type TileType,
} from '../engine/districtMaps';
import type { NpcAttitudeResult } from '../engine/worldEchoEngine';
import { playFootstep } from '../utils/sound';

interface CanvasIsoWorldProps {
  mapId: MapId;
  unlockedMaps: Set<MapId>;
  playerGridPos: GridPoint;
  onSyncPlayerPos: (pos: GridPoint) => void;
  onInteractEntity: (entity: MapEntityDef) => void;
  onWaitNextPhase: (sourceLabel?: string) => void;
  day: number;
  minutes: number;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  interactedEntities: Set<string>;
  verifiedTargetIds: Set<string>;
  completedBranchKeys: Set<string>;
  activeEntityId: string | null;
  npcAttitudes?: Record<string, NpcAttitudeResult>;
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
}

/**
 * Smoothly interpolate live patrolling NPC coordinates between their schedule anchor
 * and patrol waypoint (with brief pauses at both ends).
 */
function getLiveEntityPos(
  ent: ResolvedEntity,
  nowMs: number,
  isTalking: boolean
): { gx: number; gy: number; isMoving: boolean } {
  if (!ent.patrolPos || isTalking) {
    return { gx: ent.gx, gy: ent.gy, isMoving: false };
  }
  const seed = (ent.gx * 1.37 + ent.gy * 0.91) % (Math.PI * 2);
  const raw = 0.5 - 0.5 * Math.cos(nowMs * 0.00042 + seed);
  // Clamp ends slightly so NPCs naturally pause at each patrol stop
  const t = Math.max(0, Math.min(1, (raw - 0.14) / 0.72));
  const isMoving = t > 0.01 && t < 0.99;
  return {
    gx: ent.gx + (ent.patrolPos.x - ent.gx) * t,
    gy: ent.gy + (ent.patrolPos.y - ent.gy) * t,
    isMoving,
  };
}

interface ClickRipple {
  gx: number;
  gy: number;
  bornAt: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface RainSplash {
  gx: number;
  gy: number;
  phase: number;
  speed: number;
}

interface RenderItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D, now: number) => void;
}

const TILE_PALETTES: Record<
  TileType,
  { fillA: string; fillB: string; stroke: string; specular?: string }
> = {
  cobble: { fillA: '#1d242e', fillB: '#192029', stroke: 'rgba(130, 152, 178, 0.09)', specular: 'rgba(218, 188, 134, 0.05)' },
  stone: { fillA: '#262d36', fillB: '#222831', stroke: 'rgba(182, 192, 204, 0.11)' },
  wood: { fillA: '#2f241d', fillB: '#291f19', stroke: 'rgba(186, 150, 108, 0.14)' },
  mud: { fillA: '#1a1f1d', fillB: '#161b19', stroke: 'rgba(92, 114, 98, 0.08)' },
  carpet: { fillA: '#332022', fillB: '#2c1b1d', stroke: 'rgba(196, 154, 94, 0.16)' },
  grate: { fillA: '#1c2326', fillB: '#161d20', stroke: 'rgba(110, 156, 144, 0.16)' },
  water: { fillA: '#0d1924', fillB: '#0b1620', stroke: 'rgba(98, 146, 174, 0.12)' },
  wall: { fillA: '#12161c', fillB: '#101419', stroke: 'rgba(255, 255, 255, 0.03)' },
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
  strokeColor = 'rgba(8, 11, 16, 0.55)'
) {
  // Four base corners in grid space
  const pN = gridToIso(gx, gy);
  const pE = gridToIso(gx + wTiles, gy);
  const pS = gridToIso(gx + wTiles, gy + dTiles);
  const pW = gridToIso(gx, gy + dTiles);

  // Offset vertically so tile center aligns nicely with tile diamonds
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
  ctx.lineWidth = 1;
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
  ctx.strokeStyle = 'rgba(214, 198, 168, 0.14)';
  ctx.stroke();

  return { nX, nY, eX, eY, sX, sY, wX, wY };
}

function drawProp(ctx: CanvasRenderingContext2D, prop: IsoProp, now: number, lampGlow: number) {
  const w = prop.w ?? 1;
  const d = prop.d ?? 1;
  const h = prop.h ?? 40;

  if (prop.kind === 'house' || prop.kind === 'ship_cabin') {
    const wall = prop.wallColor ?? '#343a42';
    const roof = prop.roofColor ?? '#212730';
    const box = drawIsoBox(
      ctx,
      prop.gx,
      prop.gy,
      w,
      d,
      h,
      roof,
      wall,
      '#262b33'
    );

    // Subtle roof cornice overhang line
    ctx.strokeStyle = 'rgba(220, 200, 168, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(box.wX, box.wY - h);
    ctx.lineTo(box.sX, box.sY - h);
    ctx.lineTo(box.eX, box.eY - h);
    ctx.stroke();

    // Warm lit mullion windows on the south-west (left) and south-east (right) walls
    if (prop.litWindows) {
      const pulse = 0.85 + Math.sin(now * 0.002 + prop.gx) * 0.08;
      const winColor = `rgba(228, 174, 88, ${(0.55 * lampGlow * pulse).toFixed(2)})`;
      const floors = h > 100 ? 2 : 1;
      for (let fl = 0; fl < floors; fl++) {
        const yFrac = fl === 0 ? 0.42 : 0.75;
        const winCount = Math.max(1, Math.min(3, w - 1));
        for (let i = 0; i < winCount; i++) {
          const t = (i + 0.5) / winCount;
          const wx = box.wX + (box.sX - box.wX) * t;
          const wy = box.wY + (box.sY - box.wY) * t - h * yFrac;
          ctx.fillStyle = winColor;
          ctx.beginPath();
          ctx.moveTo(wx - 6, wy - 9);
          ctx.lineTo(wx + 6, wy - 6);
          ctx.lineTo(wx + 6, wy + 7);
          ctx.lineTo(wx - 6, wy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(28, 22, 16, 0.7)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    return;
  }

  if (prop.kind === 'pillar' || prop.kind === 'wall_block') {
    const col = prop.wallColor ?? '#44484d';
    drawIsoBox(ctx, prop.gx, prop.gy, w, d, h, '#52565c', col, '#2c3036');
    return;
  }

  if (prop.kind === 'table') {
    drawIsoBox(ctx, prop.gx, prop.gy, w, d, h, '#5a4331', '#3f2e21', '#2f2218');
    // Scattered parchment sheets on conference table
    const center = gridToIso(prop.gx + w * 0.5, prop.gy + d * 0.5);
    ctx.fillStyle = '#d8ccb4';
    ctx.fillRect(center.x - 14, center.y - h - 18, 12, 7);
    ctx.fillStyle = '#c8baa0';
    ctx.fillRect(center.x + 5, center.y - h - 14, 11, 7);
    return;
  }

  if (prop.kind === 'crate') {
    drawIsoBox(ctx, prop.gx + 0.15, prop.gy + 0.15, 0.7, 0.7, h, '#59422e', '#413021', '#2e2116');
    return;
  }

  if (prop.kind === 'statue') {
    // Cracked civic monument plinth
    const box = drawIsoBox(ctx, prop.gx, prop.gy, w, d, 24, '#565c64', '#3f454d', '#2b3038');
    // Broken upper torso shard
    const cx = (box.nX + box.sX) * 0.5;
    const cy = (box.nY + box.sY) * 0.5 - 24;
    ctx.fillStyle = '#6c727a';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx - 9, cy - 30);
    ctx.lineTo(cx + 3, cy - 36);
    ctx.lineTo(cx + 12, cy - 18);
    ctx.lineTo(cx + 14, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#181c22';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Fracture line
    ctx.strokeStyle = '#b84a45';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 22);
    ctx.lineTo(cx + 4, cy - 11);
    ctx.lineTo(cx + 1, cy - 2);
    ctx.stroke();
    return;
  }

  if (prop.kind === 'bench') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stone/wood bench slats
    drawIsoBox(ctx, prop.gx + 0.15, prop.gy + 0.25, 0.75, 0.45, 11, '#5d5448', '#3c362e', '#2a2620');
    // Cast-iron backrest bar
    ctx.strokeStyle = '#2b3138';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 16, p.y - 16);
    ctx.lineTo(p.x + 12, p.y - 23);
    ctx.stroke();
    return;
  }

  if (prop.kind === 'gaslamp') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const flicker = 0.92 + Math.sin(now * 0.008 + prop.gx * 3.1) * 0.08;
    // Base shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cast-iron pedestal & pole
    ctx.strokeStyle = '#242b33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - h);
    ctx.stroke();
    ctx.strokeStyle = '#475361';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 1, p.y - 4);
    ctx.lineTo(p.x - 1, p.y - h);
    ctx.stroke();
    // Glowing amber lantern glass
    ctx.fillStyle = `rgba(248, 204, 118, ${(0.9 * flicker).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - h - 2);
    ctx.lineTo(p.x + 6, p.y - h - 2);
    ctx.lineTo(p.x + 4, p.y - h + 9);
    ctx.lineTo(p.x - 4, p.y - h + 9);
    ctx.closePath();
    ctx.fill();
    // Finial cap
    ctx.fillStyle = '#1d2228';
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y - h - 2);
    ctx.lineTo(p.x, p.y - h - 10);
    ctx.lineTo(p.x + 8, p.y - h - 2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (prop.kind === 'tree') {
    const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
    const sway = Math.sin(now * 0.0014 + prop.gx) * 2;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gnarled trunk
    ctx.strokeStyle = '#2c2520';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + sway * 0.3, p.y - h * 0.62);
    ctx.stroke();
    // Layered shadowy dark-teal/olive nocturnal canopy
    const puffs = [
      { ox: -14, oy: -h * 0.62, r: 19, c: '#192624' },
      { ox: 14, oy: -h * 0.66, r: 18, c: '#15211f' },
      { ox: 0, oy: -h * 0.82, r: 22, c: '#21312e' },
    ];
    for (const puff of puffs) {
      ctx.fillStyle = puff.c;
      ctx.beginPath();
      ctx.arc(p.x + puff.ox + sway, p.y + puff.oy, puff.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayerInvestigator(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  facingX: number,
  isWalking: boolean,
  now: number
) {
  const p = gridToIso(gx + 0.5, gy + 0.5);
  const bob = isWalking ? Math.abs(Math.sin(now * 0.015)) * 4.5 : Math.sin(now * 0.003) * 1;
  const dir = facingX >= 0 ? 1 : -1;

  // Ground shadow & warm lantern reflection ring
  ctx.fillStyle = 'rgba(218, 166, 86, 0.16)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs stride
  const stride = isWalking ? Math.sin(now * 0.015) * 4 : 0;
  ctx.strokeStyle = '#1b1e24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - 3, p.y - 10 - bob);
  ctx.lineTo(p.x - 4 - stride, p.y + 1);
  ctx.moveTo(p.x + 3, p.y - 10 - bob);
  ctx.lineTo(p.x + 4 + stride, p.y + 1);
  ctx.stroke();

  // Long dark charcoal trenchcoat
  ctx.fillStyle = '#232a34';
  ctx.beginPath();
  ctx.moveTo(p.x - 10, p.y - 6 - bob);
  ctx.lineTo(p.x - 7, p.y - 29 - bob);
  ctx.lineTo(p.x + 7, p.y - 29 - bob);
  ctx.lineTo(p.x + 11, p.y - 6 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8b99aa';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Amber scarf collar
  ctx.fillStyle = '#c89448';
  ctx.fillRect(p.x - 4, p.y - 31 - bob, 8, 4);

  // Head & fedora hat
  ctx.fillStyle = '#e5d4bc';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 35 - bob, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Wide fedora brim
  ctx.fillStyle = '#161a20';
  ctx.beginPath();
  ctx.ellipse(p.x + dir * 1, p.y - 39 - bob, 10, 3.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y - 40 - bob, 5.5, Math.PI, 0);
  ctx.fill();

  // Hand-held brass lantern on leading side
  const lx = p.x + dir * 12;
  const ly = p.y - 18 - bob;
  ctx.fillStyle = '#f8cb74';
  ctx.beginPath();
  ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8e6224';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawWorldEntity(
  ctx: CanvasRenderingContext2D,
  ent: ResolvedEntity,
  liveGx: number,
  liveGy: number,
  isPatrolling: boolean,
  isHovered: boolean,
  isActive: boolean,
  now: number
) {
  const p = gridToIso(liveGx + 0.5, liveGy + 0.5);
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);

  // Special rotating branch quest beacon ring
  if (ent.hasBranchBeacon) {
    ctx.strokeStyle = `rgba(218, 168, 86, ${(0.55 + pulse * 0.4).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 22 + pulse * 4, 10 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hover or active selection halo
  if (isHovered || isActive) {
    ctx.strokeStyle = isActive ? '#e6b25c' : 'rgba(232, 222, 203, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 18, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (ent.def.kind === 'npc') {
    const idle = isPatrolling
      ? Math.abs(Math.sin(now * 0.011 + ent.gx)) * 2.4
      : Math.sin(now * 0.0026 + ent.gx * 1.7) * 1.2;
    const accent = ent.def.accent ?? '#4e7a8c';

    // Subtle ground attitude ring when Truth Canvas / factions shift NPC to hostile or allied
    if (ent.attitude && (ent.attitude.level === 'hostile' || ent.attitude.level === 'allied')) {
      ctx.strokeStyle = ent.attitude.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1.5, 16, 7.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Coat silhouette
    ctx.fillStyle = '#1b2028';
    ctx.beginPath();
    ctx.moveTo(p.x - 9, p.y - 2);
    ctx.lineTo(p.x - 6, p.y - 26 - idle);
    ctx.lineTo(p.x + 6, p.y - 26 - idle);
    ctx.lineTo(p.x + 9, p.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Head & monogram seal above shoulder
    ctx.fillStyle = '#ddd0bc';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 31 - idle, 5, 0, Math.PI * 2);
    ctx.fill();

    // Accent badge circle
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 45 - idle, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2e8d5';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#f7f1e3';
    ctx.font = 'bold 10px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ent.def.monogram ?? '人', p.x, p.y - 44.5 - idle);
    return;
  }

  if (ent.def.kind === 'dossier') {
    const bob = Math.sin(now * 0.004 + ent.gx) * 2.5;
    ctx.fillStyle = 'rgba(218, 168, 86, 0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Archival parchment folio icon
    ctx.fillStyle = ent.hasUnreadDossier ? '#f2e5c6' : '#a89f8e';
    ctx.fillRect(p.x - 9, p.y - 24 + bob, 18, 22);
    ctx.strokeStyle = ent.hasUnreadDossier ? '#c88c32' : '#585247';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x - 9, p.y - 24 + bob, 18, 22);

    // Wax seal dot on folder
    ctx.fillStyle = '#9a342e';
    ctx.beginPath();
    ctx.arc(p.x + 3, p.y - 9 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (ent.def.kind === 'portal') {
    const glow = 0.45 + pulse * 0.35;
    ctx.fillStyle = `rgba(212, 163, 89, ${glow.toFixed(2)})`;
    drawIsoDiamond(ctx, p.x, p.y, 44, 22);
    ctx.fill();
    ctx.strokeStyle = '#f2dca9';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Upright archway chevrons
    ctx.strokeStyle = '#f5e6c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 14);
    ctx.lineTo(p.x, p.y - 21);
    ctx.lineTo(p.x + 6, p.y - 14);
    ctx.stroke();
    return;
  }

  // Physical Clue Object
  ctx.fillStyle = ent.isInteracted ? 'rgba(92, 138, 124, 0.24)' : 'rgba(212, 163, 89, 0.26)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ent.isInteracted ? '#5fa08f' : '#e0aa53';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Diamond clue marker floating subtly above object
  const bob = Math.sin(now * 0.0045 + ent.gy) * 2;
  ctx.fillStyle = ent.isInteracted ? '#4f8a7b' : '#d4a359';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 26 + bob);
  ctx.lineTo(p.x + 7, p.y - 17 + bob);
  ctx.lineTo(p.x, p.y - 8 + bob);
  ctx.lineTo(p.x - 7, p.y - 17 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f7f1e3';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

export const CanvasIsoWorld: React.FC<CanvasIsoWorldProps> = ({
  mapId,
  unlockedMaps,
  playerGridPos,
  onSyncPlayerPos,
  onInteractEntity,
  onWaitNextPhase,
  day,
  minutes,
  collectedDossiers,
  extractedPassages,
  interactedEntities,
  verifiedTargetIds,
  completedBranchKeys,
  activeEntityId,
  npcAttitudes,
  controlsDisabled,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [inspectHighlight, setInspectHighlight] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [hoveredTarget, setHoveredTarget] = useState<{
    id: string;
    name: string;
    subtitle: string;
    attitude?: NpcAttitudeResult;
    isBench?: boolean;
  } | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);

  const blueprint: DistrictGridBlueprint = DISTRICT_BLUEPRINTS[mapId];
  const mapDef = CRPG_MAPS[mapId];
  const clockInfo = useMemo(() => formatNocturnalClock(day, minutes), [day, minutes]);

  // Resolve all visible entities for this district + cross-district scheduled NPC visitors
  const resolvedEntities: ResolvedEntity[] = useMemo(() => {
    const phaseId = clockInfo.phase.id;
    const activeList = getActiveEntitiesForMap(mapId, CRPG_MAPS, phaseId, unlockedMaps);

    return activeList.map(({ def, scheduledPos, patrolPos, scheduleNote, isVisiting }) => {
      const base = blueprint.entityPositions[def.id] ?? blueprint.spawn;
      const rawPt = scheduledPos ?? base;
      const safePt = findNearestWalkable(blueprint.walkable, rawPt, base, 4) ?? base;
      const safePatrol = patrolPos
        ? findNearestWalkable(blueprint.walkable, patrolPos, safePt, 3) ?? undefined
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
      };
    });
  }, [
    mapId,
    unlockedMaps,
    blueprint,
    clockInfo.phase.id,
    verifiedTargetIds,
    completedBranchKeys,
    collectedDossiers,
    extractedPassages,
    interactedEntities,
    npcAttitudes,
  ]);

  // Mutable animation & simulation refs (kept outside React render loop for silky 60fps)
  const simRef = useRef({
    px: playerGridPos.x,
    py: playerGridPos.y,
    facingX: 1,
    path: [] as GridPoint[],
    pendingInteract: null as null | { type: 'entity'; entity: ResolvedEntity } | { type: 'bench' },
    camX: 0,
    camY: 0,
    camPanOffsetX: 0,
    camPanOffsetY: 0,
    isDraggingCam: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    hoverTile: null as GridPoint | null,
    hoverEntityId: null as string | null,
    hoverBench: false,
    ripples: [] as ClickRipple[],
    keysDown: new Set<string>(),
    lastSyncAt: 0,
    lastMapId: mapId,
  });

  // Reset position, path, and snap camera whenever map changes
  useEffect(() => {
    const sim = simRef.current;
    sim.px = playerGridPos.x;
    sim.py = playerGridPos.y;
    sim.path = [];
    sim.pendingInteract = null;
    sim.camPanOffsetX = 0;
    sim.camPanOffsetY = 0;
    const iso = gridToIso(playerGridPos.x + 0.5, playerGridPos.y + 0.5);
    sim.camX = iso.x;
    sim.camY = iso.y;
    sim.lastMapId = mapId;
  }, [mapId]);

  // Keep latest props accessible inside requestAnimationFrame without restarting loop
  const latestRef = useRef({
    blueprint,
    resolvedEntities,
    phase: clockInfo.phase as TimePhaseVisuals,
    zoom,
    inspectHighlight,
    activeEntityId,
    controlsDisabled,
    onSyncPlayerPos,
    onInteractEntity,
    onWaitNextPhase,
  });

  latestRef.current = {
    blueprint,
    resolvedEntities,
    phase: clockInfo.phase,
    zoom,
    inspectHighlight,
    activeEntityId,
    controlsDisabled,
    onSyncPlayerPos,
    onInteractEntity,
    onWaitNextPhase,
  };

  // Weather particle pools
  const weatherRef = useRef<{ drops: RainDrop[]; splashes: RainSplash[] }>({
    drops: Array.from({ length: 95 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      len: 12 + Math.random() * 14,
      speed: 520 + Math.random() * 260,
      alpha: 0.14 + Math.random() * 0.22,
    })),
    splashes: Array.from({ length: 18 }, () => ({
      gx: 3 + Math.random() * 17,
      gy: 4 + Math.random() * 16,
      phase: Math.random(),
      speed: 0.8 + Math.random() * 0.9,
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

  // Hit-test entities & bench in screen/world space (uses live patrolling NPC positions!)
  const hitTestInteractive = useCallback((wx: number, wy: number) => {
    const { resolvedEntities: ents, blueprint: bp, activeEntityId: activeId } = latestRef.current;
    const nowMs = performance.now();
    const withLive = ents.map((ent) => ({
      ent,
      live: getLiveEntityPos(ent, nowMs, activeId === ent.def.id),
    }));
    const sorted = withLive.sort((a, b) => b.live.gx + b.live.gy - (a.live.gx + a.live.gy));
    for (const { ent, live } of sorted) {
      const p = gridToIso(live.gx + 0.5, live.gy + 0.5);
      const dx = wx - p.x;
      const dy = wy - (p.y - 20);
      if (Math.hypot(dx * 0.9, dy * 0.72) <= 28) {
        return { type: 'entity' as const, entity: ent };
      }
    }
    // Check rest bench
    const bpPos = gridToIso(bp.bench.gx + 0.5, bp.bench.gy + 0.5);
    if (Math.hypot(wx - bpPos.x, wy - (bpPos.y - 10)) <= 26) {
      return { type: 'bench' as const };
    }
    return null;
  }, []);

  // Trigger walk-and-interact or immediate interaction
  const commandInteract = useCallback(
    (target: { type: 'entity'; entity: ResolvedEntity } | { type: 'bench' }) => {
      const sim = simRef.current;
      const { blueprint: bp, activeEntityId: activeId } = latestRef.current;
      const livePos =
        target.type === 'entity'
          ? getLiveEntityPos(target.entity, performance.now(), activeId === target.entity.def.id)
          : { gx: bp.bench.gx, gy: bp.bench.gy };
      const tx = livePos.gx;
      const ty = livePos.gy;
      const dist = Math.hypot(sim.px - tx, sim.py - ty);

      if (dist <= 2.15) {
        sim.path = [];
        sim.pendingInteract = null;
        if (target.type === 'entity') {
          latestRef.current.onInteractEntity(target.entity.def);
        } else {
          latestRef.current.onWaitNextPhase(bp.bench.name);
        }
        return;
      }

      const goal = findNearestWalkable(bp.walkable, { x: tx, y: ty }, { x: sim.px, y: sim.py }, 4);
      if (!goal) return;
      const path = findAStarPath(bp.walkable, { x: sim.px, y: sim.py }, goal);
      sim.path = path;
      sim.pendingInteract = target;
      sim.camPanOffsetX = 0;
      sim.camPanOffsetY = 0;
      sim.ripples.push({ gx: goal.x, gy: goal.y, bornAt: performance.now() });
    },
    []
  );

  // Keyboard controls: WASD / Arrows walking, Space Inspect Highlight, E Interact nearest
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (latestRef.current.controlsDisabled) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        setInspectHighlight((v) => !v);
        return;
      }
      if (k === 'e') {
        e.preventDefault();
        const sim = simRef.current;
        const { resolvedEntities: ents, blueprint: bp } = latestRef.current;
        let bestDist = 2.6;
        let bestTarget: null | { type: 'entity'; entity: ResolvedEntity } | { type: 'bench' } = null;
        for (const ent of ents) {
          const d = Math.hypot(sim.px - ent.gx, sim.py - ent.gy);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = { type: 'entity', entity: ent };
          }
        }
        const benchDist = Math.hypot(sim.px - bp.bench.gx, sim.py - bp.bench.gy);
        if (benchDist < bestDist) {
          bestTarget = { type: 'bench' };
        }
        if (bestTarget) commandInteract(bestTarget);
        return;
      }

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        simRef.current.keysDown.add(k);
        simRef.current.path = [];
        simRef.current.pendingInteract = null;
        simRef.current.camPanOffsetX = 0;
        simRef.current.camPanOffsetY = 0;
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
  }, [commandInteract]);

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
        blueprint: bp,
        resolvedEntities: ents,
        phase,
        zoom: z,
        inspectHighlight: showAllLabels,
        activeEntityId: activeId,
        controlsDisabled: disabled,
      } = latestRef.current;

      const sim = simRef.current;
      let isWalking = false;

      // 1. Update player movement (Keyboard OR A* Path)
      if (!disabled) {
        const moveSpeed = 5.4; // tiles per second
        let vx = 0;
        let vy = 0;
        if (sim.keysDown.has('w') || sim.keysDown.has('arrowup')) {
          vx -= 1;
          vy -= 1;
        }
        if (sim.keysDown.has('s') || sim.keysDown.has('arrowdown')) {
          vx += 1;
          vy += 1;
        }
        if (sim.keysDown.has('a') || sim.keysDown.has('arrowleft')) {
          vx -= 1;
          vy += 1;
        }
        if (sim.keysDown.has('d') || sim.keysDown.has('arrowright')) {
          vx += 1;
          vy -= 1;
        }

        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          const stepX = (vx / len) * moveSpeed * dt;
          const stepY = (vy / len) * moveSpeed * dt;
          const nextX = sim.px + stepX;
          const nextY = sim.py + stepY;

          // Slide cleanly along tile collision edges
          const canX = bp.walkable[Math.round(sim.py)]?.[Math.round(nextX)];
          const canY = bp.walkable[Math.round(nextY)]?.[Math.round(sim.px)];
          if (canX) sim.px = nextX;
          if (canY) sim.py = nextY;

          const isoDelta = gridToIso(stepX, stepY);
          if (Math.abs(isoDelta.x) > 0.01) sim.facingX = isoDelta.x;
          isWalking = Boolean(canX || canY);
        } else if (sim.path.length > 0) {
          const wp = sim.path[0];
          const dx = wp.x - sim.px;
          const dy = wp.y - sim.py;
          const dist = Math.hypot(dx, dy);
          const step = moveSpeed * dt;

          if (dist <= step) {
            sim.px = wp.x;
            sim.py = wp.y;
            sim.path.shift();
          } else {
            sim.px += (dx / dist) * step;
            sim.py += (dy / dist) * step;
            const isoDelta = gridToIso(dx, dy);
            if (Math.abs(isoDelta.x) > 0.01) sim.facingX = isoDelta.x;
          }
          isWalking = true;

          // Arrived at path end -> fire pending interaction if any
          if (sim.path.length === 0 && sim.pendingInteract) {
            const pending = sim.pendingInteract;
            sim.pendingInteract = null;
            if (pending.type === 'entity') {
              latestRef.current.onInteractEntity(pending.entity.def);
            } else {
              latestRef.current.onWaitNextPhase(bp.bench.name);
            }
          }
        }

        if (isWalking) {
          const tile = bp.tiles[Math.round(sim.py)]?.[Math.round(sim.px)];
          playFootstep(tile === 'wood' ? 'wood' : 'stone');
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

      // Check nearby interactive entity for contextual E-key hint (throttled)
      if (now - lastPromptCheck > 220) {
        lastPromptCheck = now;
        let closestName: string | null = null;
        let bestD = 2.4;
        for (const ent of ents) {
          const live = getLiveEntityPos(ent, now, activeId === ent.def.id);
          const d = Math.hypot(sim.px - live.gx, sim.py - live.gy);
          if (d < bestD) {
            bestD = d;
            closestName = ent.def.name;
          }
        }
        const benchD = Math.hypot(sim.px - bp.bench.gx, sim.py - bp.bench.gy);
        if (benchD < bestD) closestName = bp.bench.name;
        setNearbyPrompt((prev) => (prev === closestName ? prev : closestName));
      }

      // 2. Smooth spring-damped camera tracking
      const playerIso = gridToIso(sim.px + 0.5, sim.py + 0.5);
      const camLerp = 1 - Math.exp(-7.5 * dt);
      sim.camX += (playerIso.x - sim.camX) * camLerp;
      sim.camY += (playerIso.y - sim.camY) * camLerp;

      // 3. Draw main scene
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Nocturnal sky/abyss backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      skyGrad.addColorStop(0, phase.skyTop);
      skyGrad.addColorStop(1, phase.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // World camera transform
      const camCenterX = sim.camX + sim.camPanOffsetX;
      const camCenterY = sim.camY + sim.camPanOffsetY;
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(z, z);
      ctx.translate(-camCenterX, -camCenterY);

      // 3A. Draw 24x24 Isometric Terrain Grid
      for (let gy = 0; gy < bp.size; gy++) {
        for (let gx = 0; gx < bp.size; gx++) {
          const tile = bp.tiles[gy][gx];
          if (tile === 'void') continue;
          const p = gridToIso(gx + 0.5, gy + 0.5);
          // Quick frustum cull
          const sx = (p.x - camCenterX) * z + viewW * 0.5;
          const sy = (p.y - camCenterY) * z + viewH * 0.5;
          if (sx < -100 || sx > viewW + 100 || sy < -80 || sy > viewH + 80) continue;

          const pal = TILE_PALETTES[tile];
          const alt = (gx + gy) % 2 === 0;
          drawIsoDiamond(ctx, p.x, p.y);
          ctx.fillStyle = alt ? pal.fillA : pal.fillB;
          ctx.fill();
          ctx.strokeStyle = pal.stroke;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Surface micro-details
          if (tile === 'water') {
            const wave = Math.sin(now * 0.002 + gx * 0.8 + gy * 0.6) * 4;
            ctx.strokeStyle = 'rgba(138, 186, 212, 0.14)';
            ctx.beginPath();
            ctx.moveTo(p.x - 10 + wave, p.y - 1);
            ctx.lineTo(p.x + 10 + wave, p.y - 1);
            ctx.stroke();
          } else if (tile === 'wood') {
            ctx.strokeStyle = 'rgba(12, 8, 5, 0.25)';
            ctx.beginPath();
            ctx.moveTo(p.x - 14, p.y - 5);
            ctx.lineTo(p.x + 14, p.y + 9);
            ctx.stroke();
          } else if (tile === 'grate') {
            ctx.strokeStyle = 'rgba(116, 174, 160, 0.2)';
            ctx.beginPath();
            ctx.moveTo(p.x - 10, p.y);
            ctx.lineTo(p.x + 10, p.y);
            ctx.moveTo(p.x, p.y - 5);
            ctx.lineTo(p.x, p.y + 5);
            ctx.stroke();
          }
        }
      }

      // 3B. Ground puddles reflecting warm gaslamps
      for (const prop of bp.props) {
        if (prop.kind !== 'puddle') continue;
        const p = gridToIso(prop.gx + 0.5, prop.gy + 0.5);
        ctx.fillStyle = 'rgba(16, 28, 40, 0.72)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 26, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(218, 178, 108, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3C. Hover walkable tile highlight
      if (sim.hoverTile && !sim.hoverEntityId && !sim.hoverBench) {
        const hx = Math.round(sim.hoverTile.x);
        const hy = Math.round(sim.hoverTile.y);
        if (bp.walkable[hy]?.[hx]) {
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

      // 3E. Y-Sort Depth Occlusion Pass (Architecture + Entities + Player)
      const renderQueue: RenderItem[] = [];

      for (const prop of bp.props) {
        if (prop.kind === 'puddle') continue;
        const w = prop.w ?? 1;
        const d = prop.d ?? 1;
        const depth = prop.gx + w - 0.1 + (prop.gy + d - 0.1);
        renderQueue.push({
          depth,
          draw: (c, t) => drawProp(c, prop, t, phase.lampIntensity),
        });
      }

      for (const ent of ents) {
        const live = getLiveEntityPos(ent, now, activeId === ent.def.id);
        renderQueue.push({
          depth: live.gx + live.gy + 0.85,
          draw: (c, t) =>
            drawWorldEntity(
              c,
              ent,
              live.gx,
              live.gy,
              live.isMoving,
              sim.hoverEntityId === ent.def.id,
              activeId === ent.def.id,
              t
            ),
        });
      }

      renderQueue.push({
        depth: sim.px + sim.py + 0.88,
        draw: (c, t) => drawPlayerInvestigator(c, sim.px, sim.py, sim.facingX, isWalking, t),
      });

      renderQueue.sort((a, b) => a.depth - b.depth);
      for (const item of renderQueue) {
        item.draw(ctx, now);
      }

      // Ground raindrop splash ripples
      if (!reducedMotion && phase.rainIntensity > 0.15) {
        for (const sp of weatherRef.current.splashes) {
          sp.phase += dt * sp.speed * (0.6 + phase.rainIntensity);
          if (sp.phase >= 1) {
            sp.phase = 0;
            sp.gx = 3 + Math.random() * 17;
            sp.gy = 4 + Math.random() * 16;
          }
          const spIso = gridToIso(sp.gx, sp.gy);
          ctx.strokeStyle = `rgba(196, 214, 232, ${((1 - sp.phase) * 0.25 * phase.rainIntensity).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(spIso.x, spIso.y, 2 + sp.phase * 10, 1 + sp.phase * 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore(); // End world-space transform

      // 4. Offscreen Dynamic Lighting & Darkness Mask Pass
      const lCtx = lightCanvas.getContext('2d');
      if (lCtx) {
        lCtx.clearRect(0, 0, viewW, viewH);
        const [sr, sg, sb] = phase.shadowTint;
        lCtx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${phase.darknessAlpha})`;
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
          g.addColorStop(0.55, `rgba(0,0,0,${(strength * 0.52).toFixed(2)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          lCtx.fillStyle = g;
          lCtx.beginPath();
          lCtx.arc(sx, sy, r, 0, Math.PI * 2);
          lCtx.fill();
        };

        // Player moving hand-lantern aura
        const lanternFlicker = 0.96 + Math.sin(now * 0.011) * 0.04;
        punchLight(sim.px + 0.5, sim.py + 0.5, 185 * lanternFlicker, 0.95);

        // Static district gaslamps & lit windows
        for (const light of bp.lights) {
          const flick = light.flicker
            ? 0.93 + Math.sin(now * 0.007 + light.gx * 2.3) * 0.07
            : 1;
          punchLight(light.gx, light.gy, light.radius * flick * phase.lampIntensity, light.intensity);
        }

        // Subtle visibility aura around active branch beacons & dossiers
        for (const ent of ents) {
          if (ent.hasBranchBeacon || ent.hasUnreadDossier || ent.def.kind === 'portal') {
            punchLight(ent.gx + 0.5, ent.gy + 0.5, 86, 0.62);
          }
        }

        lCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);

        // Additive warm glow cones over lamps & player lantern
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const drawGlow = (gx: number, gy: number, rWorld: number, color: string, alpha: number) => {
          const iso = gridToIso(gx, gy);
          const sx = (iso.x - camCenterX) * z + viewW * 0.5;
          const sy = (iso.y - camCenterY) * z + viewH * 0.5 - 12 * z;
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

        drawGlow(sim.px + 0.5, sim.py + 0.5, 110, 'rgba(236, 174, 82, 0.42)', 0.42);
        for (const light of bp.lights) {
          drawGlow(
            light.gx,
            light.gy,
            light.radius * 0.72,
            light.color,
            0.16 * phase.lampIntensity
          );
        }
        ctx.restore();
      }

      // 5. Drifting Harbor Fog & Slanted Rain Layer
      if (phase.fogIntensity > 0.1) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const drift = reducedMotion ? i * 240 : ((now * (0.012 + i * 0.005) + i * 380) % (viewW + 520)) - 260;
          const fy = viewH * (0.22 + i * 0.28);
          const fogGrad = ctx.createRadialGradient(drift, fy, 20, drift, fy, 280);
          fogGrad.addColorStop(0, `rgba(176, 194, 210, ${(0.08 * phase.fogIntensity).toFixed(3)})`);
          fogGrad.addColorStop(1, 'rgba(176, 194, 210, 0)');
          ctx.fillStyle = fogGrad;
          ctx.fillRect(0, 0, viewW, viewH);
        }
        ctx.restore();
      }

      if (!reducedMotion && phase.rainIntensity > 0.08) {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 206, 224, 0.35)';
        ctx.lineWidth = 1;
        const activeCount = Math.floor(weatherRef.current.drops.length * phase.rainIntensity);
        for (let i = 0; i < activeCount; i++) {
          const drop = weatherRef.current.drops[i];
          drop.x -= drop.speed * 0.24 * dt;
          drop.y += drop.speed * dt;
          if (drop.y > viewH + 20 || drop.x < -20) {
            drop.x = Math.random() * (viewW + 180);
            drop.y = -20 - Math.random() * 80;
          }
          ctx.globalAlpha = drop.alpha * phase.rainIntensity;
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - drop.len * 0.24, drop.y + drop.len);
          ctx.stroke();
        }
        ctx.restore();
      }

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

        ctx.fillStyle = prominent ? 'rgba(18, 23, 30, 0.94)' : 'rgba(18, 23, 30, 0.82)';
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
        const live = getLiveEntityPos(ent, now, activeId === ent.def.id);
        const isHov = sim.hoverEntityId === ent.def.id;
        const isAct = activeId === ent.def.id;
        const dist = Math.hypot(sim.px - live.gx, sim.py - live.gy);
        const shouldShow =
          showAllLabels || isHov || isAct || ent.hasBranchBeacon || ent.isVisiting || dist < 3.4;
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
          ent.def.kind === 'npc' ? 58 : 34,
          ent.def.name,
          subLine,
          tagColor,
          isHov || isAct || ent.hasBranchBeacon || Boolean(ent.isVisiting)
        );
      }

      // Rest bench label when hovered, close, or inspect highlight active
      const benchDist = Math.hypot(sim.px - bp.bench.gx, sim.py - bp.bench.gy);
      if (showAllLabels || sim.hoverBench || benchDist < 2.8) {
        drawTag(
          bp.bench.gx,
          bp.bench.gy,
          28,
          bp.bench.name,
          '点击或按 E 静候至下一时段',
          '#9e8b6a',
          sim.hoverBench
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Mouse handlers (Left-click A* walk/interact, Right/Middle/Shift drag camera pan, Wheel zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
    const pt = pointerToWorld(e.clientX, e.clientY);
    if (!pt) return;

    // 1. Check interactive entity or rest bench hit
    const hit = hitTestInteractive(pt.wx, pt.wy);
    if (hit) {
      commandInteract(hit);
      return;
    }

    // 2. Otherwise compute A* path to clicked floor tile
    const bp = latestRef.current.blueprint;
    const goal = findNearestWalkable(bp.walkable, { x: pt.gx, y: pt.gy }, { x: sim.px, y: sim.py }, 4);
    if (!goal) return;
    const path = findAStarPath(bp.walkable, { x: sim.px, y: sim.py }, goal);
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

    const pt = pointerToWorld(e.clientX, e.clientY);
    if (!pt) return;
    sim.hoverTile = { x: pt.gx, y: pt.gy };

    const hit = hitTestInteractive(pt.wx, pt.wy);
    if (hit?.type === 'entity') {
      sim.hoverEntityId = hit.entity.def.id;
      sim.hoverBench = false;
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
      sim.hoverBench = true;
      setHoveredTarget((prev) =>
        prev?.isBench
          ? prev
          : {
              id: blueprint.bench.id,
              name: blueprint.bench.name,
              subtitle: blueprint.bench.subtitle,
              isBench: true,
            }
      );
    } else {
      sim.hoverEntityId = null;
      sim.hoverBench = false;
      setHoveredTarget((prev) => (prev === null ? prev : null));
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
    setZoom((prev) => Math.max(0.72, Math.min(1.55, Number((prev * factor).toFixed(2)))));
  };

  const recenterCamera = () => {
    simRef.current.camPanOffsetX = 0;
    simRef.current.camPanOffsetY = 0;
    setZoom(1.0);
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
        className={`w-full h-full block ${hoveredTarget ? 'cursor-pointer' : 'cursor-crosshair'}`}
        aria-label={`2.5D 等距夜色探索地图：${mapDef.name}`}
      />

      {/* Top-Left Minimal Archival District & Nocturnal Clock Plaque (Zero-Pill) */}
      <div className="absolute top-3.5 left-3.5 z-20 bg-[#12171f]/90 border border-[#d6c6a8]/20 px-3.5 py-2.5 text-[#ece4d4] max-w-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-wide text-[#f4ede0] truncate">
              {mapDef.name}
            </div>
            <div className="flex items-center gap-2 text-xs font-mono-num text-[#b8c2cc] mt-0.5 whitespace-nowrap">
              <span>第 {day} 夜</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#d4a359]">{clockInfo.phase.label}</span>
              <span aria-hidden="true">·</span>
              <span>{clockInfo.clock}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onWaitNextPhase('街角静候')}
            title="推进至下一个夜间时段，观察光影变化与人物日程迁徙"
            className="px-2.5 py-1.5 text-xs bg-[#1c232e] border border-[#d6c6a8]/25 text-[#e6dac4] hover:border-[#d4a359] hover:text-[#f6efe2] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-[#d4a359]" />
            <span>静候时段</span>
          </button>
        </div>
      </div>

      {/* Bottom-Left Compact CRPG Camera & Exploration Controls */}
      <div className="absolute bottom-3.5 left-3.5 z-20 flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setInspectHighlight((v) => !v)}
          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
            inspectHighlight
              ? 'bg-[#d4a359] text-[#14181e] border-[#e7be7b] font-semibold'
              : 'bg-[#12171f]/90 text-[#d8dfe6] border-[#d6c6a8]/20 hover:border-[#d4a359]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>探查高亮 [Space]</span>
        </button>

        <button
          type="button"
          onClick={recenterCamera}
          className="px-2.5 py-1.5 text-xs bg-[#12171f]/90 text-[#d8dfe6] border border-[#d6c6a8]/20 hover:border-[#d4a359] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
          title="将镜头居中回到调查员"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>居中</span>
        </button>

        <div className="flex items-center bg-[#12171f]/90 border border-[#d6c6a8]/20 text-[#d8dfe6]">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.72, Number((z - 0.14).toFixed(2))))}
            className="px-2 py-1.5 hover:bg-[#1e2632] transition-colors cursor-pointer"
            aria-label="缩小地图"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-[11px] font-mono-num text-[#b8c2cc] whitespace-nowrap">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.55, Number((z + 0.14).toFixed(2))))}
            className="px-2 py-1.5 hover:bg-[#1e2632] transition-colors cursor-pointer"
            aria-label="放大地图"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="hidden xl:inline text-[11px] text-[#98a4b2] bg-[#12171f]/80 px-2.5 py-1.5 border border-[#d6c6a8]/12 whitespace-nowrap">
          点击地面寻路 · WASD 漫步 · 右键拖拽预览
        </span>
      </div>

      {/* Bottom-Right Quiet Proximity / Hover Affordance */}
      {(hoveredTarget || nearbyPrompt) && (
        <div className="absolute bottom-3.5 right-3.5 z-20 bg-[#12171f]/92 border border-[#d4a359]/45 px-3 py-2 text-xs text-[#efe7d8] max-w-xs">
          {hoveredTarget ? (
            <>
              <div className="font-semibold text-[#f5efe2] flex items-center justify-between gap-2">
                <span>{hoveredTarget.name}</span>
                {hoveredTarget.attitude && (
                  <span
                    className="text-[11px] font-semibold shrink-0"
                    style={{ color: hoveredTarget.attitude.color }}
                  >
                    {hoveredTarget.attitude.label}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#b8c2cc] mt-0.5">{hoveredTarget.subtitle}</div>
              {hoveredTarget.attitude && (
                <div className="text-[10.5px] text-[#9aa6b4] mt-1 pt-1 border-t border-[#d6c6a8]/12">
                  {hoveredTarget.attitude.reason}
                </div>
              )}
            </>
          ) : (
            <div className="text-[#d4a359] whitespace-nowrap">
              按 E 或点击交互：{nearbyPrompt}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
