/**
 * In-Place Turn-Based Tactical Combat & Mechanism Engine
 * Powers patrolling police officers across the unified 50x50 isometric Fogbell map.
 * Combat unfolds directly on the live map tiles with:
 * - Mechanism-driven tactics (brew & offer poisoned/sleep/spicy drinks, coin lure distraction,
 *   smoke vial stealth, floor tripwire trap, flashlight strike)
 * - In-combat branching dialogue persuasion ("嘴炮说服") using the 4 existing CRPG traits,
 *   2d6 skill checks, bribes, unlocked truths, and live leverage discounts when officers are impaired.
 */

import type { MapId, TraitId } from '../data/crpgWorld';
import type { TruthId } from '../data/gameData';
import type { GridPoint, WalkabilityGrid } from './pathfinding';
import { findAStarPath } from './pathfinding';
import { DISTRICT_BLUEPRINTS, localToWorldGrid, UNIFIED_WORLD_BLUEPRINT } from './districtMaps';
import {
  CHAOS_FLOOR_META,
  canDismantleCommandNode,
  getActiveApBoost,
  getActiveHpShield,
  getDisabledEliteTraitKeys,
  getDistrictOpinionPressure,
  getEliteCommandChain,
  getOpinionPressureMeta,
  getWorldFloorTilesNear,
  hasFreeDrinkBuff,
  type ChaosFloorKind,
  type ChaosWorldState,
  type EliteTraitKey,
  type QteTier,
} from './chaosSystem';

export type BrewedDrinkType = 'none' | 'poison_brew' | 'sleep_draft' | 'spicy_tonic';

export type CombatActionMode =
  | 'move'
  | 'offer_drink'
  | 'distraction'
  | 'tripwire'
  | 'strike'
  | 'sabotage'
  | 'idle';

export type CombatPhase =
  | 'player'
  | 'enemy'
  | 'victory'
  | 'defeat'
  | 'fled';

export interface PatrolOfficerDef {
  id: string;
  name: string;
  rank: string;
  district: MapId;
  personality: string;
  weaknessHint: string;
  patrolLocal: GridPoint[];
  /** Regular patrol officer vs formidable Elite inspector */
  tier: 'regular' | 'elite';
  /** Short passive trait labels displayed in the tactical dossier */
  eliteTraits?: string[];
  /** Extra difficulty added to un-distracted drink persuasion */
  drinkResist?: number;
  /** Poison DoT damage per tick (default 11; toxin-resistant elites take less) */
  poisonTickDmg?: number;
  /** Fraction (0..1) of raw close-strike damage absorbed while unimpaired */
  armorReduction?: number;
  /** Number of tiles chased per enemy turn */
  stepSpeed?: number;
  /** Extra DC modifier added to persuasion options */
  persuasionResist?: number;
  detectRadius: number;
  maxHp: number;
  maxResolve: number;
  batonDamage: number;
  coinReward: number;
  introLine: string;
  persuadeWinLine: string;
  koWinLine: string;
  arrestLine: string;
}

export interface CombatTileEffect {
  id: string;
  kind:
    | 'smoke'
    | 'tripwire'
    | 'distraction'
    | 'poison_spill'
    | ChaosFloorKind;
  gx: number;
  gy: number;
  turnsLeft: number;
  strength?: 'normal' | 'enhanced';
  sourceLabel?: string;
}

export interface CombatFloatingText {
  id: string;
  gx: number;
  gy: number;
  text: string;
  tone: 'damage' | 'poison' | 'persuade' | 'status' | 'info';
  createdAt: number;
  durationMs: number;
}

export type CombatSkillAnimKind =
  | 'move_dash'
  | 'brew_drink'
  | 'offer_drink'
  | 'distraction'
  | 'tripwire'
  | 'smoke'
  | 'strike'
  | 'guard'
  | 'escape'
  | 'persuade_ok'
  | 'persuade_fail'
  | 'poison_tick'
  | 'tripwire_trigger'
  | 'sleep_wave'
  | 'stun_stars'
  | 'whistle'
  | 'enemy_baton'
  | 'enemy_block'
  | 'enemy_dodge';

export interface CombatSkillAnim {
  id: string;
  kind: CombatSkillAnimKind;
  fromGx: number;
  fromGy: number;
  toGx: number;
  toGy: number;
  createdAt: number;
  durationMs: number;
  variant?: string;
  shakePx?: number;
  hitTarget?: 'player' | 'enemy' | null;
}

export interface CombatLogEntry {
  id: string;
  speaker: string;
  text: string;
  tone: 'player' | 'enemy' | 'system' | 'persuade';
}

export interface PersuasionOption {
  id: string;
  label: string;
  sublabel: string;
  trait: TraitId | 'truth' | 'bribe' | 'leverage' | 'power_break';
  dc: number;
  resolveDamage: number;
  failResolveBackfire: number;
  coinCost?: number;
  requiresTruth?: boolean;
  requiresImpaired?: boolean;
  powerNodeId?: string;
  playerLine: string;
  successReply: string;
  failReply: string;
  /** Alert change on success */
  alertDelta?: number;
}

export interface BrewRecipeDef {
  id: Exclude<BrewedDrinkType, 'none'>;
  name: string;
  shortLabel: string;
  coinCost: number;
  instantDamage: number;
  resolveDamage: number;
  effectSummary: string;
  drinkLine: string;
}

export const BREW_RECIPES: ReadonlyArray<BrewRecipeDef> = [
  {
    id: 'poison_brew',
    name: '剧毒苦艾酒',
    shortLabel: '毒酒',
    coinCost: 0,
    instantDamage: 14,
    resolveDamage: 8,
    effectSummary: '饮下立即 -14 体力，并持续 3 回合中毒掉血（每回合 -11）。',
    drinkLine: '咕嘟……咳！这酒怎么股发苦的铁锈味……肚子像火烧一样！',
  },
  {
    id: 'sleep_draft',
    name: '安眠薄荷茶',
    shortLabel: '安眠茶',
    coinCost: 0,
    instantDamage: 0,
    resolveDamage: 12,
    effectSummary: '令巡警陷入 2 回合昏睡，跳过行动并大幅降低说服难度。',
    drinkLine: '呼……热茶真管用……奇怪，眼皮怎么忽然沉得抬不起来……',
  },
  {
    id: 'spicy_tonic',
    name: '烈性呛喉酒',
    shortLabel: '呛喉酒',
    coinCost: 0,
    instantDamage: 8,
    resolveDamage: 14,
    effectSummary: '饮下后剧烈呛咳 2 回合（伤害减半，戒心大减）。',
    drinkLine: '咳咳咳！你往瓶子里兑了什么胡椒烈酒——拿手绢来！',
  },
];

export const BREW_RECIPE_MAP: Record<Exclude<BrewedDrinkType, 'none'>, BrewRecipeDef> = {
  poison_brew: BREW_RECIPES[0],
  sleep_draft: BREW_RECIPES[1],
  spicy_tonic: BREW_RECIPES[2],
};

/** 8 patrolling police officers across all 4 districts (5 regular + 3 formidable Elite inspectors) */
export const PATROL_OFFICERS: PatrolOfficerDef[] = [
  {
    id: 'police_yard',
    name: '米勒巡警',
    rank: '旧院夜哨',
    district: 'yard',
    tier: 'regular',
    personality: '熬夜值班又冷又渴，对热饮毫无防备。',
    weaknessHint: '畏冷嗜饮 · 容易中招「调制特饮」',
    patrolLocal: [
      { x: 15, y: 24 },
      { x: 23, y: 24 },
      { x: 23, y: 26 },
      { x: 15, y: 26 },
    ],
    detectRadius: 2.45,
    maxHp: 68,
    maxResolve: 42,
    batonDamage: 13,
    coinReward: 3,
    introLine: '站住！深更半夜在旧院巷口鬼鬼祟祟干什么？报上名字！',
    persuadeWinLine: '……行吧，你这套说辞倒是滴水不漏。我什么也没看见，快去办事。',
    koWinLine: '唔……别、别再倒了……我先在石凳边歇会儿……',
    arrestLine: '跟我回警署值班室登记！下次再敢夜游就不是罚几个铜板了。',
  },
  {
    id: 'police_yard_north',
    name: '贝克夜警',
    rank: '北巷哨兵',
    district: 'yard',
    tier: 'regular',
    personality: '神经紧绷的年轻夜警，怀疑巷里每个路人。',
    weaknessHint: '生性多疑 · 宜先「声东击西」或「烟雾」再劝饮',
    patrolLocal: [
      { x: 10, y: 12 },
      { x: 16, y: 12 },
      { x: 16, y: 13 },
      { x: 10, y: 13 },
    ],
    drinkResist: 1,
    persuasionResist: 1,
    detectRadius: 2.6,
    maxHp: 64,
    maxResolve: 48,
    batonDamage: 14,
    coinReward: 4,
    introLine: '别动！北巷这几天丢了信件，把手从风衣口袋里拿出来！',
    persuadeWinLine: '行……看在你不像小偷的份上，赶紧离开这条巷子。',
    koWinLine: '可恶……头晕得像坐船……算你狠……',
    arrestLine: '大半夜在别人家门口转悠，跟老子去值班室说明白！',
  },
  {
    id: 'police_cellar_elite',
    name: '冯·里希特',
    rank: '暗探督察',
    district: 'cellar',
    tier: 'elite',
    eliteTraits: ['铁血警觉', '毒饮抗性', '疾步追击', '威压哨音'],
    drinkResist: 3,
    poisonTickDmg: 9,
    armorReduction: 0.3,
    stepSpeed: 3,
    persuasionResist: 2,
    personality: '奉命清查地下印刷厂的冷面暗探督察，眼神如鹰。',
    weaknessHint: '警惕极高 · 须用「硬币引开/烟雾」配合「铁证嘴炮」破局',
    patrolLocal: [
      { x: 26, y: 14 },
      { x: 29, y: 14 },
      { x: 29, y: 18 },
      { x: 26, y: 18 },
    ],
    detectRadius: 2.85,
    maxHp: 118,
    maxResolve: 72,
    batonDamage: 20,
    coinReward: 6,
    introLine: '地下暗渠果然藏着老鼠。别想耍花样，把随身公文全交出来！',
    persuadeWinLine: '……哼，能把条令与暗账扯得这么清楚，署里确实有内鬼。这次放你过。',
    koWinLine: '咳……该死的私酿毒酒……你给我记住这笔账……',
    arrestLine: '妨害特别稽查，扣留审讯！交完保释金之前别想再靠近地库。',
  },
  {
    id: 'police_park',
    name: '克劳斯警曹',
    rank: '钟楼哨兵',
    district: 'park',
    tier: 'regular',
    personality: '拘泥条例的古板警曹，最怕程序漏洞与上层丑闻。',
    weaknessHint: '死守法条 · 害怕「秩序/质疑」嘴炮与「绊索」',
    patrolLocal: [
      { x: 18, y: 17 },
      { x: 26, y: 17 },
      { x: 26, y: 24 },
      { x: 18, y: 24 },
    ],
    persuasionResist: 1,
    detectRadius: 2.65,
    maxHp: 82,
    maxResolve: 54,
    batonDamage: 16,
    coinReward: 4,
    introLine: '塑像广场夜间封锁！无关人等立刻退开，否则按妨害公务处理！',
    persuadeWinLine: '慢着……既然涉案卷宗已有公文编号，我无权阻拦。封锁线给你让开。',
    koWinLine: '该死……肚子绞成一团……这片广场归你了……',
    arrestLine: '违反封锁令，按条例押回问话！交完保释金再滚出去。',
  },
  {
    id: 'police_park_elite',
    name: '瓦格纳',
    rank: '特别督察',
    district: 'park',
    tier: 'elite',
    eliteTraits: ['铁甲大衣', '警觉防毒', '疾步追击', '威压哨音'],
    drinkResist: 3,
    poisonTickDmg: 9,
    armorReduction: 0.35,
    stepSpeed: 3,
    persuasionResist: 2,
    personality: '直属市政厅的铁血特别督察，掌控公园东侧暗渠封锁。',
    weaknessHint: '厚甲高抗 · 建议「绊索眩晕 + 安眠茶」再强行嘴炮',
    patrolLocal: [
      { x: 21, y: 31 },
      { x: 27, y: 31 },
      { x: 27, y: 33 },
      { x: 21, y: 33 },
    ],
    detectRadius: 2.9,
    maxHp: 132,
    maxResolve: 84,
    batonDamage: 22,
    coinReward: 7,
    introLine: '钟楼南道已拉戒严线！凭你一个落魄调查员也敢闯我的哨卡？',
    persuadeWinLine: '……很好，这份封缄笔录的分量我掂得清。暗渠那边我只当没听见。',
    koWinLine: '呃……手脚怎么不听使唤……算你小子手段阴狠……',
    arrestLine: '抗拒特别督察临检，按重罚登记！天亮前别让我在广场再看见你。',
  },
  {
    id: 'police_harbor_quay',
    name: '诺兰哨兵',
    rank: '堤岸海警',
    district: 'harbor',
    tier: 'regular',
    personality: '受冻发抖的码头守卫，总盯着货箱怕丢差事。',
    weaknessHint: '耳根偏软 · 畏惧「呛喉酒」与「创新/政局」话术',
    patrolLocal: [
      { x: 9, y: 26 },
      { x: 9, y: 31 },
      { x: 12, y: 31 },
      { x: 12, y: 27 },
    ],
    persuasionResist: 1,
    detectRadius: 2.5,
    maxHp: 86,
    maxResolve: 56,
    batonDamage: 16,
    coinReward: 4,
    introLine: '堤岸堆货区夜里禁止通行！再往前走一步别怪警棍无眼！',
    persuadeWinLine: '哎呀行吧行吧，雾这么大我也懒得记名字，快走快走。',
    koWinLine: '咳咳……呛得我眼泪都出来了……不拦你了……',
    arrestLine: '偷看港务货箱？带去港务所吹一宿海风吧！',
  },
  {
    id: 'police_harbor',
    name: '霍尔特海警',
    rank: '栈桥查夜官',
    district: 'harbor',
    tier: 'regular',
    personality: '在雾海吹了二十年冷风，认钱也认硬话。',
    weaknessHint: '圆滑老练 · 可用「呛喉酒/毒酒」配合「经济打点」破局',
    patrolLocal: [
      { x: 20, y: 20 },
      { x: 27, y: 20 },
      { x: 27, y: 24 },
      { x: 20, y: 24 },
    ],
    drinkResist: 1,
    persuasionResist: 1,
    detectRadius: 2.6,
    maxHp: 94,
    maxResolve: 60,
    batonDamage: 18,
    coinReward: 5,
    introLine: '栈桥夜间戒严！没港务局手令，谁也别想往那艘货船靠半步。',
    persuadeWinLine: '嘿，算你小子明白规矩。雾大得很，我正好回仓库点盏炉子暖暖。',
    koWinLine: '咳咳……这杯酒劲头太邪门……算你赢了……',
    arrestLine: '想偷渡上船？押去港务所交罚款，天亮前别再来栈桥！',
  },
  {
    id: 'police_harbor_elite',
    name: '格雷铁腕',
    rank: '港务总警长',
    district: 'harbor',
    tier: 'elite',
    eliteTraits: ['铁甲大衣', '百毒难侵', '疾步追击', '威压哨音'],
    drinkResist: 4,
    poisonTickDmg: 8,
    armorReduction: 0.4,
    stepSpeed: 3,
    persuasionResist: 3,
    personality: '雾海码头最具压迫感的铁腕警长，寸步不离走私货船甲板。',
    weaknessHint: '终极精英 · 需综合「烟雾 + 绊索 + 毒/眠特饮 + 铁证/贿赂」',
    patrolLocal: [
      { x: 35, y: 20 },
      { x: 40, y: 20 },
      { x: 40, y: 26 },
      { x: 35, y: 26 },
    ],
    detectRadius: 2.95,
    maxHp: 148,
    maxResolve: 92,
    batonDamage: 25,
    coinReward: 8,
    introLine: '居然能一路摸上甲板……有胆子。今晚你想走，要么放倒我，要么拿出能震住整座码头的底牌。',
    persuadeWinLine: '……老狐狸我认栽了。既然两党风声与实证全在你手里，这船舱你随便查。',
    koWinLine: '嘶……不愧是能把毒酒递到我嘴边的家伙……甲板让给你了……',
    arrestLine: '敢夜闯重案货船！押去总局交足双倍罚金再说！',
  },
];

