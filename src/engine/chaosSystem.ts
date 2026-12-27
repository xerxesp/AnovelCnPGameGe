import type { MapId } from '../data/crpgWorld';
import { DISTRICT_BLUEPRINTS, localToWorldGrid } from '../engine/districtMaps';

/**
 * Unified 3-Pillar Chaos Gameplay Engine ("三重混乱")
 * 1. Social Chaos (社会混乱): NPC contradictions, observation/instigation, public-opinion pressure, random event buffs.
 * 2. Physical Chaos (物理混乱): Interactive prop sabotage via sliding-needle QTE -> persistent debuff floor tiles.
 * 3. Power Chaos (权力混乱): Dismantling command chains for the 3 existing elite inspectors & 5 regular officers.
 */

export type ChaosFloorKind = 'oil_slick' | 'broken_glass' | 'gloom_steam' | 'acid_ink';

export type QteTier = 'perfect' | 'good' | 'miss';

export type SocialStage = 'dormant' | 'stirring' | 'public' | 'uproar';

export type EliteTraitKey = 'armor' | 'poison_resist' | 'swift_step' | 'whistle';

export interface ChaosFloorTile {
  id: string;
  gx: number;
  gy: number;
  district: MapId;
  kind: ChaosFloorKind;
  strength: 'normal' | 'enhanced';
  /** Turns remaining when active inside tactical combat; world tiles persist until reset or replaced */
  turnsLeft?: number;
  sourceLabel: string;
}

export interface ChaosFloorMeta {
  kind: ChaosFloorKind;
  name: string;
  shortTag: string;
  effectText: string;
  color: string;
  edgeColor: string;
  enhancedExtra: string;
}

export const CHAOS_FLOOR_META: Record<ChaosFloorKind, ChaosFloorMeta> = {
  oil_slick: {
    kind: 'oil_slick',
    name: '油污湿滑面',
    shortTag: '速 -1',
    effectText: '敌方移速 -1，疾步追击失效；叠加绊索伤害 +50%',
    color: 'rgba(42, 34, 24, 0.72)',
    edgeColor: 'rgba(186, 152, 74, 0.8)',
    enhancedExtra: '移速额外受限并有 1 回合打滑风险',
  },
  broken_glass: {
    kind: 'broken_glass',
    name: '碎玻璃瓦砾',
    shortTag: '攻 -30%',
    effectText: '敌方攻击力 -30%，在格内移动或挥棍承受割伤',
    color: 'rgba(156, 174, 182, 0.45)',
    edgeColor: 'rgba(232, 242, 246, 0.85)',
    enhancedExtra: '攻击力 -42%，每次踩踏额外割伤 5 点',
  },
  gloom_steam: {
    kind: 'gloom_steam',
    name: '暗影浓雾区',
    shortTag: '距 -1 · 禁哨',
    effectText: '敌方攻击/警戒范围缩减，无法远距吹响威压哨音，劝降更容易',
    color: 'rgba(34, 42, 50, 0.62)',
    edgeColor: 'rgba(148, 182, 204, 0.78)',
    enhancedExtra: '警戒半径再降 30%，劝饮与说服难度 -2',
  },
  acid_ink: {
    kind: 'acid_ink',
    name: '腐蚀墨酸渍',
    shortTag: '破甲 · 攻 -20%',
    effectText: '抵消敌方护甲减伤并持续压低攻击力与戒心',
    color: 'rgba(54, 78, 46, 0.64)',
    edgeColor: 'rgba(158, 214, 96, 0.85)',
    enhancedExtra: '每回合额外腐蚀 4 点体力与 4 点戒心',
  },
};

export interface ChaosPlayerBuff {
  id: string;
  title: string;
  summary: string;
  kind: 'ap_boost' | 'check_bonus' | 'hp_shield' | 'free_drink';
  value: number;
  chargesLeft: number;
}

export interface RandomEventResult {
  id: string;
  category: 'defection' | 'disruption' | 'stat_boost';
  title: string;
  summary: string;
  district: MapId;
  timestamp: number;
}

export interface SocialConflictDef {
  id: string;
  district: MapId;
  title: string;
  pairLabel: string;
  entityIds: string[];
  /** Clue IDs that reveal flaws in this pair's testimony */
  clueIds: number[];
  /** Dossier IDs that intensify this conflict */
  dossierIds: string[];
  observationHint: string;
  instigationPrompt: string;
  stageLines: Record<SocialStage, string>;
  affectedOfficerIds: string[];
  collateralFloorKind: ChaosFloorKind;
  collateralOffsetLocal: { x: number; y: number };
}

