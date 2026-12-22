import {
  CLUE_MAP,
  FACTIONS,
  TRUTH_MAP,
  TRUTH_NODES,
  type ClueDef,
  type FactionId,
  type TruthDraftState,
  type TruthId,
} from './gameData';

export type FactionScoreMap = Partial<Record<FactionId, number>>;
export type FullFactionScores = Record<FactionId, number>;

export const FACTION_ORDER: FactionId[] = ['order', 'innovation', 'economy', 'doubt'];

export const BOND_TIER_THRESHOLDS = [1, 3, 5, 7, 10] as const;
export type BondTierIndex = 1 | 2 | 3 | 4 | 5;

export interface FactionVisualMeta {
  id: FactionId;
  name: string;
  shortLabel: string;
  inkHex: string;
  bgHex: string;
  borderHex: string;
  badgeClass: string;
  softBgClass: string;
  stampClass: string;
  glyph: string;
}

export const FACTION_VISUALS: Record<FactionId, FactionVisualMeta> = {
  order: {
    id: 'order',
    name: '秩序',
    shortLabel: '秩',
    inkHex: '#23425c',
    bgHex: '#dfe8ef',
    borderHex: '#2f5675',
    badgeClass: 'bg-[#dfe8ef] text-[#1c364b] border-[#2f5675]',
    softBgClass: 'bg-[#e6eef3]',
    stampClass: 'bg-[#23425c] text-[#f5efe2] border-[#152838]',
    glyph: '律',
  },
  innovation: {
    id: 'innovation',
    name: '创新',
    shortLabel: '创',
    inkHex: '#275943',
    bgHex: '#dfece5',
    borderHex: '#2f6e52',
    badgeClass: 'bg-[#dfece5] text-[#1d4533] border-[#2f6e52]',
    softBgClass: 'bg-[#e5f0ea]',
    stampClass: 'bg-[#275943] text-[#f5efe2] border-[#173628]',
    glyph: '新',
  },
  economy: {
    id: 'economy',
    name: '经济',
    shortLabel: '经',
    inkHex: '#8a5d14',
    bgHex: '#f4e6c3',
    borderHex: '#9a6b1f',
    badgeClass: 'bg-[#f4e6c3] text-[#5f3e0a] border-[#9a6b1f]',
    softBgClass: 'bg-[#f6ebd0]',
    stampClass: 'bg-[#8a5d14] text-[#faf3e3] border-[#593a09]',
    glyph: '财',
  },
  doubt: {
    id: 'doubt',
    name: '质疑',
    shortLabel: '疑',
    inkHex: '#8c2e26',
    bgHex: '#f2dedb',
    borderHex: '#8c2e26',
    badgeClass: 'bg-[#f2dedb] text-[#681f19] border-[#8c2e26]',
    softBgClass: 'bg-[#f5e4e1]',
    stampClass: 'bg-[#8c2e26] text-[#faf3e3] border-[#571a15]',
    glyph: '疑',
  },
};

/**
 * Exact clue-name -> faction-score table specified by design.
 * Covers all current CLUES (0..34), merchant-purchasable clues (35..50),
 * and full extended case clue vocabulary.
 */
