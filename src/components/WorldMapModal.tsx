import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Lock,
  Minus,
  Navigation,
  Plus,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import {
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgPhaseIcon,
  CrpgRosterIcon,
} from './CrpgIcons';
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DOSSIERS,
  MAP_ORDER,
  type MapId,
} from '../data/crpgWorld';
import {
  SCHEDULED_NPC_META,
  formatNocturnalClock,
  resolveEntityScheduleSlot,
  type TimePhaseId,
} from '../engine/clockSchedule';
import {
  CITY_QUARTERS,
  CITY_TRAM_STATIONS,
  UNIFIED_GRID_SIZE,
  UNIFIED_WORLD_BLUEPRINT,
  computeTramTravelMinutes,
  type CityQuarterDef,
  type CityTramStation,
} from '../engine/districtMaps';
import type { GridPoint } from '../engine/pathfinding';

interface WorldMapModalProps {
  open: boolean;
  currentMap: MapId;
  unlockedMaps: Set<MapId>;
  unlockedTruths?: Set<string>;
  playerPos?: GridPoint;
  day: number;
  minutes: number;
  timePhase: TimePhaseId;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  verifiedTargetIds: Set<string>;
  completedBranchKeys: Set<string>;
  onTravelToMap: (mapId: MapId) => void;
  onTramTravel?: (station: CityTramStation, travelMinutes: number) => void;
  onClose: () => void;
}

