import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  ClipboardList,
  Compass,
  GitBranch,
  LogOut,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  CHAPTER_SUBTITLES,
  CHAPTER_TITLES,
  CLUE_MAP,
  RELATION_LINKS,
  STORIES,
  TRUTH_MAP,
  TRUTH_NODES,
  evaluateRelationLink,
  synthesizeFinalEnding,
  validateTruthDraft,
  type FactionId,
  type RelationDraftState,
  type SpotDef,
  type SynthesizedEnding,
  type TruthDraftState,
  type TruthId,
} from './data/gameData';
import { SceneArt } from './components/SceneArt';
import { TruthCanvasModal } from './components/TruthCanvasModal';
import {
  ClueShopModal,
  DictionaryModal,
  EndingScreen,
  NotebookModal,
  SewerPuzzleModal,
  SupplyModal,
  TasksModal,
} from './components/Modals';
import { playClick, playErrorTone, playStampVerify } from './utils/sound';

type ActiveWindow =
  | null
  | 'tasks'
  | 'dictionary'
  | 'notebook'
  | 'canvas'
  | 'clue-shop'
  | 'supply'
  | 'sewer-puzzle';

function createInitialTruthDrafts(): Record<TruthId, TruthDraftState> {
  return {
    TRUTH_0: { targetId: null, clueSlots: [null, null, null], status: 'unverified', feedback: '', verifiedTargetId: null },
    TRUTH_1: { targetId: null, clueSlots: [null, null, null], status: 'unverified', feedback: '', verifiedTargetId: null },
    TRUTH_2: { targetId: null, clueSlots: [null, null, null], status: 'unverified', feedback: '', verifiedTargetId: null },
    TRUTH_3: { targetId: null, clueSlots: [null, null, null], status: 'unverified', feedback: '', verifiedTargetId: null },
  };
}

function createInitialRelationDrafts(): Record<string, RelationDraftState> {
  const rec: Record<string, RelationDraftState> = {};
  RELATION_LINKS.forEach((link) => {
    rec[link.id] = {
      relationType: null,
      bridgeClueId: null,
      status: 'unlinked',
      feedback: '',
    };
  });
  return rec;
}

const SAVE_KEY = 'fogbell_archive_save_v1';

interface SavedGameSnapshot {
  chapter: number;
  scene: number;
  day: number;
  minutes: number;
  coins: number;
  faction: FactionId;
  fatigue: number;
  hunger: number;
  thirst: number;
  mood: number;
  items: string[];
  investments: { shop: number; bar: number };
  collectedClues: number[];
  unlockedTruths: TruthId[];
  truthDrafts: Record<TruthId, TruthDraftState>;
  relationDrafts: Record<string, RelationDraftState>;
  rewardedTruths: TruthId[];
  rewardedRelations: string[];
  doneSpots: string[];
  encounteredNpcs: Record<string, string>;
  speaker: string;
  line: string;
  introIdx: number;
  dialogueLocked: boolean;
  dialogueMode: 'intro' | 'interaction' | 'free';
}

