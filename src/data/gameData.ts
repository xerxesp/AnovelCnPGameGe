export type FactionId = 'order' | 'economy' | 'doubt' | 'innovation';

export const FACTIONS: Record<FactionId, { name: string; desc: string }> = {
  order: { name: '秩序', desc: '倾向制度、程序与证据链完整' },
  economy: { name: '经济', desc: '擅长情报交易与资源调度' },
  doubt: { name: '质疑', desc: '拒绝轻信单一证词，追问矛盾' },
  innovation: { name: '创新', desc: '试图打破旧秩序与既定成见' },
};

export type ClueCategory = '物证' | '证词' | '主张' | '人物档案' | '政局材料';

export interface ClueDef {
  id: number;
  name: string;
  chapter: 0 | 1 | 2 | 3;
  category: ClueCategory;
  source: string;
  summary: string;
  price: number;
  /** Exact faction affinity scores used by the Truth Bond system */
  factionScores?: Partial<Record<FactionId, number>>;
  /** Indicates clues primarily circulating through the Clue Merchant */
  merchantOnly?: boolean;
}

export const CLUES: ClueDef[] = [
  { id: 0, name: '被破坏的院子', chapter: 0, category: '物证', source: '自家院落', summary: '院墙下的泥土有新鲜翻动痕迹，脚踏车显然被人蓄意搬动并动过手脚。', price: 3, factionScores: {} },
  { id: 1, name: '争吵', chapter: 0, category: '证词', source: '邻居', summary: '邻居承认与你发生过激烈口角，但辩称争吵发生时脚踏车还安稳停在院中。', price: 3, factionScores: {} },
  { id: 2, name: '碎掉的鸟蛋', chapter: 0, category: '物证', source: '院落地面', summary: '几枚碎裂的鸟蛋旁粘着你熟悉的蜡屑，屋檐上的乌鸦一直死死盯着你。', price: 3, factionScores: { innovation: 1 } },

  { id: 3, name: '联手罢工', chapter: 1, category: '主张', source: '地库成员', summary: '激进派提议联合码头与工厂工人发起罢工，以城市停摆迫使高层回应。', price: 4, factionScores: {} },
  { id: 4, name: '线下活动', chapter: 1, category: '主张', source: '地库成员', summary: '行动派主张走出地下室，在广场与街头开展公开集会以迅速吸纳新人。', price: 4, factionScores: { innovation: 1 } },
  { id: 5, name: '学术探讨会', chapter: 1, category: '主张', source: '地库成员', summary: '温和派希望以沙龙与学术研讨会形式包装无名者，借思想影响精英阶层。', price: 4, factionScores: { order: 1 } },
  { id: 6, name: '狂欢派对！', chapter: 1, category: '主张', source: '地库成员', summary: '散漫派只想借无名者之名举办秘密聚会，在喧嚣中掩盖真正的目的。', price: 4, factionScores: { doubt: 1 } },

  { id: 7, name: '看星盘', chapter: 1, category: '人物档案', source: '37岁职业占星师', summary: '占星师坚信高层长寿源自外星馈赠，每次聚会都执意以五百金兜售星盘。', price: 4, factionScores: {} },
  { id: 8, name: '情绪化', chapter: 1, category: '证词', source: '占星师 / 会议记录', summary: '会议记录中留有占星师情绪失控的激烈字句，对组织排斥其主张怀恨在心。', price: 4, factionScores: {} },
  { id: 9, name: '书记员', chapter: 1, category: '人物档案', source: '59岁候补法官', summary: '他总炫耀自己很快将从书记员晋升为正式法官，对体制晋升极为执着。', price: 4, factionScores: { order: 1 } },
  { id: 10, name: '录音机', chapter: 1, category: '物证', source: '候补法官 / 会议记录', summary: '候补法官在聚会时总偷偷摆弄一台便携录音机，录下了多段激进发言。', price: 5, factionScores: { order: 1 } },
  { id: 11, name: '蹲守地库', chapter: 1, category: '证词', source: '候补法官 / 会议记录', summary: '值班与出入记录显示，候补法官多次在非会议时间独自蹲守地库入口。', price: 5, factionScores: { order: 1 } },
  { id: 12, name: '公开地址', chapter: 1, category: '物证', source: '13岁游戏主播', summary: '为了给无名者招新涨粉，游戏主播竟将地库线下会面地址直接打在直播公屏上。', price: 5, factionScores: { innovation: 1 } },
  { id: 13, name: '不理解无名者', chapter: 1, category: '人物档案', source: '13岁游戏主播', summary: '少年主播把秘密结社当成一场热闹的线上游戏，完全缺乏保密与风险意识。', price: 4, factionScores: { innovation: 1 } },
  { id: 14, name: '器官移植', chapter: 1, category: '证词', source: '阴谋论博客主持人', summary: '博客主持人沉迷于揭露高层靠非法器官移植延寿的传闻，少与现实行动交集。', price: 4, factionScores: { doubt: 1 } },
  { id: 15, name: '缺席会议', chapter: 1, category: '证词', source: '哲学博士 / 会议记录', summary: '爆炸案前夕的关键筹备会上，42岁哲学博士反常地无故缺席。', price: 5, factionScores: { economy: 1 } },
  { id: 16, name: '研究课题', chapter: 1, category: '人物档案', source: '42岁失业哲学博士', summary: '失业多年的哲学博士正焦急等待一份足以改变命运的官方资助课题获批。', price: 4, factionScores: { economy: 1 } },
  { id: 17, name: '意外之财', chapter: 1, category: '物证', source: '哲学博士 / 账目痕迹', summary: '公园雕像爆炸案前一天，哲学博士原本拮据的账户突然多出一笔来历不明的巨款。', price: 5, factionScores: { economy: 1 } },
  { id: 18, name: '免费咖啡', chapter: 1, category: '人物档案', source: '牙医', summary: '牙医坦言自己加入地库聚会纯粹是为了每天蹭喝免费的现磨咖啡。', price: 3, factionScores: {} },
  { id: 19, name: '过节', chapter: 2, category: '证词', source: '好友 / 节日照片', summary: '旧照片背面与玩笑般的口吻都在暗示：你与好友之间存在未解心结，他曾戏言“也许最开始就是我举报了你”。', price: 5, factionScores: {} },

  { id: 20, name: '保守党领袖', chapter: 3, category: '政局材料', source: 'Anta 公开声明', summary: 'Anta 执掌保守党，是现任高层阵营中你母亲最针锋相对的政治死敌。', price: 4, factionScores: { order: 1 } },
  { id: 21, name: '首相竞选', chapter: 3, category: '政局材料', source: 'Anta 公开声明', summary: '首相大选进入白热化阶段，任何与竞争对手家族有关的丑闻都足以改写选情。', price: 5, factionScores: { order: 1 } },
  { id: 22, name: '言论攻击1', chapter: 3, category: '政局材料', source: 'Anta 声明节选', summary: 'Anta 公开影射创新党纵容极端青年团体在城市地下蓄谋破坏秩序。', price: 4, factionScores: { order: 1 } },
  { id: 23, name: '言论攻击2', chapter: 3, category: '政局材料', source: 'Anta 声明节选', summary: '在公园雕像事故发生数小时内，保守党媒体便精准抛出“无名者恐怖组织”定性。', price: 5, factionScores: { order: 1 } },
  { id: 24, name: '言论攻击3', chapter: 3, category: '政局材料', source: 'Anta 声明节选', summary: '保守党要求彻查你母亲与地库成员的私下联系，借机向选民展示强硬姿态。', price: 5, factionScores: { order: 1 } },
  { id: 25, name: '创新党领袖', chapter: 3, category: '政局材料', source: '电视采访', summary: '母亲作为创新党领袖，将政治声誉与秩序形象置于一切私人情感之上。', price: 4, factionScores: { innovation: 1 } },
  { id: 26, name: '恨铁不成钢', chapter: 3, category: '证词', source: '电视采访 / 旁证', summary: '母亲多次在私下斥责你混迹底层、不思进取，视无名者为必须根除的污点。', price: 5, factionScores: { innovation: 1 } },
  { id: 27, name: '采访', chapter: 3, category: '政局材料', source: '电视采访', summary: '镜头前她冷静宣称“法律会给出答案”，对警方迅速围剿地库未露丝毫意外。', price: 5, factionScores: { innovation: 1 } },
  { id: 28, name: '童年回忆', chapter: 3, category: '证词', source: '主角记忆', summary: '她从不记得你的生日与毕业典礼，却总能在关键时刻掌控你的去向。', price: 4, factionScores: { innovation: 1 } },
  { id: 29, name: '退租', chapter: 3, category: '物证', source: '工作室租约', summary: '前房东早在风波前便单方面终止租约，极力想将这批怪人彻底赶出大楼。', price: 4, factionScores: { economy: 1 } },
  { id: 30, name: '邪教组织', chapter: 3, category: '证词', source: '前房东记录', summary: '前房东看到星盘、秘密口号与古怪聚会后，深信无名者是个危险的邪教组织。', price: 5, factionScores: { economy: 1 } },
  { id: 31, name: '邋遢', chapter: 3, category: '证词', source: '保洁记录', summary: '保洁员抱怨地库堆满咖啡杯、废纸与奇怪器物，卫生投诉早已堆满物业桌面。', price: 4, factionScores: {} },
  { id: 32, name: '前成员', chapter: 2, category: '人物档案', source: '货船船长', summary: '船长曾是无名者早期成员，一眼便认出了你和好友，熟知地库规矩。', price: 4, factionScores: { doubt: 1 } },
  { id: 33, name: '胡闹', chapter: 2, category: '证词', source: '餐厅闲谈', summary: '船长笑着回忆当年每周轮流主持组织事务，结果只有他当了真，其余人都在胡闹。', price: 4, factionScores: { doubt: 1 } },
  { id: 34, name: '走私物', chapter: 2, category: '物证', source: '货舱账页', summary: '汽水箱下藏着违禁走私货物与隐秘账页，船长也暗中承认有人曾借船运送文件。', price: 5, factionScores: { doubt: 1 } },

  // === 线索商人专属流通线索（35..50，覆盖全部四大阵营与0分牌） ===
  { id: 35, name: '政见不一', chapter: 2, category: '证词', source: '线索商人 · 旧茶馆记录', summary: '两派在市政议题上的争执早已超出学术范畴，演化为彼此拆台的私怨。', price: 4, factionScores: { order: 1 }, merchantOnly: true },
  { id: 36, name: '合影', chapter: 2, category: '物证', source: '线索商人 · 暗房底片', summary: '一张被裁去边角的旧合影，几位后来反目的人曾肩并肩举着新鲜印刷的小册子。', price: 4, factionScores: { innovation: 1 }, merchantOnly: true },
  { id: 37, name: '爱而不得', chapter: 2, category: '证词', source: '线索商人 · 匿名情书', summary: '信纸上克制的字迹背后藏着长久的执念与怨怼，情感往往比政见更先越界。', price: 4, factionScores: { doubt: 1 }, merchantOnly: true },
  { id: 38, name: '《晚间和谐法案》', chapter: 3, category: '政局材料', source: '线索商人 · 内部印稿', summary: '法案以维护社区安宁为名收紧夜间集会权限，条文处处透露着程序至上的冷峻。', price: 5, factionScores: { order: 1 }, merchantOnly: true },
  { id: 39, name: '实现基础收入', chapter: 3, category: '政局材料', source: '线索商人 · 财政白皮书', summary: '白皮书试图以兜底津贴平息街头不满，背后的税收筹措却暗流汹涌。', price: 5, factionScores: { economy: 1 }, merchantOnly: true },
  { id: 40, name: '《冷战遗产继承公证处》', chapter: 2, category: '物证', source: '线索商人 · 封存卷宗', summary: '一座早该撤销的冷战档案公证处仍在悄悄转手旧时代的秘辛与债据。', price: 5, factionScores: { doubt: 1 }, merchantOnly: true },
  { id: 41, name: '《第二次人口普查》', chapter: 3, category: '政局材料', source: '线索商人 · 统计残卷', summary: '普查表里多出的数项异常指标，暗示执政者正重新规划整座城市的年龄结构。', price: 5, factionScores: { innovation: 1 }, merchantOnly: true },
  { id: 42, name: '破产', chapter: 1, category: '人物档案', source: '线索商人 · 债权清单', summary: '连续的投资溃败逼得当事人抵押了最后的体面，也让他更容易被暗箱交易撬动。', price: 4, factionScores: { economy: 1 }, merchantOnly: true },
  { id: 43, name: '全民饮酒', chapter: 2, category: '政局材料', source: '线索商人 · 酒税公报', summary: '鼓励合法饮酒的条例意外成了安抚焦虑与规训夜生活的新工具。', price: 4, factionScores: { order: 1 }, merchantOnly: true },
  { id: 44, name: '健康原因', chapter: 2, category: '证词', source: '线索商人 · 诊所摘录', summary: '所谓“因健康原因暂缓履职”，细看病历日期却恰好与关键表决夜重合。', price: 4, factionScores: { doubt: 1 }, merchantOnly: true },
  { id: 45, name: '老城区', chapter: 1, category: '物证', source: '线索商人 · 测绘草图', summary: '被拆迁图纸刻意绕开的老城区巷道，保留着地下印刷机与旧式信箱网络。', price: 4, factionScores: { innovation: 1 }, merchantOnly: true },
  { id: 46, name: '推行退休案', chapter: 3, category: '政局材料', source: '线索商人 · 提案副本', summary: '这份呼吁代际更替与资产再流动的提案，触动了整座长寿官僚体系的利益根基。', price: 5, factionScores: { economy: 1 }, merchantOnly: true },
  { id: 47, name: '自由市场', chapter: 3, category: '主张', source: '线索商人 · 商会纪要', summary: '商会断言只要解除一切管制，停滞的资源与技术就能重新找到出口。', price: 4, factionScores: { economy: 1 }, merchantOnly: true },
  { id: 48, name: '经验主义', chapter: 3, category: '主张', source: '线索商人 · 评议笔记', summary: '老派官僚坚持沿用几十年来的旧例，认为未经验证的革新只会招致失控。', price: 4, factionScores: { order: 1 }, merchantOnly: true },
  { id: 49, name: '亚文化', chapter: 1, category: '人物档案', source: '线索商人 · 地下期刊', summary: '在咖啡馆与阁楼间流传的地下刊物，正用怪诞隐喻解构官方的宏大叙事。', price: 4, factionScores: { innovation: 1 }, merchantOnly: true },
  { id: 50, name: '《园丁协议》', chapter: 2, category: '政局材料', source: '线索商人 · 残缺译稿', summary: '这份只留下零星段落的旧协议语焉不详，暂时看不出它究竟偏向哪一方阵营。', price: 3, factionScores: {}, merchantOnly: true },
];

