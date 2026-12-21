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
 * Quiet, slim top-right active investigation plaque.
 * Reduced text density so the live isometric world stays dominant.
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
      aria-label="当前案情"
      className="hidden md:block absolute top-3.5 right-3.5 z-20 w-[236px] crpg-hud-plate text-[#ece4d4] pointer-events-auto animate-fade-slide"
    >
      <div className="px-2.5 py-1.5 border-b border-[#c59b45]/20 flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#dfb868]">
          <CrpgQuestIcon className="w-3.5 h-3.5 shrink-0" />
          <span>当前案情</span>
        </span>
        <span className="font-mono-num text-[#b8ae99]">
          {verifiedCoreCount}/{CORE_TRUTH_NODES.length}
        </span>
      </div>

      <div className="px-2.5 py-2 space-y-1.5 text-xs">
        {nextQuest ? (
          <>
            <div className="font-semibold text-[#f3ead8] truncate" title={nextQuest.title}>
              {nextQuest.title}
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onJumpToMap(nextQuest.targetMap)}
                className="px-2 py-0.5 text-[11px] bg-[#2a2219] border border-[#c59b45]/40 text-[#f0dfb9] hover:bg-[#8c2e26] hover:border-[#f0dfb9] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                <CrpgDistrictIcon mapId={nextQuest.targetMap} className="w-3 h-3 text-[#d4a359]" />
                <span>{CRPG_MAPS[nextQuest.targetMap].name.split('与')[0]}</span>
              </button>
              <button
                type="button"
                onClick={onOpenTasks}
                className="text-[11px] text-[#c9b489] hover:text-[#f3ead8] inline-flex items-center gap-0.5 whitespace-nowrap"
              >
                <span>详单</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </>
        ) : pendingDossierPassages > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[#f3dfb6] truncate">
              {pendingDossierPassages} 处档案待提取
            </span>
            <button
              type="button"
              onClick={onOpenDossiers}
              className="px-2 py-0.5 text-[11px] font-semibold bg-[#2f2417] border border-[#c59b45]/55 text-[#f3dfb6] hover:bg-[#8c2e26] transition-colors whitespace-nowrap shrink-0"
            >
              检视
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-[#ded3be] truncate">
              {recordedCoreCount === 0
                ? '勘查院落触发首案'
                : `已收录 ${recordedCoreCount}/${CORE_TRUTH_NODES.length} 份案卷`}
            </span>
            {recordedCoreCount > 0 && (
              <button
                type="button"
                onClick={onOpenCanvas}
                className="px-2 py-0.5 text-[11px] font-bold vermilion-ribbon hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                图谱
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
 * Refined Classic CRPG Bottom Dock:
 * Clean portrait + 4 brass traits + uncluttered resource strip on the left;
 * disciplined icon-first action tiles & compact icon utility cluster on the right.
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
      {/* Bottom-Left: Streamlined Portrait & Traits Medallion Plaque */}
      <div className="pointer-events-auto crpg-hud-plate flex items-stretch shrink-0">
        <button
          type="button"
          onClick={onOpenCharacter}
          title="角色与装备 [C]"
          className="group relative w-[56px] sm:w-[62px] shrink-0 overflow-hidden bg-[#14110e] border-r border-[#c59b45]/40 focus-visible:outline-2 focus-visible:outline-[#c59b45]"
        >
          <img
            src={PROTAGONIST_PORTRAIT.src}
            alt={PROTAGONIST_PORTRAIT.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top block group-hover:scale-105 transition-transform duration-200"
          />
          {traitPoints > 0 && (
            <span
              className="absolute top-1 right-1 bg-[#8c2e26] border border-[#f1e7d2]/80 text-[#faf2e1] text-[10px] font-mono-num font-bold px-1 leading-tight"
              title={`${traitPoints} 点未分配`}
            >
              +{traitPoints}
            </span>
          )}
        </button>

        <div className="px-2.5 py-1.5 flex flex-col justify-between gap-1.5 min-w-[192px]">
          <div className="flex items-center justify-between gap-2.5">
            {TRAIT_ORDER.map((tid) => {
              const tDef = TRAITS[tid];
              const val = effectiveTraits[tid];
              const bonus = gearBonuses[tid] ?? 0;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={onOpenCharacter}
                  title={`${tDef.name} ${val}${bonus > 0 ? ` (+${bonus})` : ''}`}
                  className="flex flex-col items-center gap-0.5 text-[#c59b45] hover:text-[#f3d184] transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <CrpgTraitIcon trait={tid} className="w-3.5 h-3.5 shrink-0" />
                    <span
                      className={`font-mono-num text-xs font-bold leading-none ${
                        bonus > 0 ? 'text-[#f3d184]' : 'text-[#f1e7d2]'
                      }`}
                    >
                      {val}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#9e937f] leading-none">{tDef.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#c59b45]/18 text-[11px] font-mono-num text-[#d8ceb8]">
            <button
              type="button"
              onClick={onOpenShop}
              title="铜币 · 打开商铺"
              className="inline-flex items-center gap-1 hover:text-[#f3d184] transition-colors whitespace-nowrap"
            >
              <CrpgCoinIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>{coins}</span>
            </button>
            <span aria-hidden="true" className="text-[#4a4236]">·</span>
            <button
              type="button"
              onClick={onOpenCanvas}
              title="已收录线索 · 打开图谱"
              className="inline-flex items-center gap-1 hover:text-[#f3d184] transition-colors whitespace-nowrap"
            >
              <CrpgClueIcon className="w-3.5 h-3.5 text-[#c59b45] shrink-0" />
              <span>
                {collectedCluesCount}/{CLUES.length}
              </span>
            </button>
            <span aria-hidden="true" className="text-[#4a4236]">·</span>
            <button
              type="button"
              onClick={onOpenDossiers}
              title="纸质档案 · 打开检视"
              className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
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

      {/* Bottom-Right: Classic Compact CRPG Action Dock */}
      <nav
        aria-label="主行动栏"
        className="pointer-events-auto crpg-hud-plate px-1.5 py-1.5 flex items-center gap-1 overflow-x-auto max-w-full"
      >
        {/* Primary Anchor: Truth Web */}
        <DockTile
          label="图谱"
          hotkey="M"
          badge={unverifiedCanvasCount > 0 ? String(unverifiedCanvasCount) : undefined}
          badgeTone="dark"
          primary
          title="真相图谱 [M]"
          onClick={onOpenCanvas}
          icon={<CrpgTruthWebIcon className="w-[18px] h-[18px]" />}
        />

        <DockTile
          label="档案"
          hotkey="D"
          badge={pendingDossierPassages > 0 ? String(pendingDossierPassages) : undefined}
          badgeTone="amber"
          highlight={pendingDossierPassages > 0}
          title="资料检视 [D]"
          onClick={onOpenDossiers}
          icon={<CrpgDossierIcon className="w-[18px] h-[18px] text-[#c59b45]" />}
        />

        <DockTile
          label="角色"
          hotkey="C"
          badge={traitPoints > 0 ? `+${traitPoints}` : undefined}
          badgeTone="crimson"
          title="角色与声望 [C]"
          onClick={onOpenCharacter}
          icon={<CrpgCharacterIcon className="w-[18px] h-[18px] text-[#d4c4a2]" />}
        />

        <DockTile
          label="任务"
          hotkey="J"
          badge={uncompletedBranchCount > 0 ? String(uncompletedBranchCount) : undefined}
          badgeTone="amber"
          title="分歧任务 [J]"
          onClick={onOpenTasks}
          icon={<CrpgQuestIcon className="w-[18px] h-[18px] text-[#d4c4a2]" />}
        />

        <DockTile
          label="商铺"
          hotkey="B"
          title="装备与黑市情报 [B]"
          onClick={onOpenShop}
          icon={<CrpgSatchelIcon className="w-[18px] h-[18px] text-[#d4c4a2]" />}
        />

        <DockTile
          label="人物"
          hotkey="N"
          title="人物日程与档案 [N]"
          onClick={onOpenDictionary}
          icon={<CrpgRosterIcon className="w-[18px] h-[18px] text-[#d4c4a2]" />}
        />

        <DockTile
          label="行记"
          hotkey="L"
          active={chronicleActive}
          title="深夜行记 [L]"
          onClick={onToggleChronicle}
          icon={
            <CrpgChronicleIcon
              className={`w-[18px] h-[18px] ${chronicleActive ? 'text-[#8c2e26]' : 'text-[#d4c4a2]'}`}
            />
          }
        />

        <div aria-hidden="true" className="w-px h-9 bg-[#c59b45]/25 mx-0.5 shrink-0" />

        {/* Quiet Icon-Only Utility Strip */}
        <div className="flex items-center gap-0.5 shrink-0">
          {onOpenTutorial && (
            <UtilIconBtn title="新手调查手册" onClick={onOpenTutorial}>
              <BookOpen className="w-3.5 h-3.5 text-[#dfb868]" />
            </UtilIconBtn>
          )}
          <UtilIconBtn title="存读档" onClick={onOpenSaves}>
            <Save className="w-3.5 h-3.5 text-[#c59b45]" />
          </UtilIconBtn>
          <UtilIconBtn title={audioMuted ? '音频（已静音）' : '音频设置'} onClick={onOpenAudio}>
            {audioMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#c85a4f]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#c59b45]" />
            )}
          </UtilIconBtn>
          <UtilIconBtn
            title="配置工坊"
            highlight={customConfigActive}
            onClick={onOpenConfigStudio}
          >
            <FileJson className="w-3.5 h-3.5 text-[#c59b45]" />
          </UtilIconBtn>
          <UtilIconBtn title="返回标题" onClick={onReturnTitle}>
            <LogOut className="w-3.5 h-3.5 text-[#a99f8c]" />
          </UtilIconBtn>
        </div>
      </nav>
    </div>
  );
};

interface DockTileProps {
  label: string;
  hotkey: string;
  icon: React.ReactNode;
  title: string;
  badge?: string;
  badgeTone?: 'dark' | 'amber' | 'crimson';
  primary?: boolean;
  highlight?: boolean;
  active?: boolean;
  onClick: () => void;
}

const DockTile: React.FC<DockTileProps> = ({
  label,
  hotkey,
  icon,
  title,
  badge,
  badgeTone = 'amber',
  primary,
  highlight,
  active,
  onClick,
}) => {
  const badgeClass =
    badgeTone === 'dark'
      ? 'bg-[#171411] text-[#f3d184] border border-[#c59b45]/80'
      : badgeTone === 'crimson'
      ? 'bg-[#8c2e26] text-[#faf2e1]'
      : 'bg-[#c59b45] text-[#171411]';

  const shellClass = primary
    ? 'vermilion-ribbon border border-[#f1e7d2]/35 text-[#faf2e1] hover:brightness-110'
    : active
    ? 'bg-[#e5d8bc] text-[#191612] border border-[#f4ebd6] font-bold'
    : highlight
    ? 'crpg-dock-btn border-[#c59b45]/80 text-[#f3dfb6]'
    : 'crpg-dock-btn text-[#dfd5bf]';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`relative h-[50px] min-w-[54px] px-2 transition-colors flex flex-col items-center justify-center gap-0.5 shrink-0 ${shellClass}`}
    >
      <span
        className={`absolute top-0.5 left-1 text-[8.5px] font-mono-num leading-none ${
          primary ? 'text-[#f6eedb]/65' : active ? 'text-[#5b5244]' : 'text-[#877c69]'
        }`}
      >
        {hotkey}
      </span>
      {badge && (
        <span
          className={`absolute top-0.5 right-0.5 px-1 text-[9.5px] font-mono-num font-bold leading-tight ${badgeClass}`}
        >
          {badge}
        </span>
      )}
      {icon}
      <span className="text-[10.5px] font-medium whitespace-nowrap leading-none">{label}</span>
    </button>
  );
};

const UtilIconBtn: React.FC<{
  title: string;
  highlight?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, highlight, onClick, children }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className={`h-[34px] w-[30px] flex items-center justify-center border transition-colors ${
      highlight
        ? 'bg-[#2c2215] border-[#c59b45]/75'
        : 'bg-transparent border-transparent hover:bg-[#2a231c] hover:border-[#c59b45]/35'
    }`}
  >
    {children}
  </button>
);
