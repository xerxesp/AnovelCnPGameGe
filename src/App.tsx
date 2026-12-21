import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileJson,
  Play,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CLUES,
  CLUE_MAP,
  CONSPIRACY_CHAINS,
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
import {
  AcquisitionAlertBanner,
  type AcquisitionAlertItem,
} from './components/AcquisitionAlertBanner';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { BrassCursorEffects } from './components/BrassCursorEffects';
import { CanvasIsoWorld } from './components/CanvasIsoWorld';
import {
  ChroniclePanel,
  isRepeatableChoice,
  type ChronicleEntry,
} from './components/ChroniclePanel';
import { ConfigStudioModal } from './components/ConfigStudioModal';
import { CrpgCaseTracker, CrpgHudDock } from './components/CrpgHudDock';
import { CrpgFogbellIcon } from './components/CrpgIcons';
import { DossierInspectorModal } from './components/DossierInspectorModal';
import { TacticalCombatHud } from './components/TacticalCombatHud';
import {
  Act1TutorialTracker,
  ContextTutorialHintBanner,
  TutorialGuideModal,
} from './components/TutorialOverlay';
import { TruthCanvasModal } from './components/TruthCanvasModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  DEFAULT_TUTORIAL_STATE,
  loadTutorialState,
  saveTutorialState,
  type Act1TutorialStepDef,
  type TutorialContextKey,
  type TutorialPersistedState,
  type TutorialTabId,
} from './data/tutorialData';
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
  computeUnifiedWalkable,
  localToWorldGrid,
  type CorridorGate,
} from './engine/districtMaps';
import {
  applyBrewDrink,
  applyDistraction,
  applyEscape,
  applyFlashlightStrike,
  applyGuard,
  applyOfferDrink,
  applyPersuasion,
  applyPlayerMove,
  applySmokeVial,
  applyTripwire,
  computeTargetTiles,
  createCombatState,
  resolveEnemyTurn,
  type BrewedDrinkType,
  type CombatActionMode,
  type CombatState,
  type PatrolOfficerDef,
  type PersuasionOption,
} from './engine/tacticalCombat';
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
  DictionaryModal,
  EndingScreen,
  SaveLoadModal,
  SewerPuzzleModal,
  TasksModal,
} from './components/Modals';
import {
  ClueMerchantModal,
  type GambleHistoryEntry,
  type InvestmentLogEntry,
} from './components/ClueMerchantModal';
import {
  EMPTY_DEBUG_TIER_OVERRIDES,
  INVESTMENT_MAP,
  evaluateTruthBonds,
  rollInvestmentDividend,
  type BondTierIndex,
  type DebugTierOverride,
  type DebugTierOverrideMap,
} from './data/truthBond';
import type { FactionId } from './data/gameData';
import {
  getAudioSettings,
  playBranchSpawned,
  playBrewFizz,
  playChainComplete,
  playClick,
  playClueAcquired,
  playCoinChink,
  playCombatHit,
  playDiceRoll,
  playDistrictGate,
  playCombatStartStinger,
  playCombatVictoryStinger,
  playErrorTone,
  playFogbellChime,
  playImpactThump,
  playPaperRustle,
  playPersuadeChime,
  playPoliceWhistle,
  playSealEnding,
  playSmokePuff,
  playStampVerify,
  playTruthUnlocked,
  resetAudioSettings,
  setAmbienceEnabled,
  setSceneMusicContext,
  stopNpcSpeech,
  updateAmbienceWeather,
  updateAudioSettings,
  type AudioSettings,
  type BgmTrackId,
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
  | 'config-studio'
  | 'audio-settings';

const BOND_ECONOMY_STORAGE_KEY = 'fogbell_bond_economy_v2';

function normalizeTierOverride(val: unknown): DebugTierOverride {
  if (val === 0 || val === 1 || val === 2 || val === 3 || val === 4 || val === 5) return val;
  return null;
}

interface PersistedBondEconomy {
  debugTierOverrides: DebugTierOverrideMap;
  merchantBuyCount: number;
  investments: { bar: boolean; store: boolean };
  gambleHistory: GambleHistoryEntry[];
  investmentLogs: InvestmentLogEntry[];
}

function readPersistedBondEconomy(): PersistedBondEconomy {
  try {
    const raw = window.localStorage.getItem(BOND_ECONOMY_STORAGE_KEY);
    if (!raw) {
      return {
        debugTierOverrides: { ...EMPTY_DEBUG_TIER_OVERRIDES },
        merchantBuyCount: 0,
        investments: { bar: false, store: false },
        gambleHistory: [],
        investmentLogs: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedBondEconomy>;
    return {
      debugTierOverrides: {
        order: normalizeTierOverride(parsed.debugTierOverrides?.order),
        innovation: normalizeTierOverride(parsed.debugTierOverrides?.innovation),
        economy: normalizeTierOverride(parsed.debugTierOverrides?.economy),
        doubt: normalizeTierOverride(parsed.debugTierOverrides?.doubt),
      },
      merchantBuyCount: Math.max(0, Number(parsed.merchantBuyCount ?? 0) || 0),
      investments: {
        bar: Boolean(parsed.investments?.bar),
        store: Boolean(parsed.investments?.store),
      },
      gambleHistory: Array.isArray(parsed.gambleHistory) ? parsed.gambleHistory.slice(0, 12) : [],
      investmentLogs: Array.isArray(parsed.investmentLogs) ? parsed.investmentLogs.slice(0, 12) : [],
    };
  } catch {
    return {
      debugTierOverrides: { ...EMPTY_DEBUG_TIER_OVERRIDES },
      merchantBuyCount: 0,
      investments: { bar: false, store: false },
      gambleHistory: [],
      investmentLogs: [],
    };
  }
}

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

  // In-place turn-based tactical patrol combat state
  const [combatState, setCombatState] = useState<CombatState | null>(null);
  const [resolvedPoliceIds, setResolvedPoliceIds] = useState<Set<string>>(() => new Set());

  // Overlays, save slots, audio & notifications
  const [activeWindow, setActiveWindow] = useState<ActiveWindow>(null);
  const [inspectDossierId, setInspectDossierId] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState('');
  const [acquisitionAlerts, setAcquisitionAlerts] = useState<AcquisitionAlertItem[]>([]);
  const [sealedEnding, setSealedEnding] = useState<SynthesizedEnding | null>(null);

  // Act 1 interactive onboarding & contextual field manual state
  const [tutorialState, setTutorialState] = useState<TutorialPersistedState>(() =>
    loadTutorialState()
  );
  const [tutorialGuideOpen, setTutorialGuideOpen] = useState(false);
  const [tutorialGuideTab, setTutorialGuideTab] = useState<TutorialTabId>('explore');
  const initialSpawnRef = useRef(localToWorldGrid('yard', DISTRICT_BLUEPRINTS.yard.spawn));
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => getAudioSettings());
  const audioMuted = audioSettings.muted;
  const [saveSlots, setSaveSlots] = useState<Record<SaveSlotId, SavedCrpgSnapshot | null>>(() =>
    readAllSaveSlots()
  );
  const [contentVersion, setContentVersion] = useState(0);
  const [bondEconomyInit] = useState<PersistedBondEconomy>(() => readPersistedBondEconomy());
  const [debugTierOverrides, setDebugTierOverrides] = useState<DebugTierOverrideMap>(
    bondEconomyInit.debugTierOverrides
  );
  const [merchantBuyCount, setMerchantBuyCount] = useState<number>(bondEconomyInit.merchantBuyCount);
  const [investments, setInvestments] = useState<{ bar: boolean; store: boolean }>(
    bondEconomyInit.investments
  );
  const [gambleHistory, setGambleHistory] = useState<GambleHistoryEntry[]>(
    bondEconomyInit.gambleHistory
  );
  const [investmentLogs, setInvestmentLogs] = useState<InvestmentLogEntry[]>(
    bondEconomyInit.investmentLogs
  );
  const noticeTimerRef = useRef<number | null>(null);
  const alertSeqRef = useRef(0);
  const alertTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    try {
      const payload: PersistedBondEconomy = {
        debugTierOverrides,
        merchantBuyCount,
        investments,
        gambleHistory: gambleHistory.slice(0, 12),
        investmentLogs: investmentLogs.slice(0, 12),
      };
      window.localStorage.setItem(BOND_ECONOMY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [debugTierOverrides, merchantBuyCount, investments, gambleHistory, investmentLogs]);

  const dismissAcquisitionAlert = useCallback((id: string) => {
    const t = alertTimersRef.current[id];
    if (t) {
      window.clearTimeout(t);
      delete alertTimersRef.current[id];
    }
    setAcquisitionAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const pushAcquisitionAlert = useCallback(
    (item: Omit<AcquisitionAlertItem, 'id'>) => {
      alertSeqRef.current += 1;
      const id = `acq_${Date.now()}_${alertSeqRef.current}`;
      const full: AcquisitionAlertItem = { ...item, id };
      setAcquisitionAlerts((prev) => {
        const next = [...prev.slice(-2), full];
        return next;
      });
      const timer = window.setTimeout(() => {
        dismissAcquisitionAlert(id);
      }, item.durationMs);
      alertTimersRef.current[id] = timer;
    },
    [dismissAcquisitionAlert]
  );

  // Automatic 1940s noir BGM context switching based on Title / Combat / Truth Board / District / Ending
  useEffect(() => {
    if (sealedEnding) {
      setSceneMusicContext('ending_seal');
      return;
    }
    if (!started) {
      setSceneMusicContext('rainy_title');
      return;
    }
    if (combatState) {
      setSceneMusicContext(
        combatState.officer.tier === 'elite' ? 'combat_elite' : 'combat_skirmish'
      );
      return;
    }
    if (activeWindow === 'canvas') {
      setSceneMusicContext('truth_web');
      return;
    }
    const mapTrack: Record<MapId, BgmTrackId> = {
      yard: 'yard_dusk',
      cellar: 'cellar_debate',
      park: 'park_mist',
      harbor: 'harbor_smuggler',
    };
    setSceneMusicContext(mapTrack[currentMap] ?? 'yard_dusk');
  }, [started, sealedEnding, combatState, activeWindow, currentMap]);

  const bondSummary = useMemo(
    () => evaluateTruthBonds(truthDrafts, unlockedTruths, debugTierOverrides),
    [truthDrafts, unlockedTruths, debugTierOverrides]
  );

  const pinnedClueIds = useMemo(() => {
    const ids = new Set<number>();
    Object.values(truthDrafts).forEach((d) => {
      d.clueSlots.forEach((cid) => {
        if (cid !== null) ids.add(cid);
      });
    });
    Object.values(relationDrafts).forEach((r) => {
      if (r.bridgeClueId !== null) ids.add(r.bridgeClueId);
    });
    return ids;
  }, [truthDrafts, relationDrafts]);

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
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(''), 3200);
  }, []);

  const appendChronicle = useCallback((...entries: Omit<ChronicleEntry, 'id'>[]) => {
    setChronicle((prev) => [...prev.slice(-48), ...entries.map(makeEntry)]);
  }, []);

  const settleInvestmentCycle = useCallback(
    (sourceLabel = '周期分红结算') => {
      if (!bondSummary.hasEconomyT5) return;
      if (!investments.bar && !investments.store) return;

      const barDelta = investments.bar ? rollInvestmentDividend(INVESTMENT_MAP.bar) : undefined;
      const storeDelta = investments.store ? rollInvestmentDividend(INVESTMENT_MAP.store) : undefined;
      const totalDelta = (barDelta ?? 0) + (storeDelta ?? 0);

      setCoins((c) => Math.max(0, c + totalDelta));
      const parts: string[] = [];
      if (barDelta !== undefined) parts.push(`酒吧 ${barDelta >= 0 ? `+${barDelta}` : barDelta}`);
      if (storeDelta !== undefined) parts.push(`便利店 ${storeDelta >= 0 ? `+${storeDelta}` : storeDelta}`);
      const detail = `${sourceLabel}（${parts.join(' / ')}）`;

      setInvestmentLogs((prev) => [
        {
          id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: detail,
          barDelta,
          storeDelta,
          totalDelta,
        },
        ...prev.slice(0, 11),
      ]);

      if (totalDelta >= 0) {
        playCoinChink();
      } else {
        playErrorTone();
      }

      pushAcquisitionAlert({
        kind: totalDelta >= 0 ? 'clue' : 'truth_verified',
        eyebrow: '经济 T5 · 产业周期结算',
        title: totalDelta >= 0 ? `本周期盈利 +${totalDelta} 金币` : `本周期亏损 ${totalDelta} 金币`,
        detail: parts.join(' · '),
        rewardText: totalDelta >= 0 ? '已入账' : '已扣减',
        durationMs: 4200,
      });
      appendChronicle({
        kind: 'reward',
        speaker: '经济 T5 · 产业分红',
        text: `${detail}，合计 ${totalDelta >= 0 ? `+${totalDelta}` : totalDelta} 金币。`,
      });
    },
    [bondSummary.hasEconomyT5, investments, pushAcquisitionAlert, appendChronicle]
  );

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
        if (bondSummary.hasEconomyT5 && (investments.bar || investments.store)) {
          settleInvestmentCycle(`第 ${res.day} 夜 ${res.nextPhase.label}`);
        }
      }
    },
    [day, minutes, unlockedMaps, appendChronicle, bondSummary.hasEconomyT5, investments, settleInvestmentCycle]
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
      if (bondSummary.hasEconomyT5 && (investments.bar || investments.store)) {
        settleInvestmentCycle(`${sourceLabel} · ${formatted.fullLabel}`);
      }
    },
    [
      day,
      minutes,
      unlockedMaps,
      showNotice,
      appendChronicle,
      bondSummary.hasEconomyT5,
      investments,
      settleInvestmentCycle,
    ]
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
      if (bondSummary.hasEconomyT5 && (investments.bar || investments.store)) {
        settleInvestmentCycle(`日程蹲守 · ${formatted.fullLabel}`);
      }
    },
    [
      day,
      minutes,
      unlockedMaps,
      showNotice,
      appendChronicle,
      bondSummary.hasEconomyT5,
      investments,
      settleInvestmentCycle,
    ]
  );

  const handleUpdateAudioSettings = useCallback(
    (patch: Partial<AudioSettings>) => {
      const next = updateAudioSettings(patch);
      setAudioSettings(next);
      if (!next.muted && started) {
        setAmbienceEnabled(true, getTimePhase(minutes).rainIntensity);
      }
    },
    [minutes, started]
  );

  const handleResetAudioSettings = useCallback(() => {
    const next = resetAudioSettings();
    setAudioSettings(next);
    if (started) {
      setAmbienceEnabled(true, getTimePhase(minutes).rainIntensity);
    }
    showNotice('已恢复默认音频混音设置（80% / 80% / 80%）');
  }, [minutes, started, showNotice]);

  const applyFactionShifts = useCallback((shifts: Partial<FactionStandingRecord>) => {
    setFactions((prev) => {
      const next = { ...prev };
      (Object.entries(shifts) as [WorldFactionId, number][]).forEach(([fid, delta]) => {
        next[fid] = clampReputation(next[fid] + delta);
      });
      return next;
    });
  }, []);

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
        playTruthUnlocked();
        pushAcquisitionAlert({
          kind: 'truth_unlock',
          eyebrow: `雾钟特刊 · ${tDef.caseCode} 已挂入真相壁板`,
          title: tDef.title,
          detail: `${tDef.subtitle}。前往「真相图谱」填入嫌疑对象与两条证据即可自动核验。`,
          actionLabel: '打开图谱',
          onAction: () => {
            setChronicleOpen(false);
            setActiveWindow('canvas');
          },
          durationMs: 5600,
        });
        appendChronicle({
          kind: 'branch',
          text: `核心案卷已记入真相图谱：${tDef.caseCode}「${tDef.title}」`,
          detail: '已在「真相图谱」新增对应案卷。请继续在地图中搜集线索并填入图谱核验。',
        });
        return next;
      });
    },
    [pushAcquisitionAlert, appendChronicle]
  );

  const grantClues = useCallback(
    (ids: number[], silentLog = false) => {
      setCollectedClues((prev) => {
        const added: { id: number; name: string; summary: string; source: string }[] = [];
        const next = new Set(prev);
        ids.forEach((id) => {
          const def = CLUE_MAP[id];
          if (!next.has(id) && def) {
            next.add(id);
            added.push({ id: def.id, name: def.name, summary: def.summary, source: def.source });
          }
        });
        if (added.length > 0) {
          playClueAcquired();
          pushAcquisitionAlert({
            kind: 'clue',
            eyebrow: added.length === 1 ? `新物证入册 · ${added[0].source}` : `新物证入册 · 共收录 ${added.length} 条线索`,
            title: added.map((a) => `「${a.name}」`).join(' · '),
            detail: added.length === 1 ? added[0].summary : '已归入「真相图谱」右侧物证索引盒，可用于推理核验与桥梁挂接。',
            rewardText: `在册线索 ${next.size}/${CLUES.length}`,
            actionLabel: '查阅图谱',
            onAction: () => {
              setChronicleOpen(false);
              setActiveWindow('canvas');
            },
            durationMs: 4600,
          });
          if (!silentLog) {
            appendChronicle({
              kind: 'reward',
              text: `收录线索：${added.map((a) => a.name).join(' · ')}`,
              detail: '已归入「真相图谱」右侧线索档案库，可用于推理与维护跨案关联。',
            });
          }
        }
        return next;
      });
    },
    [pushAcquisitionAlert, appendChronicle]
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
      playDistrictGate();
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
      resolvedPoliceIds: [...resolvedPoliceIds],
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
      resolvedPoliceIds,
    ]
  );

  // Auto-save to slot 'auto' for GitHub Pages persistence
  useEffect(() => {
    if (!started) return;
    writeSaveSlot('auto', buildCurrentSnapshot());
    setSaveSlots(readAllSaveSlots());
  }, [started, buildCurrentSnapshot]);

  // Execute turn-based enemy police officer AI (poison ticks -> sleep/stun -> tripwire -> A* chase -> baton hit)
  useEffect(() => {
    if (!combatState || !combatState.pendingEnemyTurn || combatState.phase !== 'enemy') return;
    const timer = window.setTimeout(() => {
      setCombatState((prev) => {
        if (!prev || !prev.pendingEnemyTurn || prev.phase !== 'enemy') return prev;
        const walkable = computeUnifiedWalkable(unlockedMaps, unlockedTruths);
        const next = resolveEnemyTurn(prev, walkable);
        const addedLogs = next.combatLog.slice(prev.combatLog.length);
        if (addedLogs.some((entry) => entry.speaker === '绊索触发')) {
          playImpactThump(true);
        } else if (next.enemy.hp < prev.enemy.hp) {
          playBrewFizz();
        }
        if (next.player.hp < prev.player.hp) {
          playCombatHit(prev.officer.tier === 'elite');
          playImpactThump(prev.officer.tier === 'elite');
        }
        if (addedLogs.some((entry) => entry.speaker === '威压哨音')) {
          playPoliceWhistle();
          playImpactThump(true);
        }
        if (next.phase === 'victory') {
          playCombatVictoryStinger(next.victoryReason === 'persuade');
        }
        return next;
      });
    }, 640);
    return () => window.clearTimeout(timer);
  }, [combatState, unlockedMaps, unlockedTruths]);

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
      setResolvedPoliceIds(new Set(snap.resolvedPoliceIds || []));
      setCombatState(null);
      setChronicle(snap.chronicle || []);
      setActiveDialogueId(null);
      setActiveEntityId(null);
      setChronicleOpen(false);
      setStarted(true);
      setAmbienceEnabled(true, getTimePhase(snap.minutes ?? 1140).rainIntensity);
      showNotice(label);
    },
    [showNotice]
  );

  const startNewGame = () => {
    playClick(600);
    setAmbienceEnabled(true, getTimePhase(1140).rainIntensity);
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
    setResolvedPoliceIds(new Set());
    setCombatState(null);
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
      if (!choice.check && !isRepeatableChoice(choice) && usedChoiceIds.has(choice.id)) {
        return;
      }
      if (choice.check) {
        if (choice.check.kind === 'red' && attemptedRedChecks.has(choice.id)) {
          return;
        }
        if (choice.check.kind === 'white' && passedChecks.has(choice.id)) {
          return;
        }
      }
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

      if (choice.openModal === 'clue-shop') {
        setActiveDialogueId(null);
        setActiveEntityId(null);
        setChronicleOpen(false);
        setActiveWindow('clue-shop');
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
      usedChoiceIds,
      attemptedRedChecks,
      passedChecks,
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
        if ((link.from === truthId || link.to === truthId) && next[link.id]?.status === 'consistent') {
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

      playBranchSpawned();
      const first = newlyUnlocked[0];
      const firstDef = TRUTH_MAP[first.nodeId];
      pushAcquisitionAlert({
        kind: first.kind === 'sub' ? 'truth_spawn_sub' : 'truth_spawn_ext',
        eyebrow:
          newlyUnlocked.length === 1
            ? first.kind === 'sub'
              ? `交叉线索 · 派生附卷 ${firstDef.caseCode}`
              : `号外延申 · 解锁新真相 ${firstDef.caseCode}`
            : `交叉线索触发 ${newlyUnlocked.length} 项图谱扩展`,
        title:
          newlyUnlocked.length === 1
            ? firstDef.title
            : newlyUnlocked.map((e) => TRUTH_MAP[e.nodeId].title).join(' / '),
        detail: first.reason,
        actionLabel: '前往图谱',
        onAction: () => {
          setChronicleOpen(false);
          setActiveWindow('canvas');
        },
        durationMs: 6200,
      });

      newlyUnlocked.forEach((exp) => {
        const expDef = TRUTH_MAP[exp.nodeId];
        appendChronicle({
          kind: 'branch',
          text: `${exp.kind === 'sub' ? '子真相已派生' : '新增延申真相'}：${expDef.caseCode}「${expDef.title}」`,
          detail: exp.reason,
        });
      });
    },
    [unlockedTruths, pushAcquisitionAlert, appendChronicle]
  );

  const applyVerificationSideEffects = useCallback(
    (truthId: TruthId, target: { id: string; label: string }) => {
      const nodeDef = TRUTH_MAP[truthId];
      if (truthId === 'TRUTH_0') {
        setUnlockedMaps((prev) => new Set(prev).add('cellar'));
      } else if (truthId === 'TRUTH_1') {
        setUnlockedMaps((prev) => new Set(prev).add('park'));
      }

      let rewardText = '';
      if (!rewardedTruths.has(truthId)) {
        setRewardedTruths((prev) => new Set(prev).add(truthId));
        const coinReward = nodeDef.kind === 'extended' ? 4 : nodeDef.kind === 'sub' ? 2 : 3;
        setCoins((c) => c + coinReward);
        if (nodeDef.kind === 'core' || nodeDef.kind === 'extended') {
          setTraitPoints((p) => p + 1);
          rewardText = `奖励：+${coinReward} 金币 · +1 特质点`;
        } else {
          rewardText = `奖励：+${coinReward} 金币`;
        }
      }

      const shifts = TRUTH_TARGET_FACTION_SHIFTS[target.id];
      if (shifts) {
        applyFactionShifts(shifts);
      }

      const branchQuest = BRANCH_QUESTS.find((q) => q.triggerTargetId === target.id);
      if (branchQuest) {
        pushAcquisitionAlert({
          kind: 'truth_verified',
          eyebrow: `${nodeDef.caseCode} 火漆核验通过 · 触发分歧任务`,
          title: `${nodeDef.title} → ${target.label}`,
          detail: `已锁定分支任务《${branchQuest.title}》：${branchQuest.objective}`,
          rewardText: rewardText || undefined,
          durationMs: 5800,
        });
        appendChronicle({
          kind: 'branch',
          text: `真相自动核验（${nodeDef.caseCode} → ${target.label}）`,
          detail: `触发专属后续任务《${branchQuest.title}》：${branchQuest.objective}。`,
        });
      } else {
        pushAcquisitionAlert({
          kind: 'truth_verified',
          eyebrow: `${nodeDef.caseCode} · ${nodeDef.kind === 'extended' ? '延申新真相' : nodeDef.kind === 'sub' ? '子真相附卷' : '核心案卷'}核验通过`,
          title: `${nodeDef.title} → ${target.label}`,
          detail:
            nodeDef.kind === 'core'
              ? '可在第 3 条「补充交叉线索」槽尝试派生子真相或延申新真相。'
              : '结论已牢牢钉入雾钟档案壁板。',
          rewardText: rewardText || undefined,
          durationMs: 5000,
        });
      }
    },
    [rewardedTruths, applyFactionShifts, pushAcquisitionAlert, appendChronicle]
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
        playStampVerify(TRUTH_MAP[truthId].kind);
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
    setRelationDrafts((prev) => {
      const existing: RelationDraftState = prev[linkId] ?? {
        relationType: null,
        bridgeClueId: null,
        status: 'unlinked',
        feedback: '',
      };
      return {
        ...prev,
        [linkId]: {
          ...existing,
          ...patch,
          status: existing.status === 'consistent' ? 'stale' : 'unlinked',
        },
      };
    });
  };

  const handleVerifyRelation = (linkId: string) => {
    const linkDef = RELATION_LINKS.find((l) => l.id === linkId);
    if (!linkDef) return;
    const currentRel: RelationDraftState = relationDrafts[linkId] ?? {
      relationType: null,
      bridgeClueId: null,
      status: 'unlinked',
      feedback: '',
    };
    const res = evaluateRelationLink(
      linkId,
      truthDrafts[linkDef.from],
      truthDrafts[linkDef.to],
      currentRel
    );

    const nextRelations = {
      ...relationDrafts,
      [linkId]: { ...currentRel, status: res.status, feedback: res.feedback },
    };

    if (res.status === 'consistent') {
      const completedChain = CONSPIRACY_CHAINS.find((ch) => {
        if (!ch.links.includes(linkId)) return false;
        const wasComplete = ch.links.every((lid) => relationDrafts[lid]?.status === 'consistent');
        const nowComplete = ch.links.every((lid) => nextRelations[lid]?.status === 'consistent');
        return !wasComplete && nowComplete;
      });

      if (completedChain) {
        playChainComplete();
        pushAcquisitionAlert({
          kind: 'chain_complete',
          eyebrow: '跨卷织网 · 闭环推演链达成',
          title: completedChain.title,
          detail: completedChain.synthesisText,
          rewardText: !rewardedRelations.has(linkId) ? '关联稳固奖励：+2 金币' : undefined,
          durationMs: 6000,
        });
      } else {
        playStampVerify('sub');
        if (!rewardedRelations.has(linkId)) {
          playCoinChink();
          showNotice(`关联「${linkDef.title}」已闭环稳固（+2 金币）！`);
        } else {
          showNotice(`关联「${linkDef.title}」校验通过！`);
        }
      }

      if (!rewardedRelations.has(linkId)) {
        setRewardedRelations((prev) => new Set(prev).add(linkId));
        setCoins((c) => c + 2);
      }
    } else {
      playErrorTone();
    }

    setRelationDrafts(nextRelations);
  };

  const handleSealFinalCase = () => {
    if (!allTruthsVerified) {
      playErrorTone();
      showNotice('请先核验全部四份核心真相。');
      return;
    }
    playSealEnding();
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

  // Escape closes active modal or contextual dialogue drawer; CRPG hotkeys M/D/C/J/B/N/L
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (tutorialGuideOpen) {
          setTutorialGuideOpen(false);
        } else if (activeWindow) {
          setActiveWindow(null);
        } else if (chronicleOpen || activeDialogueId) {
          setChronicleOpen(false);
          setActiveDialogueId(null);
          setActiveEntityId(null);
        }
        return;
      }

      if (!started || sealedEnding || activeWindow === 'config-studio') return;

      const key = e.key.toLowerCase();
      const windowShortcuts: Record<string, ActiveWindow> = {
        m: 'canvas',
        d: 'dossiers',
        c: 'character',
        j: 'tasks',
        b: 'clue-shop',
        n: 'dictionary',
      };

      if (windowShortcuts[key]) {
        e.preventDefault();
        playClick(560);
        setChronicleOpen(false);
        const target = windowShortcuts[key];
        setActiveWindow((prev) => (prev === target ? null : target));
      } else if (key === 'l' && !activeWindow) {
        e.preventDefault();
        playClick(480);
        setChronicleOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutorialGuideOpen, activeWindow, chronicleOpen, activeDialogueId, started, sealedEnding]);

  // Persist Act 1 tutorial preferences & progress milestones
  useEffect(() => {
    saveTutorialState(tutorialState);
  }, [tutorialState]);

  const updateTutorialState = useCallback(
    (updater: (prev: TutorialPersistedState) => TutorialPersistedState) => {
      setTutorialState((prev) => updater(prev));
    },
    []
  );

  // Automatically record key first-time milestones during Act 1 play
  useEffect(() => {
    if (!started || tutorialState.hasMoved) return;
    const dx = Math.abs(playerPos.x - initialSpawnRef.current.x);
    const dy = Math.abs(playerPos.y - initialSpawnRef.current.y);
    if (dx > 0.6 || dy > 0.6) {
      updateTutorialState((prev) => (prev.hasMoved ? prev : { ...prev, hasMoved: true }));
    }
  }, [started, playerPos, tutorialState.hasMoved, updateTutorialState]);

  useEffect(() => {
    if (activeWindow === 'canvas' && !tutorialState.openedCanvas) {
      updateTutorialState((prev) => (prev.openedCanvas ? prev : { ...prev, openedCanvas: true }));
    } else if (activeWindow === 'dossiers' && !tutorialState.openedDossier) {
      updateTutorialState((prev) => (prev.openedDossier ? prev : { ...prev, openedDossier: true }));
    }
  }, [activeWindow, tutorialState.openedCanvas, tutorialState.openedDossier, updateTutorialState]);

  useEffect(() => {
    if (combatState && !tutorialState.learnedCombat) {
      updateTutorialState((prev) =>
        prev.learnedCombat ? prev : { ...prev, learnedCombat: true }
      );
    }
  }, [combatState, tutorialState.learnedCombat, updateTutorialState]);

  const openTutorialGuide = useCallback(
    (tab: TutorialTabId = 'explore') => {
      playClick(540);
      setTutorialGuideTab(tab);
      setTutorialGuideOpen(true);
      if (tab === 'combat') {
        updateTutorialState((prev) =>
          prev.learnedCombat ? prev : { ...prev, learnedCombat: true }
        );
      }
    },
    [updateTutorialState]
  );

  const dismissContextBanner = useCallback(
    (ctxKey: TutorialContextKey) => {
      playClick(460);
      updateTutorialState((prev) => ({
        ...prev,
        seenContexts: { ...prev.seenContexts, [ctxKey]: true },
      }));
    },
    [updateTutorialState]
  );

  const act1CompletedSteps = useMemo(() => {
    const done = new Set<Act1TutorialStepDef['id']>();
    if (tutorialState.hasMoved) done.add('explore_move');
    if (unlockedTruths.has('TRUTH_0')) done.add('inspect_bike');
    if (collectedClues.size >= 2) done.add('collect_clues');
    if (tutorialState.openedCanvas) done.add('open_canvas');
    if (truthDrafts.TRUTH_0?.status === 'verified') done.add('verify_truth0');
    if (tutorialState.learnedCombat || resolvedPoliceIds.size > 0) done.add('learn_combat');
    return done;
  }, [
    tutorialState.hasMoved,
    tutorialState.openedCanvas,
    tutorialState.learnedCombat,
    unlockedTruths,
    collectedClues.size,
    truthDrafts,
    resolvedPoliceIds.size,
  ]);

  const activeContextTip: TutorialContextKey | null = useMemo(() => {
    if (!started || sealedEnding || tutorialGuideOpen || !tutorialState.autoContextTips) {
      return null;
    }
    if (combatState && !tutorialState.seenContexts.combat) return 'combat';
    if (activeWindow === 'canvas' && !tutorialState.seenContexts.truth) return 'truth';
    if (activeWindow === 'dossiers' && !tutorialState.seenContexts.dossier) return 'dossier';
    return null;
  }, [
    started,
    sealedEnding,
    tutorialGuideOpen,
    tutorialState.autoContextTips,
    tutorialState.seenContexts,
    combatState,
    activeWindow,
  ]);

  const handleTutorialQuickAction = useCallback(
    (stepId: Act1TutorialStepDef['id']) => {
      if (stepId === 'collect_clues') {
        playClick(520);
        setChronicleOpen(false);
        setActiveWindow('dossiers');
      } else if (stepId === 'open_canvas') {
        playClick(620);
        setChronicleOpen(false);
        setActiveWindow('canvas');
      } else if (stepId === 'verify_truth0') {
        openTutorialGuide('truth');
      } else if (stepId === 'learn_combat') {
        openTutorialGuide('combat');
      } else {
        openTutorialGuide('explore');
      }
    },
    [openTutorialGuide]
  );

  const activeNode = activeDialogueId ? DIALOGUE_NODES[activeDialogueId] ?? null : null;
  const recordedCoreCount = CORE_TRUTH_NODES.filter((n) => unlockedTruths.has(n.id)).length;
  const verifiedCoreCount = CORE_TRUTH_NODES.filter(
    (n) => truthDrafts[n.id]?.status === 'verified'
  ).length;
  const activeQuestMaps = useMemo(
    () =>
      new Set<MapId>(
        activeBranchQuests
          .filter((q) => !completedBranchKeys.has(q.completeByKey))
          .map((q) => q.targetMap)
      ),
    [activeBranchQuests, completedBranchKeys]
  );

  return (
    <div className="w-screen h-screen bg-[#14120f] relative overflow-hidden">
      <BrassCursorEffects />
      {/* Edge-to-Edge Full-Viewport 2.5D CRPG World + Diegetic Corner HUDs & Contextual Dialogue Drawer */}
      <CanvasIsoWorld
        mapId={currentMap}
        unlockedMaps={unlockedMaps}
        unlockedTruths={unlockedTruths}
        activeQuestMaps={activeQuestMaps}
        teleportNonce={teleportNonce}
        playerGridPos={playerPos}
        onSyncPlayerPos={setPlayerPos}
        onDistrictZoneChange={handleDistrictZoneChange}
        onTravelToMap={travelToMap}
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
        resolvedPoliceIds={resolvedPoliceIds}
        combatState={combatState}
        onEncounterPolice={(officer: PatrolOfficerDef, pPos, oPos) => {
          if (combatState || activeWindow || sealedEnding) return;
          playPoliceWhistle();
          playCombatStartStinger(officer.tier === 'elite');
          setChronicleOpen(false);
          setActiveDialogueId(null);
          setActiveEntityId(null);
          setCombatState(createCombatState(officer, pPos, oPos));
          showNotice(
            officer.tier === 'elite'
              ? `【精英警戒】被${officer.rank}「${officer.name}」拦下！进入高危战旗对峙`
              : `被${officer.name}拦下！进入原地战旗回合制对峙`
          );
        }}
        onCombatTileClick={(tile) => {
          setCombatState((prev) => {
            if (!prev || prev.phase !== 'player' || prev.player.ap <= 0) return prev;
            const walkable = computeUnifiedWalkable(unlockedMaps, unlockedTruths);
            const validTargets = computeTargetTiles(prev, walkable);
            const isValid = validTargets.some((t) => t.x === tile.x && t.y === tile.y);
            if (!isValid) return prev;
            if (prev.actionMode === 'move') {
              playClick(520);
              return applyPlayerMove(prev, tile);
            }
            if (prev.actionMode === 'offer_drink') {
              playBrewFizz();
              return applyOfferDrink(prev, traitSummary.effective);
            }
            if (prev.actionMode === 'distraction') {
              playCoinChink();
              return applyDistraction(prev, tile);
            }
            if (prev.actionMode === 'tripwire') {
              playClick(640);
              return applyTripwire(prev, tile);
            }
            if (prev.actionMode === 'strike') {
              playCombatHit(true);
              playImpactThump(true);
              const next = applyFlashlightStrike(prev);
              if (next.phase === 'victory') {
                playCombatVictoryStinger(false);
              }
              return next;
            }
            return prev;
          });
        }}
        controlsDisabled={
          !started ||
          Boolean(activeWindow) ||
          Boolean(sealedEnding) ||
          Boolean(combatState) ||
          tutorialGuideOpen
        }
      />

        {/* In-Place Tactical Combat HUD (leaves live isometric grid clear in center) */}
        {combatState && (
          <TacticalCombatHud
            combat={combatState}
            effectiveTraits={traitSummary.effective}
            coins={coins}
            unlockedTruths={[...unlockedTruths]}
            onSetActionMode={(mode: CombatActionMode) => {
              playClick(540);
              setCombatState((prev) =>
                prev ? { ...prev, actionMode: mode, talkOpen: false, brewMenuOpen: false } : prev
              );
            }}
            onToggleBrewMenu={() => {
              playClick(580);
              setCombatState((prev) =>
                prev ? { ...prev, brewMenuOpen: !prev.brewMenuOpen, talkOpen: false } : prev
              );
            }}
            onBrewDrink={(drink: Exclude<BrewedDrinkType, 'none'>) => {
              playBrewFizz();
              setCombatState((prev) => (prev ? applyBrewDrink(prev, drink) : prev));
            }}
            onOfferDrinkImmediate={() => {
              playBrewFizz();
              setCombatState((prev) => (prev ? applyOfferDrink(prev, traitSummary.effective) : prev));
            }}
            onDeploySmoke={() => {
              playSmokePuff();
              setCombatState((prev) => (prev ? applySmokeVial(prev) : prev));
            }}
            onStrikeImmediate={() => {
              playCombatHit(true);
              playImpactThump(true);
              setCombatState((prev) => {
                if (!prev) return prev;
                const next = applyFlashlightStrike(prev);
                if (next.phase === 'victory' && prev.phase !== 'victory') {
                  playCombatVictoryStinger(false);
                }
                return next;
              });
            }}
            onToggleTalk={() => {
              playPaperRustle();
              setCombatState((prev) =>
                prev ? { ...prev, talkOpen: !prev.talkOpen, brewMenuOpen: false } : prev
              );
            }}
            onPersuade={(opt: PersuasionOption) => {
              playDiceRoll();
              setCombatState((prev) => {
                if (!prev) return prev;
                const { nextState, coinSpent } = applyPersuasion(
                  prev,
                  opt,
                  traitSummary.effective,
                  coins
                );
                if (coinSpent > 0) {
                  playCoinChink();
                  setCoins((c) => Math.max(0, c - coinSpent));
                } else {
                  playPersuadeChime();
                }
                if (nextState.phase === 'victory' && prev.phase !== 'victory') {
                  playCombatVictoryStinger(true);
                }
                return nextState;
              });
            }}
            onGuard={() => {
              playClick(460);
              setCombatState((prev) => (prev ? applyGuard(prev) : prev));
            }}
            onEndTurn={() => {
              playClick(420);
              setCombatState((prev) =>
                prev && prev.phase === 'player'
                  ? { ...prev, phase: 'enemy', pendingEnemyTurn: true, talkOpen: false, brewMenuOpen: false }
                  : prev
              );
            }}
            onEscape={() => {
              playSmokePuff();
              setCombatState((prev) => (prev ? applyEscape(prev) : prev));
            }}
            onFinishCombat={() => {
              stopNpcSpeech();
              if (!combatState) return;
              const { officer, victoryReason } = combatState;
              if (victoryReason === 'persuade' || victoryReason === 'ko') {
                const bonusCoin = victoryReason === 'persuade' ? 1 : 0;
                const gainedCoins = officer.coinReward + bonusCoin;
                setCoins((c) => c + gainedCoins);
                setTraitPoints((tp) => tp + officer.traitPointReward);
                setFactions((prev) => ({
                  ...prev,
                  city_hall: clampReputation(prev.city_hall + officer.factionDelta.city_hall),
                  alley_network: clampReputation(prev.alley_network + officer.factionDelta.alley_network),
                  fogbell_order: clampReputation(prev.fogbell_order + officer.factionDelta.fogbell_order),
                }));
                setResolvedPoliceIds((prev) => {
                  const n = new Set(prev);
                  n.add(officer.id);
                  return n;
                });
                playStampVerify(victoryReason === 'persuade' ? 'sub' : 'core');
                setChronicle((prev) => [
                  ...prev,
                  makeEntry({
                    kind: 'reward',
                    speaker: victoryReason === 'persuade' ? '嘴炮解围' : '战术制胜',
                    text: `${combatState.resolutionNote}（获得 ${gainedCoins} 铜币与 ${officer.traitPointReward} 潜能点）`,
                  }),
                ]);
                showNotice(
                  `${victoryReason === 'persuade' ? '说服放行' : '战术制胜'}：+${gainedCoins} 铜币 · +${officer.traitPointReward} 潜能点`
                );
                setPlayerPos({ x: combatState.player.gx, y: combatState.player.gy });
              } else if (victoryReason === 'arrest') {
                playErrorTone();
                const fine = officer.tier === 'elite' ? 2 : 1;
                const mins = officer.tier === 'elite' ? 30 : 20;
                setCoins((c) => Math.max(0, c - fine));
                setMinutes((m) => m + mins);
                setPlayerPos(combatState.retreatWorldPos);
                setTeleportNonce((n) => n + 1);
                showNotice(`被${officer.name}暂扣罚款 ${fine} 铜币，已送回本区休憩处休息（+${mins}分钟）`);
              } else {
                playClick(460);
                setPlayerPos({ x: combatState.player.gx, y: combatState.player.gy });
                showNotice('你借着雨雾甩开了巡警的视线');
              }
              setCombatState(null);
            }}
          />
        )}

        {/* Top-Right Diegetic CRPG Active Case & Objective Tracker */}
        <CrpgCaseTracker
          visible={started && !sealedEnding && !chronicleOpen && !activeNode && !combatState}
          activeBranchQuests={activeBranchQuests}
          completedBranchKeys={completedBranchKeys}
          recordedCoreCount={recordedCoreCount}
          verifiedCoreCount={verifiedCoreCount}
          pendingDossierPassages={pendingDossierPassages}
          onJumpToMap={travelToMap}
          onOpenTasks={() => {
            playClick(520);
            setActiveWindow('tasks');
          }}
          onOpenCanvas={() => {
            playClick(620);
            setChronicleOpen(false);
            setActiveWindow('canvas');
          }}
          onOpenDossiers={() => {
            playClick(520);
            setChronicleOpen(false);
            setActiveWindow('dossiers');
          }}
        />

        {/* Top-Left Margin Act 1 Interactive Onboarding Checklist (hidden in dialogue/combat/modals) */}
        <Act1TutorialTracker
          visible={
            started &&
            !sealedEnding &&
            !combatState &&
            !activeWindow &&
            !tutorialState.trackerHidden &&
            !chronicleOpen &&
            !activeNode
          }
          collapsed={tutorialState.trackerCollapsed}
          completedIds={act1CompletedSteps}
          onToggleCollapse={() => {
            playClick(480);
            updateTutorialState((prev) => ({
              ...prev,
              trackerCollapsed: !prev.trackerCollapsed,
            }));
          }}
          onHide={() => {
            playClick(440);
            updateTutorialState((prev) => ({ ...prev, trackerHidden: true }));
            showNotice('已收起第一幕引导；可随时点击底栏「指南」重新打开');
          }}
          onOpenGuide={openTutorialGuide}
          onQuickAction={handleTutorialQuickAction}
        />

        {/* Bottom Authentic CRPG HUD: Left Portrait & Traits Plaque + Right Engraved Icon Action Dock */}
        {started && !sealedEnding && !combatState && (
          <CrpgHudDock
            coins={coins}
            collectedCluesCount={collectedClues.size}
            collectedDossiersCount={collectedDossiers.size}
            pendingDossierPassages={pendingDossierPassages}
            unverifiedCanvasCount={unverifiedCanvasCount}
            uncompletedBranchCount={uncompletedBranchCount}
            traitPoints={traitPoints}
            effectiveTraits={traitSummary.effective}
            gearBonuses={traitSummary.gearBonus}
            chronicleActive={chronicleOpen || Boolean(activeNode)}
            audioMuted={audioMuted}
            customConfigActive={isUsingCustomContentConfig()}
            onOpenCanvas={() => {
              playClick(620);
              setChronicleOpen(false);
              setActiveWindow('canvas');
            }}
            onOpenDossiers={() => {
              playClick(520);
              setChronicleOpen(false);
              setActiveWindow('dossiers');
            }}
            onOpenCharacter={() => {
              playClick(520);
              setActiveWindow('character');
            }}
            onOpenTasks={() => {
              playClick(520);
              setActiveWindow('tasks');
            }}
            onOpenShop={() => {
              playClick(520);
              setActiveWindow('clue-shop');
            }}
            onOpenDictionary={() => {
              playClick(520);
              setActiveWindow('dictionary');
            }}
            onToggleChronicle={() => {
              playClick(480);
              setChronicleOpen((v) => !v);
            }}
            onOpenSaves={() => {
              playClick(500);
              setSaveSlots(readAllSaveSlots());
              setActiveWindow('saves');
            }}
            onOpenAudio={() => {
              playClick(540);
              setChronicleOpen(false);
              setActiveWindow('audio-settings');
            }}
            onOpenConfigStudio={() => {
              playClick(540);
              setChronicleOpen(false);
              setActiveWindow('config-studio');
            }}
            onOpenTutorial={() => openTutorialGuide('explore')}
            onReturnTitle={() => {
              playClick(420);
              setAmbienceEnabled(false);
              setStarted(false);
              setActiveWindow(null);
              setChronicleOpen(false);
            }}
          />
        )}

        {/* Floating Printmaking Newsprint Toast (Elevated above modals) */}
        {noticeText && (
          <div className="fixed left-1/2 bottom-20 -translate-x-1/2 z-[55] broadsheet-surface border border-[#191714]/75 border-l-4 border-l-[#8c2e26] shadow-[0_14px_30px_rgba(12,9,6,0.46)] px-4 py-2 text-xs sm:text-sm font-bold text-[#191714] max-w-lg text-center animate-fade-slide pointer-events-none">
            {noticeText}
          </div>
        )}

        {/* Prominent 1940s Extra-Edition Acquisition Alerts for Clues & Truths */}
        <AcquisitionAlertBanner
          alerts={acquisitionAlerts}
          onDismiss={dismissAcquisitionAlert}
        />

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

      {/* 1940s Broadsheet Special-Edition Title Screen */}
      {!started && !sealedEnding && (
        <div className="fixed inset-0 z-40 bg-[#120f0c] bg-[radial-gradient(ellipse_at_50%_40%,rgba(66,48,28,0.42)_0%,rgba(12,10,8,0.96)_76%)] flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
          <div className="broadsheet-surface w-full max-w-5xl p-5 sm:p-8 text-[#1d1914] animate-fade-slide">
            {/* Newspaper Masthead Bar */}
            <header className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#1d1914]/35">
              <div className="flex items-center gap-2.5">
                <CrpgFogbellIcon className="w-5 h-5 text-[#8c2e26]" />
                <span className="font-display text-lg font-bold tracking-[0.18em] text-[#1d1914]">
                  雾钟晚报 · 深夜增刊
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11.5px] font-mono-num text-[#5b503e]">
                <span>第一夜号外</span>
                <span aria-hidden="true">·</span>
                <span>四区连案</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#8c2e26] font-semibold">雾钟档案</span>
              </div>
            </header>
            <div className="broadsheet-double-rule mb-5" />

            {/* Double-Column Editorial Front Page */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left Lead Story Column */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-5 lg:pr-7 lg:border-r lg:border-[#1d1914]/22">
                <div className="space-y-3.5">
                  <h1 className="font-display text-5xl sm:text-[58px] font-bold tracking-tight text-[#181511] leading-[1.06] [text-wrap:balance]">
                    无名者：雾钟档案
                  </h1>
                  <p className="text-sm sm:text-base font-semibold tracking-[0.12em] text-[#8c2e26]">
                    雨夜孤灯 · 交叉线索推演 · 战术对峙
                  </p>
                  <div className="broadsheet-rule" />
                  <p className="broadsheet-dropcap text-[13.5px] leading-[1.85] text-[#2c251c]">
                    细雨浸湿北巷石板路。你推门准备赴约，却见脚踏车蹊跷歪倒在路沿，街角公用电话亭正响个不停。随着夜色加深，四片街区中的人物会循着各自日程往返迁徙——从纸质档案中划取物证，在真相图谱里组合自动核验，或在巷口巡警哨音下以特饮、绊索与言辞破局。
                  </p>
                </div>

                {/* Primary & Quiet Secondary Action Row */}
                <div className="space-y-3 pt-2 border-t border-[#1d1914]/20">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {latestSave ? (
                      <button
                        type="button"
                        onClick={resumeSavedGame}
                        className="px-6 py-2.5 text-sm font-bold vermilion-ribbon hover:brightness-110 transition-all inline-flex items-center gap-2 whitespace-nowrap shadow-[0_4px_12px_rgba(140,46,38,0.3)]"
                      >
                        <Play className="w-4 h-4" />
                        <span>
                          继续夜行 · {CRPG_MAPS[latestSave.currentMap].name.split('与')[0]}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startNewGame}
                        className="px-7 py-2.5 text-sm font-bold vermilion-ribbon hover:brightness-110 transition-all inline-flex items-center gap-2 whitespace-nowrap shadow-[0_4px_12px_rgba(140,46,38,0.3)]"
                      >
                        <CrpgFogbellIcon className="w-4 h-4" />
                        <span>步入雾钟之夜</span>
                      </button>
                    )}

                    {latestSave && (
                      <button
                        type="button"
                        onClick={startNewGame}
                        className="px-5 py-2.5 text-sm font-bold bg-[#191612] text-[#f4ebd6] hover:bg-[#2f2820] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        <CrpgFogbellIcon className="w-4 h-4 text-[#dfb868]" />
                        <span>新开调查夜</span>
                      </button>
                    )}
                  </div>

                  {/* Subtle unboxed editorial utility links */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#4f4434]">
                    {latestSave && (
                      <button
                        type="button"
                        onClick={() => {
                          playClick(500);
                          setSaveSlots(readAllSaveSlots());
                          setActiveWindow('saves');
                        }}
                        className="inline-flex items-center gap-1 hover:text-[#8c2e26] transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>档案存读档</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        setActiveWindow('audio-settings');
                      }}
                      className="inline-flex items-center gap-1 hover:text-[#8c2e26] transition-colors"
                    >
                      {audioMuted ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#8c2e26]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{audioMuted ? '音频（已静音）' : '音频设置'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick(540);
                        setActiveWindow('config-studio');
                      }}
                      className="inline-flex items-center gap-1 hover:text-[#8c2e26] transition-colors"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      <span>配置工坊{isUsingCustomContentConfig() ? '（已覆写）' : ''}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Feature Woodcut Plate Column */}
              <div className="lg:col-span-5 hidden sm:flex flex-col justify-between gap-3">
                <figure className="bg-[#181410] p-2 shadow-[0_8px_22px_rgba(14,11,8,0.34)]">
                  <div className="grid grid-cols-12 gap-2 items-stretch">
                    <div className="col-span-7 overflow-hidden bg-[#110e0b]">
                      <img
                        src={PROTAGONIST_PORTRAIT.src}
                        alt={PROTAGONIST_PORTRAIT.alt}
                        referrerPolicy="no-referrer"
                        className="w-full h-[264px] object-cover object-top block"
                      />
                    </div>
                    <div className="col-span-5 flex flex-col gap-2">
                      {(['npc_mother', 'npc_anta'] as const).map((id) => {
                        const asset = resolveSpeakerPortrait(id);
                        return (
                          <div key={id} className="flex-1 overflow-hidden bg-[#241e18] relative">
                            {asset.src && (
                              <img
                                src={asset.src}
                                alt={asset.alt}
                                referrerPolicy="no-referrer"
                                className={`w-full h-[128px] object-cover object-top block ${
                                  asset.harmonizePrint ? 'woodcut-tone' : ''
                                }`}
                              />
                            )}
                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120f0c]/90 to-transparent px-1.5 py-0.5 text-[10px] text-[#e6dac2] truncate">
                              {asset.title}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <figcaption className="flex items-center justify-between px-1 pt-2 pb-0.5 text-[11px] text-[#c7b99d]">
                    <span>图一 · 雾钟夜行者与涉案证人版画</span>
                    <span className="font-mono-num text-[#dfb868]">案卷 01—04</span>
                  </figcaption>
                </figure>

                {/* Crisp 3-Column Broadsheet Index Strip */}
                <div className="grid grid-cols-3 divide-x divide-[#1d1914]/20 border-t border-[#1d1914]/22 pt-2.5 text-center">
                  <div>
                    <div className="font-mono-num text-base font-bold text-[#1d1914]">4</div>
                    <div className="text-[11px] text-[#5c503e]">无缝街区</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-bold text-[#8c2e26]">
                      {CLUES.length}
                    </div>
                    <div className="text-[11px] text-[#5c503e]">物证线索</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-bold text-[#1d1914]">
                      {CORE_TRUTH_NODES.length}
                    </div>
                    <div className="text-[11px] text-[#5c503e]">核心案卷</div>
                  </div>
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
        bondSummary={bondSummary}
        debugTierOverrides={debugTierOverrides}
        onSetDebugTier={(faction: FactionId, tier: BondTierIndex | 0 | null) => {
          setDebugTierOverrides((prev) => ({
            ...prev,
            [faction]: tier,
          }));
        }}
        onResetDebugTiers={() => {
          setDebugTierOverrides({ ...EMPTY_DEBUG_TIER_OVERRIDES });
          showNotice('已还原全部阵营为真实结局卡羁绊等级');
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
        <ClueMerchantModal
          coins={coins}
          collectedClues={collectedClues}
          pinnedClueIds={pinnedClueIds}
          ownedGearIds={ownedGearIds}
          merchantBuyCount={merchantBuyCount}
          bondSummary={bondSummary}
          investments={investments}
          gambleHistory={gambleHistory}
          investmentLogs={investmentLogs}
          onBuyClue={(clueId, cost) => {
            if (coins < cost) {
              playErrorTone();
              showNotice('金币不足');
              return;
            }
            const nextBuyCount = merchantBuyCount + 1;
            const cashback = bondSummary.hasEconomyT1 && nextBuyCount % 5 === 0 ? 1 : 0;
            playCoinChink();
            setCoins((c) => c - cost + cashback);
            setMerchantBuyCount(nextBuyCount);

            const toGrant: number[] = [clueId];
            let bonusClueName: string | null = null;
            if (bondSummary.hasEconomyT3 && Math.random() < 0.2) {
              const pool = CLUES.filter((c) => c.id !== clueId && !collectedClues.has(c.id));
              if (pool.length > 0) {
                const picked = pool[Math.floor(Math.random() * pool.length)];
                toGrant.push(picked.id);
                bonusClueName = picked.name;
              }
            }
            grantClues(toGrant);

            const notes: string[] = [];
            if (cashback > 0) notes.push('经济T1返现 +1 金币');
            if (bonusClueName) notes.push(`经济T3免费获赠线索「${bonusClueName}」`);
            if (notes.length > 0) {
              showNotice(notes.join(' · '));
              pushAcquisitionAlert({
                kind: 'clue',
                eyebrow: '经济羁绊触发',
                title: notes.join(' · '),
                detail: '来自线索商人黑市交易的额外回馈已即时到账。',
                rewardText: cashback > 0 ? '+1 金币' : '免费线索',
                durationMs: 4200,
              });
            }
          }}
          onSellClue={(clueId, payout) => {
            const def = CLUE_MAP[clueId];
            if (!def || !collectedClues.has(clueId)) return;
            playCoinChink();
            setCoins((c) => c + payout);
            setCollectedClues((prev) => {
              const next = new Set(prev);
              next.delete(clueId);
              return next;
            });
            // Detach sold clue from any truth slots or bridge links
            setTruthDrafts((prev) => {
              const next = { ...prev };
              let changed = false;
              (Object.keys(next) as TruthId[]).forEach((tid) => {
                const d = next[tid];
                if (d.clueSlots.includes(clueId)) {
                  changed = true;
                  next[tid] = {
                    ...d,
                    clueSlots: d.clueSlots.map((id) => (id === clueId ? null : id)) as [
                      number | null,
                      number | null,
                      number | null,
                    ],
                    status: d.status === 'verified' ? 'unverified' : d.status,
                    verifiedTargetId: d.status === 'verified' ? null : d.verifiedTargetId,
                  };
                }
              });
              return changed ? next : prev;
            });
            setRelationDrafts((prev) => {
              const next = { ...prev };
              let changed = false;
              Object.keys(next).forEach((lid) => {
                if (next[lid].bridgeClueId === clueId) {
                  changed = true;
                  next[lid] = { ...next[lid], bridgeClueId: null, status: 'unlinked' };
                }
              });
              return changed ? next : prev;
            });
            showNotice(
              `已典当线索「${def.name}」，获得 ${payout} 金币${bondSummary.hasEconomyT2 ? '（含经济T2 +1）' : ''}`
            );
          }}
          onBuyGear={(gearId, cost) => {
            if (coins < cost || ownedGearIds.includes(gearId)) {
              playErrorTone();
              showNotice('金币不足或已拥有该装备');
              return;
            }
            const item = GEAR_MAP[gearId];
            if (!item) return;
            const nextBuyCount = merchantBuyCount + 1;
            const cashback = bondSummary.hasEconomyT1 && nextBuyCount % 5 === 0 ? 1 : 0;
            playCoinChink();
            setCoins((c) => c - cost + cashback);
            setMerchantBuyCount(nextBuyCount);
            setOwnedGearIds((prev) => [...prev, gearId]);
            setEquippedGear((prev) => ({ ...prev, [item.slot]: gearId }));

            let bonusClueName: string | null = null;
            if (bondSummary.hasEconomyT3 && Math.random() < 0.2) {
              const pool = CLUES.filter((c) => !collectedClues.has(c.id));
              if (pool.length > 0) {
                const picked = pool[Math.floor(Math.random() * pool.length)];
                bonusClueName = picked.name;
                grantClues([picked.id]);
              }
            }
            const extras = [
              cashback > 0 ? 'T1返现+1金' : '',
              bonusClueName ? `T3免费赠「${bonusClueName}」` : '',
            ].filter(Boolean);
            showNotice(
              `已购入并装备：《${item.name}》${extras.length ? `（${extras.join(' · ')}）` : ''}`
            );
          }}
          onGamble={(bet) => {
            if (!bondSummary.hasEconomyT4) return;
            if (coins < bet) {
              playErrorTone();
              showNotice('金币不足，无法下注');
              return;
            }
            const won = Math.random() < 0.3;
            const delta = won ? bet : -bet;
            setCoins((c) => c + delta);
            setGambleHistory((prev) => [
              {
                id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                bet,
                won,
                delta,
              },
              ...prev.slice(0, 11),
            ]);
            if (won) {
              playCoinChink();
              showNotice(`暗市骰盅大胜！返还 ${bet * 2} 金币（净赚 +${bet}）`);
            } else {
              playErrorTone();
              showNotice(`暗市骰盅落空，损失 ${bet} 金币`);
            }
          }}
          onInvest={(bizId) => {
            if (!bondSummary.hasEconomyT5 || investments[bizId]) return;
            const def = INVESTMENT_MAP[bizId];
            if (coins < def.cost) {
              playErrorTone();
              showNotice('金币不足，无法入股');
              return;
            }
            playCoinChink();
            setCoins((c) => c - def.cost);
            setInvestments((prev) => ({ ...prev, [bizId]: true }));
            showNotice(`已入股「${def.name}」（耗资 ${def.cost} 金币），每周期将自动结算分红或亏损`);
          }}
          onSettleInvestmentCycle={() => settleInvestmentCycle('手动周期结算')}
          onOpenTruthWeb={() => setActiveWindow('canvas')}
          onClose={() => setActiveWindow(null)}
        />
      )}

      {activeWindow === 'saves' && (
        <SaveLoadModal
          slots={saveSlots}
          canSaveCurrent={started && !sealedEnding}
          onSaveToSlot={(slotId: SaveSlotId) => {
            playStampVerify('core');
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
            playDistrictGate();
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

      {activeWindow === 'audio-settings' && (
        <AudioSettingsModal
          settings={audioSettings}
          onChange={handleUpdateAudioSettings}
          onReset={handleResetAudioSettings}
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

      {/* Non-blocking contextual first-time tips for Dossier / Truth Web / Tactical Combat */}
      {activeContextTip && (
        <ContextTutorialHintBanner
          contextKey={activeContextTip}
          onDismiss={() => dismissContextBanner(activeContextTip)}
          onOpenFullGuide={(tab) => {
            dismissContextBanner(activeContextTip);
            openTutorialGuide(tab);
          }}
        />
      )}

      {/* Full 4-Tab 1940s Printmaking Act 1 Field Manual Modal */}
      <TutorialGuideModal
        open={tutorialGuideOpen}
        activeTab={tutorialGuideTab}
        autoContextTips={tutorialState.autoContextTips}
        onChangeTab={(tab) => {
          playClick(500);
          setTutorialGuideTab(tab);
          if (tab === 'combat') {
            updateTutorialState((prev) =>
              prev.learnedCombat ? prev : { ...prev, learnedCombat: true }
            );
          }
        }}
        onToggleAutoContextTips={() => {
          playClick(460);
          updateTutorialState((prev) => ({
            ...prev,
            autoContextTips: !prev.autoContextTips,
          }));
        }}
        onResetTutorial={() => {
          playClick(520);
          setTutorialState({
            ...DEFAULT_TUTORIAL_STATE,
            seenContexts: {},
          });
          showNotice('已重置第一幕新手引导与界面提示');
        }}
        onClose={() => {
          playClick(460);
          setTutorialGuideOpen(false);
        }}
      />
    </div>
  );
}
