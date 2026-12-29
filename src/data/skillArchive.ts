import {
  FACTION_BOND_BUFFS,
  FACTION_ORDER,
  FACTION_VISUALS,
  type BondTierIndex,
  type TruthBondSummary,
} from './truthBond';
import type { FactionId } from './gameData';

/** Initial universal Archive Skill Points granted on every new game (and included in legacy migrations). */
export const STARTING_ARCHIVE_SKILL_POINTS = 1;

export type CombatSkillId =
  | 'brew_drink'
  | 'distraction'
  | 'smoke'
  | 'talk'
  | 'tripwire'
  | 'sabotage';

export type ChaosSkillId = 'power_chaos' | 'physical_chaos' | 'social_chaos';

export interface CombatSkillDef {
  id: CombatSkillId;
  name: string;
  hotkey: string;
  apCost: number;
  category: 'trick' | 'control';
  associatedFaction: FactionId;
  summary: string;
  detail: string;
}

export interface ChaosSkillDef {
  id: ChaosSkillId;
  name: string;
  shortTitle: string;
  associatedFaction: Exclude<FactionId, 'economy'>;
  summary: string;
  detail: string;
}

export const COMBAT_SKILL_DEFS: CombatSkillDef[] = [
  {
    id: 'distraction',
    name: '声东击西',
    hotkey: '3',
    apCost: 1,
    category: 'control',
    associatedFaction: 'economy',
    summary: '弹射铜币引开范围 6 格内敌方视线并降低警戒。',
    detail: '可将紧逼的巡逻队员引离要道，方便走位包抄、趁隙脱身或创造近击翻倍破绽。',
  },
  {
    id: 'talk',
    name: '嘴炮说服',
    hotkey: '5',
    apCost: 1,
    category: 'control',
    associatedFaction: 'order',
    summary: '开启交涉劝退面板，以铁证、贿赂或话术瓦解戒心。',
    detail: '目标戒心归零即可不战放行并额外获得 +1 铜币；若同时点亮「权力混乱」还可拆解精英指挥链。',
  },
  {
    id: 'tripwire',
    name: '布置绊索',
    hotkey: '6',
    apCost: 1,
    category: 'trick',
    associatedFaction: 'innovation',
    summary: '在附近空地布置黄铜绊索，敌方踩中即摔伤并眩晕。',
    detail: '打断敌方本回合推进节奏，在狭窄街巷与多人接敌时收益突出。',
  },
  {
    id: 'sabotage',
    name: '破坏地形',
    hotkey: '7',
    apCost: 1,
    category: 'trick',
    associatedFaction: 'innovation',
    summary: '战斗棋盘内制造油污滑倒、碎玻璃、墨酸或蒸汽减命中。',
    detail: '仅作用于回合制战斗网格，涵盖四类地形破坏；街区探索机关破坏请点亮本列「物理混乱」。',
  },
  {
    id: 'brew_drink',
    name: '调制 / 请喝特饮',
    hotkey: '2',
    apCost: 1,
    category: 'trick',
    associatedFaction: 'doubt',
    summary: '调配毒饮、安神露或辛辣药酒，近距离劝饮削弱敌方。',
    detail: '一次永久解锁同时开放「暗袋调饮」与「请喝特饮」，针对毒抗较低或易受惊的目标尤为有效。',
  },
  {
    id: 'smoke',
    name: '烟雾掩护',
    hotkey: '4',
    apCost: 1,
    category: 'trick',
    associatedFaction: 'doubt',
    summary: '在自身周围释放烟雾进入隐匿，提升规避与脱身成功率。',
    detail: '应对多人围堵时的关键保命手段，隐匿期间脱离检定更稳妥。',
  },
];

