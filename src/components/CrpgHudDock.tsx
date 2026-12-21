import React from 'react';
import {
  BookOpen,
  ChevronRight,
  FileJson,
  LogOut,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CRPG_MAPS,
  DOSSIERS,
  TRAITS,
  type BranchQuestDef,
  type MapId,
  type TraitId,
} from '../data/crpgWorld';
import { CLUES, CORE_TRUTH_NODES } from '../data/gameData';
import { PROTAGONIST_PORTRAIT } from '../data/portraits';
import {
  CrpgCharacterIcon,
  CrpgChronicleIcon,
  CrpgClueIcon,
  CrpgCoinIcon,
  CrpgDistrictIcon,
  CrpgDossierIcon,
  CrpgQuestIcon,
  CrpgRosterIcon,
  CrpgSatchelIcon,
  CrpgTraitIcon,
  CrpgTruthWebIcon,
} from './CrpgIcons';

const TRAIT_ORDER: TraitId[] = ['order', 'doubt', 'economy', 'innovation'];

interface CrpgCaseTrackerProps {
  visible: boolean;
  activeBranchQuests: BranchQuestDef[];
  completedBranchKeys: Set<string>;
  recordedCoreCount: number;
  verifiedCoreCount: number;
  pendingDossierPassages: number;
  onJumpToMap: (mapId: MapId) => void;
  onOpenTasks: () => void;
  onOpenCanvas: () => void;
  onOpenDossiers: () => void;
}

/**
 * Top-Right Diegetic CRPG Active Investigation Plaque.
 * Quietly anchors current case progress & active branch quest without crowding the viewport.
 */
