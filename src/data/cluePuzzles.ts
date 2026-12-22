import type { MapId } from './crpgWorld';

export type PuzzleMechanicKind =
  | 'dial_lock'
  | 'mechanical_switch'
  | 'fragment_assemble'
  | 'cipher_tune';

export interface BaseCluePuzzleDef {
  id: string;
  mapId: MapId;
  entityId: string;
  dialogueId: string;
  title: string;
  subtitle: string;
  kind: PuzzleMechanicKind;
  inscription: string;
  instructions: string;
  hints: [string, string, string];
  solvedNote: string;
  rewardClues: number[];
  rewardCoins: number;
  unlocksHarbor?: boolean;
}

export interface DialLockPuzzleDef extends BaseCluePuzzleDef {
  kind: 'dial_lock';
  wheelLabels: string[];
  wheelOptions: string[][];
  initialValues: string[];
  targetValues: string[];
  visualTheme: 'brass_padlock' | 'astrolabe' | 'sewer_wheel';
}

export interface MechanicalSwitchPuzzleDef extends BaseCluePuzzleDef {
  kind: 'mechanical_switch';
  switchLabels: string[];
  initialStates: boolean[];
  targetStates: boolean[];
  /** Each entry lists the switch indices flipped when pressing switch i */
  couplings: number[][];
  visualTheme: 'cabinet_bolts' | 'power_breakers';
}

export interface FragmentPieceMeta {
  id: number;
  label: string;
  caption: string;
  codeMark: string;
}

export interface FragmentAssemblePuzzleDef extends BaseCluePuzzleDef {
  kind: 'fragment_assemble';
  mode: 'rotate' | 'swap';
  pieces: [FragmentPieceMeta, FragmentPieceMeta, FragmentPieceMeta, FragmentPieceMeta];
  /** For 'rotate': starting quarter-turn count (0..3); goal is all 0 */
  initialRotations?: [number, number, number, number];
  /** For 'swap': starting order permutation of [0,1,2,3]; goal is [0,1,2,3] */
  initialOrder?: [number, number, number, number];
  visualTheme: 'wax_seal' | 'bank_receipt' | 'granite_plaque' | 'old_photo';
}

export interface CipherTunePuzzleDef extends BaseCluePuzzleDef {
  kind: 'cipher_tune';
  mode: 'cipher' | 'tune';
  /** For 'cipher': reference mapping note & keypad options */
  cipherPrompt?: string;
  cipherTable?: { raw: string; note: string }[];
  keypadOptions?: string[];
  targetCode?: string[];
  /** For 'tune': dual analog frequency/speed dials */
  freqLabel?: string;
  freqMin?: number;
  freqMax?: number;
  freqStep?: number;
  initialFreq?: number;
  targetFreq?: number;
  speedLabel?: string;
  speedOptions?: number[];
  initialSpeed?: number;
  targetSpeed?: number;
  transcriptOnSolve?: string;
}

export type CluePuzzleDef =
  | DialLockPuzzleDef
  | MechanicalSwitchPuzzleDef
  | FragmentAssemblePuzzleDef
  | CipherTunePuzzleDef;

