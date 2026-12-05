/**
 * Phase 3: World Echo & Truth-Driven Reactivity Engine
 * Dynamically translates Truth Canvas verdicts, closed cross-case links,
 * four-faction standings, and irreversible Red Check scars into:
 * - Live NPC attitudes (allied / neutral / guarded / hostile)
 * - Contextual NPC reaction quotes when opening dialogue
 * - Global city-state echo bulletins shown in Tasks & Canvas HUD
 * - Dynamic 2d6 check difficulty modifiers
 */

import type { TimePhaseId } from './clockSchedule';
import type { FactionStandingRecord, WorldFactionId } from './rpgSystems';

export type NpcAttitudeLevel = 'allied' | 'neutral' | 'guarded' | 'hostile';

export interface NpcAttitudeResult {
  level: NpcAttitudeLevel;
  label: string;
  color: string;
  reason: string;
  /** Optional contextual reaction line spoken when player approaches */
  echoQuote?: string;
  /** Modifies check difficulty when negotiating with this NPC (-1 easier, +1/+2 harder) */
  checkDiffMod: number;
}

export interface WorldEchoBullet {
  id: string;
  title: string;
  sourceLabel: string;
  effectText: string;
  tone: 'amber' | 'verdigris' | 'crimson';
}

export interface WorldReactivityContext {
  verifiedTargetIds: Set<string>;
  consistentLinkCount: number;
  factions: FactionStandingRecord;
  attemptedRedChecks: Set<string>;
  failedRedChecks: Set<string>;
  worldScars: string[];
  timePhase: TimePhaseId;
}

/**
 * Evaluate live NPC attitude based on locked Truth Canvas targets,
 * faction standing, and irreversible Red Check history.
 */