export const PATROL_OFFICER_WORLD_WAYPOINTS: Record<string, GridPoint[]> = Object.fromEntries(
  PATROL_OFFICERS.map((off) => [
    off.id,
    off.patrolLocal.map((pt) => localToWorldGrid(off.district, pt)),
  ])
);

export interface CombatPlayerState {
  gx: number;
  gy: number;
  hp: number;
  maxHp: number;
  ap: number;
  maxAp: number;
  guarding: boolean;
  hiddenTurns: number;
  /** Turns remaining rattled by an elite inspector's piercing whistle (-1 AP) */
  rattledTurns: number;
  brewedDrink: BrewedDrinkType;
  /** Keep track of brewed drinks used so player knows what's active */
  drinksOffered: number;
}

export interface CombatEnemyState {
  gx: number;
  gy: number;
  hp: number;
  maxHp: number;
  resolve: number;
  maxResolve: number;
  /** 0 = calm/unsuspecting, 1 = wary, 2 = hostile */
  alertLevel: 0 | 1 | 2;
  poisonedTurns: number;
  drowsyTurns: number;
  coughingTurns: number;
  stunnedTurns: number;
  distractedTarget: GridPoint | null;
  lastSpeechText: string;
  lastSpeechNonce: number;
  intentLabel: string;
  intentTile: GridPoint | null;
}

export interface CombatEnemyUnit extends CombatEnemyState {
  id: string;
  name: string;
  rank: string;
  tier: 'regular' | 'elite';
  isLeader: boolean;
  batonDamage: number;
  stepSpeed: number;
  drinkResist: number;
  poisonTickDmg: number;
  armorReduction: number;
  persuasionResist: number;
  defeated: boolean;
  defeatReason: 'ko' | 'persuade' | null;
}

export interface CombatState {
  officer: PatrolOfficerDef;
  phase: CombatPhase;
  turnNumber: number;
  actionMode: CombatActionMode;
  talkOpen: boolean;
  brewMenuOpen: boolean;
  player: CombatPlayerState;
  /** Always mirrors the currently targeted enemy unit for backwards compatibility */
  enemy: CombatEnemyState;
  /** Full enemy squad (2 enemies for regular encounters, 3 for elite encounters) */
  enemies: CombatEnemyUnit[];
  /** Currently targeted enemy ID */
  selectedEnemyId: string;
  tileEffects: CombatTileEffect[];
  floatingTexts: CombatFloatingText[];
  skillAnims: CombatSkillAnim[];
  combatLog: CombatLogEntry[];
  usedTalkIds: string[];
  victoryReason: 'ko' | 'persuade' | 'escape' | 'arrest' | null;
  resolutionNote: string;
  /** Track whether player needs animation move queue applied by Canvas */
  pendingEnemyTurn: boolean;
  /** Last dice check roll readout for crisp UI feedback */
  lastRollSummary: string | null;
  /** Position to safely return to if escaped or arrested */
  retreatWorldPos: GridPoint;
  /** Live Chaos snapshot synced into combat (strictly displayed inside combat HUD) */
  chaosOpinion: 0 | 1 | 2 | 3;
  disabledEliteTraits: EliteTraitKey[];
  allyAssistName: string | null;
  allyAssistTriggered: boolean;
  activeBuffLabels: string[];
  /** Selected floor tile kind when sabotaging terrain in combat */
  pendingSabotageKind: ChaosFloorKind;
}

export const SABOTAGE_RANGE = 2;

const MOVE_RANGE_TILES = 3;
export const OFFER_DRINK_RANGE = 3;
export const DISTRACTION_RANGE = 5;
export const TRIPWIRE_RANGE = 3;
export const STRIKE_RANGE = 2;

let nextFxSeq = 1;
function makeFxId(prefix: string): string {
  return `${prefix}_${Date.now()}_${nextFxSeq++}`;
}

export function gridChebyshev(a: GridPoint, b: GridPoint): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

