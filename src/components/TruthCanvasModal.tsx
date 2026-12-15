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
    const mx = (x1 + x2) / 2;
    return {
      path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
      startX: x1,
      startY: y1,
      endX: x2,
      endY: y2,
      midX: mx,
      midY: (y1 + y2) / 2,
    };
  }

  switch (linkId) {
    case 'REL_0_1': {
      const x1 = t0.x + w('TRUTH_0');
      const y1 = t0.y + Math.min(185, h('TRUTH_0') * 0.42);
      const x2 = t1.x;
      const y2 = t1.y + Math.min(185, h('TRUTH_1') * 0.42);
      const mx = (x1 + x2) / 2;
      return {
        path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: mx,
        midY: (y1 + y2) / 2,
      };
    }
    case 'REL_1_2': {
      const x1 = t1.x + w('TRUTH_1') / 2;
      const y1 = t1.y + h('TRUTH_1');
      const x2 = t2.x + w('TRUTH_2') / 2;
      const y2 = t2.y;
      const my = (y1 + y2) / 2;
      return {
        path: `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: (x1 + x2) / 2,
        midY: my,
      };
    }
    case 'REL_2_3': {
      const x1 = t2.x + w('TRUTH_2');
      const y1 = t2.y + Math.min(220, h('TRUTH_2') * 0.5);
      const x2 = t3.x;
      const y2 = t3.y + Math.min(220, h('TRUTH_3') * 0.5);
      const mx = (x1 + x2) / 2;
      return {
        path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: mx,
        midY: (y1 + y2) / 2,
      };
    }
    case 'REL_0_2': {
      // Exits lower-right of TRUTH_0 and enters upper-left of TRUTH_2 across the wide center gutter
      const x1 = t0.x + w('TRUTH_0');
      const y1 = t0.y + Math.max(260, h('TRUTH_0') - 80);
      const x2 = t2.x;
      const y2 = t2.y + 135;
      const mx = (x1 + x2) / 2;
      return {
        path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: mx,
        midY: (y1 + y2) / 2,
      };
    }
    case 'REL_1_3':
    default: {
      // Exits lower-right of TRUTH_1 and enters upper-left of TRUTH_3 across the wide right gutter
      const x1 = t1.x + w('TRUTH_1');
      const y1 = t1.y + Math.max(260, h('TRUTH_1') - 80);
      const x2 = t3.x;
      const y2 = t3.y + 115;
      const mx = (x1 + x2) / 2;
      return {
        path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: mx,
        midY: (y1 + y2) / 2,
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
    // Stepped vertical ochre drop from exact bottom center of parent Core Truth to top center of Sub-Truth
    const x1 = pPos.x + pW / 2;
    const y1 = pPos.y + pH;
    const x2 = cPos.x + cW / 2;
    const y2 = cPos.y;
    const midY = (y1 + y2) / 2;
    return {
      path: `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`,
      startX: x1,
      startY: y1,
      endX: x2,
      endY: y2,
      midX: (x1 + x2) / 2,
      midY,
    };
  }

  // Extended New Truth sweeps outward to the right with a bold vermilion curve
  const x1 = pPos.x + pW;
  const y1 = pPos.y + 155;
  const x2 = cPos.x;
  const y2 = cPos.y + 155;
  const mx = (x1 + x2) / 2;
  return {
    path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
    startX: x1,
    startY: y1,
    endX: x2,
    endY: y2,
    midX: mx,
    midY: (y1 + y2) / 2,
  };
}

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

  const [zoom, setZoom] = useState(0.68);
  const [pan, setPan] = useState({ x: 36, y: 24 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 });

  // Free-form card positions on the infinite canvas + live measured heights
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

  // Sync canvas card coordinates whenever JSON content config is hot-reloaded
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

  // Measure actual rendered heights of all visible cards so vertical edges NEVER overlap cards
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

  // Smartly fit all visible cards in the infinite canvas viewport
  const fitBoard = useCallback(
    (customPositions?: Record<TruthId, { x: number; y: number }>) => {
      const el = viewportRef.current;
      if (!el) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const posMap = customPositions ?? nodePositions;

      if (visibleNodes.length === 0) {
        setZoom(0.76);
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
        0.38,
        Math.min(0.88, Math.min((vw - 48) / contentW, (vh - 48) / contentH))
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
    const targetZoom = 0.84;
    setZoom(targetZoom);
    setPan({
      x: Math.round(el.clientWidth / 2 - (pos.x + w / 2) * targetZoom),
      y: Math.round(el.clientHeight / 2 - (pos.y + h / 2) * targetZoom),
    });
    playClick(540);
  };

  // Compute where each clue is currently cited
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
      const targetZoom = Math.max(zoom, 0.76);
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
      x: panStart.current.px + (e.clientX - panStart.current.x),
      y: panStart.current.py + (e.clientY - panStart.current.y),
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
    const delta = e.deltaY > 0 ? -0.06 : 0.06;
    const nextZoom = Number(Math.max(0.35, Math.min(1.25, zoom + delta)).toFixed(2));
    if (rect && nextZoom !== zoom) {
      // Zoom smoothly toward cursor position for true infinite-canvas feel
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
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const activeRelationDef = activeRelationId
    ? visibleRelationLinks.find((l) => l.id === activeRelationId) || null
    : null;
  const activeRelationDraft = activeRelationDef ? relationDrafts[activeRelationDef.id] : null;

  // Dynamic infinite dot-grid that moves smoothly with pan & zoom
  const gridMinor = Math.max(10, Math.round(24 * zoom));
  const gridMajor = Math.max(50, Math.round(120 * zoom));

  return (
    <div
      className="fixed inset-0 z-40 bg-[#100e0b]/88 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟真相图谱无限画布"
    >
      <div className="w-full h-full max-w-[1640px] max-h-[960px] print-paper border-2 border-[#191714] shadow-[8px_8px_0_#191714] ring-1 ring-[#c59b45]/40 flex flex-col overflow-hidden animate-fade-slide">
        {/* Top Toolbar — 1940s Printmaking Header Slab */}
        <header className="shrink-0 bg-[#161310] text-[#f1e7d2] border-b-2 border-[#8c2e26] px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 shrink-0 bg-[#251f19] border border-[#c59b45]/60 flex items-center justify-center text-[#d9b66c] shadow-[inset_0_0_6px_rgba(0,0,0,0.5)]">
              <CrpgTruthWebIcon className="w-4 h-4" />
            </div>
            <h2 className="font-display italic text-lg font-bold tracking-wide text-[#f1e7d2] whitespace-nowrap shrink-0">
              雾钟真相图谱
            </h2>
            <div className="hidden md:flex items-center gap-2 text-xs text-[#c2b8a3] font-mono-num whitespace-nowrap">
              <span>
                已录核心 {verifiedCoreCount}/{unlockedCoreNodes.length}
              </span>
              {unlockedSubNodes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#e2be70]">
                    子真相 {verifiedSubCount}/{unlockedSubNodes.length}
                  </span>
                </>
              )}
              {unlockedExtendedNodes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#ef8e85]">
                    延申真相 {verifiedExtCount}/{unlockedExtendedNodes.length}
                  </span>
                </>
              )}
              {visibleRelationLinks.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    联动 {consistentRelationCount}/{visibleRelationLinks.length}
                  </span>
                </>
              )}
              {staleOrConflictRelationCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#ef8e85] font-bold">
                    待维护 {staleOrConflictRelationCount}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Quick Jump (Core + Sub + Extended), Zoom, Fit & Auto-Arrange */}
          <div className="flex items-center gap-2 shrink-0">
            {visibleNodes.length > 0 && (
              <div className="hidden xl:flex items-center gap-1 pr-2 border-r border-[#494238]">
                {unlockedCoreNodes.map((node) => {
                  const verified = truthDrafts[node.id]?.status === 'verified';
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => focusTruth(node.id)}
                      className={`px-2 py-1 text-xs font-mono-num border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        verified
                          ? 'bg-[#2b5941] text-[#f3ede0] border-[#4f8b6b]'
                          : 'bg-[#f1e7d2] text-[#191714] border-[#191714] hover:bg-[#ded2b8]'
                      }`}
                      title={`定位核心真相 ${node.caseCode}：${node.title}`}
                    >
                      {node.caseCode.replace('案卷 ', '')}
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
                      className={`px-2 py-1 text-[11px] font-mono-num border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-0.5 ${
                        verified
                          ? 'bg-[#2b5941] text-[#f3ede0] border-[#8f6319]'
                          : 'bg-[#f3e6c5] text-[#6d480e] border-[#8f6319] hover:bg-[#ebd6a2]'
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
                      className={`px-2 py-1 text-[11px] font-mono-num border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-0.5 ${
                        verified
                          ? 'bg-[#2b5941] text-[#f3ede0] border-[#c5554c]'
                          : 'bg-[#8c2e26] text-[#f3ead8] border-[#c5554c] hover:bg-[#a6392f]'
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

            <div className="flex items-center border border-[#5a5246] bg-[#24201b]">
              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.max(0.35, z - 0.1).toFixed(2)))}
                className="p-1.5 text-[#e4dac3] hover:bg-[#342e27] cursor-pointer"
                aria-label="缩小画布"
                title="缩小"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono-num text-[#d4c8b0] select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.min(1.25, z + 0.1).toFixed(2)))}
                className="p-1.5 text-[#e4dac3] hover:bg-[#342e27] cursor-pointer"
                aria-label="放大画布"
                title="放大"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => fitBoard()}
                className="p-1.5 border-l border-[#5a5246] text-[#e4dac3] hover:bg-[#342e27] cursor-pointer"
                aria-label="重置视角并适配全图"
                title="全图适配"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetLayout}
                className="p-1.5 border-l border-[#5a5246] text-[#c59b45] hover:bg-[#342e27] cursor-pointer"
                aria-label="整理案卷排版"
                title="一键整理全部案卷位置并适配全图"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onVerifyAll}
              className="px-2.5 py-1.5 text-xs font-medium bg-[#2a251f] border border-[#6e6454] text-[#e4dac3] hover:border-[#c59b45] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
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
                    : 'bg-[#2a251f] border-[#6e6454] text-[#e4dac3] hover:border-[#c59b45]'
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
              className="px-3 py-1.5 text-xs font-bold bg-[#251f19] border border-[#c59b45]/45 text-[#f1e7d2] hover:bg-[#8c2e26] hover:border-[#f1e7d2] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>返回场景</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Main Split Workspace: Boundless Infinite Canvas + Right Clue/Relation Drawer */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Infinite Pannable, Zoomable & Card-Draggable Drafting Surface */}
          <div
            ref={viewportRef}
            onMouseDown={handleBoardMouseDown}
            onMouseMove={handleBoardMouseMove}
            onMouseUp={handleBoardMouseUp}
            onMouseLeave={handleBoardMouseUp}
            onWheel={handleWheel}
            style={{
              backgroundColor: '#d7cbb1',
              backgroundImage:
                'radial-gradient(circle, rgba(25, 23, 20, 0.16) 1px, transparent 1px), linear-gradient(to right, rgba(96, 86, 70, 0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(96, 86, 70, 0.13) 1px, transparent 1px)',
              backgroundSize: `${gridMinor}px ${gridMinor}px, ${gridMajor}px ${gridMajor}px, ${gridMajor}px ${gridMajor}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
            className={`relative flex-1 min-h-[360px] overflow-hidden select-none ${
              draggingNodeId ? 'cursor-grabbing' : isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Usage Guide Strip */}
            <div className="absolute top-3 left-3 z-20 bg-[#f3ead8]/96 border-2 border-[#191714] shadow-[3px_3px_0_#191714] px-3 py-1.5 text-xs text-[#26221c] pointer-events-none max-w-2xl">
              {armedSlot ? (
                <span className="text-[#8c2e26] font-bold">
                  正在指派线索：请点击右侧「线索档案库」中的任意线索填入高亮槽位（或按 Esc 取消）
                </span>
              ) : (
                <span>
                  拖动画布平移 · 滚轮以指针为中心缩放 · 拖拽案卷顶栏可自由挪动位置 · 选定对象 + 2 条线索<strong>自动核验</strong>
                </span>
              )}
            </div>

            {/* Distinct Node & Line Legend at bottom-left */}
            <div className="absolute bottom-3 left-3 z-20 bg-[#f3ead8]/96 border-2 border-[#191714] shadow-[3px_3px_0_#191714] px-3 py-1.5 text-[11px] text-[#26221c] pointer-events-none flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="inline-block w-3 h-3 bg-[#191714] border border-[#191714]" />
                <span>核心真相</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#755013]">
                <span className="inline-block w-3 h-3 bg-[#f3e6c5] border-2 border-[#8f6319]" />
                <span>子真相（附卷）</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#8c2e26]">
                <span className="inline-block w-3 h-3 bg-[#8c2e26] border border-[#191714]" />
                <span>新增延申真相</span>
              </span>
              <span className="text-[#a59b89]">|</span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-3.5 h-0.5 bg-[#2b5941]" />
                <span>稳固联动</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-3.5 border-t-2 border-dashed border-[#8f6319]" />
                <span>派生 / 过期</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-3.5 border-t-2 border-dashed border-[#8c2e26]" />
                <span>延申 / 冲突</span>
              </span>
            </div>

            {/* Empty-State Plate when No Core Truths Have Been Triggered Yet */}
            {visibleNodes.length === 0 && (
              <div
                data-interactive="true"
                className="absolute inset-0 z-20 flex items-center justify-center p-6 pointer-events-none"
              >
                <div className="pointer-events-auto max-w-md w-full print-paper border-2 border-[#191714] shadow-[6px_6px_0_#191714] p-6 text-center space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#191714] text-[#f1e7d2] text-[11px] font-mono-num tracking-widest">
                    <Stamp className="w-3.5 h-3.5 text-[#c59b45]" />
                    <span>雾钟档案 · 暂无在案卷宗</span>
                  </div>
                  <h3 className="text-lg font-display font-bold text-[#191714]">
                    尚未触发任何核心案卷
                  </h3>
                  <p className="text-xs text-[#4a4236] leading-relaxed">
                    核心案卷仅在调查中实际触发后才会记录到真相图谱上。请先返回雾钟镇现场勘查异常物证（如院落外的损毁脚踏车）、搜集线索并与关键人物交谈。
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
            )}

            {/* Transformed Infinite World Plane (Zero Clipping in Any Direction) */}
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
              className="absolute top-0 left-0 w-0 h-0 overflow-visible will-change-transform"
            >
              {/* SVG Layer (overflow-visible so lines extend infinitely to any dragged position) */}
              <svg
                width="1"
                height="1"
                className="absolute top-0 left-0 pointer-events-none overflow-visible"
                role="img"
                aria-label="真相节点关联与派生连线层"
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
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#7a7263" />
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

                {/* 1. Core Truth-to-Truth Relation Links (only rendered once both endpoints are triggered) */}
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

                  let stroke = '#857b6b';
                  let strokeDasharray: string | undefined = '7 6';
                  let strokeWidth = emphasized ? 3.6 : 2.4;
                  let markerEnd = 'url(#arrow-unlinked)';
                  let animClass = '';

                  if (relState.status === 'consistent') {
                    stroke = '#2b5941';
                    strokeDasharray = undefined;
                    strokeWidth = emphasized ? 4.6 : 3.6;
                    markerEnd = 'url(#arrow-consistent)';
                  } else if (relState.status === 'stale') {
                    stroke = '#8f6319';
                    strokeDasharray = '9 5';
                    strokeWidth = emphasized ? 4.2 : 3.2;
                    markerEnd = 'url(#arrow-stale)';
                    animClass = 'edge-flow-stale';
                  } else if (relState.status === 'conflict') {
                    stroke = '#8c2e26';
                    strokeDasharray = '7 4';
                    strokeWidth = emphasized ? 4.4 : 3.4;
                    markerEnd = 'url(#arrow-conflict)';
                    animClass = 'edge-flow-conflict';
                  } else if (emphasized) {
                    stroke = '#191714';
                    strokeWidth = 3.4;
                  }

                  const nativeTitle = `${link.title}：${relState.feedback || link.subtitle}`;

                  return (
                    <g key={link.id}>
                      <title>{nativeTitle}</title>
                      {isConsistent && (
                        <path
                          d={geom.path}
                          fill="none"
                          stroke="#2b5941"
                          strokeOpacity={emphasized ? 0.28 : 0.16}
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
                          <circle r={emphasized ? 4.5 : 3.5} fill="#e9f7ee" stroke="#2b5941" strokeWidth="1.5">
                            <animateMotion dur="2.6s" repeatCount="indefinite" path={geom.path} />
                          </circle>
                        </>
                      )}
                      <circle
                        cx={geom.startX}
                        cy={geom.startY}
                        r={emphasized ? 5.5 : 4.5}
                        fill="#f3ead8"
                        stroke={stroke}
                        strokeWidth="2"
                      />
                      <circle cx={geom.endX} cy={geom.endY} r={emphasized ? 5 : 4} fill={stroke} />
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

                {/* 2. Sub-Truth & Extended New Truth Expansion Lineage Connectors */}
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
                      {isSub ? (
                        <>
                          <path
                            d={geom.path}
                            fill="none"
                            stroke="#8f6319"
                            strokeWidth={7}
                            strokeOpacity={0.18}
                          />
                          <path
                            d={geom.path}
                            fill="none"
                            stroke={verified ? '#2b5941' : '#8f6319'}
                            strokeWidth={2.8}
                            strokeDasharray="6 4"
                            markerEnd={verified ? 'url(#arrow-consistent)' : 'url(#arrow-stale)'}
                          />
                          <rect
                            x={geom.startX - 5}
                            y={geom.startY - 5}
                            width={10}
                            height={10}
                            transform={`rotate(45 ${geom.startX} ${geom.startY})`}
                            fill="#f3e6c5"
                            stroke="#8f6319"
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
                            strokeOpacity={0.16}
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

              {/* Expansion Lineage Badges floating cleanly in open air */}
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
                    className={`absolute z-10 px-2.5 py-1 text-[11px] font-bold border-2 whitespace-nowrap cursor-pointer transition-transform hover:scale-105 ${
                      isSub
                        ? 'bg-[#f3e6c5] border-[#8f6319] text-[#6d480e] shadow-[2px_2px_0_#8f6319]'
                        : 'bg-[#8c2e26] border-[#191714] text-[#f3ead8] shadow-[2px_2px_0_#191714]'
                    }`}
                    title={meta?.reason ?? childNode.spawnConditionDesc}
                  >
                    {isSub ? '↳ 交叉派生 · 子真相' : '✦ 交叉延申 · 新增真相'}
                    {triggerClueName ? `（${triggerClueName}）` : ''}
                  </button>
                );
              })}

              {/* Interactive Relationship Connector Badges positioned cleanly in wide channels */}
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
                    ? `${RELATION_TYPES[relState.relationType].short} · 已稳固`
                    : relState.status === 'stale'
                    ? '关联过期 · 需重审'
                    : relState.status === 'conflict'
                    ? '逻辑冲突 · 待修正'
                    : '未建立关联';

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
                    className={`absolute z-10 px-3 py-1.5 border-2 text-left transition-transform cursor-pointer max-w-[215px] ${
                      relState.status === 'consistent'
                        ? 'bg-[#edf3ee] border-[#2b5941] text-[#1f4431] shadow-[2px_2px_0_#2b5941] hover:scale-105'
                        : relState.status === 'stale'
                        ? 'bg-[#fbf4e4] border-[#8f6319] text-[#6d480e] shadow-[2px_2px_0_#8f6319] hover:scale-105'
                        : relState.status === 'conflict'
                        ? 'bg-[#f8ecea] border-[#8c2e26] text-[#8c2e26] shadow-[2px_2px_0_#8c2e26] hover:scale-105'
                        : 'bg-[#f3ead8] border-[#191714] text-[#191714] shadow-[2px_2px_0_#191714] hover:scale-105'
                    } ${isSelected ? 'ring-2 ring-[#8c2e26] ring-offset-1 ring-offset-[#ded6c6]' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold truncate">
                      {relState.status === 'consistent' ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : relState.status === 'stale' ? (
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      ) : relState.status === 'conflict' ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{link.title}</span>
                    </div>
                    <div className="text-[10px] opacity-85 truncate mt-0.5">
                      {statusLabel}
                      {bridgeName ? ` · ${bridgeName}` : ''}
                    </div>
                  </button>
                );
              })}

              {/* Truth Dossier Cards on Infinite Canvas (Only Recorded/Triggered Nodes Appear) */}
              {visibleNodes.map((node) => {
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
                        ? 'ring-2 ring-[#2b5941]'
                        : draft.status === 'error'
                        ? 'ring-2 ring-[#8c2e26]'
                        : ''
                    }`
                  : isExtended
                  ? `ext-truth-card animate-node-pop ${
                      isVerified
                        ? 'ring-2 ring-[#2b5941]'
                        : draft.status === 'error'
                        ? 'ring-2 ring-[#191714]'
                        : ''
                    }`
                  : `print-paper collage-card ${
                      isVerified
                        ? 'border-[#2b5941]! shadow-[5px_5px_0_#2b5941]!'
                        : draft.status === 'error'
                        ? 'border-[#8c2e26]! shadow-[5px_5px_0_#8c2e26]!'
                        : ''
                    }`;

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
                    className={`absolute flex flex-col ${cardShellClass} ${
                      pickerOpen || isBeingDragged ? 'z-30' : 'z-10'
                    }`}
                  >
                    {/* Subtle Archival Masking Tape Pin */}
                    {(isCore || isExtended) && (
                      <div
                        aria-hidden="true"
                        className="collage-tape absolute -top-2 left-1/2 -translate-x-1/2 w-20 h-3.5 pointer-events-none"
                      />
                    )}

                    {/* Draggable Card Header — Clearly Differentiated by Kind, Stamp cleanly inside header */}
                    <div
                      onMouseDown={(e) => handleStartDragNode(node.id, e)}
                      title="按住顶栏可在无限画布上自由拖拽此案卷"
                      className={`px-3.5 py-2.5 border-b-2 flex items-center justify-between gap-2 cursor-move select-none ${
                        isSub
                          ? 'bg-[#8f6319] text-[#fbf5e6] border-[#6b480e]'
                          : isExtended
                          ? 'vermilion-ribbon border-[#191714]'
                          : 'bg-[#191714] text-[#f1e7d2] border-[#191714]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono-num opacity-90 flex items-center gap-1.5">
                          {isSub && <CornerDownRight className="w-3 h-3 shrink-0" />}
                          {isExtended && <Sparkles className="w-3 h-3 shrink-0" />}
                          <span className="font-bold">
                            {isSub
                              ? node.spawnBadge ?? `子真相 · ${node.caseCode}`
                              : isExtended
                              ? node.spawnBadge ?? `新增延申真相 · ${node.caseCode}`
                              : `核心案卷 · ${node.caseCode}`}
                          </span>
                          <span>·</span>
                          <span className="truncate">{node.subtitle}</span>
                        </div>
                        <h3 className="text-[15px] font-bold truncate mt-0.5 tracking-tight">
                          {node.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isVerified ? (
                          <span className="border-2 border-[#f3ead8] bg-[#2b5941] text-[#f3ead8] px-2 py-0.5 text-[10px] font-bold tracking-widest animate-seal">
                            已核验
                          </span>
                        ) : (
                          <GripHorizontal className="w-4 h-4 opacity-55" />
                        )}
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                      {/* Target / Identity Slot with 1940s Woodblock Portrait */}
                      <div className="relative">
                        <div className="text-[11px] text-[#5c5345] mb-1 flex items-center justify-between gap-2">
                          <span className="font-semibold">
                            {isSub ? '附卷结论判定' : isExtended ? '延申真相定性' : '核心结论 / 嫌疑对象'}
                          </span>
                          {selectedTarget && (
                            <span className="text-[#3d362c] font-medium truncate">
                              {selectedTarget.roleTag}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          {targetPortrait?.src ? (
                            <div
                              className={`w-12 h-12 shrink-0 border-2 overflow-hidden relative bg-[#8c2e26]/15 shadow-[2px_2px_0_#191714] ${
                                isVerified ? 'border-[#2b5941]' : 'border-[#191714]'
                              }`}
                            >
                              <img
                                src={targetPortrait.src}
                                alt={targetPortrait.alt}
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
                            className={`flex-1 min-w-0 text-left px-2.5 py-2 border-2 text-sm transition-colors cursor-pointer disabled:cursor-default ${
                              isVerified
                                ? 'bg-[#e6f0e9] border-[#2b5941] text-[#1b3d2b] font-bold'
                                : selectedTarget
                                ? 'bg-[#fbf6ea] border-[#191714] text-[#191714] font-bold hover:bg-[#efe5ce]'
                                : 'bg-[#eae0cb] border-dashed border-[#7c7364] text-[#5c5345] hover:border-[#191714]'
                            }`}
                          >
                            <div className="truncate">
                              {selectedTarget ? selectedTarget.label : '点击选择结论对象...'}
                            </div>
                          </button>
                        </div>

                        {/* Searchable Target Dropdown */}
                        {pickerOpen && !isVerified && (
                          <div
                            data-scroll-inner="true"
                            className="absolute left-0 right-0 top-full mt-1 z-40 bg-[#f6f0e2] border-2 border-[#191714] shadow-[4px_4px_0_#191714] p-2"
                          >
                            <div className="relative mb-1.5">
                              <Search className="w-3.5 h-3.5 text-[#5c5345] absolute left-2 top-2" />
                              <input
                                type="text"
                                value={targetQuery}
                                onChange={(e) => setTargetQuery(e.target.value)}
                                placeholder="筛选嫌疑人或判定结论..."
                                className="w-full pl-7 pr-2 py-1 text-xs bg-[#fffdf7] border border-[#8c816f] text-[#191714] focus:outline-none focus:border-[#8c2e26]"
                                autoFocus
                              />
                            </div>
                            <div className="max-h-44 overflow-y-auto divide-y divide-[#dfd5c1]">
                              {filteredTargets.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    playClick(600);
                                    onSelectTarget(node.id, opt.id);
                                    setOpenTargetPicker(null);
                                  }}
                                  className={`w-full text-left px-2 py-1.5 text-xs hover:bg-[#e5dac2] flex items-center justify-between gap-2 cursor-pointer ${
                                    draft.targetId === opt.id
                                      ? 'bg-[#e5dac2] font-bold text-[#8c2e26]'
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

                      {/* 3 Clue Evidence Slots (Slot 2 on Core Truths STAYS EDITABLE AFTER VERIFICATION) */}
                      <div className="space-y-1.5">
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
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border text-xs transition-colors ${
                                isArmed
                                  ? 'bg-[#f8e7e4] border-[#8c2e26] ring-1 ring-[#8c2e26]'
                                  : isCrossExpansionSlot && isVerified
                                  ? 'bg-[#fbf1dc] border-2 border-dashed border-[#8f6319] text-[#4c340b]'
                                  : slotLocked
                                  ? 'bg-[#e6f0e9] border-[#8cb59b] text-[#1b3d2b]'
                                  : draggingClueId !== null
                                  ? 'bg-[#fbf4e1] border-dashed border-[#8f6319]'
                                  : clue
                                  ? 'bg-[#fbf6ea] border-[#5c5345] text-[#191714]'
                                  : 'bg-[#ebe1cd]/80 border-dashed border-[#8c816f] text-[#5c5345]'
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
                                <div className="text-[10px] leading-none mb-0.5 flex items-center justify-between gap-1">
                                  <span
                                    className={
                                      isCrossExpansionSlot && isVerified
                                        ? 'text-[#8c2e26] font-bold'
                                        : 'text-[#5c5345]'
                                    }
                                  >
                                    {node.slotLabels[slotIdx]}
                                    {isRequired ? ' *' : ''}
                                  </span>
                                  {isCrossExpansionSlot && isVerified && (
                                    <span className="text-[9px] font-mono-num text-[#8f6319] font-bold">
                                      可随时替换扩展
                                    </span>
                                  )}
                                </div>
                                <div className="truncate font-medium">
                                  {clue ? (
                                    <span className="text-[#191714]">
                                      {clue.name}{' '}
                                      <span className="text-[10px] text-[#5c5345] font-normal">
                                        · {clue.category}
                                      </span>
                                    </span>
                                  ) : isArmed ? (
                                    <span className="text-[#8c2e26] font-bold">← 请点击右侧线索填入</span>
                                  ) : isCrossExpansionSlot && isVerified ? (
                                    <span className="text-[#755013]">拖入或点击填入交叉线索以扩展图谱...</span>
                                  ) : (
                                    <span>点击指派或拖入线索...</span>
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

                      {/* Cross-Clue Expansion Hint & Spawned Node Quick-Jump Buttons */}
                      {isCore && isVerified && (
                        <div className="space-y-1">
                          {childExpansionsForCore.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {childExpansionsForCore.map((child) => (
                                <button
                                  key={child.id}
                                  type="button"
                                  onClick={() => focusTruth(child.id)}
                                  className={`px-2 py-0.5 text-[10px] font-bold border cursor-pointer inline-flex items-center gap-1 transition-colors ${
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
                                    {child.kind === 'sub' ? '已派生子真相' : '已新增延申真相'}：{child.title}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          <p className="text-[10px] leading-snug text-[#6c5a3d]">
                            {getCrossClueHintForCoreTruth(node.id as CoreTruthId)}
                          </p>
                        </div>
                      )}

                      {/* Diagnostic Feedback / Auto-Verdict Summary */}
                      {draft.feedback && (
                        <p
                          className={`text-[11px] leading-relaxed px-2 py-1.5 border ${
                            isVerified
                              ? 'bg-[#e6f0e9] border-[#8cb59b] text-[#1b3d2b]'
                              : draft.status === 'error'
                              ? 'bg-[#f8e7e4] border-[#c5827b] text-[#8c2e26] font-medium'
                              : 'bg-[#ece3cf] border-[#b7aa93] text-[#443d33]'
                          }`}
                        >
                          {draft.feedback}
                        </p>
                      )}
                    </div>

                    {/* Card Footer: Auto-Verification Status + Reopen Action */}
                    <div
                      className={`px-3.5 py-2 border-t flex items-center justify-between gap-2 ${
                        isSub
                          ? 'border-[#c5a15e] bg-[#ebdcb8]'
                          : isExtended
                          ? 'border-[#b97a72] bg-[#e9d8c4]'
                          : 'border-[#b7aa93] bg-[#e6dcc6]'
                      }`}
                    >
                      {isVerified ? (
                        <>
                          <span className="text-[11px] text-[#2b5941] font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            自动核验已锁定
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              playClick(420);
                              onReopenTruth(node.id);
                            }}
                            className="px-2.5 py-1 text-xs font-medium border border-[#191714] bg-[#f3ead8] text-[#191714] hover:bg-[#dfd3b8] cursor-pointer flex items-center gap-1"
                          >
                            <Unlock className="w-3 h-3" />
                            <span>重新勘验</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] font-mono-num text-[#5c5345]">
                            已填 {draft.clueSlots.filter((c) => c !== null).length}/2+ 线索
                          </span>
                          <span
                            className={`text-[11px] font-semibold flex items-center gap-1 ${
                              draft.status === 'error' ? 'text-[#8c2e26]' : 'text-[#5c5345]'
                            }`}
                          >
                            <Stamp className="w-3 h-3" />
                            {draft.status === 'error'
                              ? '证据不符 · 修改自动重验'
                              : '填满对象与2线索自动核验'}
                          </span>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Zoom-Independent Pointer-Following Tooltip for Hovered Connection Lines */}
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
                  : '未建立关联';

              const summary = relState.feedback
                ? relState.feedback
                : `${link.subtitle}。点击连线即可选择关系类型并指派桥梁线索。`;

              const vw = viewportRef.current?.clientWidth ?? 900;
              const clampedX = Math.max(150, Math.min(vw - 150, hoveredRelation.x));
              const placeBelow = hoveredRelation.y < 145;

              return (
                <div
                  role="tooltip"
                  style={{
                    left: clampedX,
                    top: placeBelow ? hoveredRelation.y + 18 : hoveredRelation.y - 16,
                    transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                  }}
                  className="pointer-events-none absolute z-30 w-[280px] bg-[#191714]/96 text-[#f1e7d2] border-2 border-[#8c2e26] shadow-xl px-3.5 py-2.5 text-xs space-y-1 animate-fade-slide"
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

          {/* Right Side Panel: Relationship Maintainer + Clue Archive Drawer */}
          <aside className="w-full lg:w-[370px] xl:w-[395px] shrink-0 bg-[#e8dec9] border-t-2 lg:border-t-0 lg:border-l-2 border-[#191714] flex flex-col min-h-0">
            {/* Active Relationship Maintenance Inspector */}
            {activeRelationDef && activeRelationDraft && (
              <section className="shrink-0 border-b-2 border-[#191714] bg-[#f4ecda] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono-num text-[#8c2e26] font-bold flex items-center gap-1">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>多真相联动 · 关系维护</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#191714] mt-0.5">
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

                {/* Endpoint comparison */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {[activeRelationDef.from, activeRelationDef.to].map((tid) => {
                    const tDef = TRUTH_MAP[tid];
                    const tDraft = truthDrafts[tid];
                    const target = tDef.targets.find((x) => x.id === tDraft.verifiedTargetId);
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => focusTruth(tid)}
                        className="text-left p-2 bg-[#e8dec9] border border-[#8c816f] hover:border-[#191714] cursor-pointer transition-colors"
                      >
                        <div className="text-[#5c5345] font-mono-num">{tDef.caseCode}</div>
                        <div className="font-bold text-[#191714] truncate">{tDef.title}</div>
                        <div className="mt-1 text-[11px]">
                          {tDraft.status === 'verified' && target ? (
                            <span className="text-[#2b5941] font-semibold">定论：{target.label}</span>
                          ) : (
                            <span className="text-[#8c2e26]">尚未核验定论</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Relation Type Selector */}
                <div>
                  <div className="text-[11px] text-[#4c453a] mb-1">1. 选择两案之间的逻辑关系</div>
                  <div className="grid grid-cols-2 gap-1.5">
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
                          className={`px-2 py-1.5 text-left text-xs border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#191714] text-[#f1e7d2] border-[#191714] font-bold'
                              : 'bg-[#fbf6ea] text-[#191714] border-[#8c816f] hover:bg-[#e5dac2]'
                          }`}
                          title={RELATION_TYPES[rt].desc}
                        >
                          {RELATION_TYPES[rt].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bridge Clue Drop/Click Slot */}
                <div>
                  <div className="text-[11px] text-[#4c453a] mb-1">2. 指派桥梁线索（点击下方档案库或拖入）</div>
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
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 border text-xs ${
                      armedSlot?.kind === 'relation' && armedSlot.linkId === activeRelationDef.id
                        ? 'bg-[#f8e7e4] border-[#8c2e26] ring-1 ring-[#8c2e26]'
                        : 'bg-[#fbf6ea] border-dashed border-[#7c7364]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playClick(500);
                        setArmedSlot(
                          armedSlot?.kind === 'relation' && armedSlot.linkId === activeRelationDef.id
                            ? null
                            : { kind: 'relation', linkId: activeRelationDef.id }
                        );
                      }}
                      className="flex-1 text-left cursor-pointer truncate"
                    >
                      {activeRelationDraft.bridgeClueId !== null ? (
                        <span className="font-semibold text-[#191714]">
                          桥梁线索：{CLUE_MAP[activeRelationDraft.bridgeClueId]?.name}
                        </span>
                      ) : armedSlot?.kind === 'relation' && armedSlot.linkId === activeRelationDef.id ? (
                        <span className="text-[#8c2e26] font-bold">↓ 请点击下方任意线索作为桥梁</span>
                      ) : (
                        <span className="text-[#5c5345]">点击此处并从下方选择桥梁线索...</span>
                      )}
                    </button>
                    {activeRelationDraft.bridgeClueId !== null && (
                      <button
                        type="button"
                        onClick={() => onUpdateRelation(activeRelationDef.id, { bridgeClueId: null })}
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
                    className={`text-[11px] leading-relaxed p-2 border ${
                      activeRelationDraft.status === 'consistent'
                        ? 'bg-[#e6f0e9] border-[#8cb59b] text-[#1b3d2b]'
                        : 'bg-[#f8e7e4] border-[#c5827b] text-[#8c2e26]'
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
                    校验并维护此关联
                  </button>
                  {activeRelationDraft.status === 'stale' && (
                    <span className="text-[11px] text-[#8c2e26] flex items-center gap-1 shrink-0 font-semibold">
                      <RotateCcw className="w-3 h-3" />
                      案卷已变动
                    </span>
                  )}
                </div>
              </section>
            )}

            {/* Clue Evidence Drawer Header */}
            <div className="shrink-0 p-3 border-b-2 border-[#191714] bg-[#ded3bc] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#191714] tracking-wide">线索档案库</h3>
                <span className="text-xs font-mono-num text-[#4c453a] font-bold">
                  已收录 {collectedClues.size}/{CLUES.length}
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#5c5345] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={clueSearch}
                  onChange={(e) => setClueSearch(e.target.value)}
                  placeholder="检索线索名称、证人或内容..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#fbf6ea] border border-[#5c5345] text-[#191714] focus:outline-none focus:border-[#8c2e26]"
                />
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    ['all', '全部'],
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
                    className={`flex-1 py-1 text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                      clueFilterChapter === val
                        ? 'bg-[#191714] text-[#f1e7d2] border-[#191714] font-bold'
                        : 'bg-[#f3ead8] text-[#3d362c] border-[#8c816f] hover:bg-[#e5dac2]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Clue Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
              {sortedCollectedClues.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#5c5345] leading-relaxed">
                  {collectedClues.size === 0
                    ? '尚未收集到线索。请先返回雾钟镇场景勘查物证、与人物对话，或在「装备与情报」购入情报。'
                    : '当前筛选条件下没有匹配的线索。'}
                </div>
              ) : (
                sortedCollectedClues.map((clue) => {
                  const citedIn = clueCitations[clue.id] || [];
                  return (
                    <div
                      key={clue.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/clue-id', String(clue.id));
                        setDraggingClueId(clue.id);
                      }}
                      onDragEnd={() => setDraggingClueId(null)}
                      onClick={() => handleCluePickFromDrawer(clue.id)}
                      className={`p-2.5 border-2 transition-colors ${
                        armedSlot
                          ? 'bg-[#fbf6ea] border-[#8c2e26] hover:bg-[#f8e7e4] cursor-pointer shadow-[2px_2px_0_#8c2e26]'
                          : 'bg-[#f4ecda] border-[#7c7364] hover:border-[#191714] cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-[#191714]">{clue.name}</span>
                        <span className="text-[11px] text-[#5c5345] shrink-0">
                          {clue.category} · {clue.source}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#3d362c] leading-relaxed mt-1">
                        {clue.summary}
                      </p>
                      {citedIn.length > 0 && (
                        <div className="mt-1.5 text-[10px] text-[#2b5941] font-bold">
                          已引用：{citedIn.join(' / ')}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>

        {/* Bottom Global Linkage & Expansion Status Panel */}
        <footer
          aria-label="全局联动与扩展状态面板"
          className="shrink-0 bg-[#ded3bc] border-t-2 border-[#191714] px-4 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <div className="flex items-center gap-1.5 font-bold text-[#191714] whitespace-nowrap">
              <GitBranch className="w-3.5 h-3.5 text-[#8c2e26]" />
              <span>全局联动与扩展</span>
            </div>
            <div className="flex items-center gap-2 font-mono-num text-[#3d362c] whitespace-nowrap">
              <span>
                已录核心 <strong className="text-[#191714]">{unlockedCoreNodes.length}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                已闭环 <strong className="text-[#2b5941]">{consistentLinks.length}</strong>/
                {visibleRelationLinks.length}
              </span>
              {unlockedSubNodes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#755013] font-semibold">
                    子真相 {verifiedSubCount}/{unlockedSubNodes.length}
                  </span>
                </>
              )}
              {unlockedExtendedNodes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#8c2e26] font-semibold">
                    新增真相 {verifiedExtCount}/{unlockedExtendedNodes.length}
                  </span>
                </>
              )}
              {conflictLinks.length > 0 && (
                <span className="text-[#8c2e26] font-bold">· 冲突 {conflictLinks.length}</span>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center lg:justify-end gap-x-4 gap-y-1">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-[11px] font-bold text-[#2b5941] whitespace-nowrap shrink-0">
                已达成一致：
              </span>
              {consistentLinks.length === 0 ? (
                <span className="text-[11px] text-[#5c5345]">暂无闭环关联</span>
              ) : (
                consistentLinks.map((link) => {
                  const relType = relationDrafts[link.id]?.relationType;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => focusRelation(link.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#e6f0e9] border border-[#2b5941] text-[#1b3d2b] hover:bg-[#d5e7da] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                <span className="hidden sm:inline text-[#8c816f]" aria-hidden="true">
                  |
                </span>
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <span className="text-[11px] font-bold text-[#755013] whitespace-nowrap shrink-0">
                    过期需重审：
                  </span>
                  {staleLinks.map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => focusRelation(link.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#fbf1dc] border border-[#8f6319] text-[#6d480e] hover:bg-[#f2dfba] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
  );
};