export const CLUE_MAP: Record<number, ClueDef> = Object.fromEntries(CLUES.map((c) => [c.id, c]));

export interface SpotDef {
  id: string;
  label: string;
  text: string;
  speaker?: string;
  npc?: string;
  rewardTruth?: number;
  rewardClues?: number[];
  special?: 'puzzle' | 'advance-truth3' | 'tv-news' | 'finish-check' | 'ride-bike';
  pos: { left: number; top: number };
}

export interface SceneDef {
  name: string;
  artKey: string;
  intro: string[];
  spots: SpotDef[];
}

export const CHAPTER_TITLES = [
  '谁动了我的脚踏车？',
  '无名者的发展',
  '谁是内鬼',
  '谁举报了无名者？',
] as const;

export const CHAPTER_SUBTITLES = [
  '第一卷 · 院落疑云',
  '第二卷 · 地库激辩',
  '第三卷 · 雾海暗潮',
  '第四卷 · 政局收网',
] as const;

export const STORIES: SceneDef[][] = [
  // Chapter 0
  [
    {
      name: '院子',
      artKey: 'yard',
      intro: [
        '你正站在院子里，伸了个懒腰，顺便活动了一下筋骨。这时，手机铃声响起，你掏出手机，看到屏幕上显示好友在给你打电话。',
        '好友的声音从听筒里传来，像隔着一道没有装玻璃的窗。',
        '你抱怨了一句，准备去检查院子、看看那辆脚踏车，再动身前往无名者地库。',
      ],
      spots: [
        {
          id: '0-0-friend',
          label: '接听好友电话',
          speaker: '好友',
          npc: '好友',
          text: '“你今天也要去地库？路上小心，你的车最近总有点不对劲。”',
          pos: { left: 16, top: 26 },
        },
        {
          id: '0-0-gate',
          label: '查看院门',
          speaker: '旁白',
          text: '院门被什么东西蹭出一道灰白印子。你记在心里，决定先骑车出门。',
          pos: { left: 44, top: 20 },
        },
        {
          id: '0-0-bike',
          label: '骑上脚踏车出发',
          speaker: '旁白',
          text: '你跨上车。链条发出一声短促的干响——刚拐出马路，车子便猛地失控！',
          special: 'ride-bike',
          pos: { left: 72, top: 34 },
        },
      ],
    },
    {
      name: '马路',
      artKey: 'road-bike',
      intro: ['你揉了揉摔疼的屁股，一瘸一拐地走回倒在路边的脚踏车旁。'],
      spots: [
        {
          id: '0-1-bike',
          label: '检查脚踏车',
          speaker: '旁白',
          text: '后胎瘪了，刹车失灵，链条脱落，车把也松了。四处同时出问题，绝不像意外。你在档案本上立下第一份待查真相。',
          rewardTruth: 0,
          pos: { left: 46, top: 36 },
        },
      ],
    },
    {
      name: '院子（勘查）',
      artKey: 'yard',
      intro: ['车子倒在路边，车铃不见了。你沿着凌乱的车轮印退回院子，准备彻查是谁动了手脚。'],
      spots: [
        {
          id: '0-2-yard',
          label: '检查院墙泥土',
          speaker: '旁白',
          text: '院墙下的泥土被翻过，印着杂乱的拖拽痕，像有人趁夜搬动过你的脚踏车。',
          rewardClues: [0],
          pos: { left: 18, top: 30 },
        },
        {
          id: '0-2-neighbor',
          label: '和邻居对话',
          speaker: '邻居',
          npc: '邻居',
          text: '邻居承认昨天和你大吵过一架，但梗着脖子说争吵时脚踏车还好端端停在院里。',
          rewardClues: [1],
          pos: { left: 48, top: 24 },
        },
        {
          id: '0-2-egg',
          label: '检查地上的奇怪东西',
          speaker: '旁白',
          text: '碎掉的鸟蛋沾着你熟悉的蜡屑；屋檐上一只乌鸦歪着头，正死死盯着你。',
          rewardClues: [2],
          pos: { left: 74, top: 38 },
        },
      ],
    },
  ],

  // Chapter 1
  [
    {
      name: '无名者地库',
      artKey: 'cellar',
      intro: [
        '等你到场的时候，各成员正针对无名者的发展问题展开激烈争论，你们想要号召更多人加入无名者。',
        '他们的声音在地库低矮的天花板下互相撞击；罢工、街头活动、学术研讨与派对狂欢几种主张互不相让。',
      ],
      spots: [
        {
          id: '1-0-members',
          label: '与成员交谈',
          speaker: '地库成员',
          text: '“我们不想让体制替所有人决定该怎样生活——但到底该罢工、上街、办研讨会，还是继续办派对？”',
          rewardClues: [3, 4, 5, 6],
          pos: { left: 12, top: 18 },
        },
        {
          id: '1-0-astro',
          label: '37岁职业占星师',
          speaker: '37岁职业占星师',
          npc: '37岁职业占星师',
          text: '他坚信高层长寿是外星人赐予的。每次见面都问你要不要看星盘，收费五百，遭拒后情绪明显激动。',
          rewardClues: [7, 8],
          pos: { left: 36, top: 16 },
        },
        {
          id: '1-0-judge',
          label: '59岁候补法官',
          speaker: '59岁候补法官',
          npc: '59岁候补法官',
          text: '这位老书记员炫耀自己很快会晋升为法官，指尖却在桌下偷偷摆弄着一台录音机。',
          rewardClues: [9, 10, 11],
          pos: { left: 60, top: 16 },
        },
        {
          id: '1-0-streamer',
          label: '13岁游戏主播',
          speaker: '13岁游戏主播',
          npc: '13岁游戏主播',
          text: '他兴奋地晃着手机，把无名者线下会面地址直接打在直播间公屏里“招新”。',
          rewardClues: [12, 13],
          pos: { left: 82, top: 20 },
        },
        {
          id: '1-0-blogger',
          label: '阴谋论博客主持人',
          speaker: '阴谋论博客主持人',
          npc: '阴谋论博客主持人',
          text: '他压低嗓音，坚称城市高层都在靠地下器官移植续命，对现实路线毫无兴趣。',
          rewardClues: [14],
          pos: { left: 14, top: 48 },
        },
        {
          id: '1-0-friend',
          label: '好友',
          speaker: '好友',
          npc: '好友',
          text: '“也许最开始就是我举报了你呢？”他靠在柱子边，把这句话说得像个过火的玩笑。',
          rewardClues: [19],
          pos: { left: 36, top: 48 },
        },
        {
          id: '1-0-phd',
          label: '42岁失业哲学博士',
          speaker: '42岁失业哲学博士',
          npc: '42岁失业哲学博士',
          text: '他在焦虑地等待一个官方研究课题获批；你偶然瞥见他账户进账通知，竟有一笔意外之财。',
          rewardClues: [15, 16, 17],
          pos: { left: 58, top: 48 },
        },
        {
          id: '1-0-dentist',
          label: '牙医',
          speaker: '牙医',
          npc: '牙医',
          text: '他端着纸杯耸耸肩，说自己来无名者地库只因为每天都能喝到免费咖啡。',
          rewardClues: [18],
          pos: { left: 80, top: 48 },
        },
        {
          id: '1-0-tv',
          label: '电视新闻',
          speaker: '母亲',
          npc: '母亲',
          text: '电视机上正播放你母亲在公园的演说，成员们笑着调侃她从不记得你的生日。',
          special: 'tv-news',
          pos: { left: 46, top: 72 },
        },
      ],
    },
    {
      name: '公园',
      artKey: 'park',
      intro: [
        '母亲正在公园发表演说。广场雕像忽然剧烈爆裂，人群尖叫四散。',
        '有人受伤，广播却抢先宣布这是“地下极端组织所为”。你们赶回地库时，警笛已经包围了出口。',
      ],
      spots: [
        {
          id: '1-1-statue',
          label: '检查雕像残片',
          speaker: '旁白',
          text: '裂口里看不到粗糙炸药的痕迹，只有老化的空腔和一枚新鲜拧紧的固定螺栓。',
          pos: { left: 28, top: 34 },
        },
        {
          id: '1-1-back',
          label: '撤回地库通道',
          speaker: '好友',
          npc: '好友',
          text: '警察正在楼梯口逐层搜查。好友一把拉住你，将你推向墙角一截通往下水道的铁管。',
          pos: { left: 64, top: 34 },
        },
      ],
    },
    {
      name: '下水道',
      artKey: 'sewer',
      intro: ['好友先一步钻进湿冷的管道。你听见身后地库的金属门被重重撞开。'],
      spots: [
        {
          id: '1-2-valve',
          label: '打开检修闸（机关）',
          speaker: '旁白',
          text: '锈迹斑斑的检修闸上刻着三枚磨损符号，墙边留有老维修工的顺序记号：水滴、齿轮、月亮。',
          special: 'puzzle',
          pos: { left: 32, top: 38 },
        },
        {
          id: '1-2-escape',
          label: '强行翻越排水口',
          speaker: '旁白',
          text: '你们在咸涩的海风里爬出下水道，身后的警笛声渐渐被雾气吞没。',
          special: 'advance-truth3',
          pos: { left: 66, top: 38 },
        },
      ],
    },
  ],

  // Chapter 2
  [
    {
      name: '海边',
      artKey: 'coast',
      intro: [
        '沉沉夜色压在海面上。你和好友终于顺着堤岸走到水边。',
        '一艘老旧货船正停泊在岸外，船长拎着风灯朝你们挥手。',
      ],
      spots: [
        {
          id: '2-0-board',
          label: '登上货船',
          speaker: '船长',
          npc: '船长',
          text: '船长曾是无名者的早期成员。他一眼认出你，也认出了身旁的好友，示意你们快进船舱避风。',
          rewardClues: [32],
          pos: { left: 48, top: 36 },
        },
      ],
    },
    {
      name: '船舱',
      artKey: 'cabin',
      intro: [
        '昏黄的船舱里，好友摊开抢救出来的几页会议记录。警方来得太快了——地库里一定有人告密。',
        '你们开始逐一核对每个成员的行动、账目与说辞，第三份核心真相就此展开。',
      ],
      spots: [
        {
          id: '2-1-minutes',
          label: '核对会议记录',
          speaker: '好友',
          npc: '好友',
          text: '泛黄的记录里藏着占星师的失控留言、候补法官的录音与蹲守、主播的公开地址，以及哲学博士的缺席与巨款。',
          rewardClues: [8, 10, 11, 12, 15, 17],
          pos: { left: 28, top: 34 },
        },
        {
          id: '2-1-photo',
          label: '查看节日照片',
          speaker: '好友',
          npc: '好友',
          text: '照片背面用铅笔写着一行刺眼的字：“也许最开始就是好友举报了你”。',
          rewardClues: [19],
          pos: { left: 64, top: 34 },
        },
      ],
    },
    {
      name: '餐厅',
      artKey: 'dining',
      intro: ['逃亡一夜，你饿得发晕。船长和水手端出热汤与烈酒，招呼你们一起坐下。'],
      spots: [
        {
          id: '2-2-drink',
          label: '和船员喝一杯',
          speaker: '船长',
          npc: '船长',
          text: '船员好奇地问你和船长的渊源。船长笑着说当年每周轮流主持组织，大家都在胡闹，只有他一个人当了真。',
          rewardClues: [33],
          pos: { left: 48, top: 36 },
        },
      ],
    },
    {
      name: '甲板',
      artKey: 'deck',
      intro: ['酒意混着海浪涌上来。你扶着栏杆走到甲板边，海风刮得头脑发清醒。'],
      spots: [
        {
          id: '2-3-rail',
          label: '查看船舷夹缝',
          speaker: '旁白',
          text: '一张抄有旧成员姓名的名单被海水打湿，边角盖着模糊的货运印章。',
          pos: { left: 48, top: 34 },
        },
      ],
    },
    {
      name: '货舱',
      artKey: 'cargo',
      intro: ['你下到货舱想找瓶清水，掀开一只汽水木箱，底下却码着整排违禁货物。'],
      spots: [
        {
          id: '2-4-crate',
          label: '检查走私货箱',
          speaker: '旁白',
          text: '船长早已靠走私谋生。箱底夹层的账页证明他退出无名者已久，却记录着数次秘密夹带文件的航次。',
          rewardClues: [34],
          pos: { left: 48, top: 36 },
        },
      ],
    },
  ],

  // Chapter 3
  [
    {
      name: '船舱（终局核查）',
      artKey: 'cabin',
      intro: [
        '清晨，你在摇晃的船舱里醒来。好友递来一杯冒着热气的茶。',
        '“即便内部有缺口，真正把无名者定性成恐怖组织并动用警力围剿的，一定是外界某股力量。”第四份真相浮出水面。',
      ],
      spots: [
        {
          id: '3-0-anta',
          label: '阅读 Anta 的公开声明',
          speaker: 'Anta',
          npc: 'Anta',
          text: 'Anta 是保守党领袖，也是母亲首相竞选路上最大的政敌。爆炸案后他连发三轮攻势，将无名者直接钉死为极端组织。',
          rewardClues: [20, 21, 22, 23, 24],
          pos: { left: 16, top: 28 },
        },
        {
          id: '3-0-mother',
          label: '观看母亲的电视采访',
          speaker: '母亲',
          npc: '母亲',
          text: '创新党领袖在镜头前冷静表态“法律会给出答案”。你想起她恨铁不成钢的眼神，以及从未记住过的毕业典礼。',
          rewardClues: [25, 26, 27, 28],
          pos: { left: 42, top: 26 },
        },
        {
          id: '3-0-landlord',
          label: '翻阅租约与保洁材料',
          speaker: '前房东',
          npc: '前房东',
          text: '工作室退租通知与保洁投诉单显示，前房东受够了邋遢的地库，早已将无名者当成邪教组织上报驱逐。',
          rewardClues: [29, 30, 31],
          pos: { left: 68, top: 28 },
        },
        {
          id: '3-0-friend',
          label: '与好友摊牌谈过节',
          speaker: '好友',
          npc: '好友',
          text: '旧照片与那句半真半假的玩笑横在你们之间——你无法彻底排除眼前人的嫌疑。',
          rewardClues: [19],
          pos: { left: 42, top: 56 },
        },
      ],
    },
    {
      name: '甲板（雾海告别）',
      artKey: 'deck',
      intro: [
        '船长邀请你来到甲板。清晨的雾气把港口灯塔晕成一团淡白，告别的话被海风吹得很轻。',
        '所有证词与物证都已铺开。打开真相图谱，完成全部四份真相并维护它们之间的关联，即可封存你的雾钟档案。',
      ],
      spots: [
        {
          id: '3-1-captain',
          label: '与船长告别',
          speaker: '船长',
          npc: '船长',
          text: '船长坦承自己退出组织后开始走私。他没有亲手举报你，但知道有人曾借他的货船往返传递过密件。',
          rewardClues: [34],
          pos: { left: 32, top: 36 },
        },
        {
          id: '3-1-finish',
          label: '核验全部真相并封存档案',
          speaker: '旁白',
          text: '所有材料已经齐备。请打开「真相图谱」，在画布中核验四份真相并维护彼此之间的联动关系，最终封存案卷。',
          special: 'finish-check',
          pos: { left: 64, top: 36 },
        },
      ],
    },
  ],
];

