import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CornerDownRight,
  FileJson,
  GitBranch,
  GripHorizontal,
  LayoutGrid,
  Link2,
  Maximize2,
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
  CORE_TRUTH_NODES,
  RELATION_LINKS,
  RELATION_TYPES,
  TRUTH_MAP,
  TRUTH_NODES,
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
import { playClick } from '../utils/sound';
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
}

type ArmedSlot =
  | { kind: 'truth'; truthId: TruthId; slotIndex: 0 | 1 | 2 }
  | { kind: 'relation'; linkId: string }
  | null;

const CORE_CARD_W = 360;
const SUB_CARD_W = 336;
const DEFAULT_CORE_H = 440;
const DEFAULT_SUB_H = 380;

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

/**
 * Dynamically calculates clean, non-overlapping edge geometry using each card's
 * live canvas position AND live measured height so connectors never enter a card's interior.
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

  if (
    linkId !== 'REL_0_1' &&
    linkId !== 'REL_1_2' &&
    linkId !== 'REL_2_3' &&
    linkId !== 'REL_0_2' &&
    linkId !== 'REL_1_3' &&
    linkDef
  ) {
    const pf = p(linkDef.from);
    const pt = p(linkDef.to);
    const x1 = pf.x + w(linkDef.from);
    const y1 = pf.y + h(linkDef.from) * 0.5;
    const x2 = pt.x;
    const y2 = pt.y + h(linkDef.to) * 0.5;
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

  switch (linkId) {
    case 'REL_0_1': {
      const x1 = t0.x + w('TRUTH_0');
      const y1 = Math.round(t0.y + Math.min(185, h('TRUTH_0') * 0.42));
      const x2 = t1.x;
      const y2 = Math.round(t1.y + Math.min(185, h('TRUTH_1') * 0.42));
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
    case 'REL_1_2': {
      const x1 = Math.round(t1.x + w('TRUTH_1') / 2);
      const y1 = t1.y + h('TRUTH_1');
      const x2 = Math.round(t2.x + w('TRUTH_2') / 2);
      const y2 = t2.y;
      const my = Math.round((y1 + y2) / 2);
      return {
        path: `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: Math.round((x1 + x2) / 2),
        midY: my,
      };
    }
    case 'REL_2_3': {
      const x1 = t2.x + w('TRUTH_2');
      const y1 = Math.round(t2.y + Math.min(220, h('TRUTH_2') * 0.5));
      const x2 = t3.x;
      const y2 = Math.round(t3.y + Math.min(220, h('TRUTH_3') * 0.5));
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
    case 'REL_0_2': {
      const x1 = t0.x + w('TRUTH_0');
      const y1 = t0.y + Math.max(260, h('TRUTH_0') - 80);
      const x2 = t2.x;
      const y2 = t2.y + 135;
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
    case 'REL_1_3':
    default: {
      const x1 = t1.x + w('TRUTH_1');
      const y1 = t1.y + Math.max(260, h('TRUTH_1') - 80);
      const x2 = t3.x;
      const y2 = t3.y + 115;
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
const WaxSealStamp: React.FC<{ label?: string }> = ({ label = '已核验' }) => (
  <div className="relative inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1e4631] border border-[#9fd8b5] text-[#ecfaf1] shadow-[2px_2px_0_rgba(10,28,18,0.65)]">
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
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<TruthId, HTMLElement | null>>>({});

  const [zoom, setZoom] = useState(0.72);
  const [pan, setPan] = useState({ x: 36, y: 24 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const [nodePositions, setNodePositions] = useState<Record<TruthId, { x: number; y: number }>>(
    buildDefaultPositions
  );
  const [cardHeights, setCardHeights] = useState<Partial<Record<TruthId, number>>>({});
  const [draggingNodeId, setDraggingNodeId] = useState<TruthId | null>(null);
  const nodeDragStart = useRef({ mouseX: 0, mouseY: 0, origX: 0, origY: 0 });

  const [armedSlot, setArmedSlot] = useState<ArmedSlot>(null);
  const [openTargetPicker, setOpenTargetPicker] = useState<TruthId | null>(null);
  const [targetQuery, setTargetQuery] = useState('');
  const [activeRelationId, setActiveRelationId] = useState<string | null>(null);
  const [hoveredRelation, setHoveredRelation] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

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
    (customPositions?: Record<TruthId, { x: number; y: number }>) => {
      const el = viewportRef.current;
      if (!el) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const posMap = customPositions ?? nodePositions;

      if (visibleNodes.length === 0) {
        setZoom(0.8);
        setPan({ x: 36, y: 24 });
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
      const scale = Math.max(
        0.4,
        Math.min(0.9, Math.min((vw - 48) / contentW, (vh - 48) / contentH))
      );
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      setZoom(Number(scale.toFixed(2)));
      setPan({
        x: Math.round(vw / 2 - cx * scale),
        y: Math.round(vh / 2 - cy * scale),
      });
    },
    [visibleNodes, nodePositions, cardHeights]
  );

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => fitBoard(), 40);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
    const targetZoom = 0.9;
    setZoom(targetZoom);
    setPan({
      x: Math.round(el.clientWidth / 2 - (pos.x + w / 2) * targetZoom),
      y: Math.round(el.clientHeight / 2 - (pos.y + h / 2) * targetZoom),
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
      const targetZoom = Math.max(zoom, 0.85);
      setZoom(Number(targetZoom.toFixed(2)));
      setPan({
        x: Math.round(el.clientWidth / 2 - geom.midX * targetZoom),
        y: Math.round(el.clientHeight / 2 - geom.midY * targetZoom),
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

  if (!open) return null;

  const handleBoardMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-interactive="true"]')) return;
    setOpenTargetPicker(null);
    setIsPanning(true);
    panStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };

  const handleStartDragNode = (truthId: TruthId, e: React.MouseEvent) => {
    e.stopPropagation();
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

  const handleBoardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingNodeId) {
      const dx = (e.clientX - nodeDragStart.current.mouseX) / zoom;
      const dy = (e.clientY - nodeDragStart.current.mouseY) / zoom;
      setNodePositions((prev) => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.round(nodeDragStart.current.origX + dx),
          y: Math.round(nodeDragStart.current.origY + dy),
        },
      }));
      return;
    }
    if (!isPanning) return;
    setPan({
      x: Math.round(panStart.current.px + (e.clientX - panStart.current.x)),
      y: Math.round(panStart.current.py + (e.clientY - panStart.current.y)),
    });
  };

  const handleBoardMouseUp = () => {
    setIsPanning(false);
    setDraggingNodeId(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-scroll-inner="true"]')) return;
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    const nextZoom = Number(Math.max(0.4, Math.min(1.25, zoom + delta)).toFixed(2));
    if (rect && nextZoom !== zoom) {
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const worldX = (mx - pan.x) / zoom;
      const worldY = (my - pan.y) / zoom;
      setZoom(nextZoom);
      setPan({
        x: Math.round(mx - worldX * nextZoom),
        y: Math.round(my - worldY * nextZoom),
      });
    } else {
      setZoom(nextZoom);
    }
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
  const activeRelationDraft = activeRelationDef ? relationDrafts[activeRelationDef.id] : null;

  const gridMinor = Math.max(12, Math.round(28 * zoom));
  const gridMajor = Math.max(60, Math.round(140 * zoom));

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0d0b08]/92 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟真相图谱悬案壁板"
    >
      <div className="w-full h-full max-w-[1640px] max-h-[960px] walnut-frame border-2 border-[#120d08] shadow-[10px_10px_0_#0b0906] ring-1 ring-[#c59b45]/45 p-1.5 sm:p-2 flex flex-col overflow-hidden animate-fade-slide">
        <div className="flex-1 min-h-0 border border-[#c59b45]/40 flex flex-col overflow-hidden bg-[#191511]">
          {/* Top Walnut & Engraved Brass Drafting Rail */}
          <header className="shrink-0 walnut-frame text-[#f1e7d2] border-b-2 border-[#8c2e26] px-4 py-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 shrink-0 bg-[#18130e] border border-[#c59b45]/70 flex items-center justify-center text-[#e2be70] shadow-[inset_0_0_8px_rgba(0,0,0,0.65)]">
                <CrpgTruthWebIcon className="w-4 h-4" />
              </div>
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h2 className="font-display italic text-lg font-bold tracking-wide text-[#f3ead6] whitespace-nowrap shrink-0">
                  雾钟真相壁板
                </h2>
                <span className="hidden 2xl:inline text-[11px] font-mono-num text-[#a89578] whitespace-nowrap">
                  CASE 1948-FOG
                </span>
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
                  onClick={() => setZoom((z) => Number(Math.max(0.4, z - 0.1).toFixed(2)))}
                  className="p-1.5 text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="缩小画布"
                  title="缩小"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick(540);
                    setZoom(1);
                  }}
                  title="点击复位至 100% 原始清晰字号"
                  className="px-2 text-xs font-mono-num text-[#e2be70] hover:bg-[#2c241b] border-x border-[#4a3e31] cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Number(Math.min(1.25, z + 0.1).toFixed(2)))}
                  className="p-1.5 text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="放大画布"
                  title="放大"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fitBoard()}
                  className="p-1.5 border-l border-[#4a3e31] text-[#e4dac3] hover:bg-[#2c241b] hover:text-[#e2be70] cursor-pointer"
                  aria-label="重置视角并适配全图"
                  title="全图适配"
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

          {/* Main Split Workspace: Warm Cork Evidence Wall + Mahogany Casebook Tray */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
            {/* Infinite Pannable, Zoomable & Card-Draggable Corkboard */}
            <div
              ref={viewportRef}
              onMouseDown={handleBoardMouseDown}
              onMouseMove={handleBoardMouseMove}
              onMouseUp={handleBoardMouseUp}
              onMouseLeave={handleBoardMouseUp}
              onWheel={handleWheel}
              style={{
                backgroundColor: '#cbb48c',
                backgroundImage:
                  'radial-gradient(rgba(68, 44, 18, 0.22) 1px, transparent 0), radial-gradient(rgba(255, 245, 218, 0.22) 1px, transparent 0), linear-gradient(to right, rgba(72, 54, 30, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(72, 54, 30, 0.08) 1px, transparent 1px), radial-gradient(ellipse at 50% 45%, rgba(255, 244, 214, 0.16) 0%, rgba(58, 38, 16, 0.26) 100%)',
                backgroundSize: `${gridMinor}px ${gridMinor}px, ${Math.max(
                  14,
                  Math.round(35 * zoom)
                )}px ${Math.max(14, Math.round(35 * zoom))}px, ${gridMajor}px ${gridMajor}px, ${gridMajor}px ${gridMajor}px, 100% 100%`,
                backgroundPosition: `${pan.x}px ${pan.y}px, ${pan.x + 7}px ${pan.y + 9}px, ${pan.x}px ${pan.y}px, ${pan.x}px ${pan.y}px, 0 0`,
              }}
              className={`relative flex-1 min-h-[360px] overflow-hidden select-none shadow-[inset_0_0_48px_rgba(28,18,8,0.42)] ${
                draggingNodeId ? 'cursor-grabbing' : isPanning ? 'cursor-grabbing' : 'cursor-grab'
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
                    <span className="inline-block w-3.5 border-t-2 border-dashed border-[#8f6319]" />
                    <span>派生 · 过期</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3.5 border-t-2 border-dashed border-[#8c2e26]" />
                    <span>延申 · 冲突</span>
                  </span>
                </div>
              </div>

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

              {/* Transformed Infinite World Plane (NO will-change-transform so text renders razor sharp!) */}
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: '0 0',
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
                    const emphasized = isSelected || isHovered;
                    const isConsistent = relState.status === 'consistent';

                    let stroke = '#5e5445';
                    let strokeDasharray: string | undefined = '7 6';
                    let strokeWidth = emphasized ? 3.8 : 2.6;
                    let markerEnd = 'url(#arrow-unlinked)';
                    let animClass = '';

                    if (relState.status === 'consistent') {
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
                      strokeWidth = 3.6;
                    }

                    const nativeTitle = `${link.title}：${relState.feedback || link.subtitle}`;

                    return (
                      <g key={link.id}>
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
                        {isConsistent && (
                          <path
                            d={geom.path}
                            fill="none"
                            stroke="#2b5941"
                            strokeOpacity={emphasized ? 0.3 : 0.18}
                            strokeWidth={emphasized ? 12 : 8.5}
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
                        {isConsistent && (
                          <>
                            <path
                              d={geom.path}
                              fill="none"
                              stroke="#a2e0bc"
                              strokeWidth={emphasized ? 2.4 : 1.8}
                              strokeDasharray="10 18"
                              strokeLinecap="round"
                              className="edge-flow-consistent"
                            />
                            <circle
                              r={emphasized ? 4.5 : 3.5}
                              fill="#e9f7ee"
                              stroke="#2b5941"
                              strokeWidth="1.5"
                            >
                              <animateMotion dur="2.6s" repeatCount="indefinite" path={geom.path} />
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
                </svg>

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
                      }}
                      className={`string-tag-clip absolute z-10 pl-6 pr-3 py-1.5 border text-left transition-transform cursor-pointer max-w-[232px] ${
                        relState.status === 'consistent'
                          ? 'bg-[#ebf3ed] border-[#2b5941] text-[#1a3c2a] hover:scale-105'
                          : relState.status === 'stale'
                          ? 'bg-[#fcf4df] border-[#8f6319] text-[#613f0a] hover:scale-105'
                          : relState.status === 'conflict'
                          ? 'bg-[#faeae8] border-[#8c2e26] text-[#80231c] hover:scale-105'
                          : 'bg-[#faf2df] border-[#5e5240] text-[#191714] hover:scale-105'
                      } ${isSelected ? 'ring-2 ring-[#8c2e26] scale-105' : ''}`}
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

                  return (
                    <article
                      key={node.id}
                      ref={(el) => {
                        cardRefs.current[node.id] = el;
                      }}
                      data-interactive="true"
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width,
                      }}
                      className={`absolute flex flex-col ${
                        pickerOpen || isBeingDragged ? 'z-30' : 'z-10'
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
                      <div className={`relative flex flex-col ${cardShellClass}`}>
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
                              <WaxSealStamp />
                            ) : (
                              <GripHorizontal className="w-4 h-4 opacity-55" />
                            )}
                          </div>
                        </div>

                        {/* Folio Body on Ruled Notebook Paper */}
                        <div className="pl-10 pr-3.5 py-3 flex-1 flex flex-col gap-3 relative">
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
                                      onAssignClueSlot(node.id, slotIdx, cid);
                                      setDraggingClueId(null);
                                      setArmedSlot(null);
                                    }
                                  }}
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 border-b text-xs transition-colors ${
                                    isArmed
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
                                        <span className="text-[#191714]">
                                          {clue.name}{' '}
                                          <span className="text-[11px] text-[#5c5345] font-normal">
                                            · {clue.category}
                                          </span>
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
                const relState = relationDrafts[link.id];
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
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/clue-id', String(clue.id));
                            setDraggingClueId(clue.id);
                          }}
                          onDragEnd={() => setDraggingClueId(null)}
                          onClick={() => handleCluePickFromDrawer(clue.id)}
                          className={`relative evidence-index-card px-3 pt-1.5 pb-2.5 border transition-transform ${
                            armedSlot
                              ? 'border-[#8c2e26] shadow-[3px_3px_0_#8c2e26] cursor-pointer hover:-translate-y-0.5'
                              : 'border-[#8d7d63] shadow-[2px_3px_0_rgba(40,30,16,0.28)] hover:border-[#191714] cursor-grab active:cursor-grabbing'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="pushpin-head w-2 h-2 rounded-full absolute -top-1 right-2"
                          />
                          <div className="flex items-baseline justify-between gap-2 pb-1">
                            <span className="text-xs font-bold text-[#191714] truncate">
                              {clue.name}
                            </span>
                            <span className="text-[11px] text-[#6d5d48] shrink-0">
                              {clue.category} · {clue.source}
                            </span>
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
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center lg:justify-end gap-x-4 gap-y-1">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <span className="text-[11px] font-bold text-[#95d6af] whitespace-nowrap shrink-0">
                  已稳固：
                </span>
                {consistentLinks.length === 0 ? (
                  <span className="text-[11px] text-[#9b8d77]">尚无闭环红线</span>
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