export const CLUE_NAME_FACTION_SCORES: Record<string, FactionScoreMap> = {
  // === 现存核心案卷线索（0..34） ===
  被破坏的院子: {},
  争吵: {},
  碎掉的鸟蛋: { innovation: 1 },
  联手罢工: {},
  线下活动: { innovation: 1 },
  学术研讨会: { order: 1 },
  学术探讨会: { order: 1 }, // 兼容现有文本别名
  '狂欢派对！': { doubt: 1 },
  狂欢派对: { doubt: 1 },
  看星盘: {},
  情绪化: {},
  书记员: { order: 1 },
  录音机: { order: 1 },
  蹲守地库: { order: 1 },
  不理解无名者: { innovation: 1 },
  公开地址: { innovation: 1 },
  器官移植: { doubt: 1 },
  研究课题: { economy: 1 },
  缺席会议: { economy: 1 },
  意外之财: { economy: 1 },
  免费咖啡: {},
  过节: {},
  保守党领袖: { order: 1 },
  首相竞选: { order: 1 },
  言论攻击1: { order: 1 },
  言论攻击2: { order: 1 },
  言论攻击3: { order: 1 },
  创新党领袖: { innovation: 1 },
  恨铁不成钢: { innovation: 1 },
  采访: { innovation: 1 },
  童年回忆: { innovation: 1 },
  退租: { economy: 1 },
  邪教组织: { economy: 1 },
  邋遢: {},
  前成员: { doubt: 1 },
  胡闹: { doubt: 1 },
  走私物: { doubt: 1 },

  // === 扩展与黑市商人线索词表 ===
  政见不一: { order: 1 },
  合影: { innovation: 1 },
  爱而不得: { doubt: 1 },
  眼熟: {},
  艺术感穿搭: {},
  辨识度低: {},
  熟络: {},
  '《园丁协议》': {},
  '《晚间和谐法案》': { order: 1 },
  竞选语录: { order: 1 },
  实现基础收入: { economy: 1 },
  '《不工作权》': { economy: 1 },
  死亡率数据: {},
  '《昨日重现》': {},
  北境地图: {},
  '《卢门文明》': {},
  星期二法则: {},
  '《冷战遗产继承公证处》': { doubt: 1 },
  冷战尚未结束: { doubt: 1 },
  '《第二次人口普查》': { innovation: 1 },
  '《人类说明书》': { innovation: 1 },
  '《天气预报人》': { innovation: 1 },
  高方差个体: { innovation: 1 },
  '《请让我走》': {},
  酒吧合影: {},
  心怀鬼胎: {},
  亚文化: { innovation: 1 },
  无所事事: { doubt: 1 },
  破产: { economy: 1 },
  天文爱好者: { innovation: 1 },
  全民饮酒: { order: 1 },
  公共场合可饮酒: { order: 1 },
  健康原因: { doubt: 1 },
  酒神不喜欢清醒的人: { doubt: 1 },
  规划失败: { order: 1 },
  资金问题: { economy: 1 },
  老城区: { innovation: 1 },
  财报藏匿点: { doubt: 1 },
  守墓人: { doubt: 1 },
  医疗技术: {},
  '《连续性协议》': {},
  '《恒定值》': { innovation: 1 },
  '《自发秩序》': { innovation: 1 },
  乌托邦幻想: { economy: 1 },
  语录1: {},
  语录2: {},
  优化方案: { order: 1 },
  机器化运行: { order: 1 },
  落魄的年轻人: { doubt: 1 },
  无名者: {},
  困境: {},
  冷漠: {},
  原生家庭: {},
  长寿计划: {},
  失权: {},
  老人不退场: { doubt: 1 },
  资产没有自然重新分配: { doubt: 1 },
  '“人生窗口”被压缩': { doubt: 1 },
  父母掌权: { doubt: 1 },
  代沟: { doubt: 1 },
  生育率下降: { doubt: 1 },
  终身工作: { doubt: 1 },
  死亡即解放: { doubt: 1 },
  不再创新: { doubt: 1 },
  母亲卸任: {},
  疲倦: {},
  修正错误: { doubt: 1 },
  举报无名者: { order: 1 },
  亏欠: {},
  推行退休案: { economy: 1 },
  无名者是正确的: { doubt: 1 },
  无名者无罪: { doubt: 1 },
  退休法案必须推行: { economy: 1 },
  夺回话语权: { economy: 1 },
  等待的学者: { innovation: 1 },
  希望破灭者: { economy: 1 },
  一辈子的书记员: { order: 1 },
  懵懂的青少年: { economy: 1 },
  伙伴: { doubt: 1 },
  组织者: { doubt: 1 },
  普通人: {},
  阴谋论者: { doubt: 1 },
  消除衰老: { innovation: 1 },
  医学技术: { innovation: 1 },
  预测: { doubt: 1 },
  社会模型: { doubt: 1 },
  自由市场: { economy: 1 },
  异化: { economy: 1 },
  经验主义: { order: 1 },
  不该离开: { order: 1 },
  资源浪费: {},
  法律开始拥有记忆: { doubt: 1 },
  '谁有资格定义未来？': { doubt: 1 },
  '什么时候才算治好了？': { doubt: 1 },
  长期性犯罪: { doubt: 1 },
  望不到头: { doubt: 1 },
  年久失修: {},
  维修部门上报: {},
  财政拒绝拨款: {},
  偷工减料: {},
  无风险预警: {},
  无立案处理: {},
  为何需要不确定性: {},
  反对固化的社会身份: {},
  '反对没有选择的“长寿”': {},
  反对被预测的人生: {},
  '为什么会被称为“恐怖组织”': {},
  拒绝口号: {},
};

export interface BondBuffDef {
  faction: FactionId;
  tier: BondTierIndex;
  threshold: number;
  title: string;
  effect: string;
  implemented: boolean;
}

