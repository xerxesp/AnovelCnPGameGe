import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Scale, X } from 'lucide-react';
import type { FactionId } from '../data/gameData';
import {
  FACTION_VISUALS,
  type BondTierIndex,
  type TruthBondSummary,
} from '../data/truthBond';
import {
  ACTIVE_SKILL_COUNT,
  CHAOS_SKILL_MAP,
  COMBAT_SKILL_MAP,
  computeSkillPointTotals,
  getChaosSkillForFaction,
  getCombatSkillsForFaction,
  getFactionPrivilegeList,
  isChaosSkillUnlocked,
  isCombatSkillUnlocked,
  isFactionPrivilegeEnabled,
  isPrivilegePurchased,
  isPrivilegeTierReached,
  type ChaosSkillId,
  type CombatSkillId,
  type SkillArchiveState,
} from '../data/skillArchive';
import { playClick, playErrorTone, playWaxSealClasp } from '../utils/sound';
import { SkillWoodcutArt, type SkillArtKey } from './SkillWoodcutArt';

export type PosterNodeSelection =
  | { kind: 'combat'; id: CombatSkillId }
  | { kind: 'chaos'; id: ChaosSkillId }
  | { kind: 'chaos_pending' }
  | { kind: 'privilege'; faction: FactionId; tier: BondTierIndex };

interface SkillArchiveModalProps {
  open: boolean;
  initialFocus?: PosterNodeSelection | null;
  readOnlyInCombat?: boolean;
  bondSummary: TruthBondSummary;
  skillArchive: SkillArchiveState;
  onUnlockCombatSkill: (skillId: CombatSkillId) => void;
  onUnlockChaosSkill: (chaosId: ChaosSkillId) => void;
  onUnlockPrivilege: (faction: FactionId, tier: BondTierIndex) => void;
  onClose: () => void;
}

/** Exact column order matching the 1948 retro dossier mockup: O · I · E · D */
const POSTER_COLUMN_ORDER: FactionId[] = ['order', 'innovation', 'economy', 'doubt'];

const CIRCLED_NUMBERS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'] as const;

const COL_DELAY_CLASS = [
  '[animation-delay:0ms]',
  '[animation-delay:55ms]',
  '[animation-delay:110ms]',
  '[animation-delay:165ms]',
] as const;

const COLUMN_THEME: Record<
  FactionId,
  {
    letter: string;
    name: string;
    headerBg: string;
    headerBorder: string;
    sheetBg: string;
    sheetBorder: string;
    spineLine: string;
    spineBg: string;
    spineText: string;
    spineFlowBg: string;
    spineBeadBg: string;
    spineLitLine: string;
    connectorActive: string;
    cardBg: string;
    cardBorder: string;
    cardHover: string;
    divider: string;
    letterBoxBg: string;
    selectedRing: string;
  }
> = {
  order: {
    letter: 'O',
    name: '秩序',
    headerBg: 'bg-[#345673]',
    headerBorder: 'border-[#1d3244]',
    sheetBg: 'bg-[#f2ebda]',
    sheetBorder: 'border-[#8f816a]',
    spineLine: 'bg-[#b3a68e]',
    spineBg: 'bg-[#efe7d3]',
    spineText: 'text-[#314a60]',
    spineFlowBg: 'bg-[linear-gradient(to_bottom,rgba(47,99,69,0.78)_0%,rgba(198,154,62,0.85)_34%,transparent_58%)]',
    spineBeadBg: 'bg-[linear-gradient(to_bottom,transparent_0%,rgba(61,123,90,0.45)_45%,rgba(222,178,79,0.95)_86%,#fff2cb_100%)] shadow-[0_3px_8px_rgba(205,158,58,0.75)]',
    spineLitLine: 'bg-[linear-gradient(to_bottom,#285741_0%,#b88a32_52%,#2f6345_100%)]',
    connectorActive: 'bg-[#345673]',
    cardBg: 'bg-[#f8f3e6]',
    cardBorder: 'border-[#bfb196]',
    cardHover: 'hover:bg-[#fffaf0]',
    divider: 'border-[#b9aa8f]',
    letterBoxBg: 'bg-[#264259]',
    selectedRing: 'ring-2 ring-[#8c2e26] border-[#8c2e26]',
  },
  innovation: {
    letter: 'I',
    name: '创新',
    headerBg: 'bg-[#455e4c]',
    headerBorder: 'border-[#25362a]',
    sheetBg: 'bg-[#f2ebda]',
    sheetBorder: 'border-[#8f816a]',
    spineLine: 'bg-[#b3a68e]',
    spineBg: 'bg-[#efe7d3]',
    spineText: 'text-[#354c3b]',
    spineFlowBg: 'bg-[linear-gradient(to_bottom,rgba(47,104,74,0.8)_0%,rgba(204,158,64,0.84)_36%,transparent_60%)]',
    spineBeadBg: 'bg-[linear-gradient(to_bottom,transparent_0%,rgba(61,133,94,0.5)_45%,rgba(224,180,82,0.95)_86%,#fff2cb_100%)] shadow-[0_3px_8px_rgba(61,133,94,0.7)]',
    spineLitLine: 'bg-[linear-gradient(to_bottom,#285741_0%,#b88a32_52%,#2f6345_100%)]',
    connectorActive: 'bg-[#455e4c]',
    cardBg: 'bg-[#f8f3e6]',
    cardBorder: 'border-[#bfb196]',
    cardHover: 'hover:bg-[#fffaf0]',
    divider: 'border-[#b9aa8f]',
    letterBoxBg: 'bg-[#324738]',
    selectedRing: 'ring-2 ring-[#8c2e26] border-[#8c2e26]',
  },
  economy: {
    letter: 'E',
    name: '经济',
    headerBg: 'bg-[#9c7939]',
    headerBorder: 'border-[#61481b]',
    sheetBg: 'bg-[#f2e2b7]',
    sheetBorder: 'border-[#9e7d3d]',
    spineLine: 'bg-[#bfa368]',
    spineBg: 'bg-[#f3e5bf]',
    spineText: 'text-[#6c4f19]',
    spineFlowBg: 'bg-[linear-gradient(to_bottom,rgba(196,144,44,0.88)_0%,rgba(47,99,69,0.72)_38%,transparent_62%)]',
    spineBeadBg: 'bg-[linear-gradient(to_bottom,transparent_0%,rgba(196,144,44,0.48)_42%,rgba(240,198,98,0.96)_86%,#fff7d6_100%)] shadow-[0_3px_9px_rgba(196,141,41,0.85)]',
    spineLitLine: 'bg-[linear-gradient(to_bottom,#9c7426_0%,#2f6345_52%,#c49434_100%)]',
    connectorActive: 'bg-[#9c7939]',
    cardBg: 'bg-[#f8edd0]',
    cardBorder: 'border-[#c2a467]',
    cardHover: 'hover:bg-[#fff6dc]',
    divider: 'border-[#bfa168]',
    letterBoxBg: 'bg-[#7d5e25]',
    selectedRing: 'ring-2 ring-[#8c2e26] border-[#8c2e26]',
  },
  doubt: {
    letter: 'D',
    name: '质疑',
    headerBg: 'bg-[#7c2d26]',
    headerBorder: 'border-[#4a1813]',
    sheetBg: 'bg-[#f2ebda]',
    sheetBorder: 'border-[#8f816a]',
    spineLine: 'bg-[#b3a68e]',
    spineBg: 'bg-[#efe7d3]',
    spineText: 'text-[#6b2620]',
    spineFlowBg: 'bg-[linear-gradient(to_bottom,rgba(150,52,44,0.76)_0%,rgba(198,154,62,0.82)_36%,transparent_60%)]',
    spineBeadBg: 'bg-[linear-gradient(to_bottom,transparent_0%,rgba(163,56,46,0.45)_45%,rgba(222,178,79,0.94)_86%,#fff2cb_100%)] shadow-[0_3px_8px_rgba(198,148,60,0.72)]',
    spineLitLine: 'bg-[linear-gradient(to_bottom,#285741_0%,#b88a32_52%,#2f6345_100%)]',
    connectorActive: 'bg-[#7c2d26]',
    cardBg: 'bg-[#f8f3e6]',
    cardBorder: 'border-[#bfb196]',
    cardHover: 'hover:bg-[#fffaf0]',
    divider: 'border-[#b9aa8f]',
    letterBoxBg: 'bg-[#5c1e18]',
    selectedRing: 'ring-2 ring-[#8c2e26] border-[#8c2e26]',
  },
};