// =====================================================================
// ROOTTREES-STYLE TRUTH TREE DEDUCTION MODEL
// =====================================================================

export type CoreTruthId = 'TRUTH_0' | 'TRUTH_1' | 'TRUTH_2' | 'TRUTH_3';
export type SubTruthId = 'SUB_0_SHADOW' | 'SUB_2_CHANNEL' | 'SUB_3_MOTIVE';
export type ExtendedTruthId = 'EXT_STATUE' | 'EXT_FOGBELL';
export type TruthId = CoreTruthId | SubTruthId | ExtendedTruthId;
export type TruthKind = 'core' | 'sub' | 'extended';

export const CORE_TRUTH_IDS: CoreTruthId[] = ['TRUTH_0', 'TRUTH_1', 'TRUTH_2', 'TRUTH_3'];

export interface TruthTargetOption {
  id: string;
  label: string;
  roleTag: string;
  emblem: 'neighbor' | 'crow' | 'friend' | 'strike' | 'street' | 'academic' | 'party' | 'judge' | 'streamer' | 'phd' | 'astro' | 'none' | 'anta' | 'mother' | 'landlord' | 'captain';
  verdictTitle: string;
  verdictNote: string;
  factionShift: FactionId;
  /** At least 1 clue from requiredAny must be placed */
  requiredAny: number[];
  /** All placed clues must be inside validPool (or at least 2 validPool hits) */
  validPool: number[];
  /** Helpful clue hint when validation fails */
  hint: string;
}

export interface TruthNodeDef {
  id: TruthId;
  kind: TruthKind;
  chapter: 0 | 1 | 2 | 3;
  caseCode: string;
  title: string;
  subtitle: string;
  slotLabels: [string, string, string];
  position: { x: number; y: number };
  parentTruthId?: CoreTruthId;
  spawnBadge?: string;
  spawnConditionDesc?: string;
  targets: TruthTargetOption[];
}