export const SOCIAL_CONFLICTS: SocialConflictDef[] = [
  {
    id: 'conflict_yard',
    district: 'yard',
    title: '失窃信件与车棚谣言',
    pairLabel: '邻居 ↔ 线索商人',
    entityIds: ['ent_yard_neighbor', 'ent_yard_clue_merchant', 'ent_yard_friend_phone'],
    clueIds: [0, 1],
    dossierIds: ['dos_yard_report'],
    observationHint: '邻居总盯着商人的油纸包，商人则在打听车棚挂锁何时换过。',
    instigationPrompt: '点破两人在车棚失窃夜的相互指认，把私下猜忌推成当街对质。',
    stageLines: {
      dormant: '巷口风平浪静，两人只是隔着雨帘互相避开视线。',
      stirring: '私下议论已起，米勒与贝克在巷口巡查时频频回头张望。',
      public: '北巷当众争执引来街坊围观，夜警不得不压低警棍应付舆论。',
      uproar: '旧院北巷舆论沸腾！警署怕把私信丑闻闹大，下令哨兵收敛执法。',
    },
    affectedOfficerIds: ['police_yard', 'police_yard_north'],
    collateralFloorKind: 'broken_glass',
    collateralOffsetLocal: { x: 15, y: 19 },
  },
  {
    id: 'conflict_cellar',
    district: 'cellar',
    title: '地库内鬼与异常账页',
    pairLabel: '候补法官 ↔ 占星师 / 哲学博士',
    entityIds: ['ent_cel_judge', 'ent_cel_astro', 'ent_cel_phd', 'ent_cel_streamer'],
    clueIds: [2, 3, 4],
    dossierIds: ['dos_cellar_minutes', 'dos_cellar_logbook'],
    observationHint: '法官紧攥值班表，占星师与博士却在议论谁向暗探递过复印稿。',
    instigationPrompt: '把异常账页与各方私下指控摊上台面，让地库圆桌彻底失控。',
    stageLines: {
      dormant: '地下室里人人守口如瓶，暗流只停留在茶杯边缘。',
      stirring: '相互猜疑蔓延开来，连门外的暗探脚步都变得迟疑。',
      public: '地库争辩声震得铁门嗡嗡作响，冯·里希特的耳目开始动摇。',
      uproar: '暗账风波彻底失控！地库督察被夹在高层内讧与众怒之间。',
    },
    affectedOfficerIds: ['police_cellar_elite'],
    collateralFloorKind: 'acid_ink',
    collateralOffsetLocal: { x: 21, y: 18 },
  },
  {
    id: 'conflict_park',
    district: 'park',
    title: '政局剪报与封锁丑闻',
    pairLabel: '博客主持人 ↔ 牙医 / 围观市民',
    entityIds: ['ent_park_blogger', 'ent_park_statue', 'ent_park_sewer'],
    clueIds: [5, 6, 7],
    dossierIds: ['dos_park_press'],
    observationHint: '主持人正准备把雕像爆裂与物业内幕录进广播，牙医脸色发白。',
    instigationPrompt: '把封锁线丑闻喂给广播麦克风，让钟楼广场的夜色沸腾起来。',
    stageLines: {
      dormant: '广场冷清寂静，封锁线像一道铁幕压在雨雾上。',
      stirring: '零星议论顺着长椅传开，克劳斯警曹不断摸向腰间条令册。',
      public: '广播号外引来人群围堵问责，瓦格纳的特别封锁令遭到公开质疑。',
      uproar: '钟楼广场群情汹涌！市政厅连夜压热度，特别督察进退两难。',
    },
    affectedOfficerIds: ['police_park', 'police_park_elite'],
    collateralFloorKind: 'gloom_steam',
    collateralOffsetLocal: { x: 23, y: 26 },
  },
  {
    id: 'conflict_harbor',
    district: 'harbor',
    title: '走私账本与弃车保帅',
    pairLabel: '货船船长 ↔ 好友 / 港务暗线',
    entityIds: ['ent_harbor_captain', 'ent_harbor_friend', 'ent_harbor_radio'],
    clueIds: [8, 9, 10],
    dossierIds: ['dos_harbor_ledger', 'dos_branch_election'],
    observationHint: '船长怀疑幕后金主打算拿码头水手与海警当替罪羊。',
    instigationPrompt: '挑明走私账本背后的弃卒名单，彻底点燃码头水手与海警的怒火。',
    stageLines: {
      dormant: '海雾低垂，栈桥上只剩绳索摩擦船舷的闷响。',
      stirring: '水手们窃窃私语，诺兰和霍尔特不再紧盯着每一口货箱。',
      public: '船长怒斥港务上层的声音传遍栈桥，格雷铁腕的威信出现裂痕。',
      uproar: '整个雾海码头炸开了锅！水手罢工声浪逼得总警长顾此失彼。',
    },
    affectedOfficerIds: ['police_harbor_quay', 'police_harbor', 'police_harbor_elite'],
    collateralFloorKind: 'oil_slick',
    collateralOffsetLocal: { x: 26, y: 22 },
  },
];