function isSameSelection(a: PosterNodeSelection, b: PosterNodeSelection): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'combat' && b.kind === 'combat') return a.id === b.id;
  if (a.kind === 'chaos' && b.kind === 'chaos') return a.id === b.id;
  if (a.kind === 'chaos_pending' && b.kind === 'chaos_pending') return true;
  if (a.kind === 'privilege' && b.kind === 'privilege') {
    return a.faction === b.faction && a.tier === b.tier;
  }
  return false;
}

function getSelectionRowKey(sel: PosterNodeSelection): string {
  if (sel.kind === 'combat') return `combat_${sel.id}`;
  if (sel.kind === 'chaos') return `chaos_${sel.id}`;
  if (sel.kind === 'chaos_pending') return 'chaos_pending';
  return `${sel.faction}_t${sel.tier}`;
}

function getSelectionFaction(sel: PosterNodeSelection): FactionId {
  if (sel.kind === 'combat') return COMBAT_SKILL_MAP[sel.id].associatedFaction;
  if (sel.kind === 'chaos') return CHAOS_SKILL_MAP[sel.id].associatedFaction;
  if (sel.kind === 'chaos_pending') return 'economy';
  return sel.faction;
}

function getPrivilegeArtKey(faction: FactionId, tier: BondTierIndex): SkillArtKey {
  return `${faction}_t${tier}` as SkillArtKey;
}

function getChaosSubtitle(chaosId: ChaosSkillId): string {
  if (chaosId === 'power_chaos') return '拆解指挥链 · 战中瓦解';
  if (chaosId === 'physical_chaos') return '地图设施破坏 QTE';
  return '挑拨离间 · 舆论事件';
}

/** Small antique brass/steel paperclip sitting at top edges of pinned dossier sheets */
const MetalPaperclip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 18 38"
    className={`w-[12px] h-[25px] pointer-events-none select-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] ${className}`}
    aria-hidden="true"
  >
    <path
      d="M5 10 V27 A4 4 0 0 0 13 27 V7 A3 3 0 0 0 7 7 V24 A1.5 1.5 0 0 0 10 24 V11"
      fill="none"
      stroke="#231c15"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M5 10 V27 A4 4 0 0 0 13 27 V7 A3 3 0 0 0 7 7 V24 A1.5 1.5 0 0 0 10 24 V11"
      fill="none"
      stroke="#b7aa94"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M7 7 V18 M13 8 V22"
      fill="none"
      stroke="#efe7d6"
      strokeWidth="0.6"
      strokeLinecap="round"
      opacity="0.7"
    />
  </svg>
);

/** Crisp 1948 woodcut radial engraving burst rendered behind a freshly stamped wax seal */
const StampEngravingBurst: React.FC = () => (
  <svg
    viewBox="0 0 80 80"
    className="pointer-events-none absolute left-1/2 top-1/2 w-[74px] h-[74px] -translate-x-1/2 -translate-y-1/2 z-0 animate-unlock-ripple"
    aria-hidden="true"
  >
    <circle
      cx="40"
      cy="40"
      r="19"
      fill="none"
      stroke="#b88935"
      strokeWidth="1.8"
      strokeDasharray="4 3"
      opacity="0.9"
    />
    <circle cx="40" cy="40" r="27" fill="none" stroke="#2f6b48" strokeWidth="1.1" opacity="0.65" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
      <line
        key={deg}
        x1="40"
        y1="14"
        x2="40"
        y2="4"
        stroke={deg % 90 === 0 ? '#a87522' : '#2f6b48'}
        strokeWidth="2.1"
        strokeLinecap="round"
        transform={`rotate(${deg} 40 40)`}
      />
    ))}
  </svg>
);