export function gridManhattan(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * Check whether two grid tiles are within melee baton range.
 * Orthogonal neighbors (Manhattan 1) are always valid.
 * Diagonal neighbors (Chebyshev 1) are valid when at least one flanking tile is walkable
 * (prevents punching through solid double-blocked brick corners while fixing corridor combat).
 */
export function canMeleeAttack(
  a: GridPoint,
  b: GridPoint,
  walkable?: WalkabilityGrid
): boolean {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  if (dx + dy === 1) return true;
  if (dx === 1 && dy === 1) {
    if (!walkable) return true;
    return Boolean(walkable.isWalkable(b.x, a.y) || walkable.isWalkable(a.x, b.y));
  }
  return false;
}

export function computeOfficerIntent(
  enemy: CombatEnemyState,
  player: CombatPlayerState,
  walkable?: WalkabilityGrid
): {
  label: string;
  tile: GridPoint | null;
} {
  if (enemy.drowsyTurns > 0) {
    return { label: `昏睡中 (${enemy.drowsyTurns}回合)`, tile: null };
  }
  if (enemy.stunnedTurns > 0) {
    return { label: '绊倒失衡 · 下回合跳过', tile: null };
  }
  if (enemy.distractedTarget) {
    return { label: '前往查看响动', tile: enemy.distractedTarget };
  }
  if (player.hiddenTurns > 0) {
    return { label: '在烟雾中盲目搜寻', tile: null };
  }
  if (canMeleeAttack({ x: enemy.gx, y: enemy.gy }, { x: player.gx, y: player.gy }, walkable)) {
    return {
      label: enemy.coughingTurns > 0 ? '挥舞警棍（虚弱）' : '准备挥棍压制',
      tile: { x: player.gx, y: player.gy },
    };
  }
  return { label: '逼近并亮出警棍', tile: { x: player.gx, y: player.gy } };
}

const ESCORT_PROFILES: Record<
  MapId,
  Array<{ name: string; rank: string; line: string }>
> = {
  yard: [
    { name: '托马斯', rank: '见习夜哨', line: '长官！我从巷尾绕过来包抄了！' },
    { name: '哈里斯', rank: '提灯辅警', line: '站住，北巷另一头也被我堵死了！' },
  ],
  cellar: [
    { name: '舒尔茨', rank: '稽查随从', line: '封住楼梯口，别让线人跑进暗渠！' },
    { name: '迈尔', rank: '暗探哨兵', line: '督察下令了，一律就地盘查！' },
  ],
  park: [
    { name: '卢卡斯', rank: '广场警卫', line: '戒严线增援已到，听候长官指令！' },
    { name: '费舍尔', rank: '铁哨副警', line: '雕像四周已合围，别想趁乱溜走！' },
  ],
  harbor: [
    { name: '科尔', rank: '栈桥水警', line: '港务增援就位，封锁通往货船的跳板！' },
    { name: '布鲁克', rank: '码头护卫', line: '海风再大也别想蒙混过关！' },
  ],
};

function toEnemySnapshot(u: CombatEnemyUnit): CombatEnemyState {
  return {
    gx: u.gx,
    gy: u.gy,
    hp: u.hp,
    maxHp: u.maxHp,
    resolve: u.resolve,
    maxResolve: u.maxResolve,
    alertLevel: u.alertLevel,
    poisonedTurns: u.poisonedTurns,
    drowsyTurns: u.drowsyTurns,
    coughingTurns: u.coughingTurns,
    stunnedTurns: u.stunnedTurns,
    distractedTarget: u.distractedTarget,
    lastSpeechText: u.lastSpeechText,
    lastSpeechNonce: u.lastSpeechNonce,
    intentLabel: u.intentLabel,
    intentTile: u.intentTile,
  };
}

function getActiveEnemyUnit(state: CombatState): CombatEnemyUnit {
  return (
    state.enemies.find((u) => u.id === state.selectedEnemyId && !u.defeated) ??
    state.enemies.find((u) => !u.defeated) ??
    state.enemies[0]
  );
}

function patchActiveEnemy(
  state: CombatState,
  patch: Partial<CombatEnemyUnit>
): { enemies: CombatEnemyUnit[]; enemy: CombatEnemyState; selectedEnemyId: string } {
  const target = getActiveEnemyUnit(state);
  const enemies = state.enemies.map((u) => (u.id === target.id ? { ...u, ...patch } : u));
  const nextSelected =
    enemies.find((u) => u.id === target.id && !u.defeated) ??
    enemies.find((u) => !u.defeated) ??
    enemies[0];
  return {
    enemies,
    selectedEnemyId: nextSelected.id,
    enemy: toEnemySnapshot(nextSelected),
  };
}

/**
 * Switch the currently targeted surviving enemy (free action, 0 AP).
 */
export function applySelectTarget(state: CombatState, enemyId: string): CombatState {
  const found = state.enemies.find((u) => u.id === enemyId && !u.defeated);
  if (!found) return state;
  return {
    ...state,
    selectedEnemyId: found.id,
    enemy: toEnemySnapshot(found),
  };
}

function findEscortSpawnTile(
  origin: GridPoint,
  occupied: GridPoint[],
  walkable: WalkabilityGrid
): GridPoint {
  const isOccupied = (x: number, y: number) => occupied.some((o) => o.x === x && o.y === y);
  const offsets: GridPoint[] = [
    { x: 1, y: 1 },
    { x: -1, y: 1 },
    { x: 1, y: -1 },
    { x: -1, y: -1 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
    { x: 0, y: -2 },
    { x: 2, y: 1 },
    { x: 1, y: 2 },
    { x: -2, y: 1 },
    { x: 1, y: -2 },
    { x: 2, y: -1 },
    { x: -1, y: 2 },
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  for (const off of offsets) {
    const nx = origin.x + off.x;
    const ny = origin.y + off.y;
    if (nx < 1 || ny < 1 || nx >= walkable.width - 1 || ny >= walkable.height - 1) continue;
    if (!walkable.isWalkable(nx, ny)) continue;
    if (isOccupied(nx, ny)) continue;
    return { x: nx, y: ny };
  }
  for (let r = 2; r <= 5; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = origin.x + dx;
        const ny = origin.y + dy;
        if (nx < 1 || ny < 1 || nx >= walkable.width - 1 || ny >= walkable.height - 1) continue;
        if (!walkable.isWalkable(nx, ny)) continue;
        if (isOccupied(nx, ny)) continue;
        return { x: nx, y: ny };
      }
    }
  }
  return {
    x: Math.min(walkable.width - 2, origin.x + 1),
    y: origin.y,
  };
}

export function createCombatState(
  officer: PatrolOfficerDef,
  playerWorldPos: GridPoint,
  officerWorldPos: GridPoint,
  chaosState?: ChaosWorldState | null,
  walkable?: WalkabilityGrid
): CombatState {
  const spawnGrid = walkable ?? UNIFIED_WORLD_BLUEPRINT.baseWalkable;
  const px = Math.round(playerWorldPos.x);
  const py = Math.round(playerWorldPos.y);
  let ex = Math.round(officerWorldPos.x);
  let ey = Math.round(officerWorldPos.y);
  if (ex === px && ey === py) {
    ex = Math.min(UNIFIED_WORLD_BLUEPRINT.size - 2, ex + 1);
  }

  const apBoost = chaosState ? getActiveApBoost(chaosState) : 0;
  const hpShield = chaosState ? getActiveHpShield(chaosState) : 0;
  const freeDrink = chaosState ? hasFreeDrinkBuff(chaosState) : false;
  const opinion = chaosState ? getDistrictOpinionPressure(chaosState, officer.district) : 0;
  const disabledEliteTraits =
    chaosState && officer.tier === 'elite'
      ? getDisabledEliteTraitKeys(chaosState, officer.id)
      : [];

  let allyAssistName: string | null = null;
  if (chaosState && officer.tier === 'elite') {
    const chain = getEliteCommandChain(officer.id);
    if (chain) {
      const defectedSub = chain.subordinateIds.find((sid) =>
        chaosState.defectedOfficerIds.includes(sid)
      );
      if (defectedSub) {
        const subDef = PATROL_OFFICERS.find((o) => o.id === defectedSub);
        allyAssistName = subDef?.name ?? '倒戈哨兵';
      }
    }
  }

  const activeBuffLabels: string[] = [];
  if (apBoost > 0) activeBuffLabels.push(`行动上限 +${apBoost}`);
  if (hpShield > 0) activeBuffLabels.push(`街头护盾 +${hpShield}`);
  if (freeDrink) activeBuffLabels.push('开局自带毒酒');

  const syncedTiles: CombatTileEffect[] = chaosState
    ? getWorldFloorTilesNear(chaosState, { x: px, y: py }, 14).map((t) => ({
        id: t.id,
        kind: t.kind,
        gx: t.gx,
        gy: t.gy,
        turnsLeft: 6,
        strength: t.strength,
        sourceLabel: t.sourceLabel,
      }))
    : [];

  const player: CombatPlayerState = {
    gx: px,
    gy: py,
    hp: 78 + hpShield,
    maxHp: 78 + hpShield,
    ap: 3 + apBoost,
    maxAp: 3 + apBoost,
    guarding: false,
    hiddenTurns: 0,
    rattledTurns: 0,
    brewedDrink: freeDrink ? 'poison_brew' : 'none',
    drinksOffered: 0,
  };

  const leader: CombatEnemyUnit = {
    id: `${officer.id}_lead`,
    name: officer.name,
    rank: officer.rank,
    tier: officer.tier,
    isLeader: true,
    gx: ex,
    gy: ey,
    hp: officer.maxHp,
    maxHp: officer.maxHp,
    resolve: Math.max(12, officer.maxResolve - opinion * 5),
    maxResolve: officer.maxResolve,
    alertLevel: officer.tier === 'elite' ? (opinion >= 2 ? 1 : 2) : opinion >= 1 ? 0 : 1,
    poisonedTurns: 0,
    drowsyTurns: 0,
    coughingTurns: 0,
    stunnedTurns: 0,
    distractedTarget: null,
    lastSpeechText: officer.introLine,
    lastSpeechNonce: 1,
    intentLabel: officer.tier === 'elite' ? '高度戒备 · 威压逼近' : '戒备盘问',
    intentTile: null,
    batonDamage: officer.batonDamage,
    stepSpeed: officer.stepSpeed ?? 2,
    drinkResist: officer.drinkResist ?? 0,
    poisonTickDmg: officer.poisonTickDmg ?? 11,
    armorReduction: officer.armorReduction ?? 0,
    persuasionResist: officer.persuasionResist ?? 0,
    defeated: false,
    defeatReason: null,
  };
  const leaderIntent = computeOfficerIntent(leader, player, spawnGrid);
  leader.intentLabel = leaderIntent.label;
  leader.intentTile = leaderIntent.tile;

  // Multi-enemy squad: regular officers bring 1 backup constable (2 total); elites bring 2 escorts (3 total)!
  const escortCount = officer.tier === 'elite' ? 2 : 1;
  const profiles = ESCORT_PROFILES[officer.district] ?? ESCORT_PROFILES.yard;
  const occupied: GridPoint[] = [
    { x: px, y: py },
    { x: ex, y: ey },
  ];
  const escorts: CombatEnemyUnit[] = [];
  for (let i = 0; i < escortCount; i++) {
    const pos = findEscortSpawnTile({ x: ex, y: ey }, occupied, spawnGrid);
    occupied.push(pos);
    const prof = profiles[i % profiles.length];
    const escortMaxHp = officer.tier === 'elite' ? 46 : 38;
    const escortMaxResolve = officer.tier === 'elite' ? 30 : 24;
    const escort: CombatEnemyUnit = {
      id: `${officer.id}_escort_${i + 1}`,
      name: prof.name,
      rank: prof.rank,
      tier: 'regular',
      isLeader: false,
      gx: pos.x,
      gy: pos.y,
      hp: escortMaxHp,
      maxHp: escortMaxHp,
      resolve: Math.max(10, escortMaxResolve - opinion * 3),
      maxResolve: escortMaxResolve,
      alertLevel: opinion >= 1 ? 0 : 1,
      poisonedTurns: 0,
      drowsyTurns: 0,
      coughingTurns: 0,
      stunnedTurns: 0,
      distractedTarget: null,
      lastSpeechText: prof.line,
      lastSpeechNonce: 0,
      intentLabel: '协防逼近',
      intentTile: null,
      batonDamage: officer.tier === 'elite' ? 11 : 8,
      stepSpeed: 2,
      drinkResist: 0,
      poisonTickDmg: 11,
      armorReduction: 0,
      persuasionResist: 0,
      defeated: false,
      defeatReason: null,
    };
    const eIntent = computeOfficerIntent(escort, player, spawnGrid);
    escort.intentLabel = eIntent.label;
    escort.intentTile = eIntent.tile;
    escorts.push(escort);
  }

  const enemies: CombatEnemyUnit[] = [leader, ...escorts];
  const enemy = toEnemySnapshot(leader);

  const chaosIntroLogs: CombatLogEntry[] = [];
  if (opinion > 0) {
    const oMeta = getOpinionPressureMeta(opinion);
    chaosIntroLogs.push({
      id: makeFxId('log'),
      speaker: '舆论压力',
      text: `本区处于「${oMeta.label}」：${oMeta.effectText}。`,
      tone: 'system',
    });
  }
  if (disabledEliteTraits.length > 0) {
    chaosIntroLogs.push({
      id: makeFxId('log'),
      speaker: '权力瓦解',
      text: `已废除${officer.name}的 ${disabledEliteTraits.length} 项指挥特性，权力链出现裂痕！`,
      tone: 'persuade',
    });
  }
  if (syncedTiles.length > 0) {
    chaosIntroLogs.push({
      id: makeFxId('log'),
      speaker: '地形连锁',
      text: `现场继承了街区留下的 ${syncedTiles.length} 处减益地面，可引敌踩踏削弱！`,
      tone: 'system',
    });
  }

  return {
    officer,
    phase: 'player',
    turnNumber: 1,
    actionMode: 'move',
    talkOpen: false,
    brewMenuOpen: false,
    player,
    enemy,
    enemies,
    selectedEnemyId: leader.id,
    tileEffects: syncedTiles,
    floatingTexts: [
      {
        id: makeFxId('ft'),
        gx: ex,
        gy: ey,
        text: `！${enemies.length}人小队合围`,
        tone: 'status',
        createdAt: performance.now(),
        durationMs: 1650,
      },
      ...escorts.map((esc) => ({
        id: makeFxId('ft'),
        gx: esc.gx,
        gy: esc.gy,
        text: `增援 · ${esc.name}`,
        tone: 'info' as const,
        createdAt: performance.now(),
        durationMs: 1450,
      })),
    ],
    skillAnims: [],
    combatLog: [
      {
        id: makeFxId('log'),
        speaker: `${officer.name} · ${officer.rank}`,
        text: officer.introLine,
        tone: 'enemy',
      },
      {
        id: makeFxId('log'),
        speaker: '增援包抄',
        text: `${escorts.map((e) => `${e.name}(${e.rank})`).join('、')}已赶到现场，共 ${enemies.length} 名敌方单位！点击上方目标卡片或按 Tab 切换目标。`,
        tone: 'system',
      },
      ...chaosIntroLogs,
      {
        id: makeFxId('log'),
        speaker: '战术提示',
        text: '可「破坏地形」触发 QTE 制造减益地面；「声东击西」可同时引开多名巡警；「嘴炮说服」可逐个瓦解敌方戒心。',
        tone: 'system',
      },
    ],
    usedTalkIds: [],
    victoryReason: null,
    resolutionNote: '',
    pendingEnemyTurn: false,
    lastRollSummary: null,
    retreatWorldPos: localToWorldGrid(
      officer.district,
      DISTRICT_BLUEPRINTS[officer.district].spawn
    ),
    chaosOpinion: opinion,
    disabledEliteTraits,
    allyAssistName,
    allyAssistTriggered: false,
    activeBuffLabels,
    pendingSabotageKind: 'broken_glass',
  };
}

/**
 * BFS reachable floor tiles from player's current position within MOVE_RANGE_TILES.
 */
export function computeReachableTiles(
  origin: GridPoint,
  blocked: GridPoint[],
  walkable: WalkabilityGrid,
  maxSteps = MOVE_RANGE_TILES
): GridPoint[] {
  const size = walkable.width;
  const blockedSet = new Set(blocked.map((b) => `${b.x},${b.y}`));
  const visited = new Map<string, number>();
  const queue: Array<{ x: number; y: number; dist: number }> = [{ x: origin.x, y: origin.y, dist: 0 }];
  visited.set(`${origin.x},${origin.y}`, 0);
  const out: GridPoint[] = [];

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist >= maxSteps) continue;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (!walkable.isWalkable(nx, ny)) continue;
      const key = `${nx},${ny}`;
      if (blockedSet.has(key)) continue;
      if (visited.has(key)) continue;
      visited.set(key, cur.dist + 1);
      out.push({ x: nx, y: ny });
      queue.push({ x: nx, y: ny, dist: cur.dist + 1 });
    }
  }

  return out;
}

