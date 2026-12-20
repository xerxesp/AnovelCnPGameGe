import protagonistPrintImg from '../assets/images/print_protagonist_1796545563645.jpg';
import neighborPrintImg from '../assets/images/print_neighbor_1796545564573.jpg';
import streamerPrintImg from '../assets/images/print_streamer_1796545570235.jpg';
import bloggerPrintImg from '../assets/images/print_blogger_1796545576217.jpg';
import motherPrintImg from '../assets/images/print_mother_1796545573671.jpg';
import antaPrintImg from '../assets/images/print_anta_1796545572736.jpg';
import merchantPrintImg from '../assets/images/print_clue_merchant_1797689180166.jpg';

import friendImg from '../assets/images/print_friend_1797690803971.jpg';
import judgeImg from '../assets/images/print_judge_1797690802936.jpg';
import phdImg from '../assets/images/print_phd_1797690803789.jpg';
import captainImg from '../assets/images/print_captain_1797690804458.jpg';
import astrologerImg from '../assets/images/print_astrologer_1797690805644.jpg';
import patrolPolicePortraitImg from '../assets/images/patrol_police_portrait_1797775618303.jpg';
import elitePolicePortraitImg from '../assets/images/elite_police_portrait_1797776452244.jpg';

export interface PortraitAsset {
  src?: string;
  alt: string;
  monogram: string;
  accent: string;
  title: string;
  /** Apply subtle 1940s woodblock halftone ink harmonization for painterly portraits */
  harmonizePrint?: boolean;
}

export const PROTAGONIST_PORTRAIT: PortraitAsset = {
  src: protagonistPrintImg,
  alt: '无名调查员 1940s 版画拼贴立绘',
  monogram: '查',
  accent: '#8c2e26',
  title: '雾钟夜行调查员',
  harmonizePrint: false,
};

const PORTRAIT_BY_ENTITY: Record<string, PortraitAsset> = {
  ent_yard_friend_phone: {
    src: friendImg,
    alt: '好友 1940s 版画拼贴立绘',
    monogram: '友',
    accent: '#8c2e26',
    title: '好友',
    harmonizePrint: false,
  },
  ent_cel_friend: {
    src: friendImg,
    alt: '好友 1940s 版画拼贴立绘',
    monogram: '友',
    accent: '#8c2e26',
    title: '好友',
    harmonizePrint: false,
  },
  ent_harbor_friend: {
    src: friendImg,
    alt: '好友 1940s 版画拼贴立绘',
    monogram: '友',
    accent: '#8c2e26',
    title: '好友',
    harmonizePrint: false,
  },
  ent_yard_neighbor: {
    src: neighborPrintImg,
    alt: '北巷邻居 1940s 版画立绘',
    monogram: '邻',
    accent: '#a37528',
    title: '北巷邻居',
    harmonizePrint: false,
  },
  ent_cel_judge: {
    src: judgeImg,
    alt: '59岁候补法官 1940s 版画拼贴立绘',
    monogram: '法',
    accent: '#3e5e6d',
    title: '59岁候补法官',
    harmonizePrint: false,
  },
  ent_cel_phd: {
    src: phdImg,
    alt: '42岁失业哲学博士 1940s 版画拼贴立绘',
    monogram: '哲',
    accent: '#3c6652',
    title: '42岁失业哲学博士',
    harmonizePrint: false,
  },
  ent_harbor_captain: {
    src: captainImg,
    alt: '货船船长 1940s 版画拼贴立绘',
    monogram: '船',
    accent: '#3e5e6d',
    title: '货船船长',
    harmonizePrint: false,
  },
  ent_cel_astro: {
    src: astrologerImg,
    alt: '37岁职业占星师 1940s 版画拼贴立绘',
    monogram: '星',
    accent: '#6d4e7d',
    title: '37岁职业占星师',
    harmonizePrint: false,
  },
  ent_cel_streamer: {
    src: streamerPrintImg,
    alt: '13岁游戏主播 1940s 版画拼贴立绘',
    monogram: '播',
    accent: '#8c2e26',
    title: '13岁游戏主播',
    harmonizePrint: false,
  },
  ent_park_blogger: {
    src: bloggerPrintImg,
    alt: '阴谋论博客主持人与牙医 1940s 版画拼贴立绘',
    monogram: '博',
    accent: '#8c2e26',
    title: '博客主持人 & 牙医',
    harmonizePrint: false,
  },
  npc_mother: {
    src: motherPrintImg,
    alt: '母亲（创新党领袖）1940s 版画立绘',
    monogram: '母',
    accent: '#8c2e26',
    title: '母亲（创新党领袖）',
    harmonizePrint: false,
  },
  npc_anta: {
    src: antaPrintImg,
    alt: 'Anta（保守党领袖）1940s 版画立绘',
    monogram: 'A',
    accent: '#8c2e26',
    title: 'Anta（保守党领袖）',
    harmonizePrint: false,
  },
  ent_yard_clue_merchant: {
    src: merchantPrintImg,
    alt: '线索商人 1940s 版画拼贴立绘',
    monogram: '商',
    accent: '#8a5d14',
    title: '线索商人',
    harmonizePrint: false,
  },
  npc_police: {
    src: patrolPolicePortraitImg,
    alt: '值夜巡警 1940s 版画拼贴立绘',
    monogram: '警',
    accent: '#2b3c4d',
    title: '雾钟值夜巡警',
    harmonizePrint: false,
  },
  npc_police_elite: {
    src: elitePolicePortraitImg,
    alt: '特别督察 1940s 版画拼贴立绘',
    monogram: '督',
    accent: '#7a2621',
    title: '雾钟特别督察（精英）',
    harmonizePrint: false,
  },
};

