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
      title: '秩序 T1 · 程序徽记',
      effect: '已激活秩序阵营 1 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'order',
      tier: 2,
      threshold: 3,
      title: '秩序 T2 · 卷宗规整',
      effect: '已激活秩序阵营 2 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'order',
      tier: 3,
      threshold: 5,
      title: '秩序 T3 · 法庭威严',
      effect: '已激活秩序阵营 3 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'order',
      tier: 4,
      threshold: 7,
      title: '秩序 T4 · 铁律背书',
      effect: '已激活秩序阵营 4 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'order',
      tier: 5,
      threshold: 10,
      title: '秩序 T5 · 终审秩序',
      effect: '已激活秩序阵营 5 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
  ],
  innovation: [
    {
      faction: 'innovation',
      tier: 1,
      threshold: 1,
      title: '创新 T1 · 异想火花',
      effect: '已激活创新阵营 1 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'innovation',
      tier: 2,
      threshold: 3,
      title: '创新 T2 · 破局直觉',
      effect: '已激活创新阵营 2 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'innovation',
      tier: 3,
      threshold: 5,
      title: '创新 T3 · 跨界联结',
      effect: '已激活创新阵营 3 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'innovation',
      tier: 4,
      threshold: 7,
      title: '创新 T4 · 改写规则',
      effect: '已激活创新阵营 4 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'innovation',
      tier: 5,
      threshold: 10,
      title: '创新 T5 · 时代先驱',
      effect: '已激活创新阵营 5 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
  ],
  doubt: [
    {
      faction: 'doubt',
      tier: 1,
      threshold: 1,
      title: '质疑 T1 · 冷眼旁观',
      effect: '已激活质疑阵营 1 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'doubt',
      tier: 2,
      threshold: 3,
      title: '质疑 T2 · 拆穿谎言',
      effect: '已激活质疑阵营 2 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'doubt',
      tier: 3,
      threshold: 5,
      title: '质疑 T3 · 反问陷阱',
      effect: '已激活质疑阵营 3 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'doubt',
      tier: 4,
      threshold: 7,
      title: '质疑 T4 · 暗流洞察',
      effect: '已激活质疑阵营 4 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
    },
    {
      faction: 'doubt',
      tier: 5,
      threshold: 10,
      title: '质疑 T5 · 彻底解构',
      effect: '已激活质疑阵营 5 级羁绊（暂仅体现拥有 Buff）。',
      implemented: false,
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