export const TRUTH_NODES: TruthNodeDef[] = [
  {
    id: 'TRUTH_0',
    kind: 'core',
    chapter: 0,
    caseCode: '案卷 01',
    title: '谁动了我的脚踏车？',
    subtitle: '起始疑案 · 院落勘查',
    slotLabels: ['核心物证', '动机 / 佐证线索', '补充交叉线索（可触发扩展）'],
    position: { x: 80, y: 80 },
    targets: [
      {
        id: 't0_neighbor',
        label: '邻居',
        roleTag: '院落毗邻者',
        emblem: 'neighbor',
        verdictTitle: '邻里宿怨：蓄意报复',
        verdictNote: '激烈口角与夜间潜入院墙翻土的痕迹彼此吻合，邻居借破坏脚踏车泄愤。',
        factionShift: 'order',
        requiredAny: [1],
        validPool: [0, 1, 2],
        hint: '指控「邻居」需要结合口角证词（争吵）与现场侵入物证（被破坏的院子）。',
      },
      {
        id: 't0_crow',
        label: '乌鸦',
        roleTag: '屋檐飞禽',
        emblem: 'crow',
        verdictTitle: '荒诞意外：飞禽衔怨',
        verdictNote: '沾满蜡屑的碎鸟蛋与紧盯不放的乌鸦说明，或许只是一场因窝巢损毁引发的荒唐报复。',
        factionShift: 'doubt',
        requiredAny: [2],
        validPool: [0, 1, 2],
        hint: '认定是「乌鸦」作祟，必须纳入现场发现的「碎掉的鸟蛋」与另一项院落痕迹。',
      },
      {
        id: 't0_friend',
        label: '好友',
        roleTag: '反常提醒者',
        emblem: 'friend',
        verdictTitle: '暗中阻拦：好友的试探',
        verdictNote: '好友清晨反常地提醒“车不对劲”，结合院墙翻动与蜡屑痕迹，他或许早有隐情想拖住你的脚步。',
        factionShift: 'doubt',
        requiredAny: [0],
        validPool: [0, 2, 19],
        hint: '怀疑「好友」动过手脚，需要「被破坏的院子」并搭配「碎掉的鸟蛋」或后续的「过节」。',
      },
    ],
  },
  {
    id: 'TRUTH_1',
    kind: 'core',
    chapter: 1,
    caseCode: '案卷 02',
    title: '无名者的发展',
    subtitle: '组织分歧 · 路线抉择',
    slotLabels: ['核心路线主张', '成员响应 / 现实佐证', '补充交叉线索（可触发扩展）'],
    position: { x: 700, y: 80 },
    targets: [
      {
        id: 't1_strike',
        label: '工潮罢工路线',
        roleTag: '激进对抗派',
        emblem: 'strike',
        verdictTitle: '联手罢工：正面施压体制',
        verdictNote: '无名者决定以罢工冲击城市运转，却也瞬间触动体制内盯梢者的警铃。',
        factionShift: 'innovation',
        requiredAny: [3],
        validPool: [3, 9, 10, 11, 14, 18, 19],
        hint: '确立「工潮罢工路线」须放入核心主张「联手罢工」，并辅以地库成员动向线索（如录音机、蹲守地库、书记员等）。',
      },
      {
        id: 't1_street',
        label: '街头动员路线',
        roleTag: '公开扩员派',
        emblem: 'street',
        verdictTitle: '线下活动：公开招新造势',
        verdictNote: '主张走出地库扩大声势，直接令聚会地点暴露在直播与公众视野之下。',
        factionShift: 'innovation',
        requiredAny: [4],
        validPool: [4, 7, 8, 12, 13, 18, 19],
        hint: '确立「街头动员路线」须放入「线下活动」，并搭配相关成员表现（如公开地址、不理解无名者、情绪化等）。',
      },
      {
        id: 't1_academic',
        label: '学术思辨路线',
        roleTag: '温和渗透派',
        emblem: 'academic',
        verdictTitle: '学术探讨会：借课题影响高层',
        verdictNote: '组织试图通过研讨会与理论课题博取话语权，却让逐利者嗅到了交易空间。',
        factionShift: 'order',
        requiredAny: [5],
        validPool: [5, 14, 15, 16, 17, 9, 10],
        hint: '确立「学术思辨路线」须放入「学术探讨会」，并辅以课题或思辨人物线索（如研究课题、缺席会议、器官移植等）。',
      },
      {
        id: 't1_party',
        label: '地下狂欢路线',
        roleTag: '松散隐匿派',
        emblem: 'party',
        verdictTitle: '狂欢派对：以喧嚣掩护内核',
        verdictNote: '以松散聚会消解严肃对抗，外人却越发将其视作失控的怪异团体。',
        factionShift: 'economy',
        requiredAny: [6],
        validPool: [6, 7, 8, 13, 18, 19, 31],
        hint: '确立「地下狂欢路线」须放入「狂欢派对！」，并搭配成员散漫动机的线索（如免费咖啡、看星盘、不理解无名者等）。',
      },
    ],
  },
  {
    id: 'TRUTH_2',
    kind: 'core',
    chapter: 2,
    caseCode: '案卷 03',
    title: '谁是内鬼',
    subtitle: '内部泄密 · 嫌疑筛查',
    slotLabels: ['关键行为物证', '动机 / 异常证词', '补充交叉线索（可触发扩展）'],
    position: { x: 700, y: 760 },
    targets: [
      {
        id: 't2_judge',
        label: '59岁候补法官',
        roleTag: '体制潜伏者',
        emblem: 'judge',
        verdictTitle: '司法暗桩：秘密录音取证',
        verdictNote: '渴望转正的老书记员长期蹲守地库并偷录发言，以立功筹码换取法官席位。',
        factionShift: 'order',
        requiredAny: [10, 11],
        validPool: [9, 10, 11, 3],
        hint: '指控「59岁候补法官」需要其取证物证（录音机、蹲守地库）与身份动机（书记员）。',
      },
      {
        id: 't2_streamer',
        label: '13岁游戏主播',
        roleTag: '无心泄密者',
        emblem: 'streamer',
        verdictTitle: '直播穿帮：坐标公之于众',
        verdictNote: '毫无保密观念的少年把地库地址直接挂上公屏，让警方不费吹灰之力锁定入口。',
        factionShift: 'doubt',
        requiredAny: [12],
        validPool: [12, 13, 4],
        hint: '指控「13岁游戏主播」必须提供「公开地址」，并搭配「不理解无名者」或「线下活动」。',
      },
      {
        id: 't2_phd',
        label: '42岁失业哲学博士',
        roleTag: '利益出卖者',
        emblem: 'phd',
        verdictTitle: '利益交易：巨款换取名册',
        verdictNote: '急需课题获批的博士在爆炸案前反常缺席并收下巨款，用组织情报换取前途。',
        factionShift: 'economy',
        requiredAny: [17, 15],
        validPool: [15, 16, 17, 5],
        hint: '指控「42岁失业哲学博士」需结合「意外之财」「缺席会议」「研究课题」中的至少两项。',
      },
      {
        id: 't2_astro',
        label: '37岁职业占星师',
        roleTag: '失控泄愤者',
        emblem: 'astro',
        verdictTitle: '情绪反噬：怀恨告密',
        verdictNote: '兜售星盘屡遭冷遇后，情绪剧烈波动的占星师在会议记录留下怨怼并选择报复。',
        factionShift: 'doubt',
        requiredAny: [8],
        validPool: [7, 8, 6],
        hint: '指控「37岁职业占星师」须搭配「情绪化」与「看星盘」（或相关聚会线索）。',
      },
      {
        id: 't2_friend',
        label: '好友',
        roleTag: '枕边阴影',
        emblem: 'friend',
        verdictTitle: '挚友倒戈：早有二心',
        verdictNote: '照片背后的诡异批注与过节玩笑并非空穴来风，最了解你行程的人早已暗通外界。',
        factionShift: 'doubt',
        requiredAny: [19],
        validPool: [19, 0, 15, 32, 33],
        hint: '指控「好友」须以「过节」为核心，并佐以「被破坏的院子」「前成员」「胡闹」等关联痕迹。',
      },
      {
        id: 't2_none',
        label: '并无刻意内鬼',
        roleTag: '一盘散沙假说',
        emblem: 'none',
        verdictTitle: '乌合之众：危机源于外部',
        verdictNote: '地库里充斥着蹭咖啡的牙医与怪诞空想者，真正引爆危机的并非内部蓄意背叛。',
        factionShift: 'innovation',
        requiredAny: [18, 14, 33],
        validPool: [14, 18, 32, 33, 34, 13],
        hint: '若排除刻意内鬼，请提供体现组织散漫的线索（如免费咖啡、器官移植、胡闹、不理解无名者）。',
      },
    ],
  },
  {
    id: 'TRUTH_3',
    kind: 'core',
    chapter: 3,
    caseCode: '案卷 04',
    title: '谁举报了无名者？',
    subtitle: '外部收网 · 幕后推手',
    slotLabels: ['核心指控物证', '动机 / 政治背景', '补充交叉线索（可触发扩展）'],
    position: { x: 1320, y: 760 },
    targets: [
      {
        id: 't3_anta',
        label: 'Anta（保守党领袖）',
        roleTag: '首相竞选政敌',
        emblem: 'anta',
        verdictTitle: '政敌构陷：借案击溃选情',
        verdictNote: 'Anta 趁首相竞选白热化，将无名者迅速包装为恐怖组织，借围剿重创你母亲的政治声望。',
        factionShift: 'order',
        requiredAny: [20, 21, 23],
        validPool: [20, 21, 22, 23, 24, 10, 17],
        hint: '指控「Anta」需要至少两项保守党政局材料（如保守党领袖、首相竞选、言论攻击1/2/3）。',
      },
      {
        id: 't3_mother',
        label: '母亲（创新党领袖）',
        roleTag: '冷酷掌权者',
        emblem: 'mother',
        verdictTitle: '铁腕切割：大义灭亲式清剿',
        verdictNote: '为了在大选前彻底清除失控的家庭污点，母亲默许甚至主导了对无名者的雷霆收网。',
        factionShift: 'innovation',
        requiredAny: [25, 27],
        validPool: [25, 26, 27, 28, 10, 11],
        hint: '指控「母亲」需要结合「创新党领袖 / 采访」以及「恨铁不成钢 / 童年回忆」。',
      },
      {
        id: 't3_landlord',
        label: '前房东',
        roleTag: '地库业主',
        emblem: 'landlord',
        verdictTitle: '世俗恐慌：将地库当作邪教举报',
        verdictNote: '邋遢的地下室、古怪的星盘与频繁喧闹令前房东深信撞上了邪教，退租未果便直接报警。',
        factionShift: 'economy',
        requiredAny: [29, 30],
        validPool: [29, 30, 31, 12, 7],
        hint: '指控「前房东」需要提供租约与物业线索（退租、邪教组织、邋遢）中的至少两项。',
      },
      {
        id: 't3_captain',
        label: '货船船长',
        roleTag: '走私旧部',
        emblem: 'captain',
        verdictTitle: '走私掩护：出卖旧组织自保',
        verdictNote: '早已改行走私的前成员对散漫旧部心灰意冷，借运送密件与抛出无名者转移执法视线。',
        factionShift: 'economy',
        requiredAny: [34],
        validPool: [32, 33, 34, 19],
        hint: '指控「货船船长」必须提供「走私物」，并结合「前成员」或「胡闹」。',
      },
      {
        id: 't3_friend',
        label: '好友',
        roleTag: '全程随行者',
        emblem: 'friend',
        verdictTitle: '终极背叛：近在咫尺的告密者',
        verdictNote: '从清晨的脚踏车到逃亡船舱，他始终掌握你的动向——那句“也许最开始就是我举报了你”竟是真话。',
        factionShift: 'doubt',
        requiredAny: [19],
        validPool: [19, 0, 29, 30, 32, 34],
        hint: '指控「好友」为幕后举报者，必须放入「过节」并搭配可衔接的物证（如被破坏的院子、走私物、退租等）。',
      },
    ],
  },

  // =====================================================================
  // SUB-TRUTHS (子真相：由核验通过后的「补充交叉线索」派生的原案深度附卷)
  // =====================================================================
  {
    id: 'SUB_0_SHADOW',
    kind: 'sub',
    parentTruthId: 'TRUTH_0',
    spawnBadge: '子真相 · 01-A',
    spawnConditionDesc: '案卷 01 核验后，在补充交叉线索填入「碎掉的鸟蛋 / 过节 / 蹲守地库 / 缺席会议」等暗线触发',
    chapter: 0,
    caseCode: '附卷 01-A',
    title: '院落黑影的真实目的',
    subtitle: '深度附卷 · 幕后意图',
    slotLabels: ['现场隐蔽痕迹', '动机交叉证词', '补充佐证（选填）'],
    position: { x: 92, y: 760 },
    targets: [
      {
        id: 's0_delay',
        label: '拖延入场：刻意阻你赴会',
        roleTag: '时间差阴谋',
        emblem: 'friend',
        verdictTitle: '时间差封锁：不让你赶上地库争论',
        verdictNote: '破坏脚踏车并非单纯泄愤，而是为了让你迟到、错过地库表决与异常动向。',
        factionShift: 'doubt',
        requiredAny: [0, 19, 11, 15],
        validPool: [0, 1, 2, 11, 15, 19],
        hint: '确立「拖延入场」需放入「被破坏的院子 / 过节 / 蹲守地库 / 缺席会议」中的至少两条证据。',
      },
      {
        id: 's0_warn',
        label: '暗中示警：借毁车劝退',
        roleTag: '隐晦保护',
        emblem: 'crow',
        verdictTitle: '逆向示警：有人早知地库将遭围剿',
        verdictNote: '清晨电话提醒与留下的蜡屑鸟蛋，像是某位知情者用蹩脚手段阻止你踏入风暴中心。',
        factionShift: 'innovation',
        requiredAny: [2, 19],
        validPool: [0, 2, 19, 32],
        hint: '确立「暗中示警」需结合「碎掉的鸟蛋」或「过节」并搭配另一条院落或旧成员线索。',
      },
      {
        id: 's0_petty',
        label: '纯粹泄愤：与地库无关',
        roleTag: '偶然冲突',
        emblem: 'neighbor',
        verdictTitle: '琐碎怨怼：一场恰好撞上大案的小插曲',
        verdictNote: '口角与翻土纯属邻里或飞禽引发的偶发破坏，却在巧合下改写了你的夜行轨迹。',
        factionShift: 'order',
        requiredAny: [1, 2],
        validPool: [0, 1, 2],
        hint: '确立「纯粹泄愤」需放入院落三条线索（被破坏的院子、争吵、碎掉的鸟蛋）中的至少两条。',
      },
    ],
  },
  {
    id: 'SUB_2_CHANNEL',
    kind: 'sub',
    parentTruthId: 'TRUTH_2',
    spawnBadge: '子真相 · 03-A',
    spawnConditionDesc: '案卷 03 核验后，在补充交叉线索填入「录音机 / 公开地址 / 意外之财 / 走私物」等传递线索触发',
    chapter: 2,
    caseCode: '附卷 03-A',
    title: '泄密情报的传递渠道',
    subtitle: '深度附卷 · 情报流向',
    slotLabels: ['情报载体物证', '接头 / 经手线索', '补充佐证（选填）'],
    position: { x: 712, y: 1440 },
    targets: [
      {
        id: 's2_tape',
        label: '磁带暗渡：直通检方专线',
        roleTag: '司法通道',
        emblem: 'judge',
        verdictTitle: '实名递交：录音磁带直达高层案头',
        verdictNote: '便携录音机与午夜蹲守记录证明，地库激进言论被完整剪辑后送进了检察系统。',
        factionShift: 'order',
        requiredAny: [10, 11],
        validPool: [9, 10, 11, 23, 27],
        hint: '确立「磁带暗渡」需结合「录音机 / 蹲守地库」以及「书记员 / 言论攻击2 / 采访」中的至少两条。',
      },
      {
        id: 's2_money',
        label: '秘密账户：政党基金买断',
        roleTag: '金钱交易',
        emblem: 'phd',
        verdictTitle: '资本买断：课题经费掩盖情报封口费',
        verdictNote: '爆炸案前一日入账的意外之财，正是通过研究课题名目洗白的情报交易款。',
        factionShift: 'economy',
        requiredAny: [17, 16],
        validPool: [15, 16, 17, 20, 21],
        hint: '确立「秘密账户」需结合「意外之财 / 研究课题」并搭配缺席会议或选战线索。',
      },
      {
        id: 's2_stream',
        label: '公屏外泄：直播录像被截获',
        roleTag: '公开暴露',
        emblem: 'streamer',
        verdictTitle: '数字裸奔：公屏坐标直接暴露地库',
        verdictNote: '少年主播公开地址的直播切片在社区疯传，迅速引来物业与警方的双线锁定。',
        factionShift: 'doubt',
        requiredAny: [12],
        validPool: [4, 12, 13, 29, 30],
        hint: '确立「公屏外泄」必须放入「公开地址」，并搭配「不理解无名者 / 线下活动 / 邪教组织」。',
      },
      {
        id: 's2_cargo',
        label: '货船夹带：借雾海走私转运',
        roleTag: '海港暗渠',
        emblem: 'captain',
        verdictTitle: '雾海渡纸：汽水箱底层的密件航线',
        verdictNote: '走私账页证实，有人借旧成员的货船将地库名单与文件悄悄运往港外中间人手中。',
        factionShift: 'economy',
        requiredAny: [34],
        validPool: [19, 32, 33, 34],
        hint: '确立「货船夹带」必须放入「走私物」，并搭配「前成员 / 过节 / 胡闹」。',
      },
    ],
  },
  {
    id: 'SUB_3_MOTIVE',
    kind: 'sub',
    parentTruthId: 'TRUTH_3',
    spawnBadge: '子真相 · 04-A',
    spawnConditionDesc: '案卷 04 核验后，在补充交叉线索填入「首相竞选 / 恨铁不成钢 / 邪教组织 / 走私物」等动机线索触发',
    chapter: 3,
    caseCode: '附卷 04-A',
    title: '围剿令背后的真实筹码',
    subtitle: '深度附卷 · 政治算计',
    slotLabels: ['核心筹码材料', '深层利害佐证', '补充佐证（选填）'],
    position: { x: 1332, y: 1440 },
    targets: [
      {
        id: 's3_election',
        label: '选战绝杀：借恐怖定性翻转民调',
        roleTag: '保守党议程',
        emblem: 'anta',
        verdictTitle: '舆论定罪：数小时内完成的政治收割',
        verdictNote: '在首相竞选冲刺期抛出“无名者恐怖组织”定性，一举将治安焦虑转化为选票筹码。',
        factionShift: 'order',
        requiredAny: [21, 23, 24],
        validPool: [20, 21, 22, 23, 24],
        hint: '确立「选战绝杀」需放入保守党与竞选攻势线索（首相竞选、言论攻击1/2/3、保守党领袖）中的至少两条。',
      },
      {
        id: 's3_family',
        label: '家族切割：抹除政治继承污点',
        roleTag: '创新党铁腕',
        emblem: 'mother',
        verdictTitle: '冷血止损：以亲生子所在组织祭旗',
        verdictNote: '面对政敌借题发挥的威胁，母亲抢先默许清剿，用公开表态彻底切割家族风险。',
        factionShift: 'innovation',
        requiredAny: [26, 28, 27],
        validPool: [25, 26, 27, 28],
        hint: '确立「家族切割」需放入母亲相关线索（创新党领袖、恨铁不成钢、采访、童年回忆）中的至少两条。',
      },
      {
        id: 's3_smuggle',
        label: '航道自保：弃车保帅转移视线',
        roleTag: '灰色交易',
        emblem: 'captain',
        verdictTitle: '弃子脱身：以地下社团掩盖港口黑市',
        verdictNote: '无论是房东恐慌举报还是旧船长递交密件，无名者都成了替他人遮挡审查的靶子。',
        factionShift: 'economy',
        requiredAny: [30, 34],
        validPool: [29, 30, 31, 32, 34],
        hint: '确立「航道自保」需放入「走私物 / 邪教组织」并搭配「退租 / 邋遢 / 前成员」。',
      },
    ],
  },

  // =====================================================================
  // EXTENDED NEW TRUTHS (新增延申真相：突破原四卷框架的独立派生案卷)
  // =====================================================================
  {
    id: 'EXT_STATUE',
    kind: 'extended',
    parentTruthId: 'TRUTH_1',
    spawnBadge: '新增延申 · E-01',
    spawnConditionDesc: '案卷 02 核验后，在补充交叉线索填入政局或潜伏线索（如录音机 / 意外之财 / 言论攻击2 / 采访）派生',
    chapter: 1,
    caseCode: '延申卷 E-01',
    title: '公园雕像爆炸案的真正策划',
    subtitle: '延申新真相 · 危机引爆点',
    slotLabels: ['爆裂疑点物证', '幕后受益方材料', '补充交叉线索（选填）'],
    position: { x: 1320, y: 80 },
    targets: [
      {
        id: 'e1_staged',
        label: '政局自导自演：提前备好的通稿',
        roleTag: '选战剧本',
        emblem: 'anta',
        verdictTitle: '精准定时：雕像尚未落地，定性已然出炉',
        verdictNote: '雕像爆裂数小时内保守党媒体便精准抛出恐怖组织定性，说明这场危机早已被纳入竞选剧本。',
        factionShift: 'order',
        requiredAny: [23, 21, 27],
        validPool: [20, 21, 22, 23, 24, 25, 27],
        hint: '确立「政局自导自演」需结合「言论攻击2 / 首相竞选 / 采访」及另一项政局材料。',
      },
      {
        id: 'e1_decay',
        label: '顺水推舟：老化崩裂被各方借题发挥',
        roleTag: '意外放大',
        emblem: 'none',
        verdictTitle: '空腔崩塌：一场意外引爆的政治海啸',
        verdictNote: '雕像本就年久空心，却恰好在母亲演说与地库激辩之时崩裂，各方势力顺势借题收网。',
        factionShift: 'doubt',
        requiredAny: [14, 15, 18, 31],
        validPool: [14, 15, 18, 23, 27, 31],
        hint: '确立「顺水推舟」需结合组织松散或异常线索（缺席会议、免费咖啡、器官移植、邋遢）与外部反应。',
      },
      {
        id: 'e1_radical',
        label: '暗手加码：有人借无名者之名引爆',
        roleTag: '栽赃行动',
        emblem: 'phd',
        verdictTitle: '借名栽赃：把路线争论坐实为暴力行动',
        verdictNote: '有人利用激进路线发言与秘密资金暗中动手，将本属空谈的无名者彻底推上绝路。',
        factionShift: 'innovation',
        requiredAny: [10, 17, 19],
        validPool: [3, 4, 10, 11, 17, 19],
        hint: '确立「暗手加码」需结合「录音机 / 意外之财 / 过节」与路线主张（联手罢工 / 线下活动）。',
      },
    ],
  },
  {
    id: 'EXT_FOGBELL',
    kind: 'extended',
    parentTruthId: 'TRUTH_3',
    spawnBadge: '新增延申 · E-02',
    spawnConditionDesc: '核验任意主案卷并在补充交叉线索填入「看星盘 / 器官移植 / 前成员 / 走私物」派生',
    chapter: 3,
    caseCode: '延申卷 E-02',
    title: '雾钟镇长寿传闻与港口暗网',
    subtitle: '延申新真相 · 城市暗面',
    slotLabels: ['都市秘闻线索', '港口实证材料', '补充交叉线索（选填）'],
    position: { x: 1940, y: 760 },
    targets: [
      {
        id: 'e2_network',
        label: '港口暗网：旧部已渗透走私航线',
        roleTag: '灰港真相',
        emblem: 'captain',
        verdictTitle: '地下航线：理想主义者的隐秘归宿',
        verdictNote: '早期退出组织的成员并未消失，而是依托走私船与汽水货箱构建起游离于政党之外的港口暗网。',
        factionShift: 'economy',
        requiredAny: [32, 34],
        validPool: [19, 32, 33, 34, 14],
        hint: '确立「港口暗网」需放入「前成员 / 走私物」并搭配「胡闹 / 过节 / 器官移植」。',
      },
      {
        id: 'e2_myth',
        label: '都市烟幕：长寿传闻掩盖现实博弈',
        roleTag: '荒诞迷雾',
        emblem: 'astro',
        verdictTitle: '荒诞注脚：外星与器官传闻皆为喧嚣烟幕',
        verdictNote: '占星师的外星长寿论与博主的器官阴谋论，最终只是掩盖赤裸政治与金钱交易的迷雾噪音。',
        factionShift: 'doubt',
        requiredAny: [7, 14],
        validPool: [7, 8, 14, 18, 30, 33],
        hint: '确立「都市烟幕」需结合「看星盘 / 器官移植」与「情绪化 / 邪教组织 / 免费咖啡」。',
      },
    ],
  },
];

