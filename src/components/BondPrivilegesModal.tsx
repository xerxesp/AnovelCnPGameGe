import React, { useState } from 'react';
import {
  Check,
  Compass,
  Eye,
  FlaskConical,
  Lock,
  Scale,
  Shield,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  DOUBT_FOURTH_MAN_DOSSIER,
  DOUBT_NAMELESS_AGENTS,
  FACTION_BOND_BUFFS,
  FACTION_VISUALS,
  INNOVATION_DEVICES,
  INNOVATION_GEAR_MODS,
  INNOVATION_RND_PROJECTS,
  INNOVATION_RULE_MUTATIONS,
  ORDER_DECREES,
  ORDER_DISPATCH_RESOURCES,
  ORDER_SPECIAL_NPCS,
  type ExtendedBondState,
  type GearModId,
  type RuleMutationId,
  type TruthBondSummary,
} from '../data/truthBond';
import { CLUES, TRUTH_MAP, type FactionId, type TruthDraftState, type TruthId } from '../data/gameData';
import type { BranchQuestDef } from '../data/crpgWorld';
import { GEAR_MAP } from '../engine/rpgSystems';
import { playClick } from '../utils/sound';
import {
  BroadsheetFlourishRule,
  BroadsheetModalShell,
  LetterpressStampMark,
} from './BroadsheetShell';

export type BondPrivilegeTab = 'innovation' | 'order' | 'doubt';

interface BondPrivilegesModalProps {
  open: boolean;
  initialTab?: BondPrivilegeTab;
  coins: number;
  bondSummary: TruthBondSummary;
  extendedBond: ExtendedBondState;
  ownedGearIds: string[];
  collectedClues: Set<number>;
  unlockedTruths: Set<TruthId>;
  truthDrafts: Record<TruthId, TruthDraftState>;
  activeBranchQuests: BranchQuestDef[];
  completedBranchKeys: Set<string>;
  onClose: () => void;
  // Innovation actions
  onModGear: (gearId: string, modId: GearModId) => void;
  onLearnDevice: (deviceId: string) => void;
  onAdvanceRnd: (projectId: string) => void;
  onSelectRuleMutation: (mutationId: RuleMutationId) => void;
  // Order actions
  onTradeOrderNpc: (npcId: string) => void;
  onToggleOrderNpcTask: (npcId: string) => void;
  onExchangeArchiveClue: (costPoints: number) => void;
  onDispatchOrderResource: (resourceId: string) => void;
  onExecuteOrderDecree: (decreeId: string) => void;
  // Doubt actions
  onRollDoubtBuff: () => void;
  onSummonNameless: (agentId: string) => void;
  onBuyUnbindCard: (faction: FactionId, costPoints: number) => void;
  onUseUnbindOnTruth: (truthId: TruthId) => void;
  onAbandonQuestForPoints: (quest: BranchQuestDef) => void;
  onUnlockFourthMan: () => void;
}

const TAB_CONFIG: Array<{
  id: BondPrivilegeTab;
  label: string;
  faction: FactionId;
  edition: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'innovation',
    label: '创新工坊',
    faction: 'innovation',
    edition: '改装 · 研发 · 重构',
    icon: <FlaskConical className="w-3.5 h-3.5" />,
  },
  {
    id: 'order',
    label: '秩序公署',
    faction: 'order',
    edition: '特派 · 秘档 · 调度',
    icon: <Shield className="w-3.5 h-3.5" />,
  },
  {
    id: 'doubt',
    label: '质疑暗档',
    faction: 'doubt',
    edition: '异变 · 解绑 · 第四人',
    icon: <Eye className="w-3.5 h-3.5" />,
  },
];