const CORE_DISTRICT_META: Record<MapId, { code: string; unlockHint: string }> = {
  yard: {
    code: '核心一区',
    unlockHint: '初始调查街区',
  },
  cellar: {
    code: '核心二区',
    unlockHint: '勘查旧院路沿「损毁的脚踏车」后解锁',
  },
  park: {
    code: '核心三区',
    unlockHint: '在地库交谈或检视黑白电视机触发案卷 02 后解锁',
  },
  harbor: {
    code: '核心四区',
    unlockHint: '破解钟楼公园「下水道检修闸」或经暗渠通行后解锁',
  },
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  currentMap,
  unlockedMaps,
  unlockedTruths,
  playerPos,
  day,
  minutes,
  timePhase,
  collectedDossiers,
  extractedPassages,
  verifiedTargetIds,
  completedBranchKeys,
  onTravelToMap,
  onTramTravel,
  onClose,
}) => {
  const [selectedQuarterId, setSelectedQuarterId] = useState<string>(`core_${currentMap}`);
  const [selectedTramId, setSelectedTramId] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState(1.25);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const livePlayerPos = playerPos ?? UNIFIED_WORLD_BLUEPRINT.entityPositions['ent_yard_dossier'] ?? { x: 225, y: 225 };
  const activeTruths = useMemo(() => unlockedTruths ?? new Set<string>(), [unlockedTruths]);
  const clockInfo = useMemo(() => formatNocturnalClock(day, minutes), [day, minutes]);

  // Reset selection & gently center on player whenever the map opens
  useEffect(() => {
    if (!open) return;
    setSelectedQuarterId(`core_${currentMap}`);
    setSelectedTramId(null);
    setMapZoom(1.35);
    setPan({ x: 0, y: 0 });
  }, [open, currentMap]);

  // Paint the baked 500x500 cartography canvas onto the modal canvas once on open
  useEffect(() => {
    if (!open) return;
    const target = canvasRef.current;
    if (!target) return;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const baked = UNIFIED_WORLD_BLUEPRINT.getMinimapCanvas();
    if (!baked) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(baked, 0, 0, UNIFIED_GRID_SIZE, UNIFIED_GRID_SIZE);
  }, [open]);

  const npcsByDistrict = useMemo(() => {
    const grouped: Record<
      MapId,
      Array<{ entityId: string; npcName: string; note: string; isVisiting: boolean }>
    > = {
      yard: [],
      cellar: [],
      park: [],
      harbor: [],
    };
    for (const meta of SCHEDULED_NPC_META) {
      const slot = resolveEntityScheduleSlot(
        meta.entityId,
        meta.homeMap,
        timePhase,
        unlockedMaps
      );
      grouped[slot.activeMap].push({
        entityId: meta.entityId,
        npcName: meta.npcName,
        note: slot.statusNote ?? meta.scheduleHint,
        isVisiting: slot.isVisiting,
      });
    }
    return grouped;
  }, [timePhase, unlockedMaps]);

  const districtStats = useMemo(() => {
    const stats: Record<
      MapId,
      { unreadDossiers: number; activeQuests: typeof BRANCH_QUESTS }
    > = {
      yard: { unreadDossiers: 0, activeQuests: [] },
      cellar: { unreadDossiers: 0, activeQuests: [] },
      park: { unreadDossiers: 0, activeQuests: [] },
      harbor: { unreadDossiers: 0, activeQuests: [] },
    };

    for (const dos of DOSSIERS) {
      const notCollected = !collectedDossiers.has(dos.id);
      const hasUnextracted = dos.passages.some((p) => !extractedPassages.has(p.id));
      if (notCollected || hasUnextracted) {
        stats[dos.mapId].unreadDossiers += 1;
      }
    }

    for (const q of BRANCH_QUESTS) {
      if (verifiedTargetIds.has(q.triggerTargetId) && !completedBranchKeys.has(q.completeByKey)) {
        stats[q.targetMap].activeQuests.push(q);
      }
    }

    return stats;
  }, [collectedDossiers, extractedPassages, verifiedTargetIds, completedBranchKeys]);

  const visibleQuarters = useMemo(
    () => CITY_QUARTERS.filter((q) => q.id !== 'q_outskirts'),
    []
  );

  if (!open) return null;

  const selectedQuarter: CityQuarterDef =
    visibleQuarters.find((q) => q.id === selectedQuarterId) ?? visibleQuarters[0];
  const selectedTram: CityTramStation | null = selectedTramId
    ? CITY_TRAM_STATIONS.find((s) => s.id === selectedTramId) ?? null
    : null;
  const selectedTramMinutes = selectedTram
    ? computeTramTravelMinutes(livePlayerPos, selectedTram)
    : 0;
  const selectedCoreMapId = selectedQuarter.coreMapId ?? null;
  const activeMapDef = selectedCoreMapId ? CRPG_MAPS[selectedCoreMapId] : null;
  const coreMeta = selectedCoreMapId ? CORE_DISTRICT_META[selectedCoreMapId] : null;
  const isSelectedUnlocked = selectedCoreMapId ? unlockedMaps.has(selectedCoreMapId) : true;
  const isSelectedCurrent = selectedCoreMapId ? currentMap === selectedCoreMapId : false;
  const selectedNpcs = selectedCoreMapId ? npcsByDistrict[selectedCoreMapId] : [];
  const selectedStats = selectedCoreMapId ? districtStats[selectedCoreMapId] : null;

  const clampPan = (nx: number, ny: number, z: number) => {
    const maxOffset = Math.max(0, (z - 1) * 260);
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, nx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, ny)),
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    setMapZoom((prev) => {
      const next = Math.max(1, Math.min(4.2, Number((prev * factor).toFixed(2))));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, mapZoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const toPct = (coord: number) => (coord / UNIFIED_GRID_SIZE) * 100;
  const routePoints = ['yard', 'cellar', 'park', 'harbor']
    .map((mid) => {
      const q = visibleQuarters.find((item) => item.coreMapId === mid);
      return q ? `${toPct(q.center.x)},${toPct(q.center.y)}` : '';
    })
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟港 500×500 全城勘查图"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl max-h-[92vh] broadsheet-surface flex flex-col overflow-hidden animate-fade-slide">
        {/* Top Archival Cartography Masthead */}
        <div className="shrink-0 broadsheet-masthead text-[#f1e7d2] px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 bg-[#251f19] border border-[#c59b45]/50 flex items-center justify-center text-[#dfb868]">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide truncate text-[#f6eedb]">
                雾钟港全城勘查图
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-mono-num font-medium tracking-[0.06em] text-[#c4b89f] whitespace-nowrap">
                <span>500×500 城区舆图</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#dfb868] inline-flex items-center gap-1">
                  <CrpgPhaseIcon phase={timePhase} className="w-3.5 h-3.5" />
                  <span>{clockInfo.fullLabel}</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>关闭</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left: Interactive 500x500 Baked Cartographic Viewport */}
          <div className="lg:col-span-8 bg-[#1a1713] p-3 sm:p-4 flex flex-col justify-center relative border-b-2 lg:border-b-0 lg:border-r-2 border-[#191714]">
            <div
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="relative w-full aspect-square sm:aspect-[4/3] max-h-[62vh] border-2 border-[#191714] shadow-[4px_4px_0_#0f0d0b] overflow-hidden bg-[#161b1f] cursor-grab active:cursor-grabbing select-none"
            >
              {/* Zoom/Pan Stage */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${mapZoom})`,
                  transformOrigin: 'center center',
                }}
              >
                <div className="relative h-full aspect-square">
                  <canvas
                    ref={canvasRef}
                    width={UNIFIED_GRID_SIZE}
                    height={UNIFIED_GRID_SIZE}
                    className="w-full h-full block"
                  />

                  {/* Subtle engraved grid overlay */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-15"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(216,183,112,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(216,183,112,0.5) 1px, transparent 1px)',
                      backgroundSize: '20% 20%',
                    }}
                  />

                  {/* Dashed brass tram line corridors + red ink core story route */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    {/* N-S Grand Boulevard tram line */}
                    <line x1="49.8" y1="24.4" x2="49.8" y2="74.8" stroke="#dfb868" strokeWidth="0.38" strokeDasharray="1.1 0.9" opacity="0.72" />
                    {/* E-W Avenue tram line */}
                    <line x1="30.4" y1="49" x2="74.8" y2="49" stroke="#dfb868" strokeWidth="0.38" strokeDasharray="1.1 0.9" opacity="0.72" />
                    {/* Civic & Rail Yard branch connectors */}
                    <polyline
                      points="49.8,24.4 63.2,32.4 74.8,49"
                      fill="none"
                      stroke="#c59b45"
                      strokeWidth="0.3"
                      strokeDasharray="0.9 1.0"
                      opacity="0.58"
                    />
                    <polyline
                      points="30.4,49 24.8,72.8 49.8,74.8"
                      fill="none"
                      stroke="#c59b45"
                      strokeWidth="0.3"
                      strokeDasharray="0.9 1.0"
                      opacity="0.58"
                    />
                    <polyline
                      points={routePoints}
                      fill="none"
                      stroke="#b5443a"
                      strokeWidth="0.45"
                      strokeDasharray="1.4 1.2"
                      opacity="0.86"
                    />
                  </svg>

                  {/* Story Entrance Lock Status Markers */}
                  {UNIFIED_WORLD_BLUEPRINT.gates.map((gate) => {
                    const isOpen = gate.isUnlocked(unlockedMaps, activeTruths);
                    return (
                      <div
                        key={gate.id}
                        title={`${gate.name}（${isOpen ? '已开启' : '封锁中'}）`}
                        style={{
                          left: `${toPct(gate.center.x)}%`,
                          top: `${toPct(gate.center.y)}%`,
                        }}
                        className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 border border-[#141210] ${
                          isOpen ? 'bg-[#6ec495] rounded-full' : 'bg-[#d65c4a] rotate-45'
                        }`}
                      />
                    );
                  })}

                  {/* Interactive Tram Station Fast-Travel Pins */}
                  {CITY_TRAM_STATIONS.map((ts) => {
                    const isSelTram = selectedTramId === ts.id;
                    return (
                      <button
                        key={ts.id}
                        type="button"
                        title={`${ts.name}（点击查看乘车信息）`}
                        onClick={() => setSelectedTramId(ts.id)}
                        style={{
                          left: `${toPct(ts.gx)}%`,
                          top: `${toPct(ts.gy)}%`,
                          transform: `translate(-50%, -50%) scale(${Math.max(0.62, 1 / Math.sqrt(mapZoom))})`,
                        }}
                        className={`absolute z-25 w-5 h-5 flex items-center justify-center border shadow-[1px_1px_0_rgba(14,12,10,0.9)] cursor-pointer transition-colors ${
                          isSelTram
                            ? 'bg-[#8c2e26] border-[#f6eedb] text-[#f6eedb]'
                            : 'bg-[#191714] border-[#dfb868] text-[#dfb868] hover:bg-[#3a2f20]'
                        }`}
                        aria-label={ts.name}
                      >
                        <TrainFront className="w-3 h-3" />
                      </button>
                    );
                  })}

                  {/* Quarter & Core District Interactive Pins */}
                  {visibleQuarters.map((q) => {
                    const isCore = Boolean(q.coreMapId);
                    const isUnlocked = q.coreMapId ? unlockedMaps.has(q.coreMapId) : true;
                    const isCurrent = q.coreMapId === currentMap;
                    const isSelected = !selectedTram && q.id === selectedQuarter.id;
                    const qCount = q.coreMapId ? districtStats[q.coreMapId].activeQuests.length : 0;

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setSelectedTramId(null);
                          setSelectedQuarterId(q.id);
                        }}
                        onDoubleClick={() => {
                          if (q.coreMapId) {
                            onTravelToMap(q.coreMapId);
                            onClose();
                          }
                        }}
                        style={{
                          left: `${toPct(q.center.x)}%`,
                          top: `${toPct(q.center.y)}%`,
                          transform: `translate(-50%, -50%) scale(${Math.max(0.58, 1 / Math.sqrt(mapZoom))})`,
                        }}
                        className={`absolute group cursor-pointer transition-opacity focus-visible:outline-2 focus-visible:outline-[#c59b45] ${
                          isSelected ? 'z-30' : isCore ? 'z-20' : 'z-10'
                        }`}
                      >
                        <div
                          className={`px-1.5 py-0.5 border shadow-[2px_2px_0_rgba(15,13,11,0.85)] flex items-center gap-1 whitespace-nowrap transition-colors ${
                            isCurrent
                              ? 'bg-[#8c2e26] border-[#f1e7d2] text-[#f7efe0]'
                              : isSelected
                              ? 'bg-[#f1e7d2] border-[#191714] text-[#191714]'
                              : isCore && isUnlocked
                              ? 'bg-[#191714]/92 border-[#c59b45] text-[#f1e7d2] hover:bg-[#2a231c]'
                              : isCore
                              ? 'bg-[#191714]/82 border-[#6c655a] text-[#a59b88]'
                              : 'bg-[#1b1915]/82 border-[#8c7b5a]/65 text-[#d7ccb4] hover:border-[#dfb868]'
                          }`}
                        >
                          {isCurrent ? (
                            <Navigation className="w-2.5 h-2.5 text-[#f3dfb6] shrink-0" />
                          ) : isCore && q.coreMapId && isUnlocked ? (
                            <CrpgDistrictIcon
                              mapId={q.coreMapId}
                              className="w-2.5 h-2.5 text-[#c59b45] shrink-0"
                            />
                          ) : isCore ? (
                            <Lock className="w-2.5 h-2.5 text-[#8f8574] shrink-0" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#c59b45]/80 shrink-0" />
                          )}
                          <span className={`${isCore ? 'text-[10.5px] font-bold' : 'text-[9.5px] font-medium'} tracking-wide`}>
                            {q.shortName}
                          </span>
                          {qCount > 0 && <Sparkles className="w-2.5 h-2.5 text-[#e0b254] shrink-0" />}
                        </div>
                      </button>
                    );
                  })}

                  {/* Live Player Position Reticle */}
                  <div
                    style={{
                      left: `${toPct(livePlayerPos.x)}%`,
                      top: `${toPct(livePlayerPos.y)}%`,
                      transform: `translate(-50%, -50%) scale(${Math.max(0.55, 1 / Math.sqrt(mapZoom))})`,
                    }}
                    title={`当前坐标 (${Math.round(livePlayerPos.x)}, ${Math.round(livePlayerPos.y)})`}
                    className="pointer-events-none absolute z-40 flex items-center justify-center"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#e6bd64]/30 border border-[#f5dfa4]/80 animate-ping" />
                    <span className="absolute w-2.5 h-2.5 rounded-full bg-[#fff3d4] border-2 border-[#8c2e26]" />
                  </div>
                </div>
              </div>

              {/* Engraved Compass Rose Watermark */}
              <svg
                viewBox="0 0 80 80"
                className="pointer-events-none absolute top-2.5 right-2.5 w-12 h-12 opacity-70"
                aria-hidden="true"
              >
                <circle cx="40" cy="40" r="28" fill="none" stroke="#c59b45" strokeWidth="0.9" strokeDasharray="2 2" />
                <polygon points="40,6 45,35 40,40 35,35" fill="#8c2e26" stroke="#f1e7d2" strokeWidth="0.7" />
                <polygon points="40,74 45,45 40,40 35,45" fill="#191714" stroke="#c59b45" strokeWidth="0.7" />
                <polygon points="6,40 35,35 40,40 35,45" fill="#191714" stroke="#c59b45" strokeWidth="0.7" />
                <polygon points="74,40 45,35 40,40 45,45" fill="#191714" stroke="#c59b45" strokeWidth="0.7" />
                <text x="40" y="5" textAnchor="middle" className="fill-[#f1e7d2] text-[6px] font-mono-num font-bold">
                  N
                </text>
              </svg>

              {/* Map Zoom / Reset Controls */}
              <div className="absolute bottom-2.5 right-2.5 flex items-center bg-[#14120f]/90 border border-[#c59b45]/45 divide-x divide-[#c59b45]/25 text-[#e6dac3]">
                <button
                  type="button"
                  onClick={() => {
                    setPan({ x: 0, y: 0 });
                    setMapZoom(1.35);
                  }}
                  title="复位居中"
                  className="p-1.5 hover:bg-[#c59b45]/18 cursor-pointer"
                  aria-label="复位居中"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#dfb868]" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMapZoom((prev) => {
                      const next = Math.max(1, Number((prev - 0.35).toFixed(2)));
                      setPan((p) => clampPan(p.x, p.y, next));
                      return next;
                    })
                  }
                  className="p-1.5 hover:bg-[#c59b45]/18 cursor-pointer"
                  aria-label="缩小"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-[10px] font-mono-num">{Math.round(mapZoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() =>
                    setMapZoom((prev) => {
                      const next = Math.min(4.2, Number((prev + 0.35).toFixed(2)));
                      setPan((p) => clampPan(p.x, p.y, next));
                      return next;
                    })
                  }
                  className="p-1.5 hover:bg-[#c59b45]/18 cursor-pointer"
                  aria-label="放大"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c2b8a3] font-mono-num">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#fff3d4] border border-[#8c2e26]" />
                  坐标 ({Math.round(livePlayerPos.x)}, {Math.round(livePlayerPos.y)})
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rotate-45 bg-[#d65c4a]" /> 建筑入口锁
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <TrainFront className="w-3 h-3 text-[#dfb868]" /> 电车站（快移）
                </span>
                <span aria-hidden="true">·</span>
                <span>滚轮缩放，拖拽平移</span>
              </div>
              <span className="text-[#c59b45]">
                核心街区已解锁 {unlockedMaps.size}/{MAP_ORDER.length}
              </span>
            </div>
          </div>

          {/* Right: Ruled Cartographer's Field Folio */}
          <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto notebook-ruled pl-10 sm:pl-11 text-[#191714]">
            <div className="space-y-4">
              {selectedTram ? (
                <>
                  <div className="border-b-2 border-[#191714] pb-3">
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8c2e26] font-bold">
                      <span>城际电车停靠站</span>
                      <span>预计耗时 {selectedTramMinutes} 分钟</span>
                    </div>
                    <div className="flex items-center gap-2.5 mt-1.5">
                      <div className="w-8 h-8 shrink-0 bg-[#161310] border border-[#c59b45]/60 text-[#d9b66c] flex items-center justify-center">
                        <TrainFront className="w-4 h-4" />
                      </div>
                      <h3 className="font-display italic text-2xl font-bold text-[#191714]">
                        {selectedTram.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#595043] mt-1 italic">
                      {selectedTram.quarterLabel} · 坐标 ({selectedTram.gx}, {selectedTram.gy})
                    </p>
                  </div>
                  <p className="text-xs leading-[26px] text-[#2d2720]">
                    {selectedTram.description}
                  </p>
                  <div className="border-t border-dashed border-[#8c7d66] pt-3 space-y-2 text-xs text-[#4c4438]">
                    <p className="leading-relaxed">
                      电车停靠于公共主干道站台，乘车抵达后可继续步行探索周边街区与建筑入口。
                    </p>
                  </div>
                </>
              ) : (
                <>
              {/* Quarter Masthead */}
              <div className="border-b-2 border-[#191714] pb-3">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8c2e26] font-bold">
                  <span>{coreMeta ? coreMeta.code : '全城外围城区'}</span>
                  <span>
                    {selectedCoreMapId
                      ? isSelectedCurrent
                        ? '当前勘查位置'
                        : isSelectedUnlocked
                        ? '可快速通行'
                        : '尚未开启'
                      : '自由步行区域'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mt-1.5">
                  <div className="w-8 h-8 shrink-0 bg-[#161310] border border-[#c59b45]/60 text-[#d9b66c] flex items-center justify-center">
                    {selectedCoreMapId ? (
                      <CrpgDistrictIcon mapId={selectedCoreMapId} className="w-4 h-4" />
                    ) : (
                      <Compass className="w-4 h-4" />
                    )}
                  </div>
                  <h3 className="font-display italic text-2xl font-bold text-[#191714]">
                    {selectedQuarter.name}
                  </h3>
                </div>
                <p className="text-xs text-[#595043] mt-1 italic">
                  {activeMapDef
                    ? activeMapDef.district
                    : `城区范围 (${selectedQuarter.x0}–${selectedQuarter.x1}, ${selectedQuarter.y0}–${selectedQuarter.y1})`}
                </p>
              </div>

              {/* Description */}
              <p className="text-xs leading-[26px] text-[#2d2720]">
                {activeMapDef ? activeMapDef.atmosphere : selectedQuarter.subtitle}
              </p>

              {!selectedTram && selectedCoreMapId && selectedStats ? (
                <>
                  <div className="flex items-center gap-3 text-xs text-[#4c4438] border-y border-dashed border-[#8c7d66] py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CrpgDossierIcon className="w-3.5 h-3.5 text-[#8c2e26]" />
                      待提资料 {selectedStats.unreadDossiers} 份
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CrpgRosterIcon className="w-3.5 h-3.5 text-[#2b5941]" />
                      在场 {selectedNpcs.length} 位
                    </span>
                  </div>

                  {selectedStats.activeQuests.length > 0 && (
                    <div className="relative bg-[#fbf2dd] border border-[#8c2e26] p-3 pt-4 shadow-[3px_3px_0_rgba(140,46,38,0.22)] space-y-1.5">
                      <span
                        className="collage-tape absolute -top-2 left-6 w-14 h-3.5 rotate-1 pointer-events-none"
                        aria-hidden="true"
                      />
                      <div className="text-[11px] font-bold text-[#8c2e26] inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>红线紧急追查令</span>
                      </div>
                      {selectedStats.activeQuests.map((q) => (
                        <div key={q.id} className="text-xs text-[#2b241d]">
                          <div className="font-bold">{q.title}</div>
                          <div className="text-[11px] text-[#5c5345]">{q.objective}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-[#191714] flex items-center justify-between">
                      <span>在场人物眉批（{clockInfo.phase.label}）</span>
                      <span className="font-mono-num text-[10px] text-[#8c2e26]">实时追踪</span>
                    </div>
                    {selectedNpcs.length === 0 ? (
                      <p className="text-xs text-[#6d6354] italic leading-relaxed">
                        本时段街角空寂，暂无已知日程人物停驻于此。
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedNpcs.map((npc, idx) => (
                          <div
                            key={npc.entityId}
                            className={`relative bg-[#fffaf0] px-3 py-2 shadow-[2px_2px_0_rgba(25,23,20,0.16)] border-b border-r border-[#b5a78e] ${
                              idx % 2 === 0 ? 'mr-1' : 'ml-1'
                            }`}
                          >
                            <span
                              className="absolute -top-1 left-2.5 w-2 h-2 rounded-full bg-[#8c2e26] border border-[#191714]"
                              aria-hidden="true"
                            />
                            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#191714] pl-1">
                              <span>{npc.npcName}</span>
                              {npc.isVisiting && (
                                <span className="text-[10px] font-mono-num text-[#2b5941] font-bold">
                                  跨区现身
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#554c3f] mt-0.5 leading-snug pl-1">
                              {npc.note}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : !selectedTram ? (
                <div className="border-t border-dashed border-[#8c7d66] pt-3 space-y-2 text-xs text-[#4c4438]">
                  <p className="leading-relaxed">
                    本城区由石质主干大道、广场与街区建筑骨架组成，全城街道已无缝贯通；可步行前往，或搭乘地图上的电车站点快捷直达。
                  </p>
                  <p className="text-[11px] font-mono-num text-[#6d6354]">
                    地标中心：({selectedQuarter.center.x}, {selectedQuarter.center.y})
                  </p>
                </div>
              ) : null}
              </>
              )}
            </div>

            {/* Bottom Action Button */}
            <div className="pt-3 border-t border-[#191714]/25">
              {selectedTram ? (
                <button
                  type="button"
                  onClick={() => {
                    onTramTravel?.(selectedTram, selectedTramMinutes);
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                >
                  乘车前往「{selectedTram.shortName}」（推进 {selectedTramMinutes} 分钟）
                </button>
              ) : selectedCoreMapId && activeMapDef && coreMeta ? (
                isSelectedCurrent ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 text-xs font-bold bg-[#191714] text-[#f1e7d2] border-2 border-[#191714] hover:bg-[#2c261f] transition-colors cursor-pointer"
                  >
                    留在当前街区继续探索
                  </button>
                ) : isSelectedUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      onTravelToMap(selectedCoreMapId);
                      onClose();
                    }}
                    className="w-full py-2.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                  >
                    前往「{activeMapDef.name.split('与')[0]}」（推进 25 分钟）
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#6d6354] leading-snug">
                      解锁条件：{coreMeta.unlockHint}
                    </p>
                    <button
                      type="button"
                      onClick={() => onTravelToMap(selectedCoreMapId)}
                      className="w-full py-2 text-xs font-bold bg-[#d8ccb2] text-[#4c4438] border border-[#191714]/40 hover:bg-[#cfc0a2] transition-colors cursor-pointer"
                    >
                      尝试通行（检验解锁进度）
                    </button>
                  </div>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedQuarterId(`core_${currentMap}`)}
                  className="w-full py-2.5 text-xs font-bold bg-[#191714] text-[#f1e7d2] border-2 border-[#191714] hover:bg-[#2c261f] transition-colors cursor-pointer"
                >
                  回到当前核心街区档案
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