export const CORE_TRUTH_NODES: TruthNodeDef[] = TRUTH_NODES.filter((t) => t.kind === 'core');

export const TRUTH_MAP: Record<TruthId, TruthNodeDef> = Object.fromEntries(
  TRUTH_NODES.map((t) => [t.id, t])
) as Record<TruthId, TruthNodeDef>;

// =====================================================================
// CROSS-CLUE EXPANSION ENGINE (补充交叉线索驱动：派生「子真相」与新增「延申真相」)
// =====================================================================

export interface TruthExpansionRule {
  id: string;
  targetNodeId: SubTruthId | ExtendedTruthId;
  kind: 'sub' | 'extended';
  sourceTruthIds: CoreTruthId[];
  qualifyingCrossClues: number[];
  reasonTemplate: (clueName: string, sourceCode: string) => string;
}

export const TRUTH_EXPANSION_RULES: TruthExpansionRule[] = [
  {
    id: 'EXP_SUB_0',
    targetNodeId: 'SUB_0_SHADOW',
    kind: 'sub',
    sourceTruthIds: ['TRUTH_0'],
    qualifyingCrossClues: [0, 1, 2, 11, 15, 19],
    reasonTemplate: (clueName, sourceCode) =>
      `${sourceCode}交叉槽填入「${clueName}」，折射出院落破车背后的深层意图，已派生子真相「院落黑影的真实目的」！`,
  },
  {
    id: 'EXP_EXT_STATUE',
    targetNodeId: 'EXT_STATUE',
    kind: 'extended',
    sourceTruthIds: ['TRUTH_1'],
    qualifyingCrossClues: [10, 11, 15, 17, 20, 21, 22, 23, 25, 27],
    reasonTemplate: (clueName, sourceCode) =>
      `${sourceCode}交叉槽填入「${clueName}」，将地库路线之争延申至公园现场，已新增独立真相「公园雕像爆炸案的真正策划」！`,
  },
  {
    id: 'EXP_SUB_2',
    targetNodeId: 'SUB_2_CHANNEL',
    kind: 'sub',
    sourceTruthIds: ['TRUTH_2'],
    qualifyingCrossClues: [9, 10, 11, 12, 13, 15, 16, 17, 19, 32, 34],
    reasonTemplate: (clueName, sourceCode) =>
      `${sourceCode}交叉槽填入「${clueName}」，暴露出内鬼外传情报的具体通路，已派生子真相「泄密情报的传递渠道」！`,
  },
  {
    id: 'EXP_SUB_3',
    targetNodeId: 'SUB_3_MOTIVE',
    kind: 'sub',
    sourceTruthIds: ['TRUTH_3'],
    qualifyingCrossClues: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 34],
    reasonTemplate: (clueName, sourceCode) =>
      `${sourceCode}交叉槽填入「${clueName}」，揭开围剿行动背后的政治与利益筹码，已派生子真相「围剿令背后的真实筹码」！`,
  },
  {
    id: 'EXP_EXT_FOGBELL',
    targetNodeId: 'EXT_FOGBELL',
    kind: 'extended',
    sourceTruthIds: ['TRUTH_1', 'TRUTH_2', 'TRUTH_3'],
    qualifyingCrossClues: [7, 14, 32, 33, 34],
    reasonTemplate: (clueName, sourceCode) =>
      `${sourceCode}交叉槽填入「${clueName}」，撬开了雾钟镇表象之下的都市隐线，已新增独立真相「雾钟镇长寿传闻与港口暗网」！`,
  },
];

export interface SpawnedTruthMeta {
  nodeId: SubTruthId | ExtendedTruthId;
  kind: 'sub' | 'extended';
  sourceTruthId: CoreTruthId;
  triggerClueId: number;
  reason: string;
}

/**
 * Evaluate which Sub-Truths and Extended New Truths are triggered by Slot 2 (补充交叉线索)
 * on already auto-verified Core Truths.
 */
export function evaluateTruthExpansions(
  truthDrafts: Record<TruthId, TruthDraftState>
): SpawnedTruthMeta[] {
  const triggered: SpawnedTruthMeta[] = [];
  const seen = new Set<TruthId>();

  for (const rule of TRUTH_EXPANSION_RULES) {
    if (seen.has(rule.targetNodeId)) continue;
    for (const srcId of rule.sourceTruthIds) {
      const draft = truthDrafts[srcId];
      if (!draft || draft.status !== 'verified') continue;
      const crossClueId = draft.clueSlots[2];
      if (crossClueId === null) continue;
      if (rule.qualifyingCrossClues.includes(crossClueId)) {
        const clueName = CLUE_MAP[crossClueId]?.name ?? '交叉线索';
        const sourceCode = TRUTH_MAP[srcId].caseCode;
        triggered.push({
          nodeId: rule.targetNodeId,
          kind: rule.kind,
          sourceTruthId: srcId,
          triggerClueId: crossClueId,
          reason: rule.reasonTemplate(clueName, sourceCode),
        });
        seen.add(rule.targetNodeId);
        break;
      }
    }
  }

  return triggered;
}

export function getCrossClueHintForCoreTruth(truthId: CoreTruthId): string {
  switch (truthId) {
    case 'TRUTH_0':
      return '提示：填入「碎掉的鸟蛋 / 过节 / 蹲守地库」等交叉线索，可派生子真相。';
    case 'TRUTH_1':
      return '提示：填入政局/潜伏线索可新增延申真相「雕像爆炸案」，填入传闻/港口线索可开启暗网新真相。';
    case 'TRUTH_2':
      return '提示：填入传递物证（录音机/公开地址/意外之财/走私物）可派生「情报渠道」子真相或暗网延申真相。';
    case 'TRUTH_3':
      return '提示：填入竞选/家族/走私筹码线索，可派生「真实筹码」子真相或延申「港口暗网」新真相。';
  }
}

// =====================================================================
// CROSS-TRUTH RELATIONSHIP LINKS (多真相联动与关系维护)
// =====================================================================

export type RelationTypeId = 'cause' | 'corroborate' | 'collusion' | 'foreshadow' | 'contradict';

export const RELATION_TYPES: Record<
  RelationTypeId,
  { label: string; short: string; desc: string }
> = {
  cause: { label: '因果延续', short: '因果', desc: '前一份真相的走向直接诱发了后一份真相的结果' },
  corroborate: { label: '证据印证', short: '印证', desc: '两份真相指向同一人物或逻辑，彼此加固可信度' },
  collusion: { label: '利益勾连', short: '勾连', desc: '两案当事人存在暗中交易、传信或借刀杀人关系' },
  foreshadow: { label: '隐秘伏笔', short: '伏笔', desc: '看似琐碎的前期异动为后续危机埋下了暗线' },
  contradict: { label: '供词矛盾 / 反转', short: '矛盾', desc: '两案结论存在表面张力，须以桥梁线索解释反转原因' },
};

export interface RelationLinkDef {
  id: string;
  from: TruthId;
  to: TruthId;
  title: string;
  subtitle: string;
  recommendedBridges: number[];
}

export const RELATION_LINKS: RelationLinkDef[] = [
  {
    id: 'REL_0_1',
    from: 'TRUTH_0',
    to: 'TRUTH_1',
    title: '序幕与入局',
    subtitle: '脚踏车事故如何牵动你踏入地库激辩',
    recommendedBridges: [0, 1, 2, 3, 4, 5, 6, 19],
  },
  {
    id: 'REL_1_2',
    from: 'TRUTH_1',
    to: 'TRUTH_2',
    title: '路线与裂痕',
    subtitle: '发展主张的分歧如何催生内部泄密',
    recommendedBridges: [3, 4, 5, 6, 8, 10, 11, 12, 15, 16, 17, 18],
  },
  {
    id: 'REL_2_3',
    from: 'TRUTH_2',
    to: 'TRUTH_3',
    title: '泄密与收网',
    subtitle: '内部缺口如何把情报送进外部举报者手中',
    recommendedBridges: [10, 11, 12, 17, 19, 21, 23, 27, 29, 30, 34],
  },
  {
    id: 'REL_0_2',
    from: 'TRUTH_0',
    to: 'TRUTH_2',
    title: '跨章暗线：旧日伏笔',
    subtitle: '院落异动与地库内鬼之间是否存在同一只黑手',
    recommendedBridges: [0, 2, 19, 11, 15, 32],
  },
  {
    id: 'REL_1_3',
    from: 'TRUTH_1',
    to: 'TRUTH_3',
    title: '纲领与围剿',
    subtitle: '无名者的路线选择为何引来外部势力的雷霆打击',
    recommendedBridges: [3, 4, 5, 6, 21, 22, 23, 26, 27, 30, 31],
  },
  {
    id: 'REL_0_3',
    from: 'TRUTH_0',
    to: 'TRUTH_3',
    title: '首尾回响：破车与收网',
    subtitle: '清晨院落异动与终局围剿是否出自同一盘棋',
    recommendedBridges: [0, 2, 19, 25, 28, 32, 34],
  },
  {
    id: 'REL_SUB0_T2',
    from: 'SUB_0_SHADOW',
    to: 'TRUTH_2',
    title: '时间差：院影与内鬼',
    subtitle: '阻你赴会的院落黑影是否替内鬼赢下了行动窗口',
    recommendedBridges: [0, 2, 11, 15, 19],
  },
  {
    id: 'REL_SUB2_T3',
    from: 'SUB_2_CHANNEL',
    to: 'TRUTH_3',
    title: '暗渠对口：渠道与推手',
    subtitle: '泄密载体是否精准接入了终局举报者的手中',
    recommendedBridges: [10, 11, 12, 17, 21, 23, 27, 29, 30, 34],
  },
  {
    id: 'REL_EXT1_T3',
    from: 'EXT_STATUE',
    to: 'TRUTH_3',
    title: '危局引爆：雕像与围剿',
    subtitle: '公园雕像爆裂如何化作幕后推手收网的扳机',
    recommendedBridges: [10, 15, 17, 21, 23, 25, 27],
  },
  {
    id: 'REL_EXT1_SUB3',
    from: 'EXT_STATUE',
    to: 'SUB_3_MOTIVE',
    title: '剧本互证：爆裂与筹码',
    subtitle: '雕像事件与政治/家族筹码之间是否严丝合缝',
    recommendedBridges: [17, 21, 23, 24, 26, 27, 28],
  },
  {
    id: 'REL_SUB2_EXT2',
    from: 'SUB_2_CHANNEL',
    to: 'EXT_FOGBELL',
    title: '暗网汇流：通道与雾港',
    subtitle: '情报通道与走私航线/都市传闻的隐秘交汇',
    recommendedBridges: [7, 14, 19, 32, 33, 34],
  },
  {
    id: 'REL_EXT2_T0',
    from: 'EXT_FOGBELL',
    to: 'TRUTH_0',
    title: '远潮回声：暗网与院落',
    subtitle: '雾港旧部或都市烟幕是否早在清晨便拂过你的院门',
    recommendedBridges: [2, 7, 14, 19, 32, 34],
  },
];