export interface SabotagePropSpec {
  entityId: string;
  label: string;
  floorKind: ChaosFloorKind;
  difficulty: 'easy' | 'medium' | 'hard';
  district: MapId;
  localTile: { x: number; y: number };
  prompt: string;
}

export const SABOTAGE_PROPS: SabotagePropSpec[] = [
  {
    entityId: 'ent_yard_bike',
    label: '撞翻破损脚踏车与玻璃瓶',
    floorKind: 'broken_glass',
    difficulty: 'easy',
    district: 'yard',
    localTile: { x: 23, y: 20 },
    prompt: '掀翻车棚边的酒瓶与铁架，在巷口铺开碎玻璃瓦砾。',
  },
  {
    entityId: 'ent_puz_yard_wax',
    label: '倾倒煤油灯与蜡屑盒',
    floorKind: 'oil_slick',
    difficulty: 'easy',
    district: 'yard',
    localTile: { x: 16, y: 21 },
    prompt: '踢翻灯油与融蜡，让石板路滑得站不住脚。',
  },
  {
    entityId: 'ent_cel_tv',
    label: '砸破显像管与电闸箱',
    floorKind: 'gloom_steam',
    difficulty: 'medium',
    district: 'cellar',
    localTile: { x: 17, y: 8 },
    prompt: '击碎老式黑白电视机并拉爆保险丝，制造昏暗浓雾区。',
  },
  {
    entityId: 'ent_puz_cel_cabinet',
    label: '打翻印刷墨酸桶',
    floorKind: 'acid_ink',
    difficulty: 'medium',
    district: 'cellar',
    localTile: { x: 9, y: 11 },
    prompt: '撬倒铁柜里的腐蚀油墨桶，溶穿暗探的铁血大衣。',
  },
  {
    entityId: 'ent_park_statue',
    label: '震落爆裂雕像碎石',
    floorKind: 'broken_glass',
    difficulty: 'medium',
    district: 'park',
    localTile: { x: 22, y: 24 },
    prompt: '借裂痕敲下尖锐石片与碎屑，压制巡警挥棍力度。',
  },
  {
    entityId: 'ent_park_sewer',
    label: '拧开下水道蒸汽排阀',
    floorKind: 'gloom_steam',
    difficulty: 'hard',
    district: 'park',
    localTile: { x: 39, y: 22 },
    prompt: '强行撬松检修闸阀，白雾灌满东侧暗渠封锁线。',
  },
  {
    entityId: 'ent_puz_park_watch',
    label: '砸断钟楼电表配电盒',
    floorKind: 'gloom_steam',
    difficulty: 'medium',
    district: 'park',
    localTile: { x: 27, y: 24 },
    prompt: '切断南侧路灯供电，让特别督察陷入视野盲区。',
  },
  {
    entityId: 'ent_puz_harb_crate',
    label: '撬翻走私机油与汽水箱',
    floorKind: 'oil_slick',
    difficulty: 'hard',
    district: 'harbor',
    localTile: { x: 27, y: 22 },
    prompt: '将润滑油桶泼满木栈桥，让格雷铁腕寸步难行。',
  },
  {
    entityId: 'ent_harbor_radio',
    label: '击穿蓄电池酸液箱',
    floorKind: 'acid_ink',
    difficulty: 'hard',
    district: 'harbor',
    localTile: { x: 35, y: 18 },
    prompt: '泼洒电台蓄电池酸液，腐蚀港务总警长的铁甲大衣。',
  },
];

export interface CommandNodeDef {
  id: string;
  label: string;
  description: string;
  disablesTrait: EliteTraitKey;
  traitDisplayName: string;
  defectsOfficerId?: string;
  requireClueIds?: number[];
  requireDossierIds?: string[];
  requireMinOpinion?: number;
  entityIds: string[];
}

export interface EliteCommandChainDef {
  eliteId: 'police_cellar_elite' | 'police_park_elite' | 'police_harbor_elite';
  eliteName: string;
  district: MapId;
  title: string;
  subordinateIds: string[];
  nodes: CommandNodeDef[];
}