/**
 * Compute targeted tiles for the currently selected mechanism mode.
 */
export function computeTargetTiles(
  state: CombatState,
  walkable: WalkabilityGrid
): GridPoint[] {
  const { player, actionMode } = state;
  const alive = state.enemies.filter((u) => !u.defeated);
  if (state.phase !== 'player' || player.ap <= 0) return [];
  if (actionMode === 'move') {
    return computeReachableTiles(
      { x: player.gx, y: player.gy },
      alive.map((u) => ({ x: u.gx, y: u.gy })),
      walkable,
      MOVE_RANGE_TILES
    );
  }
  if (actionMode === 'offer_drink') {
    if (player.brewedDrink === 'none') return [];
    return alive
      .filter((u) => gridChebyshev({ x: player.gx, y: player.gy }, { x: u.gx, y: u.gy }) <= OFFER_DRINK_RANGE)
      .map((u) => ({ x: u.gx, y: u.gy }));
  }
  if (actionMode === 'strike') {
    return alive
      .filter((u) => gridChebyshev({ x: player.gx, y: player.gy }, { x: u.gx, y: u.gy }) <= STRIKE_RANGE)
      .map((u) => ({ x: u.gx, y: u.gy }));
  }
  if (actionMode === 'distraction' || actionMode === 'tripwire' || actionMode === 'sabotage') {
    const range =
      actionMode === 'distraction'
        ? DISTRACTION_RANGE
        : actionMode === 'sabotage'
        ? SABOTAGE_RANGE
        : TRIPWIRE_RANGE;
    const size = walkable.width;
    const res: GridPoint[] = [];
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        const nx = player.gx + dx;
        const ny = player.gy + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        if (!walkable.isWalkable(nx, ny)) continue;
        if (nx === player.gx && ny === player.gy) continue;
        if (actionMode !== 'sabotage' && alive.some((u) => u.gx === nx && u.gy === ny)) continue;
        if (Math.abs(dx) + Math.abs(dy) <= range + 1) {
          res.push({ x: nx, y: ny });
        }
      }
    }
    return res;
  }
  return [];
}

function appendFloat(
  list: CombatFloatingText[],
  gx: number,
  gy: number,
  text: string,
  tone: CombatFloatingText['tone']
): CombatFloatingText[] {
  const now = performance.now();
  return [
    ...list.filter((f) => now - f.createdAt < f.durationMs),
    { id: makeFxId('ft'), gx, gy, text, tone, createdAt: now, durationMs: 1650 },
  ];
}

function appendAnim(
  list: CombatSkillAnim[],
  spec: Omit<CombatSkillAnim, 'id' | 'createdAt'>
): CombatSkillAnim[] {
  const now = performance.now();
  return [
    ...list.filter((a) => now - a.createdAt < a.durationMs + 250),
    { ...spec, id: makeFxId('anim'), createdAt: now },
  ];
}

function appendLog(
  list: CombatLogEntry[],
  speaker: string,
  text: string,
  tone: CombatLogEntry['tone']
): CombatLogEntry[] {
  return [...list.slice(-14), { id: makeFxId('log'), speaker, text, tone }];
}

function checkOfficerDefeated(state: CombatState): CombatState {
  let logList = state.combatLog;
  let fxList = state.floatingTexts;
  let moraleShock = 0;

  const updatedEnemies = state.enemies.map((u) => {
    if (u.defeated) return u;
    if (u.hp <= 0) {
      logList = appendLog(
        logList,
        u.name,
        u.isLeader ? state.officer.koWinLine : '唔……我先撑不住退开了……',
        'enemy'
      );
      fxList = appendFloat(fxList, u.gx, u.gy, `${u.name}倒地`, 'damage');
      if (u.isLeader) moraleShock = Math.max(moraleShock, 10);
      return {
        ...u,
        hp: 0,
        defeated: true,
        defeatReason: 'ko' as const,
        lastSpeechText: u.isLeader ? state.officer.koWinLine : '唔……别打了，我退开……',
        lastSpeechNonce: u.lastSpeechNonce + 1,
      };
    }
    if (u.resolve <= 0) {
      logList = appendLog(
        logList,
        u.name,
        u.isLeader ? state.officer.persuadeWinLine : '行、行吧，长官不拦我也不管了，我先撤了。',
        'persuade'
      );
      fxList = appendFloat(fxList, u.gx, u.gy, `${u.name}放下警棍`, 'persuade');
      if (u.isLeader) moraleShock = Math.max(moraleShock, 12);
      return {
        ...u,
        resolve: 0,
        defeated: true,
        defeatReason: 'persuade' as const,
        lastSpeechText: u.isLeader ? state.officer.persuadeWinLine : '这趟差事我不管了……',
        lastSpeechNonce: u.lastSpeechNonce + 1,
      };
    }
    return u;
  });

  // Taking out the squad leader shakes the surviving escorts' resolve!
  const finalEnemies =
    moraleShock > 0
      ? updatedEnemies.map((u) => {
          if (u.defeated || u.isLeader) return u;
          const nextRes = Math.max(0, u.resolve - moraleShock);
          if (nextRes === 0) {
            logList = appendLog(logList, u.name, '见长官收手，犹豫片刻后也默默退到了巷口。', 'persuade');
            fxList = appendFloat(fxList, u.gx, u.gy, '士气崩溃 · 撤退', 'persuade');
            return {
              ...u,
              resolve: 0,
              defeated: true,
              defeatReason: 'persuade' as const,
            };
          }
          return { ...u, resolve: nextRes };
        })
      : updatedEnemies;

  const remaining = finalEnemies.filter((u) => !u.defeated);
  if (remaining.length === 0) {
    const persuadeCount = finalEnemies.filter((u) => u.defeatReason === 'persuade').length;
    const isPersuadeWin = persuadeCount >= Math.ceil(finalEnemies.length / 2);
    const leader = finalEnemies.find((u) => u.isLeader) ?? finalEnemies[0];
    return {
      ...state,
      phase: 'victory',
      victoryReason: isPersuadeWin ? 'persuade' : 'ko',
      talkOpen: false,
      brewMenuOpen: false,
      pendingEnemyTurn: false,
      enemies: finalEnemies,
      selectedEnemyId: leader.id,
      enemy: toEnemySnapshot(leader),
      floatingTexts: fxList,
      combatLog: logList,
      resolutionNote: isPersuadeWin
        ? `你瓦解了${state.officer.name}及其小队（共 ${finalEnemies.length} 人）的戒心，街区重新放行！`
        : `你成功制服了${state.officer.name}及其小队（共 ${finalEnemies.length} 人），封锁暂时解除。`,
    };
  }

  const nextSelected =
    remaining.find((u) => u.id === state.selectedEnemyId) ?? remaining[0];
  return {
    ...state,
    enemies: finalEnemies,
    selectedEnemyId: nextSelected.id,
    enemy: toEnemySnapshot(nextSelected),
    floatingTexts: fxList,
    combatLog: logList,
  };
}

/**
 * Player tactical movement onto a reachable map tile (costs 1 AP).
 */
export function applyPlayerMove(state: CombatState, dest: GridPoint): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const apLeft = state.player.ap - 1;
  let next: CombatState = {
    ...state,
    player: {
      ...state.player,
      gx: dest.x,
      gy: dest.y,
      ap: apLeft,
    },
    floatingTexts: appendFloat(state.floatingTexts, dest.x, dest.y, '走位', 'info'),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'move_dash',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: dest.x,
      toGy: dest.y,
      durationMs: 420,
    }),
    combatLog: appendLog(state.combatLog, '行动', `你借着雨雾挪步至 (${dest.x}, ${dest.y})。`, 'player'),
  };
  const refreshedEnemies = next.enemies.map((u) => {
    if (u.defeated) return u;
    const intent = computeOfficerIntent(u, next.player);
    return { ...u, intentLabel: intent.label, intentTile: intent.tile };
  });
  const sel =
    refreshedEnemies.find((u) => u.id === next.selectedEnemyId && !u.defeated) ??
    refreshedEnemies.find((u) => !u.defeated) ??
    refreshedEnemies[0];
  next.enemies = refreshedEnemies;
  next.enemy = toEnemySnapshot(sel);
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Brew a tactical drink (poison, sleep draft, or spicy tonic) costing 1 AP.
 */
export function applyBrewDrink(
  state: CombatState,
  drink: Exclude<BrewedDrinkType, 'none'>
): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const recipe = BREW_RECIPE_MAP[drink];
  const apLeft = state.player.ap - 1;
  const next: CombatState = {
    ...state,
    brewMenuOpen: false,
    actionMode: 'offer_drink',
    player: {
      ...state.player,
      brewedDrink: drink,
      ap: apLeft,
    },
    floatingTexts: appendFloat(
      state.floatingTexts,
      state.player.gx,
      state.player.gy,
      `调成：${recipe.shortLabel}`,
      'poison'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'brew_drink',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: state.player.gx,
      toGy: state.player.gy,
      durationMs: 820,
      variant: drink,
    }),
    combatLog: appendLog(
      state.combatLog,
      '调制特饮',
      `你借着风衣遮掩迅速调好一杯「${recipe.name}」。靠近 3 格内即可请巡警喝下！`,
      'player'
    ),
  };
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Offer the brewed drink to the patrolling police officer!
 */
