import type { FactionId, TruthId } from './gameData';
import type { TimePhaseId } from '../engine/clockSchedule';

export type MapId = 'yard' | 'cellar' | 'park' | 'harbor';

export type TraitId = FactionId; // 'order' | 'doubt' | 'economy' | 'innovation'

export interface TraitDef {
  id: TraitId;
  name: string;
  en: string;
  voiceTitle: string;
  desc: string;
  color: string;
}

export const TRAITS: Record<TraitId, TraitDef> = {
  order: {
    id: 'order',
    name: '秩序',
    en: 'ORDER',
    voiceTitle: '秩序 · 勘验逻辑',
    desc: '洞察物证细节、时间线漏洞与体制程序。',
    color: '#4e7a8c',
  },
  doubt: {
    id: 'doubt',
    name: '质疑',
    en: 'DOUBT',
    voiceTitle: '质疑 · 暗流警觉',
    desc: '拆穿谎言、辨认情绪伪装与潜藏敌意。',
    color: '#a84b44',
  },
  economy: {
    id: 'economy',
    name: '经济',
    en: 'ECONOMY',
    voiceTitle: '经济 · 利益嗅觉',
    desc: '追踪资金流向、交易筹码与灰色账目。',
    color: '#b88b43',
  },
  innovation: {
    id: 'innovation',
    name: '创新',
    en: 'INNOVATION',
    voiceTitle: '创新 · 逆向联想',
    desc: '跳出常规叙事，推演政治博弈与隐秘动机。',
    color: '#488066',
  },
};

// =====================================================================
// INSPECTABLE ARCHIVAL DOSSIERS (资料收集 -> 检视提取线索)
// =====================================================================

export interface DossierPassage {
  id: string;
  label: string;
  quote: string;
  analysis: string;
  extractClueId: number;
}

export interface DossierDef {
  id: string;
  title: string;
  code: string;
  locationLabel: string;
  summary: string;
  mapId: MapId;
  /** Optional: only spawns once a specific truth target is locked */
  requiredTargetId?: string;
  passages: DossierPassage[];
}

export const DOSSIERS: DossierDef[] = [
  {
    id: 'dos_yard_report',
    title: '清晨院落勘查手记',
    code: 'DOC-01',
    locationLabel: '旧院石阶旁',
    summary: '你趁雨停前匆匆记下的现场草图与邻里往来备忘，纸角沾着潮湿泥点。',
    mapId: 'yard',
    passages: [
      {
        id: 'p_yard_soil',
        label: '院墙根的拖拽痕',
        quote: '“墙角泥土被整片翻起，鞋印杂乱，脚踏车明显曾在夜里被搬出又放回。”',
        analysis: '这不是自然松动，而是有人刻意潜入院子动了手脚。',
        extractClueId: 0,
      },
      {
        id: 'p_yard_egg',
        label: '沾蜡的碎壳',
        quote: '“车轮旁散落几片青灰色碎鸟蛋壳，边缘粘着你常用的封缄蜡屑；屋檐上的乌鸦始终盯着此处。”',
        analysis: '蜡屑说明现场要么遭遇飞禽报复，要么有人顺手碰倒了什么。',
        extractClueId: 2,
      },
    ],
  },
  {
    id: 'dos_cellar_minutes',
    title: '无名者地库会议速记',
    code: 'DOC-02',
    locationLabel: '地库长桌资料架',
    summary: '几页被咖啡渍晕染的争论记录，混杂着路线提案与成员私下小动作。',
    mapId: 'cellar',
    passages: [
      {
        id: 'p_cel_strike',
        label: '激进派提案',
        quote: '“码头与印刷厂工人已在酝酿停工——若无名者发起联手罢工，市政厅绝不敢继续装聋作哑。”',
        analysis: '记录了组织最激进的劳工对抗主张。',
        extractClueId: 3,
      },
      {
        id: 'p_cel_street',
        label: '街头扩员提案',
        quote: '“躲在地库里没人听得见！必须立刻走到广场办线下活动，把传单撒满整条雾钟街。”',
        analysis: '公开化路线虽能快速招新，却也暴露了安全边界。',
        extractClueId: 4,
      },
      {
        id: 'p_cel_academic',
        label: '沙龙研讨提案',
        quote: '“粗暴抗议只会招致镇压。不如以学术探讨会的名义联系大学与报社，体面地进入公共议程。”',
        analysis: '温和精英路线，与某位急需课题的学者不谋而合。',
        extractClueId: 5,
      },
      {
        id: 'p_cel_party',
        label: '狂欢掩护提案',
        quote: '“别绷着脸了！干脆办一场通宵狂欢派对，让外人以为我们只是群爱喝咖啡的怪人。”',
        analysis: '看似轻松的掩护方案，却掩盖不了内部松散。',
        extractClueId: 6,
      },
    ],
  },
  {
    id: 'dos_cellar_logbook',
    title: '地库出入值班与异常账页',
    code: 'DOC-03',
    locationLabel: '地库铁皮档案柜',
    summary: '夹在旧账本中的值班签到表与几张被揉皱的匿名批注，字迹凌乱。',
    mapId: 'cellar',
    passages: [
      {
        id: 'p_log_judge',
        label: '反常的值班时间',
        quote: '“连续四晚非会议时段，老书记员（候补法官）独自蹲守地库门廊，并在口袋里藏着便携录音机。”',
        analysis: '他不是在守夜，而是在搜集足以定罪的声纹证据。',
        extractClueId: 11,
      },
      {
        id: 'p_log_phd',
        label: '关键夜缺席与进账',
        quote: '“爆炸案前夜筹备会，42岁哲学博士无故缺席；银行催缴单背面却夹着一张突如其来的巨额入账回执。”',
        analysis: '时间点与资金数额都过于巧合。',
        extractClueId: 17,
      },
      {
        id: 'p_log_astro',
        label: '撕毁的怨怼留言',
        quote: '“‘一群愚蠢的凡人，迟早要为轻视星盘付出代价！’——占星师在被拒收五百金后情绪彻底失控。”',
        analysis: '极端情绪化让他随时可能做出冲动报复。',
        extractClueId: 8,
      },
    ],
  },
  {
    id: 'dos_park_press',
    title: '钟楼广场政局剪报与声明',
    code: 'DOC-04',
    locationLabel: '公园警戒线旁报箱',
    summary: '爆炸案后数小时内便火速印发的号外、电视访谈速录与政党互攻声明。',
    mapId: 'park',
    passages: [
      {
        id: 'p_press_anta',
        label: '保守党领袖 Anta 的闪电定性',
        quote: '“爆炸发生不到三小时，保守党领袖 Anta 便召开记者会，借首相竞选攻势直指无名者为恐怖组织。”',
        analysis: '反应快得像早已提前写好新闻通稿。',
        extractClueId: 23,
      },
      {
        id: 'p_press_mother',
        label: '创新党领袖的冷峻访谈',
        quote: '“你母亲在镜头前纹丝不动：‘法律会给出答案。’她对警方立刻合围地库没有显露半分惊讶。”',
        analysis: '在政绩与秩序面前，她从未为私人亲情留出余地。',
        extractClueId: 27,
      },
      {
        id: 'p_press_landlord',
        label: '物业退租与邪教投诉单',
        quote: '“前房东早在两周前便提交退租通知，连同保洁员对满地咖啡杯的邋遢投诉，将其定性为危险邪教。”',
        analysis: '物业纠纷早已把警方的目光引向地库。',
        extractClueId: 30,
      },
    ],
  },
  {
    id: 'dos_harbor_ledger',
    title: '雾海货船走私账本与旧照片',
    code: 'DOC-05',
    locationLabel: '货船船舱油灯桌',
    summary: '船长锁在汽水箱底的秘密航运账页，以及好友不小心滑落的一张泛黄节日合影。',
    mapId: 'harbor',
    passages: [
      {
        id: 'p_harb_smuggle',
        label: '夹带密件的走私航次',
        quote: '“汽水箱下藏着整排违禁走私物，账页末尾却标注着一笔‘代运雾钟镇匿名档案袋’的特殊委托。”',
        analysis: '船长虽未亲手告密，他的走私线却可能充当了情报通道。',
        extractClueId: 34,
      },
      {
        id: 'p_harb_photo',
        label: '照片背面的铅笔字',
        quote: '“节日合影背面被用力划出几道折痕，角落写着：‘也许最开始就是好友举报了你’。”',
        analysis: '你们之间那段未说破的旧日过节，从未真正翻篇。',
        extractClueId: 19,
      },
      {
        id: 'p_harb_past',
        label: '旧成员轮值名册',
        quote: '“早期无名者每周轮流主持会议，其余人全在胡闹，只有前成员船长认真写满了整本规章。”',
        analysis: '失望透顶的旧部往往比外人更懂如何拆解组织。',
        extractClueId: 33,
      },
    ],
  },
  // Branch-unlocked bonus dossier!
  {
    id: 'dos_branch_election',
    title: '【分歧密件】选战幕后联络单',
    code: 'DOC-EX',
    locationLabel: '雾海货船暗格（分歧解锁）',
    summary: '因你锁定了特定真相分歧而追查出的深层密档，记录着政党竞选与地库泄密的交汇点。',
    mapId: 'harbor',
    passages: [
      {
        id: 'p_ex_campaign',
        label: '首相竞选黑金备忘',
        quote: '“保守党外围基金在雕像案前一日拨出一笔‘学术顾问费’，收款通道指向雾钟大学周边账户。”',
        analysis: '将首相竞选与保守党政敌的精准发难直接铆合。',
        extractClueId: 21,
      },
      {
        id: 'p_ex_mother_mem',
        label: '被剪去的家族报道',
        quote: '“创新党公关部要求媒体删去一切关于领袖之子童年与毕业典礼的提问，批注只有四个字：恨铁不成钢。”',
        analysis: '母亲对你的失望与冷酷切割跃然纸上。',
        extractClueId: 26,
      },
    ],
  },
];

export const DOSSIER_MAP: Record<string, DossierDef> = Object.fromEntries(
  DOSSIERS.map((d) => [d.id, d])
);

// =====================================================================
// BRANCHING FOLLOW-UP QUESTS (真相画布锁定分歧 -> 触发不同后续剧情任务)
// =====================================================================

export interface BranchQuestDef {
  id: string;
  triggerTruthId: TruthId;
  triggerTargetId: string;
  title: string;
  tag: string;
  summary: string;
  objective: string;
  targetMap: MapId;
  rewardCoins: number;
  rewardClueId?: number;
  /** Entity ID or dialogue node that completes this branch quest */
  completeByKey: string;
}