export const ELITE_COMMAND_CHAINS: EliteCommandChainDef[] = [
  {
    eliteId: 'police_cellar_elite',
    eliteName: '冯·里希特',
    district: 'cellar',
    title: '地库暗探指挥链',
    subordinateIds: ['police_yard_north'],
    nodes: [
      {
        id: 'cmd_cellar_minutes',
        label: '越权稽查速记残页',
        description: '揭穿他绕过署长私自封锁印刷厂，令「铁血警觉」崩溃并震慑北巷哨兵。',
        disablesTrait: 'armor',
        traitDisplayName: '铁血警觉',
        defectsOfficerId: 'police_yard_north',
        requireDossierIds: ['dos_cellar_minutes'],
        entityIds: ['ent_cel_minutes', 'ent_cel_judge'],
      },
      {
        id: 'cmd_cellar_logbook',
        label: '值班与异常账页',
        description: '证实其私吞查扣物资，彻底击碎「毒饮抗性」。',
        disablesTrait: 'poison_resist',
        traitDisplayName: '毒饮抗性',
        requireDossierIds: ['dos_cellar_logbook'],
        entityIds: ['ent_cel_logbook', 'ent_cel_astro', 'ent_cel_phd'],
      },
      {
        id: 'cmd_cellar_whistle',
        label: '暗格柜假手令编号',
        description: '公开他的紧急呼叫频段失灵，直接禁用「威压哨音」与「疾步追击」。',
        disablesTrait: 'whistle',
        traitDisplayName: '威压哨音',
        requireMinOpinion: 1,
        entityIds: ['ent_puz_cel_cabinet', 'ent_cel_tv'],
      },
    ],
  },
  {
    eliteId: 'police_park_elite',
    eliteName: '瓦格纳',
    district: 'park',
    title: '公园特别封锁链',
    subordinateIds: ['police_park'],
    nodes: [
      {
        id: 'cmd_park_press',
        label: '政局剪报与物业卷宗',
        description: '揭示他只是市政厅的替罪筹码，促使下属克劳斯警曹倒戈撤哨并禁用「威压哨音」。',
        disablesTrait: 'whistle',
        traitDisplayName: '威压哨音',
        defectsOfficerId: 'police_park',
        requireDossierIds: ['dos_park_press'],
        entityIds: ['ent_park_press', 'ent_park_blogger'],
      },
      {
        id: 'cmd_park_statue',
        label: '雕像爆裂责任归属',
        description: '剥夺其特别督察护甲豁免权，「铁甲大衣」失效。',
        disablesTrait: 'armor',
        traitDisplayName: '铁甲大衣',
        requireMinOpinion: 1,
        entityIds: ['ent_park_statue', 'ent_puz_park_statue'],
      },
      {
        id: 'cmd_park_sewer',
        label: '暗渠越权调令',
        description: '暴露封锁线后勤断链，禁用「警觉防毒」与「疾步追击」。',
        disablesTrait: 'swift_step',
        traitDisplayName: '疾步追击',
        requireMinOpinion: 2,
        entityIds: ['ent_park_sewer', 'ent_puz_park_watch'],
      },
    ],
  },
  {
    eliteId: 'police_harbor_elite',
    eliteName: '格雷铁腕',
    district: 'harbor',
    title: '港务总警长权力链',
    subordinateIds: ['police_harbor_quay', 'police_harbor'],
    nodes: [
      {
        id: 'cmd_harbor_ledger',
        label: '走私账本签字实证',
        description: '令堤岸海警诺兰看清顶包真相而倒戈撤哨，同时卸除「铁甲大衣」。',
        disablesTrait: 'armor',
        traitDisplayName: '铁甲大衣',
        defectsOfficerId: 'police_harbor_quay',
        requireDossierIds: ['dos_harbor_ledger'],
        entityIds: ['ent_harbor_ledger', 'ent_harbor_captain'],
      },
      {
        id: 'cmd_harbor_election',
        label: '选战幕后联络单',
        description: '切断港务上层庇护，令栈桥查夜官霍尔特倒戈并废除「威压哨音」。',
        disablesTrait: 'whistle',
        traitDisplayName: '威压哨音',
        defectsOfficerId: 'police_harbor',
        requireDossierIds: ['dos_branch_election'],
        entityIds: ['ent_harbor_secret_doc', 'ent_harbor_friend'],
      },
      {
        id: 'cmd_harbor_radio',
        label: '加密短波撤援指令',
        description: '干扰海警增援频道，彻底破解「百毒难侵」与「疾步追击」。',
        disablesTrait: 'poison_resist',
        traitDisplayName: '百毒难侵',
        requireMinOpinion: 1,
        entityIds: ['ent_harbor_radio', 'ent_puz_harb_radio'],
      },
    ],
  },
];

export const TRAIT_KEY_LABEL: Record<EliteTraitKey, string> = {
  armor: '铁甲防护',
  poison_resist: '毒饮抗性',
  swift_step: '疾步追击',
  whistle: '威压哨音',
};

export interface ChaosWorldState {
  /** conflictId -> current stage */
  socialStages: Record<string, SocialStage>;
  /** conflictId -> observed clue/flaw flag */
  observedConflicts: string[];
  /** Persistent altered/debuff floor tiles across the metropolis */
  floorTiles: ChaosFloorTile[];
  /** Dismantled power-chain node IDs */
  dismantledNodes: string[];
  /** Defected regular patrolling police IDs */
  defectedOfficerIds: string[];
  /** Active temporary protagonist buffs gained from random social events */
  playerBuffs: ChaosPlayerBuff[];
  /** Latest random events shown inside dialogue/combat panels only (no global ticker!) */
  recentEvents: RandomEventResult[];
  /** Noise alert timestamp per district from missed/loud QTEs */
  districtNoiseCounts: Record<MapId, number>;
}