// =====================================================================
// STATE TYPES & VALIDATION LOGIC
// =====================================================================

export interface TruthDraftState {
  targetId: string | null;
  clueSlots: [number | null, number | null, number | null];
  status: 'unverified' | 'verified' | 'error';
  feedback: string;
  verifiedTargetId: string | null;
}

export interface RelationDraftState {
  relationType: RelationTypeId | null;
  bridgeClueId: number | null;
  status: 'unlinked' | 'consistent' | 'conflict' | 'stale';
  feedback: string;
}

export function validateTruthDraft(
  truthId: TruthId,
  draft: TruthDraftState
): { ok: boolean; ready: boolean; feedback: string; target?: TruthTargetOption } {
  const def = TRUTH_MAP[truthId];
  const filled = draft.clueSlots.filter((id): id is number => id !== null);

  if (!draft.targetId) {
    return {
      ok: false,
      ready: false,
      feedback: filled.length >= 2 ? '证据已就位：请选择「核心结论对象」，系统将自动核验。' : '',
    };
  }
  const target = def.targets.find((t) => t.id === draft.targetId);
  if (!target) {
    return { ok: false, ready: true, feedback: '未识别的判定对象，请重新选择。' };
  }

  if (filled.length < 2) {
    return {
      ok: false,
      ready: false,
      feedback: `已选定对象「${target.label}」：请填入至少 2 条关联线索（填满后自动核验）。`,
    };
  }

  const unique = new Set(filled);
  if (unique.size !== filled.length) {
    return { ok: false, ready: true, feedback: '存在重复线索：请为不同槽位填入不同的独立证据。' };
  }

  const hasRequired = target.requiredAny.some((req) => unique.has(req));
  const validHits = filled.filter((id) => target.validPool.includes(id));

  if (!hasRequired || validHits.length < 2) {
    return {
      ok: false,
      ready: true,
      feedback: `自动核验未通过：${target.hint}`,
    };
  }

  return {
    ok: true,
    ready: true,
    target,
    feedback: `自动核验通过 · ${target.verdictTitle}：${target.verdictNote}`,
  };
}

/**
 * Evaluates a cross-truth relationship link based on the two connected Truths'
 * current conclusions, the chosen relationship type, and the bridge clue.
 */
export function evaluateRelationLink(
  linkId: string,
  fromTruth: TruthDraftState,
  toTruth: TruthDraftState,
  relDraft: RelationDraftState
): { status: 'consistent' | 'conflict'; feedback: string } {
  const link = RELATION_LINKS.find((l) => l.id === linkId)!;
  const fromDef = TRUTH_MAP[link.from];
  const toDef = TRUTH_MAP[link.to];

  if (fromTruth.status !== 'verified' || toTruth.status !== 'verified') {
    return {
      status: 'conflict',
      feedback: `请先完成「${fromDef.title}」与「${toDef.title}」两份真相的核验，再维护它们之间的联动关系。`,
    };
  }

  if (!relDraft.relationType) {
    return { status: 'conflict', feedback: '请选择两份真相之间的「关系类型」。' };
  }

  if (relDraft.bridgeClueId === null) {
    return { status: 'conflict', feedback: '请为这条联动线指派一条「桥梁线索」以支撑关联。' };
  }

  const fT = fromTruth.verifiedTargetId!;
  const tT = toTruth.verifiedTargetId!;
  const rel = relDraft.relationType;
  const bridge = relDraft.bridgeClueId;
  const bridgeName = CLUE_MAP[bridge]?.name ?? '未知线索';

  // Specific semantic cross-checks for rich Roottrees-style deduction feedback
  if (linkId === 'REL_0_2') {
    const t0IsFriend = fT === 't0_friend';
    const t2IsFriend = tT === 't2_friend';

    if (t0IsFriend && t2IsFriend) {
      if (rel === 'contradict') {
        return {
          status: 'conflict',
          feedback: '关系冲突：你在两份档案中都指向了「好友」，彼此应为「隐秘伏笔」或「证据印证」，而非「供词矛盾」。',
        };
      }
      if ([0, 2, 19, 32].includes(bridge)) {
        return {
          status: 'consistent',
          feedback: `跨章暗线稳固：借由「${bridgeName}」，清晨脚踏车的异动与地库后的背叛串成同一条挚友伏笔。`,
        };
      }
    }

    if (t0IsFriend !== t2IsFriend) {
      if (rel === 'corroborate') {
        return {
          status: 'conflict',
          feedback: `逻辑冲突：「案卷01」与「案卷03」对好友的嫌疑判定相反，不能使用「证据印证」。请改用「供词矛盾 / 反转」或「隐秘伏笔」，或重审其中一份真相。`,
        };
      }
      if (rel === 'contradict' || rel === 'foreshadow') {
        return {
          status: 'consistent',
          feedback: `张力已妥善维护：你通过「${bridgeName}」将两案的落差定性为「${RELATION_TYPES[rel].label}」，保留了调查视角的合理反转。`,
        };
      }
    }
  }

  if (linkId === 'REL_0_3') {
    const t0IsFriend = fT === 't0_friend';
    const t3IsFriend = tT === 't3_friend';
    const t3IsMother = tT === 't3_mother';

    if (t0IsFriend && t3IsFriend) {
      if (rel === 'contradict') {
        return {
          status: 'conflict',
          feedback: '两卷首尾都锁定「好友」为黑手，关系应定性为「隐秘伏笔」或「证据印证」，而非「供词矛盾」。',
        };
      }
      if ([0, 2, 19, 32, 34].includes(bridge)) {
        return {
          status: 'consistent',
          feedback: `首尾铁证闭环：从清晨院落到雾海甲板，「${bridgeName}」把好友从序幕一直锁死到终局。`,
        };
      }
    }

    if (t3IsMother && [25, 28].includes(bridge)) {
      return {
        status: 'consistent',
        feedback: `控制欲回响：借由「${bridgeName}」，你把母亲对去向的长期掌控与破车受阻串成了首尾呼应的暗线。`,
      };
    }

    if (!t0IsFriend && !t3IsFriend && rel === 'collusion' && ![19, 32, 34, 28].includes(bridge)) {
      return {
        status: 'conflict',
        feedback: `两案主体看似无关，若要确立「利益勾连」，请选用能连接院落与外界的桥梁（如过节 / 前成员 / 走私物 / 童年回忆），或改用「隐秘伏笔 / 供词矛盾」。`,
      };
    }
  }

  if (linkId === 'REL_1_2') {
    const strongPairs: Record<string, { targets: string[]; clues: number[]; note: string }> = {
      t1_strike: {
        targets: ['t2_judge', 't2_phd'],
        clues: [3, 9, 10, 11, 15, 17],
        note: '激进的「工潮罢工」令体制潜伏者或逐利者迅速行动，因果闭环严密。',
      },
      t1_street: {
        targets: ['t2_streamer', 't2_astro', 't2_none'],
        clues: [4, 12, 13, 8],
        note: '「街头动员」主张让地库暴露在公开视野中，与直播泄密或情绪外溢高度吻合。',
      },
      t1_academic: {
        targets: ['t2_phd', 't2_judge'],
        clues: [5, 15, 16, 17, 10],
        note: '「学术思辨」路线打开了外部课题与体制接触的口子，直接诱发利益出卖。',
      },
      t1_party: {
        targets: ['t2_astro', 't2_friend', 't2_none', 't2_streamer'],
        clues: [6, 7, 8, 18, 19, 12, 13],
        note: '松散喧嚣的「狂欢派对」掩盖了纪律松弛，令内部隐患在浑水中发酵。',
      },
    };
    const match = strongPairs[fT];
    if (match && match.targets.includes(tT)) {
      if (rel === 'contradict') {
        return {
          status: 'conflict',
          feedback: '两份真相在逻辑上高度顺承，更适合维护为「因果延续」或「证据印证」，而非「供词矛盾」。',
        };
      }
      if (match.clues.includes(bridge) || link.recommendedBridges.includes(bridge)) {
        return {
          status: 'consistent',
          feedback: `路线联动已稳固（桥梁：${bridgeName}）：${match.note}`,
        };
      }
    } else if (rel === 'cause' && !link.recommendedBridges.includes(bridge)) {
      return {
        status: 'conflict',
        feedback: `桥梁线索「${bridgeName}」难以解释这两项结论的直接因果，请更换第二/三章的关联线索，或改用「供词矛盾 / 隐秘伏笔」。`,
      };
    }
  }

  if (linkId === 'REL_2_3') {
    const strongPipeline: Record<string, { reporters: string[]; clues: number[]; note: string }> = {
      t2_judge: {
        reporters: ['t3_anta', 't3_mother'],
        clues: [9, 10, 11, 21, 23, 25, 27],
        note: '候补法官的偷录材料成为政坛高位者的绝佳弹药，完成内外合流。',
      },
      t2_phd: {
        reporters: ['t3_anta', 't3_mother'],
        clues: [15, 16, 17, 20, 21, 23, 27],
        note: '哲学博士的「意外之财」与选战中的精准发难首尾呼应，利益交易昭然若揭。',
      },
      t2_streamer: {
        reporters: ['t3_landlord', 't3_anta'],
        clues: [12, 13, 23, 29, 30, 31],
        note: '公开地址让地库瞬间暴露，无论是前房东举报还是政敌定性都顺理成章。',
      },
      t2_friend: {
        reporters: ['t3_friend', 't3_captain', 't3_mother'],
        clues: [19, 32, 34, 26, 28],
        note: '内部贴身眼线与外部收网人形成双线合围，彻底堵死了无名者的退路。',
      },
      t2_none: {
        reporters: ['t3_landlord', 't3_mother', 't3_anta', 't3_captain'],
        clues: [18, 14, 29, 30, 31, 23, 27, 34],
        note: '即便地库内没有刻意内鬼，外部势力依然借混乱表象完成了精准收网。',
      },
      t2_astro: {
        reporters: ['t3_landlord', 't3_anta'],
        clues: [7, 8, 29, 30, 22],
        note: '星盘与失控言论恰好印证了前房东口中的“邪教组织”指控。',
      },
    };
    const pipe = strongPipeline[fT];
    if (fT === 't2_friend' && tT !== 't3_friend' && rel === 'corroborate' && bridge !== 19 && bridge !== 34) {
      return {
        status: 'conflict',
        feedback: '内鬼指向「好友」而外部举报者另有其人，建议使用「利益勾连」或「因果延续」并附上「过节 / 走私物」作为桥梁。',
      };
    }
    if (pipe && pipe.reporters.includes(tT) && (pipe.clues.includes(bridge) || link.recommendedBridges.includes(bridge))) {
      return {
        status: 'consistent',
        feedback: `内外传导链已稳固（桥梁：${bridgeName}）：${pipe.note}`,
      };
    }
  }

  if (linkId === 'REL_SUB0_T2') {
    if (fT === 's0_delay' && tT === 't2_none' && rel === 'corroborate') {
      return {
        status: 'conflict',
        feedback: '逻辑冲突：附卷认为「有人刻意拖延你赴会」，而案卷03却排除刻意内鬼，不能使用「证据印证」。请改用「供词矛盾 / 反转」或重审其中一卷。',
      };
    }
    if (fT === 's0_delay' && ['t2_friend', 't2_judge', 't2_phd'].includes(tT) && [0, 11, 15, 19].includes(bridge)) {
      return {
        status: 'consistent',
        feedback: `时间差链条锁死：「${bridgeName}」证实清晨阻拦正是为了替内鬼掩护地库里的关键动作。`,
      };
    }
  }

  if (linkId === 'REL_SUB2_T3') {
    const channelMatch: Record<string, string[]> = {
      s2_tape: ['t3_anta', 't3_mother'],
      s2_money: ['t3_anta', 't3_mother'],
      s2_stream: ['t3_landlord', 't3_anta'],
      s2_cargo: ['t3_captain', 't3_friend'],
    };
    const aligned = channelMatch[fT]?.includes(tT) ?? false;
    if (!aligned && rel === 'corroborate') {
      return {
        status: 'conflict',
        feedback: '通道错位：该情报传递渠道与终局举报者并无直接对口关系，建议改用「供词矛盾 / 反转」解释多线泄密，或核验对应通道。',
      };
    }
    if (aligned && (link.recommendedBridges.includes(bridge) || fromTruth.clueSlots.includes(bridge))) {
      return {
        status: 'consistent',
        feedback: `直通暗渠已校准：凭「${bridgeName}」，泄密载体精准流入终局举报者案头，形成闭环实证。`,
      };
    }
  }

  if (linkId === 'REL_EXT1_T3') {
    if (fT === 'e1_staged' && tT === 't3_landlord' && rel === 'cause') {
      return {
        status: 'conflict',
        feedback: '逻辑张力：若雕像案是「政局自导自演」，很难将其直接归因于前房东世俗恐慌报警；请改用「供词矛盾 / 反转」或核验政敌线。',
      };
    }
    if (fT === 'e1_staged' && ['t3_anta', 't3_mother'].includes(tT) && [21, 23, 25, 27].includes(bridge)) {
      return {
        status: 'consistent',
        feedback: `引爆链条严丝合缝：「${bridgeName}」证实雕像危机与政坛闪电收网同属一纸剧本。`,
      };
    }
  }

  if (linkId === 'REL_EXT1_SUB3') {
    const pairOk =
      (fT === 'e1_staged' && ['s3_election', 's3_family'].includes(tT)) ||
      (fT === 'e1_decay' && tT === 's3_smuggle') ||
      (fT === 'e1_radical' && ['s3_election', 's3_family'].includes(tT));
    if (!pairOk && rel === 'corroborate') {
      return {
        status: 'conflict',
        feedback: '动机偏差：雕像爆裂成因与围剿筹码的叙事重心不同，建议使用「供词矛盾 / 反转」或调整「因果延续」桥梁。',
      };
    }
    if (pairOk && link.recommendedBridges.includes(bridge)) {
      return {
        status: 'consistent',
        feedback: `剧本互证成立：借「${bridgeName}」，雕像事件与幕后筹码彼此咬合。`,
      };
    }
  }

  if (linkId === 'REL_SUB2_EXT2') {
    if (fT === 's2_cargo' && tT === 'e2_network' && [32, 34, 19].includes(bridge)) {
      return {
        status: 'consistent',
        feedback: `雾港暗网汇流：「${bridgeName}」让地库情报通道与走私旧部航线严丝合缝地并轨。`,
      };
    }
    if (fT === 's2_cargo' && tT === 'e2_myth' && rel === 'corroborate') {
      return {
        status: 'conflict',
        feedback: '货船夹带密件是实体暗线，与「纯都市烟幕」存在张力；请改用「供词矛盾 / 反转」或核验「港口暗网」。',
      };
    }
  }

  // General bridge clue relevance check across all links
  const fromClues = new Set(fromTruth.clueSlots.filter((x): x is number => x !== null));
  const toClues = new Set(toTruth.clueSlots.filter((x): x is number => x !== null));
  const isRelevantBridge =
    link.recommendedBridges.includes(bridge) || fromClues.has(bridge) || toClues.has(bridge);

  if (!isRelevantBridge) {
    return {
      status: 'conflict',
      feedback: `桥梁线索「${bridgeName}」与这两份案卷缺乏直接交集。请选用任一案卷相关的核心证据，或切换为能衔接两章的桥梁线索。`,
    };
  }

  return {
    status: 'consistent',
    feedback: `关联已稳固：以「${bridgeName}」为证，确立「${fromDef.caseCode}」与「${toDef.caseCode}」之间的【${RELATION_TYPES[rel].label}】关系。`,
  };
}

