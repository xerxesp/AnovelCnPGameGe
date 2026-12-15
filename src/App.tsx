import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Compass,
  FileJson,
  FileSearch,
  GitBranch,
  LogOut,
  Save,
  ShoppingBag,
  Sliders,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CLUES,
  CLUE_MAP,
  CORE_TRUTH_NODES,
  RELATION_LINKS,
  TRUTH_MAP,
  TRUTH_NODES,
  evaluateRelationLink,
  evaluateTruthExpansions,
  synthesizeFinalEnding,
  validateTruthDraft,
  type RelationDraftState,
  type SynthesizedEnding,
  type TruthDraftState,
  type TruthId,
} from './data/gameData';
import { PROTAGONIST_PORTRAIT, resolveSpeakerPortrait } from './data/portraits';
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DIALOGUE_NODES,
  DOSSIERS,
  DOSSIER_MAP,
  MAP_ORDER,
  TRAITS,
  type DialogueChoice,
  type DialogueNode,
  type MapEntityDef,
  type MapId,
  type TraitId,
} from './data/crpgWorld';
import { CanvasIsoWorld } from './components/CanvasIsoWorld';
import { ChroniclePanel, type ChronicleEntry } from './components/ChroniclePanel';
import { ConfigStudioModal } from './components/ConfigStudioModal';
import { DossierInspectorModal } from './components/DossierInspectorModal';
import { TruthCanvasModal } from './components/TruthCanvasModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  applyContentConfigInPlace,
  hydrateSavedContentConfig,
  isUsingCustomContentConfig,
  resetToDefaultContentConfig,
  type FogbellContentConfig,
} from './data/contentConfig';
import {
  SCHEDULED_NPC_META,
  advanceNocturnalMinutes,
  buildScheduleMovementBulletin,
  formatNocturnalClock,
  getTimePhase,
  jumpToTargetPhase,
  resolveEntityScheduleSlot,
  waitUntilNextPhase,
  type TimePhaseId,
} from './engine/clockSchedule';
import {
  DISTRICT_BLUEPRINTS,
  UNIFIED_GRID_SIZE,
  localToWorldGrid,
  type CorridorGate,
} from './engine/districtMaps';
import {
  GEAR_MAP,
  INITIAL_EQUIPPED_GEAR,
  INITIAL_FACTION_STANDINGS,
  INITIAL_OWNED_GEAR_IDS,
  THOUGHT_MAP,
  TRUTH_TARGET_FACTION_SHIFTS,
  clampReputation,
  computeEffectiveTraits,
  deleteSaveSlot,
  getLatestSaveSnapshot,
  readAllSaveSlots,
  writeSaveSlot,
  type EquippedGearMap,
  type FactionStandingRecord,
  type GearSlotId,
  type SaveSlotId,
  type SavedCrpgSnapshot,
  type WorldFactionId,
} from './engine/rpgSystems';
import {
  buildWorldEchoes,
  evaluateNpcAttitude,
  getFactionName,
  type NpcAttitudeResult,
  type WorldReactivityContext,
} from './engine/worldEchoEngine';
import {
  CharacterModal,
  ClueShopModal,
  DictionaryModal,
  EndingScreen,
  SaveLoadModal,
  SewerPuzzleModal,
  TasksModal,
} from './components/Modals';
import {
  playClick,
  playDiceRoll,
  playErrorTone,
  playFogbellChime,
  playPaperRustle,
  playStampVerify,
  setAmbienceEnabled,
  setAudioMuted,
  updateAmbienceWeather,
} from './utils/sound';

// Hydrate any saved custom JSON content config before initial drafts/state are created
hydrateSavedContentConfig();

type ActiveWindow =
  | null
  | 'tasks'
  | 'dictionary'
  | 'character'
  | 'dossiers'
  | 'canvas'
  | 'world-map'
  | 'clue-shop'
  | 'saves'
  | 'sewer-puzzle'
  | 'config-studio';