export const FACTION_BOND_BUFFS: Record<FactionId, BondBuffDef[]> = {
  economy: [
    {
      faction: 'economy',
      tier: 1,
      threshold: 1,
      title: '经济 T1 · 熟客返现',
      effect: '每购买 5 张卡牌，返回 1 金币。',
      implemented: true,
    },
    {
      faction: 'economy',
      tier: 2,
      threshold: 3,
      title: '经济 T2 · 典当溢价',
      effect: '出售卡牌时，额外获得 1 金币。',
      implemented: true,
    },
    {
      faction: 'economy',
      tier: 3,
      threshold: 5,
      title: '经济 T3 · 线人搭头',
      effect: '购买卡牌时，有 20% 概率从商店随机获得一张免费的线索卡。',
      implemented: true,
    },
    {
      faction: 'economy',
      tier: 4,
      threshold: 7,
      title: '经济 T4 · 暗市骰盅',
      effect: '商店解锁赌博玩法，投入 1~5 金币；中奖双倍返还，失败损失投入金币（中奖率 30%）。',
      implemented: true,
    },
    {
      faction: 'economy',
      tier: 5,
      threshold: 10,
      title: '经济 T5 · 产业分红',
      effect: '增加投资「酒吧」与「便利店」，每经过一个周期获得分红，但也有可能亏损。',
      implemented: true,
    },
  ],
  order: [
    {
      faction: 'order',
      tier: 1,
      threshold: 1,
      title: '秩序 T1 · 阵营点数',
      effect: '每次购买卡时获得当前阵营随机点数。',
      implemented: true,
    },
    {
      faction: 'order',
      tier: 2,
      threshold: 3,
      title: '秩序 T2 · 特派专员',
      effect: '解锁该阵营的 2-3 名特殊 NPC，可进行交易、对话或接取任务。',
      implemented: true,
    },
    {
      faction: 'order',
      tier: 3,
      threshold: 5,
      title: '秩序 T3 · 政府档案库',
      effect: '解锁政府档案库，可通过当前阵营点数换取尚未公开的线索卡。',
      implemented: true,
    },
    {
      faction: 'order',
      tier: 4,
      threshold: 7,
      title: '秩序 T4 · 公共调度',
      effect: '可特定地点调用车辆、医疗、警力、情报、装备等资源。',
      implemented: true,
    },
    {
      faction: 'order',
      tier: 5,
      threshold: 10,
      title: '秩序 T5 · 行政干预',
      effect: '可使用政府权力直接改变一次行动结果，例如封锁区域、调取机密档案、发布搜查令、组织撤离等。',
      implemented: true,
    },
  ],
  innovation: [
    {
      faction: 'innovation',
      tier: 1,
      threshold: 1,
      title: '创新 T1 · 装备改造',
      effect: '装备第一次使用后，可以根据实际效果选择一次改造。',
      implemented: true,
    },
    {
      faction: 'innovation',
      tier: 2,
      threshold: 3,
      title: '创新 T2 · 装置解析',
      effect: '发现特殊装置后，可以解析并学习其一个能力。',
      implemented: true,
    },
    {
      faction: 'innovation',
      tier: 3,
      threshold: 5,
      title: '创新 T3 · 行动预演',
      effect: '战斗/调查前可以预览部分可能结果。',
      implemented: true,
    },
    {
      faction: 'innovation',
      tier: 4,
      threshold: 7,
      title: '创新 T4 · 研发设施',
      effect: '解锁一个基地设施，可以投入资源持续研发项目。',
      implemented: true,
    },
    {
      faction: 'innovation',
      tier: 5,
      threshold: 10,
      title: '创新 T5 · 规则重构',
      effect: '可以永久改变一个基础机制，例如第一次死亡不会 Game Over，而是在医疗中心复活；商店商品价格根据地区实际供需变化；获得证据时自动显示它与其他证据之间可能存在的关联。',
      implemented: true,
    },
  ],
  doubt: [
    {
      faction: 'doubt',
      tier: 1,
      threshold: 1,
      title: '质疑 T1 · 节点异变',
      effect: '在随机节点获得随机 buff。',
      implemented: true,
    },
    {
      faction: 'doubt',
      tier: 2,
      threshold: 3,
      title: '质疑 T2 · 唤影代行',
      effect: '可随机召唤一个无名者解决当前问题。',
      implemented: true,
    },
    {
      faction: 'doubt',
      tier: 3,
      threshold: 5,
      title: '质疑 T3 · 解绑重选',
      effect: '可使用当前阵营点数购买解绑卡，解绑卡可重新选择一次真相结局。',
      implemented: true,
    },
    {
      faction: 'doubt',
      tier: 4,
      threshold: 7,
      title: '质疑 T4 · 弃案折点',
      effect: '可以选择放弃已经接取的任务，并获得随机当前阵营点数。',
      implemented: true,
    },
    {
      faction: 'doubt',
      tier: 5,
      threshold: 10,
      title: '质疑 T5 · 第四人',
      effect: '解锁隐藏的「第四人」。',
      implemented: true,
    },
  ],
};

/**
 * Look up exact faction score map for a clue card.
 */
export function getClueFactionScores(clueOrId: ClueDef | number | null | undefined): FactionScoreMap {
  if (clueOrId === null || clueOrId === undefined) return {};
  const clue = typeof clueOrId === 'number' ? CLUE_MAP[clueOrId] : clueOrId;
  if (!clue) return {};
  return clue.factionScores ?? CLUE_NAME_FACTION_SCORES[clue.name] ?? {};
}

/**
 * Format a compact display label like "秩序+1", "创新+1", or "0分".
 */
export function formatClueFactionLabel(clueOrId: ClueDef | number | null | undefined): {
  label: string;
  primaryFaction: FactionId | null;
  totalPoints: number;
} {
  const scores = getClueFactionScores(clueOrId);
  const entries = (Object.entries(scores) as [FactionId, number][]).filter(([, v]) => (v ?? 0) > 0);
  if (entries.length === 0) {
    return { label: '0分', primaryFaction: null, totalPoints: 0 };
  }
  const totalPoints = entries.reduce((sum, [, v]) => sum + v, 0);
  const label = entries.map(([f, v]) => `${FACTIONS[f].name}+${v}`).join(' · ');
  return { label, primaryFaction: entries[0][0], totalPoints };
}

export interface OutcomeCardFactionResult {
  kind: 'none' | 'single' | 'dual';
  factions: FactionId[];
  label: string;
  shortLabel: string;
  totals: FullFactionScores;
  maxScore: number;
  reason: string;
}

/**
 * Exact outcome-card faction rule:
 * - Sum all slotted clues' faction scores across order / innovation / economy / doubt.
 * - Take the highest-scoring faction(s).
 * - If all scores are 0 OR 3+ factions tie for highest -> 无阵营 (none).
 * - If exactly 2 factions tie for highest (with score > 0) -> 双阵营 (counts +1 to BOTH!).
 * - If exactly 1 faction is highest -> 单阵营.
 */
