import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  BRANCH_QUESTS,
  CRPG_MAPS,
  DIALOGUE_NODES,
  DOSSIERS,
  DOSSIER_MAP,
  MAP_ORDER,
  type DialogueChoice,
  type DialogueNode,
  type MapEntityDef,
  type MapId,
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
import { MainMenuScreen } from './components/MainMenuScreen';
import { PrologueSlideshow } from './components/PrologueSlideshow';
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
  DISTRICT_ORIGINS,
  DISTRICT_SIZES,
  LEGACY_CITY_CORE_ORIGINS_V1,
  LEGACY_CITY_CORE_SIZE_V1,
  UNIFIED_GRID_SIZE,
  WORLD_LAYOUT_VERSION,
  computeUnifiedWalkable,
  localToWorldGrid,
  type CityTramStation,
  type CorridorGate,
} from './engine/districtMaps';
import { findNearestWalkable } from './engine/pathfinding';
import {
  applyBrewDrink,
  applyDistraction,
  applyEscape,
  applyFlashlightStrike,
  applyGuard,
  applyOfferDrink,
  applyPersuasion,
  applyPlayerMove,
  applySabotageFloor,
  applySelectTarget,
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
import { computeTruthGuidance, getTruthCompletionHandoff } from './engine/truthGuidance';
import {
  applyWorldSabotage,
  consumeCombatEntryBuffs,
  createInitialChaosState,
  dismantleCommandNode,
  getEliteCommandChain,
  hydrateChaosState,
  markConflictObserved,
  runSocialInstigation,
  upsertFloorTile,
  type ChaosFloorKind,
  type ChaosWorldState,
  type CommandNodeDef,
  type EliteCommandChainDef,
  type QteTier,
  type SabotagePropSpec,
  type SocialConflictDef,
} from './engine/chaosSystem';
import { SabotageQteModal } from './components/SabotageQteModal';
import {
  GEAR_MAP,
  INITIAL_EQUIPPED_GEAR,
  INITIAL_OWNED_GEAR_IDS,
  computeActiveGearTags,
  deleteSaveSlot,
  getLatestSaveSnapshot,
  readAllSaveSlots,
  writeSaveSlot,
  type EquippedGearMap,
  type GearSlotId,
  type SaveSlotId,
  type SavedCrpgSnapshot,
} from './engine/rpgSystems';
import {
  buildWorldEchoes,
  evaluateNpcAttitude,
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
import { CluePuzzleModal } from './components/CluePuzzleModal';
import { CLUE_PUZZLE_MAP, PUZZLE_BY_ENTITY_ID } from './data/cluePuzzles';
import {
  BondPrivilegesModal,
  type BondPrivilegeTab,
} from './components/BondPrivilegesModal';
import {
  SkillArchiveModal,
  type PosterNodeSelection,
} from './components/SkillArchiveModal';
import {
  buildEffectiveBondSummary,
  claimNewlyReachedTiers,
  computeSkillPointTotals,
  createDefaultSkillArchiveState,
  isChaosSkillUnlocked,
  isCombatSkillUnlocked,
  normalizeSkillArchiveState,
  tryUnlockChaosSkill,
  tryUnlockCombatSkill,
  tryUnlockFactionPrivilege,
  type ChaosSkillId,
  type CombatSkillId,
  type SkillArchiveState,
} from './data/skillArchive';
import {
  DOUBT_FOURTH_MAN_DOSSIER,
  DOUBT_NAMELESS_AGENTS,
  DOUBT_RANDOM_BUFFS,
  EMPTY_DEBUG_TIER_OVERRIDES,
  INNOVATION_DEVICES,
  INNOVATION_GEAR_MODS,
  INNOVATION_RND_PROJECTS,
  INNOVATION_RULE_MUTATIONS,
  INVESTMENT_MAP,
  ORDER_DECREES,
  ORDER_DISPATCH_RESOURCES,
  ORDER_SPECIAL_NPCS,
  createDefaultExtendedBondState,
  evaluateTruthBonds,
  getClueFactionScores,
  rollInvestmentDividend,
  type BondTierIndex,
  type DebugTierOverride,
  type DebugTierOverrideMap,
  type ExtendedBondState,
  type GearModId,
  type RuleMutationId,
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
  playCommandBreak,
  playCrowdMurmur,
  playMutedWhistle,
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
  | 'clue-puzzle'
  | 'config-studio'
  | 'audio-settings'
  | 'bond-privileges'
  | 'skill-archive';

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
  extendedBond: ExtendedBondState;
  skillArchive: SkillArchiveState;
  skillArchiveNeedsMigration: boolean;
}

function readPersistedBondEconomy(): PersistedBondEconomy {
  const defaults = createDefaultExtendedBondState();
  const defaultSkillArchive = createDefaultSkillArchiveState();
  try {
    const raw = window.localStorage.getItem(BOND_ECONOMY_STORAGE_KEY);
    if (!raw) {
      return {
        debugTierOverrides: { ...EMPTY_DEBUG_TIER_OVERRIDES },
        merchantBuyCount: 0,
        investments: { bar: false, store: false },
        gambleHistory: [],
        investmentLogs: [],
        extendedBond: defaults,
        skillArchive: defaultSkillArchive,
        skillArchiveNeedsMigration: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedBondEconomy>;
    const ext = parsed.extendedBond ?? ({} as Partial<ExtendedBondState>);
    const normalizedSkill = normalizeSkillArchiveState(parsed.skillArchive);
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
      extendedBond: {
        ...defaults,
        ...ext,
        factionPoints: {
          ...defaults.factionPoints,
          ...(ext.factionPoints ?? {}),
        },
        usedGearIds: Array.isArray(ext.usedGearIds) ? ext.usedGearIds : [],
        gearMods: ext.gearMods && typeof ext.gearMods === 'object' ? ext.gearMods : {},
        learnedDeviceIds: Array.isArray(ext.learnedDeviceIds) ? ext.learnedDeviceIds : [],
        rndProgress: ext.rndProgress && typeof ext.rndProgress === 'object' ? ext.rndProgress : {},
        rndCompletedIds: Array.isArray(ext.rndCompletedIds) ? ext.rndCompletedIds : [],
        orderNpcAcceptedTasks: Array.isArray(ext.orderNpcAcceptedTasks) ? ext.orderNpcAcceptedTasks : [],
        orderNpcCompletedTasks: Array.isArray(ext.orderNpcCompletedTasks) ? ext.orderNpcCompletedTasks : [],
        orderDispatchedLog: Array.isArray(ext.orderDispatchedLog) ? ext.orderDispatchedLog.slice(0, 12) : [],
        executedDecreeIds: Array.isArray(ext.executedDecreeIds) ? ext.executedDecreeIds : [],
        abandonedQuestKeys: Array.isArray(ext.abandonedQuestKeys) ? ext.abandonedQuestKeys : [],
      },
      skillArchive: normalizedSkill.state,
      skillArchiveNeedsMigration: normalizedSkill.needsLegacyMigration,
    };
  } catch {
    return {
      debugTierOverrides: { ...EMPTY_DEBUG_TIER_OVERRIDES },
      merchantBuyCount: 0,
      investments: { bar: false, store: false },
      gambleHistory: [],
      investmentLogs: [],
      extendedBond: defaults,
      skillArchive: defaultSkillArchive,
      skillArchiveNeedsMigration: false,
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
  const [items, setItems] = useState<string[]>(['雾钟档案簿']);
  const [ownedGearIds, setOwnedGearIds] = useState<string[]>(() => [...INITIAL_OWNED_GEAR_IDS]);
  const [equippedGear, setEquippedGear] = useState<EquippedGearMap>(() => ({
    ...INITIAL_EQUIPPED_GEAR,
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

  // Dialogue session state (transcript scoped cleanly to active conversation)
  const [chronicle, setChronicle] = useState<ChronicleEntry[]>([]);
  const [conversationEntries, setConversationEntries] = useState<ChronicleEntry[]>([]);
  const [activeDialogueId, setActiveDialogueId] = useState<string | null>(null);
  const [activeEntityId, setActiveEntityId] = useState<string | null>(null);
  const activeDialogueRef = useRef<string | null>(null);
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
  // Unified 3-pillar Chaos gameplay state (Social / Physical / Power)
  const [chaosState, setChaosState] = useState<ChaosWorldState>(() => createInitialChaosState());
  const [pendingQte, setPendingQte] = useState<
    | { mode: 'world'; spec: SabotagePropSpec }
    | { mode: 'combat'; target: { x: number; y: number }; floorKind: ChaosFloorKind }
    | null
  >(null);
  const effectiveResolvedPoliceIds = useMemo(() => {
    const merged = new Set(resolvedPoliceIds);
    for (const id of chaosState.defectedOfficerIds) merged.add(id);
    return merged;
  }, [resolvedPoliceIds, chaosState.defectedOfficerIds]);

  // Overlays, save slots, audio & notifications
  const [activeWindow, setActiveWindow] = useState<ActiveWindow>(null);
  const [inspectDossierId, setInspectDossierId] = useState<string | null>(null);
  const [solvedPuzzleIds, setSolvedPuzzleIds] = useState<Set<string>>(() => new Set());
  const [activePuzzleId, setActivePuzzleId] = useState<string | null>(null);
  const pendingHarborUnlockRef = useRef(false);
  const [noticeText, setNoticeText] = useState('');
  const [acquisitionAlerts, setAcquisitionAlerts] = useState<AcquisitionAlertItem[]>([]);
  const [sealedEnding, setSealedEnding] = useState<SynthesizedEnding | null>(null);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [prologueSource, setPrologueSource] = useState<'new_game' | 'replay'>('new_game');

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
  const [extendedBond, setExtendedBond] = useState<ExtendedBondState>(
    bondEconomyInit.extendedBond
  );
  const [skillArchive, setSkillArchive] = useState<SkillArchiveState>(
    bondEconomyInit.skillArchive
  );
  const [skillArchiveFocus, setSkillArchiveFocus] = useState<PosterNodeSelection | null>(null);
  const pendingLegacySkillMigrationRef = useRef<boolean>(bondEconomyInit.skillArchiveNeedsMigration);
  const [bondPrivilegeTab, setBondPrivilegeTab] = useState<BondPrivilegeTab>('innovation');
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
        extendedBond,
        skillArchive,
        skillArchiveNeedsMigration: false,
      };
      window.localStorage.setItem(BOND_ECONOMY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [debugTierOverrides, merchantBuyCount, investments, gambleHistory, investmentLogs, extendedBond, skillArchive]);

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

  // Automatic 1940s noir BGM context switching based on Title / Prologue / Combat / Truth Board / District / Ending
  useEffect(() => {
    if (prologueOpen) return;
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
  }, [prologueOpen, started, sealedEnding, combatState, activeWindow, currentMap]);

  const realBondSummary = useMemo(
    () => evaluateTruthBonds(truthDrafts, unlockedTruths, {}),
    [truthDrafts, unlockedTruths]
  );

  const rawBondSummary = useMemo(
    () => evaluateTruthBonds(truthDrafts, unlockedTruths, debugTierOverrides),
    [truthDrafts, unlockedTruths, debugTierOverrides]
  );

  const bondSummary = useMemo(
    () => buildEffectiveBondSummary(rawBondSummary, skillArchive),
    [rawBondSummary, skillArchive]
  );

  const skillPointTotals = useMemo(
    () => computeSkillPointTotals(skillArchive),
    [skillArchive]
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

  const activeGearTags = useMemo(
    () => computeActiveGearTags(equippedGear),
    [equippedGear]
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
    const made = entries.map(makeEntry);
    setChronicle((prev) => [...prev.slice(-48), ...made]);
    if (activeDialogueRef.current) {
      setConversationEntries((prev) => [...prev.slice(-48), ...made]);
    }
  }, []);

  const closeDialogue = useCallback(() => {
    activeDialogueRef.current = null;
    setActiveDialogueId(null);
    setActiveEntityId(null);
    setConversationEntries([]);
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
        showNotice(`第 ${res.day} 夜 ${res.nextPhase.label} · ${res.nextPhase.dispatch}`);
        if (bondSummary.hasEconomyT5 && (investments.bar || investments.store)) {
          settleInvestmentCycle(`第 ${res.day} 夜 ${res.nextPhase.label}`);
        }
      }
    },
    [day, minutes, unlockedMaps, appendChronicle, showNotice, bondSummary.hasEconomyT5, investments, settleInvestmentCycle]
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
    showNotice('已恢复默认音频与环境声景混音设置');
  }, [minutes, started, showNotice]);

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
      attemptedRedChecks,
      failedRedChecks,
      worldScars,
      timePhase,
    }),
    [
      verifiedTargetIds,
      consistentLinkCount,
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
              setActiveWindow('canvas');
            },
            durationMs: 4600,
          });
          if (
            bondSummary.hasInnovationT5 &&
            extendedBond.activeRuleMutation === 'auto_clue_link'
          ) {
            const firstNew = added[0];
            const newScores = getClueFactionScores(firstNew.id);
            const sharedFaction = (Object.keys(newScores) as FactionId[]).find(
              (f) => (newScores[f] ?? 0) > 0
            );
            if (sharedFaction) {
              const linked = [...next]
                .filter((cid) => cid !== firstNew.id)
                .map((cid) => CLUE_MAP[cid])
                .find((c) => c && (getClueFactionScores(c.id)[sharedFaction] ?? 0) > 0);
              if (linked) {
                showNotice(`创新T5 自动关联：「${firstNew.name}」与已获线索「${linked.name}」同属隐秘脉络`);
              }
            }
          }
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
    [pushAcquisitionAlert, appendChronicle, bondSummary.hasInnovationT5, extendedBond.activeRuleMutation, showNotice]
  );

  const completeBranchQuestKey = useCallback(
    (key: string) => {
      if (completedBranchKeys.has(key)) return;
      const quest = BRANCH_QUESTS.find((q) => q.completeByKey === key && verifiedTargetIds.has(q.triggerTargetId));
      setCompletedBranchKeys((prev) => new Set(prev).add(key));
      if (quest) {
        playStampVerify();
        setCoins((c) => c + quest.rewardCoins);
        if (quest.rewardClueId !== undefined) {
          grantClues([quest.rewardClueId], true);
        }
        showNotice(`分歧任务完成：《${quest.title}》（+${quest.rewardCoins} 金币）`);
        appendChronicle({
          kind: 'branch',
          text: `分歧后续任务完成：《${quest.title}》`,
          detail: `获得 +${quest.rewardCoins} 金币。你锁定的真相分歧正在改写雾钟镇的调查走向。`,
        });
      }
    },
    [completedBranchKeys, verifiedTargetIds, grantClues, showNotice, appendChronicle]
  );

  // Seamless on-foot crossing into one of the 4 historic core areas (outer city never triggers this)
  const handleDistrictZoneChange = useCallback(
    (nextMap: MapId) => {
      if (nextMap === 'harbor' && !unlockedMaps.has('harbor')) return;
      if (nextMap === 'cellar' && !unlockedMaps.has('cellar') && !unlockedTruths.has('TRUTH_0')) return;
      if (nextMap === 'park' && !unlockedMaps.has('park') && !unlockedTruths.has('TRUTH_1')) return;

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
    [advanceTime, showNotice, appendChronicle, unlockTruth, unlockedMaps, unlockedTruths]
  );

  const handleTramTravel = useCallback(
    (station: CityTramStation, travelMinutes: number) => {
      playFogbellChime();
      advanceTime(travelMinutes);
      setPlayerPos({ x: station.dropOff.x, y: station.dropOff.y });
      setTeleportNonce((n) => n + 1);
      closeDialogue();
      showNotice(`已乘电车抵达 · ${station.name}（耗时 ${travelMinutes} 分钟）`);
    },
    [advanceTime, closeDialogue, showNotice]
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
      closeDialogue();

      const mDef = CRPG_MAPS[target];
      appendChronicle({
        kind: 'narration',
        speaker: `抵达 · ${mDef.name}`,
        text: mDef.atmosphere,
      });
      showNotice(`抵达 · ${mDef.name}`);

      if (target === 'cellar') unlockTruth(1);
      if (target === 'park') unlockTruth(2);
      if (target === 'harbor') unlockTruth(3);

      // Doubt T1: roll random buff on traveling to a new district node
      if (bondSummary.hasDoubtT1) {
        const picked = DOUBT_RANDOM_BUFFS[Math.floor(Math.random() * DOUBT_RANDOM_BUFFS.length)];
        setExtendedBond((prev) => ({ ...prev, activeDoubtBuff: picked }));
        if (picked.id === 'stray_windfall') {
          setCoins((c) => c + 2);
        }
        showNotice(`质疑T1 节点异变：获得「${picked.name}」— ${picked.effect}`);
      }
    },
    [unlockedMaps, unlockedTruths, advanceTime, closeDialogue, appendChronicle, showNotice, unlockTruth, bondSummary.hasDoubtT1]
  );

  const buildCurrentSnapshot = useCallback(
    (): SavedCrpgSnapshot => ({
      version: 4,
      worldLayoutVersion: WORLD_LAYOUT_VERSION,
      savedAt: Date.now(),
      currentMap,
      unlockedMaps: [...unlockedMaps],
      playerPos,
      day,
      minutes,
      coins,
      items,
      ownedGearIds,
      equippedGear,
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
      solvedPuzzleIds: [...solvedPuzzleIds],
      chaosState,
    }),
    [
      currentMap,
      unlockedMaps,
      playerPos,
      day,
      minutes,
      coins,
      items,
      ownedGearIds,
      equippedGear,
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
      solvedPuzzleIds,
      chaosState,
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
        if (addedLogs.some((entry) => entry.speaker === '哨音哑火')) {
          playMutedWhistle();
        }
        if (addedLogs.some((entry) => entry.speaker === '哨兵倒戈')) {
          playCrowdMurmur();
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
      const nextUnlockedMaps = new Set(snap.unlockedMaps || ['yard']);
      const nextUnlockedTruths = new Set(snap.unlockedTruths || []);
      const savedPos = snap.playerPos;
      const fallbackWorldPos = localToWorldGrid(
        snap.currentMap,
        DISTRICT_BLUEPRINTS[snap.currentMap].spawn
      );
      let validGridPos = fallbackWorldPos;
      const isV4CitySave = (snap.version ?? 0) >= 4;
      const needsLayoutMigration = (snap.worldLayoutVersion ?? 1) < WORLD_LAYOUT_VERSION;
      const mapLegacyV1Point = (pt: { x: number; y: number }): { x: number; y: number } => {
        for (const id of ['yard', 'cellar', 'park', 'harbor'] as MapId[]) {
          const oldO = LEGACY_CITY_CORE_ORIGINS_V1[id];
          if (
            pt.x >= oldO.x &&
            pt.x <= oldO.x + LEGACY_CITY_CORE_SIZE_V1 - 1 &&
            pt.y >= oldO.y &&
            pt.y <= oldO.y + LEGACY_CITY_CORE_SIZE_V1 - 1
          ) {
            const lx = pt.x - oldO.x;
            const ly = pt.y - oldO.y;
            const newO = DISTRICT_ORIGINS[id];
            const newSz = DISTRICT_SIZES[id];
            return {
              x: Math.round(newO.x + (lx / (LEGACY_CITY_CORE_SIZE_V1 - 1)) * (newSz.w - 1)),
              y: Math.round(newO.y + (ly / (LEGACY_CITY_CORE_SIZE_V1 - 1)) * (newSz.h - 1)),
            };
          }
        }
        return pt;
      };
      let migratedFromLegacy = false;
      if (
        isV4CitySave &&
        savedPos &&
        savedPos.x >= 0 &&
        savedPos.x < UNIFIED_GRID_SIZE &&
        savedPos.y >= 0 &&
        savedPos.y < UNIFIED_GRID_SIZE
      ) {
        validGridPos = needsLayoutMigration ? mapLegacyV1Point(savedPos) : savedPos;
        if (needsLayoutMigration) {
          migratedFromLegacy = true;
          const walkable = computeUnifiedWalkable(nextUnlockedMaps, nextUnlockedTruths);
          validGridPos =
            findNearestWalkable(walkable, validGridPos, validGridPos, 10) ?? fallbackWorldPos;
        }
      }
      const hydratedChaos = hydrateChaosState(snap.chaosState);
      const nextChaos = needsLayoutMigration
        ? {
            ...hydratedChaos,
            floorTiles: hydratedChaos.floorTiles.map((tile) => {
              const mapped = mapLegacyV1Point({ x: tile.gx, y: tile.gy });
              return mapped.x === tile.gx && mapped.y === tile.gy
                ? tile
                : { ...tile, gx: mapped.x, gy: mapped.y };
            }),
          }
        : hydratedChaos;
      setPlayerPos(validGridPos);
      setTeleportNonce((n) => n + 1);
      setDay(snap.day ?? 1);
      setMinutes(snap.minutes ?? 1140);
      setCoins(snap.coins ?? 8);
      setItems(snap.items || ['雾钟档案簿']);
      setOwnedGearIds(snap.ownedGearIds || [...INITIAL_OWNED_GEAR_IDS]);
      setEquippedGear(snap.equippedGear || { ...INITIAL_EQUIPPED_GEAR });
      setCollectedClues(new Set(snap.collectedClues || []));
      setCollectedDossiers(new Set(snap.collectedDossiers || []));
      setExtractedPassages(new Set(snap.extractedPassages || []));
      setUnlockedTruths(nextUnlockedTruths);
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
      setSolvedPuzzleIds(new Set(snap.solvedPuzzleIds || []));
      setChaosState(nextChaos);
      setPendingQte(null);
      setActivePuzzleId(null);
      pendingHarborUnlockRef.current = false;
      setCombatState(null);
      setChronicle(snap.chronicle || []);
      closeDialogue();
      setStarted(true);
      setAmbienceEnabled(true, getTimePhase(snap.minutes ?? 1140).rainIntensity);
      showNotice(migratedFromLegacy ? `${label}（已平滑迁入扩容后新街区坐标）` : label);
    },
    [closeDialogue, showNotice]
  );

  const startNewGame = () => {
    playClick(600);
    setAmbienceEnabled(true, getTimePhase(1140).rainIntensity);
    setStarted(false);
    setSealedEnding(null);
    setActiveWindow(null);
    setCurrentMap('yard');
    setUnlockedMaps(new Set(['yard']));
    const spawnPos = localToWorldGrid('yard', DISTRICT_BLUEPRINTS.yard.spawn);
    initialSpawnRef.current = spawnPos;
    setPlayerPos(spawnPos);
    setTeleportNonce((n) => n + 1);
    setTutorialState((prev) => ({
      ...DEFAULT_TUTORIAL_STATE,
      autoContextTips: prev.autoContextTips,
      seenContexts: {},
    }));
    setDay(1);
    setMinutes(1140);
    setCoins(8);
    setItems(['雾钟档案簿']);
    setOwnedGearIds([...INITIAL_OWNED_GEAR_IDS]);
    setEquippedGear({ ...INITIAL_EQUIPPED_GEAR });
    setCollectedClues(new Set());
    setCollectedDossiers(new Set());
    setExtractedPassages(new Set());
    setUnlockedTruths(new Set());
    setResolvedPoliceIds(new Set());
    setSolvedPuzzleIds(new Set());
    setChaosState(createInitialChaosState());
    setPendingQte(null);
    setActivePuzzleId(null);
    pendingHarborUnlockRef.current = false;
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
    setSkillArchive(createDefaultSkillArchiveState());
    pendingLegacySkillMigrationRef.current = false;
    closeDialogue();
    setChronicle([
      makeEntry({
        kind: 'narration',
        speaker: '序幕 · 雾钟镇夜行',
        text: '细雨打湿了北巷的石板路。你刚准备骑车前往无名者地库，却发现脚踏车蹊跷地歪倒在路沿，公用电话亭正响个不停。',
      }),
    ]);
    setPrologueSource('new_game');
    setPrologueOpen(true);
  };

  const handlePrologueComplete = useCallback(() => {
    setPrologueOpen(false);
    if (prologueSource === 'new_game') {
      setStarted(true);
      setAmbienceEnabled(true, getTimePhase(1140).rainIntensity);
      showNotice('细雨笼罩北巷，请先走近检查路沿「损毁的脚踏车」展开调查');
    }
  }, [prologueSource, showNotice]);

  const resumeSavedGame = () => {
    const latest = getLatestSaveSnapshot();
    if (!latest) {
      startNewGame();
      return;
    }
    applySnapshot(latest.snapshot, '已恢复最近一次雾钟档案进度');
  };

  // Enter a dialogue node inside the bottom-center CRPG dialogue box
  const enterDialogueNode = useCallback(
    (nodeId: string, approachEntityId?: string, resetConversation = false) => {
      const node: DialogueNode | undefined = DIALOGUE_NODES[nodeId];
      if (!node) return;
      activeDialogueRef.current = nodeId;
      setActiveDialogueId(nodeId);
      if (resetConversation) {
        setConversationEntries([]);
      }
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
      const linkedPuzzle = PUZZLE_BY_ENTITY_ID[entity.id];
      if (!linkedPuzzle || solvedPuzzleIds.has(linkedPuzzle.id)) {
        setInteractedEntities((prev) => new Set(prev).add(entity.id));
      }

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
        enterDialogueNode(entity.dialogueId, entity.kind === 'npc' ? entity.id : undefined, true);
      }
    },
    [travelToMap, collectedDossiers, showNotice, appendChronicle, enterDialogueNode, solvedPuzzleIds]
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
      appendChronicle({
        kind: 'player',
        text: choice.label,
      });

      if (choice.grantCoins) {
        setCoins((c) => c + choice.grantCoins!);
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
        const diff = effectiveDifficulty ?? Math.max(4, Math.min(11, choice.check.difficulty - 2));
        const total = d1 + d2;
        const passed = total >= diff;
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
            setFailedWhiteChecks((prev) => ({ ...prev, [choice.id]: 1 }));
          }
        }

        if (passed) {
          playStampVerify();
        } else {
          playErrorTone();
        }

        appendChronicle({
          kind: 'roll',
          text: `${kindLabel}${skillTag} 2d6 [${d1}+${d2}] = ${total} / 难度 ${diff}`,
          detail: passed
            ? '检定成功'
            : choice.check.kind === 'red'
            ? '红检定失败（不可逆）'
            : '白检定失败（可重试）',
        });

        enterDialogueNode(passed ? choice.check.successNodeId : choice.check.failNodeId);
        return;
      }

      if (choice.openModal === 'canvas') {
        closeDialogue();
        setActiveWindow('canvas');
        return;
      }

      if (choice.openPuzzleId && CLUE_PUZZLE_MAP[choice.openPuzzleId]) {
        closeDialogue();
        setActivePuzzleId(choice.openPuzzleId);
        setActiveWindow('clue-puzzle');
        return;
      }

      if (choice.openModal === 'sewer-puzzle') {
        closeDialogue();
        setActiveWindow('sewer-puzzle');
        return;
      }

      if (choice.openModal === 'clue-shop') {
        closeDialogue();
        setActiveWindow('clue-shop');
        return;
      }

      if (choice.nextNodeId) {
        enterDialogueNode(choice.nextNodeId);
        return;
      }

      if (choice.endConversation) {
        closeDialogue();
      }
    },
    [
      coins,
      grantClues,
      unlockTruth,
      completeBranchQuestKey,
      showNotice,
      appendChronicle,
      enterDialogueNode,
      closeDialogue,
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
        rewardText = `奖励：+${coinReward} 金币`;
      }

      const handoff = getTruthCompletionHandoff(truthId);
      const branchQuest = BRANCH_QUESTS.find((q) => q.triggerTargetId === target.id);
      if (branchQuest) {
        pushAcquisitionAlert({
          kind: 'truth_verified',
          eyebrow: `${nodeDef.caseCode} 火漆核验通过 · ${handoff ? handoff.nextLabel : '触发分歧任务'}`,
          title: `${nodeDef.title} → ${target.label}`,
          detail: handoff
            ? `${handoff.detail}（同步解锁支线《${branchQuest.title}》）`
            : `已锁定分支任务《${branchQuest.title}》：${branchQuest.objective}`,
          rewardText: rewardText || undefined,
          durationMs: 6800,
        });
        appendChronicle({
          kind: 'branch',
          text: `真相自动核验（${nodeDef.caseCode} → ${target.label}）`,
          detail: handoff
            ? `${handoff.detail} 触发支线《${branchQuest.title}》：${branchQuest.objective}。`
            : `触发专属后续任务《${branchQuest.title}》：${branchQuest.objective}。`,
        });
      } else {
        pushAcquisitionAlert({
          kind: 'truth_verified',
          eyebrow: `${nodeDef.caseCode} · ${handoff ? handoff.nextLabel : nodeDef.kind === 'extended' ? '延申新真相' : nodeDef.kind === 'sub' ? '子真相附卷' : '核心案卷'}核验通过`,
          title: `${nodeDef.title} → ${target.label}`,
          detail: handoff
            ? handoff.detail
            : nodeDef.kind === 'core'
            ? '可在第 3 条「补充交叉线索」槽尝试派生子真相或延申新真相。'
            : '结论已牢牢钉入雾钟档案壁板。',
          rewardText: rewardText || undefined,
          durationMs: 6200,
        });
        if (handoff) {
          appendChronicle({
            kind: 'branch',
            text: `${nodeDef.caseCode} 核验完成 → ${handoff.nextLabel}`,
            detail: handoff.detail,
          });
        }
      }
    },
    [rewardedTruths, pushAcquisitionAlert, appendChronicle]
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

  // Escape closes active modal or dialogue box; CRPG hotkeys M/D/C/J/B/N
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (prologueOpen) return;
        if (tutorialGuideOpen) {
          setTutorialGuideOpen(false);
        } else if (activeWindow) {
          setActiveWindow(null);
        } else if (activeDialogueId) {
          closeDialogue();
        }
        return;
      }

      if (!started || sealedEnding || prologueOpen || activeWindow === 'config-studio') return;

      const key = e.key.toLowerCase();
      const windowShortcuts: Record<string, ActiveWindow> = {
        m: 'canvas',
        d: 'dossiers',
        c: 'character',
        k: 'skill-archive',
        j: 'tasks',
        n: 'dictionary',
      };

      if (windowShortcuts[key]) {
        e.preventDefault();
        playClick(560);
        const target = windowShortcuts[key];
        setActiveWindow((prev) => (prev === target ? null : target));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prologueOpen, tutorialGuideOpen, activeWindow, activeDialogueId, closeDialogue, started, sealedEnding]);

  // Grant +1 universal Archive Skill Point for each REAL faction T1-T5 reached for the first time
  useEffect(() => {
    const { nextState, newlyClaimed } = claimNewlyReachedTiers(skillArchive, realBondSummary);
    const isLegacy = pendingLegacySkillMigrationRef.current;

    if (newlyClaimed.length > 0) {
      pendingLegacySkillMigrationRef.current = false;
      setSkillArchive(nextState);
      if (isLegacy) {
        showNotice(`已按当前阵营 T 级自动补发 ${newlyClaimed.length} 点档案技艺点，可按 [K] 分配`);
      } else {
        const labels = newlyClaimed.map((c) => `${c.factionName} T${c.tier}`).join(' · ');
        playStampVerify('sub');
        pushAcquisitionAlert({
          kind: 'truth_verified',
          eyebrow: '技艺点到账',
          title: `${labels} · 获得 +${newlyClaimed.length} 档案技艺点`,
          detail: '前往「技艺档案 [K]」可永久解锁战斗招式或已达标的经济特权。',
          rewardText: `+${newlyClaimed.length} 技艺点`,
          actionLabel: '打开技艺档案',
          onAction: () => {
            setSkillArchiveFocus(null);
            setActiveWindow('skill-archive');
          },
          durationMs: 5200,
        });
        appendChronicle({
          kind: 'reward',
          speaker: '技艺档案',
          text: `晋升 ${labels}，获赠 +${newlyClaimed.length} 通用档案技艺点（落印后永久锁定）。`,
        });
      }
    } else if (isLegacy) {
      pendingLegacySkillMigrationRef.current = false;
      setSkillArchive((prev) => ({ ...prev, migratedLegacy: true }));
    }
  }, [realBondSummary, skillArchive, pushAcquisitionAlert, appendChronicle, showNotice]);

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
        setActiveWindow('dossiers');
      } else if (stepId === 'open_canvas') {
        playClick(620);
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
  const truthGuidance = useMemo(
    () => computeTruthGuidance(unlockedTruths, truthDrafts),
    [unlockedTruths, truthDrafts]
  );
  const activeQuestMaps = useMemo(
    () => {
      const s = new Set<MapId>(
        activeBranchQuests
          .filter((q) => !completedBranchKeys.has(q.completeByKey))
          .map((q) => q.targetMap)
      );
      if (truthGuidance.stage !== 'seal_ready') {
        s.add(truthGuidance.targetMap);
      }
      return s;
    },
    [activeBranchQuests, completedBranchKeys, truthGuidance]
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
        onTramTravel={handleTramTravel}
        onLockedGateInteract={handleLockedGateInteract}
        onInteractEntity={handleInteractEntity}
        onWaitNextPhase={handleWaitNextPhase}
        onOpenWorldMap={() => {
          playClick(540);
          closeDialogue();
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
        resolvedPoliceIds={effectiveResolvedPoliceIds}
        combatState={combatState}
        chaosFloorTiles={chaosState.floorTiles}
        onEncounterPolice={(officer: PatrolOfficerDef, pPos, oPos) => {
          if (combatState || activeWindow || sealedEnding) return;
          playPoliceWhistle();
          playCombatStartStinger(officer.tier === 'elite');
          closeDialogue();
          const walkable = computeUnifiedWalkable(unlockedMaps, unlockedTruths);
          const created = createCombatState(officer, pPos, oPos, chaosState, walkable);
          setCombatState(created);
          setChaosState((prev) => consumeCombatEntryBuffs(prev));
          showNotice(
            officer.tier === 'elite'
              ? `【精英警戒】遭遇${officer.rank}「${officer.name}」${created.enemies.length}人精英小队！进入高危战旗对峙`
              : `遭遇「${officer.name}」${created.enemies.length}人巡逻小队！进入原地战旗回合制对峙`
          );
        }}
        onCombatTileClick={(tile) => {
          if (!combatState || combatState.phase !== 'player' || combatState.player.ap <= 0) return;
          const clickedEnemy = combatState.enemies.find(
            (u) => !u.defeated && u.gx === tile.x && u.gy === tile.y
          );
          const walkable = computeUnifiedWalkable(unlockedMaps, unlockedTruths);
          const validTargets = computeTargetTiles(combatState, walkable);
          const isValid = validTargets.some((t) => t.x === tile.x && t.y === tile.y);

          if (clickedEnemy) {
            if (
              isValid &&
              (combatState.actionMode === 'offer_drink' || combatState.actionMode === 'strike')
            ) {
              setCombatState((prev) => {
                if (!prev || prev.phase !== 'player' || prev.player.ap <= 0) return prev;
                const targeted = applySelectTarget(prev, clickedEnemy.id);
                if (targeted.actionMode === 'offer_drink') {
                  if (!isCombatSkillUnlocked(skillArchive, 'brew_drink')) {
                    playErrorTone();
                    showNotice('「调制 / 请喝特饮」尚未解锁，请于战后在技艺档案 [K] 解锁');
                    return prev;
                  }
                  playBrewFizz();
                  return applyOfferDrink(targeted);
                }
                playCombatHit(true);
                playImpactThump(true);
                const next = applyFlashlightStrike(targeted);
                if (next.phase === 'victory') {
                  playCombatVictoryStinger(false);
                }
                return next;
              });
              return;
            }
            if (combatState.actionMode !== 'sabotage' && combatState.actionMode !== 'distraction') {
              playClick(560);
              setCombatState((prev) => (prev ? applySelectTarget(prev, clickedEnemy.id) : prev));
              return;
            }
          }

          if (!isValid) return;

          if (combatState.actionMode === 'sabotage') {
            if (!isCombatSkillUnlocked(skillArchive, 'sabotage')) {
              playErrorTone();
              showNotice('「破坏地形」尚未解锁，请于战后在技艺档案 [K] 解锁');
              return;
            }
            playClick(600);
            setPendingQte({
              mode: 'combat',
              target: tile,
              floorKind: combatState.pendingSabotageKind,
            });
            return;
          }

          setCombatState((prev) => {
            if (!prev || prev.phase !== 'player' || prev.player.ap <= 0) return prev;
            if (prev.actionMode === 'move') {
              playClick(520);
              return applyPlayerMove(prev, tile);
            }
            if (prev.actionMode === 'offer_drink') {
              if (!isCombatSkillUnlocked(skillArchive, 'brew_drink')) {
                playErrorTone();
                return prev;
              }
              playBrewFizz();
              return applyOfferDrink(prev);
            }
            if (prev.actionMode === 'distraction') {
              if (!isCombatSkillUnlocked(skillArchive, 'distraction')) {
                playErrorTone();
                return prev;
              }
              playCoinChink();
              return applyDistraction(prev, tile);
            }
            if (prev.actionMode === 'tripwire') {
              if (!isCombatSkillUnlocked(skillArchive, 'tripwire')) {
                playErrorTone();
                return prev;
              }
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
          Boolean(pendingQte) ||
          tutorialGuideOpen
        }
      />

        {/* In-Place Tactical Combat HUD (leaves live isometric grid clear in center) */}
        {combatState && (
          <TacticalCombatHud
            combat={combatState}
            coins={coins}
            unlockedTruths={[...unlockedTruths]}
            chaosState={chaosState}
            collectedClues={collectedClues}
            collectedDossiers={collectedDossiers}
            unlockedCombatSkills={skillArchive.unlockedCombatSkills}
            hasPowerChaos={isChaosSkillUnlocked(skillArchive, 'power_chaos')}
            onLockedSkillNotify={() => {
              playErrorTone();
            }}
            onSelectEnemy={(enemyId: string) => {
              playClick(560);
              setCombatState((prev) => (prev ? applySelectTarget(prev, enemyId) : prev));
            }}
            onSetActionMode={(mode: CombatActionMode) => {
              if (
                (mode === 'offer_drink' && !isCombatSkillUnlocked(skillArchive, 'brew_drink')) ||
                (mode === 'distraction' && !isCombatSkillUnlocked(skillArchive, 'distraction')) ||
                (mode === 'tripwire' && !isCombatSkillUnlocked(skillArchive, 'tripwire')) ||
                (mode === 'sabotage' && !isCombatSkillUnlocked(skillArchive, 'sabotage'))
              ) {
                playErrorTone();
                return;
              }
              playClick(540);
              setCombatState((prev) =>
                prev ? { ...prev, actionMode: mode, talkOpen: false, brewMenuOpen: false } : prev
              );
            }}
            onSelectSabotageKind={(kind: ChaosFloorKind) => {
              if (!isCombatSkillUnlocked(skillArchive, 'sabotage')) {
                playErrorTone();
                return;
              }
              playClick(560);
              setCombatState((prev) =>
                prev ? { ...prev, pendingSabotageKind: kind } : prev
              );
            }}
            onToggleBrewMenu={() => {
              if (!isCombatSkillUnlocked(skillArchive, 'brew_drink')) {
                playErrorTone();
                return;
              }
              playClick(580);
              setCombatState((prev) =>
                prev ? { ...prev, brewMenuOpen: !prev.brewMenuOpen, talkOpen: false } : prev
              );
            }}
            onBrewDrink={(drink: Exclude<BrewedDrinkType, 'none'>) => {
              if (!isCombatSkillUnlocked(skillArchive, 'brew_drink')) {
                playErrorTone();
                return;
              }
              playBrewFizz();
              setCombatState((prev) => (prev ? applyBrewDrink(prev, drink) : prev));
            }}
            onOfferDrinkImmediate={() => {
              if (!isCombatSkillUnlocked(skillArchive, 'brew_drink')) {
                playErrorTone();
                return;
              }
              playBrewFizz();
              setCombatState((prev) => (prev ? applyOfferDrink(prev) : prev));
            }}
            onDeploySmoke={() => {
              if (!isCombatSkillUnlocked(skillArchive, 'smoke')) {
                playErrorTone();
                return;
              }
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
              if (!isCombatSkillUnlocked(skillArchive, 'talk')) {
                playErrorTone();
                return;
              }
              playPaperRustle();
              setCombatState((prev) =>
                prev ? { ...prev, talkOpen: !prev.talkOpen, brewMenuOpen: false } : prev
              );
            }}
            onPersuade={(opt: PersuasionOption) => {
              if (!isCombatSkillUnlocked(skillArchive, 'talk')) {
                playErrorTone();
                return;
              }
              if (opt.trait === 'power_break' && !isChaosSkillUnlocked(skillArchive, 'power_chaos')) {
                playErrorTone();
                showNotice('需先在技艺档案 [K] 的秩序列点亮「权力混乱 · 指挥链拆解」');
                return;
              }
              playDiceRoll();
              setCombatState((prev) => {
                if (!prev) return prev;
                const { nextState, coinSpent, brokePowerNodeId } = applyPersuasion(
                  prev,
                  opt,
                  coins
                );
                if (brokePowerNodeId) {
                  playCommandBreak();
                  const chain = getEliteCommandChain(prev.officer.id);
                  const node = chain?.nodes.find((n) => n.id === brokePowerNodeId);
                  if (chain && node) {
                    setChaosState((cs) => dismantleCommandNode(cs, chain, node).nextState);
                  }
                } else if (coinSpent > 0) {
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
                    text: `${combatState.resolutionNote}（获得 ${gainedCoins} 铜币）`,
                  }),
                ]);
                showNotice(
                  `${victoryReason === 'persuade' ? '说服放行' : '战术制胜'}：+${gainedCoins} 铜币`
                );
                setPlayerPos({ x: combatState.player.gx, y: combatState.player.gy });
              } else if (victoryReason === 'arrest') {
                if (
                  bondSummary.hasInnovationT5 &&
                  extendedBond.activeRuleMutation === 'medical_revive' &&
                  !extendedBond.medicalReviveUsed
                ) {
                  playFogbellChime();
                  setExtendedBond((prev) => ({ ...prev, medicalReviveUsed: true }));
                  setPlayerPos(combatState.retreatWorldPos);
                  setTeleportNonce((n) => n + 1);
                  appendChronicle({
                    kind: 'reward',
                    speaker: '创新T5 · 医疗复生',
                    text: '「医疗中心复生协议」触发：你免于处罚与损耗，于雾港医疗中心满状态复苏。',
                  });
                  showNotice('创新T5 触发：首次败北免于罚款，已于医疗中心复生');
                } else {
                  playErrorTone();
                  const fine = officer.tier === 'elite' ? 2 : 1;
                  const mins = officer.tier === 'elite' ? 30 : 20;
                  setCoins((c) => Math.max(0, c - fine));
                  setMinutes((m) => m + mins);
                  setPlayerPos(combatState.retreatWorldPos);
                  setTeleportNonce((n) => n + 1);
                  showNotice(`被${officer.name}暂扣罚款 ${fine} 铜币，已送回本区休憩处休息（+${mins}分钟）`);
                }
              } else {
                playClick(460);
                setPlayerPos({ x: combatState.player.gx, y: combatState.player.gy });
                showNotice('你借着雨雾甩开了巡警的视线');
              }
              // Sync any debuff floor tiles created during tactical combat back to the live overworld!
              const combatFloorTiles = combatState.tileEffects.filter(
                (e) =>
                  e.kind === 'oil_slick' ||
                  e.kind === 'broken_glass' ||
                  e.kind === 'gloom_steam' ||
                  e.kind === 'acid_ink'
              );
              if (combatFloorTiles.length > 0) {
                setChaosState((prev) => {
                  let list = prev.floorTiles;
                  for (const ef of combatFloorTiles) {
                    list = upsertFloorTile(list, {
                      id: ef.id,
                      gx: ef.gx,
                      gy: ef.gy,
                      district: officer.district,
                      kind: ef.kind as ChaosFloorKind,
                      strength: ef.strength ?? 'normal',
                      sourceLabel: ef.sourceLabel ?? '战斗遗留',
                    });
                  }
                  return { ...prev, floorTiles: list };
                });
              }
              setCombatState(null);
            }}
          />
        )}

        {/* Top-Right Diegetic CRPG Active Case & Objective Tracker */}
        <CrpgCaseTracker
          visible={started && !sealedEnding && !activeNode && !combatState}
          activeBranchQuests={activeBranchQuests}
          completedBranchKeys={completedBranchKeys}
          recordedCoreCount={recordedCoreCount}
          verifiedCoreCount={verifiedCoreCount}
          pendingDossierPassages={pendingDossierPassages}
          truthGuidance={truthGuidance}
          onJumpToMap={travelToMap}
          onOpenTasks={() => {
            playClick(520);
            setActiveWindow('tasks');
          }}
          onOpenCanvas={() => {
            playClick(620);
            setActiveWindow('canvas');
          }}
          onOpenDossiers={() => {
            playClick(520);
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

        {/* Bottom-Center Floating Nautical Brass Horological Console (hidden during dialogue/combat) */}
        {started && !sealedEnding && !combatState && !activeNode && (
          <CrpgHudDock
            coins={coins}
            day={day}
            minutes={minutes}
            collectedCluesCount={collectedClues.size}
            collectedDossiersCount={collectedDossiers.size}
            pendingDossierPassages={pendingDossierPassages}
            unverifiedCanvasCount={unverifiedCanvasCount}
            uncompletedBranchCount={uncompletedBranchCount}
            availableSkillPoints={skillPointTotals.available}
            audioMuted={audioMuted}
            customConfigActive={isUsingCustomContentConfig()}
            onOpenCanvas={() => {
              playClick(620);
              setActiveWindow('canvas');
            }}
            onOpenDossiers={() => {
              playClick(520);
              setActiveWindow('dossiers');
            }}
            onOpenCharacter={() => {
              playClick(520);
              setActiveWindow('character');
            }}
            onOpenSkillArchive={() => {
              playClick(540);
              setSkillArchiveFocus(null);
              setActiveWindow('skill-archive');
            }}
            onOpenTasks={() => {
              playClick(520);
              setActiveWindow('tasks');
            }}
            onOpenDictionary={() => {
              playClick(520);
              setActiveWindow('dictionary');
            }}
            onOpenSaves={() => {
              playClick(500);
              setSaveSlots(readAllSaveSlots());
              setActiveWindow('saves');
            }}
            onOpenAudio={() => {
              playClick(540);
              setActiveWindow('audio-settings');
            }}
            onOpenConfigStudio={() => {
              playClick(540);
              setActiveWindow('config-studio');
            }}
            onOpenTutorial={() => openTutorialGuide('explore')}
            onReturnTitle={() => {
              playClick(420);
              setAmbienceEnabled(false);
              setStarted(false);
              setActiveWindow(null);
              closeDialogue();
            }}
          />
        )}

        {/* Floating Printmaking Newsprint Toast (Elevated above modals) */}
        {noticeText && (
          <div className="fixed left-1/2 bottom-[144px] -translate-x-1/2 z-[55] broadsheet-surface border border-[#8c2e26]/55 shadow-[0_14px_30px_rgba(12,9,6,0.48)] px-4 py-2 text-xs sm:text-sm font-bold text-[#191714] max-w-lg text-center animate-fade-slide pointer-events-none">
            {noticeText}
          </div>
        )}

        {/* Prominent 1940s Extra-Edition Acquisition Alerts for Clues & Truths */}
        <AcquisitionAlertBanner
          alerts={acquisitionAlerts}
          onDismiss={dismissAcquisitionAlert}
        />

        {/* Classic CRPG Bottom-Center Dialogue Box (shown only during active conversation) */}
        <ChroniclePanel
          open={Boolean(activeNode) && !activeWindow && !combatState && !sealedEnding}
          entries={conversationEntries}
          activeNode={activeNode}
          activeEntityId={activeEntityId}
          activeScheduleNote={activeScheduleNote}
          activeAttitude={activeAttitude}
          activeGearTags={activeGearTags}
          timePhase={timePhase}
          coins={coins}
          consistentLinkCount={consistentLinkCount}
          verifiedTargetIds={verifiedTargetIds}
          collectedClues={collectedClues}
          collectedDossiers={collectedDossiers}
          currentMap={currentMap}
          chaosState={chaosState}
          usedChoiceIds={usedChoiceIds}
          failedWhiteChecks={failedWhiteChecks}
          passedChecks={passedChecks}
          attemptedRedChecks={attemptedRedChecks}
          onSelectChoice={handleSelectChoice}
          onObserveConflict={(conflict: SocialConflictDef) => {
            playPaperRustle();
            setChaosState((prev) => markConflictObserved(prev, conflict.id));
            appendChronicle({
              kind: 'narration',
              speaker: '观察破绽',
              text: `${conflict.observationHint}（下次挑拨检定 +1）`,
            });
          }}
          onInstigateConflict={(conflict: SocialConflictDef) => {
            if (!isChaosSkillUnlocked(skillArchive, 'social_chaos')) {
              playErrorTone();
              showNotice('需先在技艺档案 [K] 的质疑列点亮「社会混乱 · 舆论煽动」');
              return;
            }
            playDiceRoll();
            const result = runSocialInstigation(
              chaosState,
              conflict,
              collectedClues,
              collectedDossiers
            );
            setChaosState(result.nextState);
            if (result.success) {
              playCrowdMurmur();
              appendChronicle({
                kind: 'branch',
                speaker: '社会混乱 · 挑拨成功',
                text: result.rollSummary,
                detail: result.eventResult
                  ? `随机事件【${result.eventResult.title}】：${result.eventResult.summary}`
                  : undefined,
              });
            } else {
              playErrorTone();
              appendChronicle({
                kind: 'roll',
                speaker: '挑拨未遂',
                text: result.rollSummary,
                detail: '失败 · 可继续搜集线索或观察破绽后重试',
              });
            }
          }}
          onTriggerSabotage={(spec: SabotagePropSpec) => {
            if (!isChaosSkillUnlocked(skillArchive, 'physical_chaos')) {
              playErrorTone();
              showNotice('需先在技艺档案 [K] 的创新列点亮「物理混乱 · 场景破坏」');
              return;
            }
            playClick(600);
            setPendingQte({ mode: 'world', spec });
          }}
          onDismantleCommand={(chain: EliteCommandChainDef, node: CommandNodeDef) => {
            if (!isChaosSkillUnlocked(skillArchive, 'power_chaos')) {
              playErrorTone();
              showNotice('需先在技艺档案 [K] 的秩序列点亮「权力混乱 · 指挥链拆解」');
              return;
            }
            playCommandBreak();
            const res = dismantleCommandNode(chaosState, chain, node);
            setChaosState(res.nextState);
            appendChronicle({
              kind: 'reward',
              speaker: '权力混乱 · 指挥断裂',
              text: res.summary,
            });
          }}
          unlockedChaosSkills={skillArchive.unlockedChaosSkills}
          onOpenChaosSkill={(chaosId: ChaosSkillId) => {
            playClick(540);
            closeDialogue();
            setSkillArchiveFocus({ kind: 'chaos', id: chaosId });
            setActiveWindow('skill-archive');
          }}
          onClose={closeDialogue}
        />

      {/* Full-Bleed 1948 Nocturnal CRPG Title Screen */}
      {!started && !sealedEnding && !prologueOpen && (
        <MainMenuScreen
          latestSave={latestSave}
          totalClues={CLUES.length}
          audioMuted={audioMuted}
          hasCustomConfig={isUsingCustomContentConfig()}
          isTopInteractive={activeWindow === null && !prologueOpen}
          onResumeSave={resumeSavedGame}
          onStartNewGame={startNewGame}
          onReplayPrologue={() => {
            setPrologueSource('replay');
            setPrologueOpen(true);
          }}
          onOpenSaves={() => {
            setSaveSlots(readAllSaveSlots());
            setActiveWindow('saves');
          }}
          onOpenAudio={() => setActiveWindow('audio-settings')}
          onOpenConfigStudio={() => setActiveWindow('config-studio')}
          onEnsureUnmutedForAutoplay={() => handleUpdateAudioSettings({ muted: false })}
        />
      )}

      {/* Animated 1940s Woodcut Storyboard Prologue PPT before Act 1 */}
      <PrologueSlideshow
        open={prologueOpen}
        mode={prologueSource}
        onComplete={handlePrologueComplete}
      />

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
        factionPoints={extendedBond.factionPoints}
        unbindCards={extendedBond.unbindCards}
        onOpenBondPrivileges={(tab) => {
          setSkillArchiveFocus({
            kind: 'privilege',
            faction: tab ?? 'economy',
            tier: 1,
          });
          setActiveWindow('skill-archive');
        }}
      />

      {/* Dedicated 1948 Retro Poster 4-Column Skill Tree Modal (Fallout 4 S.P.E.C.I.A.L.-inspired) */}
      <SkillArchiveModal
        open={started && !sealedEnding && activeWindow === 'skill-archive'}
        initialFocus={skillArchiveFocus}
        readOnlyInCombat={Boolean(combatState)}
        bondSummary={bondSummary}
        skillArchive={skillArchive}
        onUnlockCombatSkill={(skillId: CombatSkillId) => {
          if (combatState) return;
          setSkillArchive((prev) => {
            const next = tryUnlockCombatSkill(prev, skillId);
            if (!next) return prev;
            showNotice('已永久落印战斗招式！');
            return next;
          });
        }}
        onUnlockChaosSkill={(chaosId: ChaosSkillId) => {
          if (combatState) return;
          setSkillArchive((prev) => {
            const next = tryUnlockChaosSkill(prev, chaosId);
            if (!next) return prev;
            showNotice('已永久解锁混乱能力！');
            return next;
          });
        }}
        onUnlockPrivilege={(faction: FactionId, tier: BondTierIndex) => {
          if (combatState) return;
          setSkillArchive((prev) => {
            const next = tryUnlockFactionPrivilege(prev, bondSummary, faction, tier);
            if (!next) return prev;
            showNotice(`已永久激活经济 T${tier} 特权！`);
            return next;
          });
        }}
        onClose={() => setActiveWindow(null)}
      />

      {/* Interactive 1948 Bond Privileges Modal (Innovation / Order / Doubt T1-T5) */}
      <BondPrivilegesModal
        open={activeWindow === 'bond-privileges'}
        initialTab={bondPrivilegeTab}
        coins={coins}
        bondSummary={bondSummary}
        extendedBond={extendedBond}
        ownedGearIds={ownedGearIds}
        collectedClues={collectedClues}
        unlockedTruths={unlockedTruths}
        truthDrafts={truthDrafts}
        activeBranchQuests={activeBranchQuests}
        completedBranchKeys={completedBranchKeys}
        onClose={() => setActiveWindow('canvas')}
        onModGear={(gearId: string, modId: GearModId) => {
          const g = GEAR_MAP[gearId];
          const m = INNOVATION_GEAR_MODS.find((item) => item.id === modId);
          if (!g || !m || extendedBond.gearMods[gearId]) return;
          playClick(600);
          setExtendedBond((prev) => ({
            ...prev,
            usedGearIds: prev.usedGearIds.includes(gearId) ? prev.usedGearIds : [...prev.usedGearIds, gearId],
            gearMods: { ...prev.gearMods, [gearId]: modId },
          }));
          showNotice(`创新T1：已为《${g.name}》完成改造「${m.name}」`);
        }}
        onLearnDevice={(deviceId: string) => {
          const dev = INNOVATION_DEVICES.find((d) => d.id === deviceId);
          if (!dev || extendedBond.learnedDeviceIds.includes(deviceId)) return;
          playStampVerify('sub');
          setExtendedBond((prev) => ({
            ...prev,
            learnedDeviceIds: [...prev.learnedDeviceIds, deviceId],
          }));
          appendChronicle({
            kind: 'reward',
            speaker: '创新T2 · 装置解析',
            text: `解析「${dev.name}」，习得能力【${dev.abilityName}】：${dev.abilityEffect}`,
          });
          showNotice(`创新T2：已习得能力【${dev.abilityName}】`);
        }}
        onAdvanceRnd={(projectId: string) => {
          const proj = INNOVATION_RND_PROJECTS.find((p) => p.id === projectId);
          if (!proj || extendedBond.rndCompletedIds.includes(projectId)) return;
          if (coins < proj.costCoins || extendedBond.factionPoints.innovation < proj.costPoints) {
            playErrorTone();
            showNotice('金币或创新点数不足');
            return;
          }
          const nextProg = (extendedBond.rndProgress[projectId] ?? 0) + 1;
          const completedNow = nextProg >= proj.stepsNeeded;
          setCoins((c) => c - proj.costCoins);
          setExtendedBond((prev) => ({
            ...prev,
            factionPoints: {
              ...prev.factionPoints,
              innovation: Math.max(0, prev.factionPoints.innovation - proj.costPoints) + (completedNow && proj.id === 'auto_lens' ? 2 : proj.id === 'press_matrix' && completedNow ? 2 : 0),
              order: prev.factionPoints.order + (completedNow && proj.id === 'press_matrix' ? 2 : 0),
              economy: prev.factionPoints.economy + (completedNow && proj.id === 'press_matrix' ? 2 : 0),
              doubt: prev.factionPoints.doubt + (completedNow && proj.id === 'press_matrix' ? 2 : 0),
            },
            rndProgress: { ...prev.rndProgress, [projectId]: nextProg },
            rndCompletedIds: completedNow ? [...prev.rndCompletedIds, projectId] : prev.rndCompletedIds,
            unbindCards: prev.unbindCards + (completedNow && proj.id === 'signal_grid' ? 1 : 0),
          }));
          if (completedNow) {
            playStampVerify('core');
            if (proj.id === 'signal_grid') setCoins((c) => c + 6);
            const uncollected = CLUES.filter((c) => !collectedClues.has(c.id));
            if (proj.id === 'auto_lens' && uncollected.length > 0) {
              grantClues([uncollected[Math.floor(Math.random() * uncollected.length)].id]);
            } else if (proj.id === 'press_matrix' && uncollected.length > 0) {
              grantClues(uncollected.slice(0, 2).map((c) => c.id));
            }
            showNotice(`创新T4：研发项目「${proj.name}」已完工，奖励已发放！`);
          } else {
            playClick(580);
            showNotice(`创新T4：「${proj.name}」研发推进 ${nextProg}/${proj.stepsNeeded}`);
          }
        }}
        onSelectRuleMutation={(mutationId: RuleMutationId) => {
          const mut = INNOVATION_RULE_MUTATIONS.find((m) => m.id === mutationId);
          if (!mut) return;
          playFogbellChime();
          setExtendedBond((prev) => ({ ...prev, activeRuleMutation: mutationId }));
          showNotice(`创新T5：已切换永久机制为「${mut.name}」`);
        }}
        onTradeOrderNpc={(npcId: string) => {
          const npc = ORDER_SPECIAL_NPCS.find((n) => n.id === npcId);
          if (!npc || coins < npc.tradeCostCoins) return;
          playCoinChink();
          setCoins((c) => c - npc.tradeCostCoins);
          setExtendedBond((prev) => ({
            ...prev,
            factionPoints: {
              ...prev.factionPoints,
              order: prev.factionPoints.order + npc.tradeRewardPoints,
            },
          }));
          showNotice(`秩序T2：与${npc.name}完成交易，获 +${npc.tradeRewardPoints} 秩序点数`);
        }}
        onToggleOrderNpcTask={(npcId: string) => {
          const npc = ORDER_SPECIAL_NPCS.find((n) => n.id === npcId);
          if (!npc || extendedBond.orderNpcCompletedTasks.includes(npcId)) return;
          const accepted = extendedBond.orderNpcAcceptedTasks.includes(npcId);
          if (!accepted) {
            playClick(540);
            setExtendedBond((prev) => ({
              ...prev,
              orderNpcAcceptedTasks: [...prev.orderNpcAcceptedTasks, npcId],
            }));
            showNotice(`秩序T2：已接取${npc.name}委托「${npc.taskTitle}」`);
          } else {
            playStampVerify('sub');
            setExtendedBond((prev) => ({
              ...prev,
              orderNpcCompletedTasks: [...prev.orderNpcCompletedTasks, npcId],
              factionPoints: {
                ...prev.factionPoints,
                order: prev.factionPoints.order + (npc.id === 'mayer' ? 2 : 3),
              },
            }));
            if (npc.id === 'hall') {
              setCoins((c) => c + 4);
            } else {
              const pool = CLUES.filter((c) => !collectedClues.has(c.id));
              if (pool.length > 0) grantClues([pool[Math.floor(Math.random() * pool.length)].id]);
            }
            showNotice(`秩序T2：完成「${npc.taskTitle}」，奖励已发放`);
          }
        }}
        onExchangeArchiveClue={(costPoints: number) => {
          const pool = CLUES.filter((c) => !collectedClues.has(c.id));
          if (extendedBond.factionPoints.order < costPoints || pool.length === 0) return;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          playPaperRustle();
          setExtendedBond((prev) => ({
            ...prev,
            factionPoints: { ...prev.factionPoints, order: prev.factionPoints.order - costPoints },
          }));
          grantClues([picked.id]);
          showNotice(`秩序T3：从政府档案库换取未公开线索「${picked.name}」`);
        }}
        onDispatchOrderResource={(resourceId: string) => {
          const res = ORDER_DISPATCH_RESOURCES.find((r) => r.id === resourceId);
          if (!res || extendedBond.factionPoints.order < res.costPoints) return;
          playClick(560);
          setExtendedBond((prev) => ({
            ...prev,
            factionPoints: {
              ...prev.factionPoints,
              order: prev.factionPoints.order - res.costPoints + (res.id === 'police' ? 1 : 0),
            },
            medicalReviveUsed: res.id === 'medical' ? false : prev.medicalReviveUsed,
            orderDispatchedLog: [`${res.name}（${res.locationNote}）`, ...prev.orderDispatchedLog.slice(0, 11)],
          }));
          if (res.id === 'vehicle') setCoins((c) => c + 2);
          if (res.id === 'gear') setCoins((c) => c + 5);
          if (res.id === 'intel') {
            const pool = CLUES.filter((c) => !collectedClues.has(c.id));
            if (pool.length > 0) grantClues([pool[Math.floor(Math.random() * pool.length)].id]);
          }
          showNotice(`秩序T4：已调度「${res.name}」（${res.locationNote}）`);
        }}
        onExecuteOrderDecree={(decreeId: string) => {
          const dec = ORDER_DECREES.find((d) => d.id === decreeId);
          if (!dec || extendedBond.executedDecreeIds.includes(decreeId)) return;
          playStampVerify('core');
          setExtendedBond((prev) => ({
            ...prev,
            executedDecreeIds: [...prev.executedDecreeIds, decreeId],
            factionPoints: {
              ...prev.factionPoints,
              order: prev.factionPoints.order + (dec.id === 'lockdown' ? 3 : 0),
            },
            unbindCards: prev.unbindCards + (dec.id === 'evacuation' ? 1 : 0),
          }));
          const pool = CLUES.filter((c) => !collectedClues.has(c.id));
          if (dec.id === 'secret_archive' && pool.length > 0) {
            grantClues(pool.slice(0, 2).map((c) => c.id));
          } else if (dec.id === 'search_warrant') {
            setCoins((c) => c + 8);
            if (pool.length > 0) grantClues([pool[0].id]);
          }
          appendChronicle({
            kind: 'branch',
            speaker: `秩序T5 · ${dec.name}`,
            text: dec.effectText,
          });
          showNotice(`秩序T5：已签发行政令「${dec.name}」`);
        }}
        onRollDoubtBuff={() => {
          const picked = DOUBT_RANDOM_BUFFS[Math.floor(Math.random() * DOUBT_RANDOM_BUFFS.length)];
          playDiceRoll();
          setExtendedBond((prev) => ({ ...prev, activeDoubtBuff: picked }));
          if (picked.id === 'stray_windfall') setCoins((c) => c + 2);
          showNotice(`质疑T1：获得节点增益「${picked.name}」— ${picked.effect}`);
        }}
        onSummonNameless={(agentId: string) => {
          const ag = DOUBT_NAMELESS_AGENTS.find((a) => a.id === agentId);
          if (!ag) return;
          playFogbellChime();
          setExtendedBond((prev) => ({ ...prev, namelessSummonCount: prev.namelessSummonCount + 1 }));
          const pool = CLUES.filter((c) => !collectedClues.has(c.id));
          if (ag.id === 'agent_lamp' && pool.length > 0) {
            grantClues([pool[Math.floor(Math.random() * pool.length)].id]);
          } else {
            setCoins((c) => c + 2);
          }
          appendChronicle({
            kind: 'narration',
            speaker: ag.codename,
            text: ag.resolutionText,
          });
          showNotice(`质疑T2：${ag.codename}已代行解决当前阻碍`);
        }}
        onBuyUnbindCard={(faction: FactionId, costPoints: number) => {
          if (extendedBond.factionPoints[faction] < costPoints) return;
          playCoinChink();
          setExtendedBond((prev) => ({
            ...prev,
            factionPoints: {
              ...prev.factionPoints,
              [faction]: prev.factionPoints[faction] - costPoints,
            },
            unbindCards: prev.unbindCards + 1,
          }));
          showNotice('质疑T3：已购得 1 张「解绑卡」，可重选任意已核验真相结局');
        }}
        onUseUnbindOnTruth={(truthId: TruthId) => {
          if (extendedBond.unbindCards <= 0) return;
          handleReopenTruth(truthId);
          setExtendedBond((prev) => ({ ...prev, unbindCards: Math.max(0, prev.unbindCards - 1) }));
          showNotice(`质疑T3：已消耗 1 张解绑卡，重新开放「${TRUTH_MAP[truthId]?.title ?? truthId}」结局选择`);
        }}
        onAbandonQuestForPoints={(quest) => {
          const gain = 2 + Math.floor(Math.random() * 3); // +2..4
          playErrorTone();
          setExtendedBond((prev) => ({
            ...prev,
            abandonedQuestKeys: [...prev.abandonedQuestKeys, quest.completeByKey],
            factionPoints: {
              ...prev.factionPoints,
              doubt: prev.factionPoints.doubt + gain,
            },
          }));
          showNotice(`质疑T4：已放弃任务「${quest.title}」，随机获 +${gain} 质疑点数`);
        }}
        onUnlockFourthMan={() => {
          if (extendedBond.fourthManUnlocked) return;
          playSealEnding();
          setExtendedBond((prev) => ({
            ...prev,
            fourthManUnlocked: true,
            unbindCards: prev.unbindCards + 1,
            factionPoints: { ...prev.factionPoints, doubt: prev.factionPoints.doubt + 4 },
          }));
          appendChronicle({
            kind: 'branch',
            speaker: DOUBT_FOURTH_MAN_DOSSIER.title,
            text: DOUBT_FOURTH_MAN_DOSSIER.monologue,
          });
          showNotice('质疑T5：隐藏的「第四人」档案已启封，获 +4 质疑点与 1 张解绑卡');
        }}
      />

      {/* Interactive 1940s 500x500 Fogbell Metropolis Cartography Map */}
      <WorldMapModal
        open={activeWindow === 'world-map'}
        currentMap={currentMap}
        unlockedMaps={unlockedMaps}
        unlockedTruths={unlockedTruths}
        playerPos={playerPos}
        day={day}
        minutes={minutes}
        timePhase={timePhase}
        collectedDossiers={collectedDossiers}
        extractedPassages={extractedPassages}
        verifiedTargetIds={verifiedTargetIds}
        completedBranchKeys={completedBranchKeys}
        onTravelToMap={travelToMap}
        onTramTravel={handleTramTravel}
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
          items={items}
          ownedGearIds={ownedGearIds}
          equippedGear={equippedGear}
          onEquipGear={(slot: GearSlotId, gearId: string | null) => {
            playClick(560);
            setEquippedGear((prev) => ({ ...prev, [slot]: gearId }));
            if (gearId && GEAR_MAP[gearId]) {
              showNotice(`已装备：${GEAR_MAP[gearId].name}`);
            } else {
              showNotice('已卸下该槽位装备');
            }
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
          dynamicMarketActive={
            bondSummary.hasInnovationT5 &&
            extendedBond.activeRuleMutation === 'dynamic_market'
          }
          day={day}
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

            const orderPtsGain = bondSummary.hasOrderT1 ? 1 + Math.floor(Math.random() * 2) : 0;
            if (orderPtsGain > 0) {
              setExtendedBond((prev) => ({
                ...prev,
                factionPoints: {
                  ...prev.factionPoints,
                  order: prev.factionPoints.order + orderPtsGain,
                },
              }));
            }

            const notes: string[] = [];
            if (cashback > 0) notes.push('经济T1返现 +1 金币');
            if (bonusClueName) notes.push(`经济T3免费获赠线索「${bonusClueName}」`);
            if (orderPtsGain > 0) notes.push(`秩序T1随机获 +${orderPtsGain} 秩序点`);
            if (notes.length > 0) {
              showNotice(notes.join(' · '));
              pushAcquisitionAlert({
                kind: 'clue',
                eyebrow: orderPtsGain > 0 ? '阵营羁绊触发' : '经济羁绊触发',
                title: notes.join(' · '),
                detail: '来自线索商人黑市交易的额外回馈已即时到账。',
                rewardText: orderPtsGain > 0 ? `+${orderPtsGain} 秩序点` : cashback > 0 ? '+1 金币' : '免费线索',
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
            const orderPtsGain = bondSummary.hasOrderT1 ? 1 + Math.floor(Math.random() * 2) : 0;
            if (orderPtsGain > 0 || bondSummary.hasInnovationT1) {
              setExtendedBond((prev) => ({
                ...prev,
                usedGearIds: prev.usedGearIds.includes(gearId) ? prev.usedGearIds : [...prev.usedGearIds, gearId],
                factionPoints: {
                  ...prev.factionPoints,
                  order: prev.factionPoints.order + orderPtsGain,
                },
              }));
            }
            const extras = [
              cashback > 0 ? 'T1返现+1金' : '',
              bonusClueName ? `T3免费赠「${bonusClueName}」` : '',
              orderPtsGain > 0 ? `秩序T1 +${orderPtsGain}点` : '',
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
          onOpenSkillArchive={() => {
            setSkillArchiveFocus({ kind: 'privilege', faction: 'economy', tier: 1 });
            setActiveWindow('skill-archive');
          }}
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

      {activeWindow === 'clue-puzzle' && activePuzzleId && CLUE_PUZZLE_MAP[activePuzzleId] && (
        <CluePuzzleModal
          puzzle={CLUE_PUZZLE_MAP[activePuzzleId]}
          alreadySolved={solvedPuzzleIds.has(activePuzzleId)}
          onSolved={(p) => {
            if (solvedPuzzleIds.has(p.id)) return;
            setSolvedPuzzleIds((prev) => new Set(prev).add(p.id));
            setInteractedEntities((prev) => new Set(prev).add(p.entityId));
            if (p.rewardClues.length > 0) {
              grantClues(p.rewardClues, true);
            }
            if (p.rewardCoins > 0) {
              setCoins((c) => c + p.rewardCoins);
            }
            appendChronicle({
              kind: 'reward',
              text: `破解机关「${p.title}」`,
              detail:
                p.rewardClues.length > 0
                  ? `取得线索 #${p.rewardClues.join('、#')}${p.rewardCoins > 0 ? ` · 额外获得 ${p.rewardCoins} 金币` : ''}`
                  : p.unlocksHarbor
                    ? `北渠检修闸已开启 · 获得「检修闸钥匙」${p.rewardCoins > 0 ? ` 与 ${p.rewardCoins} 金币` : ''}`
                    : p.rewardCoins > 0
                      ? `额外获得 ${p.rewardCoins} 金币`
                      : undefined,
            });
            if (p.unlocksHarbor) {
              playDistrictGate();
              setItems((prev) => (prev.includes('检修闸钥匙') ? prev : [...prev, '检修闸钥匙']));
              setUnlockedMaps((prev) => new Set(prev).add('harbor'));
              showNotice('检修闸开启！通往「雾海码头与走私货船」的北渠已打通');
              if (currentMap !== 'harbor') {
                pendingHarborUnlockRef.current = true;
              }
            } else {
              showNotice(
                `已破解「${p.title}」${p.rewardCoins > 0 ? ` +${p.rewardCoins} 金币` : ''}`
              );
            }
          }}
          onClose={() => {
            const shouldTravelHarbor = pendingHarborUnlockRef.current;
            pendingHarborUnlockRef.current = false;
            setActiveWindow(null);
            setActivePuzzleId(null);
            if (shouldTravelHarbor) {
              travelToMap('harbor', true);
            }
          }}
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
          worldScars={worldScars}
          equippedGear={equippedGear}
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

      <SabotageQteModal
        open={Boolean(pendingQte)}
        title={
          pendingQte?.mode === 'world' ? pendingQte.spec.label : '现场破坏地形'
        }
        floorKind={
          pendingQte?.mode === 'world'
            ? pendingQte.spec.floorKind
            : pendingQte?.floorKind ?? 'broken_glass'
        }
        difficulty={
          pendingQte?.mode === 'world' ? pendingQte.spec.difficulty : 'medium'
        }
        onCancel={() => setPendingQte(null)}
        onResolve={(tier: QteTier) => {
          const qte = pendingQte;
          setPendingQte(null);
          if (!qte) return;
          if (qte.mode === 'world') {
            const res = applyWorldSabotage(chaosState, qte.spec, tier);
            setChaosState(res.nextState);
            if (tier !== 'miss') {
              playImpactThump(tier === 'perfect');
            } else {
              playErrorTone();
            }
            appendChronicle({
              kind: tier === 'miss' ? 'narration' : 'branch',
              speaker: '物理混乱 · 场景破坏',
              text: res.summary,
            });
          } else {
            if (tier !== 'miss') {
              playImpactThump(tier === 'perfect');
            } else {
              playErrorTone();
            }
            setCombatState((prev) =>
              prev ? applySabotageFloor(prev, qte.target, qte.floorKind, tier) : prev
            );
          }
        }}
      />
    </div>
  );
}