const STAGE_ORDER: SocialStage[] = ['dormant', 'stirring', 'public', 'uproar'];

export function createInitialChaosState(): ChaosWorldState {
  return {
    socialStages: {
      conflict_yard: 'dormant',
      conflict_cellar: 'dormant',
      conflict_park: 'dormant',
      conflict_harbor: 'dormant',
    },
    observedConflicts: [],
    floorTiles: [],
    dismantledNodes: [],
    defectedOfficerIds: [],
    playerBuffs: [],
    recentEvents: [],
    districtNoiseCounts: {
      yard: 0,
      cellar: 0,
      park: 0,
      harbor: 0,
    },
  };
}

export function hydrateChaosState(raw?: Partial<ChaosWorldState> | null): ChaosWorldState {
  const base = createInitialChaosState();
  if (!raw) return base;
  return {
    socialStages: { ...base.socialStages, ...(raw.socialStages || {}) },
    observedConflicts: Array.isArray(raw.observedConflicts) ? raw.observedConflicts : [],
    floorTiles: Array.isArray(raw.floorTiles) ? raw.floorTiles : [],
    dismantledNodes: Array.isArray(raw.dismantledNodes) ? raw.dismantledNodes : [],
    defectedOfficerIds: Array.isArray(raw.defectedOfficerIds) ? raw.defectedOfficerIds : [],
    playerBuffs: Array.isArray(raw.playerBuffs) ? raw.playerBuffs : [],
    recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(-8) : [],
    districtNoiseCounts: { ...base.districtNoiseCounts, ...(raw.districtNoiseCounts || {}) },
  };
}

export function getSocialStageIndex(stage: SocialStage): number {
  return Math.max(0, STAGE_ORDER.indexOf(stage));
}

export function getDistrictOpinionPressure(
  state: ChaosWorldState,
  district: MapId
): 0 | 1 | 2 | 3 {
  const conflict = SOCIAL_CONFLICTS.find((c) => c.district === district);
  if (!conflict) return 0;
  const stage = state.socialStages[conflict.id] ?? 'dormant';
  return getSocialStageIndex(stage) as 0 | 1 | 2 | 3;
}

export function getOpinionPressureMeta(level: 0 | 1 | 2 | 3): {
  label: string;
  effectText: string;
  color: string;
} {
  if (level === 0) {
    return {
      label: '平静（0阶）',
      effectText: '警署执法不受约束',
      color: '#a79b86',
    };
  }
  if (level === 1) {
    return {
      label: '暗流（1阶）',
      effectText: '警戒视野 -15%，劝降检定 -1',
      color: '#d9b265',
    };
  }
  if (level === 2) {
    return {
      label: '哗然（2阶）',
      effectText: '巡警攻击 -15%，精英哨音冷却延后，劝降检定 -2',
      color: '#e09c5f',
    };
  }
  return {
    label: '失控（3阶）',
    effectText: '全区震荡！警官攻击 -25%，精英频频犹豫错失追击，劝降检定 -3',
    color: '#e2887d',
  };
}

export function getEntitySocialConflict(entityId?: string | null): SocialConflictDef | null {
  if (!entityId) return null;
  return SOCIAL_CONFLICTS.find((c) => c.entityIds.includes(entityId)) ?? null;
}

export function getEntitySabotageSpec(entityId?: string | null): SabotagePropSpec | null {
  if (!entityId) return null;
  return SABOTAGE_PROPS.find((p) => p.entityId === entityId) ?? null;
}

export function getEliteCommandChain(eliteId: string): EliteCommandChainDef | null {
  return ELITE_COMMAND_CHAINS.find((c) => c.eliteId === eliteId) ?? null;
}

export function getCommandChainForEntity(entityId?: string | null): {
  chain: EliteCommandChainDef;
  node: CommandNodeDef;
} | null {
  if (!entityId) return null;
  for (const chain of ELITE_COMMAND_CHAINS) {
    const node = chain.nodes.find((n) => n.entityIds.includes(entityId));
    if (node) return { chain, node };
  }
  return null;
}

export function getDisabledEliteTraitKeys(
  state: ChaosWorldState,
  eliteId: string
): EliteTraitKey[] {
  const chain = getEliteCommandChain(eliteId);
  if (!chain) return [];
  const disabled = new Set<EliteTraitKey>();
  for (const node of chain.nodes) {
    if (state.dismantledNodes.includes(node.id)) {
      disabled.add(node.disablesTrait);
      // Secondary cascading disables on final high-tier nodes
      if (node.id === 'cmd_cellar_whistle' || node.id === 'cmd_park_sewer' || node.id === 'cmd_harbor_radio') {
        disabled.add('swift_step');
      }
    }
  }
  return [...disabled];
}