// =====================================================================
// COMPLEX MULTI-DOSSIER GRAPH ANALYSIS (闭环推演链、共证回响、跨卷逻辑抵牾)
// =====================================================================

export interface ConspiracyChainDef {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  color: string;
  nodes: TruthId[];
  links: string[];
  synthesisText: string;
}

export const CONSPIRACY_CHAINS: ConspiracyChainDef[] = [
  {
    id: 'CHAIN_FRIEND',
    title: '挚友暗影闭环',
    shortTitle: '挚友暗影',
    subtitle: '破车 · 内鬼 · 终局告密的三点一线',
    color: '#8c2e26',
    nodes: ['TRUTH_0', 'TRUTH_2', 'TRUTH_3'],
    links: ['REL_0_2', 'REL_2_3', 'REL_0_3'],
    synthesisText: '从清晨院落、地库背叛到雾海甲板，你成功串起了贯穿全案的首尾暗线。',
  },
  {
    id: 'CHAIN_ELECTION',
    title: '政局收网剧本',
    shortTitle: '政局剧本',
    subtitle: '路线激化 → 雕像爆裂 → 选战围剿与筹码互证',
    color: '#2b5941',
    nodes: ['TRUTH_1', 'EXT_STATUE', 'TRUTH_3', 'SUB_3_MOTIVE'],
    links: ['REL_1_3', 'REL_EXT1_T3', 'REL_EXT1_SUB3'],
    synthesisText: '外部政局并非临时反应，路线争论、雕像事件与政治筹码已咬合为完整剧本。',
  },
  {
    id: 'CHAIN_LEAK_PIPE',
    title: '内鬼外送链条',
    shortTitle: '泄密渠道',
    subtitle: '发展分歧 → 内部缺口 → 情报载体 → 终局推手',
    color: '#8f6319',
    nodes: ['TRUTH_1', 'TRUTH_2', 'SUB_2_CHANNEL', 'TRUTH_3'],
    links: ['REL_1_2', 'REL_SUB2_T3', 'REL_2_3'],
    synthesisText: '地库内部的每一道裂痕如何通过具体物证流入外部手中，已形成铁证传导链。',
  },
  {
    id: 'CHAIN_YARD_DELAY',
    title: '院落时间差阴谋',
    shortTitle: '时间差',
    subtitle: '毁车表象 → 黑影动机 → 地库内鬼',
    color: '#4c5b7c',
    nodes: ['TRUTH_0', 'SUB_0_SHADOW', 'TRUTH_2'],
    links: ['REL_SUB0_T2', 'REL_0_2'],
    synthesisText: '清晨那场看似琐碎的破车事故，已证实与地库内部变局构成精准时间差。',
  },
  {
    id: 'CHAIN_HARBOR_NET',
    title: '雾海暗网回潮',
    shortTitle: '雾海暗网',
    subtitle: '情报暗渠 ↔ 走私旧部暗网 ↔ 院落早潮',
    color: '#5b3f6b',
    nodes: ['TRUTH_2', 'SUB_2_CHANNEL', 'EXT_FOGBELL', 'TRUTH_0'],
    links: ['REL_SUB2_EXT2', 'REL_EXT2_T0', 'REL_0_2'],
    synthesisText: '雾钟镇港口走私旧部与都市秘闻被重新缝合，揭示出远超地库之上的暗网版图。',
  },
];

export interface EvaluatedChainState {
  def: ConspiracyChainDef;
  unlockedNodes: TruthId[];
  visibleLinks: string[];
  consistentCount: number;
  conflictOrStaleCount: number;
  status: 'dormant' | 'partial' | 'broken' | 'complete';
}

export interface SharedClueEcho {
  clueId: number;
  clueName: string;
  nodeIds: TruthId[];
  linkIds: string[];
}

export interface SuspectResonanceGroup {
  emblem: TruthTargetOption['emblem'];
  label: string;
  nodeIds: TruthId[];
}

export interface GraphContradictionAlert {
  id: string;
  nodeA: TruthId;
  nodeB: TruthId;
  title: string;
  detail: string;
  suggestion: string;
}

export interface TruthGraphAnalysis {
  chains: EvaluatedChainState[];
  sharedClueEchoes: SharedClueEcho[];
  suspectResonances: SuspectResonanceGroup[];
  contradictions: GraphContradictionAlert[];
}

const EMBLEM_DISPLAY_LABEL: Partial<Record<TruthTargetOption['emblem'], string>> = {
  friend: '好友',
  anta: 'Anta',
  mother: '母亲',
  captain: '货船船长',
  judge: '候补法官',
  phd: '哲学博士',
  streamer: '游戏主播',
  astro: '占星师',
  landlord: '前房东',
  neighbor: '邻居',
};

export function analyzeTruthGraph(
  unlockedTruths: Set<TruthId>,
  truthDrafts: Record<TruthId, TruthDraftState>,
  relationDrafts: Record<string, RelationDraftState>
): TruthGraphAnalysis {
  const visibleNodes = TRUTH_NODES.filter((n) => unlockedTruths.has(n.id));
  const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));
  const visibleLinks = RELATION_LINKS.filter(
    (l) => visibleNodeIds.has(l.from) && visibleNodeIds.has(l.to)
  );

  // 1. Multi-dossier Conspiracy Chain evaluation
  const chains: EvaluatedChainState[] = CONSPIRACY_CHAINS.map((def) => {
    const unlockedNodes = def.nodes.filter((id) => visibleNodeIds.has(id));
    const chainVisibleLinks = def.links.filter((lid) =>
      visibleLinks.some((l) => l.id === lid)
    );
    const consistentCount = chainVisibleLinks.filter(
      (lid) => relationDrafts[lid]?.status === 'consistent'
    ).length;
    const conflictOrStaleCount = chainVisibleLinks.filter(
      (lid) =>
        relationDrafts[lid]?.status === 'conflict' || relationDrafts[lid]?.status === 'stale'
    ).length;

    let status: EvaluatedChainState['status'] = 'dormant';
    if (
      chainVisibleLinks.length === def.links.length &&
      consistentCount === def.links.length
    ) {
      status = 'complete';
    } else if (conflictOrStaleCount > 0) {
      status = 'broken';
    } else if (consistentCount > 0 || unlockedNodes.length >= 2) {
      status = 'partial';
    }

    return {
      def,
      unlockedNodes,
      visibleLinks: chainVisibleLinks,
      consistentCount,
      conflictOrStaleCount,
      status,
    };
  });

  // 2. Shared Clue Echoes across 2+ dossiers / bridge threads
  const clueToNodes: Record<number, Set<TruthId>> = {};
  const clueToLinks: Record<number, Set<string>> = {};
  visibleNodes.forEach((n) => {
    const draft = truthDrafts[n.id];
    draft?.clueSlots.forEach((cid) => {
      if (cid === null) return;
      clueToNodes[cid] = clueToNodes[cid] || new Set();
      clueToNodes[cid].add(n.id);
    });
  });
  visibleLinks.forEach((l) => {
    const cid = relationDrafts[l.id]?.bridgeClueId;
    if (cid === null || cid === undefined) return;
    clueToLinks[cid] = clueToLinks[cid] || new Set();
    clueToLinks[cid].add(l.id);
  });

  const sharedClueEchoes: SharedClueEcho[] = [];
  const allClueIds = new Set<number>([
    ...Object.keys(clueToNodes).map(Number),
    ...Object.keys(clueToLinks).map(Number),
  ]);
  allClueIds.forEach((cid) => {
    const nodeIds = [...(clueToNodes[cid] ?? [])];
    const linkIds = [...(clueToLinks[cid] ?? [])];
    if (nodeIds.length + (linkIds.length > 0 ? 1 : 0) >= 2 && nodeIds.length >= 1) {
      if (nodeIds.length >= 2 || linkIds.length >= 2 || (nodeIds.length >= 1 && linkIds.length >= 1)) {
        sharedClueEchoes.push({
          clueId: cid,
          clueName: CLUE_MAP[cid]?.name ?? `线索 #${cid}`,
          nodeIds,
          linkIds,
        });
      }
    }
  });
  sharedClueEchoes.sort(
    (a, b) => b.nodeIds.length + b.linkIds.length - (a.nodeIds.length + a.linkIds.length)
  );

  // 3. Same-Suspect / Recurring Emblem Resonance across verified dossiers
  const emblemMap: Partial<Record<TruthTargetOption['emblem'], TruthId[]>> = {};
  visibleNodes.forEach((n) => {
    const d = truthDrafts[n.id];
    if (d?.status !== 'verified' || !d.verifiedTargetId) return;
    const tObj = n.targets.find((t) => t.id === d.verifiedTargetId);
    if (!tObj || tObj.emblem === 'none' || !EMBLEM_DISPLAY_LABEL[tObj.emblem]) return;
    const arr = emblemMap[tObj.emblem] ?? [];
    arr.push(n.id);
    emblemMap[tObj.emblem] = arr;
  });
  const suspectResonances: SuspectResonanceGroup[] = (
    Object.entries(emblemMap) as [TruthTargetOption['emblem'], TruthId[]][]
  )
    .filter(([, ids]) => ids.length >= 2)
    .map(([emblem, nodeIds]) => ({
      emblem,
      label: EMBLEM_DISPLAY_LABEL[emblem] ?? emblem,
      nodeIds,
    }))
    .sort((a, b) => b.nodeIds.length - a.nodeIds.length);

  // 4. Global Cross-Dossier Logical Contradictions (3-way / Pair-tension checks)
  const contradictions: GraphContradictionAlert[] = [];
  const getV = (id: TruthId): string | null =>
    visibleNodeIds.has(id) && truthDrafts[id]?.status === 'verified'
      ? truthDrafts[id].verifiedTargetId
      : null;

  const t0 = getV('TRUTH_0');
  const t2 = getV('TRUTH_2');
  const t3 = getV('TRUTH_3');
  const s0 = getV('SUB_0_SHADOW');
  const s2 = getV('SUB_2_CHANNEL');
  const s3 = getV('SUB_3_MOTIVE');
  const e1 = getV('EXT_STATUE');
  const e2 = getV('EXT_FOGBELL');

  if (t2 === 't2_none' && s2 === 's2_tape') {
    contradictions.push({
      id: 'C_NONE_TAPE',
      nodeA: 'TRUTH_2',
      nodeB: 'SUB_2_CHANNEL',
      title: '内鬼否决 ↔ 磁带暗渡',
      detail: '案卷03判定「并无刻意内鬼」，但附卷03-A却认定有偷录磁带直通检方专线。',
      suggestion: '可重勘案卷03锁定候补法官，或在附卷03-A改选「公屏外泄 / 货船夹带」。',
    });
  }

  if (t2 === 't2_judge' && s2 === 's2_money') {
    contradictions.push({
      id: 'C_JUDGE_MONEY',
      nodeA: 'TRUTH_2',
      nodeB: 'SUB_2_CHANNEL',
      title: '司法暗桩 ↔ 政党买断账户',
      detail: '案卷03指控候补法官偷录泄密，但附卷03-A指向的是哲学博士的秘密课题账户。',
      suggestion: '将附卷03-A调整为「磁带暗渡」，或重审案卷03核查哲学博士的意外之财。',
    });
  }

  if (t3 === 't3_anta' && s3 === 's3_family') {
    contradictions.push({
      id: 'C_ANTA_FAMILY',
      nodeA: 'TRUTH_3',
      nodeB: 'SUB_3_MOTIVE',
      title: '保守党政敌 ↔ 创新党家族切割',
      detail: '案卷04指向政敌 Anta 借案攻击，但附卷04-A的真实筹码却落在母亲家族切割上。',
      suggestion: '核查二者是否存在双线默契，或对齐为同一阵营的筹码判断。',
    });
  }

  if (t0 === 't0_neighbor' && s0 === 's0_delay') {
    contradictions.push({
      id: 'C_NEIGHBOR_DELAY',
      nodeA: 'TRUTH_0',
      nodeB: 'SUB_0_SHADOW',
      title: '邻里泄愤 ↔ 刻意拖延赴会',
      detail: '案卷01归结为邻里口角报复，而附卷01-A却指向刻意阻你错过地库会议的阴谋。',
      suggestion: '若确信有时间差阴谋，可重勘案卷01核查「好友」嫌疑；否则改选「纯粹泄愤」。',
    });
  }

  if (t3 === 't3_captain' && e2 === 'e2_myth') {
    contradictions.push({
      id: 'C_CAPTAIN_MYTH',
      nodeA: 'TRUTH_3',
      nodeB: 'EXT_FOGBELL',
      title: '走私船长自保 ↔ 纯都市烟幕',
      detail: '案卷04指控船长出卖旧部掩护航线，延申卷 E-02 却认定雾港传闻皆为无实证烟幕。',
      suggestion: '在 E-02 改查「港口暗网」实证，或重审终局举报者是否另有其人。',
    });
  }

  if (e1 === 'e1_staged' && t3 === 't3_landlord') {
    contradictions.push({
      id: 'C_STAGED_LANDLORD',
      nodeA: 'EXT_STATUE',
      nodeB: 'TRUTH_3',
      title: '政局自导自演 ↔ 房东误报邪教',
      detail: '延申卷 E-01 认定雕像爆裂是提前备好的选战剧本，却与终局「前房东偶发举报」存在规模落差。',
      suggestion: '可在「雕像与围剿」丝线中定性为「供词矛盾 / 反转」，或重勘政敌线索。',
    });
  }

  if (t0 === 't0_friend' && t2 === 't2_none') {
    contradictions.push({
      id: 'C_T0FRIEND_NONE',
      nodeA: 'TRUTH_0',
      nodeB: 'TRUTH_2',
      title: '好友清晨阻拦 ↔ 内部并无内鬼',
      detail: '你怀疑好友早在院落动了手脚，却在案卷03排除了组织内部存在刻意内鬼。',
      suggestion: '在「旧日伏笔」丝线上将其标记为「供词矛盾 / 反转」或「隐秘伏笔」以解释其动机。',
    });
  }

  return {
    chains,
    sharedClueEchoes,
    suspectResonances,
    contradictions,
  };
}