const WAX_PARTICLE_SPECS = [
  { cls: 'wax-p-0 w-1.5 h-1.5 rounded-full bg-[#b94238]' },
  { cls: 'wax-p-1 w-1.5 h-1.5 rotate-45 bg-[#d9aa4c]' },
  { cls: 'wax-p-2 w-1 h-1 rounded-full bg-[#3d7b5a]' },
  { cls: 'wax-p-3 w-1.5 h-1.5 rotate-45 bg-[#9e2f26]' },
  { cls: 'wax-p-4 w-1.5 h-1.5 rounded-full bg-[#e3bc65]' },
  { cls: 'wax-p-5 w-1 h-1 rounded-full bg-[#2f6345]' },
  { cls: 'wax-p-6 w-1.5 h-1.5 rotate-45 bg-[#c99535]' },
  { cls: 'wax-p-7 w-1.5 h-1.5 rounded-full bg-[#8f2921]' },
  { cls: 'wax-p-8 w-1.5 h-1.5 rounded-full bg-[#d4a546]' },
  { cls: 'wax-p-9 w-1 h-1 rotate-45 bg-[#468b66]' },
  { cls: 'wax-p-10 w-1.5 h-1.5 rounded-full bg-[#a8382f]' },
  { cls: 'wax-p-11 w-1 h-1 rounded-full bg-[#f4d78d]' },
] as const;

/** 12-way wax droplet, antique brass dust, and ink shard scatter on stamp impact */
const WaxParticleBurst: React.FC = () => (
  <span
    className="pointer-events-none absolute left-1/2 top-1/2 w-0 h-0 z-30"
    aria-hidden="true"
  >
    {WAX_PARTICLE_SPECS.map((p, idx) => (
      <span
        key={idx}
        className={`absolute -left-[2.5px] -top-[2.5px] shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${p.cls}`}
      />
    ))}
  </span>
);

/** Luminous brass-verdigris dust motes drifting softly along a freshly energized spine */
const SpineLuminousTrail: React.FC = () => (
  <span className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
    <span className="absolute left-1/2 top-[18%] w-1.5 h-1.5 rounded-full bg-[#e6be62] shadow-[0_0_6px_rgba(230,190,98,0.9)] animate-spine-mote-l" />
    <span className="absolute left-1/2 top-[34%] w-1 h-1 rotate-45 bg-[#468b66] shadow-[0_0_5px_rgba(70,139,102,0.85)] animate-spine-mote-r [animation-delay:60ms]" />
    <span className="absolute left-1/2 top-[48%] w-1.5 h-1.5 rounded-full bg-[#fff1c6] shadow-[0_0_7px_rgba(240,198,98,0.95)] animate-spine-mote-u [animation-delay:110ms]" />
    <span className="absolute left-1/2 top-[62%] w-1 h-1 rounded-full bg-[#d4a442] shadow-[0_0_5px_rgba(212,164,66,0.85)] animate-spine-mote-l [animation-delay:140ms]" />
    <span className="absolute left-1/2 top-[76%] w-1.5 h-1.5 rotate-45 bg-[#387556] shadow-[0_0_6px_rgba(56,117,86,0.85)] animate-spine-mote-r [animation-delay:190ms]" />
  </span>
);

/** Circular crimson / forest-green wax seal badge matching the poster mockup */
const WaxSealBadge: React.FC<{ variant: 'cost' | 'stamped'; justStamped?: boolean }> = ({
  variant,
  justStamped = false,
}) => {
  if (variant === 'stamped') {
    return (
      <span className="relative flex items-center justify-center">
        {justStamped && <StampEngravingBurst />}
        {justStamped && <WaxParticleBurst />}
        <span
          className={`relative z-10 w-7 h-7 rounded-full bg-[radial-gradient(circle_at_35%_30%,#3d7b5a_0%,#25523b_65%,#193727_100%)] border border-[#142c1f] ring-1 ring-inset ring-[#6fb38c]/50 shadow-[0_2px_4px_rgba(0,0,0,0.42)] flex items-center justify-center text-[#f3ead4] ${
            justStamped ? 'animate-wax-slam' : ''
          }`}
          aria-label="已落印"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.8]" />
        </span>
      </span>
    );
  }
  return (
    <span
      className="w-8 h-8 rounded-full bg-[radial-gradient(circle_at_32%_28%,#b94238_0%,#8f2921_62%,#5e1712_100%)] border border-[#4a120e] ring-1 ring-inset ring-[#e58e7e]/45 flex items-center justify-center font-mono-num text-[10px] font-extrabold text-[#fff2dc] leading-none tracking-tight animate-wax-breathe"
      aria-label="消耗 1 点"
    >
      1点
    </span>
  );
};