export function applyOfferDrink(state: CombatState): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const drink = state.player.brewedDrink;
  if (drink === 'none') return state;
  const target = getActiveEnemyUnit(state);

  const dist = gridChebyshev(
    { x: state.player.gx, y: state.player.gy },
    { x: target.gx, y: target.gy }
  );
  if (dist > OFFER_DRINK_RANGE) {
    return {
      ...state,
      floatingTexts: appendFloat(state.floatingTexts, target.gx, target.gy, '距离太远', 'info'),
    };
  }

  const recipe = BREW_RECIPE_MAP[drink];
  const isElite = target.tier === 'elite';
  const debuffs = getEnemyFloorDebuffs(state);
  const poisonResistDisabled = target.isLeader && state.disabledEliteTraits.includes('poison_resist');
  const resist = poisonResistDisabled ? 0 : target.drinkResist;
  const distracted =
    Boolean(target.distractedTarget) ||
    target.drowsyTurns > 0 ||
    state.player.hiddenTurns > 0 ||
    poisonResistDisabled ||
    (!isElite && target.alertLevel <= 0);
  const rollMod = 1 + (debuffs.onGloom ? 2 : 0) + (state.chaosOpinion >= 2 ? 1 : 0);
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const drinkDc = Math.max(4, 7 + resist + (target.alertLevel === 2 ? 1 : 0) - state.chaosOpinion);
  const acceptedFully = distracted || d1 + d2 + rollMod >= drinkDc;

  const dmg = acceptedFully ? recipe.instantDamage : Math.ceil(recipe.instantDamage * (isElite ? 0.35 : 0.6));
  const resDmg = acceptedFully ? recipe.resolveDamage : Math.ceil(recipe.resolveDamage * (isElite ? 0.35 : 0.5));

  const nextEnemyDraft: CombatEnemyUnit = {
    ...target,
    hp: Math.max(0, target.hp - dmg),
    resolve: Math.max(0, target.resolve - resDmg),
    poisonedTurns: drink === 'poison_brew' ? Math.max(target.poisonedTurns, acceptedFully ? 3 : 2) : target.poisonedTurns,
    drowsyTurns: drink === 'sleep_draft' ? Math.max(target.drowsyTurns, acceptedFully ? 2 : 1) : target.drowsyTurns,
    coughingTurns: drink === 'spicy_tonic' ? Math.max(target.coughingTurns, acceptedFully ? 2 : 1) : target.coughingTurns,
    alertLevel: drink === 'sleep_draft' ? 0 : target.alertLevel,
    lastSpeechText: recipe.drinkLine,
    lastSpeechNonce: target.lastSpeechNonce + 1,
  };
  const intent = computeOfficerIntent(nextEnemyDraft, state.player);
  nextEnemyDraft.intentLabel = intent.label;
  nextEnemyDraft.intentTile = intent.tile;
  const patched = patchActiveEnemy(state, nextEnemyDraft);

  let fxList = appendFloat(
    state.floatingTexts,
    target.gx,
    target.gy,
    dmg > 0 ? `-${dmg} 喝下${recipe.shortLabel}！` : `中招：${recipe.shortLabel}！`,
    'poison'
  );
  if (drink === 'poison_brew') {
    fxList = appendFloat(fxList, target.gx, target.gy, '☠ 中毒 3回合', 'damage');
  } else if (drink === 'sleep_draft') {
    fxList = appendFloat(fxList, target.gx, target.gy, '昏睡 2回合', 'status');
  } else if (drink === 'spicy_tonic') {
    fxList = appendFloat(fxList, target.gx, target.gy, '呛咳虚弱', 'status');
  }

  const nextEffects: CombatTileEffect[] = [
    ...state.tileEffects.filter((e) => e.kind !== 'poison_spill'),
    ...(drink === 'poison_brew'
      ? [{ id: makeFxId('fx'), kind: 'poison_spill' as const, gx: target.gx, gy: target.gy, turnsLeft: 3 }]
      : []),
  ];

  const apLeft = state.player.ap - 1;
  let next: CombatState = {
    ...state,
    actionMode: 'move',
    player: {
      ...state.player,
      ap: apLeft,
      brewedDrink: 'none',
      drinksOffered: state.player.drinksOffered + 1,
    },
    ...patched,
    tileEffects: nextEffects,
    floatingTexts: fxList,
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'offer_drink',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.gx,
      toGy: target.gy,
      durationMs: 960,
      variant: acceptedFully ? drink : `${drink}_resist`,
      shakePx: acceptedFully ? 4.2 : 2.2,
      hitTarget: 'enemy',
    }),
    lastRollSummary: distracted
      ? `${recipe.name}直接见效（${target.name}未防）`
      : `劝饮检定：${d1}+${d2}+${rollMod}=${d1 + d2 + rollMod}（${acceptedFully ? '全额喝下' : '浅尝中招'}）`,
    combatLog: appendLog(
      appendLog(
        state.combatLog,
        '请他喝',
        acceptedFully
          ? `你笑着递上「${recipe.name}」，${target.name}抹了抹雨水仰头喝了大半！`
          : `${target.name}起疑抿了一口「${recipe.name}」，药效仍悄悄渗进胃里！`,
        'player'
      ),
      target.name,
      recipe.drinkLine,
      'enemy'
    ),
  };

  next = checkOfficerDefeated(next);
  if (next.phase === 'player' && apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Toss a coin/pebble onto a floor tile to lure the officer away & lower alert.
 */
export function applyDistraction(state: CombatState, target: GridPoint): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const apLeft = state.player.ap - 1;
  let luredCount = 0;
  const nextEnemies = state.enemies.map((u) => {
    if (u.defeated) return u;
    const d = gridChebyshev({ x: u.gx, y: u.gy }, target);
    if (d <= 6 || u.id === state.selectedEnemyId) {
      luredCount++;
      const updated: CombatEnemyUnit = {
        ...u,
        distractedTarget: target,
        alertLevel: (u.alertLevel === 2 ? 1 : 0) as 0 | 1 | 2,
        lastSpeechText: '嗯？那边什么响动……过去看看！',
        lastSpeechNonce: u.lastSpeechNonce + 1,
      };
      const intent = computeOfficerIntent(updated, state.player);
      updated.intentLabel = intent.label;
      updated.intentTile = intent.tile;
      return updated;
    }
    return u;
  });
  const sel =
    nextEnemies.find((u) => u.id === state.selectedEnemyId && !u.defeated) ??
    nextEnemies.find((u) => !u.defeated) ??
    nextEnemies[0];

  const next: CombatState = {
    ...state,
    actionMode: 'move',
    player: { ...state.player, ap: apLeft },
    enemies: nextEnemies,
    enemy: toEnemySnapshot(sel),
    tileEffects: [
      ...state.tileEffects.filter((e) => e.kind !== 'distraction'),
      { id: makeFxId('fx'), kind: 'distraction', gx: target.x, gy: target.y, turnsLeft: 2 },
    ],
    floatingTexts: appendFloat(state.floatingTexts, target.x, target.y, `叮——引开${luredCount}人`, 'status'),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'distraction',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.x,
      toGy: target.y,
      durationMs: 860,
    }),
    combatLog: appendLog(
      state.combatLog,
      '声东击西',
      `你朝 (${target.x}, ${target.y}) 弹出一枚硬币，成功引开了 ${luredCount} 名敌人的视线（戒心下降）！`,
      'player'
    ),
  };
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Lay a taut brass tripwire trap on a nearby walkable floor tile.
 */
export function applyTripwire(state: CombatState, target: GridPoint): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const apLeft = state.player.ap - 1;
  const next: CombatState = {
    ...state,
    actionMode: 'move',
    player: { ...state.player, ap: apLeft },
    tileEffects: [
      ...state.tileEffects.filter((e) => e.kind !== 'tripwire'),
      { id: makeFxId('fx'), kind: 'tripwire', gx: target.x, gy: target.y, turnsLeft: 4 },
    ],
    floatingTexts: appendFloat(state.floatingTexts, target.x, target.y, '布置绊索', 'status'),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'tripwire',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.x,
      toGy: target.y,
      durationMs: 740,
    }),
    combatLog: appendLog(
      state.combatLog,
      '机关布置',
      `你在 (${target.x}, ${target.y}) 拉好一根暗色黄铜绊索，巡警踩上将摔伤并失衡。`,
      'player'
    ),
  };
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Pop a smoke vial right on the detective's tile (grants 2 turns stealth!).
 */
export function applySmokeVial(state: CombatState): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const apLeft = state.player.ap - 1;
  const nextEnemy: CombatEnemyState = {
    ...state.enemy,
    lastSpeechText: '咳……什么鬼雾气！人呢？别想钻空子！',
    lastSpeechNonce: state.enemy.lastSpeechNonce + 1,
  };
  const nextPlayer = { ...state.player, ap: apLeft, hiddenTurns: 2 };
  const intent = computeOfficerIntent(nextEnemy, nextPlayer);
  nextEnemy.intentLabel = intent.label;
  nextEnemy.intentTile = intent.tile;

  const next: CombatState = {
    ...state,
    actionMode: 'move',
    player: nextPlayer,
    enemy: nextEnemy,
    tileEffects: [
      ...state.tileEffects.filter((e) => e.kind !== 'smoke'),
      { id: makeFxId('fx'), kind: 'smoke', gx: state.player.gx, gy: state.player.gy, turnsLeft: 2 },
    ],
    floatingTexts: appendFloat(
      state.floatingTexts,
      state.player.gx,
      state.player.gy,
      '烟雾隐匿 2回合',
      'status'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'smoke',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: state.player.gx,
      toGy: state.player.gy,
      durationMs: 1120,
      shakePx: 2.5,
    }),
    combatLog: appendLog(
      state.combatLog,
      '烟雾掩护',
      '你捏碎硫磺烟丸，浓烟裹住石板路！巡警无法精准挥棍，说服与脱身更容易成功。',
      'player'
    ),
  };
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Tactical close-range strike / brass flashlight blind.
 */
export function applyFlashlightStrike(state: CombatState): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const target = getActiveEnemyUnit(state);
  const dist = gridChebyshev(
    { x: state.player.gx, y: state.player.gy },
    { x: target.gx, y: target.gy }
  );
  if (dist > STRIKE_RANGE) {
    return {
      ...state,
      floatingTexts: appendFloat(state.floatingTexts, target.gx, target.gy, '射程外', 'info'),
    };
  }
  const impaired =
    target.drowsyTurns > 0 ||
    target.stunnedTurns > 0 ||
    target.poisonedTurns > 0 ||
    target.coughingTurns > 0 ||
    Boolean(target.distractedTarget);
  const bonus = impaired ? 12 : 0;
  const enemyDebuffs = getEnemyFloorDebuffs(state);
  const armorBroken =
    (target.isLeader && state.disabledEliteTraits.includes('armor')) || enemyDebuffs.armorStripped;
  const armorScale =
    !impaired && !armorBroken && target.armorReduction
      ? 1 - target.armorReduction
      : 1;
  const dmg = Math.max(5, Math.round((13 + bonus) * armorScale));
  const patched = patchActiveEnemy(state, {
    hp: Math.max(0, target.hp - dmg),
    resolve: Math.max(0, target.resolve - 4),
    alertLevel: 2,
    lastSpeechText:
      bonus > 0
        ? '啊！眼睛睁不开了——你偷袭！'
        : target.tier === 'elite'
        ? '就这点力气？厚大衣可不是摆设！'
        : '竟敢还手！吃我一警棍！',
    lastSpeechNonce: target.lastSpeechNonce + 1,
  });
  const apLeft = state.player.ap - 1;
  let next: CombatState = {
    ...state,
    actionMode: 'move',
    player: { ...state.player, ap: apLeft, hiddenTurns: 0 },
    ...patched,
    floatingTexts: appendFloat(
      state.floatingTexts,
      target.gx,
      target.gy,
      bonus > 0 ? `-${dmg} 趁虚突袭！` : `-${dmg} 强光近击`,
      'damage'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'strike',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.gx,
      toGy: target.gy,
      durationMs: 680,
      variant: bonus > 0 ? 'crit' : 'normal',
      shakePx: bonus > 0 ? 7.5 : 4.5,
      hitTarget: 'enemy',
    }),
    combatLog: appendLog(
      state.combatLog,
      '近身突袭',
      bonus > 0
        ? `你趁${target.name}破绽大露，反手一记黄铜手电重击造成 ${dmg} 点伤害！`
        : `你用强光晃花${target.name}双眼并趁机抢攻，造成 ${dmg} 点伤害。`,
      'player'
    ),
  };
  next = checkOfficerDefeated(next);
  if (next.phase === 'player' && apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Guard & stabilize breathing (ends player turn with strong damage reduction).
 */
export function applyGuard(state: CombatState): CombatState {
  if (state.phase !== 'player') return state;
  return {
    ...state,
    talkOpen: false,
    brewMenuOpen: false,
    phase: 'enemy',
    pendingEnemyTurn: true,
    player: { ...state.player, guarding: true, ap: 0 },
    floatingTexts: appendFloat(
      state.floatingTexts,
      state.player.gx,
      state.player.gy,
      '格挡警戒',
      'info'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'guard',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: state.player.gx,
      toGy: state.player.gy,
      durationMs: 820,
    }),
    combatLog: appendLog(
      state.combatLog,
      '周旋防守',
      '你压低风衣帽檐稳住下盘，大幅削弱下一次警棍冲击。',
      'player'
    ),
  };
}

/**
 * Attempt to slip away from the tactical encounter.
 */
