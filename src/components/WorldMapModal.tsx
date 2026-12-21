import React, { useMemo, useState } from 'react';
import {
  Compass,
  Lock,
  Navigation,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgPhaseIcon,
  CrpgRosterIcon,
} from './CrpgIcons';
import { MastheadOrnamentStrip } from './BroadsheetShell';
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
import { FOGBELL_WORLD_MAP_URL } from '../engine/mapTextures';

interface WorldMapModalProps {
  open: boolean;
  currentMap: MapId;
  unlockedMaps: Set<MapId>;
  day: number;
  minutes: number;
  timePhase: TimePhaseId;
  collectedDossiers: Set<string>;
  extractedPassages: Set<string>;
  verifiedTargetIds: Set<string>;
  completedBranchKeys: Set<string>;
  onTravelToMap: (mapId: MapId) => void;
  onClose: () => void;
}

interface DistrictPinMeta {
  mapId: MapId;
  code: string;
  shortName: string;
  leftPct: number;
  topPct: number;
  unlockHint: string;
}

const DISTRICT_PINS: DistrictPinMeta[] = [
  {
    mapId: 'yard',
    code: '第一区',
    shortName: '旧院与雾钟街角',
    leftPct: 31,
    topPct: 30,
    unlockHint: '初始调查街区',
  },
  {
    mapId: 'cellar',
    code: '第二区',
    shortName: '无名者地库',
    leftPct: 21,
    topPct: 71,
    unlockHint: '勘查旧院路沿「损毁的脚踏车」后解锁',
  },
  {
    mapId: 'park',
    code: '第三区',
    shortName: '钟楼公园与下水道口',
    leftPct: 63,
    topPct: 51,
    unlockHint: '在地库交谈或检视黑白电视机触发案卷 02 后解锁',
  },
  {
    mapId: 'harbor',
    code: '第四区',
    shortName: '雾海码头与走私货船',
    leftPct: 84,
    topPct: 65,
    unlockHint: '破解钟楼公园「下水道检修闸」或经暗渠通行后解锁',
  },
];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  currentMap,
  unlockedMaps,
  day,
  minutes,
  timePhase,
  collectedDossiers,
  extractedPassages,
  verifiedTargetIds,
  completedBranchKeys,
  onTravelToMap,
  onClose,
}) => {
  const [selectedMap, setSelectedMap] = useState<MapId>(currentMap);
  const [imgFailed, setImgFailed] = useState(false);

  const clockInfo = useMemo(() => formatNocturnalClock(day, minutes), [day, minutes]);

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

  if (!open) return null;

  const activePin = DISTRICT_PINS.find((p) => p.mapId === selectedMap) ?? DISTRICT_PINS[0];
  const activeMapDef = CRPG_MAPS[selectedMap];
  const isSelectedUnlocked = unlockedMaps.has(selectedMap);
  const isSelectedCurrent = currentMap === selectedMap;
  const selectedNpcs = npcsByDistrict[selectedMap];
  const selectedStats = districtStats[selectedMap];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100e0b]/85 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="雾钟镇全城版画地图"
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
                <span>手绘城区舆图</span>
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
            className="px-3 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/35 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>关闭</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <MastheadOrnamentStrip
          editionLabel="雾钟港舆图 · 勘查版画 · 一九四八"
          stampLabel="舆图"
        />

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left: 1940s Illustrated Cartographic Map */}
          <div className="lg:col-span-8 bg-[#1e1b17] p-3 sm:p-4 flex flex-col justify-center relative border-b-2 lg:border-b-0 lg:border-r-2 border-[#191714]">
            <div className="relative w-full aspect-video border-2 border-[#191714] shadow-[4px_4px_0_#0f0d0b] overflow-hidden bg-[#2b2620]">
              {!imgFailed ? (
                <img
                  src={FOGBELL_WORLD_MAP_URL}
                  alt="雾钟镇四大街区 1940s 版画全城地图"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover block select-none"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#2d2822] via-[#1f262e] to-[#131922] flex items-center justify-center text-[#c59b45] text-sm font-serif">
                  雾钟港手绘勘查底图
                </div>
              )}

              {/* Subtle engraved cartographic edge scrim */}
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_48px_rgba(12,10,8,0.45)]" />

              {/* Engraved Compass Rose Watermark (Top Right of Map) */}
              <svg
                viewBox="0 0 80 80"
                className="pointer-events-none absolute top-3 right-3 w-14 h-14 opacity-60"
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

              {/* Dashed red ink route lines connecting the 4 districts */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <polyline
                  points="31,30 21,71 63,51 84,65"
                  fill="none"
                  stroke="#8c2e26"
                  strokeWidth="0.65"
                  strokeDasharray="1.8 1.4"
                  opacity="0.82"
                />
              </svg>

              {/* 4 Interactive District Pins */}
              {DISTRICT_PINS.map((pin) => {
                const isUnlocked = unlockedMaps.has(pin.mapId);
                const isCurrent = currentMap === pin.mapId;
                const isSelected = selectedMap === pin.mapId;
                const npcsHere = npcsByDistrict[pin.mapId];
                const qCount = districtStats[pin.mapId].activeQuests.length;

                return (
                  <button
                    key={pin.mapId}
                    type="button"
                    onClick={() => setSelectedMap(pin.mapId)}
                    onDoubleClick={() => {
                      onTravelToMap(pin.mapId);
                      onClose();
                    }}
                    style={{ left: `${pin.leftPct}%`, top: `${pin.topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#c59b45] ${
                      isSelected ? 'z-30 scale-105' : 'z-20 hover:scale-105'
                    }`}
                  >
                    <div
                      className={`px-2.5 py-1.5 border-2 shadow-[3px_3px_0_#191714] flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'bg-[#8c2e26] border-[#f1e7d2] text-[#f7efe0]'
                          : isSelected
                          ? 'bg-[#f1e7d2] border-[#191714] text-[#191714]'
                          : isUnlocked
                          ? 'bg-[#191714]/92 border-[#c59b45] text-[#f1e7d2] hover:bg-[#2a231c]'
                          : 'bg-[#191714]/80 border-[#6c655a] text-[#a59b88]'
                      }`}
                    >
                      {isCurrent ? (
                        <Navigation className="w-3.5 h-3.5 text-[#f3dfb6] shrink-0" />
                      ) : isUnlocked ? (
                        <CrpgDistrictIcon mapId={pin.mapId} className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#8f8574] shrink-0" />
                      )}
                      <span className="text-xs font-bold tracking-wide">
                        {pin.shortName.split('与')[0]}
                      </span>
                      {qCount > 0 && <Sparkles className="w-3 h-3 text-[#e0b254] shrink-0" />}
                    </div>

                    {isUnlocked && npcsHere.length > 0 && (
                      <div className="mt-1 bg-[#191714]/90 border border-[#c59b45]/45 px-1.5 py-0.5 text-[10px] font-mono-num text-[#e8dec9] whitespace-nowrap shadow-sm">
                        {npcsHere.length} 位人物活动中
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c2b8a3] font-mono-num">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-[#c8564c]" /> 当前所在街区
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#c59b45]" /> 存在分歧后续
                </span>
                <span aria-hidden="true">·</span>
                <span>双击地标或点击右侧按钮快速前往</span>
              </div>
              <span className="text-[#c59b45]">
                已解锁 {unlockedMaps.size}/{MAP_ORDER.length} 街区
              </span>
            </div>
          </div>

          {/* Right: Ruled Cartographer's Field Folio & Pinned Telegram Notes (Zero Table Rows) */}
          <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto notebook-ruled pl-10 sm:pl-11 text-[#191714]">
            <div className="space-y-4">
              {/* District Masthead */}
              <div className="border-b-2 border-[#191714] pb-3">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8c2e26] font-bold">
                  <span>{activePin.code}</span>
                  <span>
                    {isSelectedCurrent
                      ? '当前勘查位置'
                      : isSelectedUnlocked
                      ? '可快速通行'
                      : '尚未开启'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mt-1.5">
                  <div className="w-8 h-8 shrink-0 bg-[#161310] border border-[#c59b45]/60 text-[#d9b66c] flex items-center justify-center">
                    <CrpgDistrictIcon mapId={selectedMap} className="w-4 h-4" />
                  </div>
                  <h3 className="font-display italic text-2xl font-bold text-[#191714]">
                    {activeMapDef.name}
                  </h3>
                </div>
                <p className="text-xs text-[#595043] mt-1 italic">{activeMapDef.district}</p>
              </div>

              {/* Flowing Cartographer Prose */}
              <p className="text-xs leading-[26px] text-[#2d2720]">{activeMapDef.atmosphere}</p>

              {/* Inline Printer's Rule Readout */}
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

              {/* Pinned Red-String Dispatch Slip for Branch Quests */}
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

              {/* Pinned Handwritten Field Memo Slips for Live NPC Presence */}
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
            </div>

            {/* Bottom Action Button */}
            <div className="pt-3 border-t border-[#191714]/25">
              {isSelectedCurrent ? (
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
                    onTravelToMap(selectedMap);
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                >
                  前往「{activeMapDef.name.split('与')[0]}」（推进 25 分钟）
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-[#6d6354] leading-snug">
                    解锁条件：{activePin.unlockHint}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onTravelToMap(selectedMap);
                    }}
                    className="w-full py-2 text-xs font-bold bg-[#d8ccb2] text-[#4c4438] border border-[#191714]/40 hover:bg-[#cfc0a2] transition-colors cursor-pointer"
                  >
                    尝试通行（检验解锁进度）
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
