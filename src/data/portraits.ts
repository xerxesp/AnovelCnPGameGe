import protagonistImg from '../assets/images/portrait_protagonist_1796489854884.jpg';
import friendImg from '../assets/images/portrait_friend_1796489855442.jpg';
import judgeImg from '../assets/images/portrait_judge_1796489858089.jpg';
import phdImg from '../assets/images/portrait_phd_1796489855983.jpg';
import captainImg from '../assets/images/portrait_captain_1796489858884.jpg';
import astrologerImg from '../assets/images/portrait_astrologer_1796489858938.jpg';

export interface PortraitAsset {
  src?: string;
  alt: string;
  monogram: string;
  accent: string;
  title: string;
}

export const PROTAGONIST_PORTRAIT: PortraitAsset = {
  src: protagonistImg,
  alt: '无名调查员油画半身立绘',
  monogram: '查',
  accent: '#d4a359',
  title: '雾钟夜行调查员',
};

const PORTRAIT_BY_ENTITY: Record<string, PortraitAsset> = {
  ent_yard_friend_phone: {
    src: friendImg,
    alt: '好友油画立绘',
    monogram: '友',
    accent: '#a84b44',
    title: '好友',
  },
  ent_cel_friend: {
    src: friendImg,
    alt: '好友油画立绘',
    monogram: '友',
    accent: '#a84b44',
    title: '好友',
  },
  ent_harbor_friend: {
    src: friendImg,
    alt: '好友油画立绘',
    monogram: '友',
    accent: '#a84b44',
    title: '好友',
  },
  ent_cel_judge: {
    src: judgeImg,
    alt: '59岁候补法官油画立绘',
    monogram: '法',
    accent: '#4e7a8c',
    title: '59岁候补法官',
  },
  ent_cel_phd: {
    src: phdImg,
    alt: '42岁失业哲学博士油画立绘',
    monogram: '哲',
    accent: '#488066',
    title: '42岁失业哲学博士',
  },
  ent_harbor_captain: {
    src: captainImg,
    alt: '货船船长油画立绘',
    monogram: '船',
    accent: '#4e7a8c',
    title: '货船船长',
  },
  ent_cel_astro: {
    src: astrologerImg,
    alt: '37岁职业占星师油画立绘',
    monogram: '星',
    accent: '#8a6c9e',
    title: '37岁职业占星师',
  },
  ent_yard_neighbor: {
    alt: '北巷邻居档案徽记',
    monogram: '邻',
    accent: '#9a773c',
    title: '北巷邻居',
  },
  ent_cel_streamer: {
    alt: '13岁游戏主播档案徽记',
    monogram: '播',
    accent: '#b88b43',
    title: '13岁游戏主播',
  },
  ent_park_blogger: {
    alt: '博客主持人与牙医档案徽记',
    monogram: '博',
    accent: '#6f7c8a',
    title: '博客主持人 & 牙医',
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
  '博客主持人 & 牙医': PORTRAIT_BY_ENTITY.ent_park_blogger,
};

/**
 * Resolve oil-painting portrait (or graceful archival crest fallback) for any dialogue speaker / NPC.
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
    if (speaker.includes('好友')) return PORTRAIT_BY_ENTITY.ent_cel_friend;
    if (speaker.includes('法官')) return PORTRAIT_BY_ENTITY.ent_cel_judge;
    if (speaker.includes('博士')) return PORTRAIT_BY_ENTITY.ent_cel_phd;
    if (speaker.includes('船长')) return PORTRAIT_BY_ENTITY.ent_harbor_captain;
    if (speaker.includes('占星师')) return PORTRAIT_BY_ENTITY.ent_cel_astro;
    if (speaker.includes('邻居')) return PORTRAIT_BY_ENTITY.ent_yard_neighbor;
    if (speaker.includes('主播')) return PORTRAIT_BY_ENTITY.ent_cel_streamer;
    if (speaker.includes('博客')) return PORTRAIT_BY_ENTITY.ent_park_blogger;
  }
  return PROTAGONIST_PORTRAIT;
}