export function isOfficerDefected(state: ChaosWorldState, officerId: string): boolean {
  return state.defectedOfficerIds.includes(officerId);
}

export function getActiveCheckBonus(state: ChaosWorldState): number {
  return state.playerBuffs
    .filter((b) => b.kind === 'check_bonus' && b.chargesLeft > 0)
    .reduce((sum, b) => sum + b.value, 0);
}

export function getActiveApBoost(state: ChaosWorldState): number {
  return state.playerBuffs
    .filter((b) => b.kind === 'ap_boost' && b.chargesLeft > 0)
    .reduce((sum, b) => sum + b.value, 0);
}

export function getActiveHpShield(state: ChaosWorldState): number {
  return state.playerBuffs
    .filter((b) => b.kind === 'hp_shield' && b.chargesLeft > 0)
    .reduce((sum, b) => sum + b.value, 0);
}

export function hasFreeDrinkBuff(state: ChaosWorldState): boolean {
  return state.playerBuffs.some((b) => b.kind === 'free_drink' && b.chargesLeft > 0);
}

export function consumeCombatEntryBuffs(state: ChaosWorldState): ChaosWorldState {
  const nextBuffs = state.playerBuffs
    .map((b) => ({ ...b, chargesLeft: Math.max(0, b.chargesLeft - 1) }))
    .filter((b) => b.chargesLeft > 0);
  return { ...state, playerBuffs: nextBuffs };
}

let chaosSeq = 1;
function makeChaosId(prefix: string): string {
  return `${prefix}_${Date.now()}_${chaosSeq++}`;
}

export function markConflictObserved(
  state: ChaosWorldState,
  conflictId: string
): ChaosWorldState {
  if (state.observedConflicts.includes(conflictId)) return state;
  return {
    ...state,
    observedConflicts: [...state.observedConflicts, conflictId],
  };
}

/**
 * Roll a social instigation action to escalate an NPC conflict,
 * raising public-opinion pressure and drawing a random event reward.
 */