export const CrpgCaseTracker: React.FC<CrpgCaseTrackerProps> = ({
  visible,
  activeBranchQuests,
  completedBranchKeys,
  recordedCoreCount,
  verifiedCoreCount,
  pendingDossierPassages,
  onJumpToMap,
  onOpenTasks,
  onOpenCanvas,
  onOpenDossiers,
}) => {
  if (!visible) return null;

  const nextQuest =
    activeBranchQuests.find((q) => !completedBranchKeys.has(q.completeByKey)) ?? null;

  return (
    <aside
      aria-label="当前侦查目标"
      className="hidden md:block absolute top-3.5 right-3.5 z-20 w-[268px] crpg-hud-plate text-[#ece4d4] pointer-events-auto animate-fade-slide"
    >
      {/* Top Engraved Title Strip */}
      <div className="px-3 py-1.5 border-b border-[#c59b45]/25 bg-[#120f0c]/75 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#d9b66c]">
          <CrpgQuestIcon className="w-3.5 h-3.5 shrink-0" />
          <span>当前案情追踪</span>
        </span>
        <span className="text-[11px] font-mono-num text-[#b8ae99]">
          案卷 {verifiedCoreCount}/{CORE_TRUTH_NODES.length}
        </span>
      </div>

      {/* Body */}
      <div className="px-3 py-2.5 space-y-2 text-xs">
        {nextQuest ? (
          <div className="space-y-1.5">
            <div className="font-bold text-[#f3ead8] leading-snug">{nextQuest.title}</div>
            <p className="text-[11px] text-[#bdb39f] leading-relaxed line-clamp-2">
              {nextQuest.objective}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onJumpToMap(nextQuest.targetMap)}
                className="px-2 py-1 text-[11px] font-semibold bg-[#27211a] border border-[#c59b45]/45 text-[#f0dfb9] hover:bg-[#8c2e26] hover:border-[#f0dfb9] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <CrpgDistrictIcon mapId={nextQuest.targetMap} className="w-3 h-3 text-[#d4a359]" />
                <span>前往{CRPG_MAPS[nextQuest.targetMap].name.split('与')[0]}</span>
              </button>
              <button
                type="button"
                onClick={onOpenTasks}
                className="text-[11px] text-[#c59b45] hover:text-[#f3ead8] inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>全部</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ) : pendingDossierPassages > 0 ? (
          <div className="space-y-1.5">
            <div className="font-bold text-[#f3dfb6] flex items-center gap-1.5">
              <CrpgDossierIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>尚有 {pendingDossierPassages} 处纸质线索待提取</span>
            </div>
            <p className="text-[11px] text-[#bdb39f] leading-relaxed">
              打开「资料检视」审阅已收集的案卷段落，划取可作为证据的隐藏线索。
            </p>
            <button
              type="button"
              onClick={onOpenDossiers}
              className="w-full py-1.5 px-2.5 text-[11px] font-bold bg-[#2b2216] border border-[#c59b45]/60 text-[#f3dfb6] hover:bg-[#3a2d1b] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <CrpgDossierIcon className="w-3.5 h-3.5" />
              <span>立即检视档案</span>
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="font-bold text-[#f3ead8] flex items-center gap-1.5">
              <CrpgTruthWebIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>
                {recordedCoreCount === 0
                  ? '踏勘现场 · 触发首份核心案卷'
                  : `已收录 ${recordedCoreCount}/${CORE_TRUTH_NODES.length} 份核心案卷`}
              </span>
            </div>
            <p className="text-[11px] text-[#bdb39f] leading-relaxed">
              {recordedCoreCount === 0
                ? '在老旧院落与人物交谈或勘查物证，核心案卷将在触发后记入真相图谱。'
                : '搜集关键线索并填入真相图谱核验，或尝试补充交叉线索派生延申真相。'}
            </p>
            {recordedCoreCount > 0 && (
              <button
                type="button"
                onClick={onOpenCanvas}
                className="w-full py-1.5 px-2.5 text-[11px] font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <CrpgTruthWebIcon className="w-3.5 h-3.5" />
                <span>打开真相图谱推演</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

interface CrpgHudDockProps {
  coins: number;
  collectedCluesCount: number;
  collectedDossiersCount: number;
  pendingDossierPassages: number;
  unverifiedCanvasCount: number;
  uncompletedBranchCount: number;
  traitPoints: number;
  effectiveTraits: Record<TraitId, number>;
  gearBonuses: Record<TraitId, number>;
  chronicleActive: boolean;
  audioMuted: boolean;
  customConfigActive: boolean;
  onOpenCanvas: () => void;
  onOpenDossiers: () => void;
  onOpenCharacter: () => void;
  onOpenTasks: () => void;
  onOpenShop: () => void;
  onOpenDictionary: () => void;
  onToggleChronicle: () => void;
  onOpenSaves: () => void;
  onOpenAudio: () => void;
  onOpenConfigStudio: () => void;
  onOpenTutorial?: () => void;
  onReturnTitle: () => void;
}

/**
 * Authentic Bottom CRPG HUD Layer:
 * - Bottom-Left: Framed 1940s Woodcut Protagonist Portrait + 4 Engraved Trait Medallions + Resource Strip
 * - Bottom-Right: Sculpted Charcoal & Brass Investigation Action Dock (Icon-first tiles + Hotkeys) + Utility Cluster
 */
export const CrpgHudDock: React.FC<CrpgHudDockProps> = ({
  coins,
  collectedCluesCount,
  collectedDossiersCount,
  pendingDossierPassages,
  unverifiedCanvasCount,
  uncompletedBranchCount,
  traitPoints,
  effectiveTraits,
  gearBonuses,
  chronicleActive,
  audioMuted,
  customConfigActive,
  onOpenCanvas,
  onOpenDossiers,
  onOpenCharacter,
  onOpenTasks,
  onOpenShop,
  onOpenDictionary,
  onToggleChronicle,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
  onOpenTutorial,
  onReturnTitle,
}) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3.5 pb-3 flex items-end justify-between gap-3">
      {/* Bottom-Left: Classic CRPG Protagonist Portrait & Trait Plaque */}
      <div className="pointer-events-auto crpg-hud-plate flex items-stretch gap-0 shrink-0 max-w-full">
        {/* Clickable 3:4 Woodblock Portrait Frame */}
        <button
          type="button"
          onClick={onOpenCharacter}
          title="打开角色属性、装备与阵营声望 [C]"
          className="group relative w-[64px] sm:w-[70px] shrink-0 overflow-hidden bg-[#191410] border-r-2 border-[#c59b45]/55 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c59b45]"
        >
          <img
            src={PROTAGONIST_PORTRAIT.src}
            alt={PROTAGONIST_PORTRAIT.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top block group-hover:scale-105 transition-transform duration-200"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0d0b09] via-[#0d0b09]/70 to-transparent px-1 py-0.5 text-center">
            <span className="text-[10px] font-bold tracking-wider text-[#f1e7d2] block truncate">
              调查员
            </span>
          </div>
          {traitPoints > 0 && (
            <span
              className="absolute top-1 right-1 bg-[#8c2e26] border border-[#f1e7d2] text-[#f8efe0] text-[10px] font-mono-num font-bold px-1 leading-tight"
              title={`有 ${traitPoints} 点未分配特质点`}
            >
              +{traitPoints}
            </span>
          )}
        </button>

        {/* Right Side of Portrait Plaque: 4 Engraved Traits + Resource Counters */}
        <div className="px-2.5 py-2 flex flex-col justify-between gap-1.5 min-w-[216px]">
          {/* 4 Detective Traits */}
          <div className="grid grid-cols-4 gap-1">
            {TRAIT_ORDER.map((tid) => {
              const tDef = TRAITS[tid];
              const val = effectiveTraits[tid];
              const bonus = gearBonuses[tid] ?? 0;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={onOpenCharacter}
                  title={`${tDef.name} ${val}${bonus > 0 ? `（含装备/思维 +${bonus}）` : ''} — 点击查看角色与装备`}
                  className="px-1.5 py-1 bg-[#1b1713] border border-[#5a4f3d]/55 hover:border-[#c59b45] transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5"
                >
                  <div className="flex items-center gap-1 text-[#c59b45]">
                    <CrpgTraitIcon trait={tid} className="w-3.5 h-3.5 shrink-0" />
                    <span
                      className={`font-mono-num text-xs font-bold leading-none ${
                        bonus > 0 ? 'text-[#f3d184]' : 'text-[#f1e7d2]'
                      }`}
                    >
                      {val}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#a99f8c] leading-none whitespace-nowrap">
                    {tDef.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Unboxed Resource Counters with Bespoke Icons */}
          <div className="flex items-center justify-between gap-2.5 pt-1 border-t border-[#c59b45]/20 text-[11px] font-mono-num text-[#d8ceb8]">
            <button
              type="button"
              onClick={onOpenShop}
              title="前往装备与情报商铺"
              className="inline-flex items-center gap-1 hover:text-[#f3d184] transition-colors cursor-pointer whitespace-nowrap"
            >
              <CrpgCoinIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>{coins}</span>
            </button>
            <span aria-hidden="true" className="text-[#5c5345]">·</span>
            <button
              type="button"
              onClick={onOpenCanvas}
              title="打开真相图谱查看已收录线索"
              className="inline-flex items-center gap-1 hover:text-[#f3d184] transition-colors cursor-pointer whitespace-nowrap"
            >
              <CrpgClueIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>
                线索 {collectedCluesCount}/{CLUES.length}
              </span>
            </button>
            <span aria-hidden="true" className="text-[#5c5345]">·</span>
            <button
              type="button"
              onClick={onOpenDossiers}
              title="打开资料检视阅读纸质档案"
              className={`inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                pendingDossierPassages > 0
                  ? 'text-[#f3d184] font-bold hover:text-[#fff1cc]'
                  : 'hover:text-[#f3d184]'
              }`}
            >
              <CrpgDossierIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>
                {collectedDossiersCount}/{DOSSIERS.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-Right: Sculpted CRPG Icon Action Dock + Compact Utility Grid */}
      <nav
        aria-label="侦查行动栏"
        className="pointer-events-auto crpg-hud-plate px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto max-w-full"
      >
        {/* Primary Action: Truth Graph (Vermilion Wax-Seal Anchor) */}
        <button
          type="button"
          onClick={onOpenCanvas}
          title="打开真相图谱：组合证据自动核验并建立跨案关联 [M]"
          className="relative h-[58px] min-w-[74px] px-2.5 vermilion-ribbon border border-[#f1e7d2]/40 hover:brightness-110 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#f3ead6]/70 leading-none">
            M
          </span>
          {unverifiedCanvasCount > 0 && (
            <span className="absolute top-1 right-1 bg-[#191714] border border-[#c59b45] text-[#f3d184] text-[10px] font-mono-num font-bold px-1 leading-tight">
              {unverifiedCanvasCount}
            </span>
          )}
          <CrpgTruthWebIcon className="w-5 h-5 text-[#f6eedb]" />
          <span className="text-[11px] font-bold tracking-wide whitespace-nowrap leading-none">
            真相图谱
          </span>
        </button>

        {/* Core CRPG Investigation Tiles */}
        <button
          type="button"
          onClick={onOpenDossiers}
          title="资料检视：审阅纸质档案并划取隐藏线索 [D]"
          className={`relative h-[58px] min-w-[66px] px-2 crpg-dock-btn cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0 ${
            pendingDossierPassages > 0
              ? 'border-[#c59b45] text-[#f3dfb6]'
              : 'text-[#e4dac3]'
          }`}
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#8f8572] leading-none">
            D
          </span>
          {pendingDossierPassages > 0 && (
            <span className="absolute top-1 right-1 bg-[#c59b45] text-[#191714] text-[10px] font-mono-num font-bold px-1 leading-tight">
              {pendingDossierPassages}
            </span>
          )}
          <CrpgDossierIcon className="w-5 h-5 text-[#c59b45]" />
          <span className="text-[11px] font-medium whitespace-nowrap leading-none">资料检视</span>
        </button>

        <button
          type="button"
          onClick={onOpenCharacter}
          title="角色与声望：分配特质点、更换装备与思维内化 [C]"
          className="relative h-[58px] min-w-[66px] px-2 crpg-dock-btn text-[#e4dac3] cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#8f8572] leading-none">
            C
          </span>
          {traitPoints > 0 && (
            <span className="absolute top-1 right-1 bg-[#8c2e26] border border-[#f1e7d2]/60 text-[#f8efe0] text-[10px] font-mono-num font-bold px-1 leading-tight">
              +{traitPoints}
            </span>
          )}
          <CrpgCharacterIcon className="w-5 h-5 text-[#d4c4a2]" />
          <span className="text-[11px] font-medium whitespace-nowrap leading-none">角色声望</span>
        </button>

        <button
          type="button"
          onClick={onOpenTasks}
          title="分歧任务与世界回响总览 [J]"
          className="relative h-[58px] min-w-[66px] px-2 crpg-dock-btn text-[#e4dac3] cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#8f8572] leading-none">
            J
          </span>
          {uncompletedBranchCount > 0 && (
            <span className="absolute top-1 right-1 bg-[#c59b45] text-[#191714] text-[10px] font-mono-num font-bold px-1 leading-tight">
              {uncompletedBranchCount}
            </span>
          )}
          <CrpgQuestIcon className="w-5 h-5 text-[#d4c4a2]" />
          <span className="text-[11px] font-medium whitespace-nowrap leading-none">分歧任务</span>
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          title="装备与情报：用金币购入夜间装备或隐秘线索 [B]"
          className="relative h-[58px] min-w-[66px] px-2 crpg-dock-btn text-[#e4dac3] cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#8f8572] leading-none">
            B
          </span>
          <CrpgSatchelIcon className="w-5 h-5 text-[#d4c4a2]" />
          <span className="text-[11px] font-medium whitespace-nowrap leading-none">装备情报</span>
        </button>

        <button
          type="button"
          onClick={onOpenDictionary}
          title="人物与日程：追踪涉案人物跨区动向与态度 [N]"
          className="relative h-[58px] min-w-[66px] px-2 crpg-dock-btn text-[#e4dac3] cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
        >
          <span className="absolute top-1 left-1.5 text-[9px] font-mono-num text-[#8f8572] leading-none">
            N
          </span>
          <CrpgRosterIcon className="w-5 h-5 text-[#d4c4a2]" />
          <span className="text-[11px] font-medium whitespace-nowrap leading-none">人物日程</span>
        </button>

        <button
          type="button"
          onClick={onToggleChronicle}
          title="打开或收起深夜行记与对话回看 [L]"
          className={`relative h-[58px] min-w-[64px] px-2 border transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0 ${
            chronicleActive
              ? 'bg-[#e4dac3] text-[#191714] border-[#f5eedc] font-bold'
              : 'crpg-dock-btn text-[#e4dac3]'
          }`}
        >
          <span
            className={`absolute top-1 left-1.5 text-[9px] font-mono-num leading-none ${
              chronicleActive ? 'text-[#655d50]' : 'text-[#8f8572]'
            }`}
          >
            L
          </span>
          <CrpgChronicleIcon
            className={`w-5 h-5 ${chronicleActive ? 'text-[#8c2e26]' : 'text-[#d4c4a2]'}`}
          />
          <span className="text-[11px] whitespace-nowrap leading-none">深夜行记</span>
        </button>

        {/* Engraved Brass Divider */}
        <div aria-hidden="true" className="w-px h-11 bg-[#c59b45]/30 mx-0.5 shrink-0" />

        {/* 2x2 Compact System Utility Grid */}
        <div className="grid grid-cols-2 gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenSaves}
            title="案卷存读档"
            className="h-[27px] px-2 bg-[#1c1814] border border-[#524a3e] text-[#dfd5bf] hover:border-[#c59b45] hover:text-[#f8efe0] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 text-[11px] whitespace-nowrap"
          >
            <Save className="w-3 h-3 text-[#c59b45]" />
            <span>存档</span>
          </button>

          <button
            type="button"
            onClick={onOpenAudio}
            title="音频设置：独立调节夜雨、脚步与界面点击音量"
            className={`h-[27px] px-2 border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 text-[11px] whitespace-nowrap ${
              audioMuted
                ? 'bg-[#171411] border-[#8c2e26]/70 text-[#b68984] hover:border-[#c59b45]'
                : 'bg-[#1c1814] border-[#524a3e] text-[#dfd5bf] hover:border-[#c59b45] hover:text-[#f8efe0]'
            }`}
          >
            {audioMuted ? (
              <VolumeX className="w-3 h-3 text-[#c85a4f]" />
            ) : (
              <Volume2 className="w-3 h-3 text-[#c59b45]" />
            )}
            <span>{audioMuted ? '静音' : '音频'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenConfigStudio}
            title="打开 JSON 配置工坊：导入导出或在线热修改对话与真相规则"
            className={`h-[27px] px-2 border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 text-[11px] whitespace-nowrap ${
              customConfigActive
                ? 'bg-[#2c2215] border-[#c59b45] text-[#f3dfb6]'
                : 'bg-[#1c1814] border-[#524a3e] text-[#dfd5bf] hover:border-[#c59b45] hover:text-[#f8efe0]'
            }`}
          >
            <FileJson className="w-3 h-3 text-[#c59b45]" />
            <span>配置</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            title="返回标题画面"
            className="h-[27px] px-2 bg-[#161310] border border-[#3d372e] text-[#a99f8c] hover:border-[#c59b45]/60 hover:text-[#f1e7d2] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 text-[11px] whitespace-nowrap"
          >
            <LogOut className="w-3 h-3" />
            <span>菜单</span>
          </button>
        </div>

        {onOpenTutorial && (
          <button
            type="button"
            onClick={onOpenTutorial}
            title="打开第一幕新手调查手册（探索 / 资料 / 真相图谱 / 战斗）"
            className="h-[58px] px-2 bg-[#231b13] border border-[#c59b45]/55 text-[#f3dfb6] hover:bg-[#8c2e26] hover:border-[#f3dfb6] transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0"
          >
            <BookOpen className="w-4 h-4 text-[#d9b66c]" />
            <span className="text-[11px] font-bold whitespace-nowrap leading-none">指南</span>
          </button>
        )}
      </nav>
    </div>
  );
};