export function computeOutcomeCardFaction(
  clueSlots: (number | null)[]
): OutcomeCardFactionResult {
  const totals: FullFactionScores = {
    order: 0,
    innovation: 0,
    economy: 0,
    doubt: 0,
  };

  clueSlots.forEach((cid) => {
    if (cid === null) return;
    const scores = getClueFactionScores(cid);
    FACTION_ORDER.forEach((f) => {
      totals[f] += scores[f] ?? 0;
    });
  });

  const maxScore = Math.max(...FACTION_ORDER.map((f) => totals[f]));
  if (maxScore <= 0) {
    return {
      kind: 'none',
      factions: [],
      label: '无阵营',
      shortLabel: '无阵营',
      totals,
      maxScore: 0,
      reason: '当前线索阵营总分均为 0 分，视为无阵营结局卡',
    };
  }

  const leaders = FACTION_ORDER.filter((f) => totals[f] === maxScore);
  if (leaders.length === 1) {
    const f = leaders[0];
    return {
      kind: 'single',
      factions: [f],
      label: `${FACTIONS[f].name}阵营`,
      shortLabel: FACTIONS[f].name,
      totals,
      maxScore,
      reason: `${FACTIONS[f].name}分最高（${maxScore}分）`,
    };
  }

  if (leaders.length === 2) {
    const [a, b] = leaders;
    return {
      kind: 'dual',
      factions: [a, b],
      label: `${FACTIONS[a].name} · ${FACTIONS[b].name}`,
      shortLabel: `${FACTIONS[a].name}/${FACTIONS[b].name}`,
      totals,
      maxScore,
      reason: `双阵营同分最高（各 ${maxScore}分），双阵营均计 +1 张`,
    };
  }

  return {
    kind: 'none',
    factions: [],
    label: '无阵营',
    shortLabel: '无阵营',
    totals,
    maxScore,
    reason: `${leaders.length} 阵营同分最高（各 ${maxScore}分），超过双阵营上限，视为无阵营`,
  };
}

export interface VerifiedOutcomeClassification {
  truthId: TruthId;
  truthTitle: string;
  targetLabel: string;
  classification: OutcomeCardFactionResult;
}

export type DebugTierOverride = BondTierIndex | 0 | null;
export type DebugTierOverrideMap = Record<FactionId, DebugTierOverride>;

export const EMPTY_DEBUG_TIER_OVERRIDES: DebugTierOverrideMap = {
  order: null,
  innovation: null,
  economy: null,
  doubt: null,
};

export const TIER_TO_CARD_COUNT: Record<BondTierIndex | 0, number> = {
  0: 0,
  1: 1,
  2: 3,
  3: 5,
  4: 7,
  5: 10,
};

export interface FactionBondStatus {
  faction: FactionId;
  realCount: number;
  virtualCount: number;
  effectiveCount: number;
  isOverridden: boolean;
  overrideTier: DebugTierOverride;
  highestTier: BondTierIndex | 0;
  unlockedBuffs: BondBuffDef[];
  nextTier: BondBuffDef | null;
}

export interface TruthBondSummary {
  byFaction: Record<FactionId, FactionBondStatus>;
  allUnlockedBuffs: BondBuffDef[];
  verifiedOutcomes: VerifiedOutcomeClassification[];
  neutralOutcomeCount: number;
  totalOutcomeCount: number;
  economyTier: BondTierIndex | 0;
  hasEconomyT1: boolean;
  hasEconomyT2: boolean;
  hasEconomyT3: boolean;
  hasEconomyT4: boolean;
  hasEconomyT5: boolean;
  orderTier: BondTierIndex | 0;
  hasOrderT1: boolean;
  hasOrderT2: boolean;
  hasOrderT3: boolean;
  hasOrderT4: boolean;
  hasOrderT5: boolean;
  innovationTier: BondTierIndex | 0;
  hasInnovationT1: boolean;
  hasInnovationT2: boolean;
  hasInnovationT3: boolean;
  hasInnovationT4: boolean;
  hasInnovationT5: boolean;
  doubtTier: BondTierIndex | 0;
  hasDoubtT1: boolean;
  hasDoubtT2: boolean;
  hasDoubtT3: boolean;
  hasDoubtT4: boolean;
  hasDoubtT5: boolean;
}

export const EMPTY_VIRTUAL_COUNTS: FullFactionScores = {
  order: 0,
  innovation: 0,
  economy: 0,
  doubt: 0,
};

/**
 * Evaluate all verified outcome cards + optional direct T0-T5 debug overrides into tiered faction buffs.
 * Multiple factions and tiers coexist simultaneously (e.g. order T1, order T2, doubt T1, economy T3).
 */