export function runSocialInstigation(
  state: ChaosWorldState,
  conflict: SocialConflictDef,
  collectedClues: Set<number>,
  collectedDossiers: Set<string>,
  bonusFromOpinion = 0
): {
  nextState: ChaosWorldState;
  success: boolean;
  newStage: SocialStage;
  rollSummary: string;
  eventResult: RandomEventResult | null;
} {
  const currentStage = state.socialStages[conflict.id] ?? 'dormant';
  const curIdx = getSocialStageIndex(currentStage);
  if (curIdx >= 3) {
    return {
      nextState: state,
      success: true,
      newStage: 'uproar',
      rollSummary: '本区舆论已达顶点（3阶），警署全面受制。',
      eventResult: null,
    };
  }

  const clueBonus = conflict.clueIds.filter((id) => collectedClues.has(id)).length;
  const dossierBonus = conflict.dossierIds.filter((id) => collectedDossiers.has(id)).length * 2;
  const observedBonus = state.observedConflicts.includes(conflict.id) ? 1 : 0;
  const buffBonus = getActiveCheckBonus(state);
  const totalMod = Math.min(5, clueBonus + dossierBonus + observedBonus + buffBonus + bonusFromOpinion);

  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const dc = 7 + curIdx; // 7 -> 8 -> 9
  const total = d1 + d2 + totalMod;
  const success = total >= dc;

  if (!success) {
    return {
      nextState: markConflictObserved(state, conflict.id),
      success: false,
      newStage: currentStage,
      rollSummary: `挑拨检定 ${d1}+${d2}+${totalMod}=${total}（目标 ${dc}）· 对方暂未彻底撕破脸`,
      eventResult: null,
    };
  }

  const newStage = STAGE_ORDER[curIdx + 1];
  const nextStages = { ...state.socialStages, [conflict.id]: newStage };
  let nextDefected = [...state.defectedOfficerIds];
  let nextFloorTiles = [...state.floorTiles];
  let nextBuffs = [...state.playerBuffs];

  // Draw a random event reward from the 3-pillar event deck!
  const candidateRegulars = conflict.affectedOfficerIds.filter(
    (id) => !id.endsWith('_elite') && !nextDefected.includes(id)
  );
  const roll = Math.random();
  let eventResult: RandomEventResult;

  if (candidateRegulars.length > 0 && roll < 0.36) {
    const defectedId = candidateRegulars[Math.floor(Math.random() * candidateRegulars.length)];
    nextDefected = [...nextDefected, defectedId];
    eventResult = {
      id: makeChaosId('evt'),
      category: 'defection',
      title: '巡警倒戈撤哨',
      summary: '街头哗然迫使一名常规巡警拒绝再替上司盯梢，并在精英对峙时提供场外干扰！',
      district: conflict.district,
      timestamp: Date.now(),
    };
  } else if (roll < 0.7) {
    const wt = localToWorldGrid(conflict.district, conflict.collateralOffsetLocal);
    const floorMeta = CHAOS_FLOOR_META[conflict.collateralFloorKind];
    nextFloorTiles = upsertFloorTile(nextFloorTiles, {
      id: makeChaosId('cf'),
      gx: wt.x,
      gy: wt.y,
      district: conflict.district,
      kind: conflict.collateralFloorKind,
      strength: newStage === 'uproar' ? 'enhanced' : 'normal',
      sourceLabel: `争执波及（${conflict.pairLabel}）`,
    });
    eventResult = {
      id: makeChaosId('evt'),
      category: 'disruption',
      title: `连带物理破坏 · ${floorMeta.name}`,
      summary: `争执推搡打翻了附近器物，街头已生成「${floorMeta.name}」（${floorMeta.shortTag}）。`,
      district: conflict.district,
      timestamp: Date.now(),
    };
  } else {
    const buffPool: Array<Omit<ChaosPlayerBuff, 'id'>> = [
      {
        title: '民心掩护（检定 +1）',
        summary: '围观者主动遮挡视线，接下来 2 场行动/挑拨检定 +1。',
        kind: 'check_bonus',
        value: 1,
        chargesLeft: 2,
      },
      {
        title: '迅捷契机（行动 +1）',
        summary: '街头骚乱创造破绽，下场战术战斗最大行动点 +1。',
        kind: 'ap_boost',
        value: 1,
        chargesLeft: 1,
      },
      {
        title: '街头接应（护盾 +16）',
        summary: '同情者递来厚呢衬垫与热汤，下场战术战斗体力上限/开局 +16。',
        kind: 'hp_shield',
        value: 16,
        chargesLeft: 1,
      },
      {
        title: '暗袋补给（预调特饮）',
        summary: '趁乱顺走一杯烈性酒引，下场战术战斗开局免费自带「苦艾毒酒」。',
        kind: 'free_drink',
        value: 1,
        chargesLeft: 1,
      },
    ];
    const picked = buffPool[Math.floor(Math.random() * buffPool.length)];
    nextBuffs = [...nextBuffs.filter((b) => b.kind !== picked.kind), { ...picked, id: makeChaosId('buff') }];
    eventResult = {
      id: makeChaosId('evt'),
      category: 'stat_boost',
      title: `随机增益 · ${picked.title}`,
      summary: picked.summary,
      district: conflict.district,
      timestamp: Date.now(),
    };
  }

  return {
    nextState: {
      ...markConflictObserved(state, conflict.id),
      socialStages: nextStages,
      defectedOfficerIds: nextDefected,
      floorTiles: nextFloorTiles,
      playerBuffs: nextBuffs,
      recentEvents: [...state.recentEvents.slice(-7), eventResult],
    },
    success: true,
    newStage,
    rollSummary: `挑拨成功 ${d1}+${d2}+${totalMod}=${total}（目标 ${dc}）· 舆论升至 ${curIdx + 1} 阶`,
    eventResult,
  };
}

export function upsertFloorTile(
  list: ChaosFloorTile[],
  incoming: ChaosFloorTile
): ChaosFloorTile[] {
  const existingIdx = list.findIndex((t) => t.gx === incoming.gx && t.gy === incoming.gy);
  if (existingIdx >= 0) {
    const next = [...list];
    const prev = next[existingIdx];
    next[existingIdx] = {
      ...incoming,
      strength: prev.strength === 'enhanced' || incoming.strength === 'enhanced' ? 'enhanced' : 'normal',
    };
    return next;
  }
  return [...list.slice(-48), incoming];
}