export function applyEscape(state: CombatState): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const alive = state.enemies.filter((u) => !u.defeated);
  const nearestDist =
    alive.length > 0
      ? Math.min(
          ...alive.map((u) =>
            gridChebyshev({ x: state.player.gx, y: state.player.gy }, { x: u.gx, y: u.gy })
          )
        )
      : 99;
  const allNeutralized = alive.every(
    (u) => u.drowsyTurns > 0 || u.stunnedTurns > 0 || Boolean(u.distractedTarget)
  );
  const guaranteed =
    state.player.hiddenTurns > 0 || allNeutralized || nearestDist >= 4;
  const roll = 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6);
  const escaped = guaranteed || roll >= 7;

  if (escaped) {
    return {
      ...state,
      phase: 'fled',
      victoryReason: 'escape',
      talkOpen: false,
      brewMenuOpen: false,
      pendingEnemyTurn: false,
      resolutionNote: '你借着雾色与巷口拐角顺利甩开了巡警。',
      skillAnims: appendAnim(state.skillAnims, {
        kind: 'escape',
        fromGx: state.player.gx,
        fromGy: state.player.gy,
        toGx: state.player.gx,
        toGy: state.player.gy,
        durationMs: 760,
        variant: 'ok',
      }),
      combatLog: appendLog(state.combatLog, '趁隙脱身', '你翻过雨巷转角，悄然脱出了巡警视线！', 'system'),
    };
  }
  const apLeft = state.player.ap - 1;
  const next: CombatState = {
    ...state,
    player: { ...state.player, ap: apLeft },
    lastRollSummary: `脱身检定：${roll} / 7（未甩开）`,
    floatingTexts: appendFloat(state.floatingTexts, state.player.gx, state.player.gy, '未能甩开', 'info'),
    skillAnims: appendAnim(state.skillAnims, {
      kind: 'escape',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: state.player.gx,
      toGy: state.player.gy,
      durationMs: 650,
      variant: 'fail',
      shakePx: 2.5,
    }),
    combatLog: appendLog(state.combatLog, '脱身失败', '巡警横过警棍拦住了去路！试试扔烟雾罐或声东击西。', 'enemy'),
  };
  if (apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

export interface EnemyFloorDebuffSummary {
  attackMult: number;
  speedPenalty: number;
  blockWhistle: boolean;
  armorStripped: boolean;
  persuasionBonus: number;
  onOil: boolean;
  onGlass: boolean;
  onGloom: boolean;
  onAcid: boolean;
  labels: string[];
}

export function getEnemyFloorDebuffs(state: CombatState): EnemyFloorDebuffSummary {
  const activeOnEnemy = state.tileEffects.filter(
    (e) =>
      e.gx === state.enemy.gx &&
      e.gy === state.enemy.gy &&
      (e.kind === 'oil_slick' ||
        e.kind === 'broken_glass' ||
        e.kind === 'gloom_steam' ||
        e.kind === 'acid_ink')
  );
  let attackMult = 1;
  let speedPenalty = 0;
  let blockWhistle = false;
  let armorStripped = false;
  let persuasionBonus = 0;
  let onOil = false;
  let onGlass = false;
  let onGloom = false;
  let onAcid = false;
  const labels: string[] = [];

  for (const ef of activeOnEnemy) {
    const enh = ef.strength === 'enhanced';
    if (ef.kind === 'oil_slick') {
      onOil = true;
      speedPenalty += enh ? 2 : 1;
      labels.push(enh ? '油污(速-2)' : '油污(速-1)');
    } else if (ef.kind === 'broken_glass') {
      onGlass = true;
      attackMult *= enh ? 0.58 : 0.7;
      labels.push(enh ? '碎玻璃(攻-42%)' : '碎玻璃(攻-30%)');
    } else if (ef.kind === 'gloom_steam') {
      onGloom = true;
      blockWhistle = true;
      persuasionBonus += enh ? 2 : 1;
      labels.push('暗影雾(禁哨/距缩)');
    } else if (ef.kind === 'acid_ink') {
      onAcid = true;
      armorStripped = true;
      attackMult *= 0.8;
      labels.push('墨酸(破甲/攻-20%)');
    }
  }
  return {
    attackMult,
    speedPenalty,
    blockWhistle,
    armorStripped,
    persuasionBonus,
    onOil,
    onGlass,
    onGloom,
    onAcid,
    labels,
  };
}

/**
 * Apply Physical Chaos floor sabotage after the player resolves the sliding-needle QTE.
 */
export function applySabotageFloor(
  state: CombatState,
  target: GridPoint,
  kind: ChaosFloorKind,
  tier: QteTier
): CombatState {
  if (state.phase !== 'player' || state.player.ap <= 0) return state;
  const apLeft = state.player.ap - 1;
  const meta = CHAOS_FLOOR_META[kind];

  if (tier === 'miss') {
    const nextEnemy: CombatEnemyState = {
      ...state.enemy,
      alertLevel: 2,
      lastSpeechText: '什么动静！别想在巷子里搞小动作！',
      lastSpeechNonce: state.enemy.lastSpeechNonce + 1,
    };
    const next: CombatState = {
      ...state,
      actionMode: 'move',
      player: { ...state.player, ap: apLeft },
      enemy: nextEnemy,
      lastRollSummary: `破坏判定失手 · 未生成地面，惊动了${state.officer.name}`,
      floatingTexts: appendFloat(state.floatingTexts, target.x, target.y, '失手惊动！', 'damage'),
      combatLog: appendLog(
        state.combatLog,
        '破坏地形',
        `你在 (${target.x}, ${target.y}) 失手磕响物件，未能制造有效减益地面。`,
        'system'
      ),
    };
    if (apLeft <= 0) {
      next.pendingEnemyTurn = true;
      next.phase = 'enemy';
    }
    return next;
  }

  const strength = tier === 'perfect' ? 'enhanced' : 'normal';
  const turnsLeft = tier === 'perfect' ? 5 : 4;
  const newEffects: CombatTileEffect[] = [
    {
      id: makeFxId('cf'),
      kind,
      gx: target.x,
      gy: target.y,
      turnsLeft,
      strength,
      sourceLabel: '战斗破坏',
    },
  ];
  if (tier === 'perfect') {
    const adjX = target.x + (target.x <= state.enemy.gx ? 1 : -1);
    newEffects.push({
      id: makeFxId('cf'),
      kind,
      gx: adjX,
      gy: target.y,
      turnsLeft,
      strength,
      sourceLabel: '精准波及',
    });
  }

  const filteredPrev = state.tileEffects.filter(
    (e) => !newEffects.some((ne) => ne.gx === e.gx && ne.gy === e.gy && e.kind === ne.kind)
  );

  const hitsEnemyTile = newEffects.some(
    (ne) => ne.gx === state.enemy.gx && ne.gy === state.enemy.gy
  );
  const nextEnemies = state.enemies.map((u) => {
    if (u.defeated) return u;
    const hitU = newEffects.some((ne) => ne.gx === u.gx && ne.gy === u.gy);
    if (!hitU) return u;
    return {
      ...u,
      resolve: Math.max(0, u.resolve - (tier === 'perfect' ? 8 : 4)),
      hp: Math.max(0, u.hp - (kind === 'broken_glass' && tier === 'perfect' ? 6 : 0)),
      lastSpeechText: `可恶！脚下是什么——${meta.name}！`,
      lastSpeechNonce: u.lastSpeechNonce + 1,
    };
  });
  const sel =
    nextEnemies.find((u) => u.id === state.selectedEnemyId && !u.defeated) ??
    nextEnemies.find((u) => !u.defeated) ??
    nextEnemies[0];

  let next: CombatState = {
    ...state,
    actionMode: 'move',
    player: { ...state.player, ap: apLeft },
    enemies: nextEnemies,
    enemy: toEnemySnapshot(sel),
    tileEffects: [...filteredPrev, ...newEffects],
    lastRollSummary:
      tier === 'perfect'
        ? `精准破坏 · 铺设 2 格强化${meta.name}（${meta.shortTag}）`
        : `勉强破坏 · 铺设 1 格${meta.name}（${meta.shortTag}）`,
    floatingTexts: appendFloat(
      state.floatingTexts,
      target.x,
      target.y,
      tier === 'perfect' ? `精准·${meta.name}` : meta.name,
      'status'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: kind === 'gloom_steam' ? 'smoke' : 'tripwire_trigger',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.x,
      toGy: target.y,
      durationMs: 780,
      shakePx: tier === 'perfect' ? 5.5 : 3,
      hitTarget: hitsEnemyTile ? 'enemy' : null,
    }),
    combatLog: appendLog(
      state.combatLog,
      '物理混乱',
      `你以「${tier === 'perfect' ? '精准破坏' : '勉强破坏'}」造出${meta.name}（${meta.effectText}）。`,
      'player'
    ),
  };

  next = checkOfficerDefeated(next);
  if (next.phase === 'player' && apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return next;
}

/**
 * Dynamic persuasion dialogue choices tied to the player's traits, coins, unlocked truths,
 * active Chaos debuffs / opinion pressure, and Power Chaos command-chain dismantling!
 */
export function buildPersuasionOptions(
  state: CombatState,
  unlockedTruths: TruthId[],
  coins: number,
  chaosState?: ChaosWorldState | null,
  collectedClues?: Set<number>,
  collectedDossiers?: Set<string>
): PersuasionOption[] {
  const { officer, enemy } = state;
  const debuffs = getEnemyFloorDebuffs(state);
  const impaired =
    enemy.poisonedTurns > 0 || enemy.drowsyTurns > 0 || enemy.coughingTurns > 0 || enemy.stunnedTurns > 0;
  const discount =
    (impaired ? 2 : 0) +
    (enemy.distractedTarget ? 1 : 0) +
    state.chaosOpinion +
    debuffs.persuasionBonus;
  const resDc = officer.persuasionResist ?? 0;

  const options: PersuasionOption[] = [
    {
      id: `${officer.id}_talk_order`,
      label: '援引《雾钟夜巡条令》反将一军',
      sublabel: '秩序检定 · 击中体制软肋',
      trait: 'order',
      dc: Math.max(5, 9 + resDc - discount),
      resolveDamage: 18,
      failResolveBackfire: 2,
      playerLine: '“警官，你无令盘查持证记者，明天警署晨报头版见吧。”',
      successReply: '“唔……慢着，你身上真带了市政编号？这事儿闹大了确实麻烦……”',
      failReply: '“少拿旧报纸唬人！条令我背得比你熟！”',
      alertDelta: -1,
    },
    {
      id: `${officer.id}_talk_doubt`,
      label: '点破他昨晚偷离哨岗的破绽',
      sublabel: '质疑检定 · 心理施压',
      trait: 'doubt',
      dc: Math.max(5, 9 + resDc - discount),
      resolveDamage: 20,
      failResolveBackfire: 3,
      playerLine: '“雨衣袖口干了一半，刚刚是躲在酒馆廊下躲雨吧？”',
      successReply: '“嘘！小声点……你到底是什么人？行行行，别往警长那儿捅。”',
      failReply: '“胡说八道！我看你才像通缉犯！”',
      alertDelta: -1,
    },
    {
      id: `${officer.id}_talk_bribe`,
      label: officer.tier === 'elite' ? '递出 2 枚铜币打点上下' : '不动声色塞进 1 枚铜币茶钱',
      sublabel: officer.tier === 'elite' ? '经济交涉 · 消耗 2 金币' : '经济交涉 · 消耗 1 金币',
      trait: 'bribe',
      dc: officer.tier === 'elite' ? 7 : 5,
      coinCost: officer.tier === 'elite' ? 2 : 1,
      resolveDamage: officer.id === 'police_harbor' || officer.tier === 'elite' ? 28 : 22,
      failResolveBackfire: 0,
      playerLine: '“夜里湿冷，这点热茶钱拿着暖手，我就问几句话就走。”',
      successReply: '“咳……既然你这么懂礼数，那我刚好去巷尾转一圈。”',
      failReply: '“就这点？你当我没见过世面？”',
      alertDelta: -1,
    },
    {
      id: `${officer.id}_talk_innovation`,
      label: '画大饼谈政局风向变化',
      sublabel: '创新检定 · 攻心说服',
      trait: 'innovation',
      dc: Math.max(5, 10 + resDc - discount),
      resolveDamage: 19,
      failResolveBackfire: 2,
      playerLine: '“选举就在明早，现在扣住我，明天两党换届谁来替你背锅？”',
      successReply: '“……你说得也有道理，上面风向变得快，没必要替人挡枪。”',
      failReply: '“别跟我扯什么选举，我只管今晚值班！”',
    },
  ];

  if (unlockedTruths.length > 0) {
    options.unshift({
      id: `${officer.id}_talk_truth`,
      label: '出示已封缄真相卷宗施压',
      sublabel: '铁证威慑 · 超额削减戒心',
      trait: 'truth',
      dc: 5,
      requiresTruth: true,
      resolveDamage: 28,
      failResolveBackfire: 0,
      playerLine: '“看清楚这份按过火漆印的笔录，再拦着就是包庇重案。”',
      successReply: '“这、这是署里压下来的那份卷宗？！好吧……你请便，别提见过我！”',
      failReply: '“让我再瞧两眼——这印泥倒是真的。”',
      alertDelta: -1,
    });
  }

  if (impaired) {
    options.unshift({
      id: `${officer.id}_talk_leverage`,
      label: '趁他药效发作虚弱劝退',
      sublabel: '趁虚嘴炮 · 必定大幅动摇',
      trait: 'leverage',
      dc: 4,
      requiresImpaired: true,
      resolveDamage: 26,
      failResolveBackfire: 0,
      playerLine: '“脸色白得像雾钟石膏了，快找个屋檐坐下吧，这里我替你盯着。”',
      successReply: '“呃……腿发软……你说的对，我得扶着墙喘口气……”',
      failReply: '“呼……别趁人之危……”',
      alertDelta: -1,
    });
  }

  // Power Chaos: inject in-combat command-chain dismantling options for elites!
  if (officer.tier === 'elite' && chaosState) {
    const chain = getEliteCommandChain(officer.id);
    if (chain) {
      for (const node of chain.nodes) {
        if (state.disabledEliteTraits.includes(node.disablesTrait) || chaosState.dismantledNodes.includes(node.id)) {
          continue;
        }
        const check = canDismantleCommandNode(
          chaosState,
          node,
          officer.district,
          collectedClues ?? new Set(),
          collectedDossiers ?? new Set()
        );
        if (check.ok) {
          options.unshift({
            id: `power_break_${node.id}`,
            label: `瓦解指挥链：${node.label}`,
            sublabel: `权力混乱 · 永久废除「${node.traitDisplayName}」`,
            trait: 'power_break',
            dc: 3,
            powerNodeId: node.id,
            resolveDamage: 24,
            failResolveBackfire: 0,
            playerLine: `“你背后那条线已经断了——「${node.label}」就在这里，还替谁撑腰？”`,
            successReply: `“住口……这东西怎么在你手里？！我、我的指挥权限……”`,
            failReply: `“不可能！”`,
            alertDelta: -1,
          });
        }
      }
    }
  }

  // Filter out bribe if unaffordable while keeping it visible as disabled hint via UI
  return options.map((opt) =>
    opt.coinCost && coins < opt.coinCost ? { ...opt } : opt
  );
}

/**
 * Execute an in-combat persuasion ("嘴炮说服") line using 2d6!
 */
export function applyPersuasion(
  state: CombatState,
  option: PersuasionOption,
  coins: number
): { nextState: CombatState; coinSpent: number; brokePowerNodeId?: string } {
  if (state.phase !== 'player' || state.player.ap <= 0) {
    return { nextState: state, coinSpent: 0 };
  }
  if (option.coinCost && coins < option.coinCost) {
    return {
      nextState: {
        ...state,
        floatingTexts: appendFloat(state.floatingTexts, state.player.gx, state.player.gy, '金币不足', 'info'),
      },
      coinSpent: 0,
    };
  }

  const mod =
    option.trait === 'power_break'
      ? 6
      : option.trait === 'truth'
      ? 4
      : option.trait === 'leverage'
      ? 4
      : option.trait === 'bribe'
      ? 2
      : 1;

  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const total = d1 + d2 + mod;
  const succeeded =
    option.trait === 'power_break' ||
    option.trait === 'leverage' ||
    option.trait === 'truth' ||
    total >= option.dc;

  let nextDisabledTraits = state.disabledEliteTraits;
  if (succeeded && option.trait === 'power_break' && option.powerNodeId) {
    const chain = getEliteCommandChain(state.officer.id);
    const node = chain?.nodes.find((n) => n.id === option.powerNodeId);
    if (node && !nextDisabledTraits.includes(node.disablesTrait)) {
      nextDisabledTraits = [...nextDisabledTraits, node.disablesTrait];
      if (node.id === 'cmd_cellar_whistle' || node.id === 'cmd_park_sewer' || node.id === 'cmd_harbor_radio') {
        if (!nextDisabledTraits.includes('swift_step')) {
          nextDisabledTraits = [...nextDisabledTraits, 'swift_step'];
        }
      }
    }
  }

  const target = getActiveEnemyUnit(state);
  const resolveDmg = succeeded ? option.resolveDamage : Math.ceil(option.resolveDamage * 0.25);
  const replyText = succeeded ? option.successReply : option.failReply;
  const nextAlert =
    succeeded && option.alertDelta
      ? (Math.max(0, target.alertLevel + option.alertDelta) as 0 | 1 | 2)
      : target.alertLevel;

  const updatedUnit: CombatEnemyUnit = {
    ...target,
    resolve: Math.max(0, target.resolve - resolveDmg),
    alertLevel: nextAlert,
    lastSpeechText: replyText,
    lastSpeechNonce: target.lastSpeechNonce + 1,
  };
  const intent = computeOfficerIntent(updatedUnit, state.player);
  updatedUnit.intentLabel = intent.label;
  updatedUnit.intentTile = intent.tile;
  const patched = patchActiveEnemy(state, updatedUnit);

  const apLeft = state.player.ap - 1;
  let next: CombatState = {
    ...state,
    disabledEliteTraits: nextDisabledTraits,
    usedTalkIds: state.usedTalkIds.includes(option.id)
      ? state.usedTalkIds
      : [...state.usedTalkIds, option.id],
    player: { ...state.player, ap: apLeft },
    ...patched,
    lastRollSummary:
      option.trait === 'power_break'
        ? `权力瓦解 · ${option.label}（对应技能永久失效）`
        : option.trait === 'leverage'
        ? '趁虚劝退：必中'
        : option.trait === 'truth'
        ? '铁证威慑：必中'
        : `嘴炮检定：2d6(${d1}+${d2}) + ${mod} = ${total} vs DC ${option.dc}（${succeeded ? '说服生效' : '对方动摇有限'}）`,
    floatingTexts: appendFloat(
      state.floatingTexts,
      target.gx,
      target.gy,
      option.trait === 'power_break'
        ? `指挥崩塌！-${resolveDmg} 戒心`
        : succeeded
        ? `-${resolveDmg} 戒心`
        : `-${resolveDmg} 戒心(半效)`,
      'persuade'
    ),
    skillAnims: appendAnim(state.skillAnims, {
      kind: succeeded ? 'persuade_ok' : 'persuade_fail',
      fromGx: state.player.gx,
      fromGy: state.player.gy,
      toGx: target.gx,
      toGy: target.gy,
      durationMs: succeeded ? 980 : 780,
      variant: option.trait,
      shakePx: option.trait === 'power_break' ? 6 : succeeded ? 2.5 : 2.2,
      hitTarget: succeeded ? 'enemy' : null,
    }),
    combatLog: appendLog(
      appendLog(state.combatLog, option.trait === 'power_break' ? '权力瓦解' : '你（嘴炮）', option.playerLine, 'player'),
      target.name,
      replyText,
      succeeded ? 'persuade' : 'enemy'
    ),
  };

  next = checkOfficerDefeated(next);
  if (next.phase === 'player' && apLeft <= 0) {
    next.pendingEnemyTurn = true;
    next.phase = 'enemy';
  }
  return {
    nextState: next,
    coinSpent: option.coinCost ?? 0,
    brokePowerNodeId: succeeded && option.trait === 'power_break' ? option.powerNodeId : undefined,
  };
}

/**
 * Resolve enemy turn: poison DoT ticks -> sleep/stun checks -> tripwire -> A* move -> baton strike.
 */
export function resolveEnemyTurn(
  state: CombatState,
  walkable: WalkabilityGrid
): CombatState {
  if (state.phase === 'victory' || state.phase === 'defeat' || state.phase === 'fled') {
    return state;
  }

  let enemies = state.enemies.map((u) => ({ ...u }));
  let player = { ...state.player };
  let fxList = [...state.floatingTexts];
  let animList = [...state.skillAnims];
  let logList = [...state.combatLog];
  let tileEffects = state.tileEffects
    .map((e) => ({ ...e, turnsLeft: e.turnsLeft - 1 }))
    .filter((e) => e.turnsLeft > 0 || e.kind === 'tripwire');

  let allyAssistTriggered = state.allyAssistTriggered;

  // 0. Power/Social Chaos: Defected regular subordinate officer interferes once on Turn 1!
  if (state.allyAssistName && !allyAssistTriggered) {
    allyAssistTriggered = true;
    enemies = enemies.map((u) => {
      if (u.defeated || !u.isLeader) return u;
      return {
        ...u,
        resolve: Math.max(0, u.resolve - 12),
        alertLevel: Math.max(0, u.alertLevel - 1) as 0 | 1 | 2,
        lastSpeechText: `${state.allyAssistName}！你竟敢在背后倒戈？！`,
        lastSpeechNonce: u.lastSpeechNonce + 1,
      };
    });
    const lead = enemies.find((u) => u.isLeader) ?? enemies[0];
    fxList = appendFloat(fxList, lead.gx, lead.gy, `${state.allyAssistName}倒戈干扰 -12戒心`, 'persuade');
    logList = appendLog(
      logList,
      '哨兵倒戈',
      `已倒戈的${state.allyAssistName}从暗处掷出干扰信物，动摇了${state.officer.name}的阵脚（-12 戒心，戒备下降）！`,
      'persuade'
    );
  }

  // Execute each surviving enemy's turn sequentially
  for (let idx = 0; idx < enemies.length; idx++) {
    const unit = enemies[idx];
    if (unit.defeated) continue;

    // 0B. Acid floor corrosion
    const preDebuffs = getEnemyFloorDebuffs({
      ...state,
      enemy: toEnemySnapshot(unit),
      tileEffects,
    });
    if (preDebuffs.onAcid) {
      const acidDmg = tileEffects.some(
        (e) => e.gx === unit.gx && e.gy === unit.gy && e.kind === 'acid_ink' && e.strength === 'enhanced'
      )
        ? 6
        : 3;
      unit.hp = Math.max(0, unit.hp - acidDmg);
      unit.resolve = Math.max(0, unit.resolve - 3);
      fxList = appendFloat(fxList, unit.gx, unit.gy, `-${acidDmg} 墨酸破甲`, 'poison');
      logList = appendLog(logList, '地面腐蚀', `${unit.name}踏在腐蚀墨酸上，大衣冒烟受损（-${acidDmg} 体力）。`, 'system');
    }

    // 1. Poison DoT tick
    if (unit.poisonedTurns > 0) {
      const poisonDmg = unit.poisonTickDmg;
      unit.hp = Math.max(0, unit.hp - poisonDmg);
      unit.resolve = Math.max(0, unit.resolve - 4);
      unit.poisonedTurns -= 1;
      fxList = appendFloat(fxList, unit.gx, unit.gy, `-${poisonDmg} 毒发！`, 'poison');
      animList = appendAnim(animList, {
        kind: 'poison_tick',
        fromGx: unit.gx,
        fromGy: unit.gy,
        toGx: unit.gx,
        toGy: unit.gy,
        durationMs: 920,
        shakePx: 2.5,
        hitTarget: 'enemy',
      });
      logList = appendLog(logList, '毒性发作', `${unit.name}捂住腹部脸色铁青，苦艾毒酒造成 ${poisonDmg} 点伤害！`, 'system');
    }

    if (unit.hp <= 0 || unit.resolve <= 0) continue;

    // 2. Sleep / stun skips
    let skippedTurn = false;
    if (unit.drowsyTurns > 0) {
      unit.drowsyTurns -= 1;
      unit.lastSpeechText = '呼噜……再睡五分钟……';
      unit.lastSpeechNonce += 1;
      fxList = appendFloat(fxList, unit.gx, unit.gy, 'Zzz 昏睡跳过', 'status');
      animList = appendAnim(animList, {
        kind: 'sleep_wave',
        fromGx: unit.gx,
        fromGy: unit.gy,
        toGx: unit.gx,
        toGy: unit.gy,
        durationMs: 1100,
      });
      logList = appendLog(logList, unit.name, '受安眠薄荷茶影响，呼呼大睡跳过本回合。', 'enemy');
      skippedTurn = true;
    } else if (unit.stunnedTurns > 0) {
      unit.stunnedTurns -= 1;
      fxList = appendFloat(fxList, unit.gx, unit.gy, '眩晕跳过', 'status');
      animList = appendAnim(animList, {
        kind: 'stun_stars',
        fromGx: unit.gx,
        fromGy: unit.gy,
        toGx: unit.gx,
        toGy: unit.gy,
        durationMs: 1000,
      });
      logList = appendLog(logList, unit.name, '刚从绊索上爬起，狼狈地错过了本回合行动。', 'enemy');
      skippedTurn = true;
    }

    // 3. Move along A* toward distracted coin OR player
    if (!skippedTurn) {
      const goal = unit.distractedTarget ?? { x: player.gx, y: player.gy };
      const distToGoal = gridManhattan({ x: unit.gx, y: unit.gy }, goal);
      const alreadyInMelee =
        !unit.distractedTarget &&
        canMeleeAttack({ x: unit.gx, y: unit.gy }, { x: player.gx, y: player.gy }, walkable);
      const rawSpeed =
        unit.isLeader && state.disabledEliteTraits.includes('swift_step')
          ? Math.min(2, unit.stepSpeed)
          : unit.stepSpeed;
      const stepBudget = Math.max(
        1,
        rawSpeed - (unit.coughingTurns > 0 ? 1 : 0) - preDebuffs.speedPenalty
      );

      if (!alreadyInMelee && distToGoal > 0) {
        let path = findAStarPath(walkable, { x: unit.gx, y: unit.gy }, goal);
        let usedFallback = false;
        if (path.length === 0 && !unit.distractedTarget) {
          const basePath = findAStarPath(
            UNIFIED_WORLD_BLUEPRINT.baseWalkable,
            { x: unit.gx, y: unit.gy },
            goal
          );
          if (basePath.length > 0) {
            path = basePath;
            usedFallback = true;
          }
        }
        if (path.length > 0) {
          const steps = Math.min(
            stepBudget,
            unit.distractedTarget ? path.length : Math.max(0, path.length - 1)
          );
          for (let i = 0; i < steps; i++) {
            const step = path[i];
            if (usedFallback && !walkable.isWalkable(step.x, step.y)) break;
            if (step.x === player.gx && step.y === player.gy) break;
            const occupiedByAlly = enemies.some(
              (other, oi) => oi !== idx && !other.defeated && other.gx === step.x && other.gy === step.y
            );
            if (occupiedByAlly) break;
            unit.gx = step.x;
            unit.gy = step.y;

            const hitTrap = tileEffects.find(
              (ef) => ef.kind === 'tripwire' && ef.gx === unit.gx && ef.gy === unit.gy
            );
            if (hitTrap) {
              tileEffects = tileEffects.filter((ef) => ef.id !== hitTrap.id);
              const oilBonus = preDebuffs.onOil ? 6 : 0;
              unit.hp = Math.max(0, unit.hp - (12 + oilBonus));
              unit.resolve = Math.max(0, unit.resolve - 8);
              unit.stunnedTurns = 1;
              unit.lastSpeechText = oilBonus > 0 ? '哇啊！油滑路上绊了个大跟头！' : '哎哟！是谁在石板路上拉了绊索！';
              unit.lastSpeechNonce += 1;
              fxList = appendFloat(fxList, unit.gx, unit.gy, `-${12 + oilBonus} 踩中绊索！`, 'damage');
              animList = appendAnim(animList, {
                kind: 'tripwire_trigger',
                fromGx: unit.gx,
                fromGy: unit.gy,
                toGx: unit.gx,
                toGy: unit.gy,
                durationMs: 880,
                shakePx: 6,
                hitTarget: 'enemy',
              });
              logList = appendLog(
                logList,
                '绊索触发',
                `${unit.name}结结实实摔倒在黄铜绊索上（-${12 + oilBonus} 体力，下回合眩晕）！`,
                'system'
              );
              skippedTurn = true;
              break;
            }
            if (
              !unit.distractedTarget &&
              canMeleeAttack({ x: unit.gx, y: unit.gy }, { x: player.gx, y: player.gy }, walkable)
            ) {
              break;
            }
          }
        }
        if (unit.distractedTarget && unit.gx === unit.distractedTarget.x && unit.gy === unit.distractedTarget.y) {
          unit.distractedTarget = null;
          fxList = appendFloat(fxList, unit.gx, unit.gy, '空无一人？', 'status');
          logList = appendLog(logList, unit.name, '捡起地上的硬币左顾右盼，露出了破绽。', 'enemy');
          skippedTurn = true;
        }
      }

      const postDebuffs = getEnemyFloorDebuffs({
        ...state,
        enemy: toEnemySnapshot(unit),
        tileEffects,
      });
      if (postDebuffs.onGlass) {
        const glassDmg = tileEffects.some(
          (e) => e.gx === unit.gx && e.gy === unit.gy && e.kind === 'broken_glass' && e.strength === 'enhanced'
        )
          ? 5
          : 3;
        unit.hp = Math.max(0, unit.hp - glassDmg);
        fxList = appendFloat(fxList, unit.gx, unit.gy, `-${glassDmg} 碎玻璃割伤`, 'damage');
      }

      if (unit.hp <= 0 || unit.resolve <= 0) continue;

      if (!skippedTurn && state.chaosOpinion >= 3 && state.turnNumber % 2 === 0 && !unit.distractedTarget) {
        skippedTurn = true;
        unit.lastSpeechText = '外面吵得整条街都在看，先别硬来……';
        unit.lastSpeechNonce += 1;
        fxList = appendFloat(fxList, unit.gx, unit.gy, '舆论压制 · 犹豫', 'persuade');
        logList = appendLog(logList, '舆论压力', `全区舆论失控（3阶），${unit.name}被迫收手犹豫。`, 'persuade');
      }

      const inMeleeAfterMove = canMeleeAttack(
        { x: unit.gx, y: unit.gy },
        { x: player.gx, y: player.gy },
        walkable
      );
      const whistleDisabled = state.disabledEliteTraits.includes('whistle');
      const whistleModulo = state.chaosOpinion >= 2 ? 4 : 3;
      const wantsWhistle =
        !skippedTurn &&
        !unit.distractedTarget &&
        unit.isLeader &&
        unit.tier === 'elite' &&
        unit.coughingTurns <= 0 &&
        !inMeleeAfterMove &&
        state.turnNumber % whistleModulo === 0 &&
        player.hiddenTurns <= 0;

      if (wantsWhistle && (whistleDisabled || postDebuffs.blockWhistle)) {
        fxList = appendFloat(
          fxList,
          unit.gx,
          unit.gy,
          whistleDisabled ? '威压哨音已失效！' : '暗影浓雾阻断哨音！',
          'persuade'
        );
        logList = appendLog(
          logList,
          '哨音哑火',
          whistleDisabled
            ? `${unit.name}举起铜哨却无人响应——其指挥链已被你瓦解！`
            : `${unit.name}身处暗影浓雾中，哨音与视线均被阻断！`,
          'system'
        );
      } else if (wantsWhistle) {
        unit.alertLevel = 2;
        player.rattledTurns = 1;
        unit.lastSpeechText = '哔——！小队合围，给我停下别跑！';
        unit.lastSpeechNonce += 1;
        fxList = appendFloat(fxList, player.gx, player.gy, '威压哨音 · 下回合 -1 行动', 'damage');
        animList = appendAnim(animList, {
          kind: 'whistle',
          fromGx: unit.gx,
          fromGy: unit.gy,
          toGx: player.gx,
          toGy: player.gy,
          durationMs: 1050,
          variant: 'elite',
          shakePx: 7,
          hitTarget: 'player',
        });
        logList = appendLog(
          logList,
          '威压哨音',
          `${unit.name}吹响尖锐铜哨震慑全场！你下回合将少 1 点行动点。`,
          'enemy'
        );
      } else if (!skippedTurn && !unit.distractedTarget && inMeleeAfterMove) {
        if (player.hiddenTurns > 0) {
          fxList = appendFloat(fxList, player.gx, player.gy, '烟雾闪避！', 'status');
          animList = appendAnim(animList, {
            kind: 'enemy_dodge',
            fromGx: unit.gx,
            fromGy: unit.gy,
            toGx: player.gx,
            toGy: player.gy,
            durationMs: 700,
          });
          logList = appendLog(logList, unit.name, '在浓烟里挥空一记警棍，什么也没打着！', 'enemy');
        } else {
          const raw = unit.batonDamage;
          const coughScale = unit.coughingTurns > 0 ? 0.5 : 1;
          const guardScale = player.guarding ? 0.4 : 1;
          const opinionScale =
            state.chaosOpinion >= 3 ? 0.75 : state.chaosOpinion >= 2 ? 0.85 : 1;
          const floorScale = postDebuffs.attackMult;
          const dmg = Math.max(
            2,
            Math.round(raw * coughScale * guardScale * opinionScale * floorScale)
          );
          player.hp = Math.max(0, player.hp - dmg);
          unit.lastSpeechText =
            unit.coughingTurns > 0
              ? '咳咳……别以为这样就能跑！'
              : unit.tier === 'elite'
              ? '吃我一记铁头警杖！'
              : '吃我一记巡警棍！';
          unit.lastSpeechNonce += 1;
          fxList = appendFloat(
            fxList,
            player.gx,
            player.gy,
            `-${dmg} ${unit.name}`,
            'damage'
          );
          animList = appendAnim(animList, {
            kind: player.guarding ? 'enemy_block' : 'enemy_baton',
            fromGx: unit.gx,
            fromGy: unit.gy,
            toGx: player.gx,
            toGy: player.gy,
            durationMs: 720,
            variant: unit.tier === 'elite' ? 'elite' : 'regular',
            shakePx: player.guarding ? 3.5 : unit.tier === 'elite' ? 8 : 5,
            hitTarget: 'player',
          });
          logList = appendLog(
            logList,
            unit.name,
            `挥舞${unit.tier === 'elite' ? '铁头警杖' : '木棍'}击中你，造成 ${dmg} 点伤害${player.guarding ? '（格挡减免）' : ''}。`,
            'enemy'
          );
        }
      }
    }

    if (unit.coughingTurns > 0) unit.coughingTurns -= 1;
  }

  // Decrement player temporary statuses and apply rattled AP drain
  if (player.hiddenTurns > 0) player.hiddenTurns -= 1;
  player.guarding = false;
  if (player.rattledTurns > 0) {
    player.ap = Math.max(1, player.maxAp - 1);
    player.rattledTurns -= 1;
  } else {
    player.ap = player.maxAp;
  }

  const afterCheck = checkOfficerDefeated({
    ...state,
    enemies,
    player,
    tileEffects,
    floatingTexts: fxList,
    skillAnims: animList,
    combatLog: logList,
    pendingEnemyTurn: false,
  });
  if (afterCheck.phase === 'victory') return afterCheck;

  if (player.hp <= 0) {
    const fine = state.officer.tier === 'elite' ? 2 : 1;
    const mins = state.officer.tier === 'elite' ? 30 : 20;
    return {
      ...afterCheck,
      phase: 'defeat',
      victoryReason: 'arrest',
      talkOpen: false,
      brewMenuOpen: false,
      pendingEnemyTurn: false,
      resolutionNote: `${state.officer.name}小队制服了你。交出 ${fine} 枚铜币罚金后，被放回本区休憩处休息（时间推进 ${mins} 分钟）。`,
      combatLog: appendLog(afterCheck.combatLog, state.officer.name, state.officer.arrestLine, 'enemy'),
    };
  }

  const refreshed = afterCheck.enemies.map((u) => {
    if (u.defeated) return u;
    const intent = computeOfficerIntent(u, player, walkable);
    return { ...u, intentLabel: intent.label, intentTile: intent.tile };
  });
  const sel =
    refreshed.find((u) => u.id === afterCheck.selectedEnemyId && !u.defeated) ??
    refreshed.find((u) => !u.defeated) ??
    refreshed[0];

  return {
    ...afterCheck,
    phase: 'player',
    turnNumber: state.turnNumber + 1,
    actionMode: 'move',
    pendingEnemyTurn: false,
    allyAssistTriggered,
    player,
    enemies: refreshed,
    selectedEnemyId: sel.id,
    enemy: toEnemySnapshot(sel),
  };
}