export const CHAOS_SKILL_DEFS: ChaosSkillDef[] = [
  {
    id: 'power_chaos',
    name: '权力混乱 · 指挥链拆解',
    shortTitle: '权力 · 拆解',
    associatedFaction: 'order',
    summary: '解锁地图中对精英指挥链节点的主动拆解交互。',
    detail: '点亮后可在街区对话中瓦解精英权威节点、永久废除对应特性，并放行战斗交涉中的「瓦解权力」选项。',
  },
  {
    id: 'physical_chaos',
    name: '物理混乱 · 场景破坏',
    shortTitle: '物理 · 破坏',
    associatedFaction: 'innovation',
    summary: '解锁街区探索中所有实物机关的现场破坏检定。',
    detail: '点亮后可对地图内油桶、玻璃窗、蒸汽阀与墨酸器物发动 QTE 破坏，留下持久地形效果（与战斗「破坏地形」独立）。',
  },
  {
    id: 'social_chaos',
    name: '社会混乱 · 舆论煽动',
    shortTitle: '社会 · 煽动',
    associatedFaction: 'doubt',
    summary: '解锁地图人物与街区冲突的「挑拨离间」及舆论随机事件。',
    detail: '观察破绽仍保持免费；点亮后才可主动煽动冲突推高舆论等级并触发随机事件与增益。',
  },
];

export const COMBAT_SKILL_MAP: Record<CombatSkillId, CombatSkillDef> = COMBAT_SKILL_DEFS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CombatSkillId, CombatSkillDef>
);

export const CHAOS_SKILL_MAP: Record<ChaosSkillId, ChaosSkillDef> = CHAOS_SKILL_DEFS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ChaosSkillId, ChaosSkillDef>
);

export const VALID_COMBAT_SKILL_IDS = new Set<CombatSkillId>(COMBAT_SKILL_DEFS.map((s) => s.id));
export const VALID_CHAOS_SKILL_IDS = new Set<ChaosSkillId>(CHAOS_SKILL_DEFS.map((s) => s.id));

export const ACTIVE_SKILL_COUNT = COMBAT_SKILL_DEFS.length + CHAOS_SKILL_DEFS.length + 5; // 6 + 3 + 5 = 14

/**
 * Single source of truth for which factions' T1-T5 privileges are currently active.
 * ONLY Economy privileges have live effects and accept skill points.
 * Order / Innovation / Doubt still grant +1 universal Archive Skill Point per first-time tier
 * reached, but their T1-T5 privileges remain suspended ("暂缓实装").
 */
export const ENABLED_PRIVILEGE_FACTIONS: Record<FactionId, boolean> = {
  economy: true,
  order: false,
  innovation: false,
  doubt: false,
};

export function isFactionPrivilegeEnabled(faction: FactionId): boolean {
  return ENABLED_PRIVILEGE_FACTIONS[faction];
}

export function getTierClaimKey(faction: FactionId, tier: BondTierIndex): string {
  return `${faction}:${tier}`;
}

export function getPrivilegeKey(faction: FactionId, tier: BondTierIndex): string {
  return `${faction}_t${tier}`;
}

export interface SkillArchiveState {
  /** Unique `${faction}:${tier}` keys that have already granted +1 Archive Skill Point */
  claimedTierKeys: string[];
  /** Permanently unlocked combat skills (6) */
  unlockedCombatSkills: CombatSkillId[];
  /** Permanently unlocked chaos abilities (3: power/physical/social; economy pending) */
  unlockedChaosSkills: ChaosSkillId[];
  /** Permanently activated faction privileges (e.g. 'economy_t1'..'economy_t5') */
  unlockedPrivileges: string[];
  /** Prevents double-running legacy save migration */
  migratedLegacy?: boolean;
}

export function createDefaultSkillArchiveState(): SkillArchiveState {
  return {
    claimedTierKeys: [],
    unlockedCombatSkills: [],
    unlockedChaosSkills: [],
    unlockedPrivileges: [],
    migratedLegacy: true,
  };
}