export const BRANCH_QUESTS: BranchQuestDef[] = [
  // Truth 0 branches
  {
    id: 'bq_t0_neighbor',
    triggerTruthId: 'TRUTH_0',
    triggerTargetId: 't0_neighbor',
    title: '暗巷余波：邻里眼线',
    tag: '案卷 01 分歧 · 邻里宿怨',
    summary: '你认定是邻居蓄意破坏脚踏车。地库成员提醒你，这片街区的住户最近常替物业和保守党递话。',
    objective: '前往「无名者地库」质询【59岁候补法官】关于街区盯梢的真相',
    targetMap: 'cellar',
    rewardCoins: 3,
    rewardClueId: 9,
    completeByKey: 'branch_judge_neighbor',
  },
  {
    id: 'bq_t0_crow',
    triggerTruthId: 'TRUTH_0',
    triggerTargetId: 't0_crow',
    title: '荒诞预兆：蜡屑与异象',
    tag: '案卷 01 分歧 · 飞禽衔怨',
    summary: '你相信那只是乌鸦与碎蛋引发的怪事。地库里的怪人们却对“封缄蜡屑与黑鸦”产生了极大兴趣。',
    objective: '前往「无名者地库」与【37岁职业占星师】探讨黑鸦与蜡屑的怪兆',
    targetMap: 'cellar',
    rewardCoins: 3,
    rewardClueId: 7,
    completeByKey: 'branch_astro_crow',
  },
  {
    id: 'bq_t0_friend',
    triggerTruthId: 'TRUTH_0',
    triggerTargetId: 't0_friend',
    title: '裂痕初现：试探挚友',
    tag: '案卷 01 分歧 · 好友疑云',
    summary: '你怀疑今早反常打电话提醒你的好友正是动车之人。踏入地库后，你决定当面拆穿他的玩笑。',
    objective: '前往「无名者地库」与【好友】展开针对脚踏车与旧日过节的尖锐对质',
    targetMap: 'cellar',
    rewardCoins: 4,
    rewardClueId: 19,
    completeByKey: 'branch_friend_confront',
  },

  // Truth 1 branches
  {
    id: 'bq_t1_strike',
    triggerTruthId: 'TRUTH_1',
    triggerTargetId: 't1_strike',
    title: '停摆之夜：法槌暗影',
    tag: '案卷 02 分歧 · 工潮罢工',
    summary: '你拍板推行联手罢工路线，立刻惊动了潜伏在组织里的体制线人。广场雕像爆炸后，有人正在暗处整理录音。',
    objective: '前往「钟楼公园」调查雕像残片并追查体制取证痕迹',
    targetMap: 'park',
    rewardCoins: 4,
    rewardClueId: 10,
    completeByKey: 'branch_park_statue',
  },
  {
    id: 'bq_t1_street',
    triggerTruthId: 'TRUTH_1',
    triggerTargetId: 't1_street',
    title: '公屏风暴：坐标暴露',
    tag: '案卷 02 分歧 · 街头动员',
    summary: '公开动员的主张让地库瞬间涌入热衷流量的新人。你必须在警方合围前弄清地址究竟是如何泄出的。',
    objective: '前往「无名者地库」追问【13岁游戏主播】直播泄密细节，随后赴公园查探',
    targetMap: 'cellar',
    rewardCoins: 4,
    rewardClueId: 12,
    completeByKey: 'branch_streamer_leak',
  },
  {
    id: 'bq_t1_academic',
    triggerTruthId: 'TRUTH_1',
    triggerTargetId: 't1_academic',
    title: '象牙交易：课题黑金',
    tag: '案卷 02 分歧 · 学术思辨',
    summary: '选择学术研讨路线后，失业的哲学博士突然变得神神秘秘——他的课题资金究竟来自哪一方势力？',
    objective: '前往「无名者地库」当面核查【42岁失业哲学博士】的资金与缺席疑点',
    targetMap: 'cellar',
    rewardCoins: 4,
    rewardClueId: 16,
    completeByKey: 'branch_phd_funding',
  },
  {
    id: 'bq_t1_party',
    triggerTruthId: 'TRUTH_1',
    triggerTargetId: 't1_party',
    title: '喧嚣迷雾：物业驱逐令',
    tag: '案卷 02 分歧 · 地下狂欢',
    summary: '以狂欢派对掩护组织的策略让地库愈发邋遢喧闹，前房东与保洁员的怨气终于彻底爆发。',
    objective: '前往「钟楼公园」检视报箱里的物业退租与邪教举报材料',
    targetMap: 'park',
    rewardCoins: 4,
    rewardClueId: 29,
    completeByKey: 'branch_park_landlord',
  },

  // Truth 2 branches
  {
    id: 'bq_t2_political',
    triggerTruthId: 'TRUTH_2',
    triggerTargetId: 't2_judge',
    title: '政坛收网：谁买走了录音？',
    tag: '案卷 03 分歧 · 司法暗桩',
    summary: '你锁定了候补法官为内鬼。他的偷录材料绝不会白白上交——必然流向了保守党或创新党的选战机器。',
    objective: '前往「雾海码头」与【船长】核对政党密件，并在图谱维护「案卷03↔04」联动',
    targetMap: 'harbor',
    rewardCoins: 5,
    rewardClueId: 20,
    completeByKey: 'branch_harbor_captain_truth',
  },
  {
    id: 'bq_t2_phd_money',
    triggerTruthId: 'TRUTH_2',
    triggerTargetId: 't2_phd',
    title: '资金溯源：巨款背后的首相竞选',
    tag: '案卷 03 分歧 · 利益交易',
    summary: '哲学博士用名册换取巨款与课题。登上货船后，你要顺着走私账本查清究竟是哪位党魁出的钱。',
    objective: '在「雾海码头」检视【选战幕后联络单】并与【船长】对质',
    targetMap: 'harbor',
    rewardCoins: 5,
    rewardClueId: 21,
    completeByKey: 'branch_harbor_captain_truth',
  },
  {
    id: 'bq_t2_friend_showdown',
    triggerTruthId: 'TRUTH_2',
    triggerTargetId: 't2_friend',
    title: '雾海对峙：最亲近的叛徒',
    tag: '案卷 03 分歧 · 挚友倒戈',
    summary: '你在图谱上将内鬼钉死在身旁的好友头上。如今你们同在雾海货船上，必须做个彻底了断。',
    objective: '前往「雾海码头」甲板与【好友】摊牌质询旧照片与举报真相',
    targetMap: 'harbor',
    rewardCoins: 5,
    rewardClueId: 28,
    completeByKey: 'branch_harbor_friend_showdown',
  },
];

// =====================================================================
// ISOMETRIC EXPLORABLE CRPG MAPS & ENTITIES
// =====================================================================

export type EntityKind = 'npc' | 'dossier' | 'object' | 'portal';

export interface MapEntityDef {
  id: string;
  kind: EntityKind;
  name: string;
  subtitle: string;
  /** Coordinates in virtual isometric map space (0..1000, 0..620) */
  x: number;
  y: number;
  monogram?: string;
  accent?: string;
  /** Dialogue tree id (for npc / object) */
  dialogueId?: string;
  /** Dossier id (for dossier pickups) */
  dossierId?: string;
  /** Target map (for portal) */
  targetMap?: MapId;
  /** Optional condition for visibility */
  unlockChapter?: number;
  /** Show special branch beacon if one of these targets is verified */
  highlightOnTargets?: string[];
}

export interface CrpgMapDef {
  id: MapId;
  name: string;
  district: string;
  atmosphere: string;
  spawn: { x: number; y: number };
  /** Walkable polygon bounding box */
  walkBounds: { minX: number; maxX: number; minY: number; maxY: number };
  entities: MapEntityDef[];
}

export const CRPG_MAPS: Record<MapId, CrpgMapDef> = {
  yard: {
    id: 'yard',
    name: '旧院与雾钟街角',
    district: '雾钟镇 · 北区住宅巷',
    atmosphere: '细雨刚停，石板路泛着煤气灯的湿润微光。你的脚踏车歪倒在巷口路沿。',
    spawn: { x: 470, y: 360 },
    walkBounds: { minX: 160, maxX: 840, minY: 220, maxY: 520 },
    entities: [
      {
        id: 'ent_yard_bike',
        kind: 'object',
        name: '损毁的脚踏车',
        subtitle: '路沿物证 · 触发案卷 01',
        x: 685,
        y: 390,
        dialogueId: 'dlg_yard_bike',
      },
      {
        id: 'ent_yard_neighbor',
        kind: 'npc',
        name: '邻居',
        subtitle: '倚在窗廊下的住户',
        x: 270,
        y: 295,
        monogram: '邻',
        accent: '#9a773c',
        dialogueId: 'dlg_neighbor',
      },
      {
        id: 'ent_yard_friend_phone',
        kind: 'npc',
        name: '公用电话亭（好友来电）',
        subtitle: '听筒里传来熟悉声音',
        x: 375,
        y: 445,
        monogram: '友',
        accent: '#7a2e29',
        dialogueId: 'dlg_yard_friend',
      },
      {
        id: 'ent_yard_dossier',
        kind: 'dossier',
        name: '院落勘查手记',
        subtitle: '可收集资料 · 检视提取线索',
        x: 520,
        y: 265,
        dossierId: 'dos_yard_report',
      },
      {
        id: 'ent_yard_clue_merchant',
        kind: 'npc',
        name: '线索商人',
        subtitle: '黑市货郎 · 购销线索与阵营交易',
        x: 615,
        y: 268,
        monogram: '商',
        accent: '#8a5d14',
        dialogueId: 'dlg_clue_merchant',
      },
      {
        id: 'ent_puz_yard_lock',
        kind: 'object',
        name: '车棚铜质挂锁箱',
        subtitle: '待破解机关 · 拨轮锁',
        x: 755,
        y: 335,
        dialogueId: 'dlg_puz_yard_lock',
      },
      {
        id: 'ent_puz_yard_wax',
        kind: 'object',
        name: '蜡屑碎壳盒',
        subtitle: '待破解机关 · 物证拼合',
        x: 465,
        y: 410,
        dialogueId: 'dlg_puz_yard_wax',
      },
      {
        id: 'ent_puz_yard_phone',
        kind: 'object',
        name: '投币机暗语便签',
        subtitle: '待破解机关 · 暗号破译',
        x: 280,
        y: 425,
        dialogueId: 'dlg_puz_yard_phone',
      },
      {
        id: 'ent_portal_to_cellar',
        kind: 'portal',
        name: '前往：无名者地库',
        subtitle: '沿雾钟主街南下',
        x: 810,
        y: 480,
        targetMap: 'cellar',
      },
    ],
  },

  cellar: {
    id: 'cellar',
    name: '无名者地库',
    district: '雾钟镇 · 旧印刷厂地下室',
    atmosphere: '低矮砖拱下烟雾与廉价咖啡香混杂，六名性格迥异的成员围着长桌争论不休。',
    spawn: { x: 205, y: 360 },
    walkBounds: { minX: 140, maxX: 860, minY: 205, maxY: 520 },
    entities: [
      {
        id: 'ent_cel_minutes',
        kind: 'dossier',
        name: '会议速记残页',
        subtitle: '长桌资料 · 检视获取路线主张',
        x: 495,
        y: 340,
        dossierId: 'dos_cellar_minutes',
      },
      {
        id: 'ent_cel_logbook',
        kind: 'dossier',
        name: '值班与异常账页',
        subtitle: '铁皮柜资料 · 检视发掘疑点',
        x: 340,
        y: 230,
        dossierId: 'dos_cellar_logbook',
      },
      {
        id: 'ent_cel_judge',
        kind: 'npc',
        name: '59岁候补法官',
        subtitle: '袖口露着录音机一角',
        x: 610,
        y: 240,
        monogram: '法',
        accent: '#4e7a8c',
        dialogueId: 'dlg_judge',
        highlightOnTargets: ['t0_neighbor'],
      },
      {
        id: 'ent_cel_astro',
        kind: 'npc',
        name: '37岁职业占星师',
        subtitle: '紧攥星盘的神经质男子',
        x: 270,
        y: 455,
        monogram: '星',
        accent: '#8a6c9e',
        dialogueId: 'dlg_astro',
        highlightOnTargets: ['t0_crow'],
      },
      {
        id: 'ent_cel_streamer',
        kind: 'npc',
        name: '13岁游戏主播',
        subtitle: '举着手机直播地库',
        x: 745,
        y: 290,
        monogram: '播',
        accent: '#b88b43',
        dialogueId: 'dlg_streamer',
        highlightOnTargets: ['t1_street'],
      },
      {
        id: 'ent_cel_phd',
        kind: 'npc',
        name: '42岁失业哲学博士',
        subtitle: '摩挲着银行回执',
        x: 695,
        y: 450,
        monogram: '哲',
        accent: '#488066',
        dialogueId: 'dlg_phd',
        highlightOnTargets: ['t1_academic'],
      },
      {
        id: 'ent_cel_friend',
        kind: 'npc',
        name: '好友',
        subtitle: '倚在石柱边似笑非笑',
        x: 430,
        y: 470,
        monogram: '友',
        accent: '#a84b44',
        dialogueId: 'dlg_cellar_friend',
        highlightOnTargets: ['t0_friend'],
      },
      {
        id: 'ent_cel_tv',
        kind: 'object',
        name: '老式黑白电视机',
        subtitle: '正播放母亲的公园演说',
        x: 495,
        y: 218,
        dialogueId: 'dlg_cellar_tv',
      },
      {
        id: 'ent_puz_cel_tape',
        kind: 'object',
        name: '便携录音机',
        subtitle: '待破解机关 · 双轮调频',
        x: 635,
        y: 300,
        dialogueId: 'dlg_puz_cel_tape',
      },
      {
        id: 'ent_puz_cel_cabinet',
        kind: 'object',
        name: '铁皮暗格柜',
        subtitle: '待破解机关 · 联动锁舌',
        x: 245,
        y: 295,
        dialogueId: 'dlg_puz_cel_cabinet',
      },
      {
        id: 'ent_puz_cel_receipt',
        kind: 'object',
        name: '碎裂银行回执',
        subtitle: '待破解机关 · 物证拼合',
        x: 590,
        y: 475,
        dialogueId: 'dlg_puz_cel_receipt',
      },
      {
        id: 'ent_puz_cel_astrolabe',
        kind: 'object',
        name: '黄铜星盘暗匣',
        subtitle: '待破解机关 · 星象拨轮',
        x: 345,
        y: 425,
        dialogueId: 'dlg_puz_cel_astrolabe',
      },
      {
        id: 'ent_portal_cellar_to_yard',
        kind: 'portal',
        name: '返回：旧院与街角',
        subtitle: '沿铁梯回到地面',
        x: 155,
        y: 280,
        targetMap: 'yard',
      },
      {
        id: 'ent_portal_cellar_to_park',
        kind: 'portal',
        name: '前往：钟楼公园',
        subtitle: '演说广场与下水道入口',
        x: 840,
        y: 390,
        targetMap: 'park',
      },
    ],
  },

  park: {
    id: 'park',
    name: '钟楼公园与下水道口',
    district: '雾钟镇 · 市政中心广场',
    atmosphere: '广场雕像裂成数块，警灯在雨雾中折射出冷白与暗红，暗渠铁闸就在树影后。',
    spawn: { x: 210, y: 390 },
    walkBounds: { minX: 145, maxX: 855, minY: 210, maxY: 520 },
    entities: [
      {
        id: 'ent_park_statue',
        kind: 'object',
        name: '爆裂的广场雕像',
        subtitle: '警戒线内的关键现场',
        x: 495,
        y: 325,
        dialogueId: 'dlg_park_statue',
        highlightOnTargets: ['t1_strike'],
      },
      {
        id: 'ent_park_press',
        kind: 'dossier',
        name: '政局剪报与物业卷宗',
        subtitle: '报箱资料 · 检视获取外部势力线索',
        x: 340,
        y: 255,
        dossierId: 'dos_park_press',
        highlightOnTargets: ['t1_party'],
      },
      {
        id: 'ent_park_blogger',
        kind: 'npc',
        name: '博客主持人 & 牙医',
        subtitle: '在警笛外围低声议论',
        x: 360,
        y: 465,
        monogram: '博',
        accent: '#6f7c8a',
        dialogueId: 'dlg_park_bystanders',
      },
      {
        id: 'ent_park_sewer',
        kind: 'object',
        name: '下水道检修闸',
        subtitle: '待破解机关 · 铸铁手轮',
        x: 785,
        y: 350,
        dialogueId: 'dlg_park_sewer',
      },
      {
        id: 'ent_puz_park_statue',
        kind: 'object',
        name: '爆裂石碑残块',
        subtitle: '待破解机关 · 物证拼合',
        x: 565,
        y: 365,
        dialogueId: 'dlg_puz_park_statue',
      },
      {
        id: 'ent_puz_park_cipher',
        kind: 'object',
        name: '报箱加密号外',
        subtitle: '待破解机关 · 暗号破译',
        x: 435,
        y: 245,
        dialogueId: 'dlg_puz_park_cipher',
      },
      {
        id: 'ent_puz_park_watch',
        kind: 'object',
        name: '钟楼电表闸盒',
        subtitle: '待破解机关 · 环形闸刀',
        x: 660,
        y: 380,
        dialogueId: 'dlg_puz_park_watch',
      },
      {
        id: 'ent_portal_park_to_cellar',
        kind: 'portal',
        name: '返回：无名者地库',
        subtitle: '穿小巷折返地下室',
        x: 165,
        y: 280,
        targetMap: 'cellar',
      },
      {
        id: 'ent_portal_park_to_harbor',
        kind: 'portal',
        name: '前往：雾海码头与货船',
        subtitle: '经由排水暗渠抵达堤岸',
        x: 830,
        y: 475,
        targetMap: 'harbor',
      },
    ],
  },

  harbor: {
    id: 'harbor',
    name: '雾海码头与走私货船',
    district: '雾钟港 · 深夜泊位',
    atmosphere: '咸涩海浪拍击锈蚀船壳，风灯在甲板上摇晃。所有真相的最后拼图都在这艘船上。',
    spawn: { x: 210, y: 390 },
    walkBounds: { minX: 145, maxX: 855, minY: 210, maxY: 520 },
    entities: [
      {
        id: 'ent_harbor_captain',
        kind: 'npc',
        name: '货船船长',
        subtitle: '提着风灯的旧无名者成员',
        x: 515,
        y: 270,
        monogram: '船',
        accent: '#4e7a8c',
        dialogueId: 'dlg_captain',
        highlightOnTargets: ['t2_judge', 't2_phd'],
      },
      {
        id: 'ent_harbor_friend',
        kind: 'npc',
        name: '好友（甲板摊牌）',
        subtitle: '端着热茶望向雾海',
        x: 685,
        y: 425,
        monogram: '友',
        accent: '#a84b44',
        dialogueId: 'dlg_harbor_friend',
        highlightOnTargets: ['t2_friend'],
      },
      {
        id: 'ent_harbor_ledger',
        kind: 'dossier',
        name: '走私账本与旧照片',
        subtitle: '船舱资料 · 检视提取终局线索',
        x: 375,
        y: 440,
        dossierId: 'dos_harbor_ledger',
      },
      {
        id: 'ent_harbor_secret_doc',
        kind: 'dossier',
        name: '选战幕后联络单',
        subtitle: '暗格资料 · 政局与家族密档',
        x: 745,
        y: 260,
        dossierId: 'dos_branch_election',
      },
      {
        id: 'ent_harbor_radio',
        kind: 'object',
        name: '船舱短波电台',
        subtitle: '收听 Anta 与母亲的隔空交锋',
        x: 330,
        y: 265,
        dialogueId: 'dlg_harbor_radio',
      },
      {
        id: 'ent_puz_harb_crate',
        kind: 'object',
        name: '汽水箱铜扣暗锁',
        subtitle: '待破解机关 · 拨轮锁',
        x: 685,
        y: 355,
        dialogueId: 'dlg_puz_harb_crate',
      },
      {
        id: 'ent_puz_harb_photo',
        kind: 'object',
        name: '泛黄旧合影残片',
        subtitle: '待破解机关 · 物证拼合',
        x: 420,
        y: 365,
        dialogueId: 'dlg_puz_harb_photo',
      },
      {
        id: 'ent_puz_harb_radio',
        kind: 'object',
        name: '加密电报机',
        subtitle: '待破解机关 · 短波调谐',
        x: 635,
        y: 300,
        dialogueId: 'dlg_puz_harb_radio',
      },
      {
        id: 'ent_portal_harbor_to_park',
        kind: 'portal',
        name: '返回：钟楼公园',
        subtitle: '沿堤岸暗道回城',
        x: 165,
        y: 280,
        targetMap: 'park',
      },
    ],
  },
};