export function evaluateNpcAttitude(
  entityId: string,
  ctx: WorldReactivityContext
): NpcAttitudeResult {
  const { verifiedTargetIds, consistentLinkCount, factions, failedRedChecks } = ctx;

  // 1. Neighbor (Yard)
  if (entityId === 'ent_yard_neighbor') {
    if (verifiedTargetIds.has('t0_neighbor')) {
      return {
        level: 'hostile',
        label: '敌视',
        color: '#c85a54',
        reason: '你在案卷 01 中将脚踏车破坏归罪于他',
        echoQuote: '“听说你到处把破车的事往我头上按？离我的门廊远点！”',
        checkDiffMod: 1,
      };
    }
    if (factions.alley_network >= 20) {
      return {
        level: 'allied',
        label: '松口',
        color: '#5a9a86',
        reason: '你在暗巷圈层颇有声望，他不敢轻慢',
        echoQuote: '“北巷最近风声紧，看在街面上的交情，你想问什么快说吧。”',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'guarded',
      label: '戒备',
      color: '#d4a359',
      reason: '昨日的口角让他仍心怀芥蒂',
      checkDiffMod: 0,
    };
  }

  // 2. 59-year-old Alternate Judge (Cellar)
  if (entityId === 'ent_cel_judge') {
    if (verifiedTargetIds.has('t2_judge') || failedRedChecks.has('c_judge_red_tape')) {
      return {
        level: 'hostile',
        label: '敌视',
        color: '#c85a54',
        reason: verifiedTargetIds.has('t2_judge')
          ? '你在案卷 03 中已将他锁定为司法内鬼'
          : '红检定冲突导致他把你记入司法黑名单',
        echoQuote: '“你已经把矛头指向司法系统了。你的每一句话，都会成为呈堂证供。”',
        checkDiffMod: 2,
      };
    }
    if (factions.city_hall >= 10) {
      return {
        level: 'allied',
        label: '赏识',
        color: '#5a9a86',
        reason: '你在市政厅与司法体系保有体面声望',
        echoQuote: '“看来你和那群喧哗的乌合之众不一样，尚懂程序与分寸。”',
        checkDiffMod: -1,
      };
    }
    if (verifiedTargetIds.has('t1_strike')) {
      return {
        level: 'guarded',
        label: '高度警觉',
        color: '#d4a359',
        reason: '你拍板的工潮罢工路线让他时刻准备收网',
        echoQuote: '“联手罢工？这已经越过言论界限了——别怪我不讲情面。”',
        checkDiffMod: 1,
      };
    }
    return {
      level: 'neutral',
      label: '审视',
      color: '#9aa6b2',
      reason: '正暗中观察地库里的每一位成员',
      checkDiffMod: 0,
    };
  }

  // 3. 42-year-old Unemployed Philosophy PhD (Cellar)
  if (entityId === 'ent_cel_phd') {
    if (verifiedTargetIds.has('t2_phd')) {
      return {
        level: 'hostile',
        label: '恐慌敌视',
        color: '#c85a54',
        reason: '你在案卷 03 中坐实了他倒卖名册换取黑金',
        echoQuote: '“别拿你的图谱定我的罪！没有那笔资助，谁在乎一个失业十年的哲学博士？”',
        checkDiffMod: 1,
      };
    }
    if (verifiedTargetIds.has('t1_academic')) {
      return {
        level: 'allied',
        label: '亲近',
        color: '#5a9a86',
        reason: '你在案卷 02 中采纳了他主张的学术研讨路线',
        echoQuote: '“还是你看得远——只要走上公共研讨的正轨，我们都能体面地被听见。”',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'guarded',
      label: '防备',
      color: '#d4a359',
      reason: '极度护着口袋里的银行回执与资助文件',
      checkDiffMod: 0,
    };
  }

  // 4. 37-year-old Astrologer (Cellar)
  if (entityId === 'ent_cel_astro') {
    if (verifiedTargetIds.has('t0_crow') || factions.fogbell_order >= 25) {
      return {
        level: 'allied',
        label: '狂热信任',
        color: '#5a9a86',
        reason: '你接纳了黑鸦异象或深得雾钟旧会信赖',
        echoQuote: '“星盘果然没有骗我！你才是唯一能听懂凶兆的人。”',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'neutral',
      label: '神经质',
      color: '#9aa6b2',
      reason: '因被众人嘲笑而紧攥着黄铜星盘',
      checkDiffMod: 0,
    };
  }

  // 5. 13-year-old Streamer (Cellar)
  if (entityId === 'ent_cel_streamer') {
    if (verifiedTargetIds.has('t1_street')) {
      return {
        level: 'allied',
        label: '兴奋配合',
        color: '#5a9a86',
        reason: '你力推街头公开动员，让他觉得自己成了头条功臣',
        echoQuote: '“老大英明！直播间在线破千啦，你想查哪条后台私信我直接给你看！”',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'neutral',
      label: '亢奋',
      color: '#9aa6b2',
      reason: '沉迷流量与弹幕，尚未意识到危险',
      checkDiffMod: 0,
    };
  }

  // 6. Best Friend (Yard phone / Cellar / Harbor)
  if (
    entityId === 'ent_yard_friend_phone' ||
    entityId === 'ent_cel_friend' ||
    entityId === 'ent_harbor_friend'
  ) {
    if (verifiedTargetIds.has('t2_friend') || failedRedChecks.has('c_hf_red_press')) {
      return {
        level: 'hostile',
        label: '决裂冰冷',
        color: '#c85a54',
        reason: verifiedTargetIds.has('t2_friend')
          ? '你在案卷 03 中将最亲近的他钉死为内鬼'
          : '甲板上的不可逆红检定对峙彻底撕裂了旧谊',
        echoQuote: '“既然你的档案已经判了我死刑，那就别再端着热茶假装寒暄了。”',
        checkDiffMod: 2,
      };
    }
    if (verifiedTargetIds.has('t0_friend')) {
      return {
        level: 'guarded',
        label: '心防已筑',
        color: '#d4a359',
        reason: '你在案卷 01 怀疑是他破坏了脚踏车',
        echoQuote: '“啧，从院子那辆破车开始，你就一直在用侦探的尺子量我呢。”',
        checkDiffMod: 1,
      };
    }
    if (consistentLinkCount >= 2 && factions.fogbell_order >= 20) {
      return {
        level: 'allied',
        label: '默契相托',
        color: '#5a9a86',
        reason: '你在图谱中维护了多重因果闭环，赢得了他的敬意',
        echoQuote: '“你的真相图谱比雾钟镇的警察局清醒十倍。走吧，我陪你看到底。”',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'neutral',
      label: '捉摸不定',
      color: '#9aa6b2',
      reason: '总用半真半假的玩笑试探你的底线',
      checkDiffMod: 0,
    };
  }

  // 7. Cargo Ship Captain (Harbor)
  if (entityId === 'ent_harbor_captain') {
    if (factions.port_union >= 15 || factions.alley_network >= 20) {
      return {
        level: 'allied',
        label: '信赖老友',
        color: '#5a9a86',
        reason: '港务工会或暗巷走私网的声望令他敞开心扉',
        echoQuote: '“码头上下都在传你的名字。上船吧，货舱里的账本和密件随你翻。”',
        checkDiffMod: -2,
      };
    }
    if (consistentLinkCount >= 2) {
      return {
        level: 'allied',
        label: '敬重',
        color: '#5a9a86',
        reason: '你已闭环多条跨案关联，他看出你并非泛泛之辈',
        echoQuote: '“能把这么多碎片严丝合缝拼在一起的人，配得上听完这艘船的秘密。”',
        checkDiffMod: -1,
      };
    }
    if (factions.city_hall >= 15) {
      return {
        level: 'guarded',
        label: '戒备',
        color: '#d4a359',
        reason: '你与市政厅走得太近，令走私船长不得不提防',
        echoQuote: '“听说你跟市政厅和司法部很谈得来？离我的汽水箱远点。”',
        checkDiffMod: 1,
      };
    }
    return {
      level: 'neutral',
      label: '观望',
      color: '#9aa6b2',
      reason: '昔日无名者旧部，正评估你是否值得托付',
      checkDiffMod: 0,
    };
  }

  // 8. Park Bystanders
  if (entityId === 'ent_park_blogger') {
    if (consistentLinkCount >= 1) {
      return {
        level: 'allied',
        label: '佩服',
        color: '#5a9a86',
        reason: '你的跨案推演让阴谋论者叹为观止',
        checkDiffMod: -1,
      };
    }
    return {
      level: 'neutral',
      label: '围观',
      color: '#9aa6b2',
      reason: '在警戒线外低声传播小道消息',
      checkDiffMod: 0,
    };
  }

  return {
    level: 'neutral',
    label: '中立',
    color: '#9aa6b2',
    reason: '常态交互对象',
    checkDiffMod: 0,
  };
}

/**
 * Derive active World Echo bulletins showing how the Truth Canvas,
 * faction standing, and irreversible Red Check outcomes are visibly
 * reshaping Fogbell Town.
 */
export function buildWorldEchoes(ctx: WorldReactivityContext): WorldEchoBullet[] {
  const echoes: WorldEchoBullet[] = [];
  const { verifiedTargetIds, consistentLinkCount, factions, worldScars } = ctx;

  if (consistentLinkCount >= 1) {
    echoes.push({
      id: 'echo_links',
      title: `真相图谱闭环震慑（${consistentLinkCount} 条一致关联）`,
      sourceLabel: '真相图谱联动',
      effectText:
        consistentLinkCount >= 3
          ? '已解锁终局级【真相闭环质证】对话，可直接击穿博士、船长与好友的心理防线。'
          : consistentLinkCount >= 2
          ? '已解锁博士与船长的【真相闭环质证】免检定选项，并降低船长交涉难度。'
          : '已解锁哲学博士的【真相闭环质证】免检定对质选项。',
      tone: 'verdigris',
    });
  }

  if (verifiedTargetIds.has('t1_strike')) {
    echoes.push({
      id: 'echo_strike',
      title: '港务工潮蓄势 · 市政警网收紧',
      sourceLabel: '案卷 02 · 工潮罢工',
      effectText: '港务工会好感飙升（码头暗道更易打通），但候补法官对你的警觉度上升（检定难度 +1）。',
      tone: 'amber',
    });
  } else if (verifiedTargetIds.has('t1_academic')) {
    echoes.push({
      id: 'echo_academic',
      title: '象牙塔议程 · 学者放松警惕',
      sourceLabel: '案卷 02 · 学术思辨',
      effectText: '哲学博士转为亲近态度（检定难度 -1），市政厅对无名者的戒备略有缓和。',
      tone: 'verdigris',
    });
  } else if (verifiedTargetIds.has('t1_street')) {
    echoes.push({
      id: 'echo_street',
      title: '公屏舆论发酵 · 街头耳目倍增',
      sourceLabel: '案卷 02 · 街头动员',
      effectText: '13岁主播主动配合披露后台私信，雾钟旧会声望上涨，但地库暴露速度加快。',
      tone: 'amber',
    });
  }

  if (verifiedTargetIds.has('t2_judge')) {
    echoes.push({
      id: 'echo_judge_exposed',
      title: '司法暗桩曝光 · 体制反扑',
      sourceLabel: '案卷 03 · 锁定候补法官',
      effectText: '候补法官转为敌视（交涉难度 +2），但雾钟旧会与货船船长对你敞开更多密件线索。',
      tone: 'crimson',
    });
  }

  if (verifiedTargetIds.has('t2_friend')) {
    echoes.push({
      id: 'echo_friend_rift',
      title: '挚友彻底摊牌 · 信任冰封',
      sourceLabel: '案卷 03 · 锁定好友',
      effectText: '好友在雾海货船甲板进入决裂戒备状态，开启专属终局质询线。',
      tone: 'crimson',
    });
  }

  if (factions.port_union >= 15) {
    echoes.push({
      id: 'echo_union_pass',
      title: '港务工会通行默契',
      sourceLabel: `港务工会声望 +${factions.port_union}`,
      effectText: '可凭工会人脉直接绕开公园下水道机关直抵雾海码头，且货船船长检定难度 -2。',
      tone: 'verdigris',
    });
  }

  if (factions.city_hall <= -25) {
    echoes.push({
      id: 'echo_wanted',
      title: '市政厅重点布控名单',
      sourceLabel: `市政厅声望 ${factions.city_hall}`,
      effectText: '警务巡逻在公园与暗渠加紧盘查，但暗巷与旧会成员视你为不可妥协的孤胆调查员。',
      tone: 'crimson',
    });
  }

  worldScars.forEach((scar, idx) => {
    echoes.push({
      id: `echo_scar_${idx}`,
      title: `不可逆印记：${scar}`,
      sourceLabel: '红检定后果',
      effectText: '该次高风险决断的代价已永久刻入雾钟档案，将影响涉事人物态度与终局评价。',
      tone: 'crimson',
    });
  });

  return echoes;
}

export function getFactionName(id: WorldFactionId): string {
  switch (id) {
    case 'city_hall':
      return '市政厅';
    case 'port_union':
      return '港务工会';
    case 'alley_network':
      return '暗巷线人';
    case 'fogbell_order':
      return '雾钟旧会';
  }
}