// =====================================================================
// FINAL ENDING SYNTHESIS (结合四份真相 + 关系图谱动态生成终局)
// =====================================================================

export interface SynthesizedEnding {
  code: string;
  title: string;
  subtitle: string;
  epilogue: string;
  coherenceGrade: string;
  verifiedLinksCount: number;
  verifiedSubCount: number;
  verifiedExtendedCount: number;
}

export function synthesizeFinalEnding(
  truths: Record<TruthId, TruthDraftState>,
  relations: Record<string, RelationDraftState>
): SynthesizedEnding {
  const t0 = truths.TRUTH_0.verifiedTargetId;
  const t1 = truths.TRUTH_1.verifiedTargetId;
  const t2 = truths.TRUTH_2.verifiedTargetId;
  const t3 = truths.TRUTH_3.verifiedTargetId;

  const consistentLinks = Object.values(relations).filter((r) => r.status === 'consistent').length;
  const verifiedSubCount = TRUTH_NODES.filter(
    (n) => n.kind === 'sub' && truths[n.id]?.status === 'verified'
  ).length;
  const verifiedExtendedCount = TRUTH_NODES.filter(
    (n) => n.kind === 'extended' && truths[n.id]?.status === 'verified'
  ).length;

  const extraSuffix =
    verifiedExtendedCount > 0 || verifiedSubCount > 0
      ? `（深挖 ${verifiedSubCount} 份子真相 · ${verifiedExtendedCount} 份延申新真相）`
      : '';

  const coherenceGrade =
    consistentLinks >= 6 && verifiedSubCount + verifiedExtendedCount >= 3
      ? `终极织网 · 全境破局${extraSuffix}`
      : consistentLinks >= 4 && verifiedSubCount + verifiedExtendedCount >= 2
      ? `全境破局 · 铁证闭环${extraSuffix}`
      : consistentLinks >= 4
      ? `铁证闭环 · 全网贯通${extraSuffix}`
      : consistentLinks >= 2
      ? `脉络清晰 · 局部联动${extraSuffix}`
      : `孤证汇编 · 仍有暗影${extraSuffix}`;

  const expansionPostscript =
    verifiedExtendedCount > 0
      ? '更令雾钟镇高层不安的是，你借由交叉线索不仅还原了四桩主案，还顺藤摸瓜揭开了公园雕像与港口暗网的延申秘辛，让整张雾钟真相版图无所遁形。'
      : verifiedSubCount > 0
      ? '凭借交叉线索派生的深层附卷，你连动机、情报通路与筹码细节都一一钉死在案卷之上。'
      : '';

  // Determine signature ending archetype based on the full tree!
  if (t3 === 't3_anta' && (t2 === 't2_judge' || t2 === 't2_phd')) {
    return {
      code: 'ENDING I · POLITICAL CHESSBOARD',
      title: '雾钟棋局：被选战吞噬的无名者',
      subtitle: '内部筹码流向政敌，一场早已写好剧本的清剿',
      epilogue:
        '你将四份案卷与五条暗线钉死在图谱上。地库里的每一声呐喊，最终都化作了首相竞选桌上的筹码——内部有人用录音或名册换取前程，保守党领袖 Anta 则顺势将其定性为极端组织。货船驶离雾钟港时，电台仍在循环播报着“秩序的胜利”。' +
        expansionPostscript,
      coherenceGrade,
      verifiedLinksCount: consistentLinks,
      verifiedSubCount,
      verifiedExtendedCount,
    };
  }

  if (t3 === 't3_mother') {
    return {
      code: 'ENDING II · BLOOD & ORDER',
      title: '铁腕血脉：母亲的洁净履历',
      subtitle: '她从未记住你的生日，却精准抹去了你的退路',
      epilogue:
        '线索穿过地库、公园雕像与电视镜头，最终汇聚在同一张冷峻的面孔上。作为创新党领袖，母亲容不下任何失控的家庭污点。她亲手按下清剿开关，在镜头前平静地谈论法律与秩序。你合上档案，终于明白自己与这座城市争夺的从不只是脚踏车。' +
        expansionPostscript,
      coherenceGrade,
      verifiedLinksCount: consistentLinks,
      verifiedSubCount,
      verifiedExtendedCount,
    };
  }

  if (t3 === 't3_friend' || (t0 === 't0_friend' && t2 === 't2_friend')) {
    return {
      code: 'ENDING III · THE CLOSEST SHADOW',
      title: '近在咫尺的谎言：挚友的终局玩笑',
      subtitle: '“也许最开始就是我举报了你”——竟无一字虚言',
      epilogue:
        '从清晨院墙下被翻动的泥土，到下水道与货船上的步步紧随，所有看似巧合的裂痕都连成了一条笔直的红线。他把背叛藏在玩笑与热茶里，陪你一路逃亡，只为确认你是否真的看穿了那张旧照片的背面。海风吹过甲板，你没有拆穿他，只是将这页图谱锁进了最底层。' +
        expansionPostscript,
      coherenceGrade,
      verifiedLinksCount: consistentLinks,
      verifiedSubCount,
      verifiedExtendedCount,
    };
  }

  if (t3 === 't3_landlord' && (t2 === 't2_streamer' || t2 === 't2_astro' || t2 === 't2_none')) {
    return {
      code: 'ENDING IV · BANALITY OF PANIC',
      title: '荒诞收场：一场因邋遢与直播引发的围剿',
      subtitle: '没有惊天阴谋，只有喧嚣、误解与顺水推舟',
      epilogue:
        '当你把所有夸张的猜测逐一剔除，留下的真相荒诞得令人发笑：少年主播的公开地址、满屋的咖啡杯与星盘，令前房东确信地下室藏着邪教；一通世俗的报警电话，恰好撞上了公园雕像的崩裂。高层顺水推舟，而无名者就这样在众声喧哗中烟消云散。' +
        expansionPostscript,
      coherenceGrade,
      verifiedLinksCount: consistentLinks,
      verifiedSubCount,
      verifiedExtendedCount,
    };
  }

  if (t3 === 't3_captain') {
    return {
      code: 'ENDING V · SMUGGLER’S TIDE',
      title: '雾海交易：旧船长的双面航线',
      subtitle: '救你出逃的货船，也运走了出卖无名者的密件',
      epilogue:
        '货舱汽水箱下的账页补上了最后一块拼图。曾唯一对组织动过真格的船长，在看透众人的胡闹后转入走私行当；他既拉了你一把，也在暗潮中用旧组织的秘密换取航道平安。汽笛拉响，你站在甲板上回望雾钟镇——在这里，每个人都在出售自己曾相信过的东西。' +
        expansionPostscript,
      coherenceGrade,
      verifiedLinksCount: consistentLinks,
      verifiedSubCount,
      verifiedExtendedCount,
    };
  }

  return {
    code: 'ENDING VI · MOSAIC OF FOGBELL',
    title: '雾钟拼图：无人清白的罗生门',
    subtitle: `从「${TRUTH_MAP.TRUTH_0.targets.find((x) => x.id === t0)?.label ?? '疑云'}」到「${TRUTH_MAP.TRUTH_3.targets.find((x) => x.id === t3)?.label ?? '收网'}」，真相由多股暗流共同写就`,
    epilogue:
      `你在雾钟档案中记录下了一条错综复杂的轨迹：${TRUTH_MAP.TRUTH_1.targets.find((x) => x.id === t1)?.verdictTitle ?? '路线分歧'}撕开了组织的缝隙，而内部暗涌与外部推手共同完成了这场围剿。城市仍在下雨，没有人能替你决定这份档案的最终重量——但至少这一次，所有证词都已归位。` +
      expansionPostscript,
    coherenceGrade,
    verifiedLinksCount: consistentLinks,
    verifiedSubCount,
    verifiedExtendedCount,
  };
}

// =====================================================================
// FOUNTAIN NPC DIRECTORY METADATA
// =====================================================================

export const FOUNTAIN_NPC_META: Record<string, { intro: string; past: string; monogram: string }> = {
  好友: { intro: '与主角并肩同行的挚友，总在危机前后出现。', past: '两人曾有过未曾明说的旧日过节。', monogram: '友' },
  邻居: { intro: '住在院墙一侧的暴躁住户。', past: '前日刚因琐事与主角发生争吵。', monogram: '邻' },
  '37岁职业占星师': { intro: '执着于外星长寿论的占星师，收费五百金。', past: '因主张遭冷遇而在地库积攒怨气。', monogram: '星' },
  '59岁候补法官': { intro: '急于转正的老书记员，常随身携带录音机。', past: '长期在地库外围观察成员动向。', monogram: '法' },
  '13岁游戏主播': { intro: '把秘密组织当成流量秀场的少年主播。', past: '为吸引观众公开过线下地址。', monogram: '播' },
  阴谋论博客主持人: { intro: '深信高层靠器官移植延续寿命的博主。', past: '长期在边缘论坛撰写惊悚文章。', monogram: '博' },
  '42岁失业哲学博士': { intro: '等待官方课题获批的落魄学者。', past: '爆炸案前夜账户突然收到一笔巨款。', monogram: '哲' },
  牙医: { intro: '热衷免费现磨咖啡的佛系地库常客。', past: '对政治与行动毫无野心。', monogram: '牙' },
  Anta: { intro: '保守党领袖，锋芒毕露的政治操盘手。', past: '在首相竞选中与主角母亲针锋相对。', monogram: 'A' },
  母亲: { intro: '创新党领袖，冷静威严的城市掌权者。', past: '从未记住主角生日，却对秩序寸步不让。', monogram: '母' },
  前房东: { intro: '曾出租地库空间的物业业主。', past: '因环境邋遢与古怪聚会怀疑其为邪教。', monogram: '房' },
  船长: { intro: '驾驶老旧货船穿梭雾海的走私客。', past: '无名者早期成员，对组织胡闹心灰意冷后退出。', monogram: '船' },
};