export function evaluateTruthBonds(
  truthDrafts: Record<TruthId, TruthDraftState>,
  unlockedTruths: Set<TruthId>,
  debugTierOverrides: Partial<DebugTierOverrideMap> = {}
): TruthBondSummary {
  const realCounts: FullFactionScores = {
    order: 0,
    innovation: 0,
    economy: 0,
    doubt: 0,
  };
  const verifiedOutcomes: VerifiedOutcomeClassification[] = [];
  let neutralOutcomeCount = 0;

  TRUTH_NODES.forEach((node) => {
    if (!unlockedTruths.has(node.id)) return;
    const draft = truthDrafts[node.id];
    if (!draft || draft.status !== 'verified') return;

    const classification = computeOutcomeCardFaction(draft.clueSlots);
    const targetObj =
      TRUTH_MAP[node.id]?.targets.find((t) => t.id === (draft.verifiedTargetId ?? draft.targetId)) ??
      null;

    verifiedOutcomes.push({
      truthId: node.id,
      truthTitle: node.title,
      targetLabel: targetObj?.label ?? '已核验结论',
      classification,
    });

    if (classification.factions.length === 0) {
      neutralOutcomeCount += 1;
    } else {
      classification.factions.forEach((f) => {
        realCounts[f] += 1;
      });
    }
  });

  const byFaction = {} as Record<FactionId, FactionBondStatus>;
  const allUnlockedBuffs: BondBuffDef[] = [];

  FACTION_ORDER.forEach((faction) => {
    const rCount = realCounts[faction];
    const override = debugTierOverrides[faction] ?? null;
    const isOverridden = override !== null;
    const effectiveCount = isOverridden ? TIER_TO_CARD_COUNT[override] : rCount;
    const virtualCount = isOverridden ? effectiveCount - rCount : 0;
    const defs = FACTION_BOND_BUFFS[faction];
    const unlockedBuffs = defs.filter((b) => effectiveCount >= b.threshold);
    const highestTier = (unlockedBuffs.length > 0
      ? unlockedBuffs[unlockedBuffs.length - 1].tier
      : 0) as BondTierIndex | 0;
    const nextTier = defs.find((b) => effectiveCount < b.threshold) ?? null;

    byFaction[faction] = {
      faction,
      realCount: rCount,
      virtualCount,
      effectiveCount,
      isOverridden,
      overrideTier: override,
      highestTier,
      unlockedBuffs,
      nextTier,
    };

    allUnlockedBuffs.push(...unlockedBuffs);
  });

  const economyTier = byFaction.economy.highestTier;
  const orderTier = byFaction.order.highestTier;
  const innovationTier = byFaction.innovation.highestTier;
  const doubtTier = byFaction.doubt.highestTier;

  return {
    byFaction,
    allUnlockedBuffs,
    verifiedOutcomes,
    neutralOutcomeCount,
    totalOutcomeCount: verifiedOutcomes.length,
    economyTier,
    hasEconomyT1: economyTier >= 1,
    hasEconomyT2: economyTier >= 2,
    hasEconomyT3: economyTier >= 3,
    hasEconomyT4: economyTier >= 4,
    hasEconomyT5: economyTier >= 5,
    orderTier,
    hasOrderT1: orderTier >= 1,
    hasOrderT2: orderTier >= 2,
    hasOrderT3: orderTier >= 3,
    hasOrderT4: orderTier >= 4,
    hasOrderT5: orderTier >= 5,
    innovationTier,
    hasInnovationT1: innovationTier >= 1,
    hasInnovationT2: innovationTier >= 2,
    hasInnovationT3: innovationTier >= 3,
    hasInnovationT4: innovationTier >= 4,
    hasInnovationT5: innovationTier >= 5,
    doubtTier,
    hasDoubtT1: doubtTier >= 1,
    hasDoubtT2: doubtTier >= 2,
    hasDoubtT3: doubtTier >= 3,
    hasDoubtT4: doubtTier >= 4,
    hasDoubtT5: doubtTier >= 5,
  };
}

export interface InvestmentDef {
  id: 'bar' | 'store';
  name: string;
  subtitle: string;
  cost: number;
  minDelta: number;
  maxDelta: number;
  profitChance: number;
  flavor: string;
}

export const ECONOMY_INVESTMENTS: InvestmentDef[] = [
  {
    id: 'bar',
    name: '雾港地下酒吧',
    subtitle: '高波动 · 酒水与黑市情报抽成',
    cost: 8,
    minDelta: -3,
    maxDelta: 6,
    profitChance: 0.62,
    flavor: '水手与政客每晚在霓虹酒柜前吞吐秘密，旺季暴利，遇上突击检查则会赔本。',
  },
  {
    id: 'store',
    name: '街角便利店',
    subtitle: '稳健派息 · 日夜生活必需品周转',
    cost: 6,
    minDelta: -1,
    maxDelta: 3,
    profitChance: 0.72,
    flavor: '烟草、咖啡与旧报纸永远有人买单，收益温和，但雨夜囤货偶有损耗。',
  },
];

export const INVESTMENT_MAP: Record<'bar' | 'store', InvestmentDef> = {
  bar: ECONOMY_INVESTMENTS[0],
  store: ECONOMY_INVESTMENTS[1],
};

/**
 * Compute sell price for a clue card (base sell value + Economy T2 bonus +1 coin).
 */
export function getClueSellPrice(clue: ClueDef, hasEconomyT2: boolean): number {
  const base = Math.max(1, Math.floor(clue.price / 2));
  return base + (hasEconomyT2 ? 1 : 0);
}

/**
 * Roll a single Economy T5 investment cycle payout (positive dividend or loss).
 */
export function rollInvestmentDividend(def: InvestmentDef): number {
  const isProfit = Math.random() < def.profitChance;
  if (isProfit) {
    return 1 + Math.floor(Math.random() * def.maxDelta);
  }
  const absMin = Math.max(1, Math.abs(def.minDelta));
  return -(1 + Math.floor(Math.random() * absMin));
}

