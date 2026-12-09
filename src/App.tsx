import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { BottomProvinceBar } from './components/BottomProvinceBar';
import { CityReconModal } from './components/CityReconModal';
import { CustomNationModal } from './components/CustomNationModal';
import { GameOverModal } from './components/GameOverModal';
import { GeopoliticsCouncilModal } from './components/GeopoliticsCouncilModal';
import { LeaderboardChronicleModal, type ModalTab } from './components/LeaderboardChronicleModal';
import { LeftSlideDrawer } from './components/LeftSlideDrawer';
import { type LeftDrawerId, LeftToolbar } from './components/LeftToolbar';
import { MainMenu } from './components/MainMenu';
import { MobileCommandHud } from './components/MobileCommandHud';
import { ModsWorkshopModal } from './components/ModsWorkshopModal';
import { NotificationStack } from './components/NotificationStack';
import { PeaceConferenceModal } from './components/PeaceConferenceModal';
import { RandomEventModal } from './components/RandomEventModal';
import { RightSpaceDock } from './components/RightSpaceDock';
import { SaveLoadModal } from './components/SaveLoadModal';
import { ScenarioEditorModal } from './components/ScenarioEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { SpaceOceanModal } from './components/SpaceOceanModal';
import { SplashScreen } from './components/SplashScreen';
import { TacticalAdvisorWidget } from './components/TacticalAdvisorWidget';
import { TechTreeModal } from './components/TechTreeModal';
import { TopHudBar } from './components/TopHudBar';
import { TreasuryModal } from './components/TreasuryModal';
import { TutorialModal } from './components/TutorialModal';
import { WarDeclarationModal } from './components/WarDeclarationModal';
import { WorldMapCanvas } from './components/WorldMapCanvas';
import { XpPopupLayer } from './components/XpPopupLayer';
import { getCityById } from './data/cities';
import {
  createGuestAccount,
  loadActiveAccount,
  recordHallOfFameEntry,
  saveStoredAccount,
} from './game/account';
import { speakAdvisorLine } from './game/advisor';
import { soundEngine } from './game/audio';
import { computeCountrySummaries, getTotalUnits, splitUnitsByRatio } from './game/combat';
import {
  type BlackOpType,
  type DiplomacyAction,
  adjustRelations,
  advanceDay,
  advanceDays,
  appointMinister,
  assimilateProvince,
  buildMegaproject,
  buildThermonuclearWarhead,
  cancelOrder,
  changeIdeology,
  clearTechQueue,
  constructBuilding,
  continueEternalEmpire,
  createNewGame,
  customizePlayerNationLive,
  declareWarOnAll,
  deploySpy,
  designCustomUnit,
  developProvince,
  executeBlackOp,
  fundSpaceOceanColony,
  holdMilitaryParade,
  inviteToUnion,
  issueArmyOrder,
  launchCosmicMegaBomb,
  launchOrbitalMeteorStrike,
  launchSpySatellite,
  launchStrategicStrike,
  massBuildCountry,
  moveMainCapital,
  planTechTreePath,
  plunderProvince,
  proposeDiplomacy,
  proposeExtendedDiplomacy,
  rallyAllArmiesToProvince,
  reconstructProvinceCity,
  recruitGeneral,
  recruitUnits,
  reformHistoricEmpire,
  repayLoan,
  requestRomanianConvoy,
  researchTechNode,
  resolvePeaceConference,
  resolveRandomEvent,
  resolveWarPrompt,
  resurrectAncientFaith,
  secedeFromUnion,
  sendMissionaries,
  setNationalLaw,
  setTaxRate,
  setVassalTribute,
  syncActiveMods,
  takeBankLoan,
  toggleAutoPilot,
  toggleNatoArticle5,
  togglePeacefulStart,
  toggleStraitBlockade,
  tradeMarketResource,
  triggerAutoPilotAirliftNow,
  unlockLegacyPerk,
  updateBudgetSliders,
  upgradeEverythingCountry,
  voteWorldCouncil,
  withdrawFromNpt,
} from './game/engine';
import { createUniqueId } from './game/id';
import { loadWorkshopMods, moderateCommunityMod, toggleApprovedMod } from './game/mods';
import { type FpsCap, detectHardwareProfile, resolveEffectiveTier } from './game/performance';
import type {
  AiAggressiveness,
  BattleEvent,
  BlocksAccount,
  BudgetSliders,
  BuildingType,
  CommodityId,
  CommunityMod,
  ContinentModelId,
  CustomNationConfig,
  CustomScenarioConfig,
  CustomUnitCategory,
  DifficultyId,
  GameMode,
  GameState,
  IdeologyId,
  Language,
  MapOverlayMode,
  MegaprojectId,
  MilitaryGeneral,
  MinisterRole,
  NationalLaws,
  PeaceTreatyDraft,
  PerformanceMode,
  ProvinceScaleMode,
  ReligionId,
  ScenarioId,
  SimSpeed,
  StraitBlockadeId,
  TechNodeId,
  UiMode,
  UnitType,
} from './game/types';
import { TRANSLATIONS } from './i18n/translations';

type ShellScreen = 'splash' | 'menu' | 'playing';

const TUTORIAL_SEEN_KEY = 'blocks_gs_tutorial_seen_v1';
const LANG_KEY = 'blocks_gs_lang_v1';
const ADVISOR_KEY = 'blocks_gs_advisor_enabled_v1';
const VOICE_KEY = 'gs_apex_voice_enabled';
const FPS_CAP_KEY = 'gs_apex_fps_cap';
const UI_MODE_KEY = 'gs_ui_mode_v1';
const UI_ZOOM_KEY = 'gs_ui_zoom_v1';
const SAVED_CUSTOM_SCENARIOS_KEY = 'gs_saved_custom_scenarios_v1';

const SIM_DELAY_MS: Record<SimSpeed, number> = {
  1: 650,
  2: 320,
  3: 190,
  5: 105,
  10: 90,
};

const SIM_STEP_DAYS: Record<SimSpeed, number> = {
  1: 1,
  2: 1,
  3: 1,
  5: 1,
  10: 2,
};