export function normalizeSkillArchiveState(raw: unknown): {
  state: SkillArchiveState;
  needsLegacyMigration: boolean;
} {
  if (!raw || typeof raw !== 'object') {
    return {
      state: {
        claimedTierKeys: [],
        unlockedCombatSkills: [],
        unlockedChaosSkills: [],
        unlockedPrivileges: [],
        migratedLegacy: false,
      },
      needsLegacyMigration: true,
    };
  }
  const obj = raw as Partial<SkillArchiveState>;
  const claimedTierKeys = Array.isArray(obj.claimedTierKeys)
    ? Array.from(new Set(obj.claimedTierKeys.filter((k): k is string => typeof k === 'string')))
    : [];
  const unlockedCombatSkills = Array.isArray(obj.unlockedCombatSkills)
    ? Array.from(
        new Set(
          obj.unlockedCombatSkills.filter(
            (id): id is CombatSkillId =>
              typeof id === 'string' && VALID_COMBAT_SKILL_IDS.has(id as CombatSkillId)
          )
        )
      )
    : [];
  const unlockedChaosSkills = Array.isArray(obj.unlockedChaosSkills)
    ? Array.from(
        new Set(
          obj.unlockedChaosSkills.filter(
            (id): id is ChaosSkillId =>
              typeof id === 'string' && VALID_CHAOS_SKILL_IDS.has(id as ChaosSkillId)
          )
        )
      )
    : [];
  const unlockedPrivileges = Array.isArray(obj.unlockedPrivileges)
    ? Array.from(new Set(obj.unlockedPrivileges.filter((k): k is string => typeof k === 'string')))
    : [];

  return {
    state: {
      claimedTierKeys,
      unlockedCombatSkills,
      unlockedChaosSkills,
      unlockedPrivileges,
      migratedLegacy: obj.migratedLegacy ?? true,
    },
    needsLegacyMigration: obj.migratedLegacy === false,
  };
}

export interface SkillPointTotals {
  starting: number;
  fromTiers: number;
  earned: number;
  spent: number;
  available: number;
  maxPossible: number;
}

export function computeSkillPointTotals(state: SkillArchiveState): SkillPointTotals {
  const fromTiers = state.claimedTierKeys.length;
  const earned = STARTING_ARCHIVE_SKILL_POINTS + fromTiers;
  const spent =
    state.unlockedCombatSkills.length +
    state.unlockedChaosSkills.length +
    state.unlockedPrivileges.length;
  return {
    starting: STARTING_ARCHIVE_SKILL_POINTS,
    fromTiers,
    earned,
    spent,
    available: Math.max(0, earned - spent),
    maxPossible: STARTING_ARCHIVE_SKILL_POINTS + 20,
  };
}

export interface NewlyClaimedTier {
  faction: FactionId;
  factionName: string;
  tier: BondTierIndex;
  key: string;
}

/**
 * Detect any newly reached REAL faction tiers (ignores debug overrides so previews cannot farm points).
 */
export function claimNewlyReachedTiers(
  state: SkillArchiveState,
  realBondSummary: TruthBondSummary
): { nextState: SkillArchiveState; newlyClaimed: NewlyClaimedTier[] } {
  const existing = new Set(state.claimedTierKeys);
  const newlyClaimed: NewlyClaimedTier[] = [];
  const nextClaimed = [...state.claimedTierKeys];

  FACTION_ORDER.forEach((faction) => {
    const status = realBondSummary.byFaction[faction];
    if (status.isOverridden) return;
    for (let t = 1; t <= status.highestTier; t += 1) {
      const tier = t as BondTierIndex;
      const key = getTierClaimKey(faction, tier);
      if (!existing.has(key)) {
        existing.add(key);
        nextClaimed.push(key);
        newlyClaimed.push({
          faction,
          factionName: FACTION_VISUALS[faction].name,
          tier,
          key,
        });
      }
    }
  });

  if (newlyClaimed.length === 0) {
    return { nextState: state, newlyClaimed: [] };
  }

  return {
    nextState: {
      ...state,
      claimedTierKeys: nextClaimed,
      migratedLegacy: true,
    },
    newlyClaimed,
  };
}

export function isCombatSkillUnlocked(state: SkillArchiveState, skillId: CombatSkillId): boolean {
  return state.unlockedCombatSkills.includes(skillId);
}

export function isChaosSkillUnlocked(state: SkillArchiveState, skillId: ChaosSkillId): boolean {
  return state.unlockedChaosSkills.includes(skillId);
}

export function isPrivilegeTierReached(
  bondSummary: TruthBondSummary,
  faction: FactionId,
  tier: BondTierIndex
): boolean {
  return bondSummary.byFaction[faction].highestTier >= tier;
}

export function isPrivilegePurchased(
  state: SkillArchiveState,
  faction: FactionId,
  tier: BondTierIndex
): boolean {
  return state.unlockedPrivileges.includes(getPrivilegeKey(faction, tier));
}

export function isPrivilegeEffectActive(
  state: SkillArchiveState,
  bondSummary: TruthBondSummary,
  faction: FactionId,
  tier: BondTierIndex
): boolean {
  if (!isFactionPrivilegeEnabled(faction)) return false;
  return isPrivilegeTierReached(bondSummary, faction, tier) && isPrivilegePurchased(state, faction, tier);
}