export const MERCHANT_CURATED_EXTENDED_CLUES: ClueDef[] = [
  { id: 35, name: '政见不一', chapter: 2, category: '证词', source: '线索商人 · 旧茶馆记录', summary: '两派在市政议题上的争执早已超出学术范畴，演化为彼此拆台的私怨。', price: 4, factionScores: { order: 1 } },
  { id: 36, name: '合影', chapter: 2, category: '物证', source: '线索商人 · 暗房底片', summary: '一张被裁去边角的旧合影，几位后来反目的人曾肩并肩举着新鲜印刷的小册子。', price: 4, factionScores: { innovation: 1 } },
  { id: 37, name: '爱而不得', chapter: 2, category: '证词', source: '线索商人 · 匿名情书', summary: '信纸上克制的字迹背后藏着长久的执念与怨怼，情感往往比政见更先越界。', price: 4, factionScores: { doubt: 1 } },
  { id: 38, name: '《晚间和谐法案》', chapter: 3, category: '政局材料', source: '线索商人 · 内部印稿', summary: '法案以维护社区安宁为名收紧夜间集会权限，条文处处透露着程序至上的冷峻。', price: 5, factionScores: { order: 1 } },
  { id: 39, name: '实现基础收入', chapter: 3, category: '政局材料', source: '线索商人 · 财政白皮书', summary: '白皮书试图以兜底津贴平息街头不满，背后的税收筹措却暗流汹涌。', price: 5, factionScores: { economy: 1 } },
  { id: 40, name: '《冷战遗产继承公证处》', chapter: 2, category: '物证', source: '线索商人 · 封存卷宗', summary: '一座早该撤销的冷战档案公证处仍在悄悄转手旧时代的秘辛与债据。', price: 5, factionScores: { doubt: 1 } },
  { id: 41, name: '《第二次人口普查》', chapter: 3, category: '政局材料', source: '线索商人 · 统计残卷', summary: '普查表里多出的数项异常指标，暗示执政者正重新规划整座城市的年龄结构。', price: 5, factionScores: { innovation: 1 } },
  { id: 42, name: '破产', chapter: 1, category: '人物档案', source: '线索商人 · 债权清单', summary: '连续的投资溃败逼得当事人抵押了最后的体面，也让他更容易被暗箱交易撬动。', price: 4, factionScores: { economy: 1 } },
  { id: 43, name: '全民饮酒', chapter: 2, category: '政局材料', source: '线索商人 · 酒税公报', summary: '鼓励合法饮酒的条例意外成了安抚焦虑与规训夜生活的新工具。', price: 4, factionScores: { order: 1 } },
  { id: 44, name: '健康原因', chapter: 2, category: '证词', source: '线索商人 · 诊所摘录', summary: '所谓“因健康原因暂缓履职”，细看病历日期却恰好与关键表决夜重合。', price: 4, factionScores: { doubt: 1 } },
  { id: 45, name: '老城区', chapter: 1, category: '物证', source: '线索商人 · 测绘草图', summary: '被拆迁图纸刻意绕开的老城区巷道，保留着地下印刷机与旧式信箱网络。', price: 4, factionScores: { innovation: 1 } },
  { id: 46, name: '推行退休案', chapter: 3, category: '政局材料', source: '线索商人 · 提案副本', summary: '这份呼吁代际更替与资产再流动的提案，触动了整座长寿官僚体系的利益根基。', price: 5, factionScores: { economy: 1 } },
  { id: 47, name: '自由市场', chapter: 3, category: '主张', source: '线索商人 · 商会纪要', summary: '商会断言只要解除一切管制，停滞的资源与技术就能重新找到出口。', price: 4, factionScores: { economy: 1 } },
  { id: 48, name: '经验主义', chapter: 3, category: '主张', source: '线索商人 · 评议笔记', summary: '老派官僚坚持沿用几十年来的旧例，认为未经验证的革新只会招致失控。', price: 4, factionScores: { order: 1 } },
  { id: 49, name: '亚文化', chapter: 1, category: '人物档案', source: '线索商人 · 地下期刊', summary: '在咖啡馆与阁楼间流传的地下刊物，正用怪诞隐喻解构官方的宏大叙事。', price: 4, factionScores: { innovation: 1 } },
  { id: 50, name: '《园丁协议》', chapter: 2, category: '政局材料', source: '线索商人 · 残缺译稿', summary: '这份只留下零星段落的旧协议语焉不详，暂时看不出它究竟偏向哪一方阵营。', price: 3, factionScores: {} },
];

// ============================================================================
// Extended Bond Systems: Innovation (T1-T5), Order (T1-T5), Doubt (T1-T5)
// ============================================================================

export type FactionPointsMap = Record<FactionId, number>;

export const EMPTY_FACTION_POINTS: FactionPointsMap = {
  order: 0,
  innovation: 0,
  economy: 0,
  doubt: 0,
};

// --- Innovation (创新) ---
export type GearModId = 'precision_cal' | 'lightweight_frame' | 'steady_coil';

export interface GearModDef {
  id: GearModId;
  name: string;
  effect: string;
  flavor: string;
}

export const INNOVATION_GEAR_MODS: GearModDef[] = [
  { id: 'precision_cal', name: '精密校准', effect: '检定容错 +1（观察/逻辑类倾向增强）', flavor: '以钟表匠卡尺重新微调机件间隙。' },
  { id: 'lightweight_frame', name: '轻量重构', effect: '行动负荷降低（冲突先手与回避提升）', flavor: '剔除冗重铁壳，换入薄壁合金支架。' },
  { id: 'steady_coil', name: '镇定稳压', effect: '受挫损耗减半（精神抗压稳固）', flavor: '嵌入稳压铜圈，雨夜操作不再抖颤。' },
];

export interface SpecialDeviceDef {
  id: 'acoustic_recorder' | 'fogbell_core' | 'darkroom_prism';
  name: string;
  abilityName: string;
  abilityEffect: string;
  source: string;
}