export const MAP_ORDER: MapId[] = ['yard', 'cellar', 'park', 'harbor'];

// =====================================================================
// TRAVELLING-AT-NIGHT STYLE CRPG BRANCHING DIALOGUES
// =====================================================================

export interface DialogueChoice {
  id: string;
  label: string;
  /** Optional CRPG 2d6 skill check: 'white' (retryable after improving) or 'red' (irreversible one-shot) */
  check?: {
    trait: TraitId;
    difficulty: number;
    kind: 'white' | 'red';
    skillName?: string;
    successNodeId: string;
    failNodeId: string;
  };
  /** Direct jump if no skill check */
  nextNodeId?: string;
  /** Only show if a specific truth target is verified (分歧专属选项!) */
  requireTargetId?: string;
  /** Only show if player possesses a specific clue */
  requireClueId?: number;
  /** Only show if player equips a gear item providing this tag */
  requireGearTag?: string;
  /** Only show during specific nocturnal time phases (e.g. midnight / predawn) */
  requireTimePhases?: TimePhaseId[];
  /** Only show if player has closed >= N consistent links on Truth Canvas */
  requireMinConsistentLinks?: number;
  /** Coin cost for bribery / trade options */
  costCoins?: number;
  /** Grants coins immediately when chosen */
  grantCoins?: number;
  /** Grants clues immediately when clicked */
  grantClues?: number[];
  /** Triggers a truth card unlock */
  unlockTruth?: number;
  /** Unlocks a district map directly (e.g., alternate harbor access) */
  unlockMap?: MapId;
  /** Completes a branch quest key */
  completeBranchKey?: string;
  /** Opens a specific modal after response */
  openModal?: 'canvas' | 'sewer-puzzle' | 'clue-shop';
  /** Opens a specific unified clue puzzle modal by ID */
  openPuzzleId?: string;
  /** Ends conversation back to exploration */
  endConversation?: boolean;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  npcName?: string;
  text: string;
  /** Inner voice commentary inspired by Travelling At Night / Disco Elysium */
  innerVoice?: {
    trait: TraitId;
    text: string;
  };
  unlockTruth?: number;
  grantClues?: number[];
  grantCoins?: number;
  unlockMap?: MapId;
  /** Records an irreversible memory scar when entering this node (e.g. failed Red Check) */
  scarNote?: string;
  /** Extra nocturnal minutes spent on this outcome */
  advanceMinutes?: number;
  completeBranchKey?: string;
  choices: DialogueChoice[];
}