export const BondPrivilegesModal: React.FC<BondPrivilegesModalProps> = ({
  open,
  initialTab = 'innovation',
  coins,
  bondSummary,
  extendedBond,
  ownedGearIds,
  collectedClues,
  unlockedTruths,
  truthDrafts,
  activeBranchQuests,
  completedBranchKeys,
  onClose,
  onModGear,
  onLearnDevice,
  onAdvanceRnd,
  onSelectRuleMutation,
  onTradeOrderNpc,
  onToggleOrderNpcTask,
  onExchangeArchiveClue,
  onDispatchOrderResource,
  onExecuteOrderDecree,
  onRollDoubtBuff,
  onSummonNameless,
  onBuyUnbindCard,
  onUseUnbindOnTruth,
  onAbandonQuestForPoints,
  onUnlockFourthMan,
}) => {
  const [activeTab, setActiveTab] = useState<BondPrivilegeTab>(initialTab);
  const [selectedGearForMod, setSelectedGearForMod] = useState<string>('');
  const [unbindFaction, setUnbindFaction] = useState<FactionId>('doubt');

  React.useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const remainingCluesCount = CLUES.filter((c) => !collectedClues.has(c.id)).length;
  const verifiedTruthList = [...unlockedTruths].filter(
    (tid) => TRUTH_MAP[tid] && truthDrafts[tid]?.status === 'verified'
  );
  const abandonableQuests = activeBranchQuests.filter(
    (q) =>
      !completedBranchKeys.has(q.completeByKey) &&
      !extendedBond.abandonedQuestKeys.includes(q.completeByKey)
  );
  const moddableGears = ownedGearIds
    .map((gid) => GEAR_MAP[gid])
    .filter(Boolean);
  const effectiveModGearId =
    selectedGearForMod && ownedGearIds.includes(selectedGearForMod)
      ? selectedGearForMod
      : moddableGears[0]?.id ?? '';

  const renderTierLock = (unlocked: boolean, tier: number, threshold: number, title: string, desc: string) => (
    <div className="flex items-start justify-between gap-3 pb-2 border-b border-[#c7b99e]">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-mono-num text-[11px] font-bold tracking-[0.06em] ${
              unlocked ? 'text-[#234d37]' : 'text-[#7c7262]'
            }`}
          >
            T{tier} · {threshold}张
          </span>
          <span className="font-display text-[15px] font-bold text-[#191612] tracking-[0.04em]">
            {title.replace(/^.+?·\s*/, '')}
          </span>
        </div>
        <p className="mt-1 text-[12px] leading-relaxed text-[#4f463a] tracking-[0.02em]">{desc}</p>
      </div>
      <span
        className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
          unlocked ? 'text-[#234d37]' : 'text-[#847866]'
        }`}
      >
        {unlocked ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
        {unlocked ? '已生效' : '未解锁'}
      </span>
    </div>
  );

  const curPoints = extendedBond.factionPoints;
  const activeTabMeta = TAB_CONFIG.find((t) => t.id === activeTab)!;
  const activeStatus = bondSummary.byFaction[activeTabMeta.faction];

  return (
    <BroadsheetModalShell
      title="阵营羁绊特权台"
      issueMeta="特刊附录 · 创新 / 秩序 / 质疑"
      subtitle="查看并执行各阵营 T1–T5 羁绊能力、点数兑换与特殊机制"
      editionLabel="一九四八 · 羁绊卷"
      stampLabel="特权"
      icon={<Scale className="w-4 h-4 text-[#e0bd6f]" />}
      maxWidthClass="max-w-5xl"
      zIndexClass="z-50"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4f463a]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num tabular-nums">
            <span>金币 {coins}</span>
            <span>· 创新点 {curPoints.innovation}</span>
            <span>· 秩序点 {curPoints.order}</span>
            <span>· 质疑点 {curPoints.doubt}</span>
            <span>· 解绑卡 {extendedBond.unbindCards}</span>
          </div>
          <span className="text-[11px] text-[#6e6352]">
            可在真相图谱「羁绊详情 / T级调试」中快速切换 T0–T5 体验全部效果
          </span>
        </div>
      }
    >
      {/* Clean Underline Tab Strip */}
      <div className="shrink-0 px-5 pt-3 bg-[#efe7d4] border-b border-[#b9ab90] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          {TAB_CONFIG.map((tab) => {
            const st = bondSummary.byFaction[tab.faction];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClick(520);
                  setActiveTab(tab.id);
                }}
                className={`relative pb-2.5 inline-flex items-center gap-2 text-sm font-display font-bold tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-[#191612]' : 'text-[#6c6252] hover:text-[#191612]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="font-mono-num text-[11px] font-medium text-[#7c6a4a]">
                  T{st.highestTier} · {curPoints[tab.faction]}点
                </span>
                {isActive && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#8c2e26]" />
                )}
              </button>
            );
          })}
        </div>
        <div className="hidden sm:flex items-center gap-2 pb-2 text-[11px] text-[#5e5445]">
          <LetterpressStampMark
            label={FACTION_VISUALS[activeTabMeta.faction].name}
            year={`T${activeStatus.highestTier}`}
            variant="square"
            tone={
              activeTab === 'innovation'
                ? 'verdigris'
                : activeTab === 'order'
                ? 'ink'
                : 'vermilion'
            }
            size="xs"
            tiltDeg={-6}
          />
          <span className="tracking-[0.06em]">{activeTabMeta.edition}</span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 bg-[#f4ede0]">
        {/* ================= INNOVATION ================= */}
        {activeTab === 'innovation' && (
          <div className="space-y-5">
            {/* T1 Gear Mod */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasInnovationT1,
                1,
                1,
                FACTION_BOND_BUFFS.innovation[0].title,
                FACTION_BOND_BUFFS.innovation[0].effect
              )}
              {bondSummary.hasInnovationT1 && (
                moddableGears.length === 0 ? (
                  <p className="text-xs text-[#6f6453]">当前尚未购入装备，购置并使用任意装备后即可在此改造。</p>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#3f362a]">选择待改造装备：</span>
                      <select
                        value={effectiveModGearId}
                        onChange={(e) => setSelectedGearForMod(e.target.value)}
                        className="border border-[#8c7e66] bg-[#fffaf0] px-2.5 py-1 text-xs text-[#191612]"
                      >
                        {moddableGears.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                            {extendedBond.gearMods[g.id] ? '（已改造）' : ''}
                          </option>
                        ))}
                      </select>
                      {extendedBond.gearMods[effectiveModGearId] && (
                        <span className="text-[#275943] font-bold">
                          当前改造：
                          {INNOVATION_GEAR_MODS.find((m) => m.id === extendedBond.gearMods[effectiveModGearId])?.name}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {INNOVATION_GEAR_MODS.map((mod) => {
                        const already = extendedBond.gearMods[effectiveModGearId] === mod.id;
                        const locked = Boolean(extendedBond.gearMods[effectiveModGearId]) && !already;
                        return (
                          <div
                            key={mod.id}
                            className={`border p-2.5 flex flex-col justify-between gap-2 ${
                              already
                                ? 'border-[#275943] bg-[#e5f0ea]'
                                : 'border-[#c4b69b] bg-[#f7f0e2]'
                            }`}
                          >
                            <div>
                              <div className="font-display text-sm font-bold text-[#191612] flex items-center gap-1.5">
                                <Wrench className="w-3.5 h-3.5 text-[#275943]" />
                                {mod.name}
                              </div>
                              <div className="text-[11px] text-[#3e362b] mt-1 leading-snug">{mod.effect}</div>
                            </div>
                            <button
                              type="button"
                              disabled={already || locked}
                              onClick={() => onModGear(effectiveModGearId, mod.id)}
                              className={`py-1.5 px-2.5 text-xs font-bold border transition-colors ${
                                already
                                  ? 'bg-[#275943] text-[#f5efe2] border-[#1d4533] cursor-default'
                                  : locked
                                  ? 'bg-[#e6ddcb] text-[#8d816e] border-[#c4b69b] cursor-not-allowed'
                                  : 'bg-[#275943] text-[#faf3e3] border-[#173628] hover:bg-[#1f4836] cursor-pointer'
                              }`}
                            >
                              {already ? '已完成改造' : locked ? '该装备已改造' : '选定改造'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </section>

            {/* T2 Special Devices */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasInnovationT2,
                2,
                3,
                FACTION_BOND_BUFFS.innovation[1].title,
                FACTION_BOND_BUFFS.innovation[1].effect
              )}
              {bondSummary.hasInnovationT2 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {INNOVATION_DEVICES.map((dev) => {
                    const learned = extendedBond.learnedDeviceIds.includes(dev.id);
                    return (
                      <div key={dev.id} className={`border p-3 flex flex-col justify-between gap-2 ${learned ? 'border-[#275943] bg-[#e5f0ea]' : 'border-[#c4b69b] bg-[#f7f0e2]'}`}>
                        <div>
                          <div className="font-display text-sm font-bold text-[#191612]">{dev.name}</div>
                          <div className="text-[11px] text-[#6d6251] mt-0.5">发现地：{dev.source}</div>
                          <div className="text-[11px] text-[#275943] font-bold mt-1.5">能力：{dev.abilityName}</div>
                          <div className="text-[11px] text-[#3e362b] mt-0.5 leading-snug">{dev.abilityEffect}</div>
                        </div>
                        <button
                          type="button"
                          disabled={learned}
                          onClick={() => onLearnDevice(dev.id)}
                          className={`py-1.5 px-3 text-xs font-bold border ${
                            learned
                              ? 'bg-[#275943] text-[#f5efe2] border-[#1d4533] cursor-default'
                              : 'bg-[#191612] text-[#f0e5ce] border-[#191612] hover:bg-[#2d2822] cursor-pointer'
                          }`}
                        >
                          {learned ? '已解析学习' : '解析并学习能力'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* T3 Outcome Preview */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasInnovationT3,
                3,
                5,
                FACTION_BOND_BUFFS.innovation[2].title,
                FACTION_BOND_BUFFS.innovation[2].effect
              )}
              {bondSummary.hasInnovationT3 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="border border-[#c4b69b] bg-[#f7f0e2] p-3 space-y-1">
                    <div className="font-bold text-[#191612] flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#275943]" />
                      调查推演预判
                    </div>
                    <p className="text-[#4a4236] leading-relaxed">
                      当前未公开线索余量 <strong className="font-mono-num">{remainingCluesCount}</strong> 条；
                      已核验真相 <strong className="font-mono-num">{verifiedTruthList.length}</strong> 份。
                      高风险核验前建议先锁定 2 条以上同阵营线索以稳固结局倾向。
                    </p>
                  </div>
                  <div className="border border-[#c4b69b] bg-[#f7f0e2] p-3 space-y-1">
                    <div className="font-bold text-[#191612] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#275943]" />
                      冲突走向预估
                    </div>
                    <p className="text-[#4a4236] leading-relaxed">
                      已改造装备 <strong className="font-mono-num">{Object.keys(extendedBond.gearMods).length}</strong> 件，
                      已解析装置能力 <strong className="font-mono-num">{extendedBond.learnedDeviceIds.length}</strong> 项；
                      遭遇巡警时先手判定与避险成功率显著优于基线。
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* T4 Base R&D Facility */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasInnovationT4,
                4,
                7,
                FACTION_BOND_BUFFS.innovation[3].title,
                FACTION_BOND_BUFFS.innovation[3].effect
              )}
              {bondSummary.hasInnovationT4 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {INNOVATION_RND_PROJECTS.map((proj) => {
                    const prog = extendedBond.rndProgress[proj.id] ?? 0;
                    const done = extendedBond.rndCompletedIds.includes(proj.id);
                    const canAfford = coins >= proj.costCoins && curPoints.innovation >= proj.costPoints;
                    return (
                      <div key={proj.id} className={`border p-3 flex flex-col justify-between gap-2.5 ${done ? 'border-[#275943] bg-[#e5f0ea]' : 'border-[#c4b69b] bg-[#f7f0e2]'}`}>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#191612]">{proj.name}</span>
                            <span className="font-mono-num text-[11px] font-bold text-[#275943]">
                              {Math.min(prog, proj.stepsNeeded)}/{proj.stepsNeeded}
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#d9cfb9] overflow-hidden">
                            <div
                              className="h-full bg-[#275943] transition-all"
                              style={{ width: `${Math.min(100, (prog / proj.stepsNeeded) * 100)}%` }}
                            />
                          </div>
                          <div className="text-[11px] text-[#554b3e] leading-snug">{proj.rewardText}</div>
                          <div className="text-[10.5px] font-mono-num text-[#746854]">
                            每轮投入：{proj.costCoins} 金 · {proj.costPoints} 创新点
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={done || !canAfford}
                          onClick={() => onAdvanceRnd(proj.id)}
                          className={`py-1.5 px-3 text-xs font-bold border ${
                            done
                              ? 'bg-[#275943] text-[#f5efe2] border-[#1d4533] cursor-default'
                              : !canAfford
                              ? 'bg-[#e6ddcb] text-[#8d816e] border-[#c4b69b] cursor-not-allowed'
                              : 'bg-[#275943] text-[#faf3e3] border-[#173628] hover:bg-[#1f4836] cursor-pointer'
                          }`}
                        >
                          {done ? '项目已完工' : canAfford ? '投入资源推进' : '金币或创新点不足'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* T5 Rule Mutation */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasInnovationT5,
                5,
                10,
                FACTION_BOND_BUFFS.innovation[4].title,
                FACTION_BOND_BUFFS.innovation[4].effect
              )}
              {bondSummary.hasInnovationT5 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {INNOVATION_RULE_MUTATIONS.map((mut) => {
                    const active = extendedBond.activeRuleMutation === mut.id;
                    return (
                      <div key={mut.id} className={`border p-3 flex flex-col justify-between gap-2 ${active ? 'border-[#8c2e26] bg-[#f5e7e2]' : 'border-[#c4b69b] bg-[#f7f0e2]'}`}>
                        <div>
                          <div className="font-display text-sm font-bold text-[#191612]">{mut.name}</div>
                          <div className="text-[11px] text-[#4a4236] mt-1 leading-relaxed">{mut.summary}</div>
                          {mut.id === 'medical_revive' && extendedBond.medicalReviveUsed && (
                            <div className="text-[10.5px] font-bold text-[#8c2e26] mt-1">（本局已触发一次复生）</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectRuleMutation(mut.id)}
                          className={`py-1.5 px-3 text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#8c2e26] text-[#faf3e3] border-[#5f1e18]'
                              : 'bg-[#191612] text-[#f0e5ce] border-[#191612] hover:bg-[#2d2822]'
                          }`}
                        >
                          {active ? '当前永久生效中' : '切换为此机制'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= ORDER ================= */}
        {activeTab === 'order' && (
          <div className="space-y-5">
            {/* T1 Random Faction Points */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-2.5">
              {renderTierLock(
                bondSummary.hasOrderT1,
                1,
                1,
                FACTION_BOND_BUFFS.order[0].title,
                FACTION_BOND_BUFFS.order[0].effect
              )}
              {bondSummary.hasOrderT1 && (
                <div className="text-xs text-[#23425c] font-medium">
                  已生效：每次在商铺购买线索或装备时，自动随机获赠 <strong>+1~2 秩序点数</strong>。当前持有秩序点数：<strong className="font-mono-num">{curPoints.order}</strong>。
                </div>
              )}
            </section>

            {/* T2 Special NPCs */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasOrderT2,
                2,
                3,
                FACTION_BOND_BUFFS.order[1].title,
                FACTION_BOND_BUFFS.order[1].effect
              )}
              {bondSummary.hasOrderT2 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {ORDER_SPECIAL_NPCS.map((npc) => {
                    const accepted = extendedBond.orderNpcAcceptedTasks.includes(npc.id);
                    const completed = extendedBond.orderNpcCompletedTasks.includes(npc.id);
                    return (
                      <div key={npc.id} className="border border-[#b9c6d1] bg-[#edf2f6] p-3 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#1a3347] inline-flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5" />
                              {npc.name}
                            </span>
                            <span className="text-[10.5px] text-[#456075]">{npc.role}</span>
                          </div>
                          <p className="text-[11px] italic text-[#3a4b5a] leading-relaxed">“{npc.greeting}”</p>
                          <div className="pt-1 border-t border-dashed border-[#a6b6c4] text-[11px] text-[#2a3f52]">
                            任务：{npc.taskTitle}（{npc.taskRewardText}）
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={coins < npc.tradeCostCoins}
                            onClick={() => onTradeOrderNpc(npc.id)}
                            className={`py-1.5 px-2.5 text-[11px] font-bold border ${
                              coins < npc.tradeCostCoins
                                ? 'bg-[#e3e7ea] text-[#83909b] border-[#bcc7d1] cursor-not-allowed'
                                : 'bg-[#23425c] text-[#f5efe2] border-[#152838] hover:bg-[#1c354a] cursor-pointer'
                            }`}
                          >
                            {npc.tradeLabel}
                          </button>
                          <button
                            type="button"
                            disabled={completed}
                            onClick={() => onToggleOrderNpcTask(npc.id)}
                            className={`py-1.5 px-2.5 text-[11px] font-bold border ${
                              completed
                                ? 'bg-[#d4e1d9] text-[#234d37] border-[#7aa38a] cursor-default'
                                : accepted
                                ? 'bg-[#8c2e26] text-[#faf3e3] border-[#5d1d17] hover:bg-[#74241e] cursor-pointer'
                                : 'bg-[#fffaf0] text-[#23425c] border-[#23425c] hover:bg-[#dfe8ef] cursor-pointer'
                            }`}
                          >
                            {completed ? '委托已完成' : accepted ? '回报完成委托' : '接取专员委托'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* T3 Government Archive Exchange */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasOrderT3,
                3,
                5,
                FACTION_BOND_BUFFS.order[2].title,
                FACTION_BOND_BUFFS.order[2].effect
              )}
              {bondSummary.hasOrderT3 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#edf2f6] border border-[#b9c6d1] px-3.5 py-2.5 text-xs">
                  <div className="text-[#23425c]">
                    档案库余存未公开线索：<strong className="font-mono-num">{remainingCluesCount}</strong> 张 · 当前秩序点数：<strong className="font-mono-num">{curPoints.order}</strong>
                  </div>
                  <button
                    type="button"
                    disabled={curPoints.order < 2 || remainingCluesCount <= 0}
                    onClick={() => onExchangeArchiveClue(2)}
                    className={`py-1.5 px-3.5 font-bold border ${
                      curPoints.order < 2 || remainingCluesCount <= 0
                        ? 'bg-[#e3e7ea] text-[#83909b] border-[#bcc7d1] cursor-not-allowed'
                        : 'bg-[#23425c] text-[#f5efe2] border-[#152838] hover:bg-[#1b3347] cursor-pointer'
                    }`}
                  >
                    消耗 2 秩序点换取线索卡
                  </button>
                </div>
              )}
            </section>

            {/* T4 Dispatch Resources */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasOrderT4,
                4,
                7,
                FACTION_BOND_BUFFS.order[3].title,
                FACTION_BOND_BUFFS.order[3].effect
              )}
              {bondSummary.hasOrderT4 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {ORDER_DISPATCH_RESOURCES.map((res) => {
                    const affordable = curPoints.order >= res.costPoints;
                    return (
                      <div key={res.id} className="border border-[#b9c6d1] bg-[#edf2f6] p-2.5 flex flex-col justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#1a3347]">{res.name}</div>
                          <div className="text-[10px] text-[#556a7c] mt-0.5">{res.locationNote}</div>
                          <div className="text-[10.5px] text-[#2f3d49] mt-1 leading-snug">{res.effectText}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onDispatchOrderResource(res.id)}
                          className={`py-1 px-2 text-[11px] font-bold border font-mono-num ${
                            !affordable
                              ? 'bg-[#e3e7ea] text-[#83909b] border-[#bcc7d1] cursor-not-allowed'
                              : 'bg-[#23425c] text-[#f5efe2] border-[#152838] hover:bg-[#1a3347] cursor-pointer'
                          }`}
                        >
                          调用（{res.costPoints}点）
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* T5 Government Decrees */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasOrderT5,
                5,
                10,
                FACTION_BOND_BUFFS.order[4].title,
                FACTION_BOND_BUFFS.order[4].effect
              )}
              {bondSummary.hasOrderT5 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ORDER_DECREES.map((dec) => {
                    const done = extendedBond.executedDecreeIds.includes(dec.id);
                    return (
                      <div key={dec.id} className={`border p-3 flex items-center justify-between gap-3 ${done ? 'border-[#234d37] bg-[#e5f0ea]' : 'border-[#23425c]/45 bg-[#edf2f6]'}`}>
                        <div>
                          <div className="font-display text-sm font-bold text-[#191612]">{dec.name}</div>
                          <div className="text-[11px] text-[#3d4c58] mt-0.5 leading-snug">{dec.effectText}</div>
                        </div>
                        <button
                          type="button"
                          disabled={done}
                          onClick={() => onExecuteOrderDecree(dec.id)}
                          className={`shrink-0 py-1.5 px-3 text-xs font-bold border whitespace-nowrap ${
                            done
                              ? 'bg-[#234d37] text-[#f5efe2] border-[#1a3b2a] cursor-default'
                              : 'bg-[#8c2e26] text-[#faf3e3] border-[#5f1e18] hover:bg-[#73231d] cursor-pointer'
                          }`}
                        >
                          {done ? '已执行' : '签发行政令'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= DOUBT ================= */}
        {activeTab === 'doubt' && (
          <div className="space-y-5">
            {/* T1 Random Node Buff */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-2.5">
              {renderTierLock(
                bondSummary.hasDoubtT1,
                1,
                1,
                FACTION_BOND_BUFFS.doubt[0].title,
                FACTION_BOND_BUFFS.doubt[0].effect
              )}
              {bondSummary.hasDoubtT1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f5e4e1] border border-[#cfa8a2] px-3.5 py-2.5 text-xs">
                  <div className="text-[#5e1f19]">
                    {extendedBond.activeDoubtBuff ? (
                      <>
                        当前节点增益：<strong>{extendedBond.activeDoubtBuff.name}</strong> — {extendedBond.activeDoubtBuff.effect}
                      </>
                    ) : (
                      '切换街区时自动触发随机增益，也可在此立即掷取。'
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onRollDoubtBuff}
                    className="py-1.5 px-3 font-bold bg-[#8c2e26] text-[#faf3e3] border border-[#5a1a15] hover:bg-[#73231d] cursor-pointer whitespace-nowrap"
                  >
                    抽取节点 Buff
                  </button>
                </div>
              )}
            </section>

            {/* T2 Summon Nameless Agent */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasDoubtT2,
                2,
                3,
                FACTION_BOND_BUFFS.doubt[1].title,
                FACTION_BOND_BUFFS.doubt[1].effect
              )}
              {bondSummary.hasDoubtT2 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {DOUBT_NAMELESS_AGENTS.map((ag) => (
                    <div key={ag.id} className="border border-[#cfa8a2] bg-[#f5e8e5] p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#681f19]">{ag.codename}</div>
                        <div className="text-[11px] text-[#503c39] mt-1">{ag.specialty}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSummonNameless(ag.id)}
                        className="py-1.5 px-3 text-xs font-bold bg-[#681f19] text-[#faf3e3] border border-[#45130f] hover:bg-[#521712] cursor-pointer"
                      >
                        召唤代行解决
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* T3 Unbind Card */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasDoubtT3,
                3,
                5,
                FACTION_BOND_BUFFS.doubt[2].title,
                FACTION_BOND_BUFFS.doubt[2].effect
              )}
              {bondSummary.hasDoubtT3 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f5e4e1] border border-[#cfa8a2] px-3.5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#5e1f19]">
                      <span>持有解绑卡：<strong className="font-mono-num">{extendedBond.unbindCards}</strong> 张</span>
                      <span>· 选择支付阵营点数（2点/张）：</span>
                      <select
                        value={unbindFaction}
                        onChange={(e) => setUnbindFaction(e.target.value as FactionId)}
                        className="border border-[#9c7872] bg-[#fffaf0] px-2 py-0.5 text-xs text-[#191612]"
                      >
                        <option value="doubt">质疑点（{curPoints.doubt}）</option>
                        <option value="order">秩序点（{curPoints.order}）</option>
                        <option value="innovation">创新点（{curPoints.innovation}）</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={curPoints[unbindFaction] < 2}
                      onClick={() => onBuyUnbindCard(unbindFaction, 2)}
                      className={`py-1.5 px-3 font-bold border whitespace-nowrap ${
                        curPoints[unbindFaction] < 2
                          ? 'bg-[#e8dedb] text-[#9b8884] border-[#cfb9b4] cursor-not-allowed'
                          : 'bg-[#8c2e26] text-[#faf3e3] border-[#5a1a15] hover:bg-[#73231d] cursor-pointer'
                      }`}
                    >
                      购买解绑卡
                    </button>
                  </div>

                  {verifiedTruthList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#4a3936]">消耗 1 张解绑卡重选已核验真相：</span>
                      {verifiedTruthList.map((tid) => (
                        <button
                          key={tid}
                          type="button"
                          disabled={extendedBond.unbindCards <= 0}
                          onClick={() => onUseUnbindOnTruth(tid)}
                          className={`px-2.5 py-1 border text-[11px] font-bold ${
                            extendedBond.unbindCards <= 0
                              ? 'bg-[#efe6d4] text-[#928571] border-[#c9bba0] cursor-not-allowed'
                              : 'bg-[#fffaf0] text-[#8c2e26] border-[#8c2e26] hover:bg-[#8c2e26] hover:text-[#faf3e3] cursor-pointer'
                          }`}
                        >
                          解绑：{TRUTH_MAP[tid]?.title ?? tid}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* T4 Abandon Quest for Random Points */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasDoubtT4,
                4,
                7,
                FACTION_BOND_BUFFS.doubt[3].title,
                FACTION_BOND_BUFFS.doubt[3].effect
              )}
              {bondSummary.hasDoubtT4 && (
                abandonableQuests.length === 0 ? (
                  <p className="text-xs text-[#6e6352]">当前暂无可放弃的进行中分歧任务（核验核心真相后会自动触发分歧任务）。</p>
                ) : (
                  <div className="space-y-2">
                    {abandonableQuests.map((q) => (
                      <div key={q.completeByKey} className="border border-[#cfa8a2] bg-[#f5e8e5] px-3 py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-[#5e1f19] truncate">{q.title}</div>
                          <div className="text-[11px] text-[#6d5551] truncate">{q.objective}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAbandonQuestForPoints(q)}
                          className="shrink-0 py-1 px-2.5 font-bold bg-[#8c2e26] text-[#faf3e3] border border-[#5a1a15] hover:bg-[#73231d] cursor-pointer whitespace-nowrap"
                        >
                          放弃并折算点数
                        </button>
                      </div>
                    ))}
                  </div>
                )
              )}
            </section>

            {/* T5 The Fourth Man */}
            <section className="border border-[#b9ab90] bg-[#fbf6ea] p-4 space-y-3">
              {renderTierLock(
                bondSummary.hasDoubtT5,
                5,
                10,
                FACTION_BOND_BUFFS.doubt[4].title,
                FACTION_BOND_BUFFS.doubt[4].effect
              )}
              {bondSummary.hasDoubtT5 && (
                <div className="border border-[#5c1e18] bg-[#211917] text-[#f0e4ce] p-4 space-y-2.5">
                  <BroadsheetFlourishRule tone="gold-on-dark" label={DOUBT_FOURTH_MAN_DOSSIER.title} compact />
                  <p className="text-xs leading-relaxed text-[#e6d8be] tracking-[0.04em]">
                    {DOUBT_FOURTH_MAN_DOSSIER.monologue}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-[#d6be86]">{DOUBT_FOURTH_MAN_DOSSIER.rewardText}</span>
                    <button
                      type="button"
                      disabled={extendedBond.fourthManUnlocked}
                      onClick={onUnlockFourthMan}
                      className={`py-1.5 px-4 text-xs font-bold border whitespace-nowrap ${
                        extendedBond.fourthManUnlocked
                          ? 'bg-[#2b5941] text-[#f4ede0] border-[#1f4230] cursor-default'
                          : 'bg-[#8c2e26] text-[#fff4de] border-[#c59b45] hover:bg-[#a4382e] cursor-pointer'
                      }`}
                    >
                      {extendedBond.fourthManUnlocked ? '已启封「第四人」' : '启封隐藏档案「第四人」'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </BroadsheetModalShell>
  );
};