export const CLUE_PUZZLES: CluePuzzleDef[] = [
  // =====================================================================
  // YARD — 旧院与雾钟街角（3 个解密）
  // =====================================================================
  {
    id: 'puz_yard_lock',
    mapId: 'yard',
    entityId: 'ent_puz_yard_lock',
    dialogueId: 'dlg_puz_yard_lock',
    title: '车棚铜质挂锁',
    subtitle: '黄铜四位拨轮锁',
    kind: 'dial_lock',
    visualTheme: 'brass_padlock',
    inscription: '木箱侧壁刻着粉笔小字：“北巷修车旧账 · 零七月廿四日”。',
    instructions: '拨动四枚黄铜滚轮，对准箱侧记录的四位失修日期。',
    wheelLabels: ['月十位', '月个位', '日十位', '日个位'],
    wheelOptions: [
      ['0', '1', '2', '3'],
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      ['0', '1', '2', '3'],
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    ],
    initialValues: ['0', '0', '0', '0'],
    targetValues: ['0', '7', '2', '4'],
    hints: [
      '刻痕写着具体的月份与日期，先填两位月份，再填两位日子。',
      '前两位代表“七月”，即 0 和 7。',
      '后两位代表“廿四日”（24），完整密码为 0 · 7 · 2 · 4。',
    ],
    solvedNote: '锁芯弹开，箱内夹着半截带泥的扳手与搬动脚踏车的草图。',
    rewardClues: [0],
    rewardCoins: 2,
  },
  {
    id: 'puz_yard_wax',
    mapId: 'yard',
    entityId: 'ent_puz_yard_wax',
    dialogueId: 'dlg_puz_yard_wax',
    title: '封缄蜡屑碎壳',
    subtitle: '物证旋转拼合',
    kind: 'fragment_assemble',
    mode: 'rotate',
    visualTheme: 'wax_seal',
    inscription: '四片沾着红蜡的碎壳落在石阶边，断口与徽纹刚好拼成一个圆。',
    instructions: '点击任意碎片旋转 90°，将四片圆弧与红蜡接缝全部朝向中心复原。',
    pieces: [
      { id: 0, label: '左上裂片', caption: '弧纹朝右下', codeMark: 'I' },
      { id: 1, label: '右上裂片', caption: '蜡滴朝左下', codeMark: 'II' },
      { id: 2, label: '左下裂片', caption: '蛋壳朝右上', codeMark: 'III' },
      { id: 3, label: '右下裂片', caption: '刻线朝左上', codeMark: 'IV' },
    ],
    initialRotations: [1, 2, 3, 1],
    hints: [
      '观察每块碎片上亮色弧线与暗红蜡斑，它们应当围在拼图正中央。',
      '点击外框虚线标红的碎片，每按一次顺时针旋转 90°。',
      '将四块碎片都转到“已对齐”绿色标记状态（方向 0°）即可完成拼合。',
    ],
    solvedNote: '四片残壳扣合严密，断口上的蜡屑纹路与你手头的封缄印章如出一辙。',
    rewardClues: [2],
    rewardCoins: 2,
  },
  {
    id: 'puz_yard_phone',
    mapId: 'yard',
    entityId: 'ent_puz_yard_phone',
    dialogueId: 'dlg_puz_yard_phone',
    title: '公用电话暗语便签',
    subtitle: '拨号盘移位破译',
    kind: 'cipher_tune',
    mode: 'cipher',
    inscription: '投币箱贴着一张旧便签：“接线员防偷听规则——每个数字顺移一格”。',
    instructions: '将原码 8 · 6 · 1 · 4 逐位加 1，在下方按键上按顺序敲出真正的回拨号。',
    cipherPrompt: '待译原码：8 · 6 · 1 · 4（规则：每位 +1）',
    cipherTable: [
      { raw: '8 → ?', note: '顺移一格' },
      { raw: '6 → ?', note: '顺移一格' },
      { raw: '1 → ?', note: '顺移一格' },
      { raw: '4 → ?', note: '顺移一格' },
    ],
    keypadOptions: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    targetCode: ['9', '7', '2', '5'],
    hints: [
      '按便签规则，把原码 8、6、1、4 每一个数字都各自加上 1。',
      '前两位是 9 和 7，对应昨晚争吵前打进来的外线号码。',
      '完整回拨码为 9 · 7 · 2 · 5，按顺序点选四个数字键即可。',
    ],
    solvedNote: '话筒里传来沙哑的旧录音回执：争吵发生时脚踏车确实还停在院内。',
    rewardClues: [1],
    rewardCoins: 2,
  },

  // =====================================================================
  // CELLAR — 无名者地库（4 个解密）
  // =====================================================================
  {
    id: 'puz_cel_tape',
    mapId: 'cellar',
    entityId: 'ent_puz_cel_tape',
    dialogueId: 'dlg_puz_cel_tape',
    title: '便携录音机调谐',
    subtitle: '双拨轮频率与带速对齐',
    kind: 'cipher_tune',
    mode: 'tune',
    inscription: '磁带仓贴着窄纸条：“老书记员偷录档位——中频八八，中速四五”。',
    instructions: '调整主频段与磁带转速两枚拨轮，消除杂音让清晰度达到 100%。',
    freqLabel: '主频段 (MHz)',
    freqMin: 72,
    freqMax: 104,
    freqStep: 4,
    initialFreq: 76,
    targetFreq: 88,
    speedLabel: '磁带转速 (RPM)',
    speedOptions: [16, 33, 45, 78],
    initialSpeed: 16,
    targetSpeed: 45,
    transcriptOnSolve: '“……只要交出这几段激进发言，书记员位置就能提前转正……”',
    hints: [
      '纸条上写明了两个关键数值，先把上方主频段拨到 88 附近。',
      '清晰度波形变得平缓时，再切换下方的磁带转速挡位。',
      '将主频段调至 88 MHz、磁带转速选为 45 RPM 即可听清全文。',
    ],
    solvedNote: '磁带啸叫散去，清晰录下了候补法官在地库偷录的发言与野心。',
    rewardClues: [10],
    rewardCoins: 3,
  },
  {
    id: 'puz_cel_cabinet',
    mapId: 'cellar',
    entityId: 'ent_puz_cel_cabinet',
    dialogueId: 'dlg_puz_cel_cabinet',
    title: '铁皮档案柜暗锁',
    subtitle: '四枚联动机械锁舌',
    kind: 'mechanical_switch',
    visualTheme: 'cabinet_bolts',
    inscription: '柜门铭牌刻着联动规程：甲↔乙、乙↔甲丙、丙↔乙丁、丁↔丙。',
    instructions: '扳动黄铜掣钮，让全部四枚锁舌同时进入“已归位”状态即可拉开暗格。',
    switchLabels: ['甲', '乙', '丙', '丁'],
    initialStates: [false, false, true, false],
    targetStates: [true, true, true, true],
    couplings: [
      [0, 1],
      [0, 1, 2],
      [1, 2, 3],
      [2, 3],
    ],
    hints: [
      '每次按下一枚掣钮会同时带动相邻锁舌翻转，先观察哪些目前未归位。',
      '从初始状态出发，先按下中间偏左的「乙」掣钮。',
      '按「乙」后甲、乙归位且丙暂开，再按最右侧的「丁」即可全部锁齐。',
    ],
    solvedNote: '四枚锁舌齐声弹入卡槽，值班表后掉出老书记员连续四晚蹲守门廊的记录。',
    rewardClues: [11],
    rewardCoins: 3,
  },
  {
    id: 'puz_cel_receipt',
    mapId: 'cellar',
    entityId: 'ent_puz_cel_receipt',
    dialogueId: 'dlg_puz_cel_receipt',
    title: '撕碎的银行回执',
    subtitle: '物证交换拼合',
    kind: 'fragment_assemble',
    mode: 'swap',
    visualTheme: 'bank_receipt',
    inscription: '纸篓里拾出四片带编号水渍的回执残片，上面隐约可见大额进账日期。',
    instructions: '依次点击两块纸片交换位置，按“壹→贰→叁→肆”排回原样。',
    pieces: [
      { id: 0, label: '汇款行头', caption: '雾钟商业银行', codeMark: '壹' },
      { id: 1, label: '收款姓名', caption: '哲学博士账户', codeMark: '贰' },
      { id: 2, label: '进账日期', caption: '爆炸案前一日', codeMark: '叁' },
      { id: 3, label: '入账金额', caption: '匿名巨额汇款', codeMark: '肆' },
    ],
    initialOrder: [2, 0, 3, 1],
    hints: [
      '先点击想移动的碎片，再点击目标位置，两片纸就会互换。',
      '第一行应依次是「壹 汇款行头」和「贰 收款姓名」。',
      '按左上到右下顺序排成：壹 → 贰 → 叁 → 肆。',
    ],
    solvedNote: '回执严丝合缝地显现出一笔爆炸案前一天打入哲学博士账户的巨款。',
    rewardClues: [17],
    rewardCoins: 3,
  },
  {
    id: 'puz_cel_astrolabe',
    mapId: 'cellar',
    entityId: 'ent_puz_cel_astrolabe',
    dialogueId: 'dlg_puz_cel_astrolabe',
    title: '黄铜星盘暗匣',
    subtitle: '三环星象拨轮',
    kind: 'dial_lock',
    visualTheme: 'astrolabe',
    inscription: '占星师在星盘内盖写着歪扭批注：“月挂星辰之上，晨日落于风前”。',
    instructions: '旋转三环星象拨轮，依序排成暗匣铭文所指的三枚星象。',
    wheelLabels: ['外环', '中环', '内环'],
    wheelOptions: [
      ['日', '月', '辰', '风'],
      ['日', '月', '辰', '风'],
      ['日', '月', '辰', '风'],
    ],
    initialValues: ['日', '日', '风'],
    targetValues: ['月', '辰', '日'],
    hints: [
      '铭文按从外到内暗示了三枚主星象的先后顺序。',
      '“月挂星辰之上”指外环为「月」、中环为「辰」。',
      '内环对准「日」，完整排列为：月 · 辰 · 日。',
    ],
    solvedNote: '暗匣底板弹开，露出兜售五百金星盘的价目单与一封充满怨怼的怒骂草稿。',
    rewardClues: [7, 8],
    rewardCoins: 3,
  },

  // =====================================================================
  // PARK — 钟楼公园与下水道口（4 个解密：3 新增 + 1 升级下水道闸机）
  // =====================================================================
  {
    id: 'puz_park_statue',
    mapId: 'park',
    entityId: 'ent_puz_park_statue',
    dialogueId: 'dlg_puz_park_statue',
    title: '爆裂石碑残块',
    subtitle: '物证交换拼合',
    kind: 'fragment_assemble',
    mode: 'swap',
    visualTheme: 'granite_plaque',
    inscription: '警戒线内散落四块刻字石板，背面似乎黏着一张被压扁的退租通知。',
    instructions: '点击任意两块石碑交换位置，复原“甲→乙→丙→丁”铭文顺序。',
    pieces: [
      { id: 0, label: '碑首纪年', caption: '一九四八年秋', codeMark: '甲' },
      { id: 1, label: '底座刻痕', caption: '非标准装药点', codeMark: '乙' },
      { id: 2, label: '夹层纸角', caption: '物业驱逐公章', codeMark: '丙' },
      { id: 3, label: '署名残字', caption: '前房东退租令', codeMark: '丁' },
    ],
    initialOrder: [3, 2, 0, 1],
    hints: [
      '对照右上角的甲、乙、丙、丁铭文序数交换石块位置。',
      '第一排左为「甲」，右为「乙」。',
      '正确顺序为左上「甲」、右上「乙」、左下「丙」、右下「丁」。',
    ],
    solvedNote: '石碑拼齐后露出背面密封袋——前房东早在风波前便单方面发出了退租令。',
    rewardClues: [29],
    rewardCoins: 3,
  },
  {
    id: 'puz_park_cipher',
    mapId: 'park',
    entityId: 'ent_puz_park_cipher',
    dialogueId: 'dlg_puz_park_cipher',
    title: '报箱加密号外',
    subtitle: '发稿暗码破译',
    kind: 'cipher_tune',
    mode: 'cipher',
    inscription: '剪报页脚印着校对暗记：“防泄密偏移——每格数字回退两档”。',
    instructions: '将原印码 5 · 8 · 3 · 6 逐位减 2，敲出保守党新闻稿的真实发稿编号。',
    cipherPrompt: '原印暗码：5 · 8 · 3 · 6（规则：每位 -2）',
    cipherTable: [
      { raw: '5 → ?', note: '回退两档' },
      { raw: '8 → ?', note: '回退两档' },
      { raw: '3 → ?', note: '回退两档' },
      { raw: '6 → ?', note: '回退两档' },
    ],
    keypadOptions: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    targetCode: ['3', '6', '1', '4'],
    hints: [
      '把原印码的每一位数字都各自减去 2。',
      '前两位分别是 5-2=3 与 8-2=6。',
      '完整发稿编号为 3 · 6 · 1 · 4，证明通稿早在爆炸后几小时内便已备妥。',
    ],
    solvedNote: '电传核对成功：保守党媒体确实在雕像案发生数小时内就抛出了定性号外。',
    rewardClues: [23],
    rewardCoins: 3,
  },
  {
    id: 'puz_park_watch',
    mapId: 'park',
    entityId: 'ent_puz_park_watch',
    dialogueId: 'dlg_puz_park_watch',
    title: '钟楼电表闸盒',
    subtitle: '环形联动闸刀',
    kind: 'mechanical_switch',
    visualTheme: 'power_breakers',
    inscription: '检修牌标明四闸成环联动：每合拉一闸，将同步切换它和顺时针下一闸。',
    instructions: '扳动四枚铸铁闸刀，使全部四路供电指示同时进入“通电”状态。',
    switchLabels: ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'],
    initialStates: [false, true, false, true],
    targetStates: [true, true, true, true],
    couplings: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
    hints: [
      '闸刀按 Ⅰ→Ⅱ→Ⅲ→Ⅳ→Ⅰ 成环联动，注意目前只有 Ⅰ 和 Ⅲ 处于断电状态。',
      '尝试先扳动 Ⅰ 号闸刀，看哪两路被同时翻转。',
      '依次扳动「Ⅰ」和「Ⅱ」（或「Ⅲ」和「Ⅳ」）即可让四路同时通电。',
    ],
    solvedNote: '扩音箱发出低沉嗡鸣，重播出了母亲那句冷峻的“法律会给出答案”电视访谈。',
    rewardClues: [27],
    rewardCoins: 3,
  },
  {
    id: 'puz_park_sewer',
    mapId: 'park',
    entityId: 'ent_park_sewer',
    dialogueId: 'dlg_park_sewer',
    title: '下水道检修闸',
    subtitle: '铸铁手轮序锁',
    kind: 'dial_lock',
    visualTheme: 'sewer_wheel',
    inscription: '管壁刻着维修工留下的湿痕：“水滴 → 齿轮 → 月亮”。',
    instructions: '转动三枚铸铁手轮标记，按管壁顺序对准“水滴 · 齿轮 · 月亮”。',
    wheelLabels: ['左闸轮', '中闸轮', '右闸轮'],
    wheelOptions: [
      ['水滴', '齿轮', '月亮'],
      ['水滴', '齿轮', '月亮'],
      ['水滴', '齿轮', '月亮'],
    ],
    initialValues: ['齿轮', '月亮', '水滴'],
    targetValues: ['水滴', '齿轮', '月亮'],
    hints: [
      '对照管壁刻痕，从左至右排布三个自然与机械符号。',
      '左侧第一枚应当对准「水滴」。',
      '完整顺序为：水滴 → 齿轮 → 月亮。',
    ],
    solvedNote: '铁闸沉闷升起，通往雾海码头与走私货船的排水暗渠终于敞开。',
    rewardClues: [],
    rewardCoins: 2,
    unlocksHarbor: true,
  },

  // =====================================================================
  // HARBOR — 雾海码头与走私货船（3 个解密）
  // =====================================================================
  {
    id: 'puz_harb_crate',
    mapId: 'harbor',
    entityId: 'ent_puz_harb_crate',
    dialogueId: 'dlg_puz_harb_crate',
    title: '汽水箱铜扣暗锁',
    subtitle: '四位货柜密码轮',
    kind: 'dial_lock',
    visualTheme: 'brass_padlock',
    inscription: '货单铅笔小字：“吃水三尺，五号泊位，封船日一九”。',
    instructions: '拨动汽水箱底层的四枚铜质转轮，输入对应的航运暗码。',
    wheelLabels: ['吃水尺', '泊位号', '年份十位', '年份个位'],
    wheelOptions: [
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    ],
    initialValues: ['0', '0', '0', '0'],
    targetValues: ['3', '5', '1', '9'],
    hints: [
      '把货单里的四个关键数字按阅读顺序依次填进四个转轮。',
      '前两位分别是吃水「3」尺与「5」号泊位。',
      '后两位是「1」和「9」，完整密码为 3 · 5 · 1 · 9。',
    ],
    solvedNote: '箱底夹板弹起，汽水瓶下果然藏着违禁走私货与密件转运单。',
    rewardClues: [34],
    rewardCoins: 4,
  },
  {
    id: 'puz_harb_photo',
    mapId: 'harbor',
    entityId: 'ent_puz_harb_photo',
    dialogueId: 'dlg_puz_harb_photo',
    title: '泛黄旧合影残片',
    subtitle: '物证旋转拼合',
    kind: 'fragment_assemble',
    mode: 'rotate',
    visualTheme: 'old_photo',
    inscription: '四块被折痕裁开的节日照片背面似乎留着一行铅笔小字。',
    instructions: '点击任意照片残片旋转 90°，将四块画面与折痕对齐成完整合影。',
    pieces: [
      { id: 0, label: '左上角', caption: '灯影与檐角', codeMark: 'A' },
      { id: 1, label: '右上角', caption: '笑意微凉', codeMark: 'B' },
      { id: 2, label: '左下角', caption: '铅笔前半句', codeMark: 'C' },
      { id: 3, label: '右下角', caption: '铅笔后半句', codeMark: 'D' },
    ],
    initialRotations: [2, 1, 3, 2],
    hints: [
      '转动每张残片，让内侧的红色对角折痕与暗色圆印朝向中心。',
      '注意带有绿色“已对齐”指示的碎片就已经摆正了。',
      '把全部四块照片都转至“已对齐”（0°），即可读出背面留言。',
    ],
    solvedNote: '背面铅笔字赫然写着：“也许最开始就是好友举报了你。”',
    rewardClues: [19],
    rewardCoins: 4,
  },
  {
    id: 'puz_harb_radio',
    mapId: 'harbor',
    entityId: 'ent_puz_harb_radio',
    dialogueId: 'dlg_puz_harb_radio',
    title: '加密电报机解码',
    subtitle: '短波双轮调谐',
    kind: 'cipher_tune',
    mode: 'tune',
    inscription: '舱壁备忘录：“午夜竞选密电频点一零四，节拍三三转”。',
    instructions: '微调短波频点与节拍拨轮，锁定密电波形至清晰度 100%。',
    freqLabel: '短波频点 (kHz)',
    freqMin: 84,
    freqMax: 116,
    freqStep: 4,
    initialFreq: 88,
    targetFreq: 104,
    speedLabel: '译码节拍 (RPM)',
    speedOptions: [16, 33, 45, 78],
    initialSpeed: 78,
    targetSpeed: 33,
    transcriptOnSolve: '“……首相竞选已至关键周，务必在黎明前将无名者丑闻坐实……”',
    hints: [
      '备忘录明确记下了两个调谐参数：频点 104 与节拍 33。',
      '先将上方短波频点一路拨至 104 kHz，观察波形变化。',
      '再将下方译码节拍选为 33 RPM 即可截获完整竞选密电。',
    ],
    solvedNote: '杂音瞬间褪去，你截获了围绕首相竞选展开的幕后收网指令。',
    rewardClues: [21],
    rewardCoins: 4,
  },
];

export const CLUE_PUZZLE_MAP: Record<string, CluePuzzleDef> = Object.fromEntries(
  CLUE_PUZZLES.map((p) => [p.id, p])
);

export const PUZZLE_BY_ENTITY_ID: Record<string, CluePuzzleDef> = Object.fromEntries(
  CLUE_PUZZLES.map((p) => [p.entityId, p])
);

export function getPuzzlesForMap(mapId: MapId): CluePuzzleDef[] {
  return CLUE_PUZZLES.filter((p) => p.mapId === mapId);
}