export const INNOVATION_DEVICES: SpecialDeviceDef[] = [
  {
    id: 'acoustic_recorder',
    name: '黄铜声波记录仪',
    abilityName: '余音回溯',
    abilityEffect: '对话与查验时可捕捉言辞破绽，提示隐藏语境。',
    source: '旧钟楼配电室夹层',
  },
  {
    id: 'fogbell_core',
    name: '雾钟谐振机芯',
    abilityName: '频率干扰',
    abilityEffect: '冲突首回合扰乱敌方节奏，削弱其先攻效率。',
    source: '下水道检修闸暗槽',
  },
  {
    id: 'darkroom_prism',
    name: '双折射暗房棱镜',
    abilityName: '潜影显色',
    abilityEffect: '审阅卷宗与证物时自动凸显细微涂改痕。',
    source: '港务暗房遗留箱',
  },
];

export interface RndProjectDef {
  id: 'auto_lens' | 'signal_grid' | 'press_matrix';
  name: string;
  costCoins: number;
  costPoints: number;
  stepsNeeded: number;
  rewardText: string;
}

export const INNOVATION_RND_PROJECTS: RndProjectDef[] = [
  {
    id: 'auto_lens',
    name: '便携显微显影镜',
    costCoins: 3,
    costPoints: 1,
    stepsNeeded: 2,
    rewardText: '完工奖励：随机获得 1 张未收集线索与 +2 创新点',
  },
  {
    id: 'signal_grid',
    name: '雾港低频信标网',
    costCoins: 4,
    costPoints: 1,
    stepsNeeded: 2,
    rewardText: '完工奖励：获得 1 张解绑卡与 +6 金币经费',
  },
  {
    id: 'press_matrix',
    name: '铅字关联排印矩阵',
    costCoins: 3,
    costPoints: 2,
    stepsNeeded: 3,
    rewardText: '完工奖励：全阵营点数各 +2 与 2 张未收集线索',
  },
];

export type RuleMutationId = 'medical_revive' | 'dynamic_market' | 'auto_clue_link';

export interface RuleMutationDef {
  id: RuleMutationId;
  name: string;
  summary: string;
}

export const INNOVATION_RULE_MUTATIONS: RuleMutationDef[] = [
  {
    id: 'medical_revive',
    name: '医疗中心复生协议',
    summary: '第一次死亡不会 Game Over，而是在雾港医疗中心满状态复苏。',
  },
  {
    id: 'dynamic_market',
    name: '供需动态行市',
    summary: '商店商品价格根据当前昼夜与市场供需实时浮动（±1 金币，最低 1 金）。',
  },
  {
    id: 'auto_clue_link',
    name: '证物自动联结',
    summary: '获得新证据时，自动检索并提示它与其他已获证据之间可能存在的阵营关联。',
  },
];

// --- Order (秩序) ---
export interface OrderSpecialNpcDef {
  id: 'hall' | 'mayer' | 'nora';
  name: string;
  role: string;
  greeting: string;
  tradeLabel: string;
  tradeCostCoins: number;
  tradeRewardPoints: number;
  taskTitle: string;
  taskRewardText: string;
}

export const ORDER_SPECIAL_NPCS: OrderSpecialNpcDef[] = [
  {
    id: 'hall',
    name: '霍尔督察',
    role: '市政档案复核官',
    greeting: '程序是雾夜里唯一不会熄灭的灯。把你的编号给我。',
    tradeLabel: '缴交誊抄费换取秩序点数（3金 → +2点）',
    tradeCostCoins: 3,
    tradeRewardPoints: 2,
    taskTitle: '复核夜航出入登记册',
    taskRewardText: '完成奖励：+3 秩序点数 & +4 金币',
  },
  {
    id: 'mayer',
    name: '梅尔巡官',
    role: '港务宪兵联络员',
    greeting: '港口三号码头今夜风紧，凭公署签章我可以给你让路。',
    tradeLabel: '签发通行备忘换取秩序点数（2金 → +1点）',
    tradeCostCoins: 2,
    tradeRewardPoints: 1,
    taskTitle: '排查钟楼东侧巡逻盲区',
    taskRewardText: '完成奖励：+2 秩序点数 & 随机 1 条线索',
  },
  {
    id: 'nora',
    name: '诺拉专员',
    role: '机要电报译电员',
    greeting: '凌晨两点的加急电报里少了一行日期，你大概知道是谁撕的。',
    tradeLabel: '调阅电报副本换取秩序点数（4金 → +3点）',
    tradeCostCoins: 4,
    tradeRewardPoints: 3,
    taskTitle: '核对缺失的雾钟报时记录',
    taskRewardText: '完成奖励：+3 秩序点数 & 随机 1 条线索',
  },
];

export interface OrderDispatchResourceDef {
  id: 'vehicle' | 'medical' | 'police' | 'intel' | 'gear';
  name: string;
  costPoints: number;
  locationNote: string;
  effectText: string;
}

export const ORDER_DISPATCH_RESOURCES: OrderDispatchResourceDef[] = [
  { id: 'vehicle', name: '车辆调度', costPoints: 1, locationNote: '港务大钟广场', effectText: '快速转场并节省调查消耗（获 +2 金币差旅津贴）。' },
  { id: 'medical', name: '医疗支援', costPoints: 1, locationNote: '雾港医疗中心', effectText: '稳固身心状态并重置一次医疗应急配额。' },
  { id: 'police', name: '警力协防', costPoints: 2, locationNote: '老城街口岗哨', effectText: '压制巡逻冲突风险，提升秩序阵营点 +1。' },
  { id: 'intel', name: '情报调阅', costPoints: 2, locationNote: '电报分站', effectText: '立即揭示 1 张尚未公开的线索卡。' },
  { id: 'gear', name: '装备补给', costPoints: 2, locationNote: '公署军械库', effectText: '批拨制式津贴 +5 金币用于购置装备。' },
];