function loadSavedSnapshot(): SavedGameSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameSnapshot;
    if (typeof parsed?.chapter !== 'number' || !parsed?.truthDrafts) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  // Game phase
  const [started, setStarted] = useState(false);
  const [chapter, setChapter] = useState<number>(0);
  const [scene, setScene] = useState<number>(0);
  const [chapterBanner, setChapterBanner] = useState<{ title: string; sub: string } | null>(null);

  // Time & survival stats
  const [day, setDay] = useState(1);
  const [minutes, setMinutes] = useState(420);
  const [coins, setCoins] = useState(8);
  const [faction, setFaction] = useState<FactionId>('doubt');
  const [fatigue, setFatigue] = useState(18);
  const [hunger, setHunger] = useState(24);
  const [thirst, setThirst] = useState(18);
  const [mood, setMood] = useState(64);
  const [items, setItems] = useState<string[]>([]);
  const [investments, setInvestments] = useState({ shop: 0, bar: 0 });

  // Investigation & Roottrees-style Truth Tree state
  const [collectedClues, setCollectedClues] = useState<Set<number>>(() => new Set());
  const [unlockedTruths, setUnlockedTruths] = useState<Set<TruthId>>(() => new Set());
  const [truthDrafts, setTruthDrafts] = useState<Record<TruthId, TruthDraftState>>(createInitialTruthDrafts);
  const [relationDrafts, setRelationDrafts] = useState<Record<string, RelationDraftState>>(createInitialRelationDrafts);
  const [rewardedTruths, setRewardedTruths] = useState<Set<TruthId>>(() => new Set());
  const [rewardedRelations, setRewardedRelations] = useState<Set<string>>(() => new Set());

  // Dialogue & scene state
  const [doneSpots, setDoneSpots] = useState<Set<string>>(() => new Set());
  const [encounteredNpcs, setEncounteredNpcs] = useState<Record<string, string>>({});
  const [speaker, setSpeaker] = useState('旁白');
  const [line, setLine] = useState('');
  const [introIdx, setIntroIdx] = useState(0);
  const [dialogueLocked, setDialogueLocked] = useState(true);
  const [dialogueMode, setDialogueMode] = useState<'intro' | 'interaction' | 'free'>('intro');
  const [pendingSceneMove, setPendingSceneMove] = useState<number | null>(null);
  const [pendingTruth2Advance, setPendingTruth2Advance] = useState(false);

  // UI overlays
  const [activeWindow, setActiveWindow] = useState<ActiveWindow>(null);
  const [showHintBox, setShowHintBox] = useState(true);
  const [noticeText, setNoticeText] = useState('');
  const [sealedEnding, setSealedEnding] = useState<SynthesizedEnding | null>(null);
  const [savedMeta, setSavedMeta] = useState<{ chapter: number; clueCount: number } | null>(() => {
    const snap = loadSavedSnapshot();
    return snap ? { chapter: snap.chapter, clueCount: snap.collectedClues.length } : null;
  });
  const noticeTimerRef = useRef<number | null>(null);
  const chapterTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(''), 2800);
  }, []);

  const advanceTime = useCallback(
    (step = 15) => {
      setMinutes((prev) => {
        const oldHour = Math.floor(prev / 60);
        const nextTotal = prev + step;
        const wrapped = nextTotal % 1440;
        const newHour = Math.floor(wrapped / 60);
        const period = (h: number) => (h < 12 ? 0 : h < 18 ? 1 : 2);
        if (nextTotal >= 1440) {
          setDay((d) => d + 1);
        }
        if (period(oldHour) !== period(newHour) || nextTotal >= 1440) {
          // Settle investment income
          setInvestments((inv) => {
            let delta = 0;
            for (let i = 0; i < inv.bar; i++) {
              delta += [-2, 0, 1, 3, 6][Math.floor(Math.random() * 5)];
            }
            for (let i = 0; i < inv.shop; i++) {
              delta += [0, 1, 1, 2, 3][Math.floor(Math.random() * 5)];
            }
            if (delta !== 0) {
              setCoins((c) => Math.max(0, c + delta));
            }
            return inv;
          });
        }
        return wrapped;
      });
      setFatigue((f) => Math.min(100, f + 0.6));
      setHunger((h) => Math.min(100, h + 0.8));
      setThirst((t) => Math.min(100, t + 0.9));
    },
    []
  );

  const timeString = useMemo(() => {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    const p = h < 12 ? '早上' : h < 18 ? '下午' : '晚上';
    return `第 ${day} 日 · ${p} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }, [day, minutes]);

  const currentSceneDef = STORIES[chapter]?.[scene] ?? STORIES[0][0];

  const allTruthsVerified = useMemo(
    () => TRUTH_NODES.every((n) => truthDrafts[n.id].status === 'verified'),
    [truthDrafts]
  );

  const verifiedLinksCount = useMemo(
    () => Object.values(relationDrafts).filter((r) => r.status === 'consistent').length,
    [relationDrafts]
  );

  const unlockTruth = useCallback(
    (truthIndex: number) => {
      const tid = `TRUTH_${truthIndex}` as TruthId;
      setUnlockedTruths((prev) => {
        if (prev.has(tid)) return prev;
        const next = new Set(prev);
        next.add(tid);
        showNotice(`新真相节点已触发：${TRUTH_MAP[tid].title}（可在真相图谱中推演）`);
        return next;
      });
    },
    [showNotice]
  );

  const grantClues = useCallback(
    (ids: number[]) => {
      setCollectedClues((prev) => {
        const newlyAdded: string[] = [];
        const next = new Set(prev);
        ids.forEach((id) => {
          if (!next.has(id) && CLUE_MAP[id]) {
            next.add(id);
            newlyAdded.push(CLUE_MAP[id].name);
          }
        });
        if (newlyAdded.length === 1) {
          showNotice(`收录新线索：${newlyAdded[0]}`);
        } else if (newlyAdded.length > 1) {
          showNotice(`收录 ${newlyAdded.length} 条新线索：${newlyAdded.slice(0, 3).join('、')}${newlyAdded.length > 3 ? '…' : ''}`);
        }
        return next;
      });
    },
    [showNotice]
  );

  const beginChapter = useCallback(
    (targetChapter: number) => {
      if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
      setChapter(targetChapter);
      setScene(0);
      setIntroIdx(0);
      setPendingSceneMove(null);
      setPendingTruth2Advance(false);
      setDialogueLocked(true);
      setDialogueMode('intro');

      if (targetChapter === 1) {
        unlockTruth(1);
      }

      setChapterBanner({
        title: CHAPTER_TITLES[targetChapter] ?? '雾钟档案',
        sub: CHAPTER_SUBTITLES[targetChapter] ?? '案卷翻页',
      });

      chapterTimerRef.current = window.setTimeout(() => {
        setChapterBanner(null);
        const firstLine = STORIES[targetChapter]?.[0]?.intro[0] ?? '';
        setSpeaker('旁白');
        setLine(firstLine);
        setIntroIdx(1);
        if (targetChapter === 3) {
          unlockTruth(3);
        }
      }, 1200);
    },
    [unlockTruth]
  );

  const moveScene = useCallback(
    (nextSceneIdx: number) => {
      if (nextSceneIdx < 0 || nextSceneIdx >= STORIES[chapter].length) return;
      if (chapter === 1 && scene === 0 && nextSceneIdx === 1) {
        if (truthDrafts.TRUTH_1.status !== 'verified') {
          playErrorTone();
          showNotice('请先在「真相图谱」中核验「案卷 02：无名者的发展」，再观看电视新闻推进剧情。');
          return;
        }
        if (!doneSpots.has('1-0-tv')) {
          playErrorTone();
          showNotice('请先点击地库中的「电视新闻」观看母亲演说。');
          return;
        }
      }

      setScene(nextSceneIdx);
      setIntroIdx(1);
      setDialogueLocked(true);
      setDialogueMode('intro');
      setPendingSceneMove(null);

      const firstIntro = STORIES[chapter][nextSceneIdx]?.intro[0] ?? '';
      setSpeaker('旁白');
      setLine(firstIntro);
      showNotice(`前往地点：${STORIES[chapter][nextSceneIdx].name}`);

      if (chapter === 2 && nextSceneIdx === 1) {
        unlockTruth(2);
      }
      if (chapter === 3 && nextSceneIdx === 0) {
        unlockTruth(3);
      }
    },
    [chapter, scene, truthDrafts.TRUTH_1.status, doneSpots, showNotice, unlockTruth]
  );

  // Auto-save active investigation to browser localStorage
  useEffect(() => {
    if (!started) return;
    try {
      const snapshot: SavedGameSnapshot = {
        chapter,
        scene,
        day,
        minutes,
        coins,
        faction,
        fatigue,
        hunger,
        thirst,
        mood,
        items,
        investments,
        collectedClues: [...collectedClues],
        unlockedTruths: [...unlockedTruths],
        truthDrafts,
        relationDrafts,
        rewardedTruths: [...rewardedTruths],
        rewardedRelations: [...rewardedRelations],
        doneSpots: [...doneSpots],
        encounteredNpcs,
        speaker,
        line,
        introIdx,
        dialogueLocked,
        dialogueMode,
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
      setSavedMeta({ chapter, clueCount: collectedClues.size });
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [
    started,
    chapter,
    scene,
    day,
    minutes,
    coins,
    faction,
    fatigue,
    hunger,
    thirst,
    mood,
    items,
    investments,
    collectedClues,
    unlockedTruths,
    truthDrafts,
    relationDrafts,
    rewardedTruths,
    rewardedRelations,
    doneSpots,
    encounteredNpcs,
    speaker,
    line,
    introIdx,
    dialogueLocked,
    dialogueMode,
  ]);

  const resumeSavedGame = () => {
    const snap = loadSavedSnapshot();
    if (!snap) {
      startNewGame();
      return;
    }
    playClick(600);
    if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
    setSealedEnding(null);
    setActiveWindow(null);
    setChapterBanner(null);
    setChapter(snap.chapter);
    setScene(snap.scene);
    setDay(snap.day);
    setMinutes(snap.minutes);
    setCoins(snap.coins);
    setFaction(snap.faction);
    setFatigue(snap.fatigue);
    setHunger(snap.hunger);
    setThirst(snap.thirst);
    setMood(snap.mood);
    setItems(snap.items || []);
    setInvestments(snap.investments || { shop: 0, bar: 0 });
    setCollectedClues(new Set(snap.collectedClues || []));
    setUnlockedTruths(new Set(snap.unlockedTruths || []));
    setTruthDrafts({ ...createInitialTruthDrafts(), ...snap.truthDrafts });
    setRelationDrafts({ ...createInitialRelationDrafts(), ...snap.relationDrafts });
    setRewardedTruths(new Set(snap.rewardedTruths || []));
    setRewardedRelations(new Set(snap.rewardedRelations || []));
    setDoneSpots(new Set(snap.doneSpots || []));
    setEncounteredNpcs(snap.encounteredNpcs || {});
    setSpeaker(snap.speaker || '旁白');
    setLine(snap.line || STORIES[snap.chapter]?.[snap.scene]?.intro[0] || '');
    setIntroIdx(snap.introIdx ?? 1);
    setDialogueLocked(snap.dialogueLocked ?? false);
    setDialogueMode(snap.dialogueMode ?? 'free');
    setPendingSceneMove(null);
    setPendingTruth2Advance(false);
    setStarted(true);
    showNotice('已恢复上次雾钟档案进度');
  };

  const startNewGame = () => {
    playClick(600);
    if (chapterTimerRef.current) window.clearTimeout(chapterTimerRef.current);
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setStarted(true);
    setSealedEnding(null);
    setActiveWindow(null);
    setChapter(0);
    setScene(0);
    setDay(1);
    setMinutes(420);
    setCoins(8);
    setFaction('doubt');
    setFatigue(18);
    setHunger(24);
    setThirst(18);
    setMood(64);
    setItems([]);
    setInvestments({ shop: 0, bar: 0 });
    setCollectedClues(new Set());
    setUnlockedTruths(new Set());
    setTruthDrafts(createInitialTruthDrafts());
    setRelationDrafts(createInitialRelationDrafts());
    setRewardedTruths(new Set());
    setRewardedRelations(new Set());
    setDoneSpots(new Set());
    setEncounteredNpcs({});
    setPendingSceneMove(null);
    setPendingTruth2Advance(false);
    setChapterBanner(null);
    setDialogueLocked(true);
    setDialogueMode('intro');
    setSpeaker('旁白');
    setLine(STORIES[0][0].intro[0]);
    setIntroIdx(1);
  };

  const continueDialogue = useCallback(() => {
    if (!started || activeWindow || chapterBanner || sealedEnding) return;
    playClick(460);

    if (dialogueMode === 'interaction') {
      setDialogueLocked(false);
      setDialogueMode('free');
      if (pendingTruth2Advance) {
        setPendingTruth2Advance(false);
        moveScene(1);
        return;
      }
      if (pendingSceneMove !== null) {
        const target = pendingSceneMove;
        setPendingSceneMove(null);
        moveScene(target);
      }
      return;
    }

    const lines = STORIES[chapter][scene].intro;
    if (introIdx < lines.length) {
      setSpeaker('旁白');
      setLine(lines[introIdx]);
      setIntroIdx(introIdx + 1);
      advanceTime(5);
      if (introIdx === lines.length - 1) {
        if (chapter === 2 && scene === 1) unlockTruth(2);
        if (chapter === 3 && scene === 0) unlockTruth(3);
      }
    } else {
      setDialogueLocked(false);
      setDialogueMode('free');
      setSpeaker('旁白');
      setLine('点击场景中的高亮地点或人物进行勘查，随时可打开「真相图谱」整理线索。');
    }
  }, [
    started,
    activeWindow,
    chapterBanner,
    sealedEnding,
    dialogueMode,
    pendingTruth2Advance,
    pendingSceneMove,
    chapter,
    scene,
    introIdx,
    moveScene,
    advanceTime,
    unlockTruth,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeWindow) {
          setActiveWindow(null);
        }
      } else if (
        (e.key === ' ' || e.key === 'Enter') &&
        started &&
        !activeWindow &&
        !chapterBanner &&
        !sealedEnding &&
        dialogueLocked
      ) {
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') return;
        e.preventDefault();
        continueDialogue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, activeWindow, chapterBanner, sealedEnding, dialogueLocked, continueDialogue]);

  const handleSpotClick = (spot: SpotDef) => {
    if (dialogueLocked) return;
    playClick(540);

    if (spot.special === 'tv-news' && truthDrafts.TRUTH_1.status !== 'verified') {
      playErrorTone();
      showNotice('先打开「真相图谱」核验「案卷 02：无名者的发展」，电视演说风波才会触发。');
      return;
    }

    if (spot.special === 'puzzle') {
      setActiveWindow('sewer-puzzle');
      return;
    }

    if (spot.special === 'advance-truth3') {
      beginChapter(2);
      return;
    }

    if (spot.special === 'finish-check') {
      setActiveWindow('canvas');
      return;
    }

    advanceTime(15);
    setSpeaker(spot.speaker || '旁白');
    setLine(spot.text);
    setDialogueLocked(true);
    setDialogueMode('interaction');

    if (spot.npc) {
      setEncounteredNpcs((prev) => ({ ...prev, [spot.npc!]: spot.text }));
    }

    const updatedDone = new Set(doneSpots);
    updatedDone.add(spot.id);
    setDoneSpots(updatedDone);

    if (spot.rewardTruth !== undefined) {
      unlockTruth(spot.rewardTruth);
    }
    if (spot.rewardClues && spot.rewardClues.length > 0) {
      grantClues(spot.rewardClues);
    }

    if (spot.special === 'ride-bike' && chapter === 0 && scene === 0) {
      setPendingSceneMove(1);
    } else if (spot.id === '0-1-bike' && chapter === 0 && scene === 1) {
      setPendingSceneMove(2);
    } else if (spot.special === 'tv-news' && chapter === 1 && scene === 0) {
      setPendingTruth2Advance(true);
    } else if (spot.id === '2-0-board' && chapter === 2 && scene === 0) {
      setPendingSceneMove(1);
    } else if (
      chapter === 1 &&
      scene === 1 &&
      STORIES[1][1].spots.every((s) => updatedDone.has(s.id))
    ) {
      setPendingSceneMove(2);
    }
  };

  // =====================================================================
  // ROOTTREES TRUTH TREE HANDLERS (包括多真相联动与关系维护)
  // =====================================================================

  const markConnectedRelationsStale = useCallback((truthId: TruthId) => {
    setRelationDrafts((prev) => {
      const next = { ...prev };
      let changed = false;
      RELATION_LINKS.forEach((link) => {
        if ((link.from === truthId || link.to === truthId) && next[link.id].status === 'consistent') {
          next[link.id] = {
            ...next[link.id],
            status: 'stale',
            feedback: `关联案卷「${TRUTH_MAP[truthId].caseCode}」已重新勘验，请点击「校验并维护此关联」确认新结论是否依然自洽。`,
          };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, []);

  const handleSelectTarget = (truthId: TruthId, targetId: string | null) => {
    setTruthDrafts((prev) => ({
      ...prev,
      [truthId]: {
        ...prev[truthId],
        targetId,
        status: 'unverified',
        feedback: '',
      },
    }));
  };

  const handleAssignClueSlot = (truthId: TruthId, slotIndex: 0 | 1 | 2, clueId: number | null) => {
    playClick(580);
    setTruthDrafts((prev) => {
      const slots: [number | null, number | null, number | null] = [...prev[truthId].clueSlots];
      slots[slotIndex] = clueId;
      return {
        ...prev,
        [truthId]: {
          ...prev[truthId],
          clueSlots: slots,
          status: 'unverified',
          feedback: '',
        },
      };
    });
  };

  const handleVerifyTruth = (truthId: TruthId) => {
    const draft = truthDrafts[truthId];
    const result = validateTruthDraft(truthId, draft);

    if (!result.ok || !result.target) {
      playErrorTone();
      setTruthDrafts((prev) => ({
        ...prev,
        [truthId]: { ...prev[truthId], status: 'error', feedback: result.feedback },
      }));
      return;
    }

    playStampVerify();
    const nextDraft: TruthDraftState = {
      ...draft,
      status: 'verified',
      feedback: result.feedback,
      verifiedTargetId: result.target.id,
    };

    setTruthDrafts((prev) => ({ ...prev, [truthId]: nextDraft }));
    setFaction(result.target.factionShift);

    // Grant first-time verification Gold bonus
    if (!rewardedTruths.has(truthId)) {
      setRewardedTruths((prev) => new Set(prev).add(truthId));
      setCoins((c) => c + 4);
    }

    // Chapter progression triggers
    const truthChapter = TRUTH_MAP[truthId].chapter;
    if (truthChapter === 0 && chapter === 0) {
      showNotice(`案卷 01 已归档（+4 金币）！即将前往第二卷：无名者的发展`);
      setTimeout(() => {
        setActiveWindow(null);
        beginChapter(1);
      }, 950);
    } else if (truthChapter === 1 && chapter === 1) {
      showNotice(`案卷 02 已归档（+4 金币）！现在可以返回地库点击「电视新闻」推进剧情，或先维护「案卷01↔02」联动。`);
    } else if (truthChapter === 2 && chapter === 2) {
      showNotice(`案卷 03 已归档（+4 金币）！即将进入终章：谁举报了无名者？`);
      setTimeout(() => {
        setActiveWindow(null);
        beginChapter(3);
      }, 1050);
    } else if (truthChapter === 3) {
      showNotice(`案卷 04 已归档！请在图谱中维护多真相联动关系，随时可点击右上角「封存终局档案」。`);
    }
  };

  const handleReopenTruth = (truthId: TruthId) => {
    setTruthDrafts((prev) => ({
      ...prev,
      [truthId]: {
        ...prev[truthId],
        status: 'unverified',
        feedback: '案卷已重开：修改结论或线索后请重新核验，并留意相连关系的维护状态。',
      },
    }));
    markConnectedRelationsStale(truthId);
  };

  const handleVerifyAll = () => {
    let newlyVerified = 0;
    let failedCount = 0;
    let triggerAdvanceChapter: number | null = null;

    setTruthDrafts((prev) => {
      const next = { ...prev };
      TRUTH_NODES.forEach((node) => {
        if (!unlockedTruths.has(node.id)) return;
        const d = prev[node.id];
        if (d.status === 'verified') return;
        if (!d.targetId && d.clueSlots.every((c) => c === null)) return;
        const res = validateTruthDraft(node.id, d);
        if (res.ok && res.target) {
          newlyVerified++;
          next[node.id] = {
            ...d,
            status: 'verified',
            feedback: res.feedback,
            verifiedTargetId: res.target.id,
          };
          if (node.chapter === chapter && (chapter === 0 || chapter === 2)) {
            triggerAdvanceChapter = chapter + 1;
          }
        } else {
          failedCount++;
          next[node.id] = { ...d, status: 'error', feedback: res.feedback };
        }
      });
      return next;
    });

    if (newlyVerified > 0) {
      playStampVerify();
      showNotice(`批量核验完成：${newlyVerified} 份真相归档${failedCount ? `，${failedCount} 份仍需修正` : ''}。`);
      if (triggerAdvanceChapter !== null) {
        const nextChap = triggerAdvanceChapter;
        setTimeout(() => {
          setActiveWindow(null);
          beginChapter(nextChap);
        }, 1000);
      }
    } else if (failedCount > 0) {
      playErrorTone();
      showNotice(`有 ${failedCount} 份已填案卷存在证据不匹配，请查看卡片内的红色批注。`);
    } else {
      playClick(400);
      showNotice('当前没有待核验的已填案卷。');
    }
  };

  const handleUpdateRelation = (
    linkId: string,
    patch: Partial<Pick<RelationDraftState, 'relationType' | 'bridgeClueId'>>
  ) => {
    setRelationDrafts((prev) => ({
      ...prev,
      [linkId]: {
        ...prev[linkId],
        ...patch,
        status: prev[linkId].status === 'consistent' ? 'stale' : 'unlinked',
      },
    }));
  };

  const handleVerifyRelation = (linkId: string) => {
    const linkDef = RELATION_LINKS.find((l) => l.id === linkId);
    if (!linkDef) return;
    const res = evaluateRelationLink(
      linkId,
      truthDrafts[linkDef.from],
      truthDrafts[linkDef.to],
      relationDrafts[linkId]
    );

    if (res.status === 'consistent') {
      playStampVerify();
      if (!rewardedRelations.has(linkId)) {
        setRewardedRelations((prev) => new Set(prev).add(linkId));
        setCoins((c) => c + 2);
        showNotice(`关联「${linkDef.title}」已稳固（+2 金币）！`);
      } else {
        showNotice(`关联「${linkDef.title}」校验通过！`);
      }
    } else {
      playErrorTone();
    }

    setRelationDrafts((prev) => ({
      ...prev,
      [linkId]: {
        ...prev[linkId],
        status: res.status,
        feedback: res.feedback,
      },
    }));
  };

  const handleSealFinalCase = () => {
    if (!allTruthsVerified) {
      playErrorTone();
      showNotice('请先核验全部四份核心真相。');
      return;
    }
    playStampVerify();
    const ending = synthesizeFinalEnding(truthDrafts, relationDrafts);
    setActiveWindow(null);
    setSealedEnding(ending);
  };

  // Current objective summary for the right-side HUD box
  const objectiveSummary = useMemo(() => {
    if (!started) return null;
    const tid = `TRUTH_${chapter}` as TruthId;
    const tDef = TRUTH_MAP[tid];
    const tDraft = truthDrafts[tid];
    const unlocked = unlockedTruths.has(tid);
    const chapterClues = Object.values(CLUE_MAP).filter((c) => c.chapter === chapter);
    const gotCount = chapterClues.filter((c) => collectedClues.has(c.id)).length;

    let note = '探索当前场景中的热点以收集线索。';
    if (!unlocked && chapter === 0) {
      note = scene === 0 ? '先接听电话或直接骑上脚踏车出发。' : '点击检查倒在路边的脚踏车，触发首份真相。';
    } else if (tDraft.status !== 'verified') {
      note =
        gotCount >= 2
          ? `已收集 ${gotCount} 条本章线索，可打开「真相图谱」填写对象与线索并核验。`
          : `继续勘查场景收集线索（当前 ${gotCount}/${chapterClues.length}）。`;
    } else if (chapter === 1 && scene === 0) {
      note = '案卷 02 已归档！点击地库中的「电视新闻」推进演说事件。';
    } else if (chapter === 3) {
      note = '四份真相已核验完毕！打开「真相图谱」维护跨案卷关系并封存终局。';
    }

    return {
      title: tDef.title,
      caseCode: tDef.caseCode,
      steps: [
        { label: `触发 ${tDef.caseCode}`, done: unlocked },
        { label: `收录线索 (${gotCount}/${chapterClues.length})`, done: gotCount >= 2 },
        { label: `图谱核验真相`, done: tDraft.status === 'verified' },
      ],
      note,
    };
  }, [started, chapter, scene, truthDrafts, unlockedTruths, collectedClues]);

  const unverifiedUnlockedCount = useMemo(
    () =>
      [...unlockedTruths].filter((tid) => truthDrafts[tid].status !== 'verified').length +
      Object.values(relationDrafts).filter((r) => r.status === 'stale' || r.status === 'conflict').length,
    [unlockedTruths, truthDrafts, relationDrafts]
  );

  return (
    <div className="w-screen h-screen bg-[#1d1c18] flex items-center justify-center overflow-hidden p-0 sm:p-2 md:p-3">
      {/* Main Archival Game Stage */}
      <div className="relative w-full h-full max-w-[1600px] max-h-[940px] bg-[#e9e2d3] border-4 sm:border-[6px] border-[#211f1a] shadow-[0_0_0_1px_#807868,0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col">
        {/* Background Atmospheric World */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#d1cabb] via-[#eee8dc] to-[#c6bcaa] archival-hatch pointer-events-none">
          {/* Sky */}
          <div className="absolute inset-x-0 top-0 h-[61%] bg-gradient-to-b from-[#bbb5a9] to-[#dad3c5]" />
          {/* Skyline Horizon */}
          <div
            className="absolute -left-[4%] -right-[4%] bottom-[35%] h-[25%] opacity-80"
            style={{
              background: 'repeating-linear-gradient(90deg, #979081 0 2px, transparent 2px 130px)',
              clipPath:
                'polygon(0 100%,0 52%,14% 45%,14% 25%,22% 25%,22% 54%,38% 54%,38% 8%,48% 8%,48% 60%,64% 60%,64% 32%,76% 32%,76% 5%,86% 5%,86% 61%,100% 44%,100% 100%)',
            }}
          />
          {/* Cobblestone Perspective Street */}
          <div
            className="absolute -left-[10%] -right-[10%] -bottom-[18%] h-[61%] bg-[#aaa18e] border-t-[3px] border-[#49463e]"
            style={{ transform: 'perspective(420px) rotateX(9deg)' }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'repeating-linear-gradient(0deg, transparent 0 44px, rgba(77,72,61,0.25) 45px, rgba(77,72,61,0.25) 47px)',
              }}
            />
          </div>
        </div>

        {/* Pen-and-Ink Scene Illustration */}
        <div className="absolute inset-x-[7%] top-[12%] bottom-[16%] z-10 pointer-events-none">
          <SceneArt artKey={currentSceneDef.artKey} sceneName={currentSceneDef.name} />
        </div>

        {/* Interactive Scene Hotspots */}
        <div
          className={`absolute inset-x-[6%] top-[14%] bottom-[22%] z-20 transition-opacity ${
            dialogueLocked ? 'pointer-events-none opacity-45 grayscale-[40%]' : 'opacity-100'
          }`}
        >
          {currentSceneDef.spots.map((spot) => {
            const done = doneSpots.has(spot.id);
            return (
              <button
                key={spot.id}
                type="button"
                disabled={dialogueLocked}
                onClick={() => handleSpotClick(spot)}
                style={{ left: `${spot.pos.left}%`, top: `${spot.pos.top}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shadow-[3px_3px_0_#9e8c6c] ${
                  done
                    ? 'bg-[#4b463d] text-[#dcd4c4] border-[#27251e] hover:bg-[#7a2e29] hover:text-[#f3ede0]'
                    : 'bg-[#24221d] text-[#f3ede0] border-[#171612] hover:bg-[#7a2e29]'
                }`}
              >
                <span>{spot.label}</span>
                {done && <span className="ml-1.5 text-[11px] opacity-80">✓</span>}
              </button>
            );
          })}
        </div>

        {/* Top HUD Strip */}
        <header className="relative z-30 flex items-start justify-between gap-4 p-3 sm:p-4 pointer-events-none">
          {/* Top-left Location & Archival Clock */}
          <div className="pointer-events-auto bg-[#eee8db]/95 border border-[#837b6d] px-3.5 py-2 shadow-[2px_2px_0_#625c50] text-xs sm:text-sm text-[#24221d]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-bold">雾钟镇 · {currentSceneDef.name}</span>
              <span className="text-[#837b6d]" aria-hidden="true">/</span>
              <span className="font-mono-num text-xs text-[#4c473e]">{timeString}</span>
              <span className="text-[#837b6d]" aria-hidden="true">·</span>
              <span className="font-mono-num text-xs font-semibold text-[#7a2e29]">
                金币 {coins}
              </span>
              <span className="text-[#837b6d]" aria-hidden="true">·</span>
              <span className="font-mono-num text-xs text-[#4c473e]">
                线索 {collectedClues.size}/35
              </span>
            </div>
          </div>

          {/* Top-right Minimap / Location Travel */}
          <aside className="pointer-events-auto bg-[#eee8db]/95 border border-[#837b6d] px-3 py-2 shadow-[2px_2px_0_#625c50] max-w-[340px]">
            <div className="text-[11px] font-semibold text-[#5d564b] mb-1.5 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#7a2e29]" />
              <span>第 {chapter + 1} 卷 · 街道与地点</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {STORIES[chapter].map((sc, idx) => {
                const isCurrent = idx === scene;
                const isNext = idx === scene + 1;
                const isPast = idx < scene;
                return (
                  <button
                    key={sc.name + idx}
                    type="button"
                    disabled={!isNext || dialogueLocked}
                    onClick={() => moveScene(idx)}
                    className={`px-2 py-1 text-xs border transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-[#7a2e29] text-[#f3ede0] border-[#521d1a] font-semibold'
                        : isNext && !dialogueLocked
                        ? 'bg-[#f3ede0] text-[#24221d] border-[#5d564b] hover:bg-[#d8cfbe] cursor-pointer'
                        : isPast
                        ? 'bg-[#dfd7c6] text-[#837b6d] border-[#b7ad9b] line-through opacity-70'
                        : 'bg-[#e3dccd] text-[#837b6d] border-[#b7ad9b] opacity-65'
                    }`}
                  >
                    {sc.name}
                    {isNext && !dialogueLocked ? ' →' : ''}
                  </button>
                );
              })}
            </div>
          </aside>
        </header>

        {/* Right-side Compact Objective Box (No thick left accent border) */}
        {started && showHintBox && objectiveSummary && (
          <aside className="absolute right-3 sm:right-4 top-[92px] sm:top-[96px] z-20 w-[250px] sm:w-[275px] bg-[#eee8db]/95 border border-[#837b6d] p-3 shadow-[2px_2px_0_rgba(98,92,80,0.45)] text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2 border-b border-[#cfc6b4] pb-1">
              <span className="font-bold text-[#7a2e29] truncate">
                {objectiveSummary.caseCode} · {objectiveSummary.title}
              </span>
            </div>
            <div className="space-y-1">
              {objectiveSummary.steps.map((st, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-1.5 ${
                    st.done ? 'text-[#2b5941] line-through opacity-75' : 'text-[#24221d]'
                  }`}
                >
                  <span className="font-mono-num">{st.done ? '✓' : '□'}</span>
                  <span>{st.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#5d564b] leading-relaxed pt-1 border-t border-[#d8cfbe]">
              {objectiveSummary.note}
            </p>
          </aside>
        )}

        {/* Toast Notification */}
        {noticeText && (
          <div className="absolute left-1/2 top-[12%] -translate-x-1/2 z-30 bg-[#f5efe2] border border-[#7a2e29] px-4 py-2 text-xs sm:text-sm font-medium text-[#24221d] shadow-md max-w-xl text-center animate-fade-slide">
            {noticeText}
          </div>
        )}

        {/* Bottom Area: Archival Dialog Box + HUD Buttons */}
        <div className="mt-auto relative z-30 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3 pointer-events-none">
          {/* Dialogue Box */}
          <section
            onClick={continueDialogue}
            className="pointer-events-auto w-full lg:w-[58%] min-h-[132px] bg-[#eee8da]/95 border-2 border-[#39362f] px-4 sm:px-5 py-3.5 shadow-[5px_5px_0_#625b4c] flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="text-xs sm:text-sm font-bold text-[#7a2e29] mb-1">
                {speaker}
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-[#24221d] min-h-[2.8em]">
                {line}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 mt-1 border-t border-[#d5ccb9]">
              <span className="text-[11px] text-[#686257]">
                {dialogueLocked ? '点击对话栏或按空格继续' : '自由勘查中 · 可点击场景热点或打开真相图谱'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  continueDialogue();
                }}
                className="px-3 py-1 text-xs font-medium bg-[#ded6c8] border border-[#746c5e] text-[#24221d] hover:bg-[#cbb99a] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>{dialogueLocked ? '继续 / 下一句' : '查看提示'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* Bottom-right HUD Action Bar */}
          <nav
            aria-label="档案与工具栏"
            className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2"
          >
            {/* Primary Focal CTA: Truth Deduction Tree Canvas */}
            <button
              type="button"
              onClick={() => {
                playClick(640);
                setActiveWindow('canvas');
              }}
              className="px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#7a2e29] text-[#f5efe2] border border-[#4f1c19] shadow-[2px_2px_0_#4f1c19] hover:bg-[#62231f] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <GitBranch className="w-4 h-4" />
              <span>真相图谱</span>
              {unverifiedUnlockedCount > 0 && (
                <span className="font-mono-num text-[11px] bg-[#f5efe2] text-[#7a2e29] px-1.5 py-0.2 font-bold">
                  {unverifiedUnlockedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(520);
                setActiveWindow('tasks');
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>任务</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(520);
                setActiveWindow('dictionary');
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              <span>字典</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(520);
                setActiveWindow('notebook');
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>笔记</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(520);
                setActiveWindow('clue-shop');
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>线索商店</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(520);
                setActiveWindow('supply');
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>补给</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(420);
                setStarted(false);
                setActiveWindow(null);
              }}
              className="px-2.5 py-2 text-xs bg-[#eee8da] border border-[#615c51] text-[#24221d] shadow-[2px_2px_0_#746c5d] hover:bg-[#d1c3aa] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>主菜单</span>
            </button>
          </nav>
        </div>

        {/* Title / Main Menu Overlay */}
        {!started && !sealedEnding && (
          <div
            className="absolute inset-0 z-40 flex flex-col items-center justify-center text-center px-6"
            style={{
              background: 'radial-gradient(ellipse at 50% 38%, #e4dccb, #8b8273 74%, #22211d)',
            }}
          >
            <div className="max-w-xl space-y-4">
              <p className="text-xs font-mono-num tracking-[0.28em] text-[#3a362e]">
                FOGBELL CASE ARCHIVE · 真相图谱推理版
              </p>
              <h1 className="font-display italic text-4xl sm:text-6xl text-[#24221d] drop-shadow-[2px_2px_0_#b9ad96] text-balance">
                无名者：雾钟档案
              </h1>
              <p className="text-sm sm:text-base tracking-[0.16em] text-[#2b2822]">
                一座城市 · 四份真相 · 在真相图谱中填写线索、维护跨案关联
              </p>
              <div className="pt-2 text-xs text-[#38342d] leading-relaxed max-w-md mx-auto bg-[#eee8da]/75 border border-[#7a7263] px-4 py-3">
                探索雾钟镇收集 35 条线索，在「真相图谱」中为每份触发的真相填入判定对象与关联线索，并维护多份真相之间的因果、伏笔与矛盾关系，最终封存你的专属终局。
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                {savedMeta && (
                  <button
                    type="button"
                    onClick={resumeSavedGame}
                    className="px-6 py-2.5 text-sm font-semibold bg-[#7a2e29] text-[#f3ede0] border border-[#4f1c19] shadow-[3px_3px_0_#4f1c19] hover:bg-[#62231f] transition-colors cursor-pointer"
                  >
                    继续调查（第 {savedMeta.chapter + 1} 卷 · {savedMeta.clueCount}/35 线索）
                  </button>
                )}
                <button
                  type="button"
                  onClick={startNewGame}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#24221d] text-[#f3ede0] border border-[#171612] shadow-[3px_3px_0_#625c50] hover:bg-[#7a2e29] transition-colors cursor-pointer"
                >
                  {savedMeta ? '开始新调查' : '开始调查'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Chapter Transition Screen */}
        {chapterBanner && (
          <div className="absolute inset-0 z-40 bg-[#171612] text-[#e9e2d3] flex flex-col items-center justify-center text-center p-6 animate-fade-slide">
            <div className="text-xs font-mono-num tracking-[0.28em] text-[#b8ad9b]">
              {chapterBanner.sub}
            </div>
            <div className="w-56 h-px bg-[#8f846f] my-5" />
            <h2 className="font-display italic text-3xl sm:text-5xl text-[#f3ede0]">
              {chapterBanner.title}
            </h2>
            <div className="w-56 h-px bg-[#8f846f] my-5" />
            <div className="text-xs tracking-[0.22em] text-[#b8ad9b]">档案正在翻页</div>
          </div>
        )}
      </div>

      {/* Flagship Roottrees-Style Truth Tree Deduction Canvas */}
      <TruthCanvasModal
        open={activeWindow === 'canvas'}
        onClose={() => setActiveWindow(null)}
        collectedClues={collectedClues}
        unlockedTruths={unlockedTruths}
        truthDrafts={truthDrafts}
        relationDrafts={relationDrafts}
        onSelectTarget={handleSelectTarget}
        onAssignClueSlot={handleAssignClueSlot}
        onVerifyTruth={handleVerifyTruth}
        onReopenTruth={handleReopenTruth}
        onVerifyAll={handleVerifyAll}
        onUpdateRelation={handleUpdateRelation}
        onVerifyRelation={handleVerifyRelation}
        onSealFinalCase={handleSealFinalCase}
        allTruthsVerified={allTruthsVerified}
      />

      {/* Supporting Archival Panels */}
      {activeWindow === 'tasks' && (
        <TasksModal
          chapter={chapter}
          scene={scene}
          doneSpots={doneSpots}
          collectedClues={collectedClues}
          unlockedTruths={unlockedTruths}
          truthDrafts={truthDrafts}
          relationDrafts={relationDrafts}
          showHintBox={showHintBox}
          onToggleHintBox={setShowHintBox}
          onOpenCanvas={() => setActiveWindow('canvas')}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'dictionary' && (
        <DictionaryModal
          encounteredNpcs={encounteredNpcs}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'notebook' && (
        <NotebookModal
          coins={coins}
          fatigue={fatigue}
          hunger={hunger}
          thirst={thirst}
          mood={mood}
          faction={faction}
          items={items}
          onChangeFaction={setFaction}
          onAction={(kind) => {
            playClick(500);
            if (kind === 'rest') {
              advanceTime(60);
              setFatigue((f) => Math.max(0, f - 24));
              setLine('短暂休息后，你觉得头脑清醒了不少。');
            } else if (kind === 'eat') {
              setHunger((h) => Math.max(0, h - 25));
              showNotice('吃下干粮，饥饿感减轻了。');
            } else if (kind === 'drink') {
              setThirst((t) => Math.max(0, t - 25));
              showNotice('喝下清水，口渴缓解了。');
            } else if (kind === 'tea') {
              setFatigue((f) => Math.max(0, f - 10));
              setMood((m) => Math.min(100, m + 6));
              showNotice('一杯热茶让你平静下来。');
            }
            setActiveWindow(null);
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'clue-shop' && (
        <ClueShopModal
          coins={coins}
          chapter={chapter}
          collectedClues={collectedClues}
          onBuyClue={(clueId, cost) => {
            if (coins < cost) {
              playErrorTone();
              showNotice('金币不足');
              return;
            }
            playStampVerify();
            setCoins((c) => c - cost);
            grantClues([clueId]);
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'supply' && (
        <SupplyModal
          coins={coins}
          investments={investments}
          verifiedLinksCount={verifiedLinksCount}
          onBuySupply={(name, cost) => {
            if (coins < cost) {
              playErrorTone();
              showNotice('金币不足');
              return;
            }
            playClick(600);
            setCoins((c) => c - cost);
            setItems((prev) => [...prev, name]);
            showNotice(`买入补给：${name}`);
          }}
          onInvest={(kind) => {
            if (coins < 6) {
              playErrorTone();
              showNotice('金币不足');
              return;
            }
            playClick(640);
            setCoins((c) => c - 6);
            setInvestments((prev) => ({ ...prev, [kind]: prev[kind] + 1 }));
            showNotice(kind === 'shop' ? '已投资便利店暗线' : '已投资酒吧暗线');
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'sewer-puzzle' && (
        <SewerPuzzleModal
          onSolved={() => {
            setActiveWindow(null);
            setItems((prev) => (prev.includes('检修闸钥匙') ? prev : [...prev, '检修闸钥匙']));
            showNotice('检修闸开启！你们冲出下水道，奔向雾海堤岸。');
            beginChapter(2);
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {sealedEnding && (
        <EndingScreen
          ending={sealedEnding}
          truthDrafts={truthDrafts}
          relationDrafts={relationDrafts}
          onReturnToCanvas={() => {
            setSealedEnding(null);
            setActiveWindow('canvas');
          }}
          onRestart={startNewGame}
        />
      )}
    </div>
  );
}