export function applyWorldSabotage(
  state: ChaosWorldState,
  spec: SabotagePropSpec,
  tier: QteTier
): {
  nextState: ChaosWorldState;
  createdTiles: ChaosFloorTile[];
  summary: string;
} {
  const worldCenter = localToWorldGrid(spec.district, spec.localTile);
  const meta = CHAOS_FLOOR_META[spec.floorKind];

  if (tier === 'miss') {
    const noiseCount = (state.districtNoiseCounts[spec.district] ?? 0) + 1;
    return {
      nextState: {
        ...state,
        districtNoiseCounts: {
          ...state.districtNoiseCounts,
          [spec.district]: noiseCount,
        },
      },
      createdTiles: [],
      summary: `失手惊动！你磕碰到了「${spec.label}」，未能铺出有效减益地面，响声惊动了附近哨兵。`,
    };
  }

  const strength = tier === 'perfect' ? 'enhanced' : 'normal';
  const createdTiles: ChaosFloorTile[] = [
    {
      id: makeChaosId('cf'),
      gx: worldCenter.x,
      gy: worldCenter.y,
      district: spec.district,
      kind: spec.floorKind,
      strength,
      sourceLabel: spec.label,
    },
  ];
  if (tier === 'perfect') {
    createdTiles.push({
      id: makeChaosId('cf'),
      gx: worldCenter.x + 1,
      gy: worldCenter.y,
      district: spec.district,
      kind: spec.floorKind,
      strength: 'enhanced',
      sourceLabel: `${spec.label}（波及）`,
    });
  }

  let nextFloor = state.floorTiles;
  for (const t of createdTiles) {
    nextFloor = upsertFloorTile(nextFloor, t);
  }

  return {
    nextState: {
      ...state,
      floorTiles: nextFloor,
      districtNoiseCounts:
        tier === 'good'
          ? {
              ...state.districtNoiseCounts,
              [spec.district]: (state.districtNoiseCounts[spec.district] ?? 0) + 1,
            }
          : state.districtNoiseCounts,
    },
    createdTiles,
    summary:
      tier === 'perfect'
        ? `精准破坏！无声生成 2 格强化「${meta.name}」（${meta.shortTag} · ${meta.enhancedExtra}）。`
        : `勉强破坏！生成 1 格「${meta.name}」（${meta.shortTag}），轻微声响可能引起警觉。`,
  };
}

export function canDismantleCommandNode(
  state: ChaosWorldState,
  node: CommandNodeDef,
  district: MapId,
  collectedClues: Set<number>,
  collectedDossiers: Set<string>
): { ok: boolean; reason?: string } {
  if (state.dismantledNodes.includes(node.id)) {
    return { ok: false, reason: '该指挥节点已瓦解' };
  }
  const opinion = getDistrictOpinionPressure(state, district);
  if (node.requireDossierIds && !node.requireDossierIds.every((id) => collectedDossiers.has(id))) {
    // High public opinion (3) can force open a dossier-gated weakness
    if (opinion < 3) {
      return { ok: false, reason: '需先取得关键卷宗（或舆论达 3 阶）' };
    }
  }
  if (node.requireClueIds && !node.requireClueIds.every((id) => collectedClues.has(id))) {
    if (opinion < 3) {
      return { ok: false, reason: '需先取得关联物证' };
    }
  }
  if (node.requireMinOpinion !== undefined && opinion < node.requireMinOpinion) {
    return { ok: false, reason: `需先将本区舆论压力推至 ${node.requireMinOpinion} 阶` };
  }
  return { ok: true };
}

export function dismantleCommandNode(
  state: ChaosWorldState,
  chain: EliteCommandChainDef,
  node: CommandNodeDef
): {
  nextState: ChaosWorldState;
  defectedName: string | null;
  summary: string;
} {
  if (state.dismantledNodes.includes(node.id)) {
    return { nextState: state, defectedName: null, summary: '该权力节点已处于瓦解状态。' };
  }
  const nextDismantled = [...state.dismantledNodes, node.id];
  const nextDefected = [...state.defectedOfficerIds];
  let defectedOfficer: string | null = null;
  if (node.defectsOfficerId && !nextDefected.includes(node.defectsOfficerId)) {
    nextDefected.push(node.defectsOfficerId);
    defectedOfficer = node.defectsOfficerId;
  }

  const event: RandomEventResult = {
    id: makeChaosId('evt'),
    category: 'defection',
    title: `指挥链断裂 · 禁用「${node.traitDisplayName}」`,
    summary: `${chain.eliteName}的「${node.traitDisplayName}」已彻底失效${defectedOfficer ? '，且下属哨兵已倒戈撤哨！' : '。'}`,
    district: chain.district,
    timestamp: Date.now(),
  };

  return {
    nextState: {
      ...state,
      dismantledNodes: nextDismantled,
      defectedOfficerIds: nextDefected,
      recentEvents: [...state.recentEvents.slice(-7), event],
    },
    defectedName: defectedOfficer,
    summary: event.summary,
  };
}

export function getWorldFloorTilesForDistrict(
  state: ChaosWorldState,
  district: MapId
): ChaosFloorTile[] {
  return state.floorTiles.filter((t) => t.district === district);
}

export function getWorldFloorTilesNear(
  state: ChaosWorldState,
  center: { x: number; y: number },
  radius = 12
): ChaosFloorTile[] {
  return state.floorTiles.filter(
    (t) => Math.max(Math.abs(t.gx - center.x), Math.abs(t.gy - center.y)) <= radius
  );
}

export function getDistrictWorldCenter(district: MapId): { x: number; y: number } {
  return localToWorldGrid(district, DISTRICT_BLUEPRINTS[district].spawn);
}