export const DIALOGUE_NODES: Record<string, DialogueNode> = {
  // --- YARD ---
  dlg_yard_bike: {
    id: 'dlg_yard_bike',
    speaker: '现场勘查 · 脚踏车',
    text: '倒在湿漉漉路沿上的脚踏车惨不忍睹：后胎瘪得彻底，刹车线像是被尖物齐根挑断，链条脱槽，车铃也不翼而飞。雨水沿着扭曲的车辐一滴滴砸进青石缝里，四处机械故障同时发作，绝无可能是意外或年久失修。更耐人寻味的是，车把上还缠着半根没来得及扯干净的细麻绳。',
    innerVoice: {
      trait: 'order',
      text: '四处机械部位同时失效，且都集中在后半截车身。立下第一份案卷吧——在弄清谁动了车之前，别轻信北巷里任何人的善意。',
    },
    unlockTruth: 0,
    choices: [
      {
        id: 'c_bike_loupe',
        label: '【装备 · 微痕洞察】用双镜片放大镜直接比对挡泥板黏土与蜡屑',
        requireGearTag: '微痕洞察',
        nextNodeId: 'dlg_yard_bike_ok',
      },
      {
        id: 'c_bike_examine',
        label: '【白检定 · 物证勘验】仔细比对车轮泥痕与断口',
        check: {
          trait: 'order',
          difficulty: 8,
          kind: 'white',
          skillName: '物证勘验',
          successNodeId: 'dlg_yard_bike_ok',
          failNodeId: 'dlg_yard_bike_fail',
        },
      },
      {
        id: 'c_bike_rope',
        label: '顺着车把上的半截细麻绳观察拖拽方向',
        nextNodeId: 'dlg_yard_bike_detail',
      },
      {
        id: 'c_bike_canvas',
        label: '打开「真相图谱」，查看刚触发的案卷 01',
        openModal: 'canvas',
        endConversation: true,
      },
      { id: 'c_bike_leave', label: '先记在心上，继续在院落周边搜集资料与证词', endConversation: true },
    ],
  },
  dlg_yard_bike_detail: {
    id: 'dlg_yard_bike_detail',
    speaker: '现场勘查 · 脚踏车',
    text: '你蹲低身子顺着麻绳摩擦出的浅痕望去——车架先是被拖离屋檐，撞翻了墙角的花盆，随后又被猛地甩向巷口。奇怪的是，在院墙最高处的砖缝上，卡着几根湿透的黑鸦羽毛，羽毛根部竟然也沾着暗红色封蜡碎屑。看来昨晚这里不止有一个“不速之客”。',
    innerVoice: {
      trait: 'doubt',
      text: '人为剪断的刹车线，加上墙头落下的黑羽与蜡屑……这桩小案子恐怕比邻里拌嘴复杂得多。去问问二楼的邻居，或者接听电话亭里好友的来电吧。',
    },
    choices: [
      {
        id: 'c_bike_det_check',
        label: '回到车轮旁，尝试进一步比对泥痕与断口',
        nextNodeId: 'dlg_yard_bike',
      },
      {
        id: 'c_bike_det_end',
        label: '站起身拍掉雨水，去找邻居对质',
        endConversation: true,
      },
    ],
  },
  dlg_yard_bike_ok: {
    id: 'dlg_yard_bike_ok',
    speaker: '现场勘查 · 脚踏车',
    text: '你蹲下身刮开挡泥板内侧的湿土——那是院墙根独有的灰黄黏土，里面还夹着一小片封缄蜡屑。刹车线的断口齐整而发亮，说明动手的人用的是随身携带的钳子或修表刀，动作又急又狠。你又在车棚边找到几片被踩碎的鸟蛋壳，蛋清早已被雨水冲净，只剩一股淡淡的陈蜡味。',
    innerVoice: {
      trait: 'order',
      text: '完美。直接获取了「被破坏的院子」与「碎掉的鸟蛋」两条硬线索。集齐证词后打开图谱核验真相 01，就能推开「无名者地库」的铁门。',
    },
    grantClues: [0, 2],
    choices: [
      { id: 'c_bike_ok_canvas', label: '打开「真相图谱」检视案卷 01 证据槽', openModal: 'canvas', endConversation: true },
      { id: 'c_bike_ok_end', label: '收起证物，继续调查院落其他角落', endConversation: true },
    ],
  },
  dlg_yard_bike_fail: {
    id: 'dlg_yard_bike_fail',
    speaker: '现场勘查 · 脚踏车',
    text: '雨水冲淡了大半胎印，你只看出车子确实是被硬生生拽出院门的。泥地里杂乱的鞋印叠着车轮压痕，暂时难以分清先后顺序。不过断口处的金属反光说明这绝不是一次普通的摔车事故。提升「秩序」或购置更精良的勘查工具后，你可以随时回来重新检视。',
    grantClues: [0],
    choices: [{ id: 'c_bike_fail_end', label: '先去翻看石阶旁的院落资料与盘问邻居', endConversation: true }],
  },

  dlg_neighbor: {
    id: 'dlg_neighbor',
    speaker: '邻居',
    npcName: '邻居',
    text: '他倚在湿漉漉的二楼木廊下叼着冷烟，听见你的脚步声，立刻把烟头按在栏杆铜皮上，皱起眉头：“别拿那种审犯人的眼神看我！昨天我们确实吵了一架——谁让你养的那帮夜猫子天天半夜在巷口开会？可那会儿你的破车还好端端停在院里呢。”',
    innerVoice: {
      trait: 'doubt',
      text: '急着划清时间线的人，往往要么心虚，要么亲眼见过另一个来访者。多套两句话，也许能问出北巷昨晚进过谁。',
    },
    grantClues: [1],
    choices: [
      {
        id: 'c_nb_alibi',
        label: '顺着吵架的事问：“昨天争执之后，你一直待在屋里没出门？”',
        nextNodeId: 'dlg_neighbor_alibi',
      },
      {
        id: 'c_nb_gossip',
        label: '放缓语气：“最近北巷除了你我，还有什么生面孔转悠吗？”',
        nextNodeId: 'dlg_neighbor_gossip',
      },
      {
        id: 'c_nb_press_pass',
        label: '【装备 · 前记者身份】亮出旧报社采访证，改口打听整条北巷的夜贼风声',
        requireGearTag: '前记者身份',
        nextNodeId: 'dlg_neighbor_press_ok',
      },
      {
        id: 'c_nb_midnight',
        label: '【时段 · 午夜偶遇】趁他深夜独行巷口时冷不防发问',
        requireTimePhases: ['midnight', 'predawn'],
        nextNodeId: 'dlg_neighbor_midnight_ok',
      },
      {
        id: 'c_nb_bribe',
        label: '【交涉 · 贿赂 2 金币】塞给他两枚硬币买包好烟，换他吐露昨夜见闻',
        costCoins: 2,
        nextNodeId: 'dlg_neighbor_ok',
      },
      {
        id: 'c_nb_press',
        label: '【白检定 · 微表情审讯】紧盯他的目光，追问昨夜动静',
        check: {
          trait: 'doubt',
          difficulty: 8,
          kind: 'white',
          skillName: '微表情审讯',
          successNodeId: 'dlg_neighbor_ok',
          failNodeId: 'dlg_neighbor_fail',
        },
      },
      { id: 'c_nb_leave', label: '记下这份证词，转身离开', endConversation: true },
    ],
  },
  dlg_neighbor_alibi: {
    id: 'dlg_neighbor_alibi',
    speaker: '邻居',
    npcName: '邻居',
    text: '邻居翻了个白眼，手指却不自觉地搓了搓裤缝：“十一点以后我喝了半瓶廉价杜松子酒就睡下了。倒是半夜被屋顶扑棱棱的声音吵醒一回，窗外好像亮过手电光——但我连窗帘都没拉开，这年头谁管闲事谁倒霉。你要真查，不如去问问那个隔三差五往你院里钻的熟朋友！”',
    innerVoice: {
      trait: 'doubt',
      text: '他嘴上说“没拉开窗帘”，却能一口咬定亮过手电光。而且他下意识提到了你的好友。',
    },
    choices: [
      { id: 'c_nba_back', label: '换个话题继续盘问他', nextNodeId: 'dlg_neighbor' },
      { id: 'c_nba_end', label: '记住他提到好友时的神色，转身离开', endConversation: true },
    ],
  },
  dlg_neighbor_gossip: {
    id: 'dlg_neighbor_gossip',
    speaker: '邻居',
    npcName: '邻居',
    text: '提到整条巷子的风声，他警惕地往左右瞥了一眼，声音压低了半截：“怎么没有？前几天开始，巷尾电线杆下老站着穿深灰大衣的男人，手里总提着一只皮包，说是抄水表的，可水表根本不在街对面！还有物业那个老头，听说这两天跑警局比跑茶馆还勤快。你们地下室那摊子事儿，怕是要惹祸上身喽。”',
    innerVoice: {
      trait: 'order',
      text: '抄水表的陌生人、频频跑警局的物业……北巷的暗网早在脚踏车出事前就已经张开了。',
    },
    choices: [
      { id: 'c_nbg_back', label: '再追问昨夜脚踏车的事', nextNodeId: 'dlg_neighbor' },
      { id: 'c_nbg_end', label: '道谢记下，继续勘查院落', endConversation: true },
    ],
  },
  dlg_neighbor_press_ok: {
    id: 'dlg_neighbor_press_ok',
    speaker: '邻居',
    npcName: '邻居',
    text: '看到泛黄的采访证，邻居的抵触淡了几分，叹了口气道：“原来你是写街区稿子的？行吧，半夜两点我听见院墙外乌鸦惨叫，紧接着就是一阵铁皮哗啦作响，还有道手电光照过你的车棚。那人动作利索得很，不像偷车的混混，倒像专门来留警告的——肯定不是我干的！”',
    innerVoice: {
      trait: 'economy',
      text: '一件合适的随身证件，往往比针锋相对更能撬开街坊的嘴。',
    },
    grantClues: [0, 2],
    choices: [{ id: 'c_nb_press_end', label: '收起采访证，记下线索', endConversation: true }],
  },
  dlg_neighbor_midnight_ok: {
    id: 'dlg_neighbor_midnight_ok',
    speaker: '邻居',
    npcName: '邻居',
    text: '午夜煤气灯下，邻居被你突然的现身吓得烟灰抖落一地：“见鬼，这么晚还不睡？好吧，我承认昨晚两点看见一个穿风衣的熟面孔翻过墙根，惊起满屋檐乌鸦，脚底下还踩碎了窝里的鸟蛋。他出门前抬头往我窗子看了一眼，冷冷的，吓得我立马关了灯——别把我牵扯进去！”',
    innerVoice: {
      trait: 'doubt',
      text: '深夜守候总有回报。黑暗会削弱普通人的防御。',
    },
    grantClues: [0, 2],
    choices: [{ id: 'c_nb_mid_end', label: '点点头，任他退回门廊', endConversation: true }],
  },
  dlg_neighbor_ok: {
    id: 'dlg_neighbor_ok',
    speaker: '邻居',
    npcName: '邻居',
    text: '邻居被你盯得不自在，吐掉烟蒂嘟囔道：“好啦好啦，我招了行吧！半夜两点好像有乌鸦叫得惨，院墙那边还闪过一道手电光，紧跟着花盆翻了、铁链子响……别问我是不是你那个常来蹭茶的好友，我只看清背影瘦长，大衣领子竖得老高，我可什么都不敢咬定！”',
    innerVoice: {
      trait: 'doubt',
      text: '乌鸦、墙根翻土、以及一个可能熟悉院门的身影——现在真相图谱里的三个嫌疑人都有了落脚点。',
    },
    grantClues: [0, 2],
    choices: [{ id: 'c_nb_ok_end', label: '转身整理线索，准备核验案卷 01', endConversation: true }],
  },
  dlg_neighbor_fail: {
    id: 'dlg_neighbor_fail',
    speaker: '邻居',
    npcName: '邻居',
    text: '“砰”地一声，他甩上百叶窗，隔着木缝闷声喊道：“有空怀疑街坊，不如管管你地下室那群整天吵吵嚷嚷的怪人！要是警察再查到北巷来，第一个搬家的是你！”（白检定暂锁：提升质疑、换装、掏钱打点或午夜再来均可破局。）',
    choices: [{ id: 'c_nb_fail_end', label: '先离开窗下', endConversation: true }],
  },

  dlg_yard_friend: {
    id: 'dlg_yard_friend',
    speaker: '好友（电话听筒）',
    npcName: '好友',
    text: '投币电话机嗡嗡震动，电流像细雨一样滋滋作响。好友的声音隔着潮湿的铜线传来：“你今天还要去无名者地库吧？出门时当心点——我总觉得你那辆脚踏车最近不太对劲。哦，对了，顺便把昨晚那份会议纪要带上。”',
    innerVoice: {
      trait: 'doubt',
      text: '他怎么会“总觉得”停在你家院里的车不对劲？而且语气里听不出半点惊讶，像是在提前铺垫什么。',
    },
    choices: [
      {
        id: 'c_yf_ask',
        label: '反问他：“你为什么突然提我的脚踏车？”',
        nextNodeId: 'dlg_yard_friend_reply',
      },
      {
        id: 'c_yf_cellar',
        label: '直接问地库近况：“今天地库那边吵成什么样了？”',
        nextNodeId: 'dlg_yard_friend_cellar',
      },
      { id: 'c_yf_hangup', label: '敷衍两句挂断电话', endConversation: true },
    ],
  },
  dlg_yard_friend_reply: {
    id: 'dlg_yard_friend_reply',
    speaker: '好友（电话听筒）',
    npcName: '好友',
    text: '听筒那头骤然沉默了两秒，只有打火机“咔哒”响了一声。随即他笑了起来，那笑声轻松得有些刻意：“别多心嘛，昨晚路过北巷风大，听见谁家铁棚子吱呀响，就顺口提醒你一声。再说了，你要是真迟到，地库里那群人能把屋顶掀翻。”',
    innerVoice: {
      trait: 'doubt',
      text: '昨晚他果然路过北巷。而且他特意绕开了“有没有进院子”这件事。',
    },
    choices: [
      { id: 'c_yfr_cellar', label: '追问：“地库里又为哪条路线吵起来了？”', nextNodeId: 'dlg_yard_friend_cellar' },
      { id: 'c_yf_end', label: '不动声色地挂断电话，继续勘查院落', endConversation: true },
    ],
  },
  dlg_yard_friend_cellar: {
    id: 'dlg_yard_friend_cellar',
    speaker: '好友（电话听筒）',
    npcName: '好友',
    text: '好友收起玩笑的腔调，压低声音道：“老样子——哲学博士只想关起门谈主义，十三岁的主播恨不得把地库坐标挂上电线杆直播，那位老候补法官则天天笑眯眯地捧着公文包记笔记。说真的，如果你能先弄清北巷的小麻烦，就赶紧过来地库吧，今晚的空气有点不对劲。”',
    innerVoice: {
      trait: 'order',
      text: '线索指向很明确：核验完案卷 01「旧院脚踏车」，就能进入「无名者地库」展开真相 02 的调查。',
    },
    choices: [
      { id: 'c_yfc_end', label: '挂断电话，记住他提到的三个人', endConversation: true },
    ],
  },

  // --- CELLAR ---
  dlg_judge: {
    id: 'dlg_judge',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '这位头发梳得一丝不苟的老书记员正坐在最靠近楼梯口的角落，反复摩挲着公文包上的黄铜搭扣。他见你走来，礼貌地欠身一笑，眼神却不动声色地扫过你手里的笔记本：“再过两个月，我就能正式晋升法官。这么大把年纪还来无名者蹭烟味，只是为了……调研基层法治诉求。毕竟，现在的年轻人总爱把不满写在墙上，而非递进法庭。”',
    innerVoice: {
      trait: 'order',
      text: '他西装内袋里那截露出来的磁带转轴，绝不是用来写调研报告的。你可以先跟他聊聊法治与地库成员，再决定是否当众揭穿他。',
    },
    unlockTruth: 1,
    grantClues: [9, 10],
    choices: [
      {
        id: 'c_judge_doctrine',
        label: '试探他：“既然您相信法庭，为什么还愿意听地库里的激进演说？”',
        nextNodeId: 'dlg_judge_doctrine',
      },
      {
        id: 'c_judge_members',
        label: '压低声音：“您怎么看待哲学博士和那个直播少年？”',
        nextNodeId: 'dlg_judge_members',
      },
      {
        id: 'c_judge_branch_nb',
        label: '【案卷01分歧·邻里宿怨】追问街区线人与地库蹲守的关系',
        requireTargetId: 't0_neighbor',
        nextNodeId: 'dlg_judge_branch_done',
        completeBranchKey: 'branch_judge_neighbor',
      },
      {
        id: 'c_judge_seal',
        label: '【装备 · 体制凭证】出示旧法务铜印，以“同僚复核”口吻索要他的调研笔记',
        requireGearTag: '体制凭证',
        nextNodeId: 'dlg_judge_seal_ok',
      },
      {
        id: 'c_judge_midnight',
        label: '【时段 · 午夜抓现行】趁他午夜独自蹲守地库门廊录音时突然现身',
        requireTimePhases: ['midnight', 'predawn'],
        nextNodeId: 'dlg_judge_midnight_ok',
      },
      {
        id: 'c_judge_red_tape',
        label: '【红检定 · 法理程序（不可逆）】当众点破他怀里的便携录音机并施压逼供',
        check: {
          trait: 'order',
          difficulty: 10,
          kind: 'red',
          skillName: '法理程序',
          successNodeId: 'dlg_judge_red_ok',
          failNodeId: 'dlg_judge_red_fail',
        },
      },
      { id: 'c_judge_end', label: '不动声色地退开', endConversation: true },
    ],
  },
  dlg_judge_doctrine: {
    id: 'dlg_judge_doctrine',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '候补法官轻轻合上钢笔帽，语气像在念一段背熟的判词：“年轻人，我在档案室坐了三十年，见过太多自以为能改变雾钟镇的地下社团。今天喊口号，明天砸玻璃，后天就有更聪明的人踩着他们的肩膀进市政厅。我留在这里听，是为了确认你们只是发泄牢骚，还是真的有人打算越界。”',
    innerVoice: {
      trait: 'doubt',
      text: '他说的每一个字都滴水不漏，仿佛真的只是个忧国忧民的老法官。可越完美的说辞，往往越需要录音机替它撑腰。',
    },
    choices: [
      { id: 'c_jdoc_back', label: '接着试探他的其他破绽', nextNodeId: 'dlg_judge' },
      { id: 'c_jdoc_end', label: '礼貌颔首，转身离开', endConversation: true },
    ],
  },
  dlg_judge_members: {
    id: 'dlg_judge_members',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '提到另外两个人，他眼角流露出一丝难掩的轻蔑：“那个十三岁的小孩？无非是个把危险当流量卖的傻小子——警方根本不用派线人，他自己就会把门牌号念三遍。至于哲学博士嘛……”他顿了顿，“饿了十年的学者，忽然换上了体面的羊毛围巾，这种事我在法庭上见过太多回了。”',
    innerVoice: {
      trait: 'economy',
      text: '“忽然换上的羊毛围巾”——这个细节值得记下。等会儿去盘问那位哲学博士时，一定要查清他的资金来源。',
    },
    choices: [
      { id: 'c_jmem_back', label: '回到刚才的话题继续追问', nextNodeId: 'dlg_judge' },
      { id: 'c_jmem_end', label: '记下这句评语，去看看博士', endConversation: true },
    ],
  },
  dlg_judge_branch_done: {
    id: 'dlg_judge_branch_done',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '老书记员眼神微微一缩：“原来你连北巷那边的眼线都注意到了……不错，保守党和司法部都在盯着这片街区。如果无名者真敢闹大罢工，我的录音就会成为头号呈堂证供。”',
    innerVoice: {
      trait: 'order',
      text: '分歧任务完成！街区监视网与地库蹲守连成了一条清晰的秩序暗线。',
    },
    grantClues: [11, 20],
    completeBranchKey: 'branch_judge_neighbor',
    choices: [{ id: 'c_jbd_end', label: '记下这句近乎坦白的供词', endConversation: true }],
  },
  dlg_judge_seal_ok: {
    id: 'dlg_judge_seal_ok',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '见到铜印，他下意识挺直腰背，压低声音：“既然你也了解市政法务的规矩，那我就明说了——我每晚在门廊记录成员发言，只是为了防备有人在选战前夕借机煽动骚乱。”',
    innerVoice: {
      trait: 'order',
      text: '用体制的语言与官僚对话，不费一兵一卒便拿到了蹲守录音的铁证。',
    },
    grantClues: [11, 20],
    choices: [{ id: 'c_jseal_end', label: '颔首致意，记下供词', endConversation: true }],
  },
  dlg_judge_midnight_ok: {
    id: 'dlg_judge_midnight_ok',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '门廊昏灯下，磁带转轴的“沙沙”声清晰可闻。他猛地按停录音键，额角沁出冷汗：“别声张！这是上头交代的预防性取证……只要今晚不出乱子，我不会把磁带交出去！”',
    innerVoice: {
      trait: 'doubt',
      text: '按着他的夜间日程在午夜堵门，比任何辩论都更有说服力。',
    },
    grantClues: [11, 20],
    choices: [{ id: 'c_jmid_end', label: '冷冷注视着他收起录音机', endConversation: true }],
  },
  dlg_judge_red_ok: {
    id: 'dlg_judge_red_ok',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '你精准援引市政非法窃听条例，逼得他当场脸色惨白、手足无措：“够了！我只是奉命在门廊蹲守搜集证据，录音副本原本准备交给政党法务组——别毁了我的晋升！”',
    innerVoice: {
      trait: 'order',
      text: '红检定大获全胜！不仅坐实录音与蹲守，更逼出了政党幕后指使的线索。',
    },
    grantClues: [11, 20],
    choices: [{ id: 'c_jok_end', label: '收起证词，结束这场交锋', endConversation: true }],
  },
  dlg_judge_red_fail: {
    id: 'dlg_judge_red_fail',
    speaker: '59岁候补法官',
    npcName: '59岁候补法官',
    text: '你的贸然发难反被他抓住语病。他冷笑一声，从怀里掏出袖珍记事本记下你的名字：“好极了，非法构陷准法官——我连夜蹲守地库门廊看来一点没错！等着收法院传票吧。”',
    innerVoice: {
      trait: 'doubt',
      text: '红检定失败的代价已经刻下：他将彻底敌视你；但盛怒之下，他竟自己说漏了“连夜蹲守门廊”的实情。',
    },
    grantClues: [11],
    scarNote: '被候补法官记入司法黑名单',
    choices: [{ id: 'c_jfail_end', label: '压下怒火，记下他漏嘴的实情', endConversation: true }],
  },

  dlg_astro: {
    id: 'dlg_astro',
    speaker: '37岁职业占星师',
    npcName: '37岁职业占星师',
    text: '他把磨得发亮的黄铜星盘重重拍在木桌上，眼底布满血丝，袖口沾满干透的蓝墨水：“城市高层为什么能活那么久？你以为靠的是议会法案？错！是外星观测者的馈赠！只要五百金，我就能替你算出危机究竟从哪个方位扑过来——别像那群庸俗的政客一样嘲笑我！”',
    innerVoice: {
      trait: 'innovation',
      text: '话听着荒唐，可偏偏是这种没人防备的怪人，最容易在地下室里听见不该听见的墙角私语。',
    },
    grantClues: [7, 8],
    choices: [
      {
        id: 'c_astro_omens',
        label: '顺着星象问：“那您今晚算出地库会出什么事了吗？”',
        nextNodeId: 'dlg_astro_omens',
      },
      {
        id: 'c_astro_branch_crow',
        label: '【案卷01分歧·飞禽衔怨】向他展示沾着蜡屑的碎鸟蛋线索',
        requireTargetId: 't0_crow',
        nextNodeId: 'dlg_astro_branch_done',
        completeBranchKey: 'branch_astro_crow',
      },
      {
        id: 'c_astro_chronometer',
        label: '【装备 · 守时人】出示雾钟天文银怀表，顺着他的星象周期套话',
        requireGearTag: '守时人',
        nextNodeId: 'dlg_astro_branch_done',
      },
      { id: 'c_astro_leave', label: '婉拒星盘，转身离开', endConversation: true },
    ],
  },
  dlg_astro_omens: {
    id: 'dlg_astro_omens',
    speaker: '37岁职业占星师',
    npcName: '37岁职业占星师',
    text: '他压低嗓音，神秘兮兮地竖起两根手指：“第一，水星逆行穿过雾钟尖塔——代表今夜必定有‘铁门落锁、旧友反目’！第二，前两天半夜我上楼梯透风，撞见楼上房东拿着扫帚骂街，说这地下室里又是蜡烛又是黑烟，十有八九是个邪教窝点。哼，凡人永远分不清星象与巫术。”',
    innerVoice: {
      trait: 'order',
      text: '抛开水星逆行，他顺口漏出了一句关键实情：楼上房东已经把无名者当成邪教并心生报警之意了。',
    },
    choices: [
      { id: 'c_ao_back', label: '再跟他聊聊别的线索', nextNodeId: 'dlg_astro' },
      { id: 'c_ao_end', label: '记下房东的怨言，礼貌告退', endConversation: true },
    ],
  },
  dlg_astro_branch_done: {
    id: 'dlg_astro_branch_done',
    speaker: '37岁职业占星师',
    npcName: '37岁职业占星师',
    text: '占星师瞬间亢奋起来，抓起铅笔在餐巾纸上疯狂画圈：“黑鸦与残蜡是背叛的凶兆！前天夜里我听见前房东在楼梯口骂我们是‘邪教组织’，还说要立刻报警赶人——我早就提醒过好友和博士，可地库里没人把我的警告当回事！他们只顾着吵架！”',
    innerVoice: {
      trait: 'innovation',
      text: '顺着荒诞的异象与星象，你竟提前套出了前房东怀疑地库是邪教的关键情报。',
    },
    grantClues: [30, 31],
    completeBranchKey: 'branch_astro_crow',
    choices: [{ id: 'c_abd_end', label: '记下这则意外情报', endConversation: true }],
  },

  dlg_streamer: {
    id: 'dlg_streamer',
    speaker: '13岁游戏主播',
    npcName: '13岁游戏主播',
    text: '少年架着三脚架对着手机大喊大叫，荧光贴纸闪得晃眼：“家人们看好了，这就是雾钟镇最神秘的地下组织‘无名者’的秘密基地！地址我置顶在公屏啦，今晚想入伙的直接按门铃，报我名字送冷咖啡一杯！”',
    innerVoice: {
      trait: 'doubt',
      text: '他在把整间地下室的坐标实时广播给全城——包括警察局值班室和市政厅那帮盯梢者。',
    },
    grantClues: [12, 13],
    choices: [
      {
        id: 'c_str_viewers',
        label: '皱眉提醒：“你把门牌号发网上，就不怕招来警察？”',
        nextNodeId: 'dlg_streamer_viewers',
      },
      {
        id: 'c_str_branch',
        label: '【案卷02分歧·街头动员】扣下手机，追问都有谁私信过直播间',
        requireTargetId: 't1_street',
        nextNodeId: 'dlg_streamer_branch_done',
        completeBranchKey: 'branch_streamer_leak',
      },
      {
        id: 'c_str_bribe',
        label: '【交涉 · 刷礼 2 金币】塞给他两枚硬币充当“榜一大哥打赏”，换看后台私信',
        costCoins: 2,
        nextNodeId: 'dlg_streamer_branch_done',
      },
      { id: 'c_str_end', label: '无奈摇头，离开直播镜头范围', endConversation: true },
    ],
  },
  dlg_streamer_viewers: {
    id: 'dlg_streamer_viewers',
    speaker: '13岁游戏主播',
    npcName: '13岁游戏主播',
    text: '少年翻了个白眼，晃着屏幕上的弹幕：“怕什么？流量就是真理嘛！再说了，前几天有个头像戴金丝眼镜的大叔天天蹲我直播间，一口一个‘很有公民活力’，还问我们今晚是不是要集体去钟楼公园拍合唱视频呢。我都替他置顶回复啦！”',
    innerVoice: {
      trait: 'doubt',
      text: '公开动员的狂欢让组织彻底赤裸在了探照灯下。难怪今晚的钟楼公园会恰好“出事”。',
    },
    choices: [
      { id: 'c_sv_back', label: '继续追问直播间后台细节', nextNodeId: 'dlg_streamer' },
      { id: 'c_sv_end', label: '叹口气，先记下那个金丝眼镜大叔', endConversation: true },
    ],
  },
  dlg_streamer_branch_done: {
    id: 'dlg_streamer_branch_done',
    speaker: '13岁游戏主播',
    npcName: '13岁游戏主播',
    text: '少年吐了吐舌头，终于关掉公麦，划开后台私信递给你看：“昨天有个头像很正式的大叔刷了礼物，问我们今晚是不是要去钟楼公园集合，还特意打听房东的物业地址和门禁时间……我就随口告诉他了嘛，谁知道是不是粉丝啊。”',
    innerVoice: {
      trait: 'doubt',
      text: '公开动员的流量狂欢，把地库与公园行程一并递到了外部盯梢者手上。',
    },
    grantClues: [4, 29],
    completeBranchKey: 'branch_streamer_leak',
    choices: [{ id: 'c_sbd_end', label: '记下后台私信线索', endConversation: true }],
  },

  dlg_phd: {
    id: 'dlg_phd',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '他推了推裂纹眼镜，指节发白地捏着一叠边角起毛的课题申请表，脖子上却围着一条剪裁考究的深蓝羊毛围巾：“我写了十年政治哲学，却连一份教职都拿不到。昨晚缺席会议？我只是……去见了一位愿意资助我研究课题的贵人。别用那种目光打量学者，体面也是需要饭吃的。”',
    innerVoice: {
      trait: 'economy',
      text: '一位失业十年的学者，恰好在公园演说前夜收到一笔意外之财，连围巾都换了新的。世界上没有免费的赞助。',
    },
    grantClues: [15, 16],
    choices: [
      {
        id: 'c_phd_thesis',
        label: '聊起他的学术理想：“那位贵人到底看中了您的哪份手稿？”',
        nextNodeId: 'dlg_phd_thesis',
      },
      {
        id: 'c_phd_branch',
        label: '【案卷02分歧·学术思辨】借研讨会名义试探资助人的真实身份',
        requireTargetId: 't1_academic',
        nextNodeId: 'dlg_phd_branch_done',
        completeBranchKey: 'branch_phd_funding',
      },
      {
        id: 'c_phd_truth_link',
        label: '【真相闭环质证 · ≥1条一致关联】摊开你的跨案推理链，直指他的资金与时间线漏洞',
        requireMinConsistentLinks: 1,
        nextNodeId: 'dlg_phd_truth_ok',
      },
      {
        id: 'c_phd_bribe',
        label: '【交涉 · 交易 3 金币】帮他结清欠账并买断他的研究备忘稿',
        costCoins: 3,
        nextNodeId: 'dlg_phd_bribe_ok',
      },
      {
        id: 'c_phd_check',
        label: '【白检定 · 账目溯源】直接戳穿他账户里那笔来历不明的巨款',
        check: {
          trait: 'economy',
          difficulty: 9,
          kind: 'white',
          skillName: '账目溯源',
          successNodeId: 'dlg_phd_ok',
          failNodeId: 'dlg_phd_fail',
        },
      },
      { id: 'c_phd_end', label: '暂不打草惊蛇', endConversation: true },
    ],
  },
  dlg_phd_thesis: {
    id: 'dlg_phd_thesis',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '他的眼神忽然黯淡下来，手指神经质地卷着稿纸边角：“他们对康德或黑格尔一点兴趣也没有。他们只想看……‘雾钟镇边缘青年的组织结构与动员偏好’。我知道那很像一份社会调查名册，可房东已经把催缴单贴在我门上了。要是连我都倒下了，地库里又有谁能讲得出道理？”',
    innerVoice: {
      trait: 'economy',
      text: '他自己已经几乎招认了——那笔钱买走的不是哲学论文，而是无名者的名册与情报。',
    },
    choices: [
      { id: 'c_pht_back', label: '回到刚才的问题继续逼问资助人', nextNodeId: 'dlg_phd' },
      { id: 'c_pht_end', label: '记住这份无奈与可疑，先去查查他的废纸篓', endConversation: true },
    ],
  },
  dlg_phd_branch_done: {
    id: 'dlg_phd_branch_done',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '听到你支持学术路线，他略微松懈下来，摘下眼镜揉了揉眉心：“资助方来自保守党外围智库……他们只要一份无名者成员名单和研讨纪要，说是做‘青年思潮样本’。我发誓，我不知道他们会用来在选举前夜搞政治攻击！如果真出事，我也是被当成棋子的那一个。”',
    innerVoice: {
      trait: 'economy',
      text: '分歧任务完成！资金与名册的交易彻底坐实，还扯出了保守党的选战黑手。',
    },
    grantClues: [17, 22],
    completeBranchKey: 'branch_phd_funding',
    choices: [{ id: 'c_pbd_end', label: '收起这份沉重的证词', endConversation: true }],
  },
  dlg_phd_truth_ok: {
    id: 'dlg_phd_truth_ok',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '你冷静地报出真相图谱上已经闭环的因果链。博士的镜片滑到鼻尖，喉结剧烈滚动：“你连前后的时间线都串起来了……好吧！确实是保守党外围基金打来的‘学术顾问费’，他们只要地库名册和会议录音！我只是想活得像个人……”',
    innerVoice: {
      trait: 'innovation',
      text: '在严丝合缝的真相闭环面前，谎言无需骰子便自行崩塌。',
    },
    grantClues: [17, 22],
    choices: [{ id: 'c_ptok_end', label: '合上笔记，记住保守党外围基金这条线', endConversation: true }],
  },
  dlg_phd_bribe_ok: {
    id: 'dlg_phd_bribe_ok',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '他盯着桌面上的硬币沉默半晌，苦笑着抽出一页折叠得整整齐齐的银行回执：“知识分子的尊严在催缴单面前值不了三枚金币。拿去吧——这笔款子来自保守党外围智库，落款盖着外贸公司的章。别问更多了。”',
    grantClues: [17, 22],
    choices: [{ id: 'c_pbr_end', label: '收好银行回执副本', endConversation: true }],
  },
  dlg_phd_ok: {
    id: 'dlg_phd_ok',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '他的手剧烈一抖，银行回执滑落桌面：“那是合法的课题预付款！别拿那种审犯人的腔调跟我说话——你以为我愿意低头吗？”',
    grantClues: [17],
    choices: [{ id: 'c_pok_end', label: '目光扫过回执金额，默默记下', endConversation: true }],
  },
  dlg_phd_fail: {
    id: 'dlg_phd_fail',
    speaker: '42岁失业哲学博士',
    npcName: '42岁失业哲学博士',
    text: '他迅速把纸张塞进风衣内袋，冷笑道：“连基本的财务常识都没有，就别学侦探查账了。去翻你自己的破烂纸堆吧！”（白检定暂锁：提升经济、购置港务装备、掏钱交易或先在图谱闭环一条关联即可破局。）',
    choices: [{ id: 'c_pfail_end', label: '先去查阅铁皮柜里的账页资料', endConversation: true }],
  },

  dlg_cellar_friend: {
    id: 'dlg_cellar_friend',
    speaker: '好友',
    npcName: '好友',
    text: '好友靠在潮湿的红砖柱边，晃了晃手中的纸杯，唇角挂着意味深长的笑：“这么严肃干嘛？从进门起你就盯着所有人看，像只闻到了火药味的猎犬。也许最开始就是我举报了你呢？开个玩笑——不过你倒是说说，咱们无名者下一步到底该往哪儿走？”',
    innerVoice: {
      trait: 'doubt',
      text: '最危险的真话，往往会披着玩笑的外衣抛到你脸上。',
    },
    grantClues: [19],
    choices: [
      {
        id: 'c_cf_past',
        label: '放软声音：“认识这么久，你觉得大家真的是为了理想聚在这里的吗？”',
        nextNodeId: 'dlg_cellar_friend_past',
      },
      {
        id: 'c_cf_branch',
        label: '【案卷01分歧·好友疑云】当面质问清晨脚踏车与旧日过节',
        requireTargetId: 't0_friend',
        nextNodeId: 'dlg_cellar_friend_branch',
        completeBranchKey: 'branch_friend_confront',
      },
      { id: 'c_cf_end', label: '压下疑虑，先看看地库其他人', endConversation: true },
    ],
  },
  dlg_cellar_friend_past: {
    id: 'dlg_cellar_friend_past',
    speaker: '好友',
    npcName: '好友',
    text: '好友望着摇曳的煤油灯，笑容收敛了半分：“当然不是。有人逃避现实，有人想出名，有人想找条出路。真正死磕理想的人，前阵子早就退出去跑船了——哦，我是说老船长。倒是你，你母亲在电视上那么风光，你却偏偏钻进这间发霉的地下室，你不觉得这本身就像一场赌气吗？”',
    innerVoice: {
      trait: 'doubt',
      text: '他提到母亲时眼神格外锐利。而且他顺口说出的“老船长”，正是未来在雾海码头等着我们的关键人物。',
    },
    choices: [
      { id: 'c_cfp_back', label: '转回眼前的疑点继续问他', nextNodeId: 'dlg_cellar_friend' },
      { id: 'c_cfp_end', label: '沉默片刻，走向角落的黑白电视机', endConversation: true },
    ],
  },
  dlg_cellar_friend_branch: {
    id: 'dlg_cellar_friend_branch',
    speaker: '好友',
    npcName: '好友',
    text: '他脸上的笑意头一次冷了下来，纸杯在掌心捏出刺耳的脆响：“你真在档案里把脚踏车算到了我头上？……行啊，如果连我们俩都开始互相审讯，那今晚钟楼公园之后，你可得盯紧我每一步。毕竟雾钟镇最会演戏的，从来不是你我这种穷酸小卒。”',
    innerVoice: {
      trait: 'doubt',
      text: '分歧任务完成！他没有否认，而是反将了一军。记得在真相图谱里把「案卷01↔案卷03」的跨章伏笔维护起来。',
    },
    grantClues: [19, 32],
    completeBranchKey: 'branch_friend_confront',
    choices: [{ id: 'c_cfb_end', label: '记下这句暗含锋芒的回应', endConversation: true }],
  },

  dlg_cellar_tv: {
    id: 'dlg_cellar_tv',
    speaker: '老式黑白电视机（新闻直播）',
    npcName: '母亲',
    text: '雪花屏嗡嗡作响，你母亲正站在钟楼公园的雕像前发表演说，神色冷静而耀眼。地库众人哄笑着调侃她连你的生日都不记得——突然，画面剧烈摇晃，一声沉闷的巨响穿透扬声器！碎石与烟尘吞没镜头，播音员竟在几秒钟内毫不磕巴地念出了早已备好的通稿：“雕像遭极端分子破坏！”',
    innerVoice: {
      trait: 'innovation',
      text: '太快了。烟尘还没散去，广播就准备好了定性辞令。真相 02 的路线分歧已经浮现——核验案卷 02 后，立刻动身前往「钟楼公园」现场查明雕像爆裂的真相（案卷 03）！',
    },
    unlockTruth: 1,
    grantClues: [25, 28],
    choices: [
      {
        id: 'c_tv_canvas',
        label: '打开「真相图谱」核验案卷 02（解锁钟楼公园）',
        openModal: 'canvas',
        endConversation: true,
      },
      { id: 'c_tv_end', label: '收紧大衣，准备前往钟楼公园查看现场', endConversation: true },
    ],
  },

  // --- PARK ---
  dlg_park_statue: {
    id: 'dlg_park_statue',
    speaker: '现场勘查 · 爆裂雕像',
    text: '趁警员转身驱散围观人群，你靠近警戒线望向断口：石像内部只有多年老化的空腔，以及一枚泛着冷光的新鲜固定螺栓——根本没有粗糙土制炸药的熏黑痕迹。',
    innerVoice: {
      trait: 'order',
      text: '一场精心卡点的“事故”。而外围警笛正朝着地库方向合围，地库里一定有人提前漏了风声！',
    },
    unlockTruth: 2,
    choices: [
      {
        id: 'c_statue_branch',
        label: '【案卷02分歧·工潮罢工】追踪警戒线旁掉落的检方取证条',
        requireTargetId: 't1_strike',
        nextNodeId: 'dlg_park_statue_branch',
        completeBranchKey: 'branch_park_statue',
      },
      {
        id: 'c_statue_landlord',
        label: '【案卷02分歧·地下狂欢】翻检物业人员递给警方的投诉单',
        requireTargetId: 't1_party',
        nextNodeId: 'dlg_park_landlord_branch',
        completeBranchKey: 'branch_park_landlord',
      },
      {
        id: 'c_statue_loupe',
        label: '【装备 · 微痕洞察】借双镜片放大镜隔着警戒线辨认螺栓刻号与政党通稿',
        requireGearTag: '微痕洞察',
        nextNodeId: 'dlg_park_statue_red_ok',
      },
      {
        id: 'c_statue_red_pry',
        label: '【红检定 · 物证勘验（不可逆）】钻入警戒线内强行撬取新鲜螺栓残件',
        check: {
          trait: 'order',
          difficulty: 9,
          kind: 'red',
          skillName: '物证勘验',
          successNodeId: 'dlg_park_statue_red_ok',
          failNodeId: 'dlg_park_statue_red_fail',
        },
      },
      { id: 'c_statue_end', label: '迅速退回暗影处，准备寻找下水道入口', endConversation: true },
    ],
  },
  dlg_park_statue_red_ok: {
    id: 'dlg_park_statue_red_ok',
    speaker: '现场勘查 · 爆裂雕像',
    text: '你在探照灯扫过的间隙精准取下螺栓并扫了一眼警车仪表台上的紧急简报——上面早已印好创新党与保守党两套口径，这出戏从头到尾都是高层的政治博弈。',
    innerVoice: {
      trait: 'innovation',
      text: '干净利落！不仅避开了巡警，更提前拿到外部政治势力的关键物证。',
    },
    grantClues: [24, 27],
    choices: [{ id: 'c_psrok_end', label: '悄然隐入雨雾', endConversation: true }],
  },
  dlg_park_statue_red_fail: {
    id: 'dlg_park_statue_red_fail',
    speaker: '现场勘查 · 爆裂雕像',
    text: '撬动螺栓时发出刺耳的金属刮擦声！探照灯瞬间打在你身上，巡警吹响哨子追了过来。你抓着残片狼狈滚入灌木丛，虽逃脱抓捕，但你的侧影已被警务巡逻队记下。',
    innerVoice: {
      trait: 'doubt',
      text: '红检定失败：消耗了宝贵时间并招致市政厅警戒升级，但手里攥紧的螺栓残片依旧坐实了人为嫁祸。',
    },
    grantClues: [24],
    advanceMinutes: 25,
    scarNote: '在钟楼广场警戒线惊动巡警',
    choices: [{ id: 'c_psrf_end', label: '趁雨幕甩开警笛，快步撤离', endConversation: true }],
  },
  dlg_park_statue_branch: {
    id: 'dlg_park_statue_branch',
    speaker: '现场勘查 · 检方证物袋',
    text: '警车旁滑落一张编号签条，上面写着“地库罢工煽动音频副本，来源：候补法官”。激进罢工路线成了体制立刻收网的绝佳借口。',
    grantClues: [10, 24],
    completeBranchKey: 'branch_park_statue',
    choices: [{ id: 'c_psb_end', label: '记下证物签条内容', endConversation: true }],
  },
  dlg_park_landlord_branch: {
    id: 'dlg_park_landlord_branch',
    speaker: '现场勘查 · 物业退租回执',
    text: '你从报箱夹缝抽出一份加急退租与邪教举报回执——前房东连同保洁投诉单早在今晨就交到了警局值班台。',
    grantClues: [29, 31],
    completeBranchKey: 'branch_park_landlord',
    choices: [{ id: 'c_plb_end', label: '收起线索，准备撤往码头', endConversation: true }],
  },

  dlg_park_bystanders: {
    id: 'dlg_park_bystanders',
    speaker: '博客主持人 & 牙医',
    npcName: '阴谋论博客主持人',
    text: '警笛余音还没散尽，两个格格不入的家伙缩在湿漉漉的灌木廊下。牙医端着半杯早已凉透的纸杯咖啡直哆嗦：“天地良心，我真只是下班路过地库喝杯免费咖啡的！”旁边的博客主持人却压低帽檐，双眼放光地把录音笔凑到你衣领前：“朋友，别信报纸！这绝对是高层为了掩盖地下器官移植交易自导自演的戏码！”',
    grantClues: [14, 18],
    choices: [
      {
        id: 'c_pb_dentist',
        label: '安慰发抖的牙医：“别慌，说说你离开地库前看见了谁？”',
        nextNodeId: 'dlg_park_dentist',
      },
      {
        id: 'c_pb_podcaster',
        label: '敷衍两句套套博客主持人的料：“你刚才说有辆可疑的车？”',
        nextNodeId: 'dlg_park_podcaster',
      },
      { id: 'c_pb_end', label: '告别这两位显然不是内鬼的怪人', endConversation: true },
    ],
  },
  dlg_park_dentist: {
    id: 'dlg_park_dentist',
    speaker: '牙医',
    npcName: '牙医',
    text: '牙医咽了口唾沫，总算稳住了发抖的手：“我七点半走的，出门前撞见那个总穿西装的老法官在楼梯口打电话，嘴里说什么‘样本已备份，可以交接’……当时我以为是在谈法院档案呢！早知道出这么大事，我宁愿去巷口买贵三倍的苦咖啡！”',
    innerVoice: {
      trait: 'order',
      text: '七点半——恰好就在雕像爆裂之前。候补法官的电话直接把时间线钉死了。',
    },
    choices: [
      { id: 'c_pd_back', label: '转身听听博客主持人还知道什么', nextNodeId: 'dlg_park_podcaster' },
      { id: 'c_pd_end', label: '记下七点半的电话，准备去查雕像与暗渠', endConversation: true },
    ],
  },
  dlg_park_podcaster: {
    id: 'dlg_park_podcaster',
    speaker: '阴谋论博客主持人',
    npcName: '阴谋论博客主持人',
    text: '主持人立刻来了精神，从湿报纸底下掏出一张揉皱的手绘地图：“我亲眼看见两辆没挂牌照的黑轿车半小时前就停在公园后巷！而且这片广场的下水道检修闸刚被人上过油——肯定是为了让神秘人物半夜撤离雾海码头用的！听我的，顺着铁闸往下走，你就能摸到真正的大鱼！”',
    innerVoice: {
      trait: 'innovation',
      text: '十句胡言乱语里夹着一句金石之言：下水道检修闸刚上过油，那是通往「雾海码头」（真相 04）的暗道。',
    },
    choices: [
      { id: 'c_pp_end', label: '谢过怪人，记住下水道检修闸的方位', endConversation: true },
    ],
  },

  dlg_park_sewer: {
    id: 'dlg_park_sewer',
    speaker: '下水道检修闸',
    text: '沉重的铁闸挡住了通往雾海码头的暗渠，管壁上刻着老维修工的顺序记号：水滴、齿轮、月亮。',
    innerVoice: {
      trait: 'innovation',
      text: '破解机械锁、动用港务工会人脉、花钱买通暗渠带路人，或者等午夜浓雾强行撬锁——雾钟镇从不止一条出路。',
    },
    choices: [
      {
        id: 'c_sewer_union_pass',
        label: '【暗记通行】按码头老维修工暗记敲击铁管，借检修暗门直接通行',
        unlockMap: 'harbor',
        nextNodeId: 'dlg_park_sewer_bypass',
      },
      {
        id: 'c_sewer_gear_pass',
        label: '【装备 · 工会通行】用港务工会旧徽章卡入备用检修锁孔直接开闸',
        requireGearTag: '工会通行',
        unlockMap: 'harbor',
        nextNodeId: 'dlg_park_sewer_bypass',
      },
      {
        id: 'c_sewer_bribe',
        label: '【交涉 · 贿赂 4 金币】付钱给树影后的暗渠走私向导，立刻开启侧闸',
        costCoins: 4,
        unlockMap: 'harbor',
        nextNodeId: 'dlg_park_sewer_bribe_ok',
      },
      {
        id: 'c_sewer_midnight_red',
        label: '【红检定 · 暗巷潜察（午夜/凌晨 · 不可逆）】借浓雾掩护硬撬锈死铁闩',
        requireTimePhases: ['midnight', 'predawn'],
        check: {
          trait: 'doubt',
          difficulty: 9,
          kind: 'red',
          skillName: '暗巷潜察',
          successNodeId: 'dlg_park_sewer_red_ok',
          failNodeId: 'dlg_park_sewer_red_fail',
        },
      },
      {
        id: 'c_sewer_open',
        label: '【机关解法】转动检修闸手轮（开启暗渠并附 2 金币）',
        openPuzzleId: 'puz_park_sewer',
        endConversation: true,
      },
      { id: 'c_sewer_leave', label: '先留在公园搜集剩余资料', endConversation: true },
    ],
  },
  dlg_park_sewer_bypass: {
    id: 'dlg_park_sewer_bypass',
    speaker: '下水道检修闸',
    text: '随着熟悉的金属轻响，港务维修通道悄无声息地向内弹开。无需碰触复杂的老机械锁，通往雾海码头的暗渠已经为你敞开。',
    unlockMap: 'harbor',
    choices: [{ id: 'c_psbyp_end', label: '立刻穿过暗渠前往雾海码头（可从顶栏或传送门前往）', endConversation: true }],
  },
  dlg_park_sewer_bribe_ok: {
    id: 'dlg_park_sewer_bribe_ok',
    speaker: '暗渠向导',
    text: '阴影里伸出一只沾满机油的手接过四枚硬币，咔哒一声替你拉开了侧闸插销：“走左侧干道，货船的灯在雾里最显眼。别提见过我。”',
    unlockMap: 'harbor',
    choices: [{ id: 'c_psbrok_end', label: '收起风灯，步入通往雾海码头的暗渠', endConversation: true }],
  },
  dlg_park_sewer_red_ok: {
    id: 'dlg_park_sewer_red_ok',
    speaker: '下水道检修闸',
    text: '浓雾吞没了铁棍咬合的闷响。你在巡警换岗的短短十秒内撬断锈闩，悄无声息地滑入通往雾海码头的暗渠。',
    unlockMap: 'harbor',
    choices: [{ id: 'c_psredok_end', label: '暗道已通——立即前往雾海码头', endConversation: true }],
  },
  dlg_park_sewer_red_fail: {
    id: 'dlg_park_sewer_red_fail',
    speaker: '下水道检修闸',
    text: '锈死的铁闩“哐当”一声崩断，巨响惊动了广场外围的巡逻队！你强行挤进打开的铁闸跌入暗渠，虽然成功打通了前往雾海码头的路线，但市政厅的通缉戒备骤然升级。',
    unlockMap: 'harbor',
    advanceMinutes: 30,
    scarNote: '暴力破闸逃入暗渠惊动全区警网',
    choices: [{ id: 'c_psredf_end', label: '顾不上擦伤，立刻撤往雾海码头', endConversation: true }],
  },

  // --- HARBOR ---
  dlg_captain: {
    id: 'dlg_captain',
    speaker: '货船船长',
    npcName: '船长',
    text: '咸涩的海风吹鼓了船长粗糙的帆布大衣，他提着防风油灯凑近，照亮你脸上还没干透的雨水：“好久不见，老伙计。当年每周轮流管无名者的时候，只有我一个人当了真，其余人不是谈恋爱就是闹内讧。如今我靠夜间走私混口饭吃，倒还能拉你们一把——说说吧，这趟逃到雾海码头，你想掀开哪本旧账？”',
    unlockTruth: 3,
    grantClues: [32, 33],
    choices: [
      {
        id: 'c_cap_history',
        label: '叹口气：“当年你为什么突然退出了无名者？”',
        nextNodeId: 'dlg_captain_history',
      },
      {
        id: 'c_cap_branch',
        label: '【案卷03分歧】追问究竟是谁借他的走私船往返传递政坛密件',
        requireTargetId: 't2_judge',
        nextNodeId: 'dlg_captain_truth',
        completeBranchKey: 'branch_harbor_captain_truth',
      },
      {
        id: 'c_cap_branch_phd',
        label: '【案卷03分歧】核对保守党竞选黑金与走私文件的流向',
        requireTargetId: 't2_phd',
        nextNodeId: 'dlg_captain_truth',
        completeBranchKey: 'branch_harbor_captain_truth',
      },
      {
        id: 'c_cap_truth_links',
        label: '【真相闭环质证 · ≥2条一致关联】在油灯桌上展开你的全景真相图谱，要求他全盘托出',
        requireMinConsistentLinks: 2,
        nextNodeId: 'dlg_captain_truth',
      },
      {
        id: 'c_cap_union',
        label: '【旧日默契】以旧码头规矩起誓，请他交出密件航运底单',
        nextNodeId: 'dlg_captain_truth',
      },
      {
        id: 'c_cap_oilskin',
        label: '【装备 · 港务老熟人】聊起港口暗线规矩，请他打开汽水箱夹层',
        requireGearTag: '港务老熟人',
        nextNodeId: 'dlg_captain_ok',
      },
      {
        id: 'c_cap_check',
        label: '【白检定 · 筹码交涉】试探货舱汽水箱底下的走私账目',
        check: {
          trait: 'economy',
          difficulty: 9,
          kind: 'white',
          skillName: '筹码交涉',
          successNodeId: 'dlg_captain_ok',
          failNodeId: 'dlg_captain_fail',
        },
      },
      { id: 'c_cap_end', label: '谢过船长，在船舱继续核查资料', endConversation: true },
    ],
  },
  dlg_captain_history: {
    id: 'dlg_captain_history',
    speaker: '货船船长',
    npcName: '船长',
    text: '船长靠在生锈的绞盘上，吐出一口浓白烟圈：“因为我看明白了，那帮书生根本救不了雾钟镇。有人拿无名者当升官的垫脚石，有人拿它当发泄的酒馆。我退出来以后，反倒在码头看得更清楚——两党的竞选黑钱、政敌的密电，夜里全都要从我这条海线上过一道水。今晚，连你母亲那边的人都来打听过航期。”',
    innerVoice: {
      trait: 'innovation',
      text: '所有支离破碎的线索正在雾海码头汇拢。再去和好友摊牌，并听完短波电台，终局真相 04 就水落石出了。',
    },
    choices: [
      { id: 'c_ch_back', label: '追问关于走私密件的细节', nextNodeId: 'dlg_captain' },
      { id: 'c_ch_end', label: '点头谢过，转身望向雾里的货堆', endConversation: true },
    ],
  },
  dlg_captain_truth: {
    id: 'dlg_captain_truth',
    speaker: '货船船长',
    npcName: '船长',
    text: '船长往海里弹掉烟灰，声音沉了下来：“我没有亲手举报无名者——但三天前确实有人付了双倍运费，托我把一袋带地库印章的密件送去保守党与市政厅外围。至于最后扣下扳机的是政敌 Anta、你母亲，还是别有用心之人，得靠你在图谱里拼全了。”',
    innerVoice: {
      trait: 'innovation',
      text: '所有外部势力与内部漏洞已尽数摊开，打开真相图谱完成终局拼图吧。',
    },
    grantClues: [20, 24, 34],
    completeBranchKey: 'branch_harbor_captain_truth',
    choices: [
      { id: 'c_ct_canvas', label: '打开「真相图谱」核验全部真相并维护关系', openModal: 'canvas', endConversation: true },
      { id: 'c_ct_end', label: '再走走看看甲板上的其他人', endConversation: true },
    ],
  },
  dlg_captain_ok: {
    id: 'dlg_captain_ok',
    speaker: '货船船长',
    npcName: '船长',
    text: '船长咧嘴一笑：“好眼力。汽水箱底下确实是走私物，但账页清清楚楚——我早就退出了无名者，只是顺路做过几笔运件买卖。”',
    grantClues: [34],
    choices: [{ id: 'c_cok_end', label: '记下这条走私航线线索', endConversation: true }],
  },
  dlg_captain_fail: {
    id: 'dlg_captain_fail',
    speaker: '货船船长',
    npcName: '船长',
    text: '他摆摆手挡在舱门口：“逃命的时候少打听船主的货箱，去桌上看你们自己的卷宗吧。”（白检定暂锁：提升经济、穿戴港务装备或维护 2 条图谱关联后再来交涉。）',
    choices: [{ id: 'c_cfail_end', label: '转身去翻看船舱油灯桌上的资料', endConversation: true }],
  },

  dlg_harbor_friend: {
    id: 'dlg_harbor_friend',
    speaker: '好友',
    npcName: '好友',
    text: '雾色漫过冰冷的船舷，远处的雾钟闷闷响了一声。好友递来一杯冒着白气的热茶，手指冻得有些发红：“兜了这么大一圈，我们还是逃到海边来了。说真的，如果地库里真没有一个干净纯粹的单一内鬼，那就是整座城市的外界势力联手把无名者栽赃成了恐怖组织。Anta、你母亲、前房东……你在图谱上打算把最终的火漆钉在谁身上？”',
    unlockTruth: 3,
    choices: [
      {
        id: 'c_hf_mother',
        label: '轻声问他：“你一直很讨厌我母亲，对吗？”',
        nextNodeId: 'dlg_harbor_friend_mother',
      },
      {
        id: 'c_hf_showdown',
        label: '【案卷03分歧·挚友倒戈】把旧照片拍在栏杆上，与他正面摊牌',
        requireTargetId: 't2_friend',
        nextNodeId: 'dlg_harbor_friend_showdown',
        completeBranchKey: 'branch_harbor_friend_showdown',
      },
      {
        id: 'c_hf_grand_truth',
        label: '【真相闭环质证 · ≥3条一致关联】逐一宣读你的全局跨案真相，逼问他真正的立场',
        requireMinConsistentLinks: 3,
        nextNodeId: 'dlg_harbor_friend_grand',
      },
      {
        id: 'c_hf_red_press',
        label: '【红检定 · 微表情审讯（不可逆）】直视他的双眼，逼问清晨电话与旧合影背后的真相',
        check: {
          trait: 'doubt',
          difficulty: 10,
          kind: 'red',
          skillName: '微表情审讯',
          successNodeId: 'dlg_harbor_friend_red_ok',
          failNodeId: 'dlg_harbor_friend_red_fail',
        },
      },
      {
        id: 'c_hf_canvas',
        label: '打开「真相图谱」，完成全部四份真相与关联维护',
        openModal: 'canvas',
        endConversation: true,
      },
      { id: 'c_hf_end', label: '接过热茶，继续核对船舱资料', endConversation: true },
    ],
  },
  dlg_harbor_friend_mother: {
    id: 'dlg_harbor_friend_mother',
    speaker: '好友',
    npcName: '好友',
    text: '海风吹乱了他额前的碎发，他苦笑一声望向浓雾深处：“我不是讨厌她，我是替你不值。她在台上谈理想、谈秩序，却连自己儿子住在哪条发霉的巷子里都不关心。可最可笑的是，今天晚上的钟楼公园爆裂案，恰恰给了她一场最体面的危机公关。不管真相是不是她一手导演的，雾钟档案一旦封缄，就再也没有人能替你改写了。”',
    innerVoice: {
      trait: 'doubt',
      text: '最后一幕的抉择就在眼前。核验完真相 04，所有因果链都会由你亲手落印。',
    },
    choices: [
      { id: 'c_hfm_back', label: '回到栏杆旁，继续向他摊牌质问', nextNodeId: 'dlg_harbor_friend' },
      { id: 'c_hfm_end', label: '沉默片刻，去听船舱的短波电台', endConversation: true },
    ],
  },
  dlg_harbor_friend_grand: {
    id: 'dlg_harbor_friend_grand',
    speaker: '好友',
    npcName: '好友',
    text: '海风静止了片刻。听完你严丝合缝的三重跨案推理，好友缓缓放下茶杯，第一次露出毫无伪装的笑：“你真的把整座雾钟镇的暗账全掀翻了。没错，从你母亲的冷漠，到地库的荒唐与暗流——我一直躲在暗处推着你往前走。现在，去给雾钟档案盖上你的最终封蜡吧。”',
    innerVoice: {
      trait: 'innovation',
      text: '三重真相闭环彻底震撼了你最亲近的同行者。他交出了最后一片家族与政局拼图。',
    },
    grantClues: [19, 26, 28],
    choices: [
      { id: 'c_hfg_canvas', label: '前往「真相图谱」封存最终档案', openModal: 'canvas', endConversation: true },
      { id: 'c_hfg_end', label: '向雾海敬一杯热茶', endConversation: true },
    ],
  },
  dlg_harbor_friend_red_ok: {
    id: 'dlg_harbor_friend_red_ok',
    speaker: '好友',
    npcName: '好友',
    text: '他捏紧了温热的陶瓷杯，终于卸下那副玩世不恭的面具：“好吧，你赢了。昨晚我确实去过你家院墙外——不是为了害你，是想拦住你别一头撞进你母亲和保守党的选战陷阱。可惜，雾钟镇的局还是收网了。”',
    innerVoice: {
      trait: 'doubt',
      text: '红检定成功！你穿透了所有半真半假的试探，看清了他复杂而沉重的苦衷。',
    },
    grantClues: [19, 28],
    choices: [
      { id: 'c_hfrok_canvas', label: '打开「真相图谱」完成最终裁决', openModal: 'canvas', endConversation: true },
      { id: 'c_hfrok_end', label: '拍拍他的肩，继续核查甲板', endConversation: true },
    ],
  },
  dlg_harbor_friend_red_fail: {
    id: 'dlg_harbor_friend_red_fail',
    speaker: '好友',
    npcName: '好友',
    text: '热茶泼洒在冰冷的铁栏杆上。好友脸色彻底冷了下来，把泛黄合影塞进你手心：“你连我都要像审犯人一样逼供？行啊，拿去吧！从今晚起，你走你的真相图谱，我们两清了。”',
    innerVoice: {
      trait: 'doubt',
      text: '红检定失败：这段旧谊在雾海甲板上彻底裂开，但他甩下的旧合影仍补齐了关键线索。',
    },
    grantClues: [19],
    scarNote: '在雾海货船甲板与挚友彻底决裂',
    choices: [
      { id: 'c_hfrf_canvas', label: '握紧冰冷的旧照片，前往「真相图谱」', openModal: 'canvas', endConversation: true },
      { id: 'c_hfrf_end', label: '独自留在雾色甲板', endConversation: true },
    ],
  },
  dlg_harbor_friend_showdown: {
    id: 'dlg_harbor_friend_showdown',
    speaker: '好友',
    npcName: '好友',
    text: '海风卷起照片一角。他盯着你看了很久，轻声叹气：“你果然连这一层都推理出来了。从你母亲冷落你的童年，到地库里荒唐的争吵……我只是想看你亲手撕开雾钟镇的伪装。至于我算不算告密者，交由你的档案去裁决吧。”',
    innerVoice: {
      trait: 'doubt',
      text: '分歧任务完成！现在前往真相图谱，决定这段跨越全案的挚友关系究竟走向何方。',
    },
    grantClues: [19, 26, 28],
    completeBranchKey: 'branch_harbor_friend_showdown',
    choices: [
      { id: 'c_hfs_canvas', label: '前往「真相图谱」封存最终档案', openModal: 'canvas', endConversation: true },
      { id: 'c_hfs_end', label: '沉默地望向雾海', endConversation: true },
    ],
  },

  dlg_harbor_radio: {
    id: 'dlg_harbor_radio',
    speaker: '船舱短波电台',
    npcName: 'Anta',
    text: '电台杂音里传出两段针锋相对的播报：保守党领袖 Anta 猛烈抨击创新党纵容地下极端组织，要求彻查首相竞选对手；紧接着你母亲在专访中冷冷回应：“法律会给出答案，我对失控的闹剧毫无容忍。”',
    unlockTruth: 3,
    grantClues: [20, 21, 22, 24, 25, 26, 27],
    choices: [
      {
        id: 'c_rad_canvas',
        label: '政局线索已齐备——打开「真相图谱」推演案卷 04',
        openModal: 'canvas',
        endConversation: true,
      },
      { id: 'c_rad_end', label: '关小电台音量，继续探索货船', endConversation: true },
    ],
  },

  dlg_clue_merchant: {
    id: 'dlg_clue_merchant',
    speaker: '线索商人',
    npcName: '线索商人',
    text: '披着油布风衣的货郎从皮包里摸出几封压着不同色系火漆的旧信函：“雨夜里消息比子弹还值钱。我这儿收售各种流落民间的零散线索——它们各自带着秩序、创新、经济或质疑的底色。要是你手头攥够了同阵营的结局卡，我还顺带给你开暗市骰盅和产业分红的门路。”',
    innerVoice: {
      trait: 'economy',
      text: '把带有对应阵营分数的线索放进真相卡核验，就能累积结局卡并解锁多梯度阵营羁绊（1/3/5/7/10 张）。',
    },
    choices: [
      {
        id: 'c_cm_open_shop',
        label: '翻看货箱 · 购销线索、装备与黑市经营',
        openModal: 'clue-shop',
        endConversation: true,
      },
      {
        id: 'c_cm_open_bond',
        label: '打开「真相图谱」查看阵营羁绊与调试',
        openModal: 'canvas',
        endConversation: true,
      },
      {
        id: 'c_cm_leave',
        label: '先收起钱包，晚点再来',
        endConversation: true,
      },
    ],
  },

  // --- INTERACTIVE CLUE PUZZLE INSPECTION DIALOGUES (13 New Stations) ---
  dlg_puz_yard_lock: {
    id: 'dlg_puz_yard_lock',
    speaker: '车棚铜质挂锁箱',
    text: '一只旧木箱半掩在北巷车棚阴影里，黄铜四位拨轮锁扣得死紧。箱壁粉笔字已经有些糊了，仍能辨认出“零七月廿四日”几个字。',
    choices: [
      { id: 'c_puz_yl_open', label: '俯身拨动铜质挂锁，破解暗码', openPuzzleId: 'puz_yard_lock', endConversation: true },
      { id: 'c_puz_yl_leave', label: '暂缓检视，先去别处看看', endConversation: true },
    ],
  },
  dlg_puz_yard_wax: {
    id: 'dlg_puz_yard_wax',
    speaker: '蜡屑碎壳盒',
    text: '石阶凹陷处散着几片青灰色碎鸟蛋壳，边缘粘着暗红色封缄蜡。若能顺着弧纹拼回原状，兴许能看出是谁碰碎了它。',
    choices: [
      { id: 'c_puz_yw_open', label: '摊开残壳，尝试旋转拼合', openPuzzleId: 'puz_yard_wax', endConversation: true },
      { id: 'c_puz_yw_leave', label: '先记在心里', endConversation: true },
    ],
  },
  dlg_puz_yard_phone: {
    id: 'dlg_puz_yard_phone',
    speaker: '投币机暗语便签',
    text: '公用电话亭内壁粘着一张发黄便签，记录着昨夜争吵前打进北巷的末四位回拨号，旁边注着一行小字：“每位数字顺移一格”。',
    choices: [
      { id: 'c_puz_yp_open', label: '对照便签规则破译暗语', openPuzzleId: 'puz_yard_phone', endConversation: true },
      { id: 'c_puz_yp_leave', label: '暂不回拨，稍后再查', endConversation: true },
    ],
  },
  dlg_puz_cel_tape: {
    id: 'dlg_puz_cel_tape',
    speaker: '便携录音机',
    text: '长桌下藏着一台还在微微发热的便携录音机，磁带里传出含混的电流啸叫。机身背面贴着纸条：“中频八八，中速四五”。',
    choices: [
      { id: 'c_puz_ct_open', label: '转动拨轮，调谐清晰频段', openPuzzleId: 'puz_cel_tape', endConversation: true },
      { id: 'c_puz_ct_leave', label: '放回原位，免得打草惊蛇', endConversation: true },
    ],
  },
  dlg_puz_cel_cabinet: {
    id: 'dlg_puz_cel_cabinet',
    speaker: '铁皮暗格柜',
    text: '铁皮档案柜底层藏着一个被四枚黄铜掣钮锁住的暗格。铭牌刻着各掣钮间的联动关系，似乎只需两三步就能同时归位。',
    choices: [
      { id: 'c_puz_cc_open', label: '操作联动掣钮，开启暗格', openPuzzleId: 'puz_cel_cabinet', endConversation: true },
      { id: 'c_puz_cc_leave', label: '先离开档案柜', endConversation: true },
    ],
  },
  dlg_puz_cel_receipt: {
    id: 'dlg_puz_cel_receipt',
    speaker: '碎裂银行回执',
    text: '哲学博士脚边的纸篓里躺着四片被撕碎的银行回执，纸角还能看清雾钟商业银行的暗纹与壹至肆的栏位编号。',
    choices: [
      { id: 'c_puz_cr_open', label: '逐片排齐，复原回执全文', openPuzzleId: 'puz_cel_receipt', endConversation: true },
      { id: 'c_puz_cr_leave', label: '暂且搁置', endConversation: true },
    ],
  },
  dlg_puz_cel_astrolabe: {
    id: 'dlg_puz_cel_astrolabe',
    speaker: '黄铜星盘暗匣',
    text: '占星师遗落在椅子旁的黄铜星盘匣沉得反常，三环刻满日、月、辰、风四枚古印，内盖写着：“月挂星辰之上，晨日落于风前”。',
    choices: [
      { id: 'c_puz_ca_open', label: '旋动三环星象，解开暗匣', openPuzzleId: 'puz_cel_astrolabe', endConversation: true },
      { id: 'c_puz_ca_leave', label: '合上匣盖，稍后再试', endConversation: true },
    ],
  },
  dlg_puz_park_statue: {
    id: 'dlg_puz_park_statue',
    speaker: '爆裂石碑残块',
    text: '雕像基座旁崩落了四块花岗岩残片，背面隐约压着一角带公章的牛皮纸通知。按刻痕序数拼合，也许能抽出里面的东西。',
    choices: [
      { id: 'c_puz_ps_open', label: '搬动石块，拼合铭文顺序', openPuzzleId: 'puz_park_statue', endConversation: true },
      { id: 'c_puz_ps_leave', label: '先留在原地', endConversation: true },
    ],
  },
  dlg_puz_park_cipher: {
    id: 'dlg_puz_park_cipher',
    speaker: '报箱加密号外',
    text: '铁报箱夹层里塞着一张尚未发行的号外校样，页脚印着一组四位暗码 5·8·3·6 与提示：“防泄密偏移——每格数字回退两档”。',
    choices: [
      { id: 'c_puz_pc_open', label: '核对偏移规则，破译发稿编号', openPuzzleId: 'puz_park_cipher', endConversation: true },
      { id: 'c_puz_pc_leave', label: '塞回夹层', endConversation: true },
    ],
  },
  dlg_puz_park_watch: {
    id: 'dlg_puz_park_watch',
    speaker: '钟楼电表闸盒',
    text: '广场扩音箱的供电被切断了，闸盒内四枚铸铁闸刀按环形联动：扳动任意一闸，都会同时带动顺时针下一闸。',
    choices: [
      { id: 'c_puz_pw_open', label: '扳动闸刀，恢复扩音箱供电', openPuzzleId: 'puz_park_watch', endConversation: true },
      { id: 'c_puz_pw_leave', label: '先盖回铁盒', endConversation: true },
    ],
  },
  dlg_puz_harb_crate: {
    id: 'dlg_puz_harb_crate',
    speaker: '汽水箱铜扣暗锁',
    text: '甲板货堆最底层藏着一只双层汽水箱，铜扣拨轮锁上留着铅笔批注：“吃水三尺，五号泊位，封船日一九”。',
    choices: [
      { id: 'c_puz_hc_open', label: '拨动铜扣转轮，撬开暗格', openPuzzleId: 'puz_harb_crate', endConversation: true },
      { id: 'c_puz_hc_leave', label: '先去船舱别处查看', endConversation: true },
    ],
  },
  dlg_puz_harb_photo: {
    id: 'dlg_puz_harb_photo',
    speaker: '泛黄旧合影残片',
    text: '油灯桌缝隙里露出四片被撕开的旧照片，背面隐约可见几笔用力划下的铅笔字迹。转正拼齐或许能看清那句未说完的话。',
    choices: [
      { id: 'c_puz_hp_open', label: '抚平折痕，旋转拼合合影', openPuzzleId: 'puz_harb_photo', endConversation: true },
      { id: 'c_puz_hp_leave', label: '先放回桌上', endConversation: true },
    ],
  },
  dlg_puz_harb_radio: {
    id: 'dlg_puz_harb_radio',
    speaker: '加密电报机',
    text: '驾驶室角落的旧电报机仍在断续接收信号，舱壁便条写明：“午夜竞选密电频点一零四，节拍三三转”。',
    choices: [
      { id: 'c_puz_hr_open', label: '微调频点与节拍，截获密电', openPuzzleId: 'puz_harb_radio', endConversation: true },
      { id: 'c_puz_hr_leave', label: '暂不调谐', endConversation: true },
    ],
  },
};