export interface OrderDecreeDef {
  id: 'lockdown' | 'secret_archive' | 'search_warrant' | 'evacuation';
  name: string;
  effectText: string;
}

export const ORDER_DECREES: OrderDecreeDef[] = [
  { id: 'lockdown', name: '封锁区域', effectText: '立即封锁当前街区异常通道，记入大事记并获 +3 秩序点。' },
  { id: 'secret_archive', name: '调取机密档案', effectText: '强行启封市政秘档，直接获得最多 2 张未收集线索卡。' },
  { id: 'search_warrant', name: '发布搜查令', effectText: '签发正式搜查令，直接追回 +8 金币罚没物资与 1 张线索。' },
  { id: 'evacuation', name: '组织撤离', effectText: '协调居民有序避险，大幅稳固各方印象并获 1 张解绑卡。' },
];

// --- Doubt (质疑) ---
export interface DoubtBuffDef {
  id: string;
  name: string;
  effect: string;
}

export const DOUBT_RANDOM_BUFFS: DoubtBuffDef[] = [
  { id: 'cold_stare', name: '冷眼旁观', effect: '观察力敏锐提升，下一处节点更易察觉异常。' },
  { id: 'shadow_step', name: '雾隙潜行', effect: '存在感隐匿，避开无关盘查的几率上升。' },
  { id: 'razor_tongue', name: '反问锋刃', effect: '对话交锋时气势压迫增强，质疑点数收益 +1。' },
  { id: 'lucid_rain', name: '雨夜清醒', effect: '屏蔽混乱干扰，心智稳固度临时提高。' },
  { id: 'stray_windfall', name: '歧途横财', effect: '拾得散落暗币，立即获得 +2 金币。' },
];

export interface DoubtNamelessAgentDef {
  id: string;
  codename: string;
  specialty: string;
  resolutionText: string;
}

export const DOUBT_NAMELESS_AGENTS: DoubtNamelessAgentDef[] = [
  {
    id: 'agent_lamp',
    codename: '无名者 · 提灯客',
    specialty: '潜入暗巷取回关键纸片',
    resolutionText: '他未留姓名，只在雨水中放下了一张沾着煤灰的线索抄本。',
  },
  {
    id: 'agent_bell',
    codename: '无名者 · 听钟人',
    specialty: '混淆视线化解突发阻挠',
    resolutionText: '雾钟无端多敲了一响，围堵你的人影在混乱中散去。',
  },
  {
    id: 'agent_ink',
    codename: '无名者 · 排字工',
    specialty: '篡改通告与调换证物袋',
    resolutionText: '晨报校样悄然换了页码，眼前的麻烦被悄无声息地抹平。',
  },
];

export const DOUBT_FOURTH_MAN_DOSSIER = {
  codename: '第四人',
  title: '档案编号 000 · 未署名见证者',
  monologue:
    '「你们一直以为争执只在秩序、创新与质疑三张桌子之间展开。其实每次案卷落印前，总有第四双眼睛在暗房门口数着钟声。既然你已经把质疑推到了尽头——现在，轮到你决定谁才是被抹掉的那一页。」',
  rewardText: '解锁后永久记入编年史，并获赠 +4 质疑点数与 1 张解绑卡。',
};

export interface ExtendedBondState {
  factionPoints: FactionPointsMap;
  // Innovation
  usedGearIds: string[];
  gearMods: Record<string, GearModId>;
  learnedDeviceIds: string[];
  rndProgress: Record<string, number>;
  rndCompletedIds: string[];
  activeRuleMutation: RuleMutationId | null;
  medicalReviveUsed: boolean;
  // Order
  orderNpcAcceptedTasks: string[];
  orderNpcCompletedTasks: string[];
  orderDispatchedLog: string[];
  executedDecreeIds: string[];
  // Doubt
  activeDoubtBuff: DoubtBuffDef | null;
  unbindCards: number;
  abandonedQuestKeys: string[];
  namelessSummonCount: number;
  fourthManUnlocked: boolean;
}

export function createDefaultExtendedBondState(): ExtendedBondState {
  return {
    factionPoints: { ...EMPTY_FACTION_POINTS },
    usedGearIds: [],
    gearMods: {},
    learnedDeviceIds: [],
    rndProgress: {},
    rndCompletedIds: [],
    activeRuleMutation: null,
    medicalReviveUsed: false,
    orderNpcAcceptedTasks: [],
    orderNpcCompletedTasks: [],
    orderDispatchedLog: [],
    executedDecreeIds: [],
    activeDoubtBuff: null,
    unbindCards: 0,
    abandonedQuestKeys: [],
    namelessSummonCount: 0,
    fourthManUnlocked: false,
  };
}

/**
 * Innovation T5 dynamic market price helper: fluctuates clue prices ±1 coin by day/id demand.
 */
export function getDynamicCluePrice(
  clue: ClueDef,
  dynamicMarketEnabled: boolean,
  day: number
): number {
  if (!dynamicMarketEnabled) return clue.price;
  const shift = ((clue.id + day) % 3) - 1; // -1, 0, +1
  return Math.max(1, clue.price + shift);
}

