import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  GitBranch,
  Link2,
  Lock,
  Maximize2,
  RotateCcw,
  Search,
  Stamp,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CLUE_MAP,
  RELATION_LINKS,
  RELATION_TYPES,
  TRUTH_MAP,
  TRUTH_NODES,
  type RelationDraftState,
  type RelationTypeId,
  type TruthDraftState,
  type TruthId,
} from '../data/gameData';
import { playClick } from '../utils/sound';
import { TruthEmblem } from './TruthEmblem';

interface TruthCanvasModalProps {
  open: boolean;
  onClose: () => void;
  collectedClues: Set<number>;
  unlockedTruths: Set<TruthId>;
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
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
}

type ArmedSlot =
  | { kind: 'truth'; truthId: TruthId; slotIndex: 0 | 1 | 2 }
  | { kind: 'relation'; linkId: string }
  | null;

const BOARD_W = 1420;
const BOARD_H = 920;
const CARD_W = 336;
const CARD_H = 354;

interface EdgeGeometry {
  path: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
}

function getEdgeGeometry(linkId: string): EdgeGeometry {
  const t0 = TRUTH_MAP.TRUTH_0.position;
  const t1 = TRUTH_MAP.TRUTH_1.position;
  const t2 = TRUTH_MAP.TRUTH_2.position;
  const t3 = TRUTH_MAP.TRUTH_3.position;

  switch (linkId) {
    case 'REL_0_1': {
      const x1 = t0.x + CARD_W;
      const y1 = t0.y + 150;
      const x2 = t1.x;
      const y2 = t1.y + 150;
      return {
        path: `M ${x1} ${y1} L ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: (x1 + x2) / 2,
        midY: y1,
      };
    }
    case 'REL_1_2': {
      const x1 = t1.x + CARD_W / 2;
      const y1 = t1.y + CARD_H;
      const x2 = t2.x + CARD_W / 2;
      const y2 = t2.y;
      return {
        path: `M ${x1} ${y1} L ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: x1,
        midY: (y1 + y2) / 2,
      };
    }
    case 'REL_2_3': {
      const x1 = t2.x + CARD_W;
      const y1 = t2.y + 170;
      const x2 = t3.x;
      const y2 = t3.y + 245;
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
      const x1 = t0.x + CARD_W / 2;
      const y1 = t0.y + CARD_H;
      const x2 = t2.x;
      const y2 = t2.y + 175;
      return {
        path: `M ${x1} ${y1} L ${x1} ${y2} L ${x2} ${y2}`,
        startX: x1,
        startY: y1,
        endX: x2,
        endY: y2,
        midX: (x1 + x2) / 2 - 20,
        midY: y2,
      };
    }
    case 'REL_1_3':
    default: {
      const x1 = t1.x + CARD_W;
      const y1 = t1.y + 165;
      const x2 = t3.x;
      const y2 = t3.y + 105;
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

export const TruthCanvasModal: React.FC<TruthCanvasModalProps> = ({
  open,
  onClose,
  collectedClues,
  unlockedTruths,
  truthDrafts,
  relationDrafts,
  onSelectTarget,
  onAssignClueSlot,
  onVerifyTruth,
  onReopenTruth,
  onVerifyAll,
  onUpdateRelation,
  onVerifyRelation,
  onSealFinalCase,
  allTruthsVerified,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(0.76);
  const [pan, setPan] = useState({ x: 24, y: 18 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 });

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

  // Auto-fit canvas on open
  const fitBoard = () => {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    const scale = Math.max(0.54, Math.min(0.95, Math.min((vw - 40) / BOARD_W, (vh - 40) / BOARD_H)));
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: Math.round((vw - BOARD_W * scale) / 2),
      y: Math.round((vh - BOARD_H * scale) / 2),
    });
  };

  useEffect(() => {
    if (open) {
      const timer = setTimeout(fitBoard, 30);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const focusTruth = (truthId: TruthId) => {
    const el = viewportRef.current;
    if (!el) return;
    const pos = TRUTH_MAP[truthId].position;
    const targetZoom = 0.88;
    setZoom(targetZoom);
    setPan({
      x: Math.round(el.clientWidth / 2 - (pos.x + CARD_W / 2) * targetZoom),
      y: Math.round(el.clientHeight / 2 - (pos.y + CARD_H / 2) * targetZoom),
    });
    playClick(540);
  };

  // Compute where each clue is currently cited
  const clueCitations = useMemo(() => {
    const map: Record<number, string[]> = {};
    TRUTH_NODES.forEach((t) => {
      truthDrafts[t.id].clueSlots.forEach((cid) => {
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
  }, [truthDrafts, relationDrafts]);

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
  }, [collectedClues, clueFilterChapter, clueSearch]);

  const focusRelation = (linkId: string) => {
    const el = viewportRef.current;
    const geom = getEdgeGeometry(linkId);
    if (el) {
      const targetZoom = Math.max(zoom, 0.82);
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

  const verifiedTruthCount = useMemo(
    () => Object.values(truthDrafts).filter((d) => d.status === 'verified').length,
    [truthDrafts]
  );

  const consistentLinks = useMemo(
    () => RELATION_LINKS.filter((link) => relationDrafts[link.id]?.status === 'consistent'),
    [relationDrafts]
  );

  const staleLinks = useMemo(
    () => RELATION_LINKS.filter((link) => relationDrafts[link.id]?.status === 'stale'),
    [relationDrafts]
  );

  const conflictLinks = useMemo(
    () => RELATION_LINKS.filter((link) => relationDrafts[link.id]?.status === 'conflict'),
    [relationDrafts]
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

  const handleBoardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setPan({
      x: panStart.current.px + (e.clientX - panStart.current.x),
      y: panStart.current.py + (e.clientY - panStart.current.y),
    });
  };

  const handleBoardMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-scroll-inner="true"]')) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.06 : 0.06;
    setZoom((z) => Number(Math.max(0.5, Math.min(1.3, z + delta)).toFixed(2)));
  };

  const handleCluePickFromDrawer = (clueId: number) => {
    if (!armedSlot) {
      playClick(380);
      return;
    }
    if (armedSlot.kind === 'truth') {
      const draft = truthDrafts[armedSlot.truthId];
      if (draft.status === 'verified') return;
      onAssignClueSlot(armedSlot.truthId, armedSlot.slotIndex, clueId);
      // Advance armed slot to next empty slot on same truth if available
      const nextEmpty = ([0, 1, 2] as const).find(
        (idx) => idx !== armedSlot.slotIndex && draft.clueSlots[idx] === null
      );
      if (nextEmpty !== undefined && armedSlot.slotIndex < 1) {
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
    ? RELATION_LINKS.find((l) => l.id === activeRelationId) || null
    : null;
  const activeRelationDraft = activeRelationId ? relationDrafts[activeRelationId] : null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#181713]/85 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟真相图谱画布"
    >
      <div className="w-full h-full max-w-[1600px] max-h-[960px] bg-[#e9e2d3] border-2 border-[#312e28] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <header className="shrink-0 bg-[#dfd7c6] border-b border-[#8c8374] px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#24221d] whitespace-nowrap shrink-0">
              雾钟真相图谱
            </h2>
            <div className="hidden md:flex items-center gap-2 text-xs text-[#5d564b] font-mono-num whitespace-nowrap">
              <span>已核验真相 {verifiedTruthCount}/4</span>
              <span aria-hidden="true">·</span>
              <span>稳固联动 {consistentRelationCount}/{RELATION_LINKS.length}</span>
              {staleOrConflictRelationCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7a2e29] font-semibold">
                    待维护关联 {staleOrConflictRelationCount}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Quick Jump & Zoom Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-1 pr-2 border-r border-[#a59b89]">
              {TRUTH_NODES.map((node, idx) => {
                const unlocked = unlockedTruths.has(node.id);
                const verified = truthDrafts[node.id].status === 'verified';
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => focusTruth(node.id)}
                    className={`px-2 py-1 text-xs font-mono-num border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      verified
                        ? 'bg-[#2b5941] text-[#f3ede0] border-[#2b5941]'
                        : unlocked
                        ? 'bg-[#f3ede0] text-[#24221d] border-[#8c8374] hover:bg-[#d8cfbe]'
                        : 'bg-[#d8cfbe] text-[#686257] border-[#a59b89]'
                    }`}
                    title={`定位到 ${node.caseCode}：${node.title}`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center border border-[#8c8374] bg-[#f3ede0]">
              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.max(0.5, z - 0.1).toFixed(2)))}
                className="p-1.5 text-[#24221d] hover:bg-[#ded6c6] cursor-pointer"
                aria-label="缩小画布"
                title="缩小"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono-num text-[#4c473e] select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.min(1.3, z + 0.1).toFixed(2)))}
                className="p-1.5 text-[#24221d] hover:bg-[#ded6c6] cursor-pointer"
                aria-label="放大画布"
                title="放大"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={fitBoard}
                className="p-1.5 border-l border-[#bfb5a3] text-[#24221d] hover:bg-[#ded6c6] cursor-pointer"
                aria-label="重置视角并适配全图"
                title="全图适配"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onVerifyAll}
              className="px-3 py-1.5 text-xs font-medium bg-[#f3ede0] border border-[#5d564b] text-[#24221d] hover:bg-[#d6cbb7] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <Stamp className="w-3.5 h-3.5 text-[#7a2e29]" />
              <span>核验全部</span>
            </button>

            {allTruthsVerified && (
              <button
                type="button"
                onClick={onSealFinalCase}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#7a2e29] text-[#f5efe2] border border-[#521d1a] hover:bg-[#61231f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                封存终局档案
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium bg-[#24221d] text-[#f3ede0] hover:bg-[#3a362e] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
            >
              <span>返回场景</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Main Split Workspace: Interactive Deduction Tree Board + Right Clue/Relation Drawer */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Center Pannable & Zoomable Truth Tree Canvas */}
          <div
            ref={viewportRef}
            onMouseDown={handleBoardMouseDown}
            onMouseMove={handleBoardMouseMove}
            onMouseUp={handleBoardMouseUp}
            onMouseLeave={handleBoardMouseUp}
            onWheel={handleWheel}
            className={`relative flex-1 min-h-[360px] board-grid overflow-hidden select-none ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Subtle usage guide bar at top-left of board */}
            <div className="absolute top-3 left-3 z-20 bg-[#f3ede0]/95 border border-[#8c8374] px-3 py-1.5 text-xs text-[#4c473e] pointer-events-none max-w-lg">
              {armedSlot ? (
                <span className="text-[#7a2e29] font-semibold">
                  正在指派线索：请点击右侧「线索档案库」中的任意线索填入高亮槽位（或按 Esc 取消）
                </span>
              ) : (
                <span>
                  拖动画布平移 · 滚轮缩放 · 点击/拖拽右侧线索填入案卷 · 点击连线节点维护多真相联动关系
                </span>
              )}
            </div>

            {/* Compact Line Legend at bottom-left of board */}
            <div className="absolute bottom-3 left-3 z-20 bg-[#f3ede0]/95 border border-[#8c8374] px-3 py-1.5 text-[11px] text-[#4c473e] pointer-events-none flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 h-0.5 bg-[#2b5941]" />
                <span>已稳固</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 border-t-2 border-dashed border-[#9a6b1f]" />
                <span>过期需重审</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 border-t-2 border-dashed border-[#7a2e29]" />
                <span>逻辑冲突</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 border-t-2 border-dashed border-[#8c8374]" />
                <span>未建立</span>
              </span>
            </div>

            {/* Transformed Virtual Tree Plane */}
            <div
              style={{
                width: BOARD_W,
                height: BOARD_H,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
              className="relative will-change-transform"
            >
              {/* SVG Layer: Dynamic State-Driven Cross-Truth Connection Lines */}
              <svg
                width={BOARD_W}
                height={BOARD_H}
                className="absolute inset-0 pointer-events-none overflow-visible"
                role="img"
                aria-label="真相节点关联连线层"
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
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#9a6b1f" />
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
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#7a2e29" />
                  </marker>
                </defs>

                {RELATION_LINKS.map((link) => {
                  const geom = getEdgeGeometry(link.id);
                  const relState = relationDrafts[link.id];
                  const unlocked = unlockedTruths.has(link.from) && unlockedTruths.has(link.to);
                  const isSelected = activeRelationId === link.id;
                  const isHovered = hoveredRelation?.id === link.id;
                  const emphasized = isSelected || isHovered;
                  const isConsistent = unlocked && relState.status === 'consistent';

                  let stroke = '#8c8374';
                  let strokeDasharray: string | undefined = '6 6';
                  let strokeWidth = emphasized ? 3.4 : 2.2;
                  let markerEnd = 'url(#arrow-unlinked)';
                  let animClass = '';

                  if (!unlocked) {
                    stroke = '#bfb6a6';
                    strokeDasharray = '4 8';
                    strokeWidth = 1.6;
                  } else if (relState.status === 'consistent') {
                    stroke = '#2b5941';
                    strokeDasharray = undefined;
                    strokeWidth = emphasized ? 4.4 : 3.4;
                    markerEnd = 'url(#arrow-consistent)';
                  } else if (relState.status === 'stale') {
                    stroke = '#9a6b1f';
                    strokeDasharray = '9 5';
                    strokeWidth = emphasized ? 4 : 3;
                    markerEnd = 'url(#arrow-stale)';
                    animClass = 'edge-flow-stale';
                  } else if (relState.status === 'conflict') {
                    stroke = '#7a2e29';
                    strokeDasharray = '7 4';
                    strokeWidth = emphasized ? 4.2 : 3.2;
                    markerEnd = 'url(#arrow-conflict)';
                    animClass = 'edge-flow-conflict';
                  } else if (emphasized) {
                    stroke = '#24221d';
                    strokeWidth = 3.2;
                  }

                  const nativeTitle = `${link.title}：${relState.feedback || link.subtitle}`;

                  return (
                    <g key={link.id}>
                      <title>{nativeTitle}</title>

                      {/* Soft luminous ribbon under verified consistent connections */}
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

                      {/* Base Dynamic Connection Path */}
                      <path
                        d={geom.path}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeDasharray={strokeDasharray}
                        strokeLinecap="round"
                        markerEnd={unlocked ? markerEnd : undefined}
                        className={`transition-colors duration-150 ${animClass}`}
                      />

                      {/* Flowing light stream + path-gliding beads when status === 'consistent' */}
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
                          <circle r={emphasized ? 3.5 : 2.8} fill="#98dbb5" opacity="0.9">
                            <animateMotion dur="2.6s" begin="1.3s" repeatCount="indefinite" path={geom.path} />
                          </circle>
                        </>
                      )}

                      {/* Start & End Anchor Pins */}
                      {unlocked && (
                        <>
                          <circle
                            cx={geom.startX}
                            cy={geom.startY}
                            r={emphasized ? 5 : 4}
                            fill="#f3ede0"
                            stroke={stroke}
                            strokeWidth="2"
                          />
                          <circle
                            cx={geom.endX}
                            cy={geom.endY}
                            r={emphasized ? 4.5 : 3.5}
                            fill={stroke}
                          />
                        </>
                      )}

                      {/* Wide Invisible Interactive Stroke Hit-Target for Hover Tooltip & Click */}
                      <path
                        data-interactive="true"
                        d={geom.path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={22}
                        style={{ pointerEvents: 'stroke' }}
                        className={unlocked ? 'cursor-pointer' : 'cursor-default'}
                        onMouseEnter={(e) => updateRelationHover(link.id, e)}
                        onMouseMove={(e) => updateRelationHover(link.id, e)}
                        onMouseLeave={() =>
                          setHoveredRelation((prev) => (prev?.id === link.id ? null : prev))
                        }
                        onClick={() => {
                          if (!unlocked) return;
                          playClick(580);
                          setActiveRelationId(link.id);
                          setOpenTargetPicker(null);
                        }}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Interactive Relationship Connector Nodes on the Branches */}
              {RELATION_LINKS.map((link) => {
                const geom = getEdgeGeometry(link.id);
                const unlocked = unlockedTruths.has(link.from) && unlockedTruths.has(link.to);
                const relState = relationDrafts[link.id];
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
                    disabled={!unlocked}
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
                    className={`absolute z-10 px-2.5 py-1.5 border text-left transition-transform cursor-pointer disabled:cursor-not-allowed ${
                      !unlocked
                        ? 'bg-[#e3dccd]/85 border-[#b8af9e] text-[#857d6e] opacity-75'
                        : relState.status === 'consistent'
                        ? 'bg-[#edf3ee] border-[#2b5941] text-[#1f4431] shadow-[2px_2px_0_rgba(43,89,65,0.28)] hover:scale-105'
                        : relState.status === 'stale'
                        ? 'bg-[#fbf4e4] border-[#9a6b1f] text-[#7a5314] shadow-[2px_2px_0_rgba(154,107,31,0.28)] hover:scale-105'
                        : relState.status === 'conflict'
                        ? 'bg-[#f8ecea] border-[#7a2e29] text-[#7a2e29] shadow-[2px_2px_0_rgba(122,46,41,0.3)] hover:scale-105'
                        : 'bg-[#f3ede0] border-[#5d564b] text-[#24221d] shadow-[2px_2px_0_rgba(93,86,75,0.28)] hover:scale-105'
                    } ${isSelected ? 'ring-2 ring-[#24221d] ring-offset-1 ring-offset-[#ded6c6]' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap">
                      {relState.status === 'consistent' ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : relState.status === 'stale' ? (
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      ) : relState.status === 'conflict' ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{link.title}</span>
                    </div>
                    <div className="text-[10px] opacity-85 whitespace-nowrap mt-0.5 flex items-center gap-1">
                      <span>{unlocked ? statusLabel : '双方案卷解锁后开启'}</span>
                      {unlocked && bridgeName && (
                        <>
                          <span>·</span>
                          <span className="font-semibold">{bridgeName}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}

              {/* 4 Truth Dossier Cards (Roottrees Family Member Equivalent) */}
              {TRUTH_NODES.map((node) => {
                const unlocked = unlockedTruths.has(node.id);
                const draft = truthDrafts[node.id];
                const isVerified = draft.status === 'verified';
                const selectedTarget = node.targets.find((t) => t.id === draft.targetId) || null;
                const pickerOpen = openTargetPicker === node.id;

                if (!unlocked) {
                  return (
                    <article
                      key={node.id}
                      data-interactive="true"
                      style={{
                        left: node.position.x,
                        top: node.position.y,
                        width: CARD_W,
                        minHeight: CARD_H,
                      }}
                      className="absolute bg-[#dcd4c4]/90 border-2 border-dashed border-[#968d7d] p-5 flex flex-col items-center justify-center text-center text-[#686257]"
                    >
                      <Lock className="w-7 h-7 mb-3 text-[#7c7466]" />
                      <div className="text-xs font-mono-num tracking-wider text-[#686257]">
                        {node.caseCode}
                      </div>
                      <h3 className="text-base font-bold text-[#4c473e] mt-1">{node.title}</h3>
                      <p className="text-xs mt-2 leading-relaxed max-w-[230px]">
                        档案尚未触发。请继续在雾钟镇探索当前章节并推进剧情以解锁此真相节点。
                      </p>
                    </article>
                  );
                }

                const filteredTargets = node.targets.filter((t) => {
                  if (!targetQuery.trim()) return true;
                  const q = targetQuery.trim().toLowerCase();
                  return (
                    t.label.toLowerCase().includes(q) ||
                    t.roleTag.toLowerCase().includes(q)
                  );
                });

                return (
                  <article
                    key={node.id}
                    data-interactive="true"
                    style={{
                      left: node.position.x,
                      top: node.position.y,
                      width: CARD_W,
                      minHeight: CARD_H,
                    }}
                    className={`absolute bg-[#f3ede0] border-2 transition-shadow flex flex-col ${
                      isVerified
                        ? 'border-[#2b5941] shadow-[5px_5px_0_rgba(43,89,65,0.22)]'
                        : draft.status === 'error'
                        ? 'border-[#7a2e29] shadow-[5px_5px_0_rgba(122,46,41,0.22)]'
                        : 'border-[#38352f] shadow-[5px_5px_0_rgba(56,53,47,0.22)]'
                    }`}
                  >
                    {/* Archival Wax Seal Overlay when Verified */}
                    {isVerified && (
                      <div
                        className="pointer-events-none absolute top-3 right-3 z-20 border-2 border-[#7a2e29] text-[#7a2e29] bg-[#f3ede0]/90 px-2 py-0.5 text-[11px] font-bold tracking-widest animate-seal"
                        aria-label="档案已归档"
                      >
                        已归档
                      </div>
                    )}

                    {/* Card Header */}
                    <div
                      className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${
                        isVerified
                          ? 'bg-[#e6efe8] border-[#b4cab9]'
                          : 'bg-[#e5ddc9] border-[#b7ad9b]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono-num text-[#686257] flex items-center gap-1.5">
                          <span>{node.caseCode}</span>
                          <span>·</span>
                          <span>{node.subtitle}</span>
                        </div>
                        <h3 className="text-[15px] font-bold text-[#24221d] truncate mt-0.5">
                          {node.title}
                        </h3>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                      {/* Target / Identity Slot (Roottrees Portrait + Name Field) */}
                      <div className="relative">
                        <div className="text-[11px] text-[#686257] mb-1 flex items-center justify-between">
                          <span>核心结论 / 嫌疑对象</span>
                          {selectedTarget && (
                            <span className="text-[#4c473e]">{selectedTarget.roleTag}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <TruthEmblem emblem={selectedTarget?.emblem} verified={isVerified} />
                          <button
                            type="button"
                            disabled={isVerified}
                            onClick={() => {
                              playClick(520);
                              setTargetQuery('');
                              setOpenTargetPicker(pickerOpen ? null : node.id);
                            }}
                            className={`flex-1 min-w-0 text-left px-2.5 py-2 border text-sm transition-colors cursor-pointer disabled:cursor-default ${
                              isVerified
                                ? 'bg-[#edf3ee] border-[#96b8a2] text-[#1f4431] font-semibold'
                                : selectedTarget
                                ? 'bg-[#faf6ed] border-[#615a4f] text-[#24221d] font-semibold hover:bg-[#efe7d6]'
                                : 'bg-[#ebe3d3] border-dashed border-[#8c8374] text-[#686257] hover:border-[#24221d]'
                            }`}
                          >
                            <div className="truncate">
                              {selectedTarget ? selectedTarget.label : '点击选择或检索结论对象...'}
                            </div>
                          </button>
                        </div>

                        {/* Searchable Target Dropdown */}
                        {pickerOpen && !isVerified && (
                          <div
                            data-scroll-inner="true"
                            className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#f6f1e6] border-2 border-[#312e28] shadow-xl p-2"
                          >
                            <div className="relative mb-1.5">
                              <Search className="w-3.5 h-3.5 text-[#686257] absolute left-2 top-2" />
                              <input
                                type="text"
                                value={targetQuery}
                                onChange={(e) => setTargetQuery(e.target.value)}
                                placeholder="筛选嫌疑人或路线..."
                                className="w-full pl-7 pr-2 py-1 text-xs bg-[#fffdf8] border border-[#a59b89] text-[#24221d] focus:outline-none focus:border-[#7a2e29]"
                                autoFocus
                              />
                            </div>
                            <div className="max-h-44 overflow-y-auto divide-y divide-[#dfd7c7]">
                              {filteredTargets.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    playClick(600);
                                    onSelectTarget(node.id, opt.id);
                                    setOpenTargetPicker(null);
                                  }}
                                  className={`w-full text-left px-2 py-1.5 text-xs hover:bg-[#e5dcc9] flex items-center justify-between gap-2 cursor-pointer ${
                                    draft.targetId === opt.id ? 'bg-[#e5dcc9] font-bold text-[#7a2e29]' : 'text-[#24221d]'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  <span className="text-[11px] text-[#686257]">{opt.roleTag}</span>
                                </button>
                              ))}
                              {filteredTargets.length === 0 && (
                                <div className="py-2 text-center text-xs text-[#686257]">无匹配项</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 3 Clue Evidence Slots */}
                      <div className="space-y-1.5">
                        {([0, 1, 2] as const).map((slotIdx) => {
                          const assignedId = draft.clueSlots[slotIdx];
                          const clue = assignedId !== null ? CLUE_MAP[assignedId] : null;
                          const isArmed =
                            armedSlot?.kind === 'truth' &&
                            armedSlot.truthId === node.id &&
                            armedSlot.slotIndex === slotIdx;
                          const isRequired = slotIdx < 2;

                          return (
                            <div
                              key={slotIdx}
                              onDragOver={(e) => {
                                if (!isVerified) e.preventDefault();
                              }}
                              onDrop={(e) => {
                                if (isVerified) return;
                                e.preventDefault();
                                const cid = Number(e.dataTransfer.getData('text/clue-id'));
                                if (!Number.isNaN(cid) && collectedClues.has(cid)) {
                                  onAssignClueSlot(node.id, slotIdx, cid);
                                  setDraggingClueId(null);
                                  setArmedSlot(null);
                                }
                              }}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border text-xs transition-colors ${
                                isVerified
                                  ? 'bg-[#edf3ee] border-[#b4cab9] text-[#1f4431]'
                                  : isArmed
                                  ? 'bg-[#f8ecea] border-[#7a2e29] ring-1 ring-[#7a2e29]'
                                  : draggingClueId !== null
                                  ? 'bg-[#f9f4e7] border-dashed border-[#9a773c]'
                                  : clue
                                  ? 'bg-[#faf6ed] border-[#8c8374] text-[#24221d]'
                                  : 'bg-[#ebe3d3]/75 border-dashed border-[#a59b89] text-[#686257]'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={isVerified}
                                onClick={() => {
                                  playClick(500);
                                  setOpenTargetPicker(null);
                                  setArmedSlot(
                                    isArmed ? null : { kind: 'truth', truthId: node.id, slotIndex: slotIdx }
                                  );
                                }}
                                className="flex-1 min-w-0 text-left cursor-pointer disabled:cursor-default"
                              >
                                <div className="text-[10px] text-[#686257] leading-none mb-0.5">
                                  {node.slotLabels[slotIdx]}
                                  {isRequired ? ' *' : ''}
                                </div>
                                <div className="truncate font-medium">
                                  {clue ? (
                                    <span className="text-[#24221d]">
                                      {clue.name}{' '}
                                      <span className="text-[10px] text-[#686257] font-normal">
                                        · {clue.category}
                                      </span>
                                    </span>
                                  ) : isArmed ? (
                                    <span className="text-[#7a2e29]">← 请点击右侧线索填入</span>
                                  ) : (
                                    <span>点击指派或拖入线索...</span>
                                  )}
                                </div>
                              </button>
                              {clue && !isVerified && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick(380);
                                    onAssignClueSlot(node.id, slotIdx, null);
                                  }}
                                  className="p-0.5 text-[#686257] hover:text-[#7a2e29] cursor-pointer"
                                  aria-label={`移除线索 ${clue.name}`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Diagnostic Feedback / Verdict Summary */}
                      {draft.feedback && (
                        <p
                          className={`text-[11px] leading-relaxed px-2 py-1.5 border ${
                            isVerified
                              ? 'bg-[#edf3ee] border-[#b4cab9] text-[#1f4431]'
                              : draft.status === 'error'
                              ? 'bg-[#f8ecea] border-[#d3a7a2] text-[#7a2e29]'
                              : 'bg-[#ece5d7] border-[#c4baa7] text-[#4c473e]'
                          }`}
                        >
                          {draft.feedback}
                        </p>
                      )}
                    </div>

                    {/* Card Footer Action */}
                    <div className="px-3.5 py-2.5 border-t border-[#c9bfa9] bg-[#ebe4d5] flex items-center justify-between gap-2">
                      {isVerified ? (
                        <>
                          <span className="text-[11px] text-[#2b5941] font-semibold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            结论已锁定
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              playClick(420);
                              onReopenTruth(node.id);
                            }}
                            className="px-2.5 py-1 text-xs border border-[#686257] bg-[#f3ede0] text-[#24221d] hover:bg-[#ded6c6] cursor-pointer flex items-center gap-1"
                          >
                            <Unlock className="w-3 h-3" />
                            <span>重新勘验</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] text-[#686257]">
                            已填 {draft.clueSlots.filter((c) => c !== null).length}/2+ 线索
                          </span>
                          <button
                            type="button"
                            onClick={() => onVerifyTruth(node.id)}
                            className="px-3 py-1 text-xs font-semibold bg-[#24221d] text-[#f3ede0] hover:bg-[#7a2e29] transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <Stamp className="w-3 h-3" />
                            <span>核验档案</span>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Zoom-Independent Pointer-Following Tooltip for Hovered Connection Lines */}
            {hoveredRelation && (() => {
              const link = RELATION_LINKS.find((l) => l.id === hoveredRelation.id);
              if (!link) return null;
              const relState = relationDrafts[link.id];
              const unlocked = unlockedTruths.has(link.from) && unlockedTruths.has(link.to);
              const fromDef = TRUTH_MAP[link.from];
              const toDef = TRUTH_MAP[link.to];
              const bridgeName =
                relState.bridgeClueId !== null ? CLUE_MAP[relState.bridgeClueId]?.name : null;

              const statusLabel = !unlocked
                ? '尚未解锁'
                : relState.status === 'consistent' && relState.relationType
                ? `${RELATION_TYPES[relState.relationType].short} · 已稳固`
                : relState.status === 'stale'
                ? '关联过期 · 需重审'
                : relState.status === 'conflict'
                ? '逻辑冲突 · 待修正'
                : '未建立关联';

              const summary = !unlocked
                ? `解锁「${fromDef.caseCode}」与「${toDef.caseCode}」后可建立此关联。`
                : relState.feedback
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
                  className="pointer-events-none absolute z-30 w-[280px] bg-[#24221d]/95 text-[#f3ede0] border border-[#8c8374] shadow-xl px-3.5 py-2.5 text-xs space-y-1 animate-fade-slide"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#c7bdac] font-mono-num">
                    <span>
                      {fromDef.caseCode} ↔ {toDef.caseCode}
                    </span>
                    <span
                      className={
                        !unlocked
                          ? 'text-[#a39886]'
                          : relState.status === 'consistent'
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

          {/* Right Side Panel: Relationship Maintainer (when a link is selected) + Clue Archive Drawer */}
          <aside className="w-full lg:w-[370px] xl:w-[395px] shrink-0 bg-[#ebe4d6] border-t lg:border-t-0 lg:border-l border-[#8c8374] flex flex-col min-h-0">
            {/* Active Relationship Maintenance Inspector */}
            {activeRelationDef && activeRelationDraft && (
              <section className="shrink-0 border-b-2 border-[#38352f] bg-[#f5efe2] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono-num text-[#7a2e29] flex items-center gap-1">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>多真相联动 · 关系维护</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#24221d] mt-0.5">
                      {activeRelationDef.title}
                    </h3>
                    <p className="text-[11px] text-[#686257]">{activeRelationDef.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRelationId(null)}
                    className="p-1 text-[#686257] hover:text-[#24221d] cursor-pointer"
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
                      <div key={tid} className="p-2 bg-[#ebe4d5] border border-[#bdb3a1]">
                        <div className="text-[#686257] font-mono-num">{tDef.caseCode}</div>
                        <div className="font-bold text-[#24221d] truncate">{tDef.title}</div>
                        <div className="mt-1 text-[11px]">
                          {tDraft.status === 'verified' && target ? (
                            <span className="text-[#2b5941] font-semibold">定论：{target.label}</span>
                          ) : (
                            <span className="text-[#7a2e29]">尚未核验定论</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Relation Type Selector */}
                <div>
                  <div className="text-[11px] text-[#5d564b] mb-1">1. 选择两案之间的逻辑关系</div>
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
                              ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d] font-semibold'
                              : 'bg-[#f9f5eb] text-[#24221d] border-[#a59b89] hover:bg-[#e5dcc9]'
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
                  <div className="text-[11px] text-[#5d564b] mb-1">2. 指派桥梁线索（点击下方档案库或拖入）</div>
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
                        ? 'bg-[#f8ecea] border-[#7a2e29] ring-1 ring-[#7a2e29]'
                        : 'bg-[#faf6ed] border-dashed border-[#7a7263]'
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
                        <span className="font-semibold text-[#24221d]">
                          桥梁线索：{CLUE_MAP[activeRelationDraft.bridgeClueId]?.name}
                        </span>
                      ) : armedSlot?.kind === 'relation' && armedSlot.linkId === activeRelationDef.id ? (
                        <span className="text-[#7a2e29] font-semibold">↓ 请点击下方任意线索作为桥梁</span>
                      ) : (
                        <span className="text-[#686257]">点击此处并从下方选择桥梁线索...</span>
                      )}
                    </button>
                    {activeRelationDraft.bridgeClueId !== null && (
                      <button
                        type="button"
                        onClick={() => onUpdateRelation(activeRelationDef.id, { bridgeClueId: null })}
                        className="text-[#686257] hover:text-[#7a2e29] cursor-pointer"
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
                        ? 'bg-[#edf3ee] border-[#96b8a2] text-[#1f4431]'
                        : 'bg-[#f8ecea] border-[#d3a7a2] text-[#7a2e29]'
                    }`}
                  >
                    {activeRelationDraft.feedback}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onVerifyRelation(activeRelationDef.id)}
                    className="flex-1 py-1.5 px-3 text-xs font-semibold bg-[#7a2e29] text-[#f3ede0] hover:bg-[#61231f] transition-colors cursor-pointer"
                  >
                    校验并维护此关联
                  </button>
                  {activeRelationDraft.status === 'stale' && (
                    <span className="text-[11px] text-[#7a2e29] flex items-center gap-1 shrink-0">
                      <RotateCcw className="w-3 h-3" />
                      案卷已变动
                    </span>
                  )}
                </div>
              </section>
            )}

            {/* Clue Evidence Drawer Header */}
            <div className="shrink-0 p-3 border-b border-[#b7ad9b] bg-[#e2dac9] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#24221d]">
                  线索档案库
                </h3>
                <span className="text-xs font-mono-num text-[#5d564b]">
                  已收录 {collectedClues.size}/35
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#686257] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={clueSearch}
                  onChange={(e) => setClueSearch(e.target.value)}
                  placeholder="检索线索名称、证人或内容..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#faf6ed] border border-[#9e9482] text-[#24221d] focus:outline-none focus:border-[#7a2e29]"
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
                        ? 'bg-[#24221d] text-[#f3ede0] border-[#24221d] font-medium'
                        : 'bg-[#f3ede0] text-[#4c473e] border-[#b7ad9b] hover:bg-[#ded6c6]'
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
                <div className="py-10 text-center text-xs text-[#686257] leading-relaxed">
                  {collectedClues.size === 0
                    ? '尚未收集到线索。请先返回雾钟镇场景勘查物证、与人物对话，或在「线索商店」购入情报。'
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
                      className={`p-2.5 border transition-colors ${
                        armedSlot
                          ? 'bg-[#faf6ed] border-[#7a2e29]/70 hover:bg-[#f8ecea] cursor-pointer'
                          : 'bg-[#f5efe2] border-[#b7ad9b] hover:border-[#4c473e] cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-[#24221d]">{clue.name}</span>
                        <span className="text-[11px] text-[#686257] shrink-0">
                          {clue.category} · {clue.source}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4c473e] leading-relaxed mt-1">
                        {clue.summary}
                      </p>
                      {citedIn.length > 0 && (
                        <div className="mt-1.5 text-[10px] text-[#2b5941] font-medium">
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

        {/* Bottom Global Linkage Status Panel */}
        <footer
          aria-label="全局联动状态面板"
          className="shrink-0 bg-[#dfd7c6] border-t border-[#8c8374] px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs"
        >
          {/* Closed-Loop Total & Progress */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 font-bold text-[#24221d] whitespace-nowrap">
              <GitBranch className="w-3.5 h-3.5 text-[#7a2e29]" />
              <span>全局联动状态</span>
            </div>
            <div className="flex items-center gap-2 font-mono-num text-[#4c473e] whitespace-nowrap">
              <span>
                已闭环 <strong className="text-[#2b5941]">{consistentLinks.length}</strong>/
                {RELATION_LINKS.length}
              </span>
              <div className="w-20 h-1.5 bg-[#c5bca9] overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-[#2b5941] transition-all duration-200"
                  style={{
                    width: `${Math.round((consistentLinks.length / RELATION_LINKS.length) * 100)}%`,
                  }}
                />
              </div>
              {conflictLinks.length > 0 && (
                <span className="text-[#7a2e29] font-semibold">· 冲突 {conflictLinks.length}</span>
              )}
            </div>
          </div>

          {/* Live Consistent & Stale Lists */}
          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center lg:justify-end gap-x-5 gap-y-1.5">
            {/* Consistent Links List */}
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-[11px] font-semibold text-[#2b5941] whitespace-nowrap shrink-0">
                已达成一致：
              </span>
              {consistentLinks.length === 0 ? (
                <span className="text-[11px] text-[#686257]">暂无闭环关联</span>
              ) : (
                consistentLinks.map((link) => {
                  const relType = relationDrafts[link.id]?.relationType;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => focusRelation(link.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#edf3ee] border border-[#2b5941]/70 text-[#1f4431] hover:bg-[#dce9df] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title={`定位并查看「${link.title}」`}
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

            <span className="hidden sm:inline text-[#a59b89]" aria-hidden="true">
              |
            </span>

            {/* Stale Links List */}
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-[11px] font-semibold text-[#8c5e17] whitespace-nowrap shrink-0">
                过期需重审：
              </span>
              {staleLinks.length === 0 ? (
                <span className="text-[11px] text-[#686257]">无过期关联</span>
              ) : (
                staleLinks.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => focusRelation(link.id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#fbf4e4] border border-[#9a6b1f] text-[#7a5314] hover:bg-[#f4e5c3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={`案卷已改动，点击重新校验「${link.title}」`}
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>{link.title}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