export function tryUnlockCombatSkill(
  state: SkillArchiveState,
  skillId: CombatSkillId
): SkillArchiveState | null {
  if (isCombatSkillUnlocked(state, skillId)) return null;
  if (computeSkillPointTotals(state).available < 1) return null;
  return {
    ...state,
    unlockedCombatSkills: [...state.unlockedCombatSkills, skillId],
  };
}

export function tryUnlockChaosSkill(
  state: SkillArchiveState,
  skillId: ChaosSkillId
): SkillArchiveState | null {
  if (isChaosSkillUnlocked(state, skillId)) return null;
  if (computeSkillPointTotals(state).available < 1) return null;
  return {
    ...state,
    unlockedChaosSkills: [...state.unlockedChaosSkills, skillId],
  };
}

export function tryUnlockFactionPrivilege(
  state: SkillArchiveState,
  bondSummary: TruthBondSummary,
  faction: FactionId,
  tier: BondTierIndex
): SkillArchiveState | null {
  if (!isFactionPrivilegeEnabled(faction)) return null;
  if (!isPrivilegeTierReached(bondSummary, faction, tier)) return null;
  const key = getPrivilegeKey(faction, tier);
  if (state.unlockedPrivileges.includes(key)) return null;
  if (computeSkillPointTotals(state).available < 1) return null;
  return {
    ...state,
    unlockedPrivileges: [...state.unlockedPrivileges, key],
  };
}

export interface ActiveEconomyFlags {
  t1: boolean;
  t2: boolean;
  t3: boolean;
  t4: boolean;
  t5: boolean;
}

export function getActiveEconomyFlags(
  state: SkillArchiveState,
  bondSummary: TruthBondSummary
): ActiveEconomyFlags {
  return {
    t1: isPrivilegeEffectActive(state, bondSummary, 'economy', 1),
    t2: isPrivilegeEffectActive(state, bondSummary, 'economy', 2),
    t3: isPrivilegeEffectActive(state, bondSummary, 'economy', 3),
    t4: isPrivilegeEffectActive(state, bondSummary, 'economy', 4),
    t5: isPrivilegeEffectActive(state, bondSummary, 'economy', 5),
  };
}

/**
 * Derive a TruthBondSummary view where:
 * - Economy T1-T5 booleans reflect "tier reached AND permanently unlocked with a point".
 * - Order / Innovation / Doubt booleans are strictly forced FALSE because their effects are suspended.
 * - Underlying `byFaction` tier counts remain intact so players can still see progress & earn points.
 */
export function buildEffectiveBondSummary(
  baseSummary: TruthBondSummary,
  skillArchive: SkillArchiveState
): TruthBondSummary {
  const eco = getActiveEconomyFlags(skillArchive, baseSummary);
  return {
    ...baseSummary,
    hasEconomyT1: eco.t1,
    hasEconomyT2: eco.t2,
    hasEconomyT3: eco.t3,
    hasEconomyT4: eco.t4,
    hasEconomyT5: eco.t5,
    hasOrderT1: false,
    hasOrderT2: false,
    hasOrderT3: false,
    hasOrderT4: false,
    hasOrderT5: false,
    hasInnovationT1: false,
    hasInnovationT2: false,
    hasInnovationT3: false,
    hasInnovationT4: false,
    hasInnovationT5: false,
    hasDoubtT1: false,
    hasDoubtT2: false,
    hasDoubtT3: false,
    hasDoubtT4: false,
    hasDoubtT5: false,
  };
}

export function getFactionPrivilegeList(faction: FactionId) {
  return FACTION_BOND_BUFFS[faction].map((buff) => ({
    ...buff,
    key: getPrivilegeKey(faction, buff.tier),
    enabled: isFactionPrivilegeEnabled(faction),
  }));
}

export function getCombatSkillsForFaction(faction: FactionId): CombatSkillDef[] {
  return COMBAT_SKILL_DEFS.filter((s) => s.associatedFaction === faction);
}

export function getChaosSkillForFaction(faction: FactionId): ChaosSkillDef | null {
  return CHAOS_SKILL_DEFS.find((s) => s.associatedFaction === faction) ?? null;
}