const PORTRAIT_BY_NAME: Record<string, PortraitAsset> = {
  好友: PORTRAIT_BY_ENTITY.ent_cel_friend,
  '59岁候补法官': PORTRAIT_BY_ENTITY.ent_cel_judge,
  '42岁失业哲学博士': PORTRAIT_BY_ENTITY.ent_cel_phd,
  船长: PORTRAIT_BY_ENTITY.ent_harbor_captain,
  货船船长: PORTRAIT_BY_ENTITY.ent_harbor_captain,
  '37岁职业占星师': PORTRAIT_BY_ENTITY.ent_cel_astro,
  邻居: PORTRAIT_BY_ENTITY.ent_yard_neighbor,
  '13岁游戏主播': PORTRAIT_BY_ENTITY.ent_cel_streamer,
  阴谋论博客主持人: PORTRAIT_BY_ENTITY.ent_park_blogger,
  牙医: PORTRAIT_BY_ENTITY.ent_park_blogger,
  '博客主持人 & 牙医': PORTRAIT_BY_ENTITY.ent_park_blogger,
  母亲: PORTRAIT_BY_ENTITY.npc_mother,
  '母亲（创新党领袖）': PORTRAIT_BY_ENTITY.npc_mother,
  Anta: PORTRAIT_BY_ENTITY.npc_anta,
  'Anta（保守党领袖）': PORTRAIT_BY_ENTITY.npc_anta,
  线索商人: PORTRAIT_BY_ENTITY.ent_yard_clue_merchant,
  巡警: PORTRAIT_BY_ENTITY.npc_police,
  值夜巡警: PORTRAIT_BY_ENTITY.npc_police,
  值夜警察: PORTRAIT_BY_ENTITY.npc_police,
  警长: PORTRAIT_BY_ENTITY.npc_police,
  督察: PORTRAIT_BY_ENTITY.npc_police_elite,
  特别督察: PORTRAIT_BY_ENTITY.npc_police_elite,
  暗探督察: PORTRAIT_BY_ENTITY.npc_police_elite,
  铁腕警长: PORTRAIT_BY_ENTITY.npc_police_elite,
};

/**
 * Resolve 1940s printmaking character portrait (with graceful woodcut crest fallback)
 * for any dialogue speaker, NPC schedule card, or Truth Canvas suspect.
 */
export function resolveSpeakerPortrait(
  entityId?: string | null,
  npcName?: string | null,
  speaker?: string | null
): PortraitAsset {
  if (entityId && PORTRAIT_BY_ENTITY[entityId]) {
    return PORTRAIT_BY_ENTITY[entityId];
  }
  if (npcName && PORTRAIT_BY_NAME[npcName]) {
    return PORTRAIT_BY_NAME[npcName];
  }
  if (speaker) {
    if (speaker.includes('线索商人') || speaker.includes('商人')) return PORTRAIT_BY_ENTITY.ent_yard_clue_merchant;
    if (speaker.includes('好友')) return PORTRAIT_BY_ENTITY.ent_cel_friend;
    if (speaker.includes('法官')) return PORTRAIT_BY_ENTITY.ent_cel_judge;
    if (speaker.includes('博士')) return PORTRAIT_BY_ENTITY.ent_cel_phd;
    if (speaker.includes('船长')) return PORTRAIT_BY_ENTITY.ent_harbor_captain;
    if (speaker.includes('占星师')) return PORTRAIT_BY_ENTITY.ent_cel_astro;
    if (speaker.includes('邻居')) return PORTRAIT_BY_ENTITY.ent_yard_neighbor;
    if (speaker.includes('主播')) return PORTRAIT_BY_ENTITY.ent_cel_streamer;
    if (speaker.includes('博客') || speaker.includes('牙医')) return PORTRAIT_BY_ENTITY.ent_park_blogger;
    if (speaker.includes('母亲')) return PORTRAIT_BY_ENTITY.npc_mother;
    if (speaker.includes('Anta')) return PORTRAIT_BY_ENTITY.npc_anta;
    if (
      speaker.includes('督察') ||
      speaker.includes('特派') ||
      speaker.includes('铁腕') ||
      speaker.includes('精英')
    ) {
      return PORTRAIT_BY_ENTITY.npc_police_elite;
    }
    if (speaker.includes('巡警') || speaker.includes('警长') || speaker.includes('警官') || speaker.includes('警察')) {
      return PORTRAIT_BY_ENTITY.npc_police;
    }
  }
  return PROTAGONIST_PORTRAIT;
}

/**
 * Map a Truth Canvas target emblem to a matching character printmaking portrait when available.
 */
export function resolvePortraitByEmblem(emblem?: string | null): PortraitAsset | null {
  switch (emblem) {
    case 'neighbor':
      return PORTRAIT_BY_ENTITY.ent_yard_neighbor;
    case 'friend':
      return PORTRAIT_BY_ENTITY.ent_cel_friend;
    case 'judge':
      return PORTRAIT_BY_ENTITY.ent_cel_judge;
    case 'streamer':
      return PORTRAIT_BY_ENTITY.ent_cel_streamer;
    case 'phd':
      return PORTRAIT_BY_ENTITY.ent_cel_phd;
    case 'astro':
      return PORTRAIT_BY_ENTITY.ent_cel_astro;
    case 'anta':
      return PORTRAIT_BY_ENTITY.npc_anta;
    case 'mother':
      return PORTRAIT_BY_ENTITY.npc_mother;
    case 'captain':
      return PORTRAIT_BY_ENTITY.ent_harbor_captain;
    default:
      return null;
  }
}