function createInitialTruthDrafts(): Record<TruthId, TruthDraftState> {
  const rec = {} as Record<TruthId, TruthDraftState>;
  TRUTH_NODES.forEach((node) => {
    rec[node.id] = {
      targetId: null,
      clueSlots: [null, null, null],
      status: 'unverified',
      feedback: '',
      verifiedTargetId: null,
    };
  });
  return rec;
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

// Multi-slot save helpers are now provided by ./engine/rpgSystems

function makeEntry(entry: Omit<ChronicleEntry, 'id'>): ChronicleEntry {
  return {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
}

export default function App() {
  // Core CRPG world state
  const [started, setStarted] = useState(false);
  const [currentMap, setCurrentMap] = useState<MapId>('yard');
  const [unlockedMaps, setUnlockedMaps] = useState<Set<MapId>>(() => new Set(['yard']));
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>(() =>
    localToWorldGrid('yard', DISTRICT_BLUEPRINTS.yard.spawn)
  );
  const [teleportNonce, setTeleportNonce] = useState(0);

  // Time & RPG stats (19:00 Dusk start for Travelling At Night nocturnal arc)
  const [day, setDay] = useState(1);
  const [minutes, setMinutes] = useState(1140);
  const [coins, setCoins] = useState(8);
  const [traits, setTraits] = useState<Record<TraitId, number>>({
    order: 2,
    doubt: 2,
    economy: 2,
    innovation: 2,
  });
  const [traitPoints, setTraitPoints] = useState(1);
  const [items, setItems] = useState<string[]>(['雾钟档案簿']);
  const [ownedGearIds, setOwnedGearIds] = useState<string[]>(() => [...INITIAL_OWNED_GEAR_IDS]);
  const [equippedGear, setEquippedGear] = useState<EquippedGearMap>(() => ({
    ...INITIAL_EQUIPPED_GEAR,
  }));
  const [activeThoughts, setActiveThoughts] = useState<string[]>(['th_rain_wolf']);
  const [factions, setFactions] = useState<FactionStandingRecord>(() => ({
    ...INITIAL_FACTION_STANDINGS,
  }));

  // Clues, Dossiers & Truth Canvas state
  const [collectedClues, setCollectedClues] = useState<Set<number>>(() => new Set());
  const [collectedDossiers, setCollectedDossiers] = useState<Set<string>>(() => new Set());
  const [extractedPassages, setExtractedPassages] = useState<Set<string>>(() => new Set());
  const [unlockedTruths, setUnlockedTruths] = useState<Set<TruthId>>(() => new Set());
  const [truthDrafts, setTruthDrafts] = useState<Record<TruthId, TruthDraftState>>(createInitialTruthDrafts);
  const [relationDrafts, setRelationDrafts] = useState<Record<string, RelationDraftState>>(createInitialRelationDrafts);
  const [rewardedTruths, setRewardedTruths] = useState<Set<TruthId>>(() => new Set());
  const [rewardedRelations, setRewardedRelations] = useState<Set<string>>(() => new Set());

  // Contextual Dialogue Chronicle (only shown during dialogue / narration playback or manual toggle)
  const [chronicle, setChronicle] = useState<ChronicleEntry[]>([]);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [activeDialogueId, setActiveDialogueId] = useState<string | null>(null);
  const [activeEntityId, setActiveEntityId] = useState<string | null>(null);
  const [interactedEntities, setInteractedEntities] = useState<Set<string>>(() => new Set());
  const [usedChoiceIds, setUsedChoiceIds] = useState<Set<string>>(() => new Set());
  const [completedBranchKeys, setCompletedBranchKeys] = useState<Set<string>>(() => new Set());
  const [encounteredNpcs, setEncounteredNpcs] = useState<Record<string, string>>({});

  // Phase 3: White/Red Check tracking & irreversible world scars
  const [failedWhiteChecks, setFailedWhiteChecks] = useState<Record<string, number>>({});
  const [passedChecks, setPassedChecks] = useState<Set<string>>(() => new Set());
  const [attemptedRedChecks, setAttemptedRedChecks] = useState<Set<string>>(() => new Set());
  const [failedRedChecks, setFailedRedChecks] = useState<Set<string>>(() => new Set());
  const [worldScars, setWorldScars] = useState<string[]>([]);

  // Overlays, save slots, audio & notifications
  const [activeWindow, setActiveWindow] = useState<ActiveWindow>(null);
  const [inspectDossierId, setInspectDossierId] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState('');
  const [sealedEnding, setSealedEnding] = useState<SynthesizedEnding | null>(null);
  const [audioMuted, setAudioMutedState] = useState(false);
  const [saveSlots, setSaveSlots] = useState<Record<SaveSlotId, SavedCrpgSnapshot | null>>(() =>
    readAllSaveSlots()
  );
  const [contentVersion, setContentVersion] = useState(0);
  const noticeTimerRef = useRef<number | null>(null);

  const traitSummary = useMemo(
    () => computeEffectiveTraits(traits, equippedGear, activeThoughts),
    [traits, equippedGear, activeThoughts]
  );

  const latestSave = useMemo<SavedCrpgSnapshot | null>(() => {
    let best: SavedCrpgSnapshot | null = null;
    for (const s of Object.values(saveSlots) as (SavedCrpgSnapshot | null)[]) {
      if (!s) continue;
      if (!best || (s.savedAt ?? 0) > (best.savedAt ?? 0)) best = s;
    }
    return best;
  }, [saveSlots]);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(''), 3000);
  }, []);

  const appendChronicle = useCallback((...entries: Omit<ChronicleEntry, 'id'>[]) => {
    setChronicle((prev) => [...prev.slice(-48), ...entries.map(makeEntry)]);
  }, []);

  const advanceTime = useCallback(
    (step = 18) => {
      const res = advanceNocturnalMinutes(day, minutes, step);
      setDay(res.day);
      setMinutes(res.minutes);
      if (res.phaseChanged) {
        playFogbellChime();
        updateAmbienceWeather(res.nextPhase.rainIntensity);
        const movementNote = buildScheduleMovementBulletin(res.nextPhase.id, unlockedMaps);
        appendChronicle({
          kind: 'narration',
          speaker: `时序推移 · 第 ${res.day} 夜 ${res.nextPhase.label}`,
          text: `${res.nextPhase.dispatch} ${movementNote}`,
        });
        setChronicleOpen(true);
      }
    },
    [day, minutes, unlockedMaps, appendChronicle]
  );

  const handleWaitNextPhase = useCallback(
    (sourceLabel = '街角静候') => {
      playFogbellChime();
      const res = waitUntilNextPhase(day, minutes);
      setDay(res.day);
      setMinutes(res.minutes);
      updateAmbienceWeather(res.nextPhase.rainIntensity);
      const formatted = formatNocturnalClock(res.day, res.minutes);
      const movementNote = buildScheduleMovementBulletin(res.nextPhase.id, unlockedMaps);
      showNotice(`时序已推进至 ${formatted.fullLabel}`);
      appendChronicle({
        kind: 'narration',
        speaker: `${sourceLabel} · ${formatted.fullLabel}`,
        text: `${res.nextPhase.dispatch} ${movementNote}`,
      });
      setChronicleOpen(true);
    },
    [day, minutes, unlockedMaps, showNotice, appendChronicle]
  );

  const handleJumpToPhase = useCallback(
    (targetPhase: TimePhaseId) => {
      playFogbellChime();
      const res = jumpToTargetPhase(day, minutes, targetPhase);
      setDay(res.day);
      setMinutes(res.minutes);
      updateAmbienceWeather(res.nextPhase.rainIntensity);
      const formatted = formatNocturnalClock(res.day, res.minutes);
      const movementNote = buildScheduleMovementBulletin(res.nextPhase.id, unlockedMaps);
      showNotice(`已静候至 ${formatted.fullLabel}`);
      appendChronicle({
        kind: 'narration',
        speaker: `日程蹲守 · ${formatted.fullLabel}`,
        text: `${res.nextPhase.dispatch} ${movementNote}`,
      });
    },
    [day, minutes, unlockedMaps, showNotice, appendChronicle]
  );

  const handleToggleAudioMute = useCallback(() => {
    setAudioMutedState((prev) => {
      const nextMuted = !prev;
      setAudioMuted(nextMuted);
      if (!nextMuted) {
        setAmbienceEnabled(true, getTimePhase(minutes).rainIntensity);
        playClick(540);
      }
      showNotice(nextMuted ? '已静音（关闭夜雨声景与音效）' : '已开启雾钟夜雨声景与音效');
      return nextMuted;
    });
  }, [minutes, showNotice]);

  const applyFactionShifts = useCallback((shifts: Partial<FactionStandingRecord>) => {
    setFactions((prev) => {
      const next = { ...prev };
      (Object.entries(shifts) as [WorldFactionId, number][]).forEach(([fid, delta]) => {
        next[fid] = clampReputation(next[fid] + delta);
      });
      return next;
    });
  }, []);

  const timeString = useMemo(() => formatNocturnalClock(day, minutes).fullLabel, [day, minutes]);
  const timePhase = useMemo(() => getTimePhase(minutes).id, [minutes]);

  const verifiedTargetIds = useMemo(
    () =>
      new Set(
        Object.values(truthDrafts)
          .filter((d) => d.status === 'verified' && d.verifiedTargetId)
          .map((d) => d.verifiedTargetId as string)
      ),
    [truthDrafts]
  );

  const consistentLinkCount = useMemo(
    () => Object.values(relationDrafts).filter((r) => r.status === 'consistent').length,
    [relationDrafts]
  );

  const worldReactivityCtx = useMemo<WorldReactivityContext>(
    () => ({
      verifiedTargetIds,
      consistentLinkCount,
      factions,
      attemptedRedChecks,
      failedRedChecks,
      worldScars,
      timePhase,
    }),
    [
      verifiedTargetIds,
      consistentLinkCount,
      factions,
      attemptedRedChecks,
      failedRedChecks,
      worldScars,
      timePhase,
    ]
  );

  // Evaluate NPC attitudes across all districts (supports cross-district visitors & schedule tracker)
  const npcAttitudes = useMemo<Record<string, NpcAttitudeResult>>(() => {
    const rec: Record<string, NpcAttitudeResult> = {};
    (Object.keys(CRPG_MAPS) as MapId[]).forEach((mId) => {
      CRPG_MAPS[mId].entities.forEach((ent) => {
        if (ent.kind === 'npc') {
          rec[ent.id] = evaluateNpcAttitude(ent.id, worldReactivityCtx);
        }
      });
    });
    return rec;
  }, [worldReactivityCtx]);

  const activeAttitude = useMemo<NpcAttitudeResult | null>(
    () => (activeEntityId ? npcAttitudes[activeEntityId] ?? null : null),
    [activeEntityId, npcAttitudes]
  );

  const activeScheduleNote = useMemo<string | null>(() => {
    if (!activeEntityId) return null;
    const meta = SCHEDULED_NPC_META.find((m) => m.entityId === activeEntityId);
    if (!meta) return null;
    const resolved = resolveEntityScheduleSlot(
      meta.entityId,
      meta.homeMap,
      timePhase,
      unlockedMaps
    );
    return resolved.statusNote ?? null;
  }, [activeEntityId, timePhase, unlockedMaps]);

  const worldEchoes = useMemo(
    () => buildWorldEchoes(worldReactivityCtx),
    [worldReactivityCtx]
  );

  const allTruthsVerified = useMemo(
    () => CORE_TRUTH_NODES.every((n) => truthDrafts[n.id]?.status === 'verified'),
    [truthDrafts, contentVersion]
  );

  const spawnedExpansions = useMemo(
    () => evaluateTruthExpansions(truthDrafts),
    [truthDrafts, contentVersion]
  );

  const activeBranchQuests = useMemo(
    () => BRANCH_QUESTS.filter((q) => verifiedTargetIds.has(q.triggerTargetId)),
    [verifiedTargetIds, contentVersion]
  );

  const uncompletedBranchCount = useMemo(
    () => activeBranchQuests.filter((q) => !completedBranchKeys.has(q.completeByKey)).length,
    [activeBranchQuests, completedBranchKeys]
  );

  const pendingDossierPassages = useMemo(() => {
    let count = 0;
    DOSSIERS.forEach((d) => {
      if (!collectedDossiers.has(d.id)) return;
      d.passages.forEach((p) => {
        if (!extractedPassages.has(p.id)) count++;
      });
    });
    return count;
  }, [collectedDossiers, extractedPassages, contentVersion]);

  const unverifiedCanvasCount = useMemo(
    () =>
      [...unlockedTruths].filter((tid) => TRUTH_MAP[tid] && truthDrafts[tid]?.status !== 'verified').length +
      Object.values(relationDrafts).filter((r) => r.status === 'stale' || r.status === 'conflict').length,
    [unlockedTruths, truthDrafts, relationDrafts, contentVersion]
  );

  const unlockTruth = useCallback(
    (truthIndex: number) => {
      const tid = `TRUTH_${truthIndex}` as TruthId;
      setUnlockedTruths((prev) => {
        if (prev.has(tid)) return prev;
        const next = new Set(prev);
        next.add(tid);
        const tDef = TRUTH_MAP[tid];
        showNotice(`核心案卷已记入真相图谱：${tDef.caseCode} · ${tDef.title}`);
        appendChronicle({
          kind: 'branch',
          text: `核心案卷已记入真相图谱：${tDef.caseCode}「${tDef.title}」`,
          detail: '已在「真相图谱」新增对应案卷。请继续在地图中搜集线索并填入图谱核验。',
        });
        return next;
      });
    },
    [showNotice, appendChronicle]
  );

  const grantClues = useCallback(
    (ids: number[], silentLog = false) => {
      setCollectedClues((prev) => {
        const added: string[] = [];
        const next = new Set(prev);
        ids.forEach((id) => {
          if (!next.has(id) && CLUE_MAP[id]) {
            next.add(id);
            added.push(CLUE_MAP[id].name);
          }
        });
        if (added.length > 0) {
          showNotice(`获得线索：${added.join('、')}`);
          if (!silentLog) {
            appendChronicle({
              kind: 'reward',
              text: `收录线索：${added.join(' · ')}`,
              detail: '已归入「真相图谱」右侧线索档案库，可用于推理与维护跨案关联。',
            });
          }
        }
        return next;
      });
    },
    [showNotice, appendChronicle]
  );

  const completeBranchQuestKey = useCallback(
    (key: string) => {
      if (completedBranchKeys.has(key)) return;
      const quest = BRANCH_QUESTS.find((q) => q.completeByKey === key && verifiedTargetIds.has(q.triggerTargetId));
      setCompletedBranchKeys((prev) => new Set(prev).add(key));
      if (quest) {
        playStampVerify();
        setCoins((c) => c + quest.rewardCoins);
        setTraitPoints((p) => p + 1);
        if (quest.rewardClueId !== undefined) {
          grantClues([quest.rewardClueId], true);
        }
        showNotice(`分歧任务完成：《${quest.title}》（+${quest.rewardCoins} 金币，+1 特质点）`);
        appendChronicle({
          kind: 'branch',
          text: `分歧后续任务完成：《${quest.title}》`,
          detail: `获得 +${quest.rewardCoins} 金币与 +1 角色特质点。你锁定的真相分歧正在改写雾钟镇的调查走向。`,
        });
      }
    },
    [completedBranchKeys, verifiedTargetIds, grantClues, showNotice, appendChronicle]
  );

  // Seamless on-foot crossing between districts on the unified 50x50 Fogbell Town map
  const handleDistrictZoneChange = useCallback(
    (nextMap: MapId) => {
      setCurrentMap(nextMap);
      setUnlockedMaps((prev) => (prev.has(nextMap) ? prev : new Set(prev).add(nextMap)));
      advanceTime(10);

      const mDef = CRPG_MAPS[nextMap];
      showNotice(`步入街区 · ${mDef.name}`);
      appendChronicle({
        kind: 'narration',
        speaker: `步入 · ${mDef.name}`,
        text: mDef.atmosphere,
      });

      if (nextMap === 'cellar') unlockTruth(1);
      if (nextMap === 'park') unlockTruth(2);
      if (nextMap === 'harbor') unlockTruth(3);
    },
    [advanceTime, showNotice, appendChronicle, unlockTruth]
  );

  const handleLockedGateInteract = useCallback(
    (gate: CorridorGate) => {
      playErrorTone();
      showNotice(gate.lockedHint);
    },
    [showNotice]
  );

  const travelToMap = useCallback(
    (target: MapId, bypassLock = false) => {
      if (!bypassLock && !unlockedMaps.has(target)) {
        if (target === 'cellar') {
          if (!unlockedTruths.has('TRUTH_0')) {
            playErrorTone();
            showNotice('出门前请先检查路沿「损毁的脚踏车」，触发第一份真相。');
            return;
          }
        } else if (target === 'park') {
          if (!unlockedTruths.has('TRUTH_1')) {
            playErrorTone();
            showNotice('请先在地库中与成员交谈或查看黑白电视机，触发「案卷 02」。');
            return;
          }
        } else if (target === 'harbor') {
          playErrorTone();
          showNotice('通往雾海码头的暗渠尚未打开——请先破解公园的「下水道检修闸」。');
          return;
        }
      }

      playClick(560);
      advanceTime(25);
      setUnlockedMaps((prev) => new Set(prev).add(target));
      setCurrentMap(target);
      setPlayerPos(localToWorldGrid(target, DISTRICT_BLUEPRINTS[target].spawn));
      setTeleportNonce((n) => n + 1);
      setActiveDialogueId(null);
      setActiveEntityId(null);

      const mDef = CRPG_MAPS[target];
      appendChronicle({
        kind: 'narration',
        speaker: `抵达 · ${mDef.name}`,
        text: mDef.atmosphere,
      });
      setChronicleOpen(true);

      if (target === 'cellar') unlockTruth(1);
      if (target === 'park') unlockTruth(2);
      if (target === 'harbor') unlockTruth(3);
    },
    [unlockedMaps, unlockedTruths, advanceTime, appendChronicle, showNotice, unlockTruth]
  );

  const buildCurrentSnapshot = useCallback(
    (): SavedCrpgSnapshot => ({
      version: 3,
      savedAt: Date.now(),
      currentMap,
      unlockedMaps: [...unlockedMaps],
      playerPos,
      day,
      minutes,
      coins,
      traits,
      traitPoints,
      items,
      ownedGearIds,
      equippedGear,
      activeThoughts,
      factions,
      collectedClues: [...collectedClues],
      collectedDossiers: [...collectedDossiers],
      extractedPassages: [...extractedPassages],
      unlockedTruths: [...unlockedTruths],
      truthDrafts,
      relationDrafts,
      rewardedTruths: [...rewardedTruths],
      rewardedRelations: [...rewardedRelations],
      interactedEntities: [...interactedEntities],
      usedChoiceIds: [...usedChoiceIds],
      completedBranchKeys: [...completedBranchKeys],
      encounteredNpcs,
      chronicle: chronicle.slice(-30),
      failedWhiteChecks,
      passedChecks: [...passedChecks],
      attemptedRedChecks: [...attemptedRedChecks],
      failedRedChecks: [...failedRedChecks],
      worldScars,
    }),
    [
      currentMap,
      unlockedMaps,
      playerPos,
      day,
      minutes,
      coins,
      traits,
      traitPoints,
      items,
      ownedGearIds,
      equippedGear,
      activeThoughts,
      factions,
      collectedClues,
      collectedDossiers,
      extractedPassages,
      unlockedTruths,
      truthDrafts,
      relationDrafts,
      rewardedTruths,
      rewardedRelations,
      interactedEntities,
      usedChoiceIds,
      completedBranchKeys,
      encounteredNpcs,
      chronicle,
      failedWhiteChecks,
      passedChecks,
      attemptedRedChecks,
      failedRedChecks,
      worldScars,
    ]
  );

  // Auto-save to slot 'auto' for GitHub Pages persistence
  useEffect(() => {
    if (!started) return;
    writeSaveSlot('auto', buildCurrentSnapshot());
    setSaveSlots(readAllSaveSlots());
  }, [started, buildCurrentSnapshot]);

  const applySnapshot = useCallback(
    (snap: SavedCrpgSnapshot, label = '已恢复雾钟档案进度') => {
      playClick(600);
      setSealedEnding(null);
      setActiveWindow(null);
      setCurrentMap(snap.currentMap);
      setUnlockedMaps(new Set(snap.unlockedMaps || ['yard']));
      const savedPos = snap.playerPos;
      const fallbackWorldPos = localToWorldGrid(
        snap.currentMap,
        DISTRICT_BLUEPRINTS[snap.currentMap].spawn
      );
      let validGridPos = fallbackWorldPos;
      if (
        savedPos &&
        savedPos.x >= 0 &&
        savedPos.x < UNIFIED_GRID_SIZE &&
        savedPos.y >= 0 &&
        savedPos.y < UNIFIED_GRID_SIZE
      ) {
        // Backward-compatibility: migrate legacy 24x24 local coordinates to unified 50x50 world grid
        if (snap.currentMap !== 'yard' && savedPos.x < 24 && savedPos.y < 24) {
          validGridPos = localToWorldGrid(snap.currentMap, savedPos);
        } else {
          validGridPos = savedPos;
        }
      }
      setPlayerPos(validGridPos);
      setTeleportNonce((n) => n + 1);
      setDay(snap.day ?? 1);
      setMinutes(snap.minutes ?? 1140);
      setCoins(snap.coins ?? 8);
      setTraits(snap.traits || { order: 2, doubt: 2, economy: 2, innovation: 2 });
      setTraitPoints(snap.traitPoints ?? 0);
      setItems(snap.items || ['雾钟档案簿']);
      setOwnedGearIds(snap.ownedGearIds || [...INITIAL_OWNED_GEAR_IDS]);
      setEquippedGear(snap.equippedGear || { ...INITIAL_EQUIPPED_GEAR });
      setActiveThoughts(snap.activeThoughts || ['th_rain_wolf']);
      setFactions(snap.factions || { ...INITIAL_FACTION_STANDINGS });
      setCollectedClues(new Set(snap.collectedClues || []));
      setCollectedDossiers(new Set(snap.collectedDossiers || []));
      setExtractedPassages(new Set(snap.extractedPassages || []));
      setUnlockedTruths(new Set(snap.unlockedTruths || []));
      setTruthDrafts({ ...createInitialTruthDrafts(), ...snap.truthDrafts });
      setRelationDrafts({ ...createInitialRelationDrafts(), ...snap.relationDrafts });
      setRewardedTruths(new Set(snap.rewardedTruths || []));
      setRewardedRelations(new Set(snap.rewardedRelations || []));
      setInteractedEntities(new Set(snap.interactedEntities || []));
      setUsedChoiceIds(new Set(snap.usedChoiceIds || []));
      setCompletedBranchKeys(new Set(snap.completedBranchKeys || []));
      setEncounteredNpcs(snap.encounteredNpcs || {});
      setFailedWhiteChecks(snap.failedWhiteChecks || {});
      setPassedChecks(new Set(snap.passedChecks || []));
      setAttemptedRedChecks(new Set(snap.attemptedRedChecks || []));
      setFailedRedChecks(new Set(snap.failedRedChecks || []));
      setWorldScars(snap.worldScars || []);
      setChronicle(snap.chronicle || []);
      setActiveDialogueId(null);
      setActiveEntityId(null);
      setChronicleOpen(false);
      setStarted(true);
      if (!audioMuted) {
        setAmbienceEnabled(true, getTimePhase(snap.minutes ?? 1140).rainIntensity);
      }
      showNotice(label);
    },
    [audioMuted, showNotice]
  );

  const startNewGame = () => {
    playClick(600);
    if (!audioMuted) {
      setAmbienceEnabled(true, getTimePhase(1140).rainIntensity);
    }
    setStarted(true);
    setSealedEnding(null);
    setActiveWindow(null);
    setCurrentMap('yard');
    setUnlockedMaps(new Set(['yard']));
    setPlayerPos(localToWorldGrid('yard', DISTRICT_BLUEPRINTS.yard.spawn));
    setTeleportNonce((n) => n + 1);
    setDay(1);
    setMinutes(1140);
    setCoins(8);
    setTraits({ order: 2, doubt: 2, economy: 2, innovation: 2 });
    setTraitPoints(1);
    setItems(['雾钟档案簿']);
    setOwnedGearIds([...INITIAL_OWNED_GEAR_IDS]);
    setEquippedGear({ ...INITIAL_EQUIPPED_GEAR });
    setActiveThoughts(['th_rain_wolf']);
    setFactions({ ...INITIAL_FACTION_STANDINGS });
    setCollectedClues(new Set());
    setCollectedDossiers(new Set());
    setExtractedPassages(new Set());
    setUnlockedTruths(new Set());
    setTruthDrafts(createInitialTruthDrafts());
    setRelationDrafts(createInitialRelationDrafts());
    setRewardedTruths(new Set());
    setRewardedRelations(new Set());
    setInteractedEntities(new Set());
    setUsedChoiceIds(new Set());
    setCompletedBranchKeys(new Set());
    setEncounteredNpcs({});
    setFailedWhiteChecks({});
    setPassedChecks(new Set());
    setAttemptedRedChecks(new Set());
    setFailedRedChecks(new Set());
    setWorldScars([]);
    setActiveDialogueId(null);
    setActiveEntityId(null);
    setChronicle([
      makeEntry({
        kind: 'narration',
        speaker: '序幕 · 雾钟镇夜行',
        text: '细雨打湿了北巷的石板路。你刚准备骑车前往无名者地库，却发现脚踏车蹊跷地歪倒在路沿，公用电话亭正响个不停。',
      }),
      makeEntry({
        kind: 'inner',
        trait: 'doubt',
        text: '先走近检查「损毁的脚踏车」触发第一份真相，再搜集院落里的「资料」并询问邻居与好友。随后打开真相图谱锁定你的判断——随着夜晚推移，涉案人物会按全城日程跨区行动。',
      }),
    ]);
    setChronicleOpen(true);
  };

  const resumeSavedGame = () => {
    const latest = getLatestSaveSnapshot();
    if (!latest) {
      startNewGame();
      return;
    }
    applySnapshot(latest.snapshot, '已恢复最近一次雾钟档案进度');
  };

  // Enter a dialogue node and pop open the contextual dialogue drawer (with Phase 3 World Echo reactions & consequences)
  const enterDialogueNode = useCallback(
    (nodeId: string, approachEntityId?: string) => {
      const node: DialogueNode | undefined = DIALOGUE_NODES[nodeId];
      if (!node) return;
      setActiveDialogueId(nodeId);
      setChronicleOpen(true);
      advanceTime(8 + (node.advanceMinutes ?? 0));

      const additions: Omit<ChronicleEntry, 'id'>[] = [];

      // If initiating dialogue with a reactive NPC whose attitude shifted, log their live Truth-echo reaction first
      if (approachEntityId) {
        const att = evaluateNpcAttitude(approachEntityId, worldReactivityCtx);
        if (att.echoQuote) {
          additions.push({
            kind: 'narration',
            speaker: `${node.speaker} · 态度回响（${att.label}）`,
            text: att.echoQuote,
          });
        }
      }

      additions.push({ kind: 'speech', speaker: node.speaker, text: node.text });

      if (node.innerVoice) {
        additions.push({
          kind: 'inner',
          trait: node.innerVoice.trait,
          text: node.innerVoice.text,
        });
      }

      if (node.factionShifts) {
        applyFactionShifts(node.factionShifts);
        const shiftText = (Object.entries(node.factionShifts) as [WorldFactionId, number][])
          .map(([fid, d]) => `${getFactionName(fid)} ${d > 0 ? `+${d}` : d}`)
          .join(' · ');
        additions.push({
          kind: 'reward',
          text: `阵营局势变动：${shiftText}`,
        });
      }

      if (node.scarNote) {
        setWorldScars((prev) => (prev.includes(node.scarNote!) ? prev : [...prev, node.scarNote!]));
        additions.push({
          kind: 'branch',
          text: `不可逆印记已刻入雾钟档案：${node.scarNote}`,
          detail: '这次红检定结果已永久改变涉事人物的态度与你的调查档案。',
        });
      }

      appendChronicle(...additions);

      if (node.npcName) {
        setEncounteredNpcs((prev) => ({ ...prev, [node.npcName!]: node.text }));
      }
      if (node.unlockTruth !== undefined) {
        unlockTruth(node.unlockTruth);
      }
      if (node.grantClues && node.grantClues.length > 0) {
        grantClues(node.grantClues);
      }
      if (node.grantCoins) {
        setCoins((c) => c + node.grantCoins!);
      }
      if (node.unlockMap) {
        const mId = node.unlockMap;
        setUnlockedMaps((prev) => new Set(prev).add(mId));
        showNotice(`已打通前往「${CRPG_MAPS[mId].name}」的路线！`);
      }
      if (node.completeBranchKey) {
        completeBranchQuestKey(node.completeBranchKey);
      }
    },
    [
      advanceTime,
      worldReactivityCtx,
      applyFactionShifts,
      appendChronicle,
      unlockTruth,
      grantClues,
      showNotice,
      completeBranchQuestKey,
    ]
  );

  // Clicking / walking up to an entity on the Isometric CRPG Map
  const handleInteractEntity = useCallback(
    (entity: MapEntityDef) => {
      playClick(540);
      setInteractedEntities((prev) => new Set(prev).add(entity.id));

      if (entity.kind === 'portal' && entity.targetMap) {
        travelToMap(entity.targetMap);
        return;
      }

      if (entity.kind === 'dossier' && entity.dossierId) {
        const dos = DOSSIER_MAP[entity.dossierId];
        if (!dos) return;
        playPaperRustle();
        const alreadyOwned = collectedDossiers.has(dos.id);
        if (!alreadyOwned) {
          setCollectedDossiers((prev) => new Set(prev).add(dos.id));
          showNotice(`拾取档案资料：《${dos.title}》`);
          appendChronicle({
            kind: 'reward',
            text: `收集资料：《${dos.title}》（${dos.code}）`,
            detail: '已打开资料检视台——点击高亮段落即可从中提取关键线索。',
          });
        }
        setInspectDossierId(dos.id);
        setActiveWindow('dossiers');
        return;
      }

      if (entity.dialogueId) {
        setActiveEntityId(entity.id);
        enterDialogueNode(entity.dialogueId, entity.kind === 'npc' ? entity.id : undefined);
      }
    },
    [travelToMap, collectedDossiers, showNotice, appendChronicle, enterDialogueNode]
  );

  // Selecting a branching choice in the contextual CRPG Dialogue Drawer (Phase 3: Red/White Checks + Multi-Solutions)
  const handleSelectChoice = useCallback(
    (choice: DialogueChoice, effectiveDifficulty?: number) => {
      if (choice.costCoins) {
        if (coins < choice.costCoins) {
          playErrorTone();
          showNotice(`金币不足，该交涉需要 ${choice.costCoins} 金币。`);
          return;
        }
        setCoins((c) => c - choice.costCoins!);
        appendChronicle({
          kind: 'reward',
          text: `支付交涉筹码：-${choice.costCoins} 金币`,
        });
      }

      playClick(500);
      setUsedChoiceIds((prev) => new Set(prev).add(choice.id));

      if (choice.grantCoins) {
        setCoins((c) => c + choice.grantCoins!);
      }
      if (choice.factionShifts) {
        applyFactionShifts(choice.factionShifts);
      }
      if (choice.unlockMap) {
        const mId = choice.unlockMap;
        setUnlockedMaps((prev) => new Set(prev).add(mId));
        showNotice(`已打通前往「${CRPG_MAPS[mId].name}」的路线！`);
      }
      if (choice.grantClues && choice.grantClues.length > 0) {
        grantClues(choice.grantClues);
      }
      if (choice.unlockTruth !== undefined) {
        unlockTruth(choice.unlockTruth);
      }
      if (choice.completeBranchKey) {
        completeBranchQuestKey(choice.completeBranchKey);
      }

      if (choice.check) {
        playDiceRoll();
        const d1 = 1 + Math.floor(Math.random() * 6);
        const d2 = 1 + Math.floor(Math.random() * 6);
        const bonus = traitSummary.effective[choice.check.trait];
        const diff = effectiveDifficulty ?? choice.check.difficulty;
        const total = d1 + d2 + bonus;
        const passed = total >= diff;
        const tDef = TRAITS[choice.check.trait];
        const kindLabel = choice.check.kind === 'red' ? '红检定' : '白检定';
        const skillTag = choice.check.skillName ? ` · ${choice.check.skillName}` : '';

        if (choice.check.kind === 'red') {
          setAttemptedRedChecks((prev) => new Set(prev).add(choice.id));
          if (!passed) {
            setFailedRedChecks((prev) => new Set(prev).add(choice.id));
          } else {
            setPassedChecks((prev) => new Set(prev).add(choice.id));
          }
        } else {
          if (passed) {
            setPassedChecks((prev) => new Set(prev).add(choice.id));
            setFailedWhiteChecks((prev) => {
              const next = { ...prev };
              delete next[choice.id];
              return next;
            });
          } else {
            setFailedWhiteChecks((prev) => ({ ...prev, [choice.id]: bonus }));
          }
        }

        if (passed) {
          playStampVerify();
        } else {
          playErrorTone();
        }

        appendChronicle({
          kind: 'roll',
          text: `${kindLabel}${skillTag} 2d6 [${d1}+${d2}] + ${tDef.name} ${bonus} = ${total} / 难度 ${diff}`,
          detail: passed
            ? '检定成功'
            : choice.check.kind === 'red'
            ? '红检定失败（不可逆）'
            : '白检定暂锁',
        });

        enterDialogueNode(passed ? choice.check.successNodeId : choice.check.failNodeId);
        return;
      }

      if (choice.openModal === 'canvas') {
        setActiveDialogueId(null);
        setActiveEntityId(null);
        setChronicleOpen(false);
        setActiveWindow('canvas');
        return;
      }

      if (choice.openModal === 'sewer-puzzle') {
        setActiveDialogueId(null);
        setActiveEntityId(null);
        setChronicleOpen(false);
        setActiveWindow('sewer-puzzle');
        return;
      }

      if (choice.nextNodeId) {
        enterDialogueNode(choice.nextNodeId);
        return;
      }

      if (choice.endConversation) {
        setActiveDialogueId(null);
        setActiveEntityId(null);
        setChronicleOpen(false);
      }
    },
    [
      coins,
      traitSummary.effective,
      applyFactionShifts,
      grantClues,
      unlockTruth,
      completeBranchQuestKey,
      showNotice,
      appendChronicle,
      enterDialogueNode,
    ]
  );

  // Extracting a clue from a collected Dossier passage
  const handleExtractPassage = (dossierId: string, passageId: string, clueId: number) => {
    if (extractedPassages.has(passageId)) return;
    playPaperRustle();
    playStampVerify();
    setExtractedPassages((prev) => new Set(prev).add(passageId));
    const dos = DOSSIER_MAP[dossierId];
    const clue = CLUE_MAP[clueId];
    grantClues([clueId], true);
    appendChronicle({
      kind: 'reward',
      text: `从《${dos?.title ?? '资料'}》提取线索：「${clue?.name ?? ''}」`,
      detail: clue?.summary,
    });
  };

  // =====================================================================
  // TRUTH CANVAS HANDLERS (Preserved + Triggers Divergent Branch Quests!)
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

  const unlockExpansionsForDrafts = useCallback(
    (nextAllDrafts: Record<TruthId, TruthDraftState>) => {
      const expansions = evaluateTruthExpansions(nextAllDrafts);
      const newlyUnlocked = expansions.filter((exp) => !unlockedTruths.has(exp.nodeId));
      if (newlyUnlocked.length === 0) return;

      setUnlockedTruths((prev) => {
        const next = new Set(prev);
        newlyUnlocked.forEach((exp) => next.add(exp.nodeId));
        return next;
      });

      playStampVerify();
      const first = newlyUnlocked[0];
      const firstDef = TRUTH_MAP[first.nodeId];
      const kindPrefix = first.kind === 'sub' ? '派生子真相' : '新增延申真相';
      showNotice(
        newlyUnlocked.length === 1
          ? `${kindPrefix}：${firstDef.caseCode} · ${firstDef.title}`
          : `交叉线索触发 ${newlyUnlocked.length} 项图谱扩展！`
      );

      newlyUnlocked.forEach((exp) => {
        const expDef = TRUTH_MAP[exp.nodeId];
        appendChronicle({
          kind: 'branch',
          text: `${exp.kind === 'sub' ? '子真相已派生' : '新增延申真相'}：${expDef.caseCode}「${expDef.title}」`,
          detail: exp.reason,
        });
      });
    },
    [unlockedTruths, showNotice, appendChronicle]
  );

  const applyVerificationSideEffects = useCallback(
    (truthId: TruthId, target: { id: string; label: string }) => {
      const nodeDef = TRUTH_MAP[truthId];
      if (truthId === 'TRUTH_0') {
        setUnlockedMaps((prev) => new Set(prev).add('cellar'));
      } else if (truthId === 'TRUTH_1') {
        setUnlockedMaps((prev) => new Set(prev).add('park'));
      }

      if (!rewardedTruths.has(truthId)) {
        setRewardedTruths((prev) => new Set(prev).add(truthId));
        const coinReward = nodeDef.kind === 'extended' ? 4 : nodeDef.kind === 'sub' ? 2 : 3;
        setCoins((c) => c + coinReward);
        if (nodeDef.kind === 'core' || nodeDef.kind === 'extended') {
          setTraitPoints((p) => p + 1);
        }
      }

      const shifts = TRUTH_TARGET_FACTION_SHIFTS[target.id];
      if (shifts) {
        applyFactionShifts(shifts);
      }

      const branchQuest = BRANCH_QUESTS.find((q) => q.triggerTargetId === target.id);
      if (branchQuest) {
        showNotice(`自动核验通过！分歧已锁定，触发任务：《${branchQuest.title}》`);
        appendChronicle({
          kind: 'branch',
          text: `真相自动核验（${nodeDef.caseCode} → ${target.label}）`,
          detail: `触发专属后续任务《${branchQuest.title}》：${branchQuest.objective}。`,
        });
      } else if (nodeDef.kind === 'sub') {
        showNotice(`子真相「${nodeDef.title}」自动核验通过！`);
      } else if (nodeDef.kind === 'extended') {
        showNotice(`延申真相「${nodeDef.title}」自动核验通过！（+4 金币，+1 特质点）`);
      } else {
        showNotice(`${nodeDef.caseCode} 自动核验通过！可在补充交叉线索槽尝试扩展子真相或新真相。`);
      }
    },
    [rewardedTruths, applyFactionShifts, showNotice, appendChronicle]
  );

  const commitDraftWithAutoVerify = useCallback(
    (truthId: TruthId, candidateDraft: TruthDraftState, wasAlreadyVerified: boolean) => {
      const res = validateTruthDraft(truthId, candidateDraft);

      if (!res.ready) {
        const updatedDraft: TruthDraftState = {
          ...candidateDraft,
          status: 'unverified',
          feedback: res.feedback,
          verifiedTargetId: null,
        };
        setTruthDrafts((prev) => ({ ...prev, [truthId]: updatedDraft }));
        if (wasAlreadyVerified) {
          markConnectedRelationsStale(truthId);
        }
        return;
      }

      if (!res.ok || !res.target) {
        playErrorTone();
        const updatedDraft: TruthDraftState = {
          ...candidateDraft,
          status: 'error',
          feedback: res.feedback,
          verifiedTargetId: null,
        };
        setTruthDrafts((prev) => ({ ...prev, [truthId]: updatedDraft }));
        if (wasAlreadyVerified) {
          markConnectedRelationsStale(truthId);
        }
        return;
      }

      // Auto-verification succeeded!
      const target = res.target;
      const branchQuest = BRANCH_QUESTS.find((q) => q.triggerTargetId === target.id);
      const verifiedDraft: TruthDraftState = {
        ...candidateDraft,
        status: 'verified',
        feedback: branchQuest
          ? `${res.feedback} 【已触发后续分歧任务：《${branchQuest.title}》】`
          : res.feedback,
        verifiedTargetId: target.id,
      };

      const nextAllDrafts: Record<TruthId, TruthDraftState> = {
        ...truthDrafts,
        [truthId]: verifiedDraft,
      };
      setTruthDrafts(nextAllDrafts);

      if (!wasAlreadyVerified) {
        playStampVerify();
        applyVerificationSideEffects(truthId, target);
      } else {
        // Core Truth was already verified and player just updated Slot 2 (补充交叉线索)
        const newlyTriggered = evaluateTruthExpansions(nextAllDrafts).filter(
          (exp) => !unlockedTruths.has(exp.nodeId)
        );
        if (newlyTriggered.length === 0 && candidateDraft.clueSlots[2] !== null) {
          const clueName = CLUE_MAP[candidateDraft.clueSlots[2]]?.name ?? '交叉线索';
          showNotice(`已收录补充交叉线索「${clueName}」（暂未触发新扩展，可尝试其他关联线索）`);
        }
      }

      unlockExpansionsForDrafts(nextAllDrafts);
    },
    [
      truthDrafts,
      unlockedTruths,
      markConnectedRelationsStale,
      applyVerificationSideEffects,
      unlockExpansionsForDrafts,
      showNotice,
    ]
  );

  const handleSelectTarget = (truthId: TruthId, targetId: string | null) => {
    const prevDraft = truthDrafts[truthId];
    if (prevDraft.status === 'verified') return;
    const candidate: TruthDraftState = {
      ...prevDraft,
      targetId,
      status: 'unverified',
      feedback: '',
      verifiedTargetId: null,
    };
    commitDraftWithAutoVerify(truthId, candidate, false);
  };

  const handleAssignClueSlot = (truthId: TruthId, slotIndex: 0 | 1 | 2, clueId: number | null) => {
    const prevDraft = truthDrafts[truthId];
    const isCore = TRUTH_MAP[truthId].kind === 'core';
    const wasVerified = prevDraft.status === 'verified';

    // When already verified, ONLY Slot 2 (补充交叉线索) on Core Truths remains editable to trigger expansions
    if (wasVerified && !(isCore && slotIndex === 2)) {
      return;
    }

    // Prevent breaking an already-verified Core Truth if user drops a duplicate of Slot 0/1 into Slot 2
    if (
      wasVerified &&
      slotIndex === 2 &&
      clueId !== null &&
      (prevDraft.clueSlots[0] === clueId || prevDraft.clueSlots[1] === clueId)
    ) {
      playErrorTone();
      showNotice('该线索已在核心证据槽中，请另选一条不同的「补充交叉线索」。');
      return;
    }

    playClick(580);
    const slots: [number | null, number | null, number | null] = [...prevDraft.clueSlots];
    slots[slotIndex] = clueId;

    const candidate: TruthDraftState = {
      ...prevDraft,
      clueSlots: slots,
    };
    commitDraftWithAutoVerify(truthId, candidate, wasVerified);
  };

  const handleVerifyTruth = (truthId: TruthId) => {
    const draft = truthDrafts[truthId];
    commitDraftWithAutoVerify(truthId, draft, draft.status === 'verified');
  };

  const handleReopenTruth = (truthId: TruthId) => {
    setTruthDrafts((prev) => ({
      ...prev,
      [truthId]: {
        ...prev[truthId],
        status: 'unverified',
        verifiedTargetId: null,
        feedback: '案卷已重开：改选不同结论对象或调整证据槽后将自动重新核验。',
      },
    }));
    markConnectedRelationsStale(truthId);
  };

  const handleVerifyAll = () => {
    const nextDrafts: Record<TruthId, TruthDraftState> = { ...truthDrafts };
    const newlyVerifiedNodes: { id: TruthId; targetId: string }[] = [];
    let failedCount = 0;

    TRUTH_NODES.forEach((node) => {
      if (!unlockedTruths.has(node.id)) return;
      const d = truthDrafts[node.id];
      if (d.status === 'verified') return;
      if (!d.targetId && d.clueSlots.every((c) => c === null)) return;
      const res = validateTruthDraft(node.id, d);
      if (res.ok && res.target) {
        newlyVerifiedNodes.push({ id: node.id, targetId: res.target.id });
        const bq = BRANCH_QUESTS.find((q) => q.triggerTargetId === res.target!.id);
        nextDrafts[node.id] = {
          ...d,
          status: 'verified',
          feedback: bq ? `${res.feedback} 【已触发分歧任务：《${bq.title}》】` : res.feedback,
          verifiedTargetId: res.target.id,
        };
      } else if (res.ready) {
        failedCount++;
        nextDrafts[node.id] = { ...d, status: 'error', feedback: res.feedback };
      }
    });

    if (newlyVerifiedNodes.length > 0 || failedCount > 0) {
      setTruthDrafts(nextDrafts);
    }

    if (newlyVerifiedNodes.length > 0) {
      playStampVerify();
      newlyVerifiedNodes.forEach(({ id, targetId }) => {
        const tObj = TRUTH_MAP[id].targets.find((t) => t.id === targetId);
        if (tObj) applyVerificationSideEffects(id, tObj);
      });
      unlockExpansionsForDrafts(nextDrafts);
    } else if (failedCount > 0) {
      playErrorTone();
      showNotice(`有 ${failedCount} 份案卷证据不匹配，请查看卡片内的朱红批注。`);
    } else {
      unlockExpansionsForDrafts(nextDrafts);
      playClick(420);
      showNotice('当前已填完整的真相均已自动核验。');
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
        showNotice(`关联「${linkDef.title}」已闭环稳固（+2 金币）！`);
      } else {
        showNotice(`关联「${linkDef.title}」校验通过！`);
      }
    } else {
      playErrorTone();
    }

    setRelationDrafts((prev) => ({
      ...prev,
      [linkId]: { ...prev[linkId], status: res.status, feedback: res.feedback },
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

  // Reconcile live truth/relation drafts after hot-reloading JSON config
  const reconcileStateAfterConfigChange = useCallback(() => {
    setTruthDrafts((prev) => {
      const next = createInitialTruthDrafts();
      TRUTH_NODES.forEach((node) => {
        const existing = prev[node.id];
        if (!existing) return;
        const validTarget =
          existing.targetId && node.targets.some((t) => t.id === existing.targetId)
            ? existing.targetId
            : null;
        const cleanedSlots = existing.clueSlots.map((cid) =>
          cid !== null && CLUE_MAP[cid] ? cid : null
        ) as [number | null, number | null, number | null];
        const filledCount = cleanedSlots.filter((c): c is number => c !== null).length;

        if (validTarget && filledCount >= 2) {
          const candidate: TruthDraftState = {
            targetId: validTarget,
            clueSlots: cleanedSlots,
            status: 'unverified',
            feedback: '',
            verifiedTargetId: null,
          };
          const res = validateTruthDraft(node.id, candidate);
          next[node.id] = {
            targetId: validTarget,
            clueSlots: cleanedSlots,
            status: res.ok ? 'verified' : 'error',
            feedback: res.feedback,
            verifiedTargetId: res.ok ? validTarget : null,
          };
        } else {
          next[node.id] = {
            targetId: validTarget,
            clueSlots: cleanedSlots,
            status: 'unverified',
            feedback: '',
            verifiedTargetId: null,
          };
        }
      });
      return next;
    });

    setRelationDrafts((prev) => {
      const next = createInitialRelationDrafts();
      RELATION_LINKS.forEach((link) => {
        const existing = prev[link.id];
        if (!existing) return;
        const bridgeClueId =
          existing.bridgeClueId !== null && CLUE_MAP[existing.bridgeClueId]
            ? existing.bridgeClueId
            : null;
        next[link.id] = {
          ...existing,
          bridgeClueId,
          status: existing.status === 'consistent' ? 'stale' : existing.status,
          feedback:
            existing.status === 'consistent'
              ? '配置已更新，建议重新点击校验以按新规则确认此关联。'
              : existing.feedback,
        };
      });
      return next;
    });

    setActiveDialogueId((prevId) => (prevId && DIALOGUE_NODES[prevId] ? prevId : null));
    setContentVersion((v) => v + 1);
  }, []);

  const handleApplyContentConfig = useCallback(
    (cfg: FogbellContentConfig) => {
      applyContentConfigInPlace(cfg);
      reconcileStateAfterConfigChange();
      playStampVerify();
      showNotice('JSON 配置已热生效！对话与真相图谱已同步更新');
    },
    [reconcileStateAfterConfigChange, showNotice]
  );

  const handleResetContentConfig = useCallback(() => {
    resetToDefaultContentConfig();
    reconcileStateAfterConfigChange();
    playClick(540);
    showNotice('已恢复雾钟档案出厂默认配置');
  }, [reconcileStateAfterConfigChange, showNotice]);

  // Escape closes active modal or contextual dialogue drawer; M toggles Truth Canvas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (activeWindow) {
          setActiveWindow(null);
        } else if (chronicleOpen || activeDialogueId) {
          setChronicleOpen(false);
          setActiveDialogueId(null);
          setActiveEntityId(null);
        }
      } else if (e.key.toLowerCase() === 'm' && started && !sealedEnding) {
        e.preventDefault();
        playClick(600);
        setChronicleOpen(false);
        setActiveWindow((prev) => (prev === 'canvas' ? null : 'canvas'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWindow, chronicleOpen, activeDialogueId, started, sealedEnding]);

  const activeNode = activeDialogueId ? DIALOGUE_NODES[activeDialogueId] ?? null : null;

  return (
    <div className="w-screen h-screen bg-[#14120f] flex flex-col overflow-hidden">
      {/* Top Bar Contract (1940s Printmaking Collage): 1-line Brand — 4 Single-Line District Links — 1 Primary Action */}
      <header className="shrink-0 h-13 bg-[#191714] border-b-2 border-[#8c2e26] px-5 flex items-center justify-between gap-8 text-[#e4dac3]">
        {/* Zone 1: Single-line Wordmark */}
        <span className="font-display italic text-xl font-bold text-[#f1e7d2] whitespace-nowrap shrink-0 tracking-wide">
          无名者：雾钟档案
        </span>

        {/* Zone 2: 4 Clean Single-Line District Navigation Links */}
        <nav aria-label="雾钟镇街区切换" className="hidden md:flex items-center gap-6">
          {MAP_ORDER.map((mid) => {
            const def = CRPG_MAPS[mid];
            const active = currentMap === mid;
            const unlocked = unlockedMaps.has(mid);
            const hasActiveQuestHere = activeBranchQuests.some(
              (q) => q.targetMap === mid && !completedBranchKeys.has(q.completeByKey)
            );
            return (
              <button
                key={mid}
                type="button"
                onClick={() => travelToMap(mid)}
                className={`py-1 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 border-b-2 ${
                  active
                    ? 'text-[#f1e7d2] border-[#c59b45] font-bold'
                    : unlocked
                    ? 'text-[#c2b8a3] border-transparent hover:text-[#f1e7d2] hover:border-[#8c2e26]'
                    : 'text-[#6c655a] border-transparent hover:text-[#a89e8c]'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0 opacity-85" />
                <span>{def.name.split('与')[0]}</span>
                {hasActiveQuestHere && <Sparkles className="w-3 h-3 text-[#c59b45] shrink-0" />}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              playClick(640);
              setChronicleOpen(false);
              setActiveWindow('canvas');
            }}
            className="px-4 py-1.5 text-xs font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>
              真相图谱{unverifiedCanvasCount > 0 ? ` · ${unverifiedCanvasCount}` : ''}
            </span>
          </button>
        </div>
      </header>

      {/* Main Full-Viewport 2.5D Canvas + Contextual Pop-Up Dialogue Drawer */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        <CanvasIsoWorld
          mapId={currentMap}
          unlockedMaps={unlockedMaps}
          unlockedTruths={unlockedTruths}
          teleportNonce={teleportNonce}
          playerGridPos={playerPos}
          onSyncPlayerPos={setPlayerPos}
          onDistrictZoneChange={handleDistrictZoneChange}
          onLockedGateInteract={handleLockedGateInteract}
          onInteractEntity={handleInteractEntity}
          onWaitNextPhase={handleWaitNextPhase}
          onOpenWorldMap={() => {
            playClick(540);
            setChronicleOpen(false);
            setActiveWindow('world-map');
          }}
          day={day}
          minutes={minutes}
          collectedDossiers={collectedDossiers}
          extractedPassages={extractedPassages}
          interactedEntities={interactedEntities}
          verifiedTargetIds={verifiedTargetIds}
          completedBranchKeys={completedBranchKeys}
          activeEntityId={activeEntityId}
          npcAttitudes={npcAttitudes}
          controlsDisabled={!started || Boolean(activeWindow) || Boolean(sealedEnding)}
        />

        {/* Floating Printmaking Newsprint Toast */}
        {noticeText && (
          <div className="absolute left-1/2 top-4 -translate-x-1/2 z-30 print-paper border-2 border-[#191714] shadow-[4px_4px_0_#8c2e26] px-4 py-2 text-xs sm:text-sm font-bold text-[#191714] max-w-lg text-center animate-fade-slide">
            {noticeText}
          </div>
        )}

        {/* Contextual Travelling-At-Night Pop-Up Dialogue / Narration Panel */}
        <ChroniclePanel
          open={chronicleOpen || Boolean(activeNode)}
          entries={chronicle}
          activeNode={activeNode}
          activeEntityId={activeEntityId}
          activeScheduleNote={activeScheduleNote}
          activeAttitude={activeAttitude}
          effectiveTraits={traitSummary.effective}
          gearBonuses={traitSummary.gearBonus}
          activeGearTags={traitSummary.activeTags}
          timePhase={timePhase}
          factions={factions}
          coins={coins}
          consistentLinkCount={consistentLinkCount}
          verifiedTargetIds={verifiedTargetIds}
          collectedClues={collectedClues}
          usedChoiceIds={usedChoiceIds}
          failedWhiteChecks={failedWhiteChecks}
          passedChecks={passedChecks}
          attemptedRedChecks={attemptedRedChecks}
          onSelectChoice={handleSelectChoice}
          onClose={() => {
            setChronicleOpen(false);
            setActiveDialogueId(null);
            setActiveEntityId(null);
          }}
        />
      </div>

      {/* Unified Bottom CRPG Action Bar (1940s Printmaking Charcoal Ink Slab) */}
      <footer className="shrink-0 bg-[#191714] border-t-2 border-[#c59b45]/45 px-5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#e4dac3]">
        {/* Unboxed Status Metadata & Active Branch Quest */}
        <div className="flex items-center gap-2.5 min-w-0 truncate text-[#b8ae99]">
          <span className="font-mono-num text-[#c59b45] font-bold whitespace-nowrap shrink-0">
            {timeString}
          </span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="font-mono-num whitespace-nowrap shrink-0">金币 {coins}</span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="font-mono-num whitespace-nowrap shrink-0">线索 {collectedClues.size}/{CLUES.length}</span>
          {activeBranchQuests.length > 0 && (
            <>
              <span aria-hidden="true" className="hidden xl:inline shrink-0">·</span>
              <span className="hidden xl:inline truncate text-[#f1e7d2]">
                分歧：
                {(
                  activeBranchQuests.find((q) => !completedBranchKeys.has(q.completeByKey)) ??
                  activeBranchQuests[activeBranchQuests.length - 1]
                ).title}
              </span>
            </>
          )}
        </div>

        {/* Merged Primary & Utility Controls */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => {
              playClick(620);
              setChronicleOpen(false);
              setActiveWindow('canvas');
            }}
            className="px-3 py-1.5 vermilion-ribbon font-bold hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>
              真相图谱{unverifiedCanvasCount > 0 ? ` · ${unverifiedCanvasCount}` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(520);
              setChronicleOpen(false);
              setActiveWindow('dossiers');
            }}
            className={`px-2.5 py-1.5 border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              pendingDossierPassages > 0
                ? 'bg-[#2e2416] border-[#c59b45] text-[#f3dfb6] hover:bg-[#3a2d1b]'
                : 'bg-[#24201b] border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45]'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5 text-[#c59b45]" />
            <span>
              资料检视 ({collectedDossiers.size}/{DOSSIERS.length}
              {pendingDossierPassages > 0 ? ` · 待提 ${pendingDossierPassages}` : ''})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(520);
              setActiveWindow('character');
            }}
            className="px-2.5 py-1.5 bg-[#24201b] border border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>角色与声望</span>
            {traitPoints > 0 && (
              <span className="font-mono-num text-[11px] text-[#c59b45] font-bold">+{traitPoints}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(520);
              setActiveWindow('tasks');
            }}
            className="px-2.5 py-1.5 bg-[#24201b] border border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>分歧任务</span>
            {uncompletedBranchCount > 0 && (
              <span className="font-mono-num text-[11px] text-[#c59b45] font-bold">
                · {uncompletedBranchCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(520);
              setActiveWindow('clue-shop');
            }}
            className="px-2.5 py-1.5 bg-[#24201b] border border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>装备与情报</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(520);
              setActiveWindow('dictionary');
            }}
            className="px-2.5 py-1.5 bg-[#24201b] border border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" />
            <span>人物与日程</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(480);
              setChronicleOpen((v) => !v);
            }}
            className={`px-2.5 py-1.5 border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              chronicleOpen || activeNode
                ? 'bg-[#e4dac3] text-[#191714] border-[#191714] font-bold'
                : 'bg-[#24201b] border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>行记</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(500);
              setSaveSlots(readAllSaveSlots());
              setActiveWindow('saves');
            }}
            className="px-2.5 py-1.5 bg-[#24201b] border border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>存读档</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(540);
              setChronicleOpen(false);
              setActiveWindow('config-studio');
            }}
            title="打开标准 JSON 配置工坊：导入、导出或直接在线修改对话与真相图谱并实时生效"
            className={`px-2.5 py-1.5 border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              isUsingCustomContentConfig()
                ? 'bg-[#2e2416] border-[#c59b45] text-[#f3dfb6] hover:bg-[#3a2d1b]'
                : 'bg-[#24201b] border-[#524a3e] text-[#e4dac3] hover:border-[#c59b45]'
            }`}
          >
            <FileJson className="w-3.5 h-3.5 text-[#c59b45]" />
            <span>配置 JSON{isUsingCustomContentConfig() ? ' · 改' : ''}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAudioMute}
            title={audioMuted ? '开启雾钟夜雨声景与音效' : '静音全部声景与音效'}
            aria-label={audioMuted ? '开启雾钟夜雨声景与音效' : '静音全部声景与音效'}
            className={`px-2 py-1.5 border transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
              audioMuted
                ? 'bg-[#191714] border-[#3d372e] text-[#7c7467] hover:text-[#e4dac3]'
                : 'bg-[#24201b] border-[#524a3e] text-[#c59b45] hover:border-[#c59b45]'
            }`}
          >
            {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(420);
              setAmbienceEnabled(false);
              setStarted(false);
              setActiveWindow(null);
              setChronicleOpen(false);
            }}
            className="px-2.5 py-1.5 bg-[#191714] border border-[#3d372e] text-[#a99f8c] hover:text-[#f1e7d2] hover:border-[#c59b45]/50 transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>主菜单</span>
          </button>
        </div>
      </footer>

      {/* 1940s Printmaking Collage Poster Title Screen */}
      {!started && !sealedEnding && (
        <div className="fixed inset-0 z-40 print-paper flex items-center justify-center p-5 sm:p-8 overflow-y-auto">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-fade-slide">
            {/* Left Poster Typography & Actions Column */}
            <div className="lg:col-span-7 space-y-5 text-left">
              <div className="inline-block vermilion-ribbon px-3 py-1 text-[11px] font-mono-num tracking-[0.22em] font-bold">
                1940s ARCHIVE PRINT · FOGBELL NOCTURNE
              </div>

              <div className="border-y-2 border-[#191714] py-4 space-y-2">
                <p className="text-xs font-mono-num tracking-[0.24em] text-[#8c2e26] font-bold">
                  THE NAMELESS · 2.5D 侦探推演 CRPG
                </p>
                <h1 className="font-display italic text-4xl sm:text-6xl font-bold text-[#191714] leading-tight">
                  无名者：雾钟档案
                </h1>
                <p className="text-sm sm:text-base tracking-[0.14em] text-[#4c453a] font-medium">
                  雨夜孤灯 · 人物日程 · 自动核验与交叉扩展真相图谱
                </p>
              </div>

              <div className="print-dark-slab p-4 text-xs leading-relaxed space-y-1.5 shadow-[5px_5px_0_#8c2e26]">
                <p>▸ 在昼夜时钟与日程驱动的 2.5D 雾钟街区中自由勘查，追踪涉案人物的跨区动向。</p>
                <p>▸ 穿戴夜间装备与思维内化提升 2d6 检定，平衡四方阵营声望并从纸质档案提取关键证据。</p>
                <p>▸ 在「真相图谱」填入对象与两条证据后自动核验，再借「补充交叉线索」派生子真相与新增延申真相。</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {latestSave && (
                  <button
                    type="button"
                    onClick={resumeSavedGame}
                    className="px-5 py-2.5 text-sm font-bold vermilion-ribbon hover:brightness-110 transition-all cursor-pointer"
                  >
                    继续夜行（{CRPG_MAPS[latestSave.currentMap].name.split('与')[0]} · {latestSave.collectedClues.length}/{CLUES.length} 线索）
                  </button>
                )}
                {latestSave && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick(500);
                      setSaveSlots(readAllSaveSlots());
                      setActiveWindow('saves');
                    }}
                    className="px-4 py-2.5 text-sm font-bold bg-[#f1e7d2] text-[#191714] border-2 border-[#191714] shadow-[3px_3px_0_#191714] hover:bg-[#e5d8bc] transition-colors cursor-pointer"
                  >
                    选择存档槽
                  </button>
                )}
                <button
                  type="button"
                  onClick={startNewGame}
                  className="px-6 py-2.5 text-sm font-bold bg-[#191714] text-[#f1e7d2] border-2 border-[#191714] shadow-[4px_4px_0_#8c2e26] hover:bg-[#2c2721] transition-colors cursor-pointer"
                >
                  {latestSave ? '开始新的调查夜' : '步入雾钟之夜'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick(540);
                    setActiveWindow('config-studio');
                  }}
                  className="px-4 py-2.5 text-sm font-bold bg-[#f1e7d2] text-[#191714] border-2 border-[#191714] shadow-[3px_3px_0_#191714] hover:bg-[#e5d8bc] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FileJson className="w-4 h-4 text-[#8c2e26]" />
                  <span>配置 JSON{isUsingCustomContentConfig() ? ' · 已覆写' : ''}</span>
                </button>
              </div>
            </div>

            {/* Right Woodblock Printmaking Portrait Collage Poster Plate */}
            <div className="lg:col-span-5 relative hidden sm:block">
              <div className="relative bg-[#dfd3b8] border-2 border-[#191714] shadow-[6px_6px_0_#191714] p-4">
                <div className="collage-tape" />
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#5c5345] border-b border-[#191714]/40 pb-1.5 mb-3">
                  <span>CASE PLATE · 1948</span>
                  <span className="text-[#8c2e26] font-bold">NO. 001 — 004</span>
                </div>

                <div className="grid grid-cols-12 gap-2.5 items-end">
                  {/* Lead Protagonist Print Portrait */}
                  <div className="col-span-7 relative border-2 border-[#191714] bg-[#8c2e26] p-1 shadow-[3px_3px_0_#191714] -rotate-[1deg]">
                    <img
                      src={PROTAGONIST_PORTRAIT.src}
                      alt={PROTAGONIST_PORTRAIT.alt}
                      className="w-full h-56 object-cover object-top block"
                    />
                    <div className="bg-[#191714] text-[#f1e7d2] text-[10px] font-mono-num px-2 py-0.5 mt-1 flex justify-between">
                      <span>THE INVESTIGATOR</span>
                      <span className="text-[#c59b45]">雾钟夜行</span>
                    </div>
                  </div>

                  {/* Secondary Suspect Print Cutouts */}
                  <div className="col-span-5 space-y-2.5">
                    {[
                      { asset: resolveSpeakerPortrait('npc_mother'), code: 'INNOVATION' },
                      { asset: resolveSpeakerPortrait('npc_anta'), code: 'CONSERVATIVE' },
                    ].map(({ asset, code }) => (
                      <div
                        key={code}
                        className="border-2 border-[#191714] bg-[#f1e7d2] p-1 shadow-[2px_2px_0_#191714] rotate-[1deg]"
                      >
                        {asset.src && (
                          <img
                            src={asset.src}
                            alt={asset.alt}
                            className={`w-full h-24 object-cover object-top block ${
                              asset.harmonizePrint ? 'woodcut-tone' : ''
                            }`}
                          />
                        )}
                        <div className="text-[9px] font-mono-num text-[#191714] font-bold px-1 pt-0.5 truncate">
                          {asset.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Archival Newspaper Strip */}
                <div className="mt-3 pt-2 border-t border-dashed border-[#191714]/50 flex items-center justify-between text-[10px] text-[#4c453a] font-mono-num">
                  <span>雾钟报社 · 深夜增刊</span>
                  <span className="text-[#8c2e26] font-bold">四案卷 · 交叉扩展</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preserved Core Truth Tree Canvas Modal (Auto-Verify + Sub-Truth / Extended-Truth Expansion) */}
      <TruthCanvasModal
        open={activeWindow === 'canvas'}
        onClose={() => setActiveWindow(null)}
        collectedClues={collectedClues}
        unlockedTruths={unlockedTruths}
        truthDrafts={truthDrafts}
        relationDrafts={relationDrafts}
        spawnedExpansions={spawnedExpansions}
        onSelectTarget={handleSelectTarget}
        onAssignClueSlot={handleAssignClueSlot}
        onVerifyTruth={handleVerifyTruth}
        onReopenTruth={handleReopenTruth}
        onVerifyAll={handleVerifyAll}
        onUpdateRelation={handleUpdateRelation}
        onVerifyRelation={handleVerifyRelation}
        onSealFinalCase={handleSealFinalCase}
        allTruthsVerified={allTruthsVerified}
        contentVersion={contentVersion}
        onOpenConfigStudio={() => {
          playClick(540);
          setActiveWindow('config-studio');
        }}
      />

      {/* Interactive 1940s Illustrated Fogbell Town Overview Map */}
      <WorldMapModal
        open={activeWindow === 'world-map'}
        currentMap={currentMap}
        unlockedMaps={unlockedMaps}
        day={day}
        minutes={minutes}
        timePhase={timePhase}
        collectedDossiers={collectedDossiers}
        extractedPassages={extractedPassages}
        verifiedTargetIds={verifiedTargetIds}
        completedBranchKeys={completedBranchKeys}
        onTravelToMap={travelToMap}
        onClose={() => setActiveWindow(null)}
      />

      {/* Interactive Dossier Reader Modal (Collect Dossiers -> Inspect -> Extract Clues) */}
      <DossierInspectorModal
        open={activeWindow === 'dossiers'}
        onClose={() => setActiveWindow(null)}
        collectedDossiers={collectedDossiers}
        extractedPassages={extractedPassages}
        initialDossierId={inspectDossierId}
        onExtractPassage={handleExtractPassage}
        onOpenCanvas={() => setActiveWindow('canvas')}
      />

      {/* Supporting CRPG Modals */}
      {activeWindow === 'tasks' && (
        <TasksModal
          currentMap={currentMap}
          unlockedMaps={unlockedMaps}
          collectedClues={collectedClues}
          collectedDossiers={collectedDossiers}
          unlockedTruths={unlockedTruths}
          truthDrafts={truthDrafts}
          relationDrafts={relationDrafts}
          completedBranchKeys={completedBranchKeys}
          worldEchoes={worldEchoes}
          onJumpToMap={travelToMap}
          onOpenCanvas={() => setActiveWindow('canvas')}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'dictionary' && (
        <DictionaryModal
          encounteredNpcs={encounteredNpcs}
          currentMap={currentMap}
          unlockedMaps={unlockedMaps}
          timePhase={timePhase}
          npcAttitudesMap={npcAttitudes}
          onJumpToMap={travelToMap}
          onJumpToPhase={handleJumpToPhase}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'character' && (
        <CharacterModal
          coins={coins}
          traits={traits}
          traitPoints={traitPoints}
          items={items}
          ownedGearIds={ownedGearIds}
          equippedGear={equippedGear}
          activeThoughts={activeThoughts}
          factions={factions}
          onUpgradeTrait={(tid) => {
            if (traitPoints <= 0 || traits[tid] >= 6) return;
            playStampVerify();
            setTraitPoints((p) => p - 1);
            setTraits((prev) => ({ ...prev, [tid]: prev[tid] + 1 }));
            showNotice(`角色基础特质提升：${TRAITS[tid].name} Lv.${traits[tid] + 1}`);
          }}
          onEquipGear={(slot: GearSlotId, gearId: string | null) => {
            playClick(560);
            setEquippedGear((prev) => ({ ...prev, [slot]: gearId }));
            if (gearId && GEAR_MAP[gearId]) {
              showNotice(`已装备：${GEAR_MAP[gearId].name}`);
            } else {
              showNotice('已卸下该槽位装备');
            }
          }}
          onToggleThought={(thoughtId: string) => {
            playClick(540);
            setActiveThoughts((prev) => {
              if (prev.includes(thoughtId)) {
                return prev.filter((id) => id !== thoughtId);
              }
              const next = prev.length >= 2 ? [...prev.slice(1), thoughtId] : [...prev, thoughtId];
              const th = THOUGHT_MAP[thoughtId];
              if (th) showNotice(`已内化信条：《${th.name}》`);
              return next;
            });
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'clue-shop' && (
        <ClueShopModal
          coins={coins}
          collectedClues={collectedClues}
          ownedGearIds={ownedGearIds}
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
          onBuyGear={(gearId, cost) => {
            if (coins < cost || ownedGearIds.includes(gearId)) {
              playErrorTone();
              showNotice('金币不足或已拥有该装备');
              return;
            }
            const item = GEAR_MAP[gearId];
            if (!item) return;
            playStampVerify();
            setCoins((c) => c - cost);
            setOwnedGearIds((prev) => [...prev, gearId]);
            setEquippedGear((prev) => ({ ...prev, [item.slot]: gearId }));
            showNotice(`已购入并装备：《${item.name}》`);
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'saves' && (
        <SaveLoadModal
          slots={saveSlots}
          canSaveCurrent={started && !sealedEnding}
          onSaveToSlot={(slotId: SaveSlotId) => {
            playStampVerify();
            writeSaveSlot(slotId, buildCurrentSnapshot());
            setSaveSlots(readAllSaveSlots());
            showNotice('已将当前夜行进度写入案卷存档槽');
          }}
          onLoadFromSlot={(slotId: SaveSlotId) => {
            const snap = saveSlots[slotId];
            if (!snap) return;
            applySnapshot(snap, '已成功读取选定存档槽进度');
          }}
          onDeleteSlot={(slotId: SaveSlotId) => {
            playClick(420);
            deleteSaveSlot(slotId);
            setSaveSlots(readAllSaveSlots());
            showNotice('已清空该存档槽');
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'sewer-puzzle' && (
        <SewerPuzzleModal
          onSolved={() => {
            setActiveWindow(null);
            setItems((prev) => (prev.includes('检修闸钥匙') ? prev : [...prev, '检修闸钥匙']));
            setUnlockedMaps((prev) => new Set(prev).add('harbor'));
            showNotice('检修闸开启！通往「雾海码头与走私货船」的北渠已打通');
            travelToMap('harbor', true);
          }}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'config-studio' && (
        <ConfigStudioModal
          onApplyConfig={handleApplyContentConfig}
          onResetDefault={handleResetContentConfig}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {sealedEnding && (
        <EndingScreen
          ending={sealedEnding}
          truthDrafts={truthDrafts}
          relationDrafts={relationDrafts}
          completedBranchKeys={completedBranchKeys}
          factions={factions}
          worldScars={worldScars}
          equippedGear={equippedGear}
          activeThoughts={activeThoughts}
          day={day}
          collectedCluesCount={collectedClues.size}
          collectedDossiersCount={collectedDossiers.size}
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