export const SkillArchiveModal: React.FC<SkillArchiveModalProps> = ({
  open,
  initialFocus = null,
  readOnlyInCombat = false,
  bondSummary,
  skillArchive,
  onUnlockCombatSkill,
  onUnlockChaosSkill,
  onUnlockPrivilege,
  onClose,
}) => {
  const [selected, setSelected] = useState<PosterNodeSelection>({
    kind: 'combat',
    id: 'distraction',
  });
  const [confirmArmed, setConfirmArmed] = useState(false);
  const [unlockBurst, setUnlockBurst] = useState<{
    rowKey: string;
    faction: FactionId;
    nonce: number;
  } | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setConfirmArmed(false);
    setUnlockBurst(null);
    if (initialFocus) {
      setSelected(initialFocus);
      return;
    }
    setSelected((prev) => prev ?? { kind: 'combat', id: 'distraction' });
  }, [open, initialFocus]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const totals = useMemo(() => computeSkillPointTotals(skillArchive), [skillArchive]);

  const activeUnlockedCount =
    skillArchive.unlockedCombatSkills.length +
    skillArchive.unlockedChaosSkills.length +
    skillArchive.unlockedPrivileges.filter((k) => k.startsWith('economy_')).length;

  const inspector = useMemo(() => {
    if (selected.kind === 'combat') {
      const def = COMBAT_SKILL_MAP[selected.id];
      const col = COLUMN_THEME[def.associatedFaction];
      const unlocked = isCombatSkillUnlocked(skillArchive, def.id);
      const canPurchase = !readOnlyInCombat && !unlocked && totals.available >= 1;
      return {
        title: def.name,
        badge: `${col.letter} · 招式 · [${def.hotkey}]`,
        prerequisite: '无 T 级前置 · 消耗 1 点（基础四项免费）',
        summary: def.summary,
        detail: def.detail,
        artKey: def.id as SkillArtKey,
        artMuted: false,
        state: unlocked
          ? 'unlocked'
          : readOnlyInCombat
          ? 'readonly'
          : canPurchase
          ? 'available'
          : 'insufficient',
        actionLabel: unlocked
          ? '已永久落印'
          : readOnlyInCombat
          ? '战后可落印'
          : canPurchase
          ? '消耗 1 点 · 永久落印'
          : '缺 1 技艺点',
        canPurchase,
      };
    }
    if (selected.kind === 'chaos') {
      const def = CHAOS_SKILL_MAP[selected.id];
      const col = COLUMN_THEME[def.associatedFaction];
      const unlocked = isChaosSkillUnlocked(skillArchive, def.id);
      const canPurchase = !readOnlyInCombat && !unlocked && totals.available >= 1;
      return {
        title: def.name,
        badge: `${col.letter} · 混乱`,
        prerequisite: '无 T 级前置 · 解锁地图主动触发',
        summary: def.summary,
        detail: def.detail,
        artKey: def.id as SkillArtKey,
        artMuted: false,
        state: unlocked
          ? 'unlocked'
          : readOnlyInCombat
          ? 'readonly'
          : canPurchase
          ? 'available'
          : 'insufficient',
        actionLabel: unlocked
          ? '已永久落印'
          : readOnlyInCombat
          ? '战后可落印'
          : canPurchase
          ? '消耗 1 点 · 永久落印'
          : '缺 1 技艺点',
        canPurchase,
      };
    }
    if (selected.kind === 'chaos_pending') {
      return {
        title: '经济混乱位 · 待定',
        badge: 'E · 预留槽',
        prerequisite: '暂未实装',
        summary: '经济阵营的专属混乱能力尚未定稿，当前保留为空位以待后续版本扩充。',
        detail: '此槽位不消耗档案技艺点。',
        artKey: null as SkillArtKey | null,
        artMuted: true,
        state: 'pending' as const,
        actionLabel: '暂未开放',
        canPurchase: false,
      };
    }
    const { faction, tier } = selected;
    const col = COLUMN_THEME[faction];
    const priv = getFactionPrivilegeList(faction).find((p) => p.tier === tier)!;
    const enabled = isFactionPrivilegeEnabled(faction);
    const reached = isPrivilegeTierReached(bondSummary, faction, tier);
    const purchased = isPrivilegePurchased(skillArchive, faction, tier);
    const canPurchase =
      enabled && reached && !purchased && !readOnlyInCombat && totals.available >= 1;
    return {
      title: priv.title,
      badge: `${col.letter} · 特权 · T${tier}`,
      prerequisite: !enabled
        ? '暂缓实装（晋升仍正常 +1 技艺点）'
        : reached
        ? `已达经济 T${tier}（需 ${priv.threshold} 张结局卡）`
        : `需经济 T${tier}（${bondSummary.byFaction.economy.effectiveCount}/${priv.threshold} 张）`,
      summary: priv.effect,
      detail: !enabled
        ? '本阵营 T1–T5 暂不开放耗点激活。'
        : '激活后立即永久生效。',
      artKey: getPrivilegeArtKey(faction, tier),
      artMuted: !enabled,
      state: !enabled
        ? 'suspended'
        : purchased
        ? 'unlocked'
        : !reached
        ? 'locked_tier'
        : readOnlyInCombat
        ? 'readonly'
        : canPurchase
        ? 'available'
        : 'insufficient',
      actionLabel: !enabled
        ? '暂缓 · 不耗点'
        : purchased
        ? '已落印生效'
        : !reached
        ? `需先达 T${tier}`
        : readOnlyInCombat
        ? '战后可激活'
        : canPurchase
        ? '消耗 1 点 · 永久激活'
        : '缺 1 技艺点',
      canPurchase,
    };
  }, [selected, skillArchive, bondSummary, readOnlyInCombat, totals.available]);

  // Never render when closed (prevents floating over the main menu)
  if (!open) return null;

  const selectedRowKey = getSelectionRowKey(selected);
  const selectedJustUnlocked = unlockBurst !== null && unlockBurst.rowKey === selectedRowKey;

  const handleSelect = (next: PosterNodeSelection) => {
    playClick(520);
    setSelected(next);
    setConfirmArmed(false);
  };

  const triggerUnlockVfx = (sel: PosterNodeSelection) => {
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    setUnlockBurst({
      rowKey: getSelectionRowKey(sel),
      faction: getSelectionFaction(sel),
      nonce: Date.now(),
    });
    burstTimerRef.current = window.setTimeout(() => {
      setUnlockBurst(null);
      burstTimerRef.current = null;
    }, 1150);
  };

  const handleTriggerUnlock = () => {
    if (!inspector.canPurchase) {
      playErrorTone();
      return;
    }
    if (!confirmArmed) {
      playClick(600);
      setConfirmArmed(true);
      return;
    }
    if (selected.kind === 'combat') {
      onUnlockCombatSkill(selected.id);
      playWaxSealClasp('combat');
    } else if (selected.kind === 'chaos') {
      onUnlockChaosSkill(selected.id);
      playWaxSealClasp('chaos');
    } else if (selected.kind === 'privilege') {
      onUnlockPrivilege(selected.faction, selected.tier);
      playWaxSealClasp('privilege');
    }
    triggerUnlockVfx(selected);
    setConfirmArmed(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0d0b08]/90 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="技艺档案"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Shared Walnut Frame & Brass Border Shell matching TruthCanvasModal / DossierInspectorModal / CharacterModal */}
      <div className="w-full h-full max-w-[1440px] max-h-[920px] walnut-frame border border-[#c59b45]/35 shadow-[0_24px_64px_rgba(0,0,0,0.82)] p-1.5 sm:p-2 flex flex-col overflow-hidden animate-fade-slide">
        <div className="flex-1 min-h-0 border border-[#c59b45]/28 flex flex-col overflow-hidden bg-[#1e1812]">
          {/* Concise Top Masthead matching TruthCanvas / Dossier / Character */}
          <header className="shrink-0 broadsheet-masthead text-[#f1e7d2] px-4 py-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 shrink-0 bg-[#18130e] border border-[#c59b45]/55 flex items-center justify-center text-[#dfb868]">
                <Scale className="w-4 h-4" />
              </div>
              <h2 className="font-display text-lg font-bold tracking-wide text-[#f6eedb] whitespace-nowrap shrink-0">
                技艺档案
              </h2>
              <div className="flex items-center gap-2 text-xs text-[#cbbda4] font-mono-num whitespace-nowrap tabular-nums">
                <span className={totals.available > 0 ? 'text-[#f2d282] font-bold' : ''}>
                  可用 {totals.available} 点
                </span>
                <span aria-hidden="true">/</span>
                <span>
                  已印 {activeUnlockedCount}/{ACTIVE_SKILL_COUNT}
                </span>
                {readOnlyInCombat && (
                  <>
                    <span aria-hidden="true" className="hidden sm:inline">/</span>
                    <span className="hidden sm:inline text-[#ef8e85] font-bold">交锋查阅</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden lg:flex items-center gap-3 text-[11px] text-[#cbbda4] pr-2 border-r border-[#5c4c39]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[#2e6346] border border-[#8ec5a6]/55" />
                  已印
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[#962d24] border border-[#f0c7a4]/65" />
                  可点
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[#d9cfba] border border-[#7c6f5a]" />
                  未锁
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[#463a2e] border border-dashed border-[#c7b99e]" />
                  暂缓
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClick(420);
                  onClose();
                }}
                className="px-2.5 py-1.5 text-xs font-semibold bg-[#231d17] border border-[#c59b45]/30 text-[#e6dac3] hover:bg-[#8c2e26] hover:border-[#dfb868] transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                title="关闭 [Esc]"
              >
                <span>关闭</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* Scrollable 4-Column Pinned Dossier Poster Canvas (O · I · E · D) */}
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 pt-4 pb-3 sm:px-4 sm:pt-5 sm:pb-3.5 bg-[radial-gradient(ellipse_at_50%_15%,#443628_0%,#2b2219_62%,#1c1610_100%)]">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 items-stretch">
              {POSTER_COLUMN_ORDER.map((fid, colIdx) => {
                const theme = COLUMN_THEME[fid];
                const vis = FACTION_VISUALS[fid];
                const st = bondSummary.byFaction[fid];
                const combatSkills = getCombatSkillsForFaction(fid);
                const chaosSkill = getChaosSkillForFaction(fid);
                const privList = getFactionPrivilegeList(fid);
                const enabled = isFactionPrivilegeEnabled(fid);

                const colUnlockedCount =
                  combatSkills.filter((s) => isCombatSkillUnlocked(skillArchive, s.id)).length +
                  (chaosSkill && isChaosSkillUnlocked(skillArchive, chaosSkill.id) ? 1 : 0) +
                  (enabled
                    ? privList.filter((p) => isPrivilegePurchased(skillArchive, fid, p.tier)).length
                    : 0);

                type ColumnRow = {
                  key: string;
                  groupStart?: boolean;
                  node: PosterNodeSelection;
                  tag: string;
                  title: string;
                  subtitle?: string;
                  artKey: SkillArtKey | null;
                  state:
                    | 'unlocked'
                    | 'available'
                    | 'insufficient'
                    | 'suspended'
                    | 'locked_tier'
                    | 'pending'
                    | 'readonly';
                  tierThreshold?: number;
                };

                const rows: ColumnRow[] = [];

                combatSkills.forEach((sk) => {
                  const unlocked = isCombatSkillUnlocked(skillArchive, sk.id);
                  const canUnlock = !unlocked && !readOnlyInCombat && totals.available >= 1;
                  rows.push({
                    key: `combat_${sk.id}`,
                    node: { kind: 'combat', id: sk.id },
                    tag: `[招式] [${sk.hotkey}] ${sk.apCost}AP`,
                    title: unlocked
                      ? sk.name.replace(' / 请喝', '')
                      : `${sk.name.replace(' / 请喝', '')} · 1点`,
                    artKey: sk.id as SkillArtKey,
                    state: unlocked
                      ? 'unlocked'
                      : readOnlyInCombat
                      ? 'readonly'
                      : canUnlock
                      ? 'available'
                      : 'insufficient',
                  });
                });

                if (chaosSkill) {
                  const unlocked = isChaosSkillUnlocked(skillArchive, chaosSkill.id);
                  const canUnlock = !unlocked && !readOnlyInCombat && totals.available >= 1;
                  rows.push({
                    key: `chaos_${chaosSkill.id}`,
                    groupStart: true,
                    node: { kind: 'chaos', id: chaosSkill.id },
                    tag: '[混乱]',
                    title: unlocked ? chaosSkill.shortTitle : `${chaosSkill.shortTitle} · 1点`,
                    subtitle: getChaosSubtitle(chaosSkill.id),
                    artKey: chaosSkill.id as SkillArtKey,
                    state: unlocked
                      ? 'unlocked'
                      : readOnlyInCombat
                      ? 'readonly'
                      : canUnlock
                      ? 'available'
                      : 'insufficient',
                  });
                } else {
                  rows.push({
                    key: 'chaos_pending',
                    groupStart: true,
                    node: { kind: 'chaos_pending' },
                    tag: '[混乱]',
                    title: '经济混乱 · 待定',
                    subtitle: '预留槽位 · 暂不耗点',
                    artKey: null,
                    state: 'pending',
                  });
                }

                privList.forEach((priv, idx) => {
                  const reached = isPrivilegeTierReached(bondSummary, fid, priv.tier);
                  const purchased = isPrivilegePurchased(skillArchive, fid, priv.tier);
                  const canUnlock =
                    enabled && reached && !purchased && !readOnlyInCombat && totals.available >= 1;
                  const shortName = priv.title.replace(/^.+?·\s*/, '');
                  rows.push({
                    key: `${fid}_t${priv.tier}`,
                    groupStart: idx === 0,
                    node: { kind: 'privilege', faction: fid, tier: priv.tier },
                    tag: `[特权 · T${priv.tier}]`,
                    title:
                      !enabled || purchased || !reached
                        ? `T${priv.tier} ${shortName}`
                        : `T${priv.tier} ${shortName} · 1点`,
                    artKey: getPrivilegeArtKey(fid, priv.tier),
                    state: !enabled
                      ? 'suspended'
                      : purchased
                      ? 'unlocked'
                      : !reached
                      ? 'locked_tier'
                      : readOnlyInCombat
                      ? 'readonly'
                      : canUnlock
                      ? 'available'
                      : 'insufficient',
                    tierThreshold: priv.threshold,
                  });
                });

                const hasLiveConduit = rows.some(
                  (r) => r.state === 'unlocked' || r.state === 'available'
                );
                const colJustSurged = unlockBurst?.faction === fid;

                return (
                  <section
                    key={fid}
                    className={`relative border ${theme.sheetBorder} ${theme.sheetBg} flex flex-col shadow-[0_10px_24px_rgba(0,0,0,0.52),inset_0_0_24px_rgba(148,118,68,0.12)] animate-dossier-col ${COL_DELAY_CLASS[colIdx]}`}
                  >
                    {/* Antique metal paperclips pinned to top edge */}
                    <MetalPaperclip className="absolute -top-[12px] left-[18%] z-20 -rotate-[4deg]" />
                    <MetalPaperclip className="absolute -top-[12px] right-[18%] z-20 rotate-[3deg]" />

                    {/* Inner recoil wrapper so column entrance animation never replays on unlock */}
                    <div
                      key={colJustSurged ? `recoil-${unlockBurst?.nonce}` : 'steady'}
                      className={`flex flex-col flex-1 ${colJustSurged ? 'animate-desk-recoil' : ''}`}
                    >
                    {/* Colored Header Banner */}
                    <header
                      className={`${theme.headerBg} border-b-2 ${theme.headerBorder} text-[#f8f0dc] px-3 pt-3 pb-2 flex items-center justify-between gap-2`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 ${theme.letterBoxBg} border border-[#f5e7c6]/70 flex items-center justify-center font-display text-[23px] font-bold leading-none shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]`}
                        >
                          {theme.letter}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-[16px] font-bold tracking-[0.08em] leading-tight truncate">
                            {theme.letter} · {theme.name}
                          </h3>
                          <div className="font-mono-num text-[10px] text-[#f5e9ce]/85 tabular-nums mt-0.5 truncate">
                            {st.isOverridden
                              ? `调试 T${st.highestTier}`
                              : `T${st.highestTier} · ${st.realCount}张`}
                            {' · '}
                            {enabled ? '现役' : '暂缓'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono-num text-[10.5px] font-bold px-2 py-0.5 border tabular-nums transition-colors ${
                          colJustSurged
                            ? 'bg-[#2f6345] border-[#f2d282] text-[#fff6dc]'
                            : 'bg-[#1c1610]/35 border-[#f5e8cc]/35'
                        }`}
                      >
                        已印 {colUnlockedCount}
                      </span>
                    </header>

                    {/* Numbered Vertical Animated Conduit Spine + Woodcut Vignette Card Stack */}
                    <div className="relative px-2 py-2 flex-1 flex flex-col gap-1.5">
                      {/* Multi-layer animated verdigris-brass spine rail */}
                      <div
                        className="pointer-events-none absolute left-[17px] top-5 bottom-5 w-[2px] animate-spine-draw"
                        aria-hidden="true"
                      >
                        {/* Base engraved hairline */}
                        <div className={`absolute inset-0 ${theme.spineLine} opacity-60`} />
                        {/* Subtle breathing ambient verdigris-brass halo for active columns */}
                        {colUnlockedCount > 0 && (
                          <div className="absolute -inset-x-[1px] inset-y-0 bg-[linear-gradient(to_bottom,rgba(47,99,69,0.22),rgba(196,152,62,0.34),rgba(47,99,69,0.22))] animate-spine-segment-glow rounded-full" />
                        )}
                        {/* Animated harmonic Bezier flowing dashes */}
                        {hasLiveConduit && (
                          <div
                            className={`absolute inset-0 ${theme.spineFlowBg} animate-spine-flow`}
                          />
                        )}
                        {/* Surge glow flash + drifting luminous motes on freshly unlocked column */}
                        {colJustSurged && (
                          <>
                            <div
                              key={unlockBurst?.nonce}
                              className="absolute -inset-x-[2px] inset-y-0 bg-gradient-to-b from-[#f6d98c] via-[#3d8b5e] to-[#f6d98c] shadow-[0_0_10px_rgba(218,173,76,0.72)] animate-spine-surge rounded-full"
                            />
                            <SpineLuminousTrail key={`motes-${unlockBurst?.nonce}`} />
                          </>
                        )}
                        {/* Traveling verdigris-brass comet gliding smoothly along active conduit */}
                        {hasLiveConduit && (
                          <span
                            className={`absolute left-1/2 w-[3.5px] h-[22px] rounded-full ${theme.spineBeadBg} animate-spine-bead ${COL_DELAY_CLASS[colIdx]}`}
                          />
                        )}
                        {/* Counter-phase ambient floating brass ember mote on columns with lit nodes */}
                        {colUnlockedCount > 0 && (
                          <span
                            className={`absolute left-1/2 w-[4px] h-[4px] rounded-full bg-[#f0ca72] shadow-[0_0_7px_rgba(240,202,114,0.95)] animate-spine-ember ${COL_DELAY_CLASS[colIdx]}`}
                          />
                        )}
                      </div>

                      {rows.map((row, idx) => {
                        const isSel = isSameSelection(selected, row.node);
                        const isJustUnlocked = unlockBurst?.rowKey === row.key;
                        const isMuted =
                          row.state === 'suspended' ||
                          row.state === 'pending' ||
                          row.state === 'locked_tier';
                        const prevUnlocked = idx > 0 && rows[idx - 1].state === 'unlocked';
                        const segmentLit = row.state === 'unlocked' && prevUnlocked;
                        const connectorColor = isJustUnlocked
                          ? '#d4a03a'
                          : row.state === 'unlocked'
                          ? '#2f6345'
                          : isSel
                          ? '#8c2e26'
                          : row.state === 'available'
                          ? '#b5842e'
                          : '#b3a68e';

                        return (
                          <div
                            key={row.key}
                            className={`relative flex items-center gap-1.5 ${
                              row.groupStart
                                ? `pt-1.5 mt-0.5 border-t border-dashed ${theme.divider}`
                                : ''
                            }`}
                          >
                            {/* Lit verdigris-brass connector segment above node when consecutive rows are unlocked */}
                            {idx > 0 && (segmentLit || isJustUnlocked) && (
                              <span
                                className={`pointer-events-none absolute left-[9px] -top-[9px] w-[2.5px] h-[22px] rounded-full z-0 ${
                                  isJustUnlocked
                                    ? 'bg-[#e6b952] shadow-[0_0_8px_rgba(230,185,82,0.85)] animate-spine-surge'
                                    : `${theme.spineLitLine} animate-spine-segment-glow`
                                }`}
                                aria-hidden="true"
                              />
                            )}

                            {/* Circled Spine Node + Curved SVG Bezier Drafting Connector + Rivet Pin */}
                            <div className="relative z-10 flex items-center shrink-0">
                              <span
                                className={`w-[19px] h-[19px] rounded-full flex items-center justify-center font-mono-num text-[11.5px] font-bold leading-none transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                  row.state === 'unlocked'
                                    ? 'bg-[radial-gradient(circle_at_35%_30%,#387454_0%,#214834_72%,#173224_100%)] text-[#f6ead0] ring-1 ring-[#d5ab54]/80 shadow-[0_0_7px_rgba(47,99,69,0.58),0_0_11px_rgba(198,154,62,0.28)]'
                                    : isSel
                                    ? 'bg-[#8c2e26] text-[#fff4de] ring-2 ring-[#c89635]/60 shadow-[0_0_7px_rgba(140,46,38,0.45)]'
                                    : row.state === 'available'
                                    ? `${theme.spineBg} text-[#8c2e26] ring-1 ring-[#b88632]/85 animate-spine-ready`
                                    : `${theme.spineBg} ${theme.spineText}`
                                }`}
                              >
                                {CIRCLED_NUMBERS[idx] ?? idx + 1}
                              </span>
                              {/* Curved Bezier drafting bracket bridging spine node → card rivet */}
                              <svg
                                viewBox="0 0 11 10"
                                className="w-[10px] h-[9px] shrink-0 overflow-visible"
                                aria-hidden="true"
                              >
                                <path
                                  d="M0 5 C3.5 5, 5.5 2.4, 9.5 5"
                                  fill="none"
                                  stroke={connectorColor}
                                  strokeWidth={
                                    isJustUnlocked || row.state === 'unlocked' || isSel ? '1.8' : '1.2'
                                  }
                                  strokeLinecap="round"
                                  className="animate-connector-draw transition-colors duration-300"
                                />
                                <circle
                                  cx="9.5"
                                  cy="5"
                                  r={isJustUnlocked || row.state === 'unlocked' ? '1.8' : '1.2'}
                                  fill={
                                    row.state === 'unlocked' || isJustUnlocked
                                      ? '#d9ae54'
                                      : isSel
                                      ? '#8c2e26'
                                      : connectorColor
                                  }
                                  className={
                                    row.state === 'unlocked' || row.state === 'available'
                                      ? 'animate-rivet-glint'
                                      : ''
                                  }
                                />
                              </svg>
                            </div>

                            {/* Wide Horizontal Card Button */}
                            <button
                              key={isJustUnlocked ? `shake-${unlockBurst?.nonce}` : row.key}
                              type="button"
                              onClick={() => handleSelect(row.node)}
                              className={`relative flex-1 min-w-0 border px-2 py-1.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer overflow-visible ${
                                row.state === 'unlocked'
                                  ? 'bg-[#e3ede0] border-[#426c52] text-[#1c3927]'
                                  : row.state === 'pending'
                                  ? 'border-dashed border-[#a69571] bg-[#ede2c4]/85 text-[#5c5140]'
                                  : row.state === 'suspended'
                                  ? 'bg-[#ece5d5] border-[#c2b59d] text-[#5e5445] hover:bg-[#f3ecdc]'
                                  : `${theme.cardBg} ${theme.cardBorder} ${theme.cardHover} text-[#1d1712]`
                              } ${isSel ? `${theme.selectedRing} shadow-[0_2px_8px_rgba(140,46,38,0.22)]` : ''} ${
                                isJustUnlocked ? 'animate-stamp-impact-shake z-20' : ''
                              }`}
                            >
                              {/* One-shot concentric unlock shockwave & gold sheen sweep */}
                              {isJustUnlocked && (
                                <>
                                  <span
                                    key={`ripple-${unlockBurst?.nonce}`}
                                    className="pointer-events-none absolute inset-0 border-2 border-[#c89635] animate-unlock-ripple z-20"
                                    aria-hidden="true"
                                  />
                                  <span
                                    className="pointer-events-none absolute inset-0 overflow-hidden z-10"
                                    aria-hidden="true"
                                  >
                                    <span
                                      key={`sheen-${unlockBurst?.nonce}`}
                                      className="block w-1/2 h-full bg-gradient-to-r from-transparent via-[#fff5cf]/80 to-transparent animate-unlock-sheen"
                                    />
                                  </span>
                                </>
                              )}

                              {/* Left Text Block */}
                              <div className="relative z-10 min-w-0 flex-1 pr-0.5">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span
                                    className={`font-mono-num text-[9.5px] font-bold px-1 py-[1px] leading-none border ${
                                      row.state === 'unlocked'
                                        ? 'border-[#3e6b4f] bg-[#d2e4d1] text-[#1c3b28]'
                                        : row.state === 'available'
                                        ? 'border-[#9e7430] bg-[#efe1bc] text-[#4c340e]'
                                        : 'border-[#b3a48a] bg-[#e5dcc9] text-[#584d3d]'
                                    }`}
                                  >
                                    {row.tag}
                                  </span>
                                </div>
                                <div className="font-display text-[13px] font-bold leading-snug mt-0.5 truncate">
                                  {row.title}
                                </div>
                                {row.subtitle && (
                                  <div className="text-[9.5px] opacity-75 leading-tight truncate mt-[1px]">
                                    {row.subtitle}
                                  </div>
                                )}
                              </div>

                              {/* Right Woodcut Vignette Frame */}
                              <div className="relative z-10 shrink-0 w-[86px] h-[50px]">
                                {row.artKey ? (
                                  <div
                                    className={`w-full h-full border overflow-hidden transition-colors ${
                                      row.state === 'unlocked'
                                        ? 'border-[#3e6b4f]'
                                        : isMuted
                                        ? 'border-[#9d9079]'
                                        : 'border-[#6f604b]'
                                    }`}
                                  >
                                    <SkillWoodcutArt artKey={row.artKey} muted={isMuted} />
                                  </div>
                                ) : (
                                  <div className="w-full h-full border border-dashed border-[#a69572] bg-[#f1e5c8]/60 flex items-center justify-center">
                                    <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 border border-[#8e7d5d] bg-[#f5ebd2] text-[#5c4f3a]">
                                      待定
                                    </span>
                                  </div>
                                )}

                                {/* Wax Seal / Rubber Stamp Overlay */}
                                {row.state === 'unlocked' && (
                                  <div className="absolute -right-2 -bottom-1.5 z-20">
                                    <WaxSealBadge
                                      key={isJustUnlocked ? `slam-${unlockBurst?.nonce}` : 'steady'}
                                      variant="stamped"
                                      justStamped={isJustUnlocked}
                                    />
                                  </div>
                                )}
                                {row.state === 'available' && (
                                  <div className="absolute -right-2 -bottom-1.5 z-20">
                                    <WaxSealBadge variant="cost" />
                                  </div>
                                )}
                                {row.state === 'suspended' && (
                                  <span className="absolute right-0.5 top-1/2 -translate-y-1/2 px-1 py-0.5 bg-[#e6dfd0]/95 border border-[#8d816c] font-mono-num text-[9.5px] font-bold text-[#5e5445] leading-none shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
                                    暂缓
                                  </span>
                                )}
                                {row.state === 'locked_tier' && (
                                  <span className="absolute right-0.5 bottom-0.5 px-1 py-0.5 bg-[#efe4c6]/95 border border-[#9b8457] font-mono-num text-[9px] font-bold text-[#6e5220] leading-none">
                                    需{row.tierThreshold}张
                                  </span>
                                )}
                                {(row.state === 'insufficient' || row.state === 'readonly') && (
                                  <span className="absolute right-0.5 bottom-0.5 px-1 py-0.5 bg-[#ece3cf]/95 border border-[#9e9078] font-mono-num text-[9px] font-bold text-[#5b5040] leading-none inline-flex items-center gap-0.5">
                                    <Lock className="w-2.5 h-2.5" />
                                    1点
                                  </span>
                                )}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Subtle Column Footer */}
                    <footer
                      className={`px-3 py-1.5 border-t border-dashed ${theme.divider} text-[10px] text-[#6a5d49] text-center`}
                    >
                      {vis.name} T1–T5 晋升仍 +1 点
                    </footer>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          {/* Bottom Full-Width Open-Ledger Inspection Sheet (anchored cleanly inside frame) */}
          <footer className="shrink-0 relative bg-[#efe6d2] border-t-2 border-[#7e6d52] shadow-[0_-6px_18px_rgba(0,0,0,0.32),inset_0_0_24px_rgba(155,126,78,0.14)] px-3.5 py-2.5 sm:px-5 sm:py-3 flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Left Enlarged Paperclipped Woodcut Preview */}
            <div
              key={selectedJustUnlocked ? `preview-shake-${unlockBurst?.nonce}` : 'preview-steady'}
              className={`relative shrink-0 w-[144px] h-[84px] sm:w-[162px] sm:h-[94px] border bg-[#e8dec7] shadow-[0_3px_8px_rgba(0,0,0,0.24)] transition-colors ${
                selectedJustUnlocked
                  ? 'border-[#2f6345] ring-2 ring-[#c89635]/70 animate-stamp-impact-shake'
                  : 'border-[#6c5c46]'
              }`}
            >
              <MetalPaperclip className="absolute -top-[12px] left-2.5 z-20 -rotate-[6deg]" />
              {inspector.artKey ? (
                <SkillWoodcutArt artKey={inspector.artKey} muted={inspector.artMuted} />
              ) : (
                <div className="w-full h-full border border-dashed border-[#9d8d6c] flex items-center justify-center bg-[#f0e5c8]">
                  <span className="font-display text-sm font-bold tracking-[0.2em] text-[#6f6045]">
                    待定槽位
                  </span>
                </div>
              )}
              {selectedJustUnlocked && (
                <span
                  key={`echo-${unlockBurst?.nonce}`}
                  className="pointer-events-none absolute left-1/2 top-1/2 px-2.5 py-0.5 border-2 border-[#25523b] bg-[#e3ede0]/92 font-display text-sm font-bold tracking-[0.2em] text-[#1c3927] whitespace-nowrap animate-preview-stamp-echo z-30"
                >
                  已落印
                </span>
              )}
            </div>

            {/* Center Node Title, Prerequisite & Description */}
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h4 className="font-display text-[18px] sm:text-[19px] font-bold text-[#1c1610] leading-none">
                  {inspector.title}
                </h4>
                <span className="font-mono-num text-[10.5px] font-semibold px-1.5 py-0.5 border border-[#b4a385] bg-[#e6dcc6] text-[#4e4334]">
                  {inspector.badge}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[#785116]">
                {inspector.prerequisite}
              </div>
              <p className="text-[12px] text-[#2a231b] leading-snug">
                {inspector.summary}
                <span className="text-[#594d3d]"> {inspector.detail}</span>
              </p>
            </div>

            {/* Right Embossed Action Button & Quiet Totals */}
            <div className="shrink-0 flex flex-col items-start lg:items-end gap-1.5 lg:min-w-[260px]">
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                {confirmArmed && inspector.canPurchase && (
                  <>
                    <span className="font-mono-num text-[11px] font-bold text-[#8c2e26] tabular-nums">
                      余 {totals.available} → {Math.max(0, totals.available - 1)} 点
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playClick(420);
                        setConfirmArmed(false);
                      }}
                      className="px-2.5 py-1.5 border border-[#8e7f67] bg-[#e6dcc6] text-xs font-bold text-[#3f3528] hover:bg-[#dad0b8] cursor-pointer"
                    >
                      取消
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={!inspector.canPurchase}
                  onClick={handleTriggerUnlock}
                  className={`px-4 py-2 font-display text-[13px] font-bold tracking-[0.06em] inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-[0_3px_8px_rgba(0,0,0,0.25)] ${
                    confirmArmed && inspector.canPurchase
                      ? 'bg-[#6e1c15] text-[#fff4de] border-2 border-[#3c0f0b] hover:bg-[#57140e] cursor-pointer'
                      : inspector.canPurchase
                      ? 'bg-[#8d2c24] text-[#fff4de] border-2 border-[#5a1a14] hover:bg-[#73211a] cursor-pointer'
                      : inspector.state === 'unlocked'
                      ? 'bg-[#dceadf] text-[#1f422d] border-2 border-[#2f6345] cursor-default shadow-none'
                      : 'bg-[#d9d0be] text-[#665b4a] border border-[#aba08a] cursor-not-allowed shadow-none'
                  }`}
                >
                  {inspector.state === 'unlocked' ? (
                    <Check className="w-4 h-4 stroke-[2.6]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {confirmArmed && inspector.canPurchase
                      ? '确认落印（永久锁定）'
                      : inspector.actionLabel}
                  </span>
                </button>
              </div>

              <div className="font-mono-num text-[10.5px] text-[#594d3d] tabular-nums lg:text-right">
                累计 {totals.earned}/{totals.maxPossible}（初始{totals.starting}+T级{totals.fromTiers}）· 基础四项免费 · 永久锁定
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
