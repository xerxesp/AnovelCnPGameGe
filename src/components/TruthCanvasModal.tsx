import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CornerDownRight,
  FileJson,
  FlaskConical,
  GitBranch,
  GripHorizontal,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Map as MapIcon,
  Maximize2,
  Radar,
  RotateCcw,
  Search,
  Sparkles,
  Stamp,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CLUES,
  CLUE_MAP,
  CONSPIRACY_CHAINS,
  CORE_TRUTH_NODES,
  RELATION_LINKS,
  RELATION_TYPES,
  TRUTH_MAP,
  TRUTH_NODES,
  analyzeTruthGraph,
  getCrossClueHintForCoreTruth,
  type CoreTruthId,
  type RelationDraftState,
  type RelationTypeId,
  type SpawnedTruthMeta,
  type TruthDraftState,
  type TruthId,
  type TruthNodeDef,
} from '../data/gameData';
import { isUsingCustomContentConfig } from '../data/contentConfig';
import { resolvePortraitByEmblem } from '../data/portraits';
import {
  FACTION_BOND_BUFFS,
  FACTION_ORDER,
  FACTION_VISUALS,
  TIER_TO_CARD_COUNT,
  computeOutcomeCardFaction,
  formatClueFactionLabel,
  type BondTierIndex,
  type DebugTierOverrideMap,
  type FactionPointsMap,
  type TruthBondSummary,
} from '../data/truthBond';
import type { FactionId } from '../data/gameData';
import { playClick, playContradictionAlert, playPinSnap } from '../utils/sound';
import { CrpgTruthWebIcon } from './CrpgIcons';
import { TruthEmblem } from './TruthEmblem';

interface TruthCanvasModalProps {
  open: boolean;
  onClose: () => void;
  collectedClues: Set<number>;
  unlockedTruths: Set<TruthId>;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  spawnedExpansions: SpawnedTruthMeta[];
  onSelectTarget: (truthId: TruthId, targetId: string | null) => void;
  onAssignClueSlot: (truthId: TruthId, slotIndex: 0 | 1 | 2, clueId: number | null) => void;
  onVerifyTruth: (truthId: TruthId) => void;
  onReopenTruth: (truthId: TruthId) => void;
  onVerifyAll: () => void;
  onUpdateRelation: (
    linkId: string,
    patch: Partial<Pick<RelationDraftState, 'relationType' | 'bridgeClueId'>>
  ) => void;
  onVerifyRelation: (linkId: string) => void;
  onSealFinalCase: () => void;
  allTruthsVerified: boolean;
  contentVersion?: number;
  onOpenConfigStudio?: () => void;
  bondSummary?: TruthBondSummary;
  debugTierOverrides?: DebugTierOverrideMap;
  onSetDebugTier?: (faction: FactionId, tier: BondTierIndex | 0 | null) => void;
  onResetDebugTiers?: () => void;
  factionPoints?: FactionPointsMap;
  unbindCards?: number;
  onOpenBondPrivileges?: (tab?: 'innovation' | 'order' | 'doubt') => void;
}

type ArmedSlot =
  | { kind: 'truth'; truthId: TruthId; slotIndex: 0 | 1 | 2 }
  | { kind: 'relation'; linkId: string }
  | null;

const CORE_CARD_W = 360;
const SUB_CARD_W = 336;
const DEFAULT_CORE_H = 440;
const DEFAULT_SUB_H = 380;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 1.85;
const SOFT_MIN_ZOOM = MIN_ZOOM * 0.84;
const SOFT_MAX_ZOOM = MAX_ZOOM * 1.12;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

function clampRange(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Tactile hyperbolic rubber-band overscroll resistance when dragging or pinching past bounds.
 */
function applyRubberBand(
  value: number,
  min: number,
  max: number,
  maxOverscroll = 220,
  resistance = 0.42
): number {
  if (value < min) {
    const over = min - value;
    const damped = (over * resistance) / (1 + over / (maxOverscroll * 1.85));
    return min - Math.min(maxOverscroll, damped);
  }
  if (value > max) {
    const over = value - max;
    const damped = (over * resistance) / (1 + over / (maxOverscroll * 1.85));
    return max + Math.min(maxOverscroll, damped);
  }
  return value;
}

function getCardWidth(node: TruthNodeDef): number {
  return node.kind === 'sub' ? SUB_CARD_W : CORE_CARD_W;
}

function getDefaultCardHeight(node: TruthNodeDef): number {
  return node.kind === 'sub' ? DEFAULT_SUB_H : DEFAULT_CORE_H;
}

function buildDefaultPositions(): Record<TruthId, { x: number; y: number }> {
  const rec = {} as Record<TruthId, { x: number; y: number }>;
  TRUTH_NODES.forEach((n) => {
    rec[n.id] = { ...n.position };
  });
  return rec;
}

interface EdgeGeometry {
  path: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
}

function cubicMidpoint(
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x3: number,
  y3: number
): { midX: number; midY: number } {
  return {
    midX: Math.round(0.125 * x0 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x3),
    midY: Math.round(0.125 * y0 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y3),
  };
}

function makeCubic(
  x1: number,
  y1: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x2: number,
  y2: number
): EdgeGeometry {
  const { midX, midY } = cubicMidpoint(x1, y1, cx1, cy1, cx2, cy2, x2, y2);
  return {
    path: `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`,
    startX: x1,
    startY: y1,
    endX: x2,
    endY: y2,
    midX,
    midY,
  };
}

/**
 * Generates a gentle perpendicularly bowed arc connecting two dossiers for
 * overlay indicators (shared-clue echoes, suspect resonances, contradictions).
 */
function computeOverlayArc(
  idA: TruthId,
  idB: TruthId,
  positions: Record<TruthId, { x: number; y: number }>,
  heights: Partial<Record<TruthId, number>>,
  bowOffset = 72
): EdgeGeometry {
  const pA = positions[idA] ?? TRUTH_MAP[idA]?.position ?? { x: 0, y: 0 };
  const pB = positions[idB] ?? TRUTH_MAP[idB]?.position ?? { x: 0, y: 0 };
  const wA = TRUTH_MAP[idA] ? getCardWidth(TRUTH_MAP[idA]) : CORE_CARD_W;
  const hA = heights[idA] ?? (TRUTH_MAP[idA] ? getDefaultCardHeight(TRUTH_MAP[idA]) : DEFAULT_CORE_H);
  const wB = TRUTH_MAP[idB] ? getCardWidth(TRUTH_MAP[idB]) : CORE_CARD_W;
  const hB = heights[idB] ?? (TRUTH_MAP[idB] ? getDefaultCardHeight(TRUTH_MAP[idB]) : DEFAULT_CORE_H);

  const ax = Math.round(pA.x + wA / 2);
  const ay = Math.round(pA.y + 42);
  const bx = Math.round(pB.x + wB / 2);
  const by = Math.round(pB.y + 42);

  // Anchor slightly inside top header edge so arcs leap cleanly above card text
  const startX = ax;
  const startY = ay;
  const endX = bx;
  const endY = by;

  const dx = endX - startX;
  const dy = endY - startY;
  const dist = Math.max(1, Math.hypot(dx, dy));
  // Always arch visually upward when mostly horizontal
  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny > 0.2) {
    nx = -nx;
    ny = -ny;
  }
  const cx = Math.round((startX + endX) / 2 + nx * bowOffset);
  const cy = Math.round((startY + endY) / 2 + ny * bowOffset);
  const midX = Math.round(0.25 * startX + 0.5 * cx + 0.25 * endX);
  const midY = Math.round(0.25 * startY + 0.5 * cy + 0.25 * endY);

  // Suppress unused variable warnings while keeping layout metrics ready
  void hA;
  void hB;

  return {
    path: `M ${startX} ${startY} Q ${cx} ${cy}, ${endX} ${endY}`,
    startX,
    startY,
    endX,
    endY,
    midX,
    midY,
  };
}

/**
 * Dynamically calculates clean, non-overlapping edge geometry using each card's
 * live canvas position AND live measured height so all 12 cross-dossier yarn
 * threads arch cleanly around card interiors without colliding on midpoints.
 */
function computeRelationGeometry(
  linkId: string,
  positions: Record<TruthId, { x: number; y: number }>,
  heights: Partial<Record<TruthId, number>>
): EdgeGeometry {
  const p = (id: TruthId) => positions[id] ?? TRUTH_MAP[id]?.position ?? { x: 0, y: 0 };
  const h = (id: TruthId) =>
    heights[id] ?? (TRUTH_MAP[id] ? getDefaultCardHeight(TRUTH_MAP[id]) : DEFAULT_CORE_H);
  const w = (id: TruthId) => (TRUTH_MAP[id] ? getCardWidth(TRUTH_MAP[id]) : CORE_CARD_W);

  const linkDef = RELATION_LINKS.find((l) => l.id === linkId);
  const t0 = p('TRUTH_0');
  const t1 = p('TRUTH_1');
  const t2 = p('TRUTH_2');
  const t3 = p('TRUTH_3');
  const sub0 = p('SUB_0_SHADOW');
  const sub2 = p('SUB_2_CHANNEL');
  const sub3 = p('SUB_3_MOTIVE');
  const ext1 = p('EXT_STATUE');
  const ext2 = p('EXT_FOGBELL');

  switch (linkId) {
    case 'REL_0_1': {
      const x1 = t0.x + w('TRUTH_0');
      const y1 = Math.round(t0.y + Math.min(185, h('TRUTH_0') * 0.42));
      const x2 = t1.x;
      const y2 = Math.round(t1.y + Math.min(185, h('TRUTH_1') * 0.42));
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
    }
    case 'REL_1_2': {
      const x1 = Math.round(t1.x + w('TRUTH_1') / 2);
      const y1 = t1.y + h('TRUTH_1');
      const x2 = Math.round(t2.x + w('TRUTH_2') / 2);
      const y2 = t2.y;
      const my = Math.round((y1 + y2) / 2);
      return makeCubic(x1, y1, x1, my, x2, my, x2, y2);
    }
    case 'REL_2_3': {
      const x1 = t2.x + w('TRUTH_2');
      const y1 = Math.round(t2.y + Math.min(220, h('TRUTH_2') * 0.5));
      const x2 = t3.x;
      const y2 = Math.round(t3.y + Math.min(220, h('TRUTH_3') * 0.5));
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
    }
    case 'REL_0_2': {
      const x1 = t0.x + w('TRUTH_0');
      const y1 = t0.y + Math.max(260, h('TRUTH_0') - 80);
      const x2 = t2.x;
      const y2 = t2.y + 135;
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
    }
    case 'REL_1_3': {
      const x1 = t1.x + w('TRUTH_1');
      const y1 = t1.y + Math.max(260, h('TRUTH_1') - 80);
      const x2 = t3.x;
      const y2 = t3.y + 115;
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
    }
    case 'REL_0_3': {
      // Sweeping upper archival ribbon bypassing TRUTH_1 and EXT_STATUE cleanly
      const x1 = Math.round(t0.x + w('TRUTH_0') * 0.72);
      const y1 = t0.y;
      const x2 = t3.x;
      const y2 = t3.y + 42;
      const archY = Math.min(t0.y, t1.y, ext1.y) - 165;
      const corridorX = Math.round((t1.x + w('TRUTH_1') + ext1.x) / 2) - 4;
      return makeCubic(x1, y1, x1, archY, corridorX + 20, archY, x2, y2);
    }
    case 'REL_SUB0_T2': {
      const x1 = sub0.x + w('SUB_0_SHADOW');
      const y1 = Math.round(sub0.y + h('SUB_0_SHADOW') * 0.48);
      const x2 = t2.x;
      const y2 = Math.round(t2.y + Math.min(315, h('TRUTH_2') - 75));
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
    }
    case 'REL_SUB2_T3': {
      const x1 = sub2.x + w('SUB_2_CHANNEL');
      const y1 = Math.round(sub2.y + 115);
      const x2 = Math.round(t3.x + 88);
      const y2 = t3.y + h('TRUTH_3');
      const mx = Math.round((x1 + x2) / 2);
      return makeCubic(x1, y1, mx, y1, x2, Math.round((y1 + y2) / 2), x2, y2);
    }
    case 'REL_EXT1_T3': {
      const x1 = Math.round(ext1.x + w('EXT_STATUE') / 2);
      const y1 = ext1.y + h('EXT_STATUE');
      const x2 = Math.round(t3.x + w('TRUTH_3') / 2);
      const y2 = t3.y;
      const my = Math.round((y1 + y2) / 2);
      return makeCubic(x1, y1, x1, my, x2, my, x2, y2);
    }
    case 'REL_EXT1_SUB3': {
      // Routes down the clear corridor between TRUTH_3 and EXT_FOGBELL
      const x1 = ext1.x + w('EXT_STATUE');
      const y1 = Math.round(ext1.y + h('EXT_STATUE') - 75);
      const x2 = sub3.x + w('SUB_3_MOTIVE');
      const y2 = Math.round(sub3.y + 135);
      const laneX = Math.max(t3.x + w('TRUTH_3'), sub3.x + w('SUB_3_MOTIVE')) + 115;
      return makeCubic(x1, y1, laneX, y1, laneX, y2, x2, y2);
    }
    case 'REL_SUB2_EXT2': {
      // Sweeps beneath TRUTH_3 and up the corridor to EXT_FOGBELL bottom-left
      const x1 = sub2.x + w('SUB_2_CHANNEL');
      const y1 = Math.round(sub2.y + Math.min(280, h('SUB_2_CHANNEL') - 65));
      const x2 = ext2.x;
      const y2 = Math.round(ext2.y + Math.min(340, h('EXT_FOGBELL') - 55));
      const laneX = Math.round((t3.x + w('TRUTH_3') + ext2.x) / 2);
      return makeCubic(x1, y1, laneX + 35, y1 + 110, laneX - 15, y2 + 95, x2, y2);
    }
    case 'REL_EXT2_T0': {
      // Grand overarching harbor-to-yard ribbon above the top edge
      const x1 = Math.round(ext2.x + w('EXT_FOGBELL') * 0.5);
      const y1 = ext2.y;
      const x2 = Math.round(t0.x + w('TRUTH_0') * 0.28);
      const y2 = t0.y;
      const archY = Math.min(t0.y, t1.y, ext1.y, ext2.y) - 270;
      return makeCubic(x1, y1, x1, archY, x2, archY, x2, y2);
    }
    default: {
      if (linkDef) {
        const pf = p(linkDef.from);
        const pt = p(linkDef.to);
        const x1 = pf.x + w(linkDef.from);
        const y1 = Math.round(pf.y + h(linkDef.from) * 0.5);
        const x2 = pt.x;
        const y2 = Math.round(pt.y + h(linkDef.to) * 0.5);
        const mx = Math.round((x1 + x2) / 2);
        return makeCubic(x1, y1, mx, y1, mx, y2, x2, y2);
      }
      return makeCubic(0, 0, 50, 0, 50, 50, 100, 50);
    }
  }
}

function computeExpansionGeometry(
  parentNode: TruthNodeDef,
  childNode: TruthNodeDef,
  positions: Record<TruthId, { x: number; y: number }>,
  heights: Partial<Record<TruthId, number>>
): EdgeGeometry {
  const pPos = positions[parentNode.id] ?? parentNode.position;
  const cPos = positions[childNode.id] ?? childNode.position;
  const pW = getCardWidth(parentNode);
  const cW = getCardWidth(childNode);
  const pH = heights[parentNode.id] ?? getDefaultCardHeight(parentNode);

  if (childNode.kind === 'sub') {
    const x1 = Math.round(pPos.x + pW / 2);
    const y1 = pPos.y + pH;
    const x2 = Math.round(cPos.x + cW / 2);
    const y2 = cPos.y;
    const midY = Math.round((y1 + y2) / 2);
    return {
      path: `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`,
      startX: x1,
      startY: y1,
      endX: x2,
      endY: y2,
      midX: Math.round((x1 + x2) / 2),
      midY,
    };
  }

  const x1 = pPos.x + pW;
  const y1 = pPos.y + 155;
  const x2 = cPos.x;
  const y2 = cPos.y + 155;
  const mx = Math.round((x1 + x2) / 2);
  return {
    path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
    startX: x1,
    startY: y1,
    endX: x2,
    endY: y2,
    midX: mx,
    midY: Math.round((y1 + y2) / 2),
  };
}

/** Bent-wire brass paperclip overlapping card top margin */
const PaperclipSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 44"
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <path
      d="M 8 15 L 8 34 A 4 4 0 0 0 16 34 L 16 10 A 5.5 5.5 0 0 0 5 10 L 5 30 A 2.5 2.5 0 0 0 10 30 L 10 15"
      fill="none"
      stroke="#2a1f10"
      strokeWidth="3.2"
      strokeLinecap="round"
      opacity="0.35"
      transform="translate(1.2, 1.5)"
    />
    <path
      d="M 8 15 L 8 34 A 4 4 0 0 0 16 34 L 16 10 A 5.5 5.5 0 0 0 5 10 L 5 30 A 2.5 2.5 0 0 0 10 30 L 10 15"
      fill="none"
      stroke="#d6ad58"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

/** Scalloped 1940s wax/ink notary seal badge (pure SVG graphics, crisp unrotated label) */
const WaxSealStamp: React.FC<{ label?: string; justStamped?: boolean }> = ({
  label = '已核验',
  justStamped = false,
}) => (
  <div
    className={`relative inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1e4631] border border-[#9fd8b5] text-[#ecfaf1] shadow-[2px_2px_0_rgba(10,28,18,0.65)] ${
      justStamped ? 'animate-wax-slam' : ''
    }`}
  >
    <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <path
        d="M10 1.5 L12.1 3.3 L14.8 2.6 L15.6 5.2 L18.3 6.2 L17.6 8.9 L19.2 11.2 L17.1 13.1 L17.4 15.8 L14.7 16.4 L13.4 18.8 L10.7 18 L8.3 19.3 L6.7 17 L4 17 L3.6 14.3 L1.3 12.8 L2.4 10.2 L1.1 7.8 L3.4 6.1 L3.6 3.4 L6.4 3.4 L8.1 1.3 Z"
        fill="#a8e2bf"
      />
      <circle cx="10" cy="10" r="4.6" fill="#1e4631" />
      <path d="M 8 10.2 L 9.5 11.8 L 12.5 8.5" fill="none" stroke="#ecfaf1" strokeWidth="1.6" />
    </svg>
    <span className="text-[11px] font-bold tracking-wider whitespace-nowrap">{label}</span>
  </div>
);