export default function App() {
  const isAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY) as Language | null;
      return saved && TRANSLATIONS[saved] ? saved : 'pl';
    } catch {
      return 'pl';
    }
  });
  const t = TRANSLATIONS[lang];

  const hwProfile = useMemo(() => detectHardwareProfile(), []);
  const [perfMode, setPerfMode] = useState<PerformanceMode>('auto');
  const [autoDowngradeSteps, setAutoDowngradeSteps] = useState<number>(0);
  const effectiveTier = resolveEffectiveTier(perfMode, autoDowngradeSteps, hwProfile);

  const [muted, setMuted] = useState(false);
  const [uiMode, setUiMode] = useState<UiMode>(() => {
    try {
      const saved = localStorage.getItem(UI_MODE_KEY) as UiMode | null;
      return saved === 'very_easy' ||
        saved === 'easy' ||
        saved === 'hard' ||
        saved === 'extended' ||
        saved === 'ultra_realistic'
        ? saved
        : 'extended';
    } catch {
      return 'extended';
    }
  });
  const [advisorEnabled, setAdvisorEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADVISOR_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(VOICE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [fpsCap, setFpsCap] = useState<FpsCap>(() => {
    try {
      const saved = localStorage.getItem(FPS_CAP_KEY);
      if (saved === '60') return 60;
      if (saved === '120') return 120;
      if (saved === '144') return 144;
      return 'unlimited';
    } catch {
      return 'unlimited';
    }
  });
  const [uiZoom, setUiZoom] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(UI_ZOOM_KEY));
      return Number.isFinite(saved) && saved >= 85 && saved <= 150 ? saved : 100;
    } catch {
      return 100;
    }
  });
  const [account, setAccount] = useState<BlocksAccount>(
    () => loadActiveAccount() ?? createGuestAccount(),
  );

  const [screen, setScreen] = useState<ShellScreen>(isAutostart ? 'playing' : 'splash');
  const screenEnteredAtRef = useRef<number>(Date.now());
  const fpsDomRef = useRef<HTMLSpanElement | null>(null);

  const transitionScreen = useCallback((next: ShellScreen) => {
    screenEnteredAtRef.current = Date.now();
    setScreen(next);
  }, []);

  const [gameMode, setGameMode] = useState<GameMode>('player');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>('2026');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>('normal');
  const [aiAggressiveness, setAiAggressiveness] = useState<AiAggressiveness>('normal');
  const [peacefulStartEnabled, setPeacefulStartEnabled] = useState<boolean>(true);
  const [natoArticle5Enabled, setNatoArticle5Enabled] = useState<boolean>(true);
  const [quietCornerAlerts, setQuietCornerAlerts] = useState<boolean>(true);
  const [provinceScaleMode, setProvinceScaleMode] = useState<ProvinceScaleMode>('standard');
  const [continentModelId, setContinentModelId] = useState<ContinentModelId>('7_continents');
  const [openingWarTargetId, setOpeningWarTargetId] = useState<string | null>(null);
  const [mods, setMods] = useState<CommunityMod[]>(() => loadWorkshopMods());
  const [savedCustomScenarios, setSavedCustomScenarios] = useState<CustomScenarioConfig[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_CUSTOM_SCENARIOS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CustomScenarioConfig[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [customNation, setCustomNation] = useState<CustomNationConfig | null>(null);
  const [selectedCountryId, setSelectedCountryId] = useState<string>('616');

  const [gameState, setGameState] = useState<GameState | null>(() =>
    isAutostart ? createNewGame('2026', '616', 'normal', lang, 'player') : null,
  );
  const [selectedProvinceId, setSelectedProvinceId] = useState<string | null>(() =>
    isAutostart ? '616_p0' : null,
  );
  const [inspectedCountryId, setInspectedCountryId] = useState<string | null>('276');
  const [activeDrawer, setActiveDrawer] = useState<LeftDrawerId>(null);
  const [marchMode, setMarchMode] = useState(false);
  const [brushSelectMode, setBrushSelectMode] = useState(false);
  const [marchTargetId, setMarchTargetId] = useState<string | null>(null);
  const [activeBattles, setActiveBattles] = useState<BattleEvent[]>([]);
  const [focusTarget, setFocusTarget] = useState<[number, number] | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [mapOverlayMode, setMapOverlayMode] = useState<MapOverlayMode>('political');
  const [autoPilotCountdownSec, setAutoPilotCountdownSec] = useState<number | null>(null);

  // Modals
  const [accountOpen, setAccountOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saveLoadOpen, setSaveLoadOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [treasuryOpen, setTreasuryOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardInitialTab, setLeaderboardInitialTab] = useState<ModalTab>('powers');
  const [techTreeOpen, setTechTreeOpen] = useState(false);
  const [spaceOceanOpen, setSpaceOceanOpen] = useState(false);
  const [councilOpen, setCouncilOpen] = useState(false);
  const [scenarioEditorOpen, setScenarioEditorOpen] = useState(false);
  const [customNationOpen, setCustomNationOpen] = useState(false);
  const [modsOpen, setModsOpen] = useState(false);
  const [peaceEnemyId, setPeaceEnemyId] = useState<string | null>(null);

  const anyBlockingModalOpen =
    accountOpen ||
    settingsOpen ||
    saveLoadOpen ||
    tutorialOpen ||
    treasuryOpen ||
    leaderboardOpen ||
    techTreeOpen ||
    spaceOceanOpen ||
    councilOpen ||
    scenarioEditorOpen ||
    customNationOpen ||
    modsOpen ||
    Boolean(peaceEnemyId) ||
    selectedCityId !== null ||
    Boolean(gameState?.pendingEvent) ||
    Boolean(gameState?.pendingWarPrompt);

  useEffect(() => {
    const syncViewportAfterFullscreenOrResize = () => {
      // Clear any residual horizontal scroll offset left by F11 fullscreen transitions so Home/Settings stay visible
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
        document.documentElement.scrollLeft = 0;
        document.body.scrollLeft = 0;
      }
    };
    window.addEventListener('resize', syncViewportAfterFullscreenOrResize);
    document.addEventListener('fullscreenchange', syncViewportAfterFullscreenOrResize);
    return () => {
      window.removeEventListener('resize', syncViewportAfterFullscreenOrResize);
      document.removeEventListener('fullscreenchange', syncViewportAfterFullscreenOrResize);
    };
  }, []);

  useEffect(() => {
    if (screen === 'playing' && gameState) {
      if (gameState.outcome !== 'ongoing') {
        document.body.dataset.state = 'gameover';
      } else if (gameState.simPaused) {
        document.body.dataset.state = 'paused';
      } else {
        document.body.dataset.state = 'playing';
      }
    } else {
      document.body.dataset.state = screen;
    }
  }, [screen, gameState]);

  const handleChangeLang = (next: Language) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  };

  const handleToggleAdvisor = () => {
    setAdvisorEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(ADVISOR_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleToggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(VOICE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleChangeFpsCap = (nextCap: FpsCap) => {
    setFpsCap(nextCap);
    try {
      localStorage.setItem(FPS_CAP_KEY, String(nextCap));
    } catch {
      // ignore
    }
  };

  const handleChangePerfMode = (nextMode: PerformanceMode) => {
    setPerfMode(nextMode);
    if (nextMode !== 'auto') {
      setAutoDowngradeSteps(0);
    }
  };

  const handleChangeUiMode = (nextMode: UiMode) => {
    setUiMode(nextMode);
    setGameState((prev) => (prev ? { ...prev, uiMode: nextMode } : prev));
    try {
      localStorage.setItem(UI_MODE_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  const handleTogglePeacefulStart = () => {
    setPeacefulStartEnabled((prev) => {
      const next = !prev;
      setGameState((gs) => (gs ? togglePeacefulStart(gs, next) : gs));
      return next;
    });
  };

  const handleToggleNatoArticle5 = () => {
    setNatoArticle5Enabled((prev) => {
      const next = !prev;
      setGameState((gs) => (gs ? toggleNatoArticle5(gs, next) : gs));
      return next;
    });
  };

  const handleChangeUiZoom = (nextZoom: number) => {
    const clamped = Math.max(85, Math.min(150, Math.round(nextZoom)));
    setUiZoom(clamped);
    try {
      localStorage.setItem(UI_ZOOM_KEY, String(clamped));
    } catch {
      // ignore
    }
  };

  const handleChangeMods = (nextMods: CommunityMod[]) => {
    setMods(nextMods);
    setGameState((gs) => (gs ? syncActiveMods(gs, nextMods) : gs));
  };

  const handleSaveCustomScenario = (cfg: CustomScenarioConfig) => {
    setSavedCustomScenarios((prev) => {
      const next = [cfg, ...prev.filter((item) => item.id !== cfg.id)].slice(0, 12);
      try {
        localStorage.setItem(SAVED_CUSTOM_SCENARIOS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleDeleteSavedCustomScenario = (id: string) => {
    setSavedCustomScenarios((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(SAVED_CUSTOM_SCENARIOS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleChangeAiAggressiveness = (next: AiAggressiveness) => {
    setAiAggressiveness(next);
    setGameState((prev) => (prev ? { ...prev, aiAggressiveness: next } : prev));
  };

  const handleToggleQuietCornerAlerts = () => {
    setQuietCornerAlerts((prev) => {
      const next = !prev;
      setGameState((gs) => (gs ? { ...gs, quietCornerAlerts: next } : gs));
      return next;
    });
  };

  const startCampaign = useCallback(
    (
      scenarioId: ScenarioId = selectedScenario,
      countryId: string = selectedCountryId,
      difficulty: DifficultyId = selectedDifficulty,
      mode: GameMode = gameMode,
      customScenario?: CustomScenarioConfig,
    ) => {
      soundEngine.playClick();
      const fresh = createNewGame(scenarioId, countryId, difficulty, lang, mode, customScenario, {
        aiAggressiveness,
        uiMode,
        peacefulStartEnabled,
        natoArticle5Enabled,
        quietCornerAlerts,
        provinceScaleMode,
        continentModelId,
        openingWarTargetId: openingWarTargetId ?? undefined,
        customNation,
        activeMods: mods,
      });
      const isSpectator = mode === 'bot_spectator';
      const effectiveId = fresh.playerCountryId;
      const cap = isSpectator
        ? null
        : Object.values(fresh.provinces).find((p) => p.ownerId === effectiveId && p.isCapital) ??
          Object.values(fresh.provinces).find((p) => p.ownerId === effectiveId) ??
          null;
      setGameState(fresh);
      setSelectedProvinceId(cap?.id ?? null);
      setInspectedCountryId(isSpectator ? '616' : effectiveId === '616' ? '276' : '616');
      setActiveDrawer(null);
      setMarchMode(false);
      setBrushSelectMode(false);
      setMarchTargetId(null);
      setActiveBattles([]);
      setScenarioEditorOpen(false);
      setCustomNationOpen(false);
      setModsOpen(false);
      setPeaceEnemyId(null);
      setScreen('playing');

      try {
        if (!isAutostart && !isSpectator && localStorage.getItem(TUTORIAL_SEEN_KEY) !== '1') {
          setTutorialOpen(true);
          localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
        }
      } catch {
        // ignore
      }
    },
    [
      selectedScenario,
      selectedCountryId,
      selectedDifficulty,
      gameMode,
      lang,
      isAutostart,
      aiAggressiveness,
      uiMode,
      peacefulStartEnabled,
      natoArticle5Enabled,
      quietCornerAlerts,
      provinceScaleMode,
      continentModelId,
      openingWarTargetId,
      customNation,
      mods,
    ],
  );

  // Enter shortcut in Main Menu
  useEffect(() => {
    if (
      screen !== 'menu' ||
      accountOpen ||
      settingsOpen ||
      saveLoadOpen ||
      tutorialOpen ||
      leaderboardOpen ||
      scenarioEditorOpen ||
      customNationOpen ||
      modsOpen
    ) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.repeat && Date.now() - screenEnteredAtRef.current > 350) {
        e.preventDefault();
        startCampaign();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    screen,
    accountOpen,
    settingsOpen,
    saveLoadOpen,
    tutorialOpen,
    leaderboardOpen,
    scenarioEditorOpen,
    customNationOpen,
    modsOpen,
    startCampaign,
  ]);

  // Spacebar Active Pause & Escape modal/drawer dismissal during live gameplay
  useEffect(() => {
    if (screen !== 'playing' || !gameState) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.repeat) {
        if (peaceEnemyId) {
          setPeaceEnemyId(null);
          return;
        }
        if (modsOpen) {
          setModsOpen(false);
          return;
        }
        if (customNationOpen) {
          setCustomNationOpen(false);
          return;
        }
        if (selectedCityId) {
          setSelectedCityId(null);
          return;
        }
        if (techTreeOpen) {
          setTechTreeOpen(false);
          return;
        }
        if (spaceOceanOpen) {
          setSpaceOceanOpen(false);
          return;
        }
        if (councilOpen) {
          setCouncilOpen(false);
          return;
        }
        if (treasuryOpen) {
          setTreasuryOpen(false);
          return;
        }
        if (leaderboardOpen) {
          setLeaderboardOpen(false);
          return;
        }
        if (saveLoadOpen) {
          setSaveLoadOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (accountOpen) {
          setAccountOpen(false);
          return;
        }
        if (tutorialOpen) {
          setTutorialOpen(false);
          return;
        }
        if (brushSelectMode) {
          setBrushSelectMode(false);
          return;
        }
        if (marchMode) {
          setMarchMode(false);
          return;
        }
        if (activeDrawer) {
          setActiveDrawer(null);
          return;
        }
      }

      if (anyBlockingModalOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        soundEngine.playClick();
        setGameState((prev) => (prev ? { ...prev, simPaused: !prev.simPaused } : prev));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    screen,
    gameState,
    anyBlockingModalOpen,
    peaceEnemyId,
    modsOpen,
    customNationOpen,
    selectedCityId,
    techTreeOpen,
    spaceOceanOpen,
    councilOpen,
    treasuryOpen,
    leaderboardOpen,
    saveLoadOpen,
    settingsOpen,
    accountOpen,
    tutorialOpen,
    brushSelectMode,
    marchMode,
    activeDrawer,
  ]);

  // Real-time continuous simulation loop (Age of History III style)
  const prevStateRef = useRef<GameState | null>(null);
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !gameState ||
      gameState.outcome !== 'ongoing' ||
      gameState.simPaused ||
      anyBlockingModalOpen
    ) {
      return;
    }

    const delayMs = SIM_DELAY_MS[gameState.simSpeed] ?? 650;
    const stepDays = SIM_STEP_DAYS[gameState.simSpeed] ?? 1;
    const timer = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev || prev.outcome !== 'ongoing' || prev.simPaused) return prev;
        prevStateRef.current = prev;
        return stepDays > 1 ? advanceDays(prev, stepDays, lang) : advanceDay(prev, lang);
      });
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [screen, gameState?.simPaused, gameState?.simSpeed, gameState?.outcome, anyBlockingModalOpen, lang]);

  // Post-transition audio, battle banners, and Blocks™ account stats sync
  useEffect(() => {
    const prev = prevStateRef.current;
    const next = gameState;
    if (!prev || !next || prev === next) return;
    prevStateRef.current = null;

    let clearTimer: number | null = null;
    if (next.battlesFought > prev.battlesFought && next.recentBattles.length > 0) {
      if (next.gameMode === 'player') {
        soundEngine.playSwordClash();
      }
      setActiveBattles(next.recentBattles.slice(0, 6));
      clearTimer = window.setTimeout(() => {
        setActiveBattles([]);
      }, 2600);
    } else if (next.turn > prev.turn && next.gameMode === 'player') {
      soundEngine.playTurnAdvance();
    }

    if (
      next.gameMode === 'player' &&
      (next.turn > prev.turn || next.outcome !== prev.outcome)
    ) {
      const sums = computeCountrySummaries(next);
      const mySum = sums[next.playerCountryId];
      const myArea = mySum?.areaKm2 ?? 0;
      const myCountry = next.countries[next.playerCountryId];
      setAccount((prevAcc) => {
        const updatedAcc: BlocksAccount = {
          ...prevAcc,
          stats: {
            turnsPlayed: prevAcc.stats.turnsPlayed + Math.max(0, next.turn - prev.turn),
            warsWon: prevAcc.stats.warsWon + Math.max(0, next.warsWon - prev.warsWon),
            largestAreaKm2: Math.max(prevAcc.stats.largestAreaKm2, myArea),
            campaignsCompleted:
              prevAcc.stats.campaignsCompleted + (next.outcome === 'victory' ? 1 : 0),
          },
        };
        if (!updatedAcc.isGuest) {
          saveStoredAccount(updatedAcc);
          if (myCountry && mySum) {
            recordHallOfFameEntry({
              accountId: updatedAcc.id,
              nickname: updatedAcc.nickname,
              avatarId: updatedAcc.avatarId,
              countryId: myCountry.id,
              countryName: myCountry.displayName,
              difficulty: next.difficulty,
              scenarioId: next.scenarioId,
              turns: next.turn,
              areaKm2: mySum.areaKm2,
              powerScore: mySum.powerScore,
            });
          }
        }
        return updatedAcc;
      });
    }

    return clearTimer !== null ? () => window.clearTimeout(clearTimer!) : undefined;
  }, [gameState]);

  // 5-Second Rapid Auto-Pilot Emergency Airlift & Strategic Command Interval
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !gameState ||
      !gameState.autoPilotEnabled ||
      gameState.gameMode !== 'player' ||
      gameState.outcome !== 'ongoing' ||
      gameState.simPaused ||
      anyBlockingModalOpen
    ) {
      return;
    }

    const runAirliftCycle = () => {
      setGameState((prev) => {
        if (!prev || !prev.autoPilotEnabled || prev.simPaused || prev.outcome !== 'ongoing') {
          return prev;
        }
        const res = triggerAutoPilotAirliftNow(prev, lang);
        if (res.didAirlift) {
          soundEngine.playAirliftJet();
          if (advisorEnabled && voiceEnabled && res.summaryAction) {
            speakAdvisorLine(res.summaryAction, {
              lang,
              voiceEnabled,
              muted,
            });
          }
        }
        return res.state;
      });
    };

    const airliftTimer = window.setInterval(runAirliftCycle, 5000);
    return () => window.clearInterval(airliftTimer);
  }, [
    screen,
    gameState?.autoPilotEnabled,
    gameState?.gameMode,
    gameState?.outcome,
    gameState?.simPaused,
    anyBlockingModalOpen,
    lang,
    advisorEnabled,
    voiceEnabled,
    muted,
  ]);

  // Live 5s Emergency Airlift Countdown Ticker (VERSION 3.0)
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !gameState ||
      !gameState.autoPilotEnabled ||
      gameState.gameMode !== 'player' ||
      gameState.outcome !== 'ongoing' ||
      gameState.simPaused ||
      anyBlockingModalOpen ||
      !gameState.autoPilotNextAirliftAt
    ) {
      setAutoPilotCountdownSec(null);
      return;
    }

    const syncCountdown = () => {
      const targetAt = gameState.autoPilotNextAirliftAt ?? 0;
      if (!targetAt) {
        setAutoPilotCountdownSec(null);
        return;
      }
      const rem = Math.max(1, Math.min(5, Math.ceil((targetAt - Date.now()) / 1000)));
      setAutoPilotCountdownSec(rem);
    };

    syncCountdown();
    const ticker = window.setInterval(syncCountdown, 250);
    return () => window.clearInterval(ticker);
  }, [
    screen,
    gameState?.autoPilotEnabled,
    gameState?.autoPilotNextAirliftAt,
    gameState?.gameMode,
    gameState?.outcome,
    gameState?.simPaused,
    anyBlockingModalOpen,
  ]);

  const pushToastError = (msg: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        notifications: [
          {
            id: createUniqueId('err'),
            type: 'info' as const,
            title: lang === 'en' ? 'High Command' : 'Dowództwo',
            message: msg,
            createdAt: Date.now(),
          },
          ...prev.notifications,
        ].slice(0, 10),
      };
    });
  };

  const handleToggleSimPause = () => {
    soundEngine.playClick();
    setGameState((prev) => (prev ? { ...prev, simPaused: !prev.simPaused } : prev));
  };

  const handleSetSimSpeed = (speed: SimSpeed) => {
    soundEngine.playClick();
    setGameState((prev) => (prev ? { ...prev, simSpeed: speed, simPaused: false } : prev));
  };

  const handleToggleAutoPilot = () => {
    soundEngine.playClick();
    setGameState((prev) => {
      if (!prev) return prev;
      const toggled = toggleAutoPilot(prev);
      if (toggled.autoPilotEnabled && advisorEnabled && voiceEnabled) {
        speakAdvisorLine(t.autoPilotActive, { lang, voiceEnabled, muted });
      }
      return toggled;
    });
  };

  const handleToggleDrawer = (drawer: Exclude<LeftDrawerId, null>) => {
    soundEngine.playClick();
    setActiveDrawer((prev) => (prev === drawer ? null : drawer));
  };

  const handleSelectProvince = (provId: string) => {
    if (!gameState) return;
    const prov = gameState.provinces[provId];
    if (!prov) return;

    soundEngine.playClick();

    if (gameState.gameMode === 'bot_spectator') {
      setInspectedCountryId(prov.ownerId);
      setActiveDrawer('diplomacy');
      return;
    }

    if (marchMode && selectedProvinceId) {
      const src = gameState.provinces[selectedProvinceId];
      if (src && (src.neighbors.includes(provId) || src.seaNeighbors.includes(provId))) {
        setMarchTargetId(provId);
        return;
      }
    }

    if (prov.ownerId === gameState.playerCountryId) {
      setSelectedProvinceId(provId);
      setMarchTargetId(null);
    } else {
      setInspectedCountryId(prov.ownerId);
      setActiveDrawer('diplomacy');
    }
  };

  const handleSelectCountryFromPanel = (countryId: string) => {
    if (!gameState) return;
    setInspectedCountryId(countryId);
    const cap =
      Object.values(gameState.provinces).find((p) => p.ownerId === countryId && p.isCapital) ??
      Object.values(gameState.provinces).find((p) => p.ownerId === countryId);
    if (cap) setFocusTarget(cap.centroid);
  };

  const handleFocusPlayerCapital = () => {
    if (!gameState) return;
    const cap =
      Object.values(gameState.provinces).find(
        (p) => p.ownerId === gameState.playerCountryId && p.isCapital,
      ) ?? Object.values(gameState.provinces).find((p) => p.ownerId === gameState.playerCountryId);
    if (cap) {
      setFocusTarget(cap.centroid);
      setSelectedProvinceId(cap.id);
    }
  };

  const handleBuild = (provId: string, building: BuildingType) => {
    if (!gameState) return;
    const res = constructBuilding(gameState, provId, building);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleRecruit = (provId: string, unitType: UnitType, count: number) => {
    if (!gameState) return;
    const res = recruitUnits(gameState, provId, unitType, count);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleAssimilate = (provId: string) => {
    if (!gameState) return;
    const res = assimilateProvince(gameState, provId);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleIssueOrder = (fromId: string, toId: string, ratio: number) => {
    if (!gameState) return;
    const src = gameState.provinces[fromId];
    if (!src) return;
    const units = splitUnitsByRatio(src.units, ratio);
    const res = issueArmyOrder(gameState, fromId, toId, units);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playClick();
    setGameState(res.state);
    setMarchMode(false);
    setMarchTargetId(null);
  };

  const handleCancelOrder = (orderId: string) => {
    if (!gameState) return;
    setGameState(cancelOrder(gameState, orderId));
  };

  const handleBrushQueueMove = useCallback(
    (fromId: string, toId: string) => {
      setGameState((prev) => {
        if (!prev || prev.gameMode !== 'player') return prev;
        const src = prev.provinces[fromId];
        if (!src || src.ownerId !== prev.playerCountryId) return prev;
        if (getTotalUnits(src.units) < 200) return prev;
        const units = splitUnitsByRatio(src.units, 0.5);
        const res = issueArmyOrder(prev, fromId, toId, units);
        return res.error ? prev : res.state;
      });
    },
    [],
  );

  const handleResearchTechNode = (nodeId: TechNodeId) => {
    if (!gameState) return;
    const res = researchTechNode(gameState, nodeId);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handlePlanTechPath = (nodeId: TechNodeId) => {
    if (!gameState) return;
    const res = planTechTreePath(gameState, nodeId);
    soundEngine.playClick();
    setGameState(res.state);
  };

  const handleClearTechQueue = () => {
    if (!gameState) return;
    soundEngine.playClick();
    setGameState(clearTechQueue(gameState));
  };

  const handleBuildWarhead = () => {
    if (!gameState) return;
    const res = buildThermonuclearWarhead(gameState);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleStrategicStrike = (targetProvinceId: string, isNuclear: boolean) => {
    if (!gameState) return;
    const res = launchStrategicStrike(gameState, targetProvinceId, isNuclear, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playCannonSalvo();
    setGameState(res.state);
  };

  const handleDiplomacy = (targetId: string, action: DiplomacyAction) => {
    if (!gameState) return;
    const res = proposeDiplomacy(gameState, targetId, action, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    if (action === 'war') soundEngine.playWarDeclaration();
    else soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleDeploySpy = (targetId: string) => {
    if (!gameState) return;
    const res = deploySpy(gameState, targetId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playClick();
    setGameState(res.state);
  };

  const handleBlackOp = (
    targetId: string,
    op: BlackOpType,
    options?: { targetProvinceId?: string; customSlogan?: string },
  ) => {
    if (!gameState) return;
    const res = executeBlackOp(gameState, targetId, op, lang, options);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playClick();
    setGameState(res.state);
  };

  const handleDesignCustomUnit = (category: CustomUnitCategory, name: string) => {
    if (!gameState) return;
    const res = designCustomUnit(
      gameState,
      { name, category, armor: 8, speed: 7, firepower: 9 },
      lang,
    );
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleLaunchSpySatellite = (targetId: string) => {
    if (!gameState) return;
    const res = launchSpySatellite(gameState, targetId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playAirliftJet();
    setGameState(res.state);
  };

  const handleToggleStraitBlockade = (straitId: StraitBlockadeId) => {
    if (!gameState) return;
    const res = toggleStraitBlockade(gameState, straitId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleReconstructCity = (provId: string) => {
    if (!gameState) return;
    const res = reconstructProvinceCity(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleAppointMinister = (role: MinisterRole, ministerId: string) => {
    if (!gameState) return;
    const res = appointMinister(gameState, role, ministerId);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleChangeIdeology = (ideology: IdeologyId) => {
    if (!gameState) return;
    const res = changeIdeology(gameState, ideology);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleVoteCouncil = (vote: 'yes' | 'no') => {
    if (!gameState) return;
    soundEngine.playClick();
    setGameState(voteWorldCouncil(gameState, vote));
  };

  const handleTradeMarket = (commodity: CommodityId, side: 'buy' | 'sell', qty = 5) => {
    if (!gameState) return;
    const res = tradeMarketResource(gameState, commodity, side, qty);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleBuildMegaproject = (id: MegaprojectId) => {
    if (!gameState) return;
    const res = buildMegaproject(gameState, id);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleFundColony = (nodeId: string) => {
    if (!gameState) return;
    const res = fundSpaceOceanColony(gameState, nodeId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleSetTaxRate = (rate: number) => {
    if (!gameState) return;
    setGameState(setTaxRate(gameState, rate));
  };

  const handleTakeLoan = (amount: number) => {
    if (!gameState) return;
    const validAmt: 60 | 150 = amount >= 120 ? 150 : 60;
    const res = takeBankLoan(gameState, validAmt);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleRepayLoan = (loanId: string) => {
    if (!gameState) return;
    const res = repayLoan(gameState, loanId);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleResolveEvent = (choiceId: string) => {
    if (!gameState) return;
    soundEngine.playClick();
    setGameState(resolveRandomEvent(gameState, choiceId));
  };

  // V4.0 Action Handlers
  const handleContinueEternalEmpire = () => {
    if (!gameState) return;
    soundEngine.playClick();
    setGameState(continueEternalEmpire(gameState));
  };

  const handleResolveWarPrompt = (acceptWar: boolean) => {
    if (!gameState) return;
    const res = resolveWarPrompt(gameState, acceptWar, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    if (acceptWar) soundEngine.playWarDeclaration();
    else soundEngine.playClick();
    setGameState(res.state);
  };

  const handleAdjustRelations = (targetId: string, direction: 'improve' | 'insult') => {
    if (!gameState) return;
    const res = adjustRelations(gameState, targetId, direction, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playClick();
    setGameState(res.state);
  };

  const handleExtendedDiplomacy = (
    targetId: string,
    action: 'guarantee' | 'sanctions' | 'lend_lease',
  ) => {
    if (!gameState) return;
    const res = proposeExtendedDiplomacy(gameState, targetId, action, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleSetVassalTribute = (vassalId: string, pct: number) => {
    if (!gameState) return;
    const res = setVassalTribute(gameState, vassalId, pct);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    setGameState(res.state);
  };

  const handleSignPeaceTreaty = (draft: PeaceTreatyDraft) => {
    if (!gameState) return;
    const res = resolvePeaceConference(gameState, draft, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setPeaceEnemyId(null);
    setGameState(res.state);
  };

  const handleUpdateBudgetSliders = (sliders: Partial<BudgetSliders>) => {
    if (!gameState) return;
    setGameState(updateBudgetSliders(gameState, sliders));
  };

  const handleDevelopProvince = (provId: string) => {
    if (!gameState) return;
    const res = developProvince(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handlePlunderProvince = (provId: string) => {
    if (!gameState) return;
    const res = plunderProvince(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playCannonSalvo();
    setGameState(res.state);
  };

  const handleSendMissionaries = (provId: string) => {
    if (!gameState) return;
    const res = sendMissionaries(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleResurrectFaith = (religionId: ReligionId) => {
    if (!gameState) return;
    const res = resurrectAncientFaith(gameState, religionId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleReformEmpire = (empireId: string) => {
    if (!gameState) return;
    const res = reformHistoricEmpire(gameState, empireId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleRecruitGeneral = (specialty: MilitaryGeneral['specialty']) => {
    if (!gameState) return;
    const res = recruitGeneral(gameState, specialty, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleUnlockLegacyPerk = (perkId: string) => {
    if (!gameState) return;
    const res = unlockLegacyPerk(gameState, perkId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleSetNationalLaw = (lawKey: keyof NationalLaws, value: string) => {
    if (!gameState) return;
    const res = setNationalLaw(gameState, lawKey, value as NationalLaws[typeof lawKey], lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleHoldMilitaryParade = () => {
    if (!gameState) return;
    const res = holdMilitaryParade(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleDeclareWarOnAll = () => {
    if (!gameState) return;
    const res = declareWarOnAll(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playWarDeclaration();
    setGameState(res.state);
  };

  // V7 & V8 Action Handlers
  const handleMoveMainCapital = (provId: string) => {
    if (!gameState) return;
    const res = moveMainCapital(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleRallyArmies = (provId: string) => {
    if (!gameState) return;
    const res = rallyAllArmiesToProvince(gameState, provId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playAirliftJet();
    setGameState(res.state);
  };

  const handleMassBuild = (buildingType: BuildingType) => {
    if (!gameState) return;
    const res = massBuildCountry(gameState, buildingType, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleUpgradeEverything = () => {
    if (!gameState) return;
    const res = upgradeEverythingCountry(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleWithdrawNpt = () => {
    if (!gameState) return;
    const res = withdrawFromNpt(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playWarDeclaration();
    setGameState(res.state);
  };

  const handleRequestRomanianConvoy = () => {
    if (!gameState) return;
    const res = requestRomanianConvoy(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
    setGameState(res.state);
  };

  const handleSecedeFromUnion = () => {
    if (!gameState) return;
    const res = secedeFromUnion(gameState, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playClick();
    setGameState(res.state);
  };

  const handleInviteToUnion = (targetId: string) => {
    if (!gameState) return;
    const res = inviteToUnion(gameState, targetId, lang);
    setGameState(res.state);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playBuildOrRecruit();
  };

  const handleLaunchMeteorStrike = (targetId: string) => {
    if (!gameState) return;
    const res = launchOrbitalMeteorStrike(gameState, targetId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playCannonSalvo();
    setGameState(res.state);
  };

  const handleLaunchCosmicMegaBomb = (targetId: string) => {
    if (!gameState) return;
    const res = launchCosmicMegaBomb(gameState, targetId, lang);
    if (res.error) {
      pushToastError(res.error);
      return;
    }
    soundEngine.playCannonSalvo();
    setGameState(res.state);
  };

  const handleDismissNotification = useCallback((id: string) => {
    setGameState((prev) =>
      prev ? { ...prev, notifications: prev.notifications.filter((n) => n.id !== id) } : prev,
    );
  }, []);

  const handleLoadSavedGame = (loaded: GameState) => {
    const isSpec = loaded.gameMode === 'bot_spectator';
    setGameMode(loaded.gameMode ?? 'player');
    setGameState({ ...loaded, simPaused: true });
    const cap = isSpec
      ? null
      : Object.values(loaded.provinces).find((p) => p.ownerId === loaded.playerCountryId) ?? null;
    setSelectedProvinceId(cap?.id ?? null);
    setInspectedCountryId(isSpec ? '616' : loaded.playerCountryId === '616' ? '276' : '616');
    setActiveDrawer(null);
    setScreen('playing');
  };

  const summaries = useMemo(
    () => (gameState ? computeCountrySummaries(gameState) : {}),
    [gameState],
  );

  const playerCapitalWeather = useMemo(() => {
    if (!gameState) return 'sunny' as const;
    const targetOwner =
      gameState.gameMode === 'bot_spectator' ? '616' : gameState.playerCountryId;
    const cap =
      Object.values(gameState.provinces).find(
        (p) => p.ownerId === targetOwner && p.isCapital,
      ) ?? Object.values(gameState.provinces).find((p) => p.ownerId === targetOwner);
    return cap?.weather ?? 'sunny';
  }, [gameState]);

  const pendingModsCount = useMemo(
    () => mods.filter((m) => m.status === 'pending_approval').length,
    [mods],
  );
  const activeModsCount = useMemo(
    () => mods.filter((m) => m.status === 'approved' && m.enabled).length,
    [mods],
  );

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#050914]"
      style={uiZoom !== 100 ? { zoom: uiZoom / 100 } : undefined}
    >
      {screen === 'splash' && (
        <SplashScreen t={t} onContinue={() => transitionScreen('menu')} />
      )}

      {screen === 'menu' && (
        <MainMenu
          account={account}
          gameMode={gameMode}
          onSelectGameMode={setGameMode}
          selectedScenario={selectedScenario}
          onSelectScenario={setSelectedScenario}
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          aiAggressiveness={aiAggressiveness}
          onSelectAiAggressiveness={handleChangeAiAggressiveness}
          selectedCountryId={selectedCountryId}
          onSelectCountryId={setSelectedCountryId}
          uiMode={uiMode}
          onSelectUiMode={handleChangeUiMode}
          peacefulStartEnabled={peacefulStartEnabled}
          onTogglePeacefulStart={handleTogglePeacefulStart}
          natoArticle5Enabled={natoArticle5Enabled}
          onToggleNatoArticle5={handleToggleNatoArticle5}
          provinceScaleMode={provinceScaleMode}
          onSelectProvinceScaleMode={setProvinceScaleMode}
          continentModelId={continentModelId}
          onSelectContinentModelId={setContinentModelId}
          openingWarTargetId={openingWarTargetId}
          onSelectOpeningWarTargetId={setOpeningWarTargetId}
          customNation={customNation}
          onOpenCustomNation={() => setCustomNationOpen(true)}
          onStartCampaign={() => startCampaign()}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenLoad={() => setSaveLoadOpen(true)}
          onOpenModsWorkshop={() => setModsOpen(true)}
          pendingModsCount={pendingModsCount}
          workshopMods={mods}
          onToggleWorkshopMod={(modId) => handleChangeMods(toggleApprovedMod(mods, modId))}
          onModerateWorkshopMod={(modId, action) =>
            handleChangeMods(moderateCommunityMod(mods, modId, action))
          }
          savedCustomScenarios={savedCustomScenarios}
          onLaunchSavedCustomScenario={(cfg) =>
            startCampaign(cfg.baseScenarioId, selectedCountryId, selectedDifficulty, gameMode, cfg)
          }
          onDeleteSavedCustomScenario={handleDeleteSavedCustomScenario}
          onStartWorldConquest={() => {
            setSelectedDifficulty('world_conquest');
            startCampaign(selectedScenario, selectedCountryId, 'world_conquest', 'player');
          }}
          onOpenScenarioEditor={() => setScenarioEditorOpen(true)}
          onOpenLeaderboard={() => {
            setLeaderboardInitialTab('hall_of_fame');
            setLeaderboardOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenTutorial={() => setTutorialOpen(true)}
          onChangeLang={handleChangeLang}
          t={t}
          lang={lang}
          effectiveTier={effectiveTier}
          fpsCap={fpsCap}
          bgPaused={anyBlockingModalOpen}
        />
      )}

      {screen === 'playing' && gameState && (
        <div className="relative w-full h-full flex flex-col overflow-hidden">
          <TopHudBar
            gameState={gameState}
            summaries={summaries}
            capitalWeather={playerCapitalWeather}
            account={account}
            t={t}
            lang={lang}
            muted={muted}
            effectiveTier={effectiveTier}
            fpsCap={fpsCap}
            uiMode={uiMode}
            mapOverlayMode={mapOverlayMode}
            brushSelectMode={brushSelectMode}
            onToggleBrushSelect={() => setBrushSelectMode((v) => !v)}
            activeModsCount={activeModsCount}
            onOpenModsWorkshop={() => setModsOpen(true)}
            autoPilotCountdownSec={autoPilotCountdownSec}
            onChangeMapOverlay={setMapOverlayMode}
            onChangeUiMode={handleChangeUiMode}
            fpsDomRef={fpsDomRef}
            onToggleSimPause={handleToggleSimPause}
            onSetSimSpeed={handleSetSimSpeed}
            onToggleAutoPilot={handleToggleAutoPilot}
            onOpenBudgetDrawer={() => handleToggleDrawer('budget')}
            onOpenTechTree={() => setTechTreeOpen(true)}
            onOpenLeaderboard={() => {
              setLeaderboardInitialTab('powers');
              setLeaderboardOpen(true);
            }}
            onFocusCapital={handleFocusPlayerCapital}
            onToggleMute={handleToggleMute}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenSaveLoad={() => setSaveLoadOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenTutorial={() => setTutorialOpen(true)}
            onBackToMenu={() => setScreen('menu')}
          />

          <MobileCommandHud
            gameState={gameState}
            summaries={summaries}
            selectedProvinceId={selectedProvinceId}
            marchMode={marchMode}
            muted={muted}
            mapOverlayMode={mapOverlayMode}
            autoPilotCountdownSec={autoPilotCountdownSec}
            onChangeMapOverlay={setMapOverlayMode}
            onToggleSimPause={handleToggleSimPause}
            onSetSimSpeed={handleSetSimSpeed}
            onToggleAutoPilot={handleToggleAutoPilot}
            onSetMarchMode={setMarchMode}
            onRecruit={handleRecruit}
            onBuild={handleBuild}
            onAssimilate={handleAssimilate}
            onDevelopProvince={handleDevelopProvince}
            onIssueOrder={handleIssueOrder}
            onDiplomacy={handleDiplomacy}
            onOpenPeaceConference={(enemyId) => setPeaceEnemyId(enemyId)}
            onOpenTechTree={() => setTechTreeOpen(true)}
            onOpenSpaceOcean={() => setSpaceOceanOpen(true)}
            onOpenCouncil={() => setCouncilOpen(true)}
            onOpenBudgetDrawer={() => handleToggleDrawer('budget')}
            onOpenLeaderboard={() => {
              setLeaderboardInitialTab('powers');
              setLeaderboardOpen(true);
            }}
            onOpenSaveLoad={() => setSaveLoadOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenTutorial={() => setTutorialOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            onToggleMute={handleToggleMute}
            onBackToMenu={() => setScreen('menu')}
            t={t}
            lang={lang}
          />

          {/* Full-Bleed Edge-to-Edge AoH3 World Map Viewport */}
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <WorldMapCanvas
              key={gameState.gameId ?? `${gameState.scenarioId}_${gameState.playerCountryId}`}
              state={gameState}
              lang={lang}
              selectedProvinceId={selectedProvinceId}
              marchSourceProvinceId={marchMode ? selectedProvinceId : null}
              mapOverlayMode={mapOverlayMode}
              brushSelectMode={brushSelectMode}
              onToggleBrushSelect={() => setBrushSelectMode((v) => !v)}
              onBrushQueueMove={handleBrushQueueMove}
              onSelectProvince={handleSelectProvince}
              onSelectCity={(cityId) => setSelectedCityId(cityId)}
              onToggleStraitBlockade={handleToggleStraitBlockade}
              activeBattles={activeBattles}
              perfMode={perfMode}
              effectiveTier={effectiveTier}
              fpsCap={fpsCap}
              onLowFpsDetected={() => setAutoDowngradeSteps((s) => Math.min(2, s + 1))}
              focusTarget={focusTarget}
              fpsDomRef={fpsDomRef}
              modalOpen={anyBlockingModalOpen}
            />

            {/* Floating +XP Popups */}
            <XpPopupLayer popups={gameState.xpPopups ?? []} />

            {/* Opposite RIGHT-Side Space / Mars Dock */}
            <RightSpaceDock
              state={gameState}
              onOpenSpaceOcean={() => setSpaceOceanOpen(true)}
              t={t}
            />

            {/* Left Vertical AoH3 Command Rail */}
            <LeftToolbar
              activeDrawer={activeDrawer}
              isSpectator={gameState.gameMode === 'bot_spectator'}
              onToggleDrawer={handleToggleDrawer}
              onOpenTechTree={() => setTechTreeOpen(true)}
              onOpenCouncilModal={() => setCouncilOpen(true)}
              t={t}
            />

            {/* Left Slide-Out Management Drawer */}
            <LeftSlideDrawer
              activeDrawer={activeDrawer}
              onClose={() => setActiveDrawer(null)}
              state={gameState}
              summaries={summaries}
              inspectedCountryId={inspectedCountryId}
              onSelectCountry={handleSelectCountryFromPanel}
              onDiplomacy={handleDiplomacy}
              onAdjustRelations={handleAdjustRelations}
              onExtendedDiplomacy={handleExtendedDiplomacy}
              onSetVassalTribute={handleSetVassalTribute}
              onOpenPeaceConference={(enemyId) => setPeaceEnemyId(enemyId)}
              onDeploySpy={handleDeploySpy}
              onLaunchSpySatellite={handleLaunchSpySatellite}
              onBlackOp={handleBlackOp}
              onStrategicStrike={handleStrategicStrike}
              onDesignCustomUnit={handleDesignCustomUnit}
              onToggleStraitBlockade={handleToggleStraitBlockade}
              onOpenLeaderboard={() => {
                setLeaderboardInitialTab('chronicle');
                setLeaderboardOpen(true);
              }}
              onSetTaxRate={handleSetTaxRate}
              onUpdateBudgetSliders={handleUpdateBudgetSliders}
              onTakeLoan={handleTakeLoan}
              onRepayLoan={handleRepayLoan}
              onTradeMarket={handleTradeMarket}
              onBuildMegaproject={handleBuildMegaproject}
              onAppointMinister={handleAppointMinister}
              onChangeIdeology={handleChangeIdeology}
              onVoteCouncil={handleVoteCouncil}
              onCancelOrder={handleCancelOrder}
              onBuildWarhead={handleBuildWarhead}
              onRecruitGeneral={handleRecruitGeneral}
              onResurrectFaith={handleResurrectFaith}
              onReformEmpire={handleReformEmpire}
              onUnlockLegacyPerk={handleUnlockLegacyPerk}
              onSetNationalLaw={handleSetNationalLaw}
              onHoldMilitaryParade={handleHoldMilitaryParade}
              onDeclareWarOnAll={handleDeclareWarOnAll}
              onUpgradeEverything={handleUpgradeEverything}
              onMassBuild={handleMassBuild}
              onWithdrawNpt={handleWithdrawNpt}
              onRequestRomanianConvoy={handleRequestRomanianConvoy}
              onSecedeFromUnion={handleSecedeFromUnion}
              onInviteToUnion={handleInviteToUnion}
              onOpenCustomizeLive={() => setCustomNationOpen(true)}
              onOpenTreasuryModal={() => setTreasuryOpen(true)}
              t={t}
              lang={lang}
            />

            {/* Bottom AoH3 Province Inspector Bar */}
            {selectedProvinceId && gameState.gameMode === 'player' && (
              <BottomProvinceBar
                state={gameState}
                selectedProvinceId={selectedProvinceId}
                marchTargetId={marchTargetId}
                marchMode={marchMode}
                hasLeftDrawerOpen={activeDrawer !== null}
                uiMode={uiMode}
                onSetMarchMode={setMarchMode}
                onOpenCityRecon={(cityId) => setSelectedCityId(cityId)}
                onClose={() => setSelectedProvinceId(null)}
                onBuild={handleBuild}
                onRecruit={handleRecruit}
                onAssimilate={handleAssimilate}
                onReconstructCity={handleReconstructCity}
                onDevelop={handleDevelopProvince}
                onPlunder={handlePlunderProvince}
                onSendMissionaries={handleSendMissionaries}
                onMoveMainCapital={handleMoveMainCapital}
                onRallyArmies={handleRallyArmies}
                onIssueOrder={handleIssueOrder}
                onCancelOrder={handleCancelOrder}
                t={t}
                lang={lang}
              />
            )}

            {/* Speaking Voice Tactical AI Advisor */}
            <TacticalAdvisorWidget
              state={gameState}
              enabled={advisorEnabled}
              onToggle={handleToggleAdvisor}
              voiceEnabled={voiceEnabled}
              onToggleVoice={handleToggleVoice}
              muted={muted}
              lang={lang}
              t={t}
              effectiveTier={effectiveTier}
            />
          </div>

          <NotificationStack
            notifications={gameState.notifications}
            activeBattles={activeBattles}
            onDismiss={handleDismissNotification}
            pauseHint={t.pauseNotificationHint}
          />

          <TreasuryModal
            isOpen={treasuryOpen}
            onClose={() => setTreasuryOpen(false)}
            state={gameState}
            onSetTaxRate={handleSetTaxRate}
            onTakeLoan={handleTakeLoan}
            onRepayLoan={handleRepayLoan}
            t={t}
            effectiveTier={effectiveTier}
          />

          <TechTreeModal
            isOpen={techTreeOpen}
            onClose={() => setTechTreeOpen(false)}
            state={gameState}
            onResearchNode={handleResearchTechNode}
            onPlanPath={handlePlanTechPath}
            onClearQueue={handleClearTechQueue}
            t={t}
            lang={lang}
            effectiveTier={effectiveTier}
          />

          <SpaceOceanModal
            isOpen={spaceOceanOpen}
            onClose={() => setSpaceOceanOpen(false)}
            state={gameState}
            onFundColony={handleFundColony}
            onLaunchMeteorStrike={handleLaunchMeteorStrike}
            onLaunchCosmicMegaBomb={handleLaunchCosmicMegaBomb}
            t={t}
            lang={lang}
            effectiveTier={effectiveTier}
          />

          <GeopoliticsCouncilModal
            isOpen={councilOpen}
            onClose={() => setCouncilOpen(false)}
            state={gameState}
            onAppointMinister={handleAppointMinister}
            onChangeIdeology={handleChangeIdeology}
            onVoteCouncil={handleVoteCouncil}
            onTradeResource={handleTradeMarket}
            onBuildMegaproject={handleBuildMegaproject}
            t={t}
            lang={lang}
            effectiveTier={effectiveTier}
          />

          <RandomEventModal
            event={gameState.pendingEvent}
            effectiveTier={effectiveTier}
            onChoose={handleResolveEvent}
            t={t}
          />

          <GameOverModal
            state={gameState}
            t={t}
            lang={lang}
            effectiveTier={effectiveTier}
            onContinueEternal={handleContinueEternalEmpire}
            onPlayAgain={() =>
              startCampaign(
                gameState.scenarioId,
                gameState.playerCountryId === '__SPECTATOR__' ? '616' : gameState.playerCountryId,
                gameState.difficulty,
                gameState.gameMode,
              )
            }
            onBackToMenu={() => setScreen('menu')}
          />

          <WarDeclarationModal
            state={gameState}
            onResolve={handleResolveWarPrompt}
            effectiveTier={effectiveTier}
          />

          <PeaceConferenceModal
            isOpen={Boolean(peaceEnemyId)}
            enemyId={peaceEnemyId}
            state={gameState}
            onClose={() => setPeaceEnemyId(null)}
            onSignTreaty={handleSignPeaceTreaty}
            t={t}
            effectiveTier={effectiveTier}
          />

          <CityReconModal
            city={selectedCityId ? getCityById(selectedCityId) : null}
            onClose={() => setSelectedCityId(null)}
            lang={lang}
            t={t}
            effectiveTier={effectiveTier}
          />
        </div>
      )}

      {/* Shared Modals */}
      <CustomNationModal
        isOpen={customNationOpen}
        onClose={() => setCustomNationOpen(false)}
        initialValue={customNation}
        onSaveNation={(cfg) => {
          setCustomNation(cfg);
          if (screen === 'playing' && gameState && cfg) {
            const liveRes = customizePlayerNationLive(
              gameState,
              { displayName: cfg.name, color: cfg.colorHex, flag: cfg.flag },
              lang,
            );
            if (!liveRes.error) {
              setGameState(liveRes.state);
            }
          }
          setCustomNationOpen(false);
        }}
        t={t}
        lang={lang}
        effectiveTier={effectiveTier}
      />

      <ScenarioEditorModal
        isOpen={scenarioEditorOpen}
        onClose={() => setScenarioEditorOpen(false)}
        baseScenarioId={selectedScenario}
        onLaunchCustom={(cfg) => {
          handleSaveCustomScenario(cfg);
          startCampaign(cfg.baseScenarioId, selectedCountryId, selectedDifficulty, gameMode, cfg);
        }}
        t={t}
        lang={lang}
        effectiveTier={effectiveTier}
      />

      <LeaderboardChronicleModal
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        state={screen === 'playing' ? gameState : null}
        initialTab={leaderboardInitialTab}
        effectiveTier={effectiveTier}
        lang={lang}
        t={t}
      />

      <AccountModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        account={account}
        onAccountChange={setAccount}
        t={t}
        lang={lang}
        effectiveTier={effectiveTier}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        onChangeLang={handleChangeLang}
        perfMode={perfMode}
        onChangePerfMode={handleChangePerfMode}
        fpsCap={fpsCap}
        onChangeFpsCap={handleChangeFpsCap}
        effectiveTier={effectiveTier}
        muted={muted}
        onToggleMute={handleToggleMute}
        advisorEnabled={advisorEnabled}
        onToggleAdvisor={handleToggleAdvisor}
        voiceEnabled={voiceEnabled}
        onToggleVoice={handleToggleVoice}
        uiMode={uiMode}
        onChangeUiMode={handleChangeUiMode}
        uiZoom={uiZoom}
        onChangeUiZoom={handleChangeUiZoom}
        peacefulStartEnabled={gameState ? gameState.peacefulStartEnabled : peacefulStartEnabled}
        onTogglePeacefulStart={handleTogglePeacefulStart}
        natoArticle5Enabled={
          gameState ? gameState.natoArticle5Enabled !== false : natoArticle5Enabled
        }
        onToggleNatoArticle5={handleToggleNatoArticle5}
        aiAggressiveness={gameState ? gameState.aiAggressiveness : aiAggressiveness}
        onChangeAiAggressiveness={handleChangeAiAggressiveness}
        quietCornerAlerts={gameState ? gameState.quietCornerAlerts !== false : quietCornerAlerts}
        onToggleQuietCornerAlerts={handleToggleQuietCornerAlerts}
        t={t}
      />

      <ModsWorkshopModal
        isOpen={modsOpen}
        onClose={() => setModsOpen(false)}
        mods={mods}
        onChangeMods={handleChangeMods}
        lang={lang}
        t={t}
        effectiveTier={effectiveTier}
      />

      <SaveLoadModal
        isOpen={saveLoadOpen}
        onClose={() => setSaveLoadOpen(false)}
        account={account}
        currentState={screen === 'playing' ? gameState : null}
        onLoadState={handleLoadSavedGame}
        t={t}
        effectiveTier={effectiveTier}
      />

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        t={t}
        effectiveTier={effectiveTier}
      />
    </div>
  );
}