export const TruthCanvasModal: React.FC<TruthCanvasModalProps> = ({
  open,
  onClose,
  collectedClues,
  unlockedTruths,
  truthDrafts,
  relationDrafts,
  spawnedExpansions,
  onSelectTarget,
  onAssignClueSlot,
  onReopenTruth,
  onVerifyAll,
  onUpdateRelation,
  onVerifyRelation,
  onSealFinalCase,
  allTruthsVerified,
  contentVersion = 0,
  onOpenConfigStudio,
  bondSummary,
  debugTierOverrides,
  onSetDebugTier,
  onResetDebugTiers,
  factionPoints,
  unbindCards,
  onOpenBondPrivileges,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<TruthId, HTMLElement | null>>>({});

  const [zoom, setZoom] = useState(0.72);
  const [pan, setPan] = useState({ x: 36, y: 24 });
  const [isPanning, setIsPanning] = useState(false);
  const [isCameraAnimating, setIsCameraAnimating] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [minimapDragging, setMinimapDragging] = useState(false);

  const camRef = useRef({ zoom: 0.72, x: 36, y: 24 });
  const targetCamRef = useRef({ zoom: 0.72, x: 36, y: 24 });
  const camRafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const inertiaVelRef = useRef({ vx: 0, vy: 0 });
  const worldBoundsRef = useRef({ minX: 0, minY: 0, maxX: 1600, maxY: 1100 });
  const pointerSamplesRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0, lastX: 0, lastY: 0, lastT: 0, pointerId: -1 });
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number; zoom: number; worldX: number; worldY: number } | null>(null);

  const [nodePositions, setNodePositions] = useState<Record<TruthId, { x: number; y: number }>>(
    buildDefaultPositions
  );
  const [cardHeights, setCardHeights] = useState<Partial<Record<TruthId, number>>>({});
  const [draggingNodeId, setDraggingNodeId] = useState<TruthId | null>(null);
  const nodeDragStart = useRef({ mouseX: 0, mouseY: 0, origX: 0, origY: 0 });

  const getPanBounds = useCallback((z: number) => {
    const el = viewportRef.current;
    const vw = el ? el.clientWidth : 1080;
    const vh = el ? el.clientHeight : 720;
    const b = worldBoundsRef.current;
    // Allow dragging any edge card near viewport center while never losing the board off-screen
    const marginX = Math.max(220, vw * 0.42);
    const marginY = Math.max(180, vh * 0.42);
    const rawMinX = vw - b.maxX * z - marginX;
    const rawMaxX = -b.minX * z + marginX;
    const rawMinY = vh - b.maxY * z - marginY;
    const rawMaxY = -b.minY * z + marginY;
    // When zoomed out smaller than viewport, center bounds gracefully
    const cxWorld = (b.minX + b.maxX) * 0.5;
    const cyWorld = (b.minY + b.maxY) * 0.5;
    const centerX = vw * 0.5 - cxWorld * z;
    const centerY = vh * 0.5 - cyWorld * z;
    return {
      minX: rawMinX <= rawMaxX ? rawMinX : centerX - 180,
      maxX: rawMinX <= rawMaxX ? rawMaxX : centerX + 180,
      minY: rawMinY <= rawMaxY ? rawMinY : centerY - 140,
      maxY: rawMinY <= rawMaxY ? rawMaxY : centerY + 140,
    };
  }, []);

  const stopCameraLoop = useCallback(() => {
    if (camRafRef.current !== null) {
      window.cancelAnimationFrame(camRafRef.current);
      camRafRef.current = null;
    }
    setIsCameraAnimating(false);
  }, []);

  const commitCamera = useCallback((nextZoom: number, nextX: number, nextY: number, settled = false) => {
    camRef.current = { zoom: nextZoom, x: nextX, y: nextY };
    setZoom(nextZoom);
    if (settled) {
      setPan({ x: Math.round(nextX), y: Math.round(nextY) });
    } else {
      setPan({ x: Math.round(nextX * 10) / 10, y: Math.round(nextY * 10) / 10 });
    }
  }, []);

  const runCameraLoop = useCallback(() => {
    if (camRafRef.current !== null) return;
    setIsCameraAnimating(true);
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const cur = camRef.current;
      const tgt = targetCamRef.current;
      const vel = inertiaVelRef.current;

      // Softly rebound target zoom back inside [MIN_ZOOM, MAX_ZOOM] when released from elastic pinch/wheel
      const clampedTgtZoom = clampZoom(tgt.zoom);
      if (Math.abs(clampedTgtZoom - tgt.zoom) > 0.0005) {
        const zRebound = 1 - Math.exp(-dt * 12.5);
        tgt.zoom += (clampedTgtZoom - tgt.zoom) * zRebound;
      } else {
        tgt.zoom = clampedTgtZoom;
      }

      const bounds = getPanBounds(tgt.zoom);
      const isOutX = tgt.x < bounds.minX - 0.5 || tgt.x > bounds.maxX + 0.5;
      const isOutY = tgt.y < bounds.minY - 0.5 || tgt.y > bounds.maxY + 0.5;

      // Kinetic inertial scrolling with smooth free-glide friction and heavy viscous edge braking
      const speed = Math.hypot(vel.vx, vel.vy);
      if (speed > 0.015) {
        const dtMs = dt * 1000;
        tgt.x += vel.vx * dtMs * (isOutX ? 0.36 : 1);
        tgt.y += vel.vy * dtMs * (isOutY ? 0.36 : 1);
        const decayX = Math.exp(-dt * (isOutX ? 14.5 : 4.5));
        const decayY = Math.exp(-dt * (isOutY ? 14.5 : 4.5));
        vel.vx *= decayX;
        vel.vy *= decayY;
        if (Math.abs(vel.vx) < 0.01) vel.vx = 0;
        if (Math.abs(vel.vy) < 0.01) vel.vy = 0;
      } else {
        vel.vx = 0;
        vel.vy = 0;
      }

      // Critically-damped smooth spring rebound back inside pan bounds whenever overscrolled
      const clampedX = clampRange(tgt.x, bounds.minX, bounds.maxX);
      const clampedY = clampRange(tgt.y, bounds.minY, bounds.maxY);
      const overX = tgt.x - clampedX;
      const overY = tgt.y - clampedY;
      const springBack = 1 - Math.exp(-dt * 11.2);
      if (Math.abs(overX) > 0.4) {
        tgt.x -= overX * springBack;
      } else {
        tgt.x = clampedX;
      }
      if (Math.abs(overY) > 0.4) {
        tgt.y -= overY * springBack;
      } else {
        tgt.y = clampedY;
      }

      // Responsive damped follow curve for silky smooth zoom & pan settling
      const follow = 1 - Math.exp(-dt * 15.5);
      const nextZoom = cur.zoom + (tgt.zoom - cur.zoom) * follow;
      const nextX = cur.x + (tgt.x - cur.x) * follow;
      const nextY = cur.y + (tgt.y - cur.y) * follow;

      const dz = Math.abs(tgt.zoom - nextZoom);
      const dx = Math.abs(tgt.x - nextX);
      const dy = Math.abs(tgt.y - nextY);
      const rebounding = Math.abs(overX) > 0.4 || Math.abs(overY) > 0.4 || Math.abs(clampedTgtZoom - tgt.zoom) > 0.0005;
      const moving = speed > 0.015 || rebounding || dz > 0.0007 || dx > 0.3 || dy > 0.3;

      if (moving) {
        commitCamera(nextZoom, nextX, nextY, false);
        camRafRef.current = window.requestAnimationFrame(tick);
      } else {
        const finalZ = Number(clampZoom(tgt.zoom).toFixed(3));
        const finalB = getPanBounds(finalZ);
        const finalX = clampRange(tgt.x, finalB.minX, finalB.maxX);
        const finalY = clampRange(tgt.y, finalB.minY, finalB.maxY);
        targetCamRef.current = { zoom: finalZ, x: finalX, y: finalY };
        commitCamera(finalZ, finalX, finalY, true);
        camRafRef.current = null;
        setIsCameraAnimating(false);
      }
    };

    camRafRef.current = window.requestAnimationFrame(tick);
  }, [commitCamera, getPanBounds]);

  const animateCameraTo = useCallback(
    (nextZoom: number, nextPan: { x: number; y: number }, immediate = false) => {
      const clampedZ = clampZoom(nextZoom);
      inertiaVelRef.current = { vx: 0, vy: 0 };
      targetCamRef.current = { zoom: clampedZ, x: nextPan.x, y: nextPan.y };
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (immediate || prefersReduced) {
        stopCameraLoop();
        commitCamera(Number(clampedZ.toFixed(3)), nextPan.x, nextPan.y, true);
        return;
      }
      runCameraLoop();
    },
    [commitCamera, runCameraLoop, stopCameraLoop]
  );

  const zoomAroundScreenPoint = useCallback(
    (nextZoom: number, screenX: number, screenY: number, immediate = false) => {
      const tgt = targetCamRef.current;
      const clampedZ = clampZoom(nextZoom);
      if (Math.abs(clampedZ - tgt.zoom) < 0.0005) return;
      const worldX = (screenX - tgt.x) / tgt.zoom;
      const worldY = (screenY - tgt.y) / tgt.zoom;
      animateCameraTo(
        clampedZ,
        {
          x: screenX - worldX * clampedZ,
          y: screenY - worldY * clampedZ,
        },
        immediate
      );
    },
    [animateCameraTo]
  );

  const zoomAroundCenter = useCallback(
    (nextZoom: number) => {
      const el = viewportRef.current;
      const cx = el ? el.clientWidth / 2 : 480;
      const cy = el ? el.clientHeight / 2 : 320;
      zoomAroundScreenPoint(nextZoom, cx, cy);
    },
    [zoomAroundScreenPoint]
  );

  useEffect(() => {
    return () => {
      if (camRafRef.current !== null) {
        window.cancelAnimationFrame(camRafRef.current);
      }
    };
  }, []);

  // Hold Spacebar to freely drag-pan over cards & links
  useEffect(() => {
    if (!open) {
      setSpaceHeld(false);
      return;
    }
    const isEditable = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName?.toLowerCase();
      return tag === 'input' || tag === 'textarea' || el.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditable(e.target)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceHeld(false);
      }
    };
    const onBlur = () => setSpaceHeld(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [open]);

  // Global pointer tracking for smooth node dragging outside viewport bounds
  useEffect(() => {
    if (!draggingNodeId) return;
    const onMove = (e: PointerEvent) => {
      const curZoom = camRef.current.zoom;
      const dx = (e.clientX - nodeDragStart.current.mouseX) / curZoom;
      const dy = (e.clientY - nodeDragStart.current.mouseY) / curZoom;
      setNodePositions((prev) => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.round(nodeDragStart.current.origX + dx),
          y: Math.round(nodeDragStart.current.origY + dy),
        },
      }));
    };
    const onUp = () => setDraggingNodeId(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [draggingNodeId]);

  const [armedSlot, setArmedSlot] = useState<ArmedSlot>(null);
  const [openTargetPicker, setOpenTargetPicker] = useState<TruthId | null>(null);
  const [targetQuery, setTargetQuery] = useState('');
  const [activeRelationId, setActiveRelationId] = useState<string | null>(null);
  const [hoveredRelation, setHoveredRelation] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  const [graphLens, setGraphLens] = useState<'all' | 'echo' | 'tension' | 'chains'>('all');
  const [hoveredNodeId, setHoveredNodeId] = useState<TruthId | null>(null);
  const [hoveredClueId, setHoveredClueId] = useState<number | null>(null);
  const [activeChainId, setActiveChainId] = useState<string | null>(null);
  const [activeContradictionId, setActiveContradictionId] = useState<string | null>(null);
  const [activeSuspectEmblem, setActiveSuspectEmblem] = useState<string | null>(null);
  const [bondPanelOpen, setBondPanelOpen] = useState(false);
  const [showDebugControls, setShowDebugControls] = useState(false);
  const [freshVerifiedIds, setFreshVerifiedIds] = useState<Partial<Record<TruthId, number>>>({});
  const prevVerifiedRef = useRef<Set<TruthId> | null>(null);
  const verifyTimersRef = useRef<Record<string, number>>({});

  // Hidden developer shortcut: Alt+Shift+D toggles tier override controls inside the bond drawer
  useEffect(() => {
    if (!open) return;
    const onDebugKey = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setShowDebugControls((v) => !v);
        setBondPanelOpen(true);
      }
    };
    window.addEventListener('keydown', onDebugKey);
    return () => window.removeEventListener('keydown', onDebugKey);
  }, [open]);

  // Detect live unverified -> verified transitions to fire wax-seal slam, ripple & gold sheen
  useEffect(() => {
    const currentVerified = new Set<TruthId>();
    (Object.keys(truthDrafts) as TruthId[]).forEach((tid) => {
      if (truthDrafts[tid]?.status === 'verified') currentVerified.add(tid);
    });
    if (!open) {
      prevVerifiedRef.current = currentVerified;
      return;
    }
    const prev = prevVerifiedRef.current;
    prevVerifiedRef.current = currentVerified;
    if (!prev) return;
    const newly: TruthId[] = [];
    currentVerified.forEach((tid) => {
      if (!prev.has(tid)) newly.push(tid);
    });
    if (newly.length === 0) return;
    const nonce = Date.now();
    setFreshVerifiedIds((old) => {
      const next = { ...old };
      newly.forEach((tid) => {
        next[tid] = nonce;
      });
      return next;
    });
    newly.forEach((tid) => {
      if (verifyTimersRef.current[tid]) window.clearTimeout(verifyTimersRef.current[tid]);
      verifyTimersRef.current[tid] = window.setTimeout(() => {
        setFreshVerifiedIds((old) => {
          if (old[tid] !== nonce) return old;
          const next = { ...old };
          delete next[tid];
          return next;
        });
        delete verifyTimersRef.current[tid];
      }, 980);
    });
  }, [open, truthDrafts]);

  useEffect(() => {
    return () => {
      Object.values(verifyTimersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const [clueFilterChapter, setClueFilterChapter] = useState<'all' | 0 | 1 | 2 | 3>('all');
  const [clueSearch, setClueSearch] = useState('');
  const [draggingClueId, setDraggingClueId] = useState<number | null>(null);

  useEffect(() => {
    if (contentVersion === 0) return;
    setNodePositions(buildDefaultPositions());
  }, [contentVersion]);

  const visibleNodes = useMemo(
    () => TRUTH_NODES.filter((n) => unlockedTruths.has(n.id)),
    [unlockedTruths, contentVersion]
  );

  // Keep worldBoundsRef synced with live card positions and measured heights for accurate spring bounds
  useEffect(() => {
    if (visibleNodes.length === 0) {
      worldBoundsRef.current = { minX: 0, minY: 0, maxX: 1200, maxY: 820 };
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of visibleNodes) {
      const pos = nodePositions[n.id] ?? n.position;
      const w = getCardWidth(n);
      const h = cardHeights[n.id] ?? getDefaultCardHeight(n);
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + w);
      maxY = Math.max(maxY, pos.y + h);
    }
    worldBoundsRef.current = {
      minX: minX - 80,
      minY: minY - 80,
      maxX: maxX + 80,
      maxY: maxY + 80,
    };
  }, [visibleNodes, nodePositions, cardHeights]);

  const unlockedCoreNodes = useMemo(
    () => CORE_TRUTH_NODES.filter((n) => unlockedTruths.has(n.id)),
    [unlockedTruths, contentVersion]
  );

  const unlockedSubNodes = useMemo(
    () => TRUTH_NODES.filter((n) => n.kind === 'sub' && unlockedTruths.has(n.id)),
    [unlockedTruths, contentVersion]
  );

  const unlockedExtendedNodes = useMemo(
    () => TRUTH_NODES.filter((n) => n.kind === 'extended' && unlockedTruths.has(n.id)),
    [unlockedTruths, contentVersion]
  );

  const visibleRelationLinks = useMemo(
    () =>
      RELATION_LINKS.filter(
        (link) => unlockedTruths.has(link.from) && unlockedTruths.has(link.to)
      ),
    [unlockedTruths, contentVersion]
  );

  const expansionMetaByNode = useMemo(() => {
    const map: Partial<Record<TruthId, SpawnedTruthMeta>> = {};
    spawnedExpansions.forEach((exp) => {
      map[exp.nodeId] = exp;
    });
    return map;
  }, [spawnedExpansions]);

  useEffect(() => {
    if (!open) return;

    const measureAll = () => {
      setCardHeights((prev) => {
        let changed = false;
        const next = { ...prev };
        visibleNodes.forEach((n) => {
          const el = cardRefs.current[n.id];
          if (el) {
            const h = Math.round(el.offsetHeight);
            if (h > 0 && next[n.id] !== h) {
              next[n.id] = h;
              changed = true;
            }
          }
        });
        return changed ? next : prev;
      });
    };

    measureAll();
    const ro = new ResizeObserver(() => measureAll());
    visibleNodes.forEach((n) => {
      const el = cardRefs.current[n.id];
      if (el) ro.observe(el);
    });
    return () => ro.disconnect();
  }, [open, visibleNodes, truthDrafts, unlockedTruths]);

  const fitBoard = useCallback(
    (customPositions?: Record<TruthId, { x: number; y: number }>, immediate = false) => {
      const el = viewportRef.current;
      if (!el) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const posMap = customPositions ?? nodePositions;

      if (visibleNodes.length === 0) {
        animateCameraTo(0.8, { x: 36, y: 24 }, immediate);
        return;
      }

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      visibleNodes.forEach((n) => {
        const pos = posMap[n.id] ?? n.position;
        const w = getCardWidth(n);
        const h = cardHeights[n.id] ?? getDefaultCardHeight(n);
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x + w);
        maxY = Math.max(maxY, pos.y + h);
      });

      const contentW = Math.max(960, maxX - minX + 140);
      const contentH = Math.max(760, maxY - minY + 140);
      const scale = clampZoom(
        Math.min(0.95, Math.min((vw - 48) / contentW, (vh - 48) / contentH))
      );
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      animateCameraTo(
        scale,
        {
          x: vw / 2 - cx * scale,
          y: vh / 2 - cy * scale,
        },
        immediate
      );
    },
    [visibleNodes, nodePositions, cardHeights, animateCameraTo]
  );

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => fitBoard(undefined, true), 40);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Attach non-passive wheel listener for silky smooth cursor-anchored zoom & trackpad pan
  useEffect(() => {
    if (!open) return;
    const el = viewportRef.current;
    if (!el) return;

    const onWheelNative = (e: WheelEvent) => {
      if ((e.target as HTMLElement | null)?.closest('[data-scroll-inner="true"]')) return;
      e.preventDefault();

      // Normalize deltaMode (lines/pages -> px)
      const scaleFactor = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * scaleFactor;
      const dy = e.deltaY * scaleFactor;

      // Shift+Wheel or predominantly horizontal trackpad gesture => inertial free pan with soft rubber bounds
      if (!e.ctrlKey && !e.metaKey && (e.shiftKey || (Math.abs(dx) > Math.abs(dy) * 1.15 && Math.abs(dx) > 4))) {
        const tgt = targetCamRef.current;
        const panDx = e.shiftKey && Math.abs(dx) < 2 ? -dy : -dx;
        const panDy = e.shiftKey && Math.abs(dx) < 2 ? 0 : -dy;
        const bounds = getPanBounds(tgt.zoom);
        const dampedX = applyRubberBand(tgt.x + panDx, bounds.minX, bounds.maxX, 180, 0.4);
        const dampedY = applyRubberBand(tgt.y + panDy, bounds.minY, bounds.maxY, 160, 0.4);
        targetCamRef.current = { zoom: tgt.zoom, x: dampedX, y: dampedY };

        // Inject subtle inertial momentum impulse for smooth wheel glide
        const vel = inertiaVelRef.current;
        vel.vx = Math.max(-1.8, Math.min(1.8, vel.vx * 0.45 + panDx * 0.0085));
        vel.vy = Math.max(-1.8, Math.min(1.8, vel.vy * 0.45 + panDy * 0.0085));
        runCameraLoop();
        return;
      }

      // Exponential smooth zoom anchored at pointer position with subtle elastic boundary bounce
      inertiaVelRef.current = { vx: 0, vy: 0 };
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const sensitivity = e.ctrlKey || e.metaKey ? 0.0046 : 0.00155;
      const zoomFactor = Math.exp(-dy * sensitivity);
      const tgt = targetCamRef.current;
      const rawNextZ = tgt.zoom * zoomFactor;
      const elasticZ = Math.max(SOFT_MIN_ZOOM, Math.min(SOFT_MAX_ZOOM, rawNextZ));
      const worldX = (mx - tgt.x) / tgt.zoom;
      const worldY = (my - tgt.y) / tgt.zoom;
      targetCamRef.current = {
        zoom: elasticZ,
        x: mx - worldX * elasticZ,
        y: my - worldY * elasticZ,
      };
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        const cz = clampZoom(elasticZ);
        commitCamera(cz, mx - worldX * cz, my - worldY * cz, true);
      } else {
        runCameraLoop();
      }
    };

    el.addEventListener('wheel', onWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', onWheelNative);
  }, [open, commitCamera, getPanBounds, runCameraLoop]);

  const handleResetLayout = () => {
    playClick(540);
    const fresh = buildDefaultPositions();
    setNodePositions(fresh);
    window.setTimeout(() => fitBoard(fresh), 30);
  };

  const focusTruth = (truthId: TruthId) => {
    const el = viewportRef.current;
    if (!el) return;
    const node = TRUTH_MAP[truthId];
    if (!node) return;
    const pos = nodePositions[truthId] ?? node.position;
    const w = getCardWidth(node);
    const h = cardHeights[truthId] ?? getDefaultCardHeight(node);
    const targetZoom = 0.92;
    animateCameraTo(targetZoom, {
      x: el.clientWidth / 2 - (pos.x + w / 2) * targetZoom,
      y: el.clientHeight / 2 - (pos.y + h / 2) * targetZoom,
    });
    playClick(540);
  };

  const clueCitations = useMemo(() => {
    const map: Record<number, string[]> = {};
    TRUTH_NODES.forEach((t) => {
      truthDrafts[t.id]?.clueSlots.forEach((cid) => {
        if (cid !== null) {
          map[cid] = map[cid] || [];
          map[cid].push(t.caseCode);
        }
      });
    });
    RELATION_LINKS.forEach((l) => {
      const cid = relationDrafts[l.id]?.bridgeClueId;
      if (cid !== null && cid !== undefined) {
        map[cid] = map[cid] || [];
        map[cid].push(l.title);
      }
    });
    return map;
  }, [truthDrafts, relationDrafts, contentVersion]);

  const sortedCollectedClues = useMemo(() => {
    const list = [...collectedClues]
      .map((id) => CLUE_MAP[id])
      .filter(Boolean)
      .sort((a, b) => a.chapter - b.chapter || a.id - b.id);

    return list.filter((c) => {
      if (clueFilterChapter !== 'all' && c.chapter !== clueFilterChapter) return false;
      if (clueSearch.trim()) {
        const q = clueSearch.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.source.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [collectedClues, clueFilterChapter, clueSearch, contentVersion]);

  const focusRelation = (linkId: string) => {
    const el = viewportRef.current;
    const geom = computeRelationGeometry(linkId, nodePositions, cardHeights);
    if (el) {
      const targetZoom = Math.max(targetCamRef.current.zoom, 0.88);
      animateCameraTo(targetZoom, {
        x: el.clientWidth / 2 - geom.midX * targetZoom,
        y: el.clientHeight / 2 - geom.midY * targetZoom,
      });
    }
    const linkDef = RELATION_LINKS.find((l) => l.id === linkId);
    if (linkDef && unlockedTruths.has(linkDef.from) && unlockedTruths.has(linkDef.to)) {
      setActiveRelationId(linkId);
      setOpenTargetPicker(null);
    }
    playClick(560);
  };

  const verifiedCoreCount = useMemo(
    () => unlockedCoreNodes.filter((n) => truthDrafts[n.id]?.status === 'verified').length,
    [unlockedCoreNodes, truthDrafts]
  );

  const verifiedSubCount = useMemo(
    () => unlockedSubNodes.filter((n) => truthDrafts[n.id]?.status === 'verified').length,
    [unlockedSubNodes, truthDrafts]
  );

  const verifiedExtCount = useMemo(
    () => unlockedExtendedNodes.filter((n) => truthDrafts[n.id]?.status === 'verified').length,
    [unlockedExtendedNodes, truthDrafts]
  );

  const consistentLinks = useMemo(
    () => visibleRelationLinks.filter((link) => relationDrafts[link.id]?.status === 'consistent'),
    [visibleRelationLinks, relationDrafts]
  );

  const staleLinks = useMemo(
    () => visibleRelationLinks.filter((link) => relationDrafts[link.id]?.status === 'stale'),
    [visibleRelationLinks, relationDrafts]
  );

  const conflictLinks = useMemo(
    () => visibleRelationLinks.filter((link) => relationDrafts[link.id]?.status === 'conflict'),
    [visibleRelationLinks, relationDrafts]
  );

  const consistentRelationCount = consistentLinks.length;
  const staleOrConflictRelationCount = staleLinks.length + conflictLinks.length;

  const graphAnalysis = useMemo(
    () => analyzeTruthGraph(unlockedTruths, truthDrafts, relationDrafts),
    [unlockedTruths, truthDrafts, relationDrafts, contentVersion]
  );

  const completedChainCount = useMemo(
    () => graphAnalysis.chains.filter((c) => c.status === 'complete').length,
    [graphAnalysis.chains]
  );

  const totalEchoCount =
    graphAnalysis.sharedClueEchoes.length + graphAnalysis.suspectResonances.length;
  const totalTensionCount =
    graphAnalysis.contradictions.length + staleLinks.length + conflictLinks.length;

  const activeChainState = useMemo(
    () =>
      activeChainId
        ? graphAnalysis.chains.find((c) => c.def.id === activeChainId) ?? null
        : null,
    [activeChainId, graphAnalysis.chains]
  );

  const activeContradiction = useMemo(
    () =>
      activeContradictionId
        ? graphAnalysis.contradictions.find((c) => c.id === activeContradictionId) ?? null
        : null,
    [activeContradictionId, graphAnalysis.contradictions]
  );

  const activeSuspectGroup = useMemo(
    () =>
      activeSuspectEmblem
        ? graphAnalysis.suspectResonances.find((g) => g.emblem === activeSuspectEmblem) ?? null
        : null,
    [activeSuspectEmblem, graphAnalysis.suspectResonances]
  );

  // Derived highlight sets for crisp cascade visual feedback
  const focusSets = useMemo(() => {
    const highlightedNodes = new Set<TruthId>();
    const highlightedLinks = new Set<string>();
    let hasActiveFocus = false;

    if (activeChainState) {
      hasActiveFocus = true;
      activeChainState.unlockedNodes.forEach((id) => highlightedNodes.add(id));
      activeChainState.visibleLinks.forEach((lid) => highlightedLinks.add(lid));
    } else if (activeContradiction) {
      hasActiveFocus = true;
      highlightedNodes.add(activeContradiction.nodeA);
      highlightedNodes.add(activeContradiction.nodeB);
      visibleRelationLinks.forEach((l) => {
        if (
          (l.from === activeContradiction.nodeA && l.to === activeContradiction.nodeB) ||
          (l.from === activeContradiction.nodeB && l.to === activeContradiction.nodeA)
        ) {
          highlightedLinks.add(l.id);
        }
      });
    } else if (activeSuspectGroup) {
      hasActiveFocus = true;
      activeSuspectGroup.nodeIds.forEach((id) => highlightedNodes.add(id));
      visibleRelationLinks.forEach((l) => {
        if (
          activeSuspectGroup.nodeIds.includes(l.from) &&
          activeSuspectGroup.nodeIds.includes(l.to)
        ) {
          highlightedLinks.add(l.id);
        }
      });
    } else if (hoveredClueId !== null) {
      hasActiveFocus = true;
      visibleNodes.forEach((n) => {
        if (truthDrafts[n.id]?.clueSlots.includes(hoveredClueId)) {
          highlightedNodes.add(n.id);
        }
      });
      visibleRelationLinks.forEach((l) => {
        if (relationDrafts[l.id]?.bridgeClueId === hoveredClueId) {
          highlightedLinks.add(l.id);
          highlightedNodes.add(l.from);
          highlightedNodes.add(l.to);
        }
      });
      // If clue isn't pinned anywhere yet, don't dim the board
      if (highlightedNodes.size === 0 && highlightedLinks.size === 0) {
        hasActiveFocus = false;
      }
    } else if (hoveredNodeId) {
      hasActiveFocus = true;
      highlightedNodes.add(hoveredNodeId);
      visibleRelationLinks.forEach((l) => {
        if (l.from === hoveredNodeId || l.to === hoveredNodeId) {
          highlightedLinks.add(l.id);
          highlightedNodes.add(l.from);
          highlightedNodes.add(l.to);
        }
      });
      // Include parent/child expansion lineage as 1-hop neighbors
      TRUTH_NODES.forEach((n) => {
        const src = expansionMetaByNode[n.id]?.sourceTruthId ?? n.parentTruthId;
        if (src === hoveredNodeId && unlockedTruths.has(n.id)) {
          highlightedNodes.add(n.id);
        }
        if (n.id === hoveredNodeId && src && unlockedTruths.has(src)) {
          highlightedNodes.add(src);
        }
      });
    }

    return { hasActiveFocus, highlightedNodes, highlightedLinks };
  }, [
    activeChainState,
    activeContradiction,
    activeSuspectGroup,
    hoveredClueId,
    hoveredNodeId,
    visibleNodes,
    visibleRelationLinks,
    truthDrafts,
    relationDrafts,
    expansionMetaByNode,
    unlockedTruths,
  ]);

  const focusNodePair = (nodeA: TruthId, nodeB: TruthId) => {
    const el = viewportRef.current;
    if (!el) return;
    const pA = nodePositions[nodeA] ?? TRUTH_MAP[nodeA]?.position ?? { x: 0, y: 0 };
    const pB = nodePositions[nodeB] ?? TRUTH_MAP[nodeB]?.position ?? { x: 0, y: 0 };
    const wA = TRUTH_MAP[nodeA] ? getCardWidth(TRUTH_MAP[nodeA]) : CORE_CARD_W;
    const wB = TRUTH_MAP[nodeB] ? getCardWidth(TRUTH_MAP[nodeB]) : CORE_CARD_W;
    const hA = cardHeights[nodeA] ?? DEFAULT_CORE_H;
    const hB = cardHeights[nodeB] ?? DEFAULT_CORE_H;
    const minX = Math.min(pA.x, pB.x);
    const maxX = Math.max(pA.x + wA, pB.x + wB);
    const minY = Math.min(pA.y, pB.y);
    const maxY = Math.max(pA.y + hA, pB.y + hB);
    const spanW = Math.max(600, maxX - minX + 200);
    const spanH = Math.max(480, maxY - minY + 200);
    const targetZoom = clampZoom(
      Math.min(0.92, Math.min(el.clientWidth / spanW, el.clientHeight / spanH))
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    animateCameraTo(targetZoom, {
      x: el.clientWidth / 2 - cx * targetZoom,
      y: el.clientHeight / 2 - cy * targetZoom,
    });
    playClick(520);
  };

  const focusChain = (chainId: string) => {
    const chain = graphAnalysis.chains.find((c) => c.def.id === chainId);
    if (!chain) return;
    if (activeChainId === chainId) {
      setActiveChainId(null);
      return;
    }
    setActiveChainId(chainId);
    setActiveContradictionId(null);
    setActiveSuspectEmblem(null);
    const el = viewportRef.current;
    if (el && chain.unlockedNodes.length > 0) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      chain.unlockedNodes.forEach((id) => {
        const p = nodePositions[id] ?? TRUTH_MAP[id].position;
        const w = getCardWidth(TRUTH_MAP[id]);
        const h = cardHeights[id] ?? getDefaultCardHeight(TRUTH_MAP[id]);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x + w);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y + h);
      });
      const targetZoom = clampZoom(
        Math.min(
          0.9,
          Math.min((el.clientWidth - 96) / (maxX - minX + 180), (el.clientHeight - 140) / (maxY - minY + 180))
        )
      );
      animateCameraTo(targetZoom, {
        x: el.clientWidth / 2 - ((minX + maxX) / 2) * targetZoom,
        y: el.clientHeight / 2 - ((minY + maxY) / 2) * targetZoom,
      });
    }
    playClick(580);
  };

  if (!open) return null;

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const isForcePan = spaceHeld || e.button === 1;
    if (!isForcePan && (e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    if (e.button !== 0 && e.button !== 1) return;

    if (isForcePan) {
      e.preventDefault();
      e.stopPropagation();
    }

    // Track touch points for smooth two-finger pinch-to-zoom
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2) {
        const pts = [...activeTouchesRef.current.values()];
        const rect = viewportRef.current?.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
        const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
        const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        pinchStateRef.current = {
          dist,
          midX,
          midY,
          zoom: camRef.current.zoom,
          worldX: (midX - camRef.current.x) / camRef.current.zoom,
          worldY: (midY - camRef.current.y) / camRef.current.zoom,
        };
        setIsPanning(true);
        return;
      }
    }

    stopCameraLoop();
    inertiaVelRef.current = { vx: 0, vy: 0 };
    const startT = performance.now();
    pointerSamplesRef.current = [{ x: e.clientX, y: e.clientY, t: startT }];
    setOpenTargetPicker(null);
    setIsPanning(true);
    panStart.current = {
      x: e.clientX,
      y: e.clientY,
      px: camRef.current.x,
      py: camRef.current.y,
      lastX: e.clientX,
      lastY: e.clientY,
      lastT: startT,
      pointerId: e.pointerId,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture failure on synthetic events
    }
  };

  const handleStartDragNode = (truthId: TruthId, e: React.MouseEvent) => {
    if (spaceHeld || e.button === 1) return; // Allow Space+drag / Middle-drag panning directly over card headers
    e.stopPropagation();
    stopCameraLoop();
    inertiaVelRef.current = { vx: 0, vy: 0 };
    setOpenTargetPicker(null);
    setDraggingNodeId(truthId);
    const cur = nodePositions[truthId];
    nodeDragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingNodeId) return;

    if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2 && pinchStateRef.current) {
        const pts = [...activeTouchesRef.current.values()];
        const rect = viewportRef.current?.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
        const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
        const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const ps = pinchStateRef.current;
        const rawZ = ps.zoom * (dist / ps.dist);
        const elasticZ = Math.max(SOFT_MIN_ZOOM, Math.min(SOFT_MAX_ZOOM, rawZ));
        const bounds = getPanBounds(elasticZ);
        const nextX = applyRubberBand(midX - ps.worldX * elasticZ, bounds.minX, bounds.maxX, 180, 0.4);
        const nextY = applyRubberBand(midY - ps.worldY * elasticZ, bounds.minY, bounds.maxY, 160, 0.4);
        targetCamRef.current = { zoom: elasticZ, x: nextX, y: nextY };
        commitCamera(elasticZ, nextX, nextY, false);
        return;
      }
    }

    if (!isPanning || (panStart.current.pointerId !== -1 && e.pointerId !== panStart.current.pointerId)) {
      return;
    }

    const now = performance.now();
    const samples = pointerSamplesRef.current;
    samples.push({ x: e.clientX, y: e.clientY, t: now });
    // Keep only recent 95ms sample window for crisp, jitter-free release velocity
    while (samples.length > 2 && now - samples[0].t > 95) {
      samples.shift();
    }
    panStart.current.lastX = e.clientX;
    panStart.current.lastY = e.clientY;
    panStart.current.lastT = now;

    const bounds = getPanBounds(camRef.current.zoom);
    const rawX = panStart.current.px + (e.clientX - panStart.current.x);
    const rawY = panStart.current.py + (e.clientY - panStart.current.y);
    const nextX = applyRubberBand(rawX, bounds.minX, bounds.maxX, 220, 0.42);
    const nextY = applyRubberBand(rawY, bounds.minY, bounds.maxY, 190, 0.42);
    targetCamRef.current = { zoom: camRef.current.zoom, x: nextX, y: nextY };
    commitCamera(camRef.current.zoom, nextX, nextY, false);
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.delete(e.pointerId);
      if (activeTouchesRef.current.size < 2) {
        pinchStateRef.current = null;
      }
    }
    if (isPanning) {
      const now = performance.now();
      const staleMs = now - panStart.current.lastT;
      const samples = pointerSamplesRef.current;
      if (staleMs > 75 || samples.length < 2) {
        inertiaVelRef.current = { vx: 0, vy: 0 };
      } else {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dtMs = Math.max(8, last.t - first.t);
        const rawVx = (last.x - first.x) / dtMs;
        const rawVy = (last.y - first.y) / dtMs;
        // Calm, controllable fling speed cap
        inertiaVelRef.current = {
          vx: Math.max(-2.1, Math.min(2.1, rawVx)),
          vy: Math.max(-2.1, Math.min(2.1, rawVy)),
        };
      }
      pointerSamplesRef.current = [];
      setIsPanning(false);
      panStart.current.pointerId = -1;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      const bounds = getPanBounds(targetCamRef.current.zoom);
      const outOfBounds =
        targetCamRef.current.x < bounds.minX - 0.5 ||
        targetCamRef.current.x > bounds.maxX + 0.5 ||
        targetCamRef.current.y < bounds.minY - 0.5 ||
        targetCamRef.current.y > bounds.maxY + 0.5 ||
        targetCamRef.current.zoom < MIN_ZOOM - 0.001 ||
        targetCamRef.current.zoom > MAX_ZOOM + 0.001;
      if (outOfBounds || Math.hypot(inertiaVelRef.current.vx, inertiaVelRef.current.vy) > 0.04) {
        runCameraLoop();
      } else {
        commitCamera(
          clampZoom(camRef.current.zoom),
          camRef.current.x,
          camRef.current.y,
          true
        );
      }
    }
    setDraggingNodeId(null);
  };

  const handleBoardDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    if (e.shiftKey) {
      fitBoard();
      return;
    }
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cur = targetCamRef.current.zoom;
    const nextZ = cur > 1.2 ? 0.72 : Math.min(MAX_ZOOM, cur * 1.38);
    zoomAroundScreenPoint(nextZ, mx, my);
  };

  const handleCluePickFromDrawer = (clueId: number) => {
    if (!armedSlot) {
      playClick(380);
      return;
    }
    if (armedSlot.kind === 'truth') {
      const nodeDef = TRUTH_MAP[armedSlot.truthId];
      const draft = truthDrafts[armedSlot.truthId];
      const canEdit =
        draft.status !== 'verified' || (nodeDef.kind === 'core' && armedSlot.slotIndex === 2);
      if (!canEdit) return;
      playPinSnap();
      onAssignClueSlot(armedSlot.truthId, armedSlot.slotIndex, clueId);
      const nextEmpty = ([0, 1] as const).find(
        (idx) => idx !== armedSlot.slotIndex && draft.clueSlots[idx] === null
      );
      if (draft.status !== 'verified' && nextEmpty !== undefined && armedSlot.slotIndex < 1) {
        setArmedSlot({ kind: 'truth', truthId: armedSlot.truthId, slotIndex: nextEmpty });
      } else {
        setArmedSlot(null);
      }
    } else if (armedSlot.kind === 'relation') {
      onUpdateRelation(armedSlot.linkId, { bridgeClueId: clueId });
      setArmedSlot(null);
    }
  };

  const updateRelationHover = (linkId: string, e: React.MouseEvent) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHoveredRelation({
      id: linkId,
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    });
  };

  const activeRelationDef = activeRelationId
    ? visibleRelationLinks.find((l) => l.id === activeRelationId) || null
    : null;
  const activeRelationDraft: RelationDraftState | null = activeRelationDef
    ? relationDrafts[activeRelationDef.id] ?? {
        relationType: null,
        bridgeClueId: null,
        status: 'unlinked',
        feedback: '',
      }
    : null;

  const gridMinor = Math.max(12, Math.round(28 * zoom));
  const gridMajor = Math.max(60, Math.round(140 * zoom));

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0d0b08]/92 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟真相图谱悬案壁板"
    >
      <div className="w-full h-full max-w-[1640px] max-h-[960px] walnut-frame border border-[#c59b45]/35 shadow-[0_24px_64px_rgba(0,0,0,0.82)] p-1.5 sm:p-2 flex flex-col overflow-hidden animate-fade-slide">
        <div className="flex-1 min-h-0 border border-[#c59b45]/28 flex flex-col overflow-hidden bg-[#191511]">
          {/* Top Walnut & Engraved Brass Drafting Rail */}
          <header className="shrink-0 broadsheet-masthead text-[#f1e7d2] px-4 py-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 shrink-0 bg-[#18130e] border border-[#c59b45]/55 flex items-center justify-center text-[#dfb868]">
                <CrpgTruthWebIcon className="w-4 h-4" />
              </div>
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h2 className="font-display text-lg font-bold tracking-wide text-[#f6eedb] whitespace-nowrap shrink-0">
                  雾钟真相壁板
                </h2>
              </div>
              <div className="hidden md:flex items-center gap-2 text-xs text-[#cbbda4] font-mono-num whitespace-nowrap">
                <span>
                  核心卷 {verifiedCoreCount}/{unlockedCoreNodes.length}
                </span>
                {unlockedSubNodes.length > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#e2be70]">
                      附卷 {verifiedSubCount}/{unlockedSubNodes.length}
                    </span>
                  </>
                )}
                {unlockedExtendedNodes.length > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#ef8e85]">
                      延申 {verifiedExtCount}/{unlockedExtendedNodes.length}
                    </span>
                  </>
                )}
                {visibleRelationLinks.length > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span>
                      丝线闭环 {consistentRelationCount}/{visibleRelationLinks.length}
                    </span>
                  </>
                )}
                {staleOrConflictRelationCount > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#ef8e85] font-bold">
                      待勘 {staleOrConflictRelationCount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Bookmark Tabs, Optical Loupe Zoom & Press Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {visibleNodes.length > 0 && (
                <div className="hidden xl:flex items-end gap-1 pr-2.5 border-r border-[#5c4c39]">
                  {unlockedCoreNodes.map((node) => {
                    const verified = truthDrafts[node.id]?.status === 'verified';
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => focusTruth(node.id)}
                        className={`px-2 py-1 text-xs font-mono-num border-t border-x border-b-2 transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                          verified
                            ? 'bg-[#2b5941] text-[#f3ede0] border-[#5ba37d] border-b-[#173626]'
                            : 'bg-[#eadec3] text-[#191714] border-[#b7a586] border-b-[#8c7a5c] hover:bg-[#f6eedb]'
                        }`}
                        title={`定位核心真相 ${node.caseCode}：${node.title}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            verified ? 'bg-[#a4e6c0]' : 'bg-[#8c2e26]'
                          }`}
                        />
                        <span>{node.caseCode.replace('案卷 ', '')}</span>
                      </button>
                    );
                  })}

                  {unlockedSubNodes.map((node) => {
                    const verified = truthDrafts[node.id]?.status === 'verified';
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => focusTruth(node.id)}
                        className={`px-2 py-1 text-[11px] font-mono-num border-t border-x border-b-2 transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-0.5 ${
                          verified
                            ? 'bg-[#2b5941] text-[#f3ede0] border-[#8f6319] border-b-[#173626]'
                            : 'bg-[#f3e6c5] text-[#6d480e] border-[#c59b45] border-b-[#8f6319] hover:bg-[#faefd3]'
                        }`}
                        title={`定位子真相 ${node.caseCode}：${node.title}`}
                      >
                        <CornerDownRight className="w-3 h-3" />
                        <span>{node.caseCode.replace('附卷 ', '')}</span>
                      </button>
                    );
                  })}

                  {unlockedExtendedNodes.map((node) => {
                    const verified = truthDrafts[node.id]?.status === 'verified';
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => focusTruth(node.id)}
                        className={`px-2 py-1 text-[11px] font-mono-num border-t border-x border-b-2 transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-0.5 ${
                          verified
                            ? 'bg-[#2b5941] text-[#f3ede0] border-[#c5554c] border-b-[#173626]'
                            : 'bg-[#8c2e26] text-[#f3ead8] border-[#c5554c] border-b-[#4a1611] hover:bg-[#a6392f]'
                        }`}
                        title={`定位新增延申真相 ${node.caseCode}：${node.title}`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{node.caseCode.replace('延申卷 ', '')}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Brass Optical Loupe Controls */}
              <div className="flex items-center border border-[#c59b45]/45 bg-[#15110d]">
                <button
                  type="button"
                  onClick={() => zoomAroundCenter(targetCamRef.current.zoom / 1.18)}
                  className="p-1.5 text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="缩小画布"
                  title="平滑缩小（最小 25%）"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick(540);
                    zoomAroundCenter(1);
                  }}
                  title="平滑复位至 100% 原始清晰字号"
                  className="px-2 min-w-[46px] text-center text-xs font-mono-num text-[#e2be70] hover:bg-[#2c241b] border-x border-[#4a3e31] cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => zoomAroundCenter(targetCamRef.current.zoom * 1.18)}
                  className="p-1.5 text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="放大画布"
                  title="平滑放大（最大 185%）"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fitBoard()}
                  className="p-1.5 border-l border-[#4a3e31] text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="重置视角并适配全图"
                  title="平滑全图适配"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetLayout}
                  className="p-1.5 border-l border-[#4a3e31] text-[#c59b45] hover:bg-[#2c241b] cursor-pointer"
                  aria-label="整理案卷排版"
                  title="一键整理全部案卷位置并适配全图"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick(500);
                    setMinimapOpen((v) => !v);
                  }}
                  className={`p-1.5 border-l border-[#4a3e31] cursor-pointer transition-colors ${
                    minimapOpen
                      ? 'bg-[#2c241b] text-[#f3d48a]'
                      : 'text-[#b4a790] hover:bg-[#2c241b] hover:text-[#e2be70]'
                  }`}
                  aria-label="开关缩略图导航"
                  title="开关右下角案卷缩略图导航"
                >
                  <MapIcon className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onVerifyAll}
                className="px-2.5 py-1.5 text-xs font-medium bg-[#221c15] border border-[#78654e] text-[#e9dfc9] hover:border-[#c59b45] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
                title="填满对象与两条证据时会自动核验；也可手动触发一次全图复检"
              >
                <Stamp className="w-3.5 h-3.5 text-[#c59b45]" />
                <span>全图复检</span>
              </button>

              {onOpenConfigStudio && (
                <button
                  type="button"
                  onClick={onOpenConfigStudio}
                  className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                    isUsingCustomContentConfig()
                      ? 'bg-[#2e2416] border-[#c59b45] text-[#f3dfb6] hover:bg-[#3a2d1b]'
                      : 'bg-[#221c15] border-[#78654e] text-[#e9dfc9] hover:border-[#c59b45]'
                  }`}
                  title="打开配置 JSON 工坊直接修改真相与线索规则并实时生效"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#c59b45]" />
                  <span>配置 JSON</span>
                </button>
              )}

              {allTruthsVerified && (
                <button
                  type="button"
                  onClick={onSealFinalCase}
                  className="px-3.5 py-1.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  封存终局档案
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-bold bg-[#1c1712] border border-[#c59b45]/50 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>返回场景</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Integrated Truth Bond Tier Strip (Bond tiers are ONLY shown here inside Truth Web) */}
          {bondSummary && (
            <section
              aria-label="真相羁绊"
              className="shrink-0 bg-[#231d16] border-b-2 border-[#8a5d14]/70 text-[#f3ead8]"
            >
              <div className="px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#e2be70] shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>真相羁绊</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FACTION_ORDER.map((fid) => {
                      const st = bondSummary.byFaction[fid];
                      const vis = FACTION_VISUALS[fid];
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => {
                            playClick(520);
                            setBondPanelOpen((v) => !v);
                          }}
                          title={`${vis.name}阵营：已获结局卡 ${st.realCount} 张${st.isOverridden ? `（当前测试锁定 ${st.highestTier} 阶）` : ''} — 点击展开详情`}
                          className={`px-2 py-0.5 text-[11px] font-mono-num font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            st.highestTier > 0
                              ? vis.stampClass
                              : 'bg-[#1a1510] text-[#9e927f] border-[#4c4234] hover:border-[#c59b45]'
                          }`}
                        >
                          <span>{vis.name}</span>
                          <span>T{st.highestTier}</span>
                          {st.isOverridden && (
                            <FlaskConical className="w-3 h-3 text-[#f8e1a2]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <span className="hidden xl:inline text-[11px] text-[#b4a790] whitespace-nowrap">
                    梯度 1/3/5/7/10 张 · 已激活 {bondSummary.allUnlockedBuffs.length} 项 Buff
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onResetDebugTiers &&
                    debugTierOverrides &&
                    FACTION_ORDER.some((f) => debugTierOverrides[f] !== null) && (
                      <button
                        type="button"
                        onClick={() => {
                          playClick(430);
                          onResetDebugTiers();
                        }}
                        className="px-2 py-0.5 text-[10px] font-bold bg-[#382b18] border border-[#c59b45] text-[#f3d48a] hover:bg-[#8c2e26] hover:text-[#faf3e3] transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>还原真实</span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => {
                      playClick(520);
                      setBondPanelOpen((v) => !v);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      bondPanelOpen
                        ? 'bg-[#c59b45] text-[#191714] border-[#f5eedc]'
                        : 'bg-[#2c2215] text-[#f3dfb6] border-[#c59b45]/75 hover:bg-[#3f301c]'
                    }`}
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span>{bondPanelOpen ? '收起阵营羁绊' : '阵营羁绊'}</span>
                  </button>
                </div>
              </div>

              {/* Expandable In-Canvas Bond Details & Direct T0-T5 Debug Controls */}
              {bondPanelOpen && (
                <div className="border-t border-[#c59b45]/40 bg-[#efe5cf] text-[#191714] px-4 py-3 space-y-3 max-h-[38vh] overflow-y-auto shadow-[inset_0_4px_12px_rgba(25,20,14,0.16)]">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    {FACTION_ORDER.map((fid) => {
                      const st = bondSummary.byFaction[fid];
                      const vis = FACTION_VISUALS[fid];
                      const override = debugTierOverrides?.[fid] ?? null;
                      const defs = FACTION_BOND_BUFFS[fid];

                      return (
                        <div
                          key={fid}
                          className="border-2 border-[#191714] bg-[#f8f1e2] p-2.5 space-y-2 shadow-[2px_3px_0_rgba(25,23,20,0.18)]"
                        >
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-[#b6a78b]">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold ${vis.stampClass}`}
                              >
                                {vis.glyph}
                              </span>
                              <span className="font-bold text-xs">{vis.name}阵营</span>
                            </div>
                            <div className="text-right font-mono-num">
                              <span className={`px-1.5 py-0.5 text-[10px] font-bold border ${st.highestTier > 0 ? vis.stampClass : 'bg-[#e3dac7] text-[#5c5345] border-[#a3967f]'}`}>
                                T{st.highestTier}
                              </span>
                              <span className="ml-1 text-[10px] text-[#5c5345]">
                                {st.isOverridden ? `调试(${st.effectiveCount}张)` : `${st.realCount}张`}
                              </span>
                              {factionPoints && fid !== 'economy' && (
                                <span className="ml-1.5 text-[10px] font-bold text-[#6e521e]">
                                  · {factionPoints[fid] ?? 0}点
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Direct T-Tier Debug Buttons (hidden behind Alt+Shift+D or subtle toggle) */}
                          {showDebugControls && onSetDebugTier && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-[#5c5345]">
                                <span className="font-bold">直接设置 T 级（调试）：</span>
                                {override !== null && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playClick(430);
                                      onSetDebugTier(fid, null);
                                    }}
                                    className="text-[#8c2e26] font-bold hover:underline cursor-pointer"
                                  >
                                    恢复自动
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-6 gap-1">
                                {([0, 1, 2, 3, 4, 5] as const).map((tierVal) => {
                                  const selected =
                                    override === tierVal ||
                                    (override === null && st.highestTier === tierVal);
                                  const isForced = override === tierVal;
                                  return (
                                    <button
                                      key={tierVal}
                                      type="button"
                                      onClick={() => {
                                        playClick(460 + tierVal * 45);
                                        onSetDebugTier(fid, tierVal);
                                      }}
                                      title={`直接设为 ${vis.name} T${tierVal}（等效 ${TIER_TO_CARD_COUNT[tierVal]} 张结局卡）`}
                                      className={`py-1 text-[10px] font-mono-num font-bold border transition-colors cursor-pointer ${
                                        isForced
                                          ? `${vis.stampClass} ring-1 ring-[#191714]`
                                          : selected
                                          ? 'bg-[#d9ccb2] border-[#191714] text-[#191714]'
                                          : 'bg-[#fffaf0] border-[#9e9078] text-[#52493b] hover:border-[#191714]'
                                      }`}
                                    >
                                      T{tierVal}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Tier Buff List (simultaneous tiers T1..T5) */}
                          <div className="space-y-1 pt-0.5">
                            {defs.map((b) => {
                              const unlocked = st.effectiveCount >= b.threshold;
                              return (
                                <div
                                  key={b.tier}
                                  className={`px-1.5 py-1 text-[10px] border flex items-start gap-1 ${
                                    unlocked
                                      ? vis.badgeClass
                                      : 'bg-[#efe6d4]/70 border-[#c9bba0] text-[#7c7262]'
                                  }`}
                                >
                                  {unlocked ? (
                                    <Check className="w-3 h-3 shrink-0 mt-0.5" />
                                  ) : (
                                    <Lock className="w-3 h-3 shrink-0 mt-0.5 opacity-60" />
                                  )}
                                  <div className="min-w-0 leading-snug">
                                    <span className="font-bold font-mono-num">T{b.tier}({b.threshold}张)：</span>
                                    <span>{b.effect}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {onOpenBondPrivileges && (
                            <button
                              type="button"
                              onClick={() => {
                                playClick(540);
                                onOpenBondPrivileges(
                                  fid === 'economy' ? undefined : (fid as 'innovation' | 'order' | 'doubt')
                                );
                              }}
                              className={`w-full mt-1 py-1 px-2 text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                fid === 'economy' && st.highestTier > 0
                                  ? `${vis.stampClass} hover:brightness-110`
                                  : 'bg-[#efe6d4] text-[#5d5344] border-[#b6a78b] hover:border-[#191714]'
                              }`}
                            >
                              {fid === 'economy'
                                ? '打开技艺档案 [K] →'
                                : `查看${vis.name} · 技艺档案 [K]`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Verified Outcome Cards Inline Summary */}
                  <div className="pt-2 border-t border-dashed border-[#a6987e] flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-[#3d352a] shrink-0">
                      已核验结局卡（{bondSummary.totalOutcomeCount} 张，无阵营 {bondSummary.neutralOutcomeCount} 张）：
                    </span>
                    {typeof unbindCards === 'number' && unbindCards > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold border border-[#8c2e26] bg-[#f5e4e1] text-[#681f19]">
                        解绑卡 ×{unbindCards}
                      </span>
                    )}
                    {bondSummary.verifiedOutcomes.length === 0 ? (
                      <span className="text-[#695f4f]">暂未核验结局卡，填入带阵营分数的线索后自动计入。</span>
                    ) : (
                      bondSummary.verifiedOutcomes.map((item) => {
                        const cls = item.classification;
                        const singleV =
                          cls.factions.length === 1 ? FACTION_VISUALS[cls.factions[0]] : null;
                        return (
                          <span
                            key={item.truthId}
                            title={`秩${cls.totals.order} · 创${cls.totals.innovation} · 经${cls.totals.economy} · 疑${cls.totals.doubt}`}
                            className={`px-2 py-0.5 text-[10px] font-bold border ${
                              cls.kind === 'none'
                                ? 'bg-[#e6decb] text-[#5c5345] border-[#a3967f]'
                                : cls.kind === 'single' && singleV
                                ? singleV.badgeClass
                                : 'bg-[#2a231c] text-[#f4d88c] border-[#8a5d14]'
                            }`}
                          >
                            {item.truthTitle}：{cls.shortLabel}
                          </span>
                        );
                      })
                    )}
                    {onSetDebugTier && (
                      <button
                        type="button"
                        onClick={() => setShowDebugControls((v) => !v)}
                        title="切换隐藏调试开关 (Alt+Shift+D)"
                        className="ml-auto px-1.5 py-0.5 text-[10px] font-mono-num text-[#8b7f6c] opacity-40 hover:opacity-100 hover:text-[#191714] transition-opacity cursor-pointer"
                      >
                        {showDebugControls ? '收起调试' : '···'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Main Split Workspace: Warm Cork Evidence Wall + Mahogany Casebook Tray */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
            {/* Infinite Pannable, Zoomable & Card-Draggable Corkboard */}
            <div
              ref={viewportRef}
              onPointerDownCapture={(e) => {
                if (spaceHeld || e.button === 1) {
                  handleBoardPointerDown(e);
                }
              }}
              onPointerDown={handleBoardPointerDown}
              onPointerMove={handleBoardPointerMove}
              onPointerUp={handleBoardPointerUp}
              onPointerCancel={handleBoardPointerUp}
              onDoubleClick={handleBoardDoubleClick}
              onAuxClick={(e) => {
                if (e.button === 1) e.preventDefault();
              }}
              style={{
                backgroundColor: '#cbb48c',
                backgroundImage:
                  'radial-gradient(rgba(68, 44, 18, 0.22) 1px, transparent 0), radial-gradient(rgba(255, 245, 218, 0.22) 1px, transparent 0), linear-gradient(to right, rgba(72, 54, 30, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(72, 54, 30, 0.08) 1px, transparent 1px), radial-gradient(ellipse at 50% 45%, rgba(255, 244, 214, 0.16) 0%, rgba(58, 38, 16, 0.26) 100%)',
                backgroundSize: `${gridMinor}px ${gridMinor}px, ${Math.max(
                  14,
                  Math.round(35 * zoom)
                )}px ${Math.max(14, Math.round(35 * zoom))}px, ${gridMajor}px ${gridMajor}px, ${gridMajor}px ${gridMajor}px, 100% 100%`,
                backgroundPosition: `${pan.x}px ${pan.y}px, ${pan.x + 7}px ${pan.y + 9}px, ${pan.x}px ${pan.y}px, ${pan.x}px ${pan.y}px, 0 0`,
                touchAction: 'none',
              }}
              className={`relative flex-1 min-h-[360px] overflow-hidden select-none shadow-[inset_0_0_48px_rgba(28,18,8,0.42)] ${
                draggingNodeId || isPanning
                  ? 'cursor-grabbing'
                  : spaceHeld
                  ? 'cursor-grab'
                  : 'cursor-grab'
              }`}
            >
              {/* Engraved Brass Corner Brackets & Corkboard Survey Compass */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-5 h-5 border-t-2 border-l-2 border-[#7a5a26]/65 z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 w-5 h-5 border-t-2 border-r-2 border-[#7a5a26]/65 z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 w-5 h-5 border-b-2 border-l-2 border-[#7a5a26]/65 z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 w-5 h-5 border-b-2 border-r-2 border-[#7a5a26]/65 z-10"
              />

              {/* Subtle Engraved Town Police Seal Branded onto Bottom-Right Cork */}
              <svg
                viewBox="0 0 180 180"
                className="pointer-events-none absolute bottom-5 right-5 w-40 h-40 opacity-[0.16] text-[#3a2611]"
                aria-hidden="true"
              >
                <circle cx="90" cy="90" r="82" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle
                  cx="90"
                  cy="90"
                  r="72"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <circle cx="90" cy="90" r="46" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <path
                  d="M90 12 L96 78 L168 90 L96 102 L90 168 L84 102 L12 90 L84 78 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <text
                  x="90"
                  y="88"
                  textAnchor="middle"
                  className="fill-current text-[10px] font-bold tracking-[0.2em]"
                >
                  FOGBELL
                </text>
                <text
                  x="90"
                  y="102"
                  textAnchor="middle"
                  className="fill-current text-[9px] font-mono-num"
                >
                  1948 · ARCHIVE
                </text>
              </svg>

              {/* Upright Taped Parchment Guide Scrap (0deg foreground text for crispness) */}
              <div className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-2xl">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#dfd0b1] border border-[#968366] -rotate-[0.9deg] translate-x-0.5 translate-y-0.5"
                />
                <div className="relative bg-[#fbf4e3] border border-[#7d6c53] shadow-[3px_3px_0_rgba(25,23,20,0.4)] px-3.5 py-1.5 text-xs text-[#241f19]">
                  <span
                    aria-hidden="true"
                    className="collage-tape absolute -top-2 left-6 w-12 h-3 rotate-2"
                  />
                  <span
                    aria-hidden="true"
                    className="pushpin-crimson w-2.5 h-2.5 rounded-full absolute -top-1 right-2.5"
                  />
                  {armedSlot ? (
                    <span className="text-[#8c2e26] font-bold">
                      正在指派线索：请点击右侧「物证索引盒」中的任意卡片填入高亮案线（或按 Esc 取消）
                    </span>
                  ) : (
                    <span>
                      拖动软木板平移 · 滚轮以指针为中心缩放 · 拖拽案卷顶栏自由布线 · 选定对象 + 2 条证据
                      <strong>自动核验</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Interactive Top-Right Drafting Lens Bar & Contextual Overlay Strip */}
              <div
                data-interactive="true"
                className="absolute top-3.5 right-4 z-20 flex flex-col items-end gap-2 max-w-[min(620px,calc(100%-2rem))]"
              >
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#1a140f] rotate-[0.6deg] translate-x-0.5 translate-y-0.5 opacity-60"
                  />
                  <div className="relative flex items-center bg-[#231b13] border border-[#c59b45]/75 shadow-[3px_3px_0_rgba(12,9,6,0.65)] divide-x divide-[#4d3f2e]">
                    {(
                      [
                        { id: 'all', label: '全部丝线', icon: GitBranch, count: visibleRelationLinks.length, tone: '' },
                        { id: 'echo', label: '共证回响', icon: Radar, count: totalEchoCount, tone: totalEchoCount > 0 ? 'text-[#e2be70]' : '' },
                        { id: 'tension', label: '逻辑抵牾', icon: AlertOctagon, count: totalTensionCount, tone: totalTensionCount > 0 ? 'text-[#f09d97]' : '' },
                        { id: 'chains', label: '闭环链条', icon: Layers, count: `${completedChainCount}/${CONSPIRACY_CHAINS.length}`, tone: completedChainCount > 0 ? 'text-[#8ad1a8]' : '' },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = graphLens === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            playClick(540);
                            setGraphLens(tab.id);
                            if (tab.id === 'all') {
                              setActiveChainId(null);
                              setActiveContradictionId(null);
                              setActiveSuspectEmblem(null);
                            }
                          }}
                          className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#8c2e26] text-[#faf3e3]'
                              : 'text-[#e4dac3] hover:bg-[#33271c]'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#faf3e3]' : tab.tone || 'text-[#c59b45]'}`} />
                          <span>{tab.label}</span>
                          <span
                            className={`font-mono-num text-[10px] px-1 py-0.5 ${
                              active ? 'bg-[#191511]/45 text-[#f6ead0]' : 'bg-[#15110d] text-[#cbbda4]'
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contextual Strip for Conspiracy Chains */}
                {graphLens === 'chains' && (
                  <div className="bg-[#fbf4e3] border-2 border-[#271d14] shadow-[4px_4px_0_rgba(25,21,16,0.55)] p-2 flex flex-col gap-1.5 max-w-full">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {graphAnalysis.chains.map((chain) => {
                        const selected = activeChainId === chain.def.id;
                        return (
                          <button
                            key={chain.def.id}
                            type="button"
                            onClick={() => focusChain(chain.def.id)}
                            className={`px-2.5 py-1 text-[11px] border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                              selected
                                ? 'bg-[#191511] text-[#f5ecd9] border-[#c59b45] font-bold'
                                : chain.status === 'complete'
                                ? 'bg-[#e3efe7] text-[#1a3c2a] border-[#2b5941] font-bold hover:bg-[#d3e6da]'
                                : chain.status === 'broken'
                                ? 'bg-[#faeae8] text-[#80231c] border-[#8c2e26] font-bold hover:bg-[#f4dad6]'
                                : 'bg-[#fffdf6] text-[#3a3126] border-[#9c8c72] hover:border-[#191714]'
                            }`}
                            title={chain.def.subtitle}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: chain.status === 'complete' ? '#2b5941' : chain.def.color }}
                            />
                            <span>{chain.def.shortTitle}</span>
                            <span className="font-mono-num opacity-85">
                              {chain.consistentCount}/{chain.def.links.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {activeChainState && (
                      <div className="text-[11px] text-[#2c251c] border-t border-dashed border-[#a69578] pt-1.5 flex items-start justify-between gap-3">
                        <div>
                          <span className="font-bold text-[#8c2e26]">{activeChainState.def.title}：</span>
                          <span>
                            {activeChainState.status === 'complete'
                              ? activeChainState.def.synthesisText
                              : activeChainState.def.subtitle}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveChainId(null)}
                          className="text-[10px] underline text-[#5c5345] hover:text-[#191714] shrink-0 cursor-pointer"
                        >
                          取消高亮
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Contextual Strip for Shared Clue & Same-Suspect Echoes */}
                {graphLens === 'echo' && (
                  <div className="bg-[#fbf4e3] border-2 border-[#8f6319] shadow-[4px_4px_0_rgba(74,48,10,0.45)] p-2 flex flex-col gap-1.5 max-w-full">
                    {totalEchoCount === 0 ? (
                      <span className="text-[11px] text-[#5c5345] px-1">
                        暂未形成跨卷共证：将同一证据钉入两份案卷，或在多卷锁定同一嫌疑人即可触发共证回响。
                      </span>
                    ) : (
                      <>
                        {graphAnalysis.suspectResonances.length > 0 && (
                          <div className="flex flex-wrap justify-end items-center gap-1.5">
                            <span className="text-[10px] font-bold text-[#755013]">同嫌共振：</span>
                            {graphAnalysis.suspectResonances.map((grp) => {
                              const selected = activeSuspectEmblem === grp.emblem;
                              return (
                                <button
                                  key={grp.emblem}
                                  type="button"
                                  onClick={() => {
                                    playClick(560);
                                    setActiveChainId(null);
                                    setActiveContradictionId(null);
                                    setActiveSuspectEmblem(selected ? null : grp.emblem);
                                  }}
                                  className={`px-2 py-0.5 text-[11px] border cursor-pointer whitespace-nowrap ${
                                    selected
                                      ? 'bg-[#8f6319] text-[#faf3e3] border-[#191714] font-bold'
                                      : 'bg-[#fcf3dc] text-[#5c3e0d] border-[#b58735] hover:bg-[#f6e7bf]'
                                  }`}
                                >
                                  {grp.label} · {grp.nodeIds.length}卷
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {graphAnalysis.sharedClueEchoes.length > 0 && (
                          <div className="flex flex-wrap justify-end items-center gap-1.5">
                            <span className="text-[10px] font-bold text-[#5c5345]">共证线索：</span>
                            {graphAnalysis.sharedClueEchoes.slice(0, 8).map((echo) => {
                              const active = hoveredClueId === echo.clueId;
                              return (
                                <button
                                  key={echo.clueId}
                                  type="button"
                                  onMouseEnter={() => setHoveredClueId(echo.clueId)}
                                  onMouseLeave={() => setHoveredClueId(null)}
                                  onClick={() => setHoveredClueId(active ? null : echo.clueId)}
                                  className={`px-2 py-0.5 text-[11px] border cursor-pointer whitespace-nowrap ${
                                    active
                                      ? 'bg-[#191511] text-[#e2be70] border-[#c59b45] font-bold'
                                      : 'bg-[#fffdf6] text-[#2a2219] border-[#a59477] hover:border-[#8f6319]'
                                  }`}
                                >
                                  {echo.clueName} · {echo.nodeIds.length}卷
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Contextual Strip for Global Logical Contradictions & Conflicts */}
                {graphLens === 'tension' && (
                  <div className="bg-[#faeae8] border-2 border-[#8c2e26] shadow-[4px_4px_0_rgba(128,34,26,0.45)] p-2 flex flex-col gap-1.5 max-w-full">
                    {totalTensionCount === 0 ? (
                      <span className="text-[11px] text-[#2b5941] font-semibold px-1">
                        当前在板案卷之间未检测到逻辑抵牾或失效丝线。
                      </span>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {graphAnalysis.contradictions.map((c) => {
                          const selected = activeContradictionId === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setActiveChainId(null);
                                setActiveSuspectEmblem(null);
                                setActiveContradictionId(selected ? null : c.id);
                                if (!selected) {
                                  playContradictionAlert();
                                  focusNodePair(c.nodeA, c.nodeB);
                                }
                              }}
                              className={`px-2 py-0.5 text-[11px] border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                                selected
                                  ? 'bg-[#8c2e26] text-[#faf3e3] border-[#191714] font-bold'
                                  : 'bg-[#fff7f5] text-[#80231c] border-[#c06a61] hover:bg-[#f5dad6]'
                              }`}
                            >
                              <AlertOctagon className="w-3 h-3 shrink-0" />
                              <span>{c.title}</span>
                            </button>
                          );
                        })}
                        {[...conflictLinks, ...staleLinks].map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => focusRelation(l.id)}
                            className="px-2 py-0.5 text-[11px] bg-[#fcf4df] border border-[#b58735] text-[#613f0a] hover:bg-[#f4e5bd] cursor-pointer whitespace-nowrap"
                          >
                            {l.title} · {relationDrafts[l.id]?.status === 'stale' ? '待重审' : '冲突'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Upright Taped Yarn & Pin Legend at bottom-left */}
              <div className="absolute bottom-3.5 left-4 z-20 pointer-events-none">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#dfd0b1] border border-[#968366] rotate-[0.9deg] translate-x-0.5 translate-y-0.5"
                />
                <div className="relative bg-[#faf2df] border border-[#7d6c53] shadow-[3px_3px_0_rgba(25,23,20,0.4)] px-3 py-1.5 text-[11px] text-[#241f19] flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    aria-hidden="true"
                    className="pushpin-head w-2 h-2 rounded-full inline-block"
                  />
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <span className="inline-block w-3 h-2.5 bg-[#191714]" />
                    <span>核心案卷</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#755013]">
                    <span className="inline-block w-3 h-2.5 bg-[#f3e6c5] border border-[#8f6319]" />
                    <span>附卷子真相</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#8c2e26]">
                    <span className="inline-block w-3 h-2.5 bg-[#8c2e26]" />
                    <span>延申新卷</span>
                  </span>
                  <span className="text-[#9e8e74]">/</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3.5 h-0.5 bg-[#2b5941]" />
                    <span>稳固拉线</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3.5 border-t-2 border-dashed border-[#c59b45]" />
                    <span>共证回响</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3.5 border-t-2 border-dashed border-[#b02b22]" />
                    <span>抵牾警示</span>
                  </span>
                  <span className="hidden sm:inline text-[#9e8e74]">|</span>
                  <span className="hidden sm:inline text-[10px] font-mono-num text-[#5b4d3a]">
                    滚轮/双指缩放 · 拖空白/空格+拖/中键平移 · 双击放大
                  </span>
                </div>
              </div>

              {/* Interactive Brass Survey Minimap (Bottom-Right) */}
              {minimapOpen && visibleNodes.length > 0 && (() => {
                const mapW = 196;
                const mapH = 124;
                const pad = 120;
                let minX = Infinity;
                let minY = Infinity;
                let maxX = -Infinity;
                let maxY = -Infinity;
                visibleNodes.forEach((n) => {
                  const p = nodePositions[n.id] ?? n.position;
                  const w = getCardWidth(n);
                  const h = cardHeights[n.id] ?? getDefaultCardHeight(n);
                  minX = Math.min(minX, p.x);
                  minY = Math.min(minY, p.y);
                  maxX = Math.max(maxX, p.x + w);
                  maxY = Math.max(maxY, p.y + h);
                });
                const vw = viewportRef.current?.clientWidth ?? 900;
                const vh = viewportRef.current?.clientHeight ?? 600;
                const viewLeft = -pan.x / zoom;
                const viewTop = -pan.y / zoom;
                const viewRight = viewLeft + vw / zoom;
                const viewBottom = viewTop + vh / zoom;
                minX = Math.min(minX, viewLeft) - pad;
                minY = Math.min(minY, viewTop) - pad;
                maxX = Math.max(maxX, viewRight) + pad;
                maxY = Math.max(maxY, viewBottom) + pad;
                const worldW = Math.max(800, maxX - minX);
                const worldH = Math.max(520, maxY - minY);
                const s = Math.min((mapW - 12) / worldW, (mapH - 12) / worldH);
                const ox = (mapW - worldW * s) / 2;
                const oy = (mapH - worldH * s) / 2;

                const jumpFromClient = (clientX: number, clientY: number, el: HTMLElement, immediate: boolean) => {
                  const rect = el.getBoundingClientRect();
                  const lx = clientX - rect.left;
                  const ly = clientY - rect.top;
                  const wx = (lx - ox) / s + minX;
                  const wy = (ly - oy) / s + minY;
                  const curZ = targetCamRef.current.zoom;
                  animateCameraTo(curZ, { x: vw / 2 - wx * curZ, y: vh / 2 - wy * curZ }, immediate);
                };

                return (
                  <div
                    data-interactive="true"
                    className="hidden md:block absolute bottom-3.5 right-4 z-20 border-2 border-[#c59b45]/80 bg-[#191511]/92 shadow-[4px_5px_0_rgba(12,9,6,0.55)]"
                  >
                    <div className="px-2 py-0.5 bg-[#120f0c] border-b border-[#c59b45]/40 flex items-center justify-between text-[10px] font-mono-num text-[#e2be70]">
                      <span>案卷总览导航</span>
                      <span>{Math.round(zoom * 100)}%</span>
                    </div>
                    <svg
                      width={mapW}
                      height={mapH}
                      data-cursor="aim"
                      className="block select-none"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setMinimapDragging(true);
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // ignore
                        }
                        jumpFromClient(e.clientX, e.clientY, e.currentTarget as unknown as HTMLElement, false);
                      }}
                      onPointerMove={(e) => {
                        if (!minimapDragging) return;
                        e.stopPropagation();
                        jumpFromClient(e.clientX, e.clientY, e.currentTarget as unknown as HTMLElement, true);
                      }}
                      onPointerUp={(e) => {
                        if (!minimapDragging) return;
                        e.stopPropagation();
                        setMinimapDragging(false);
                        try {
                          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                          }
                        } catch {
                          // ignore
                        }
                      }}
                    >
                      {/* Link threads */}
                      {visibleRelationLinks.map((link) => {
                        const g = computeRelationGeometry(link.id, nodePositions, cardHeights);
                        const st = relationDrafts[link.id]?.status;
                        return (
                          <line
                            key={link.id}
                            x1={ox + (g.startX - minX) * s}
                            y1={oy + (g.startY - minY) * s}
                            x2={ox + (g.endX - minX) * s}
                            y2={oy + (g.endY - minY) * s}
                            stroke={st === 'consistent' ? '#5ba37d' : st === 'conflict' ? '#c94c42' : '#9c8a6c'}
                            strokeWidth={1.1}
                            opacity={0.75}
                          />
                        );
                      })}
                      {/* Truth card rectangles */}
                      {visibleNodes.map((n) => {
                        const p = nodePositions[n.id] ?? n.position;
                        const w = getCardWidth(n);
                        const h = cardHeights[n.id] ?? getDefaultCardHeight(n);
                        const st = truthDrafts[n.id]?.status;
                        const fill =
                          st === 'verified'
                            ? '#2b5941'
                            : st === 'error'
                            ? '#8c2e26'
                            : n.kind === 'sub'
                            ? '#c59b45'
                            : n.kind === 'extended'
                            ? '#a34036'
                            : '#dfd0b2';
                        return (
                          <rect
                            key={n.id}
                            x={ox + (p.x - minX) * s}
                            y={oy + (p.y - minY) * s}
                            width={Math.max(4, w * s)}
                            height={Math.max(4, h * s)}
                            fill={fill}
                            stroke="#120f0c"
                            strokeWidth={0.7}
                          />
                        );
                      })}
                      {/* Active camera viewport rectangle */}
                      <rect
                        x={ox + (viewLeft - minX) * s}
                        y={oy + (viewTop - minY) * s}
                        width={Math.max(8, (vw / zoom) * s)}
                        height={Math.max(6, (vh / zoom) * s)}
                        fill="rgba(226, 190, 112, 0.14)"
                        stroke="#f3d48a"
                        strokeWidth={1.4}
                      />
                    </svg>
                  </div>
                );
              })()}

              {/* Empty-State Pinned Manila Folio (Crooked Backing + Crisp Foreground Text) */}
              {visibleNodes.length === 0 && (
                <div
                  data-interactive="true"
                  className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none"
                >
                  <div className="pointer-events-auto relative max-w-md w-full">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#dfd0b1] border-2 border-[#6e5c42] -rotate-[1.8deg] shadow-[6px_6px_0_rgba(25,23,20,0.45)]"
                    />
                    <div className="relative notebook-ruled border-2 border-[#191714] shadow-[8px_8px_0_rgba(25,23,20,0.65)] p-7 text-center space-y-3">
                      <span
                        aria-hidden="true"
                        className="pushpin-crimson w-4 h-4 rounded-full absolute -top-2 left-1/2 -translate-x-1/2"
                      />
                      <div className="text-[11px] font-mono-num tracking-[0.2em] text-[#8c2e26] font-bold flex items-center justify-center gap-1.5">
                        <Stamp className="w-3.5 h-3.5" />
                        <span>雾钟档案壁板 · 尚无钉挂案卷</span>
                      </div>
                      <h3 className="text-xl font-display font-bold text-[#191714]">
                        软木壁板此刻空悬
                      </h3>
                      <p className="text-xs text-[#4a4236] leading-relaxed">
                        核心案卷仅在实地侦查触及关键物证后才会钉上真相图谱。请先返回雾钟镇现场勘查异常物证（如院落外的损毁脚踏车）、搜集线索并与知情人物交谈。
                      </p>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={onClose}
                          className="px-4 py-2 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                        >
                          返回雾钟镇现场调查
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Transformed Infinite World Plane (GPU-assisted only while gliding so idle text stays razor sharp!) */}
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: '0 0',
                  willChange: isCameraAnimating || isPanning ? 'transform' : 'auto',
                }}
                className="absolute top-0 left-0 w-0 h-0 overflow-visible"
              >
                {/* SVG Layer: Stretched Detective Yarn Threads + Brass Pin Eyelets */}
                <svg
                  width="1"
                  height="1"
                  className="absolute top-0 left-0 pointer-events-none overflow-visible"
                  role="img"
                  aria-label="真相节点拉线与派生丝线层"
                >
                  <defs>
                    <marker
                      id="arrow-unlinked"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#5e5445" />
                    </marker>
                    <marker
                      id="arrow-consistent"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2b5941" />
                    </marker>
                    <marker
                      id="arrow-stale"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8f6319" />
                    </marker>
                    <marker
                      id="arrow-conflict"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#8c2e26" />
                    </marker>
                  </defs>

                  {/* 1. Core Truth-to-Truth Yarn Threads */}
                  {visibleRelationLinks.map((link) => {
                    const geom = computeRelationGeometry(link.id, nodePositions, cardHeights);
                    const relState = relationDrafts[link.id] ?? {
                      relationType: null,
                      bridgeClueId: null,
                      status: 'unlinked' as const,
                      feedback: '',
                    };
                    const isSelected = activeRelationId === link.id;
                    const isHovered = hoveredRelation?.id === link.id;
                    const isInFocus = focusSets.highlightedLinks.has(link.id);
                    const isChainLink = activeChainState?.visibleLinks.includes(link.id) ?? false;
                    const dimmed = focusSets.hasActiveFocus && !isInFocus && !isSelected && !isHovered;
                    const emphasized = isSelected || isHovered || isInFocus;
                    const isConsistent = relState.status === 'consistent';

                    let stroke = '#5e5445';
                    let strokeDasharray: string | undefined = '7 6';
                    let strokeWidth = emphasized ? 4.2 : 2.6;
                    let markerEnd = 'url(#arrow-unlinked)';
                    let animClass = '';

                    if (isChainLink && activeChainState) {
                      stroke = activeChainState.status === 'complete' ? '#2b5941' : activeChainState.def.color;
                      strokeDasharray = isConsistent ? undefined : '10 6';
                      strokeWidth = 5;
                      markerEnd = activeChainState.status === 'complete' ? 'url(#arrow-consistent)' : 'url(#arrow-stale)';
                      animClass = isConsistent ? '' : 'edge-flow-chain';
                    } else if (relState.status === 'consistent') {
                      stroke = '#2b5941';
                      strokeDasharray = undefined;
                      strokeWidth = emphasized ? 4.8 : 3.6;
                      markerEnd = 'url(#arrow-consistent)';
                    } else if (relState.status === 'stale') {
                      stroke = '#8f6319';
                      strokeDasharray = '9 5';
                      strokeWidth = emphasized ? 4.4 : 3.2;
                      markerEnd = 'url(#arrow-stale)';
                      animClass = 'edge-flow-stale';
                    } else if (relState.status === 'conflict') {
                      stroke = '#8c2e26';
                      strokeDasharray = '7 4';
                      strokeWidth = emphasized ? 4.6 : 3.4;
                      markerEnd = 'url(#arrow-conflict)';
                      animClass = 'edge-flow-conflict';
                    } else if (emphasized) {
                      stroke = '#191714';
                      strokeWidth = 3.8;
                    }

                    const nativeTitle = `${link.title}：${relState.feedback || link.subtitle}`;

                    return (
                      <g
                        key={link.id}
                        style={{ opacity: dimmed ? 0.16 : 1 }}
                        className="transition-opacity duration-150"
                      >
                        <title>{nativeTitle}</title>
                        <path
                          d={geom.path}
                          fill="none"
                          stroke="rgba(26, 17, 7, 0.28)"
                          strokeWidth={strokeWidth + 1.5}
                          strokeDasharray={strokeDasharray}
                          strokeLinecap="round"
                          transform="translate(0, 3)"
                        />
                        {(isConsistent || isChainLink) && (
                          <path
                            d={geom.path}
                            fill="none"
                            stroke={isChainLink && activeChainState ? activeChainState.def.color : '#2b5941'}
                            strokeOpacity={isChainLink ? 0.34 : emphasized ? 0.3 : 0.18}
                            strokeWidth={isChainLink ? 14 : emphasized ? 12 : 8.5}
                            strokeLinecap="round"
                          />
                        )}
                        <path
                          d={geom.path}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                          strokeDasharray={strokeDasharray}
                          strokeLinecap="round"
                          markerEnd={markerEnd}
                          className={`transition-colors duration-150 ${animClass}`}
                        />
                        {(isConsistent || isChainLink) && (
                          <>
                            <path
                              d={geom.path}
                              fill="none"
                              stroke={isChainLink ? '#f6dfb0' : '#a2e0bc'}
                              strokeWidth={emphasized ? 2.4 : 1.8}
                              strokeDasharray="10 18"
                              strokeLinecap="round"
                              className={isChainLink ? 'edge-flow-chain' : 'edge-flow-consistent'}
                            />
                            <circle
                              r={emphasized ? 4.5 : 3.5}
                              fill="#e9f7ee"
                              stroke={stroke}
                              strokeWidth="1.5"
                            >
                              <animateMotion
                                dur={isChainLink ? '1.9s' : '2.6s'}
                                repeatCount="indefinite"
                                path={geom.path}
                              />
                            </circle>
                          </>
                        )}
                        {/* Brass Eyelet Pins */}
                        <circle
                          cx={geom.startX}
                          cy={geom.startY}
                          r={emphasized ? 6.5 : 5.5}
                          fill="#d9b66c"
                          stroke="#191714"
                          strokeWidth="1.5"
                        />
                        <circle cx={geom.startX} cy={geom.startY} r={2.2} fill={stroke} />
                        <circle
                          cx={geom.endX}
                          cy={geom.endY}
                          r={emphasized ? 5.5 : 4.5}
                          fill={stroke}
                          stroke="#f3ead8"
                          strokeWidth="1.2"
                        />
                        <path
                          data-interactive="true"
                          d={geom.path}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={24}
                          style={{ pointerEvents: 'stroke' }}
                          className="cursor-pointer"
                          onMouseEnter={(e) => updateRelationHover(link.id, e)}
                          onMouseMove={(e) => updateRelationHover(link.id, e)}
                          onMouseLeave={() =>
                            setHoveredRelation((prev) => (prev?.id === link.id ? null : prev))
                          }
                          onClick={() => {
                            playClick(580);
                            setActiveRelationId(link.id);
                            setOpenTargetPicker(null);
                          }}
                        />
                      </g>
                    );
                  })}

                  {/* 2. Sub-Truth & Extended New Truth Expansion Threads */}
                  {[...unlockedSubNodes, ...unlockedExtendedNodes].map((childNode) => {
                    const meta = expansionMetaByNode[childNode.id];
                    const sourceId = meta?.sourceTruthId ?? childNode.parentTruthId;
                    if (!sourceId) return null;
                    const parentNode = TRUTH_MAP[sourceId];
                    const geom = computeExpansionGeometry(
                      parentNode,
                      childNode,
                      nodePositions,
                      cardHeights
                    );
                    const isSub = childNode.kind === 'sub';
                    const verified = truthDrafts[childNode.id]?.status === 'verified';

                    return (
                      <g key={`exp-line-${childNode.id}`}>
                        <path
                          d={geom.path}
                          fill="none"
                          stroke="rgba(26, 17, 7, 0.24)"
                          strokeWidth={isSub ? 4.2 : 4.8}
                          strokeDasharray={isSub ? '6 4' : '10 6'}
                          transform="translate(0, 3)"
                        />
                        {isSub ? (
                          <>
                            <path
                              d={geom.path}
                              fill="none"
                              stroke={verified ? '#2b5941' : '#755013'}
                              strokeWidth={2.8}
                              strokeDasharray="6 4"
                              markerEnd={verified ? 'url(#arrow-consistent)' : 'url(#arrow-stale)'}
                            />
                            <circle
                              cx={geom.startX}
                              cy={geom.startY}
                              r={5}
                              fill="#f3e6c5"
                              stroke="#755013"
                              strokeWidth={2}
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d={geom.path}
                              fill="none"
                              stroke="#8c2e26"
                              strokeWidth={10}
                              strokeOpacity={0.18}
                            />
                            <path
                              d={geom.path}
                              fill="none"
                              stroke={verified ? '#2b5941' : '#8c2e26'}
                              strokeWidth={3.4}
                              strokeDasharray="10 6"
                              className={verified ? '' : 'edge-flow-ext'}
                              markerEnd={verified ? 'url(#arrow-consistent)' : 'url(#arrow-conflict)'}
                            />
                            <circle
                              cx={geom.startX}
                              cy={geom.startY}
                              r={5.5}
                              fill="#8c2e26"
                              stroke="#f1e7d2"
                              strokeWidth={2}
                            />
                          </>
                        )}
                      </g>
                    );
                  })}
                  {/* 3. Shared Clue Echo Arcs (Shown in Echo lens OR live on clue card hover) */}
                  {(graphLens === 'echo' || hoveredClueId !== null) &&
                    graphAnalysis.sharedClueEchoes
                      .filter((echo) => hoveredClueId === null || echo.clueId === hoveredClueId)
                      .slice(0, hoveredClueId !== null ? 8 : 4)
                      .map((echo, eIdx) => {
                        const pairs: [TruthId, TruthId][] = [];
                        for (let i = 0; i < echo.nodeIds.length; i += 1) {
                          for (let j = i + 1; j < echo.nodeIds.length; j += 1) {
                            pairs.push([echo.nodeIds[i], echo.nodeIds[j]]);
                          }
                        }
                        return pairs.map(([a, b], pIdx) => {
                          const arc = computeOverlayArc(
                            a,
                            b,
                            nodePositions,
                            cardHeights,
                            80 + ((eIdx + pIdx) % 3) * 38
                          );
                          return (
                            <g key={`echo-${echo.clueId}-${a}-${b}`}>
                              <path
                                d={arc.path}
                                fill="none"
                                stroke="#c59b45"
                                strokeOpacity={hoveredClueId === echo.clueId ? 0.34 : 0.2}
                                strokeWidth={hoveredClueId === echo.clueId ? 9 : 6}
                                strokeLinecap="round"
                              />
                              <path
                                d={arc.path}
                                fill="none"
                                stroke="#b88424"
                                strokeWidth={hoveredClueId === echo.clueId ? 3.2 : 2.3}
                                strokeDasharray="8 6"
                                strokeLinecap="round"
                                className="edge-flow-echo"
                              />
                              <circle cx={arc.startX} cy={arc.startY} r={4} fill="#e2be70" stroke="#4f3609" strokeWidth={1.3} />
                              <circle cx={arc.endX} cy={arc.endY} r={4} fill="#e2be70" stroke="#4f3609" strokeWidth={1.3} />
                            </g>
                          );
                        });
                      })}

                  {/* 4. Same-Suspect Resonance Arcs */}
                  {(graphLens === 'echo' || activeSuspectEmblem !== null) &&
                    graphAnalysis.suspectResonances
                      .filter(
                        (grp) =>
                          activeSuspectEmblem === null || grp.emblem === activeSuspectEmblem
                      )
                      .map((grp, gIdx) => {
                        const pairs: [TruthId, TruthId][] = [];
                        for (let i = 0; i < grp.nodeIds.length - 1; i += 1) {
                          pairs.push([grp.nodeIds[i], grp.nodeIds[i + 1]]);
                        }
                        return pairs.map(([a, b], pIdx) => {
                          const arc = computeOverlayArc(
                            a,
                            b,
                            nodePositions,
                            cardHeights,
                            115 + ((gIdx + pIdx) % 2) * 44
                          );
                          return (
                            <g key={`res-${grp.emblem}-${a}-${b}`}>
                              <path
                                d={arc.path}
                                fill="none"
                                stroke="#8f6319"
                                strokeOpacity={0.22}
                                strokeWidth={10}
                                strokeLinecap="round"
                              />
                              <path
                                d={arc.path}
                                fill="none"
                                stroke="#6e4a10"
                                strokeWidth={2.8}
                                strokeDasharray="11 5 3 5"
                                className="edge-flow-echo"
                              />
                            </g>
                          );
                        });
                      })}

                  {/* 5. Global Cross-Dossier Contradiction Warning Arcs */}
                  {graphAnalysis.contradictions
                    .filter(
                      (c) =>
                        graphLens === 'tension' ||
                        activeContradictionId === c.id ||
                        graphLens === 'all'
                    )
                    .map((c, cIdx) => {
                      const selected = activeContradictionId === c.id;
                      const arc = computeOverlayArc(
                        c.nodeA,
                        c.nodeB,
                        nodePositions,
                        cardHeights,
                        92 + (cIdx % 3) * 34
                      );
                      return (
                        <g
                          key={`contradict-${c.id}`}
                          style={{
                            opacity:
                              activeContradictionId && !selected
                                ? 0.2
                                : graphLens === 'tension' || selected
                                ? 1
                                : 0.72,
                          }}
                        >
                          <path
                            d={arc.path}
                            fill="none"
                            stroke="#8c2e26"
                            strokeOpacity={selected ? 0.36 : 0.2}
                            strokeWidth={selected ? 11 : 7}
                            strokeLinecap="round"
                          />
                          <path
                            d={arc.path}
                            fill="none"
                            stroke="#b32d22"
                            strokeWidth={selected ? 3.8 : 2.6}
                            strokeDasharray="8 5"
                            strokeLinecap="round"
                            className="edge-flow-contradict"
                          />
                          <circle cx={arc.startX} cy={arc.startY} r={5} fill="#b32d22" stroke="#faf3e3" strokeWidth={1.5} />
                          <circle cx={arc.endX} cy={arc.endY} r={5} fill="#b32d22" stroke="#faf3e3" strokeWidth={1.5} />
                        </g>
                      );
                    })}
                </svg>

                {/* Upright Engraved Suspect Resonance Monogram Medallions */}
                {(graphLens === 'echo' || activeSuspectEmblem !== null) &&
                  graphAnalysis.suspectResonances
                    .filter(
                      (grp) =>
                        activeSuspectEmblem === null || grp.emblem === activeSuspectEmblem
                    )
                    .map((grp, gIdx) => {
                      const pairs: [TruthId, TruthId][] = [];
                      for (let i = 0; i < grp.nodeIds.length - 1; i += 1) {
                        pairs.push([grp.nodeIds[i], grp.nodeIds[i + 1]]);
                      }
                      return pairs.map(([a, b], pIdx) => {
                        const arc = computeOverlayArc(
                          a,
                          b,
                          nodePositions,
                          cardHeights,
                          115 + ((gIdx + pIdx) % 2) * 44
                        );
                        return (
                          <button
                            key={`res-badge-${grp.emblem}-${a}-${b}`}
                            type="button"
                            data-interactive="true"
                            onClick={() => {
                              playClick(560);
                              setActiveChainId(null);
                              setActiveContradictionId(null);
                              setActiveSuspectEmblem(
                                activeSuspectEmblem === grp.emblem ? null : grp.emblem
                              );
                            }}
                            style={{
                              left: arc.midX,
                              top: arc.midY,
                              transform: 'translate(-50%, -50%)',
                            }}
                            className="absolute z-20 flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 bg-[#fcf3dc] border border-[#8f6319] text-[#5c3e0d] shadow-[2px_2px_0_rgba(74,48,10,0.45)] text-[11px] font-bold whitespace-nowrap cursor-pointer hover:scale-105 transition-transform"
                            title={`同嫌共振：${grp.label} 同时出现在 ${grp.nodeIds.length} 份已核验案卷中`}
                          >
                            <span className="w-4 h-4 rounded-full bg-[#8f6319] text-[#faf3e3] inline-flex items-center justify-center text-[10px]">
                              {grp.label.slice(0, 1)}
                            </span>
                            <span>{grp.label}</span>
                          </button>
                        );
                      });
                    })}

                {/* Upright Clickable Contradiction Warning Tags */}
                {graphAnalysis.contradictions
                  .filter(
                    (c) =>
                      graphLens === 'tension' ||
                      activeContradictionId === c.id ||
                      graphLens === 'all'
                  )
                  .map((c, cIdx) => {
                    const selected = activeContradictionId === c.id;
                    const arc = computeOverlayArc(
                      c.nodeA,
                      c.nodeB,
                      nodePositions,
                      cardHeights,
                      92 + (cIdx % 3) * 34
                    );
                    return (
                      <button
                        key={`contradict-tag-${c.id}`}
                        type="button"
                        data-interactive="true"
                        onClick={() => {
                          setActiveChainId(null);
                          setActiveSuspectEmblem(null);
                          setActiveContradictionId(selected ? null : c.id);
                          if (!selected) {
                            playContradictionAlert();
                            focusNodePair(c.nodeA, c.nodeB);
                          }
                        }}
                        style={{
                          left: arc.midX,
                          top: arc.midY,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className={`absolute z-20 px-2.5 py-0.5 border text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 ${
                          selected
                            ? 'bg-[#8c2e26] text-[#faf3e3] border-[#191714] shadow-[3px_3px_0_#191714]'
                            : 'bg-[#fff2ef] text-[#8c2e26] border-[#b32d22] shadow-[2px_2px_0_rgba(128,34,26,0.5)]'
                        }`}
                        title={`${c.title}：${c.detail}`}
                      >
                        <AlertOctagon className="w-3 h-3 shrink-0" />
                        <span>抵牾 · {c.title}</span>
                      </button>
                    );
                  })}

                {/* Expansion Lineage Pinned Ribbon Slips (Upright crisp text) */}
                {[...unlockedSubNodes, ...unlockedExtendedNodes].map((childNode) => {
                  const meta = expansionMetaByNode[childNode.id];
                  const sourceId = meta?.sourceTruthId ?? childNode.parentTruthId;
                  if (!sourceId) return null;
                  const parentNode = TRUTH_MAP[sourceId];
                  const geom = computeExpansionGeometry(
                    parentNode,
                    childNode,
                    nodePositions,
                    cardHeights
                  );
                  const triggerClueName = meta ? CLUE_MAP[meta.triggerClueId]?.name : null;
                  const isSub = childNode.kind === 'sub';

                  return (
                    <button
                      key={`exp-badge-${childNode.id}`}
                      type="button"
                      data-interactive="true"
                      onClick={() => focusTruth(childNode.id)}
                      style={{
                        left: geom.midX,
                        top: geom.midY,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute z-10 px-3 py-1 text-[11px] font-bold border whitespace-nowrap cursor-pointer transition-transform hover:scale-105 ${
                        isSub
                          ? 'bg-[#f6ead0] border-[#8f6319] text-[#5e3d0a] shadow-[2px_3px_0_rgba(74,48,10,0.5)]'
                          : 'bg-[#8c2e26] border-[#191714] text-[#f3ead8] shadow-[2px_3px_0_rgba(25,23,20,0.65)]'
                      }`}
                      title={meta?.reason ?? childNode.spawnConditionDesc}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full absolute -top-1 left-1/2 -translate-x-1/2 ${
                          isSub ? 'pushpin-head' : 'pushpin-crimson'
                        }`}
                      />
                      {isSub ? '↳ 派生附卷' : '✦ 交叉延申'}
                      {triggerClueName ? ` · ${triggerClueName}` : ''}
                    </button>
                  );
                })}

                {/* Notched Tie-On String Tags Sitting on Relation Yarn (Upright crisp text, clipped shipping tag shape) */}
                {visibleRelationLinks.map((link) => {
                  const geom = computeRelationGeometry(link.id, nodePositions, cardHeights);
                  const relState = relationDrafts[link.id] ?? {
                    relationType: null,
                    bridgeClueId: null,
                    status: 'unlinked' as const,
                    feedback: '',
                  };
                  const isSelected = activeRelationId === link.id;
                  const isInFocus = focusSets.highlightedLinks.has(link.id);
                  const isClueMatch =
                    hoveredClueId !== null && relState.bridgeClueId === hoveredClueId;
                  const isChainLink = activeChainState?.visibleLinks.includes(link.id) ?? false;
                  const tagDimmed =
                    focusSets.hasActiveFocus && !isInFocus && !isSelected && !isClueMatch;

                  const statusLabel =
                    relState.status === 'consistent' && relState.relationType
                      ? `${RELATION_TYPES[relState.relationType].short} · 稳固`
                      : relState.status === 'stale'
                      ? '关联过期'
                      : relState.status === 'conflict'
                      ? '逻辑冲突'
                      : '未牵线';

                  const bridgeName =
                    relState.bridgeClueId !== null ? CLUE_MAP[relState.bridgeClueId]?.name : null;

                  return (
                    <button
                      key={link.id}
                      type="button"
                      data-interactive="true"
                      onMouseEnter={(e) => updateRelationHover(link.id, e)}
                      onMouseMove={(e) => updateRelationHover(link.id, e)}
                      onMouseLeave={() =>
                        setHoveredRelation((prev) => (prev?.id === link.id ? null : prev))
                      }
                      onClick={() => {
                        playClick(580);
                        setActiveRelationId(link.id);
                        setOpenTargetPicker(null);
                      }}
                      style={{
                        left: geom.midX,
                        top: geom.midY,
                        transform: 'translate(-50%, -50%)',
                        opacity: tagDimmed ? 0.22 : 1,
                      }}
                      className={`string-tag-clip absolute z-10 pl-6 pr-3 py-1.5 border text-left transition-all cursor-pointer max-w-[232px] ${
                        relState.status === 'consistent'
                          ? 'bg-[#ebf3ed] border-[#2b5941] text-[#1a3c2a] hover:scale-105'
                          : relState.status === 'stale'
                          ? 'bg-[#fcf4df] border-[#8f6319] text-[#613f0a] hover:scale-105'
                          : relState.status === 'conflict'
                          ? 'bg-[#faeae8] border-[#8c2e26] text-[#80231c] hover:scale-105'
                          : 'bg-[#faf2df] border-[#5e5240] text-[#191714] hover:scale-105'
                      } ${isSelected ? 'ring-2 ring-[#8c2e26] scale-105' : ''} ${
                        isChainLink ? 'ring-2 ring-[#c59b45] scale-105 z-20' : ''
                      } ${isClueMatch ? 'slot-spotlight z-20 scale-105' : ''}`}
                    >
                      {/* Brass Eyelet Ring on Notched Left Tip */}
                      <span
                        aria-hidden="true"
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#cbb48c] border border-[#8f6319]"
                      />
                      <div className="flex items-center gap-1 text-[11px] font-bold truncate">
                        {relState.status === 'consistent' ? (
                          <Check className="w-3 h-3 shrink-0 text-[#2b5941]" />
                        ) : relState.status === 'stale' ? (
                          <RotateCcw className="w-3 h-3 shrink-0 text-[#8f6319]" />
                        ) : relState.status === 'conflict' ? (
                          <AlertTriangle className="w-3 h-3 shrink-0 text-[#8c2e26]" />
                        ) : (
                          <Link2 className="w-3 h-3 shrink-0 text-[#6e604b]" />
                        )}
                        <span className="truncate">{link.title}</span>
                      </div>
                      <div className="text-[11px] opacity-85 truncate mt-0.5 font-mono-num">
                        {statusLabel}
                        {bridgeName ? ` · ${bridgeName}` : ''}
                      </div>
                    </button>
                  );
                })}

                {/* Pinned Case Dossier Folios (Crooked Underlay Sheet + Crisp Upright Foreground Folio) */}
                {visibleNodes.map((node, nodeIdx) => {
                  const draft = truthDrafts[node.id] ?? {
                    targetId: null,
                    clueSlots: [null, null, null] as [number | null, number | null, number | null],
                    status: 'unverified' as const,
                    feedback: '',
                    verifiedTargetId: null,
                  };
                  const isVerified = draft.status === 'verified';
                  const selectedTarget = node.targets.find((t) => t.id === draft.targetId) || null;
                  const targetPortrait = resolvePortraitByEmblem(selectedTarget?.emblem);
                  const pickerOpen = openTargetPicker === node.id;
                  const pos = nodePositions[node.id] ?? node.position;
                  const width = getCardWidth(node);

                  const isCore = node.kind === 'core';
                  const isSub = node.kind === 'sub';
                  const isExtended = node.kind === 'extended';
                  const isBeingDragged = draggingNodeId === node.id;

                  const childExpansionsForCore = isCore
                    ? TRUTH_NODES.filter(
                        (n) =>
                          n.kind !== 'core' &&
                          unlockedTruths.has(n.id) &&
                          (expansionMetaByNode[n.id]?.sourceTruthId === node.id ||
                            n.parentTruthId === node.id)
                      )
                    : [];

                  const filteredTargets = node.targets.filter((t) => {
                    if (!targetQuery.trim()) return true;
                    const q = targetQuery.trim().toLowerCase();
                    return (
                      t.label.toLowerCase().includes(q) || t.roleTag.toLowerCase().includes(q)
                    );
                  });

                  const cardShellClass = isSub
                    ? `sub-truth-card animate-node-pop ${
                        isVerified
                          ? 'border-[#2b5941]! shadow-[5px_5px_0_rgba(43,89,65,0.5)]!'
                          : draft.status === 'error'
                          ? 'border-[#8c2e26]! shadow-[5px_5px_0_rgba(140,46,38,0.5)]!'
                          : 'shadow-[5px_6px_0_rgba(94,63,13,0.42)]'
                      }`
                    : isExtended
                    ? `woodcut-extra-frame border-2 border-[#8c2e26] animate-node-pop ${
                        isVerified
                          ? 'border-[#2b5941]! shadow-[6px_6px_0_rgba(43,89,65,0.55)]!'
                          : draft.status === 'error'
                          ? 'ring-2 ring-[#191714]'
                          : 'shadow-[6px_6px_0_rgba(104,29,23,0.5)]'
                      }`
                    : `notebook-ruled border-2 border-[#261f18] ${
                        isVerified
                          ? 'border-[#2b5941]! shadow-[6px_7px_0_rgba(29,66,46,0.62)]!'
                          : draft.status === 'error'
                          ? 'border-[#8c2e26]! shadow-[6px_7px_0_rgba(128,34,26,0.62)]!'
                          : 'shadow-[6px_7px_0_rgba(25,21,16,0.58)]'
                      }`;

                  const underlayTilt = nodeIdx % 2 === 0 ? '-rotate-[1.3deg]' : 'rotate-[1.2deg]';
                  const isNodeHighlighted = focusSets.highlightedNodes.has(node.id);
                  const isNodeDimmed = focusSets.hasActiveFocus && !isNodeHighlighted && !isBeingDragged && !pickerOpen;
                  const isChainNode = activeChainState?.unlockedNodes.includes(node.id) ?? false;
                  const isContradictionNode =
                    activeContradiction !== null &&
                    (activeContradiction.nodeA === node.id || activeContradiction.nodeB === node.id);

                  const freshNonce = freshVerifiedIds[node.id];
                  const isJustVerified = Boolean(freshNonce);

                  return (
                    <article
                      key={node.id}
                      ref={(el) => {
                        cardRefs.current[node.id] = el;
                      }}
                      data-interactive="true"
                      onMouseEnter={() => {
                        if (!draggingNodeId) setHoveredNodeId(node.id);
                      }}
                      onMouseLeave={() => {
                        setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                      }}
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width,
                        opacity: isNodeDimmed ? 0.45 : 1,
                      }}
                      className={`absolute flex flex-col transition-opacity duration-150 ${
                        pickerOpen || isBeingDragged || isChainNode || isContradictionNode
                          ? 'z-30'
                          : 'z-10'
                      }`}
                    >
                      {/* Tilted Manila Backing Sheet Underneath (Gives Hand-Pinned Collage Silhouette Without Blurring Text!) */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 border border-[#7c6a4e]/75 ${underlayTilt} translate-x-1 translate-y-1 ${
                          isSub
                            ? 'bg-[#e5d2a4]'
                            : isExtended
                            ? 'bg-[#dfbfb4]'
                            : 'bg-[#ddd0b2]'
                        }`}
                      />

                      {/* Foreground Crisp Folio Sheet (Strictly 0deg so every character is razor sharp!) */}
                      <div
                        key={isJustVerified ? `vshake-${freshNonce}` : 'steady'}
                        className={`relative flex flex-col ${cardShellClass} ${
                          isChainNode ? 'node-chain-highlight' : ''
                        } ${isContradictionNode ? 'ring-3 ring-[#b32d22]' : ''} ${
                          isJustVerified ? 'animate-stamp-impact-shake' : ''
                        }`}
                      >
                        {isJustVerified && (
                          <>
                            <span
                              key={`vripple-${freshNonce}`}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 border-2 border-[#c89635] animate-unlock-ripple z-30"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                            >
                              <span
                                key={`vsheen-${freshNonce}`}
                                className="block w-1/2 h-full bg-gradient-to-r from-transparent via-[#fff5cf]/70 to-transparent animate-unlock-sheen"
                              />
                            </span>
                          </>
                        )}
                        {/* Pushpin + Paperclip / Masking Tape */}
                        <span
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-full absolute -top-2 left-1/2 -translate-x-1/2 z-20 ${
                            isVerified
                              ? 'pushpin-verdigris'
                              : isSub
                              ? 'pushpin-head'
                              : 'pushpin-crimson'
                          }`}
                        />
                        {isSub ? (
                          <PaperclipSvg className="w-5 h-9 absolute -top-3.5 left-4 z-20" />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="collage-tape absolute -top-1.5 right-5 w-14 h-3 pointer-events-none rotate-[4deg] z-10"
                          />
                        )}

                        {/* Draggable Folio Header Flap */}
                        <div
                          onMouseDown={(e) => handleStartDragNode(node.id, e)}
                          title="按住顶栏可在软木壁板上自由拖拽此案卷"
                          className={`px-3.5 pt-3 pb-2.5 border-b-2 flex items-center justify-between gap-2 cursor-move select-none ${
                            isSub
                              ? 'bg-[#7b5412] text-[#fbf5e6] border-[#5e3f0b]'
                              : isExtended
                              ? 'vermilion-ribbon border-[#191714]'
                              : 'bg-[#1a1612] text-[#f1e7d2] border-[#8c2e26]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono-num opacity-90 flex items-center gap-1.5">
                              {isSub && <CornerDownRight className="w-3 h-3 shrink-0" />}
                              {isExtended && <Sparkles className="w-3 h-3 shrink-0" />}
                              <span className="font-bold">
                                {isSub
                                  ? node.spawnBadge ?? `附卷 · ${node.caseCode}`
                                  : isExtended
                                  ? node.spawnBadge ?? `延申卷 · ${node.caseCode}`
                                  : `${node.caseCode}`}
                              </span>
                              <span>/</span>
                              <span className="truncate">{node.subtitle}</span>
                            </div>
                            <h3 className="text-[15px] font-display font-bold truncate mt-0.5 tracking-tight">
                              {node.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isVerified ? (
                              <WaxSealStamp
                                key={isJustVerified ? `seal-${freshNonce}` : 'seal-steady'}
                                justStamped={isJustVerified}
                              />
                            ) : (
                              <GripHorizontal className="w-4 h-4 opacity-55" />
                            )}
                          </div>
                        </div>

                        {/* Folio Body on Ruled Notebook Paper */}
                        <div className="pl-10 pr-3.5 py-3 flex-1 flex flex-col gap-3 relative">
                          {/* Outcome Card Computed Faction Classification Stamp */}
                          {(() => {
                            const outcomeFaction = computeOutcomeCardFaction(draft.clueSlots);
                            const singleVis =
                              outcomeFaction.factions.length === 1
                                ? FACTION_VISUALS[outcomeFaction.factions[0]]
                                : null;
                            return (
                              <div
                                className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-dashed border-[#b6a78b]"
                                title={outcomeFaction.reason}
                              >
                                <span
                                  className={`px-1.5 py-0.5 text-[10px] font-bold border inline-flex items-center gap-1 ${
                                    outcomeFaction.kind === 'none'
                                      ? 'bg-[#e6decb] text-[#5c5345] border-[#a3967f]'
                                      : outcomeFaction.kind === 'single' && singleVis
                                      ? singleVis.badgeClass
                                      : 'bg-[#2a231c] text-[#f4d88c] border-[#8a5d14]'
                                  }`}
                                >
                                  <span>
                                    {isVerified ? '结局卡归属：' : '当前阵营倾向：'}
                                    {outcomeFaction.label}
                                  </span>
                                </span>
                                <span className="text-[10px] font-mono-num text-[#5c5345]">
                                  秩{outcomeFaction.totals.order} · 创{outcomeFaction.totals.innovation} · 经{outcomeFaction.totals.economy} · 疑{outcomeFaction.totals.doubt}
                                </span>
                              </div>
                            );
                          })()}

                          {/* Target / Identity Row: Silver-Gelatin Portrait with Corner Mounts + Ledger Line */}
                          <div className="relative">
                            <div className="text-[11px] text-[#5c5345] mb-1 flex items-baseline justify-between gap-2">
                              <span className="font-bold tracking-wide">
                                {isSub ? '附卷结论' : isExtended ? '延申定性' : '主控嫌疑人 / 定论'}
                              </span>
                              {selectedTarget && (
                                <span className="text-[#8c2e26] text-[11px] font-medium truncate">
                                  {selectedTarget.roleTag}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5">
                              {targetPortrait?.src ? (
                                <div
                                  className={`w-12 h-12 shrink-0 bg-[#faf6ec] p-0.5 border border-[#4a3e31] overflow-hidden relative shadow-[2px_2px_0_rgba(25,23,20,0.45)] ${
                                    isVerified ? 'border-[#2b5941]' : ''
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#191714] z-10"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#191714] z-10"
                                  />
                                  <img
                                    src={targetPortrait.src}
                                    alt={targetPortrait.alt}
                                    referrerPolicy="no-referrer"
                                    className={`w-full h-full object-cover object-top ${
                                      targetPortrait.harmonizePrint ? 'woodcut-tone' : ''
                                    }`}
                                  />
                                </div>
                              ) : (
                                <TruthEmblem emblem={selectedTarget?.emblem} verified={isVerified} />
                              )}
                              <button
                                type="button"
                                disabled={isVerified}
                                onClick={() => {
                                  playClick(520);
                                  setTargetQuery('');
                                  setOpenTargetPicker(pickerOpen ? null : node.id);
                                }}
                                className={`flex-1 min-w-0 text-left px-2 py-1.5 border-b-2 text-sm transition-colors cursor-pointer disabled:cursor-default ${
                                  isVerified
                                    ? 'bg-[#e3efe7]/80 border-[#2b5941] text-[#1a3b2a] font-bold'
                                    : selectedTarget
                                    ? 'bg-[#fffdf6]/75 border-[#191714] text-[#191714] font-bold hover:bg-[#efe4ca]'
                                    : 'bg-transparent border-dashed border-[#7c6e59] text-[#5c5345] hover:border-[#8c2e26] hover:text-[#191714]'
                                }`}
                              >
                                <div className="truncate">
                                  {selectedTarget ? selectedTarget.label : '点此签注嫌疑对象…'}
                                </div>
                              </button>
                            </div>

                            {/* Searchable Pocket Directory Picker */}
                            {pickerOpen && !isVerified && (
                              <div
                                data-scroll-inner="true"
                                className="absolute left-0 right-0 top-full mt-1 z-40 notebook-ruled border-2 border-[#191714] shadow-[5px_5px_0_#191714] p-2.5 pl-9"
                              >
                                <div className="relative mb-1.5">
                                  <Search className="w-3.5 h-3.5 text-[#5c5345] absolute left-1.5 top-1.5" />
                                  <input
                                    type="text"
                                    value={targetQuery}
                                    onChange={(e) => setTargetQuery(e.target.value)}
                                    placeholder="筛选嫌疑人或判定结论..."
                                    className="w-full pl-6 pr-2 py-1 text-xs bg-[#fffdf7] border-b border-[#8c816f] text-[#191714] focus:outline-none focus:border-[#8c2e26]"
                                    autoFocus
                                  />
                                </div>
                                <div className="max-h-44 overflow-y-auto divide-y divide-dashed divide-[#cbbba0]">
                                  {filteredTargets.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => {
                                        playClick(600);
                                        onSelectTarget(node.id, opt.id);
                                        setOpenTargetPicker(null);
                                      }}
                                      className={`w-full text-left px-1.5 py-1.5 text-xs hover:bg-[#eadcc0] flex items-center justify-between gap-2 cursor-pointer ${
                                        draft.targetId === opt.id
                                          ? 'bg-[#eadcc0] font-bold text-[#8c2e26]'
                                          : 'text-[#191714]'
                                      }`}
                                    >
                                      <span>{opt.label}</span>
                                      <span className="text-[11px] text-[#5c5345]">{opt.roleTag}</span>
                                    </button>
                                  ))}
                                  {filteredTargets.length === 0 && (
                                    <div className="py-2 text-center text-xs text-[#5c5345]">无匹配项</div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* 3 Ruled Fountain-Pen Evidence Lines */}
                          <div className="space-y-2">
                            {([0, 1, 2] as const).map((slotIdx) => {
                              const assignedId = draft.clueSlots[slotIdx];
                              const clue = assignedId !== null ? CLUE_MAP[assignedId] : null;
                              const isArmed =
                                armedSlot?.kind === 'truth' &&
                                armedSlot.truthId === node.id &&
                                armedSlot.slotIndex === slotIdx;
                              const isRequired = slotIdx < 2;
                              const isCrossExpansionSlot = isCore && slotIdx === 2;
                              const slotLocked = isVerified && !isCrossExpansionSlot;

                              return (
                                <div
                                  key={slotIdx}
                                  onDragOver={(e) => {
                                    if (!slotLocked) e.preventDefault();
                                  }}
                                  onDrop={(e) => {
                                    if (slotLocked) return;
                                    e.preventDefault();
                                    const cid = Number(e.dataTransfer.getData('text/clue-id'));
                                    if (!Number.isNaN(cid) && collectedClues.has(cid)) {
                                      playPinSnap();
                                      onAssignClueSlot(node.id, slotIdx, cid);
                                      setDraggingClueId(null);
                                      setArmedSlot(null);
                                    }
                                  }}
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 border-b text-xs transition-colors ${
                                    hoveredClueId !== null && assignedId === hoveredClueId
                                      ? 'slot-spotlight border-b-2 text-[#191714]'
                                      : isArmed
                                      ? 'bg-[#fae6e3] border-b-2 border-[#8c2e26]'
                                      : isCrossExpansionSlot && isVerified
                                      ? 'bg-[#fbf1d9]/90 border-b-2 border-dashed border-[#8f6319] text-[#4c340b]'
                                      : slotLocked
                                      ? 'bg-[#e3efe7]/75 border-[#5b8e6d] text-[#1b3d2b]'
                                      : draggingClueId !== null
                                      ? 'bg-[#fbf4df] border-b-2 border-dashed border-[#8f6319]'
                                      : clue
                                      ? 'bg-[#fffdf6]/70 border-[#5c5345] text-[#191714]'
                                      : 'border-dashed border-[#8c7f6a] text-[#5c5345]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    disabled={slotLocked}
                                    onClick={() => {
                                      playClick(500);
                                      setOpenTargetPicker(null);
                                      setArmedSlot(
                                        isArmed
                                          ? null
                                          : { kind: 'truth', truthId: node.id, slotIndex: slotIdx }
                                      );
                                    }}
                                    className="flex-1 min-w-0 text-left cursor-pointer disabled:cursor-default"
                                  >
                                    <div className="text-[11px] leading-tight mb-0.5 flex items-center justify-between gap-1">
                                      <span
                                        className={`font-mono-num ${
                                          isCrossExpansionSlot && isVerified
                                            ? 'text-[#8c2e26] font-bold'
                                            : 'text-[#6a5e4c]'
                                        }`}
                                      >
                                        0{slotIdx + 1}. {node.slotLabels[slotIdx]}
                                        {isRequired ? ' *' : ''}
                                      </span>
                                      {isCrossExpansionSlot && isVerified && (
                                        <span className="text-[10px] font-mono-num text-[#8f6319] font-bold">
                                          可换插扩展
                                        </span>
                                      )}
                                    </div>
                                    <div className="truncate font-medium">
                                      {clue ? (
                                        <span className="text-[#191714] inline-flex items-center gap-1.5 max-w-full">
                                          <span className="truncate">{clue.name}</span>
                                          {(() => {
                                            const fi = formatClueFactionLabel(clue);
                                            const fv = fi.primaryFaction ? FACTION_VISUALS[fi.primaryFaction] : null;
                                            return (
                                              <span
                                                className={`px-1 py-0 text-[9px] font-mono-num font-bold border shrink-0 leading-tight ${
                                                  fv
                                                    ? fv.badgeClass
                                                    : 'bg-[#e3dac7] text-[#615748] border-[#9e927c]'
                                                }`}
                                              >
                                                {fi.label}
                                              </span>
                                            );
                                          })()}
                                        </span>
                                      ) : isArmed ? (
                                        <span className="text-[#8c2e26] font-bold">
                                          ← 请点击右侧物证卡填入
                                        </span>
                                      ) : isCrossExpansionSlot && isVerified ? (
                                        <span className="text-[#755013]">
                                          拖入或点选交叉线索以延申新卷…
                                        </span>
                                      ) : (
                                        <span>点选或拖入物证卡片…</span>
                                      )}
                                    </div>
                                  </button>
                                  {clue && !slotLocked && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        playClick(380);
                                        onAssignClueSlot(node.id, slotIdx, null);
                                      }}
                                      className="p-0.5 text-[#5c5345] hover:text-[#8c2e26] cursor-pointer"
                                      aria-label={`移除线索 ${clue.name}`}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Cross-Clue Expansion Notes & Spawned Jump Slips */}
                          {isCore && isVerified && (
                            <div className="space-y-1.5 pt-0.5">
                              {childExpansionsForCore.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {childExpansionsForCore.map((child) => (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => focusTruth(child.id)}
                                      className={`px-2 py-0.5 text-[11px] font-bold border cursor-pointer inline-flex items-center gap-1 transition-colors ${
                                        child.kind === 'sub'
                                          ? 'bg-[#f3e6c5] border-[#8f6319] text-[#6d480e] hover:bg-[#ead49e]'
                                          : 'bg-[#8c2e26] border-[#191714] text-[#f3ead8] hover:bg-[#a6392f]'
                                      }`}
                                    >
                                      {child.kind === 'sub' ? (
                                        <CornerDownRight className="w-3 h-3" />
                                      ) : (
                                        <Sparkles className="w-3 h-3" />
                                      )}
                                      <span>
                                        {child.kind === 'sub' ? '附卷' : '延申'}：{child.title}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                              <p className="text-[11px] leading-snug text-[#6c5a3d] italic">
                                {getCrossClueHintForCoreTruth(node.id as CoreTruthId)}
                              </p>
                            </div>
                          )}

                          {/* Handwritten Marginalia Verdict Note */}
                          {draft.feedback && (
                            <p
                              className={`text-[11px] leading-relaxed px-2 py-1 border-b border-dashed ${
                                isVerified
                                  ? 'bg-[#e4f0e8]/85 border-[#7cad8e] text-[#1a3d2a]'
                                  : draft.status === 'error'
                                  ? 'bg-[#f9e7e4]/90 border-[#c9847c] text-[#8c2e26] font-medium'
                                  : 'bg-[#efe6cf]/75 border-[#b3a48b] text-[#443d33]'
                              }`}
                            >
                              {draft.feedback}
                            </p>
                          )}
                        </div>

                        {/* Folio Bottom Margin Strip */}
                        <div
                          className={`pl-10 pr-3.5 py-2 border-t border-dashed flex items-center justify-between gap-2 ${
                            isSub
                              ? 'border-[#b9924b] bg-[#ecdab2]'
                              : isExtended
                              ? 'border-[#b97a72] bg-[#ecd9c4]'
                              : 'border-[#baa98c] bg-[#ece0c5]'
                          }`}
                        >
                          {isVerified ? (
                            <>
                              <span className="text-[11px] text-[#2b5941] font-bold flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                火漆核验已锁定
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  playClick(420);
                                  onReopenTruth(node.id);
                                }}
                                className="px-2.5 py-1 text-xs font-medium border border-[#5a4e3d] bg-[#faf3e3] text-[#191714] hover:bg-[#e5d8bc] cursor-pointer flex items-center gap-1"
                              >
                                <Unlock className="w-3 h-3" />
                                <span>启封重勘</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <span className="text-[11px] font-mono-num text-[#5c5345]">
                                {draft.clueSlots.filter((c) => c !== null).length}/2+ 证据
                              </span>
                              <span
                                className={`text-[11px] font-semibold flex items-center gap-1 ${
                                  draft.status === 'error' ? 'text-[#8c2e26]' : 'text-[#5c5345]'
                                }`}
                              >
                                <Stamp className="w-3 h-3" />
                                {draft.status === 'error'
                                  ? '证据抵牾 · 改后自动重验'
                                  : '签定对象与2证自动落章'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Pointer-Following Archival Slip Tooltip for Hovered Yarn */}
              {hoveredRelation && (() => {
                const link = visibleRelationLinks.find((l) => l.id === hoveredRelation.id);
                if (!link) return null;
                const relState: RelationDraftState = relationDrafts[link.id] ?? {
                  relationType: null,
                  bridgeClueId: null,
                  status: 'unlinked',
                  feedback: '',
                };
                const fromDef = TRUTH_MAP[link.from];
                const toDef = TRUTH_MAP[link.to];
                const bridgeName =
                  relState.bridgeClueId !== null ? CLUE_MAP[relState.bridgeClueId]?.name : null;

                const statusLabel =
                  relState.status === 'consistent' && relState.relationType
                    ? `${RELATION_TYPES[relState.relationType].short} · 已稳固`
                    : relState.status === 'stale'
                    ? '关联过期 · 需重审'
                    : relState.status === 'conflict'
                    ? '逻辑冲突 · 待修正'
                    : '尚未牵线';

                const summary = relState.feedback
                  ? relState.feedback
                  : `${link.subtitle}。点击丝线即可判定关系类型并挂接桥梁线索。`;

                const vw = viewportRef.current?.clientWidth ?? 900;
                const clampedX = Math.round(Math.max(150, Math.min(vw - 150, hoveredRelation.x)));
                const placeBelow = hoveredRelation.y < 145;

                return (
                  <div
                    role="tooltip"
                    style={{
                      left: clampedX,
                      top: placeBelow ? hoveredRelation.y + 18 : hoveredRelation.y - 16,
                      transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                    }}
                    className="pointer-events-none absolute z-30 w-[285px] bg-[#191511] text-[#f1e7d2] border-2 border-[#8c2e26] shadow-[4px_5px_0_rgba(12,9,6,0.75)] px-3.5 py-2.5 text-xs space-y-1 animate-fade-slide"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#c7bdac] font-mono-num">
                      <span>
                        {fromDef.caseCode} ↔ {toDef.caseCode}
                      </span>
                      <span
                        className={
                          relState.status === 'consistent'
                            ? 'text-[#89cfa5] font-semibold'
                            : relState.status === 'stale'
                            ? 'text-[#e8c074] font-semibold'
                            : relState.status === 'conflict'
                            ? 'text-[#f09d97] font-semibold'
                            : 'text-[#d9d0bf]'
                        }
                      >
                        {statusLabel}
                      </span>
                    </div>
                    <div className="font-bold text-[#f5efe2]">
                      {link.title}
                      {relState.relationType ? ` · ${RELATION_TYPES[relState.relationType].label}` : ''}
                    </div>
                    {bridgeName && (
                      <div className="text-[11px] text-[#e0c796]">桥梁线索：{bridgeName}</div>
                    )}
                    <p className="text-[11px] leading-relaxed text-[#dfd7c7]">{summary}</p>
                  </div>
                );
              })()}
            </div>

            {/* Right Panel: Ruled Case-Link Slip + Staggered 3x5 Clue Index Drawer */}
            <aside className="w-full lg:w-[375px] xl:w-[400px] shrink-0 bg-[#dfd2b7] border-t-2 lg:border-t-0 lg:border-l-2 border-[#271d14] flex flex-col min-h-0">
              {/* Active Contradiction Memo Sheet */}
              {activeContradiction && (
                <section className="shrink-0 border-b-2 border-[#8c2e26] bg-[#faeae8] px-3.5 py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold flex items-center gap-1">
                        <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                        <span>跨卷逻辑抵牾备忘</span>
                      </div>
                      <h3 className="text-sm font-display font-bold text-[#611812] mt-0.5">
                        {activeContradiction.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveContradictionId(null)}
                      className="p-1 text-[#8c2e26] hover:text-[#191714] cursor-pointer"
                      aria-label="关闭抵牾备忘"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#4f1d19]">
                    {activeContradiction.detail}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#6b4610] bg-[#fcf4df] border border-[#c59b45] px-2 py-1">
                    <strong>排查建议：</strong>
                    {activeContradiction.suggestion}
                  </p>
                  <div className="flex items-center gap-1.5">
                    {[activeContradiction.nodeA, activeContradiction.nodeB].map((tid) => (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => focusTruth(tid)}
                        className="flex-1 min-w-0 px-2 py-1 text-[11px] font-bold bg-[#fff7f5] border border-[#b32d22] text-[#7a1e17] hover:bg-[#f4dad6] truncate cursor-pointer"
                      >
                        定位：{TRUTH_MAP[tid].caseCode}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Active Relationship Liaison Sheet (Ruled Memo Pad + Brass Paperclip) */}
              {activeRelationDef && activeRelationDraft && (
                <section className="shrink-0 border-b-2 border-[#271d14] notebook-ruled pl-10 pr-3.5 py-3 space-y-2.5 relative shadow-[inset_0_-3px_8px_rgba(40,28,12,0.08)]">
                  <PaperclipSvg className="w-5 h-9 absolute -top-2 left-2.5 z-10" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>丝线照会笺 · 联动校勘</span>
                      </div>
                      <h3 className="text-sm font-display font-bold text-[#191714] mt-0.5">
                        {activeRelationDef.title}
                      </h3>
                      <p className="text-[11px] text-[#5c5345]">{activeRelationDef.subtitle}</p>
                      {/* Belonging Conspiracy Chain Jump Chips */}
                      {(() => {
                        const memberChains = graphAnalysis.chains.filter((c) =>
                          c.def.links.includes(activeRelationDef.id)
                        );
                        if (memberChains.length === 0) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            {memberChains.map((mc) => (
                              <button
                                key={mc.def.id}
                                type="button"
                                onClick={() => {
                                  setGraphLens('chains');
                                  focusChain(mc.def.id);
                                }}
                                className="px-1.5 py-0.5 text-[10px] font-bold border border-[#b59c72] bg-[#f6ecd2] text-[#543c14] hover:border-[#8c2e26] cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: mc.def.color }}
                                />
                                <span>{mc.def.shortTitle}链 {mc.consistentCount}/{mc.def.links.length}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveRelationId(null)}
                      className="p-1 text-[#5c5345] hover:text-[#191714] cursor-pointer"
                      aria-label="关闭关系检查器"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Knotted Thread Endpoint Liaison Strip */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {[activeRelationDef.from, activeRelationDef.to].map((tid, idx) => {
                      const tDef = TRUTH_MAP[tid];
                      const tDraft = truthDrafts[tid];
                      const target = tDef.targets.find((x) => x.id === tDraft.verifiedTargetId);
                      return (
                        <React.Fragment key={tid}>
                          <button
                            type="button"
                            onClick={() => focusTruth(tid)}
                            className="flex-1 min-w-0 text-left px-2 py-1.5 bg-[#fffdf5]/85 border border-[#b5a385] hover:border-[#191714] cursor-pointer transition-colors"
                          >
                            <div className="text-[11px] text-[#6d5f4a] font-mono-num">
                              {tDef.caseCode}
                            </div>
                            <div className="text-xs font-bold text-[#191714] truncate">
                              {tDef.title}
                            </div>
                            <div className="mt-0.5 text-[11px] truncate">
                              {tDraft.status === 'verified' && target ? (
                                <span className="text-[#2b5941] font-semibold">
                                  定论：{target.label}
                                </span>
                              ) : (
                                <span className="text-[#8c2e26]">尚未落章</span>
                              )}
                            </div>
                          </button>
                          {idx === 0 && (
                            <svg
                              viewBox="0 0 28 16"
                              className="w-6 h-4 shrink-0 text-[#8c2e26]"
                              aria-hidden="true"
                            >
                              <path
                                d="M 1 8 Q 10 2, 14 8 T 27 8"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeDasharray="3 2"
                              />
                              <circle cx="14" cy="8" r="2.5" fill="currentColor" />
                            </svg>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Relation Type Ink Stamp Selector */}
                  <div>
                    <div className="text-[11px] text-[#4c453a] mb-1 font-medium">
                      1. 签注两案逻辑丝线
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(RELATION_TYPES) as RelationTypeId[]).map((rt) => {
                        const active = activeRelationDraft.relationType === rt;
                        return (
                          <button
                            key={rt}
                            type="button"
                            onClick={() => {
                              playClick(520);
                              onUpdateRelation(activeRelationDef.id, { relationType: rt });
                            }}
                            className={`px-2.5 py-1 text-left text-xs border transition-colors cursor-pointer flex items-center gap-1 ${
                              active
                                ? 'bg-[#8c2e26] text-[#faf3e3] border-[#191714] font-bold shadow-[2px_2px_0_#191714]'
                                : 'bg-[#fffdf6]/90 text-[#191714] border-[#9d8d72] hover:border-[#191714] hover:bg-[#efe3c8]'
                            }`}
                            title={RELATION_TYPES[rt].desc}
                          >
                            {active && <Check className="w-3 h-3 shrink-0" />}
                            <span>{RELATION_TYPES[rt].label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bridge Clue Signature Line */}
                  <div>
                    <div className="text-[11px] text-[#4c453a] mb-1 font-medium">
                      2. 挂接桥梁物证（点选下方索引卡或拖入）
                    </div>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const cid = Number(e.dataTransfer.getData('text/clue-id'));
                        if (!Number.isNaN(cid) && collectedClues.has(cid)) {
                          onUpdateRelation(activeRelationDef.id, { bridgeClueId: cid });
                          setDraggingClueId(null);
                          setArmedSlot(null);
                        }
                      }}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 border-b-2 text-xs ${
                        armedSlot?.kind === 'relation' && armedSlot.linkId === activeRelationDef.id
                          ? 'bg-[#fae6e3] border-[#8c2e26]'
                          : 'bg-[#fffdf6]/80 border-dashed border-[#7c6e59]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playClick(500);
                          setArmedSlot(
                            armedSlot?.kind === 'relation' &&
                              armedSlot.linkId === activeRelationDef.id
                              ? null
                              : { kind: 'relation', linkId: activeRelationDef.id }
                          );
                        }}
                        className="flex-1 text-left cursor-pointer truncate"
                      >
                        {activeRelationDraft.bridgeClueId !== null ? (
                          <span className="font-semibold text-[#191714]">
                            桥梁物证：{CLUE_MAP[activeRelationDraft.bridgeClueId]?.name}
                          </span>
                        ) : armedSlot?.kind === 'relation' &&
                          armedSlot.linkId === activeRelationDef.id ? (
                          <span className="text-[#8c2e26] font-bold">
                            ↓ 请点击下方任意物证卡挂接
                          </span>
                        ) : (
                          <span className="text-[#5c5345]">点此从下方索引盒挑选桥梁物证…</span>
                        )}
                      </button>
                      {activeRelationDraft.bridgeClueId !== null && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRelation(activeRelationDef.id, { bridgeClueId: null })
                          }
                          className="text-[#5c5345] hover:text-[#8c2e26] cursor-pointer"
                          aria-label="清除桥梁线索"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {/* Quick One-Click Collected Recommended Bridge Clue Chips */}
                    {(() => {
                      const recOwned = activeRelationDef.recommendedBridges.filter((cid) =>
                        collectedClues.has(cid)
                      );
                      if (recOwned.length === 0) return null;
                      return (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          <span className="text-[10px] text-[#6a5c46] shrink-0">快捷挂接：</span>
                          {recOwned.slice(0, 6).map((cid) => {
                            const clue = CLUE_MAP[cid];
                            if (!clue) return null;
                            const chosen = activeRelationDraft.bridgeClueId === cid;
                            return (
                              <button
                                key={cid}
                                type="button"
                                onMouseEnter={() => setHoveredClueId(cid)}
                                onMouseLeave={() => setHoveredClueId(null)}
                                onClick={() => {
                                  playClick(540);
                                  onUpdateRelation(activeRelationDef.id, { bridgeClueId: cid });
                                  setArmedSlot(null);
                                }}
                                className={`px-1.5 py-0.5 text-[10px] border cursor-pointer whitespace-nowrap transition-colors ${
                                  chosen
                                    ? 'bg-[#2b5941] text-[#ecfaf1] border-[#173626] font-bold'
                                    : 'bg-[#fffdf6] text-[#2a2219] border-[#a69578] hover:border-[#8c2e26] hover:bg-[#f4e9cf]'
                                }`}
                              >
                                {clue.name}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {activeRelationDraft.feedback && (
                    <p
                      className={`text-[11px] leading-relaxed px-2 py-1.5 border-b border-dashed ${
                        activeRelationDraft.status === 'consistent'
                          ? 'bg-[#e3efe7] border-[#78a88a] text-[#1b3d2b]'
                          : 'bg-[#fae6e3] border-[#c5827b] text-[#8c2e26]'
                      }`}
                    >
                      {activeRelationDraft.feedback}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onVerifyRelation(activeRelationDef.id)}
                      className="flex-1 py-1.5 px-3 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                    >
                      打结并校准丝线
                    </button>
                    {activeRelationDraft.status === 'stale' && (
                      <span className="text-[11px] text-[#8c2e26] flex items-center gap-1 shrink-0 font-semibold">
                        <RotateCcw className="w-3 h-3" />
                        案卷已改动
                      </span>
                    )}
                  </div>
                </section>
              )}

              {/* Clue Evidence Index Tray Header + Manila Folder Tabs */}
              <div className="shrink-0 pt-3 px-3.5 pb-0 bg-[#cfc1a4] border-b-2 border-[#271d14] space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-display font-bold text-[#191714] tracking-wide">
                    物证索引盒
                  </h3>
                  <span className="text-xs font-mono-num text-[#4c453a] font-bold">
                    在册 {collectedClues.size}/{CLUES.length}
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5c5345] absolute left-2 top-1.5" />
                  <input
                    type="text"
                    value={clueSearch}
                    onChange={(e) => setClueSearch(e.target.value)}
                    placeholder="检索物证、证人或笔记..."
                    className="w-full pl-7 pr-2.5 py-1 text-xs bg-[#faf3e3] border-b-2 border-[#5c5345] text-[#191714] focus:outline-none focus:border-[#8c2e26]"
                  />
                </div>

                {/* Protruding Manila Divider Tabs */}
                <div className="flex items-end gap-1 pt-0.5">
                  {(
                    [
                      ['all', '全案'],
                      [0, '卷一'],
                      [1, '卷二'],
                      [2, '卷三'],
                      [3, '卷四'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setClueFilterChapter(val)}
                      className={`flex-1 py-1 text-[11px] border-t border-x transition-all cursor-pointer whitespace-nowrap ${
                        clueFilterChapter === val
                          ? 'bg-[#efe4cb] text-[#8c2e26] border-[#271d14] font-bold -mb-[2px] pb-1.5 shadow-[0_-1px_0_rgba(255,255,255,0.4)_inset]'
                          : 'bg-[#d9ccb1] text-[#3d362c] border-[#8c7d64] hover:bg-[#e7dbc0]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Crisp 3x5 Ruled Evidence Index Cards (Backing tilted, foreground 0deg!) */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-[#efe4cb]">
                {sortedCollectedClues.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#5c5345] leading-relaxed">
                    {collectedClues.size === 0
                      ? '索引盒空置。请先返回雾钟镇现场勘查物证、与人物对话，或在「装备与情报」购入情报。'
                      : '当前索引筛选下没有匹配的物证卡片。'}
                  </div>
                ) : (
                  sortedCollectedClues.map((clue, idx) => {
                    const citedIn = clueCitations[clue.id] || [];
                    const backingTilt =
                      idx % 2 === 0 ? '-rotate-[1.1deg]' : 'rotate-[1.1deg]';
                    return (
                      <div key={clue.id} className="relative">
                        {/* Crooked backing slip behind crisp upright 3x5 card */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 bg-[#dfd0af] border border-[#a59272] ${backingTilt} translate-x-0.5 translate-y-0.5`}
                        />
                        <div
                          draggable
                          onMouseEnter={() => setHoveredClueId(clue.id)}
                          onMouseLeave={() => setHoveredClueId((prev) => (prev === clue.id ? null : prev))}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/clue-id', String(clue.id));
                            setDraggingClueId(clue.id);
                          }}
                          onDragEnd={() => setDraggingClueId(null)}
                          onClick={() => handleCluePickFromDrawer(clue.id)}
                          className={`relative evidence-index-card px-3 pt-1.5 pb-2.5 border transition-transform ${
                            hoveredClueId === clue.id
                              ? 'border-[#8f6319] shadow-[3px_3px_0_#8f6319] -translate-y-0.5'
                              : armedSlot
                              ? 'border-[#8c2e26] shadow-[3px_3px_0_#8c2e26] cursor-pointer hover:-translate-y-0.5'
                              : 'border-[#8d7d63] shadow-[2px_3px_0_rgba(40,30,16,0.28)] hover:border-[#191714] cursor-grab active:cursor-grabbing'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="pushpin-head w-2 h-2 rounded-full absolute -top-1 right-2"
                          />
                          <div className="flex items-center justify-between gap-2 pb-1">
                            <span className="text-xs font-bold text-[#191714] truncate">
                              {clue.name}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {(() => {
                                const fi = formatClueFactionLabel(clue);
                                const fv = fi.primaryFaction ? FACTION_VISUALS[fi.primaryFaction] : null;
                                return (
                                  <span
                                    className={`px-1 py-0 text-[9px] font-mono-num font-bold border leading-tight ${
                                      fv
                                        ? fv.badgeClass
                                        : 'bg-[#dfd6c3] text-[#595042] border-[#998d76]'
                                    }`}
                                  >
                                    {fi.label}
                                  </span>
                                );
                              })()}
                              <span className="text-[10px] text-[#6d5d48]">
                                {clue.category}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#362f26] leading-[22px] mt-1">
                            {clue.summary}
                          </p>
                          {citedIn.length > 0 && (
                            <div className="mt-1 text-[11px] text-[#2b5941] font-bold flex items-center gap-1">
                              <Check className="w-3 h-3 shrink-0" />
                              <span className="truncate">已钉入：{citedIn.join(' / ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          </div>

          {/* Bottom Desk Blotter Global Linkage Strip */}
          <footer
            aria-label="全局联动与扩展状态面板"
            className="shrink-0 walnut-frame text-[#e8dec9] border-t-2 border-[#8c2e26] px-4 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <div className="flex items-center gap-1.5 font-bold text-[#f1e7d2] whitespace-nowrap">
                <GitBranch className="w-3.5 h-3.5 text-[#c59b45]" />
                <span>丝线牵引总览</span>
              </div>
              <div className="flex items-center gap-2 font-mono-num text-[#cbbda4] whitespace-nowrap">
                <span>
                  在板核心 <strong className="text-[#f3ead8]">{unlockedCoreNodes.length}</strong>
                </span>
                <span aria-hidden="true">/</span>
                <span>
                  闭环 <strong className="text-[#8ad1a8]">{consistentLinks.length}</strong>/
                  {visibleRelationLinks.length}
                </span>
                {unlockedSubNodes.length > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#e2be70]">
                      附卷 {verifiedSubCount}/{unlockedSubNodes.length}
                    </span>
                  </>
                )}
                {unlockedExtendedNodes.length > 0 && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="text-[#ef8e85]">
                      延申 {verifiedExtCount}/{unlockedExtendedNodes.length}
                    </span>
                  </>
                )}
                {conflictLinks.length > 0 && (
                  <span className="text-[#ef8e85] font-bold">/ 冲突 {conflictLinks.length}</span>
                )}
                <span aria-hidden="true">/</span>
                <span className="text-[#e2be70]">共证 {totalEchoCount}</span>
                {graphAnalysis.contradictions.length > 0 && (
                  <span className="text-[#f09d97] font-bold">
                    / 抵牾 {graphAnalysis.contradictions.length}
                  </span>
                )}
                <span aria-hidden="true">/</span>
                <span className="text-[#95d6af]">
                  闭环链 {completedChainCount}/{CONSPIRACY_CHAINS.length}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center lg:justify-end gap-x-4 gap-y-1">
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 min-w-0">
                <span className="text-[11px] font-bold text-[#95d6af] whitespace-nowrap shrink-0">
                  已稳固：
                </span>
                {consistentLinks.length === 0 ? (
                  <span className="text-[11px] text-[#9b8d77] whitespace-nowrap">尚无闭环红线</span>
                ) : (
                  consistentLinks.map((link) => {
                    const relType = relationDrafts[link.id]?.relationType;
                    return (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => focusRelation(link.id)}
                        className="inline-flex items-center gap-1 pl-2 pr-2.5 py-0.5 text-[11px] bg-[#213b2d] border border-[#5ba37d] text-[#def4e6] hover:bg-[#2b4d3a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Check className="w-3 h-3 shrink-0" />
                        <span>
                          {link.title}
                          {relType ? `·${RELATION_TYPES[relType].short}` : ''}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {staleLinks.length > 0 && (
                <>
                  <span className="hidden sm:inline text-[#6e5d48]" aria-hidden="true">
                    /
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[11px] font-bold text-[#e2be70] whitespace-nowrap shrink-0">
                      待重审：
                    </span>
                    {staleLinks.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => focusRelation(link.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#3d2d16] border border-[#c59b45] text-[#f5dfb0] hover:bg-[#503b1d] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>{link.title}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
