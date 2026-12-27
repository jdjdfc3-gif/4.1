import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  ChevronUp,
  Cog,
  Download,
  Globe,
  Minus,
  Plus,
  Radio,
  Rocket,
  RotateCcw,
  Shield,
  Square,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import type { MajorCity } from '../data/cities';
import { UI_COPY, type AiDifficulty, type Language } from '../data/content';
import type { FormableNationDef } from '../data/formablesData';
import {
  AIRCRAFT_PROJECTS,
  AT_TRAIN_MANPOWER,
  CITY_DEFENSE_FLAT_COST,
  computeInitialEconomy,
  CRITICAL_LAW_TRUST_THRESHOLD,
  DIVISION_TRAIN_SECONDS,
  findConflictingActivePolicy,
  FOCUS_DURATION_DAYS,
  FOCUS_TREES_BY_IDEOLOGY,
  getActivePolicyModifiers,
  getAntiTankTechLevel,
  getCitySlotLimits,
  getDroneRangeWorldPx,
  getEconomyBreakdown,
  getEffectiveSpyLevel,
  getNextAntiTankCost,
  getNextFactoryBuildCost,
  getNextInfantryCost,
  getNextTankCost,
  getTankTechLevel,
  getTrustModifiers,
  getUnlockedMissileTiers,
  HOUSING_MANPOWER_REWARD,
  IDEOLOGY_BUFFS,
  IDEOLOGY_CHANGE_COST_MONEY,
  IDEOLOGY_CHANGE_COST_PP,
  INFANTRY_TRAIN_MANPOWER,
  LAW_REPEAL_TRUST_PENALTY,
  MAX_ACTIVE_LAWS,
  MAX_FOCUS_CHOICES,
  MISSILE_SPECS,
  PORT_BUILD_COST,
  RESEARCH_TREE,
  sanitizeActivePolicies,
  SHIP_PROJECTS,
  TANK_TRAIN_MANPOWER,
  TILE_PROJECT_COSTS,
  isCountryUnsupplied,
  TRUCE_DURATION_DAYS,
  type ActiveTruce,
  type ActiveWar,
  type CountryEconomyState,
  type DroneProjectSpec,
  type MissileTier,
  type FocusNode,
  type IdeologyId,
  type LandDivisionType,
  type PolicyItem,
  type ResearchBranch,
  type StrategyPanelId,
  type TechNode,
} from '../data/strategyData';
import {
  ALLIANCE_REJECTION_REASONS,
  buildWorldAiBrain,
  areCountriesGeographicallyClose,
  areIdeologiesCompatible,
  areIdeologiesHostile,
  evaluateAllianceProposal,
  getInitialRelationOpinion,
  MAX_ALLIANCES,
  runAiTick,
  type WorldAiBrainState,
} from '../game/aiController';
import {
  createInitialWorldWars,
  evaluatePressureVerdict,
  getCountryIdeology,
  RADICAL_IDEOLOGIES,
  type PressureVerdictResult,
} from '../data/ideologiesData';
import { MICROSTATE_IDS } from './CountrySelectModal';
import {
  CanvasWorldMap,
  REGION_TARGETS,
  type MapColorMode,
} from '../map/CanvasWorldMap';
import {
  buildVoronoiWorldMap,
  type CountryData,
  type GeneratedVoronoiWorld,
  type TerrainType,
  type VoronoiProvince,
} from '../map/provinceGenerator';
import {
  addTruce,
  areCountriesAllied,
  areCountriesAtWar,
  buildWorldAdjacency,
  declareWar,
  hasActiveTruce,
  registerAttackOrder,
  resolveDailyCombat,
  type ActiveBattle,
} from '../map/combatSystem';
import {
  executeForceCapitulation,
  isCapitalControlledBy,
  spawnSeparatistState,
  triggerCivilSplitOnCapitalLoss,
} from '../game/civilWarSystem';
import {
  AllianceResponseModal,
  DiplomaticOfferModal,
  type AllianceResponsePayload,
  type DiplomaticDeclineSelection,
  type DiplomaticOffer,
} from './DiplomaticOfferModal';
import {
  buildCountryAdjacency,
  canIssueDivisionOrder,
  createDivisionUnit,
  evacuateDivisionsFromFormerAlly,
  findNearestFreeFriendlyProvince,
  findProvincePath,
  getProvinceById,
  isProvinceOccupied,
  spawnWorldDivisions,
  syncDivisionTechStats,
  type DivisionUnit,
} from '../map/divisionMovement';
import {
  recordGameLoss,
  recordGameWin,
  type PlayerProfile,
} from '../services/profileService';
import type {
  LobbyState,
  MpClientOrder,
  MpSpeed,
  MultiplayerSession,
} from '../services/multiplayerService';
import { playSubtleClick } from '../utils/sound';
import { CountrySelectModal } from './CountrySelectModal';
import { InternalStateModal } from './InternalStateModal';
import { StrategyHUD } from './StrategyHUD';
import { AirforcePanel } from './panels/AirforcePanel';
import { ArmyPanel } from './panels/ArmyPanel';
import { DiplomacyPanel } from './panels/DiplomacyPanel';
import { GovernmentPanel } from './panels/GovernmentPanel';
import { PortsPanel } from './panels/PortsPanel';
import { ProductionPanel } from './panels/ProductionPanel';
import { ResearchPanel } from './panels/ResearchPanel';
import { TileProjectsModal } from './panels/TileProjectsModal';
import { DroneWorkshopPanel } from './panels/DroneWorkshopPanel';
import { DroneLauncherPanel } from './panels/DroneLauncherPanel';
import {
  consumeFpvOnEnemyKill,
  getDroneRegionCluster,
  getDroneTypeTechLevel,
  getTotalDroneCount,
  stepDroneGroupsDaily,
  type DroneCounts,
  type DroneGroup,
} from '../game/droneSystem';
import {
  AIRFIELD_BUILD_COST,
  getAircraftClassAndTier,
  getAirfieldMaxCapFromTechs,
  getAirfieldRangeKm,
  getAirfieldUpgradeCost,
  INITIAL_BUILT_AIRFIELD_LEVEL,
  MAX_AIRFIELD_LEVEL,
  NUCLEAR_RADIUM_COST,
  stepAirSquadronsDaily,
  type AirSquadronGroup,
} from '../game/airforceSystem';
import { CityPanel } from './panels/CityPanel';
import { AdminMenuModal } from './AdminMenuModal';
import { NavalSquadronInspector } from './NavalSquadronInspector';
import { WorldNewsModal } from './panels/WorldNewsModal';
import {
  createOpeningNewsIssue,
  createWorldNewsTracker,
  evaluateWorldRecordNews,
  generateCapitulationNews,
  generateCaptureNews,
  generateDiplomacyNews,
  generateEconomyNews,
  generateEncirclementNews,
  generateUpheavalNews,
  generateWarSatireNews,
  type WorldNewsIssue,
} from '../game/worldNewsSystem';
import {
  buildWaterGrid,
  checkCapitalBombardAllowed,
  computeCutOffCityFactoryLoss,
  computePortCutOffDivisionIds,
  createShipUnit,
  disembarkDivisionFromSquadron,
  embarkDivisionOnSquadron,
  findBestWaterPointNearProvince,
  findCoastalLandProvincesForSquadron,
  findEmbarkablePortProvincesForSquadron,
  findFreeWaterRoute,
  getBattleshipBombardRangeProvinces,
  getSquadronFreeCapacity,
  hasProvinceBuiltPort,
  isProvinceCoastal,
  isProvincePortCity,
  isWorldXYWater,
  NAVAL_DOCK_DISTANCE,
  pickBestAmphibiousPortTarget,
  resolveDailyNavalCombat,
  spawnInitialWorldFleets,
  type NavalSquadron,
  type ShipUnit,
  type WaterGrid,
} from '../map/navalSystem';
import { getCityInfrastructure } from '../data/cities';

const ADMIN_INFINITE_TREASURY = 999_999_999;

function applyTechCompletion(
  prev: CountryEconomyState,
  techIds: string[]
): CountryEconomyState {
  const completedSet = new Set(prev.completedTechs);
  let researchSpeedPct = prev.researchSpeedPct;
  let factoryProdPct = prev.factoryProdPct;
  let dailyManpower = prev.dailyManpower;
  let manpower = prev.manpower;
  let housingDecayDays = prev.housingDecayDays;

  for (const tid of techIds) {
    if (completedSet.has(tid)) continue;
    completedSet.add(tid);
    if (tid.startsWith('ind_fact_')) factoryProdPct += 12;
    if (tid.startsWith('ind_intel_')) researchSpeedPct += 4;
    const reward = HOUSING_MANPOWER_REWARD[tid];
    if (reward) {
      dailyManpower += reward.daily;
      manpower += reward.burst;
      housingDecayDays = 0;
    }
  }

  return {
    ...prev,
    completedTechs: [...completedSet],
    researchSpeedPct,
    factoryProdPct,
    dailyManpower,
    manpower,
    housingDecayDays,
    labs: prev.labs.map((lab) =>
      lab.techId && completedSet.has(lab.techId)
        ? { ...lab, techId: null, progressDays: 0, totalDays: 0 }
        : lab
    ),
  };
}

interface WorldMapViewProps {
  language: Language;
  soundEnabled: boolean;
  musicEnabled?: boolean;
  aiDifficulty: AiDifficulty;
  profile?: PlayerProfile;
  mpSession?: MultiplayerSession | null;
  mpLobbyState?: LobbyState | null;
  onOpenProfile?: () => void;
  onLeaveMultiplayer?: () => void;
  onLanguageChange: (language: Language) => void;
  onToggleMusic?: () => void;
  onMusicMoodChange?: (mood: 'peace' | 'war') => void;
  onOpenSettings: () => void;
  onBackToMenu: () => void;
}

function formatCoord(lon: number, lat: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${ns} ${Math.abs(lon).toFixed(1)}°${ew}`;
}

function terrainLabel(type: TerrainType, copy: (typeof UI_COPY)['en']): string {
  switch (type) {
    case 'coast':
      return copy.terrainCoast;
    case 'plains':
      return copy.terrainPlains;
    case 'hills':
      return copy.terrainHills;
    case 'highlands':
      return copy.terrainHighlands;
    case 'mountains':
      return copy.terrainMountains;
  }
}

export function WorldMapView({
  language,
  soundEnabled,
  musicEnabled = true,
  aiDifficulty,
  profile,
  mpSession = null,
  mpLobbyState = null,
  onOpenProfile,
  onLeaveMultiplayer,
  onLanguageChange,
  onToggleMusic,
  onMusicMoodChange,
  onOpenSettings,
  onBackToMenu,
}: WorldMapViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const mapEngineRef = useRef<CanvasWorldMap | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const copy = UI_COPY[language];

  const [worldData, setWorldData] = useState<GeneratedVoronoiWorld | null>(null);
  const [buildError, setBuildError] = useState(false);
  const [hoveredCountry, setHoveredCountry] = useState<CountryData | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<VoronoiProvince | null>(null);
  const [hoveredCity, setHoveredCity] = useState<MajorCity | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<VoronoiProvince | null>(null);
  const [selectedCity, setSelectedCity] = useState<MajorCity | null>(null);
  const [colorMode, setColorMode] = useState<MapColorMode>('political');
  const [reliefDepth, setReliefDepth] = useState(65);
  const [activeRegion, setActiveRegion] = useState<keyof typeof REGION_TARGETS>('world');
  const [dockOpen, setDockOpen] = useState(true);

  // Country selection, economy simulation & right-side panels
  const [countrySelectOpen, setCountrySelectOpen] = useState(true);
  const [internalStateOpen, setInternalStateOpen] = useState(false);
  const [govInitialTab, setGovInitialTab] = useState<'focuses' | 'formables' | 'policies'>('focuses');
  const [playerCountry, setPlayerCountry] = useState<CountryData | null>(null);
  const [economy, setEconomy] = useState<CountryEconomyState | null>(null);
  const [activePanel, setActivePanel] = useState<StrategyPanelId | null>(null);
  const [researchBranchTarget, setResearchBranchTarget] = useState<ResearchBranch>('industry');
  const [paused, setPaused] = useState(true);
  const [gameSpeed, setGameSpeed] = useState<1 | 2 | 5>(1);
  const lastSeparatismDayRef = useRef<number>(-999);
  const lowTrustStreakDaysRef = useRef<number>(0);
  const warMomentumRef = useRef<number>(0);
  const lastTrustEvalDayRef = useRef<number>(0);
  const lastFactoryCountRef = useRef<number | null>(null);
  const lastEconProfitRef = useRef<number>(0);

  // 2.5D divisions, HOI4 movement & direct foreign-country diplomacy selection
  const [divisions, setDivisions] = useState<DivisionUnit[]>([]);
  const [selectedDivisionId, setSelectedDivisionId] = useState<string | null>(null);
  const [diplomacyTargetId, setDiplomacyTargetId] = useState<string | null>(null);
  const [moveNotice, setMoveNotice] = useState<string | null>(null);
  const [wars, setWars] = useState<ActiveWar[]>([]);
  const [truces, setTruces] = useState<ActiveTruce[]>([]);
  const [diplomaticOffer, setDiplomaticOffer] = useState<DiplomaticOffer | null>(null);
  const [lastVerdict, setLastVerdict] = useState<{
    warId: string;
    result: PressureVerdictResult;
  } | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInfiniteMoney, setAdminInfiniteMoney] = useState(false);
  const [adminInstantResearch, setAdminInstantResearch] = useState(false);
  const [newsIssues, setNewsIssues] = useState<WorldNewsIssue[]>(() => [createOpeningNewsIssue(0)]);
  const [matchOutcome, setMatchOutcome] = useState<{
    result: 'victory' | 'defeat';
    opponentName: string;
  } | null>(null);
  const recordedOutcomeKeysRef = useRef<Set<string>>(new Set());
  const newsTrackerRef = useRef(createWorldNewsTracker());
  const pausedBeforeNewsRef = useRef<boolean>(false);

  const playerAdjacency = useMemo(
    () => (playerCountry ? buildCountryAdjacency(playerCountry) : null),
    [playerCountry]
  );

  const playerCountryRef = useRef<CountryData | null>(null);
  const playerAdjacencyRef = useRef<Map<number, number[]> | null>(null);
  const worldDataRef = useRef<GeneratedVoronoiWorld | null>(null);
  const languageRef = useRef<Language>(language);
  const aiDifficultyRef = useRef<AiDifficulty>(aiDifficulty);
  const aiBrainRef = useRef<WorldAiBrainState | null>(null);
  const divisionsRef = useRef<DivisionUnit[]>(divisions);
  const selectedDivisionIdRef = useRef<string | null>(selectedDivisionId);
  const warsRef = useRef<ActiveWar[]>(wars);
  const trucesRef = useRef<ActiveTruce[]>(truces);
  const civilSplitDoneRef = useRef<Set<string>>(new Set());
  const pausedBeforeOfferRef = useRef<boolean>(false);
  const diplomaticOfferRef = useRef<DiplomaticOffer | null>(null);
  const lastGlobalOfferAtMsRef = useRef<number>(0);
  const countryOfferCooldownUntilRef = useRef<Record<string, number>>({});
  const [allianceCooldowns, setAllianceCooldowns] = useState<Record<string, number>>({});
  const [allianceResponse, setAllianceResponse] = useState<AllianceResponsePayload | null>(null);
  const playerCapturedProvincesRef = useRef<number>(0);
  const offeredKeysRef = useRef<Set<string>>(new Set());
  const economyRef = useRef<CountryEconomyState | null>(economy);
  const getAlliedPairsForPlayer = (): ReadonlySet<string> => {
    const pairs = new Set<string>();
    const pId = playerCountryRef.current?.id;
    const rels = economyRef.current?.relations;
    if (!pId || !rels) return pairs;
    const bloc: string[] = [pId];
    for (const [cid, rel] of Object.entries(rels)) {
      if (rel?.status === 'alliance') bloc.push(cid);
    }
    for (let i = 0; i < bloc.length; i++) {
      for (let j = i + 1; j < bloc.length; j++) {
        pairs.add(`${bloc[i]}:${bloc[j]}`);
        pairs.add(`${bloc[j]}:${bloc[i]}`);
      }
    }
    return pairs;
  };
  const [battles, setBattles] = useState<ActiveBattle[]>([]);
  const battlesRef = useRef<ActiveBattle[]>([]);
  const worldAdjRef = useRef<Map<number, number[]> | null>(null);
  const waterGridRef = useRef<WaterGrid | null>(null);
  const [navalSquadrons, setNavalSquadrons] = useState<NavalSquadron[]>([]);
  const navalSquadronsRef = useRef<NavalSquadron[]>([]);
  const [selectedSquadronId, setSelectedSquadronId] = useState<string | null>(null);
  const selectedSquadronIdRef = useRef<string | null>(null);
  const [inspectedSquadronId, setInspectedSquadronId] = useState<string | null>(null);
  const [inCombatSquadronIds, setInCombatSquadronIds] = useState<string[]>([]);
  const [lastDockedPortName, setLastDockedPortName] = useState<string | null>(null);
  const dockHandlerRef = useRef<((squadronId: string, provinceId: number) => void) | null>(null);
  const finalizeDockRef = useRef<((arrived: Array<{ squadronId: string; provinceId: number }>) => void) | null>(null);
  const [droneGroups, setDroneGroups] = useState<DroneGroup[]>([]);
  const droneGroupsRef = useRef<DroneGroup[]>([]);
  const [selectedDroneGroupId, setSelectedDroneGroupId] = useState<string | null>(null);
  const selectedDroneGroupIdRef = useRef<string | null>(null);
  const [droneDeployMode, setDroneDeployMode] = useState<{
    launcherTileKey: string;
    counts: DroneCounts;
    rangeKm: number;
    targetProvinceId: number | null;
    regionProvinceIds: number[];
  } | null>(null);
  const [airSquadrons, setAirSquadrons] = useState<AirSquadronGroup[]>([]);
  const airSquadronsRef = useRef<AirSquadronGroup[]>([]);
  const [selectedAirportProvinceId, setSelectedAirportProvinceId] = useState<number | null>(null);
  const [airDeployMode, setAirDeployMode] = useState<{
    airfieldProvinceId: number;
    planeId: string;
    count: number;
    rangeKm: number;
    nukeOrder: boolean;
    targetProvinceId: number | null;
    regionProvinceIds: number[];
  } | null>(null);
  const [missileLaunchMode, setMissileLaunchMode] = useState<{
    launcherTileKey: string;
    tier: MissileTier;
    rangeKm: number;
    targetProvinceId: number | null;
    splashProvinceIds: number[];
  } | null>(null);
  const adminInfiniteMoneyRef = useRef(false);
  const adminInstantResearchRef = useRef(false);
  const adminUnlockedRef = useRef(false);
  const savedTreasuryRef = useRef<number | null>(null);

  useEffect(() => {
    adminInfiniteMoneyRef.current = adminInfiniteMoney;
  }, [adminInfiniteMoney]);

  useEffect(() => {
    trucesRef.current = truces;
  }, [truces]);

  useEffect(() => {
    adminInstantResearchRef.current = adminInstantResearch;
  }, [adminInstantResearch]);

  useEffect(() => {
    adminUnlockedRef.current = adminUnlocked;
  }, [adminUnlocked]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    aiDifficultyRef.current = aiDifficulty;
  }, [aiDifficulty]);

  useEffect(() => {
    playerCountryRef.current = playerCountry;
  }, [playerCountry]);

  useEffect(() => {
    playerAdjacencyRef.current = playerAdjacency;
  }, [playerAdjacency]);

  useEffect(() => {
    worldDataRef.current = worldData;
  }, [worldData]);

  useEffect(() => {
    divisionsRef.current = divisions;
    mapEngineRef.current?.setDivisions(divisions);
  }, [divisions]);

  useEffect(() => {
    selectedDivisionIdRef.current = selectedDivisionId;
    mapEngineRef.current?.setSelectedDivisionId(selectedDivisionId);
  }, [selectedDivisionId]);

  useEffect(() => {
    navalSquadronsRef.current = navalSquadrons;
    mapEngineRef.current?.setNavalSquadrons(navalSquadrons);
  }, [navalSquadrons]);

  useEffect(() => {
    selectedSquadronIdRef.current = selectedSquadronId;
    mapEngineRef.current?.setSelectedSquadronId(selectedSquadronId);
    if (!selectedSquadronId) {
      setInspectedSquadronId(null);
      mapEngineRef.current?.setBombardRangeProvinceIds(new Set());
    }
  }, [selectedSquadronId]);

  useEffect(() => {
    droneGroupsRef.current = droneGroups;
    mapEngineRef.current?.setDroneGroups(droneGroups);
  }, [droneGroups]);

  useEffect(() => {
    airSquadronsRef.current = airSquadrons;
    mapEngineRef.current?.setAirSquadrons(airSquadrons);
  }, [airSquadrons]);

  useEffect(() => {
    selectedDroneGroupIdRef.current = selectedDroneGroupId;
    mapEngineRef.current?.setSelectedDroneGroupId(selectedDroneGroupId);
  }, [selectedDroneGroupId]);

  // Recompute 2-3 hex Battleship shore bombardment highlights whenever selection, position, or wars change
  useEffect(() => {
    const engine = mapEngineRef.current;
    const wData = worldDataRef.current;
    const wAdj = worldAdjRef.current;
    const player = playerCountryRef.current;
    if (!engine || !wData || !wAdj || !player || !selectedSquadronId) {
      engine?.setBombardRangeProvinceIds(new Set());
      return;
    }
    const sq = navalSquadrons.find((s) => s.id === selectedSquadronId);
    if (!sq || sq.countryId !== player.id) {
      engine.setBombardRangeProvinceIds(new Set());
      return;
    }
    const enemyIds = new Set<string>();
    for (const w of wars) {
      if (w.status !== 'active') continue;
      if (w.aggressorId === player.id) enemyIds.add(w.defenderId);
      else if (w.defenderId === player.id) enemyIds.add(w.aggressorId);
    }
    const rangeIds = getBattleshipBombardRangeProvinces(sq, wData, wAdj, enemyIds);
    engine.setBombardRangeProvinceIds(rangeIds);
  }, [selectedSquadronId, navalSquadrons, wars, playerCountry]);

  useEffect(() => {
    warsRef.current = wars;
    const activePlayerId = playerCountryRef.current?.id;
    const enemyIds: string[] = [];
    if (activePlayerId) {
      for (const w of wars) {
        if (w.status !== 'active') continue;
        if (w.aggressorId === activePlayerId) enemyIds.push(w.defenderId);
        else if (w.defenderId === activePlayerId) enemyIds.push(w.aggressorId);
      }
    }
    mapEngineRef.current?.setWarEnemyIds(enemyIds);
  }, [wars, playerCountry]);

  useEffect(() => {
    battlesRef.current = battles;
    mapEngineRef.current?.setBattles(battles);
  }, [battles]);

  useEffect(() => {
    economyRef.current = economy;
    const alliedIds: string[] = [];
    if (economy?.relations) {
      for (const [cid, rel] of Object.entries(economy.relations)) {
        if (rel?.status === 'alliance') alliedIds.push(cid);
      }
    }
    mapEngineRef.current?.setAlliedCountryIds(alliedIds);
  }, [economy]);

  // Auto-dismiss short movement notice
  useEffect(() => {
    if (!moveNotice) return;
    const t = window.setTimeout(() => setMoveNotice(null), 2600);
    return () => window.clearTimeout(t);
  }, [moveNotice]);

  // Build real-coastline Voronoi world map asynchronously after mount
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      try {
        const built = buildVoronoiWorldMap();
        if (!cancelled) {
          setWorldData(built);
          worldAdjRef.current = buildWorldAdjacency(built);
          waterGridRef.current = buildWaterGrid(built);
          const initialDivs = spawnWorldDivisions(built, worldAdjRef.current);
          divisionsRef.current = initialDivs;
          setDivisions(initialDivs);
          const initialFleets = spawnInitialWorldFleets(built, waterGridRef.current);
          navalSquadronsRef.current = initialFleets;
          setNavalSquadrons(initialFleets);
          // Initialize active world wars & Bot AI neighbor brain
          const initWars = createInitialWorldWars(built.countries);
          warsRef.current = initWars;
          setWars(initWars);
          aiBrainRef.current = buildWorldAiBrain(built);
        }
      } catch (err) {
        console.error('Failed to build world Voronoi map:', err);
        if (!cancelled) setBuildError(true);
      }
    }, 24);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Mount CanvasWorldMap engine once worldData is ready
  useEffect(() => {
    if (!worldData || !mountRef.current) return;
    const engine = new CanvasWorldMap(mountRef.current, worldData, language, {
      onHoverProvince: (country, province, city) => {
        setHoveredCountry(country);
        setHoveredProvince(province);
        setHoveredCity(city);
      },
      onSelectProvince: (country, province, city) => {
        const activePlayer = playerCountryRef.current;
        const provCountryId = province?.countryId ?? null;
        const provOwnerId = province?.owner ?? null;
        const isOwnedByPlayer =
          !!activePlayer &&
          (provCountryId === activePlayer.id ||
            provOwnerId === activePlayer.id ||
            (!province && country?.id === activePlayer.id));
        // STRICT GUARD: own native or conquered hexes NEVER open Diplomacy for another country!
        if (isOwnedByPlayer) {
          setSelectedCountry(activePlayer);
          setSelectedProvince(province);
          setSelectedCity(city);
          if (province) {
            setSelectedDivisionId(null);
            playSubtleClick(soundEnabledRef.current);
          }
          return;
        }
        const liveOwnerId = provCountryId ?? provOwnerId ?? country?.id ?? null;
        if (liveOwnerId && activePlayer && liveOwnerId !== activePlayer.id) {
          const clickedIsAllied =
            economyRef.current?.relations[liveOwnerId]?.status === 'alliance';
          const clickedIsAtWar = areCountriesAtWar(
            warsRef.current,
            activePlayer.id,
            liveOwnerId
          );
          // Do NOT auto-open Diplomacy when clicking a Military Ally or War Enemy hex
          // (so players can move troops seamlessly; open Diplomacy tab manually to manage them).
          if (clickedIsAllied || clickedIsAtWar) {
            setSelectedCountry(country);
            setSelectedProvince(province);
            setSelectedCity(city);
            if (province) {
              setSelectedDivisionId(null);
              playSubtleClick(soundEnabledRef.current);
            }
            return;
          }
          setSelectedCountry(null);
          setSelectedProvince(null);
          setSelectedCity(null);
          setSelectedDivisionId(null);
          setDiplomacyTargetId(liveOwnerId);
          setActivePanel('diplomacy');
          playSubtleClick(soundEnabledRef.current);
          return;
        }
        setSelectedCountry(country);
        setSelectedProvince(province);
        setSelectedCity(city);
        if (province) {
          setSelectedDivisionId(null);
          playSubtleClick(soundEnabledRef.current);
        }
      },
      onSelectDivision: (division) => {
        setSelectedDivisionId(division?.id ?? null);
        if (division) {
          setSelectedCountry(null);
          setSelectedProvince(null);
          setSelectedCity(null);
          setSelectedSquadronId(null);
          playSubtleClick(soundEnabledRef.current);
        }
      },
      onSelectSquadron: (squadron) => {
        setSelectedSquadronId(squadron?.id ?? null);
        setInspectedSquadronId(null);
        if (squadron) {
          setSelectedDivisionId(null);
          setSelectedCountry(null);
          setSelectedProvince(null);
          setSelectedCity(null);
          playSubtleClick(soundEnabledRef.current);
        }
      },
      onInspectSquadron: (squadron) => {
        setInspectedSquadronId((prev) => (prev === squadron.id ? null : squadron.id));
        playSubtleClick(soundEnabledRef.current);
      },
      onSelectDroneTargetProvince: (provinceId) => {
        const wData = worldDataRef.current;
        const wAdj = worldAdjRef.current;
        const regionIds =
          wData && wAdj ? getDroneRegionCluster(wData, wAdj, provinceId, 6) : [provinceId];
        setDroneDeployMode((curr) =>
          curr ? { ...curr, targetProvinceId: provinceId, regionProvinceIds: regionIds } : null
        );
        setAirDeployMode((curr) =>
          curr ? { ...curr, targetProvinceId: provinceId, regionProvinceIds: regionIds } : null
        );
        setMissileLaunchMode((curr) =>
          curr ? { ...curr, targetProvinceId: provinceId, splashProvinceIds: [] } : null
        );
        playSubtleClick(soundEnabledRef.current);
      },
      onSelectDroneGroup: (group) => {
        setSelectedDroneGroupId(group?.id ?? null);
        if (group) {
          setSelectedDivisionId(null);
          setSelectedSquadronId(null);
          setSelectedCountry(null);
          setSelectedProvince(null);
          setSelectedCity(null);
          playSubtleClick(soundEnabledRef.current);
        }
      },
      onOrderMoveSquadron: (squadronId, wx, wy) => {
        const wData = worldDataRef.current;
        const wGrid = waterGridRef.current;
        if (!wData || !wGrid) return;
        const sq = navalSquadronsRef.current.find((s) => s.id === squadronId);
        if (!sq || sq.countryId !== playerCountryRef.current?.id) return;
        if (!isWorldXYWater(wData, wx, wy)) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? 'Кораблі можуть рухатися лише по синій воді!'
              : 'Ships can only sail on blue water!'
          );
          return;
        }
        const waypoints = findFreeWaterRoute(wData, wGrid, sq.wx, sq.wy, wx, wy);
        if (!waypoints || waypoints.length === 0) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? 'Немає вільного морського шляху в обхід суші'
              : 'No clear open-water route around land'
          );
          return;
        }
        const first = waypoints[0];
        const facing: 1 | -1 = first.x < sq.wx ? -1 : 1;
        setNavalSquadrons((prev) =>
          prev.map((s) =>
            s.id === squadronId
              ? {
                  ...s,
                  targetCellKey: null,
                  path: [],
                  waypoints,
                  stepProgress: 0,
                  facing,
                  dockAtProvinceId: null,
                }
              : s
          )
        );
        playSubtleClick(soundEnabledRef.current);
      },
      onOrderDockSquadron: (squadronId, provinceId) => {
        dockHandlerRef.current?.(squadronId, provinceId);
      },
      onBombardProvince: (squadronId, targetProvinceId) => {
        const wData = worldDataRef.current;
        const wAdj = worldAdjRef.current;
        if (!wData || !wAdj) return;
        const sq = navalSquadronsRef.current.find((s) => s.id === squadronId);
        const targetProv = getProvinceById(wData, targetProvinceId);
        if (!sq || !targetProv) return;

        // STRICT CAPITAL PROTECTION RULE against Battleship shore bombardment!
        const capCheck = checkCapitalBombardAllowed(targetProv, wData, wAdj);
        if (!capCheck.allowed) {
          setMoveNotice(
            languageRef.current === 'uk' ? capCheck.reasonUk ?? '' : capCheck.reasonEn ?? ''
          );
          return;
        }

        const bbCount = sq.ships.filter((s) => s.canShoreBombard && s.hp > 0).length;
        if (bbCount === 0) return;
        const dmg = Math.min(45, bbCount * 16);
        let hits = 0;
        setDivisions((prev) =>
          prev
            .map((d) => {
              if (
                d.provinceId === targetProvinceId &&
                areCountriesAtWar(warsRef.current, sq.countryId, d.countryId)
              ) {
                hits += 1;
                return { ...d, hp: Math.max(0, d.hp - dmg) };
              }
              return d;
            })
            .filter((d) => d.hp > 0)
        );
        if (hits > 0 && targetProv.countryId !== sq.countryId) {
          const navalIssue = generateUpheavalNews(
            newsTrackerRef.current,
            wData,
            'naval_strike',
            sq.countryId,
            targetProv.countryId,
            (economyRef.current?.gameDateDays ?? 0) + 1
          );
          if (navalIssue) {
            setNewsIssues((prev) => [navalIssue, ...prev].slice(0, 40));
          }
        }
        playSubtleClick(soundEnabledRef.current);
        setMoveNotice(
          languageRef.current === 'uk'
            ? hits > 0
              ? `Залп лінкорів (×${bbCount})! Уражено дивізій: ${hits} (-${dmg} HP кожній)`
              : `Залп лінкорів (×${bbCount}) по гексу виконано (ворожих дивізій не виявлено)`
            : hits > 0
              ? `Battleship salvo (×${bbCount}) hit ${hits} division(s) for -${dmg} HP!`
              : `Battleship salvo (×${bbCount}) hit the tile (no enemy divisions present)`
        );
      },
      onOrderMoveDivision: (divisionId, targetProvinceId) => {
        const adj = playerAdjacencyRef.current;
        const wAdj = worldAdjRef.current;
        const wData = worldDataRef.current;
        if (!adj || !wData) return;

        const targetProv = getProvinceById(wData, targetProvinceId);
        const currentDivs = divisionsRef.current;
        const targetDiv = currentDivs.find((d) => d.id === divisionId);
        if (!targetDiv || !targetProv) return;

        // STRICT LOCK: cannot redirect divisions while in active combat or auto-retreating!
        const orderCheck = canIssueDivisionOrder(targetDiv);
        if (!orderCheck.allowed) {
          setMoveNotice(
            orderCheck.reason === 'in_combat'
              ? languageRef.current === 'uk'
                ? 'Дивізія зараз у бою — наказ переміщення заблоковано!'
                : 'Division is locked in combat — cannot move until battle ends!'
              : languageRef.current === 'uk'
                ? 'Дивізія відступає — змінити маршрут відступу неможливо!'
                : 'Division is retreating — cannot redirect its retreat route!'
          );
          return;
        }

        // In P2P multiplayer, clients forward orders to the authoritative host
        if (mpSession?.role === 'client' && playerCountryRef.current) {
          mpSession.clientSendOrder(playerCountryRef.current.id, {
            kind: 'move_division',
            divisionId,
            targetProvinceId,
          });
        }

        const alliedPairs = getAlliedPairsForPlayer();
        const targetOwnerId = targetProv.owner || targetProv.countryId;
        const isAlliedTargetHex = areCountriesAllied(
          targetDiv.countryId,
          targetOwnerId,
          alliedPairs
        );
        const isWarEnemyHex =
          !isAlliedTargetHex &&
          areCountriesAtWar(warsRef.current, targetDiv.countryId, targetOwnerId);
        const enemiesOnTarget = currentDivs.filter(
          (d) =>
            d.provinceId === targetProvinceId &&
            !areCountriesAllied(targetDiv.countryId, d.countryId, alliedPairs) &&
            areCountriesAtWar(warsRef.current, targetDiv.countryId, d.countryId)
        );

        // Direct flank/frontal attack if clicking an adjacent enemy-occupied hex during war!
        if (wAdj && enemiesOnTarget.length > 0) {
          const directNeighbors = wAdj.get(targetDiv.provinceId) ?? [];
          if (directNeighbors.includes(targetProvinceId)) {
            const nextBattles = registerAttackOrder(
              battlesRef.current,
              targetDiv,
              targetProvinceId,
              wData,
              wAdj,
              currentDivs,
              warsRef.current,
              alliedPairs
            );
            battlesRef.current = nextBattles;
            setBattles(nextBattles);
            const activeB = nextBattles.find(
              (b) =>
                b.defenderProvinceId === targetProvinceId &&
                b.attackerCountryId === targetDiv.countryId
            );
            // Keep attacker on its own hex while fighting & face toward the enemy
            const facing: 1 | -1 = targetProv.seedX < targetDiv.x ? -1 : 1;
            setDivisions((prev) =>
              prev.map((d) =>
                d.id === divisionId
                  ? { ...d, path: [], targetProvinceId: null, stepProgress: 0, facing }
                  : d
              )
            );
            playSubtleClick(soundEnabledRef.current);
            if (activeB) {
              setMoveNotice(
                languageRef.current === 'uk'
                  ? activeB.flankDirections >= 2
                    ? `ФЛАНГ ×${activeB.flankDirections} (+${activeB.flankBonusPct}% шкоди) · Шанс ${activeB.winProbabilityPct}%`
                    : `Бій розпочато · Шанс перемоги ${activeB.winProbabilityPct}%`
                  : activeB.flankDirections >= 2
                    ? `FLANK ×${activeB.flankDirections} (+${activeB.flankBonusPct}% dmg) · ${activeB.winProbabilityPct}% win`
                    : `Battle started · ${activeB.winProbabilityPct}% win chance`
              );
            }
            return;
          }
        }

        // Enforce strict step-by-step front-line progression:
        // Intermediate hexes MUST be owned by the moving country (cannot skip THROUGH enemy or neutral hexes!).
        // To reach the center of an enemy nation, armies MUST capture border hexes sequentially!
        // STRICT NO-STACKING: forbid moving onto a friendly hex already occupied by another division!
        if (!isWarEnemyHex && isProvinceOccupied(currentDivs, targetProvinceId, divisionId)) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? 'Цей гекс уже зайнятий іншою дивізією (максимум 1 дивізія на гекс)!'
              : 'That hex is already occupied by another division (max 1 per hex)!'
          );
          return;
        }

        // ALWAYS use global world adjacency so divisions can walk seamlessly across newly captured hexes!
        const graph = wAdj ?? adj;
        const canTraverse = (provId: number) => {
          const p = wData.provinces[provId];
          if (!p) return false;
          const pOwnerId = p.owner || p.countryId;
          if (pOwnerId === targetDiv.countryId) return true;
          return areCountriesAllied(targetDiv.countryId, pOwnerId, alliedPairs);
        };
        const path = findProvincePath(graph, targetDiv.provinceId, targetProvinceId, canTraverse);
        if (!path) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? isWarEnemyHex
                ? 'Не можна пройти наскрізь у тил ворога — захоплюйте прикордонні гекси по черзі!'
                : 'Немає сухопутного шляху між цими провінціями'
              : isWarEnemyHex
                ? 'Cannot bypass enemy front lines — capture border hexes sequentially!'
                : 'No land route between these provinces'
          );
          return;
        }
        if (path.length === 0) return;
        const firstProv = getProvinceById(wData, path[0]);
        const facing: 1 | -1 = firstProv && firstProv.seedX < targetDiv.x ? -1 : 1;
        playSubtleClick(soundEnabledRef.current);
        setDivisions((prev) =>
          prev.map((d) =>
            d.id === divisionId
              ? {
                  ...d,
                  targetProvinceId,
                  path,
                  stepProgress: 0,
                  facing,
                }
              : d
          )
        );
        if (isAlliedTargetHex) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? 'Союзний прохід: дивізія прямує на підтримку без захоплення провінції.'
              : 'Allied access: division moving as friendly support without capturing the hex.'
          );
        }
      },
    });
    mapEngineRef.current = engine;
    // Immediately sync pre-spawned starting divisions, fleets & adjacency onto the canvas engine!
    if (worldAdjRef.current) {
      engine.setWorldAdjacency(worldAdjRef.current);
    }
    engine.setDivisions(divisionsRef.current);
    engine.setNavalSquadrons(navalSquadronsRef.current);
    engine.setDroneGroups(droneGroupsRef.current);
    engine.setBattles(battlesRef.current);
    engine.setSelectedDivisionId(selectedDivisionIdRef.current);
    engine.setSelectedDroneGroupId(selectedDroneGroupIdRef.current);
    if (economyRef.current?.relations) {
      const mountAllies: string[] = [];
      for (const [cid, rel] of Object.entries(economyRef.current.relations)) {
        if (rel?.status === 'alliance') mountAllies.push(cid);
      }
      engine.setAlliedCountryIds(mountAllies);
    }
    if (playerCountryRef.current) {
      engine.setActivePlayerCountry(playerCountryRef.current.id, false);
    }
    return () => {
      engine.dispose();
      mapEngineRef.current = null;
    };
    // Mount once per generated worldData; live language updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldData]);

  // Propagate language changes immediately without rebuilding map geometry
  useEffect(() => {
    mapEngineRef.current?.setLanguage(language);
  }, [language]);

  // Slower, deliberate daily simulation tick when unpaused
  useEffect(() => {
    if (paused || !economy) return;
    const intervalMs = gameSpeed === 5 ? 480 : gameSpeed === 2 ? 1150 : 2400;
    const id = window.setInterval(() => {
      setEconomy((prev) => {
        if (!prev) return prev;
        const b = getEconomyBreakdown(prev);
        const speedMult = 1 + b.totalResearchPct / 100;
        const completedSet = new Set(prev.completedTechs);
        let researchSpeedBonus = prev.researchSpeedPct;
        let factoryProdBonus = prev.factoryProdPct;
        let nextDailyManpower = prev.dailyManpower;
        let nextManpower = prev.manpower;
        let nextHousingDecay = Math.min(60, prev.housingDecayDays + 0.65);

        const nextLabs = prev.labs.map((lab) => {
          if (!lab.techId) return lab;
          const nextProg = lab.progressDays + speedMult;
          if (nextProg >= lab.totalDays) {
            if (!completedSet.has(lab.techId)) {
              completedSet.add(lab.techId);
              if (lab.techId.startsWith('ind_fact_')) factoryProdBonus += 12;
              if (lab.techId.startsWith('ind_intel_')) researchSpeedBonus += 4;
              // Upgrading Housing resets diminishing-returns decay & grants burst reserve!
              const housingReward = HOUSING_MANPOWER_REWARD[lab.techId];
              if (housingReward) {
                nextDailyManpower += housingReward.daily;
                nextManpower += housingReward.burst;
                nextHousingDecay = 0;
              }
            }
            return { ...lab, techId: null, progressDays: 0, totalDays: 0 };
          }
          return { ...lab, progressDays: nextProg };
        });

        const nextShipQueue: CountryEconomyState['shipQueue'] = [];
        const nextDocked = [...prev.dockedShips];
        let nextNavyUpkeep = prev.navyUpkeep;
        for (const item of prev.shipQueue) {
          if (item.daysLeft <= 1) {
            const existing = nextDocked.find((s) => s.id === item.id);
            if (existing) existing.count += 1;
            else nextDocked.push({ id: item.id, name: item.name, count: 1 });
            const spec = SHIP_PROJECTS.find((sp) => sp.id === item.id);
            if (spec) nextNavyUpkeep += spec.upkeep;
          } else {
            nextShipQueue.push({ ...item, daysLeft: item.daysLeft - 1 });
          }
        }

        // Radium passively accrues once at least one Radium Lab has been placed
        const nextRadium = prev.hasRadiumAccess ? prev.radium + Math.max(1, b.radiumLabsCount) : prev.radium;

        // Advance Drone Workshop Build Queue (speed scales with workshop level & allocated factories)
        const droneSpeedStep = b.droneInfra.isProducing
          ? Math.max(1, b.droneInfra.workshopMult)
          : 1;
        const nextDroneQueue: CountryEconomyState['droneQueue'] = [];
        const baseStockByType: DroneCounts = {
          fpv: prev.droneStockByType?.fpv ?? 0,
          interceptor: prev.droneStockByType?.interceptor ?? 0,
          bomber: prev.droneStockByType?.bomber ?? 0,
        };
        const nextStockByType: DroneCounts = {
          fpv: baseStockByType.fpv + (b.dronesDaily ?? 0),
          interceptor: baseStockByType.interceptor,
          bomber: baseStockByType.bomber,
        };
        for (const item of prev.droneQueue ?? []) {
          const nextDays = item.daysLeft - droneSpeedStep;
          if (nextDays <= 0) {
            const dType = item.droneType ?? 'fpv';
            nextStockByType[dType] = (nextStockByType[dType] ?? 0) + item.count;
          } else {
            nextDroneQueue.push({ ...item, daysLeft: nextDays });
          }
        }
        const totalDroneStock =
          Math.round(
            (nextStockByType.fpv + nextStockByType.interceptor + nextStockByType.bomber) * 10
          ) / 10;

        // Daily Aviation production (1 factory = 0.125 aircraft/day)
        const nextAircraftStock: Record<string, number> = { ...(prev.aircraftStockById ?? {}) };
        let nextSelectedAircraftId = prev.selectedProductionAircraftId ?? null;
        if ((b.aircraftDaily ?? 0) > 0) {
          const unlockedIds = AIRCRAFT_PROJECTS.filter((p) => completedSet.has(p.id)).map((p) => p.id);
          if (unlockedIds.length > 0) {
            if (!nextSelectedAircraftId || !unlockedIds.includes(nextSelectedAircraftId)) {
              nextSelectedAircraftId = unlockedIds[0];
            }
            nextAircraftStock[nextSelectedAircraftId] =
              Math.round(((nextAircraftStock[nextSelectedAircraftId] ?? 0) + b.aircraftDaily) * 1000) /
              1000;
          }
        }

        // Daily Ballistic Missile production (EXACTLY 1 factory = 0.1 missile/day)
        const nextMissileStock: Record<MissileTier, number> = {
          1: prev.missileStockByTier?.[1] ?? 0,
          2: prev.missileStockByTier?.[2] ?? 0,
          3: prev.missileStockByTier?.[3] ?? 0,
        };
        let nextSelectedMissileTier: MissileTier | null = prev.selectedProductionMissileTier ?? null;
        if ((b.missileDaily ?? 0) > 0) {
          const unlockedTiers = getUnlockedMissileTiers([...completedSet]);
          if (unlockedTiers.length > 0) {
            if (!nextSelectedMissileTier || !unlockedTiers.includes(nextSelectedMissileTier)) {
              nextSelectedMissileTier = unlockedTiers[0];
            }
            nextMissileStock[nextSelectedMissileTier] =
              Math.round(((nextMissileStock[nextSelectedMissileTier] ?? 0) + b.missileDaily) * 1000) /
              1000;
          }
        }

        // Advance active National Focus timer (locks other focuses while studying)
        let nextActiveFocus = prev.activeFocus ?? null;
        let nextCompletedFocuses = prev.completedFocuses;
        let focusPPBonus = 0;
        let focusDailyPPBonus = 0;
        let focusStabilityBonus = 0;
        let focusTaxBonus = 0;
        let focusAttackBonus = 0;
        let focusDefenseBonus = 0;
        let focusTrainBonus = 0;
        let focusInfluenceBonus = 0;
        if (nextActiveFocus) {
          const remaining = nextActiveFocus.daysLeft - 1;
          if (remaining <= 0) {
            const finishedFocus = (FOCUS_TREES_BY_IDEOLOGY[prev.ideology] ?? []).find(
              (f) => f.id === nextActiveFocus!.id
            );
            if (finishedFocus && !nextCompletedFocuses.includes(finishedFocus.id)) {
              nextCompletedFocuses = [...nextCompletedFocuses, finishedFocus.id];
              focusPPBonus = finishedFocus.apply.ppBonus ?? 0;
              focusDailyPPBonus = finishedFocus.apply.dailyPPBonus ?? 0;
              focusStabilityBonus = finishedFocus.apply.stabilityBonus ?? 0;
              researchSpeedBonus += finishedFocus.apply.researchSpeedBonus ?? 0;
              factoryProdBonus += finishedFocus.apply.factoryProdBonus ?? 0;
              focusTaxBonus = finishedFocus.apply.taxBonusPct ?? 0;
              focusAttackBonus = finishedFocus.apply.infAttackBonus ?? 0;
              focusDefenseBonus = finishedFocus.apply.infDefenseBonus ?? 0;
              focusTrainBonus = finishedFocus.apply.trainSpeedPct ?? 0;
              focusInfluenceBonus = finishedFocus.apply.influenceBonus ?? 0;
            }
            nextActiveFocus = null;
          } else {
            nextActiveFocus = { ...nextActiveFocus, daysLeft: remaining };
          }
        }

        // Compute factories halted at 0% in cut-off non-port white-dot cities
        const wDataEcon = worldDataRef.current;
        const wAdjEcon = worldAdjRef.current;
        const engineEcon = mapEngineRef.current;
        let nextInactiveFactories = prev.inactiveFactories ?? 0;
        let nextCutOffCityIds = prev.cutOffCityIds ?? [];
        if (wDataEcon && wAdjEcon && engineEcon) {
          const allPortIds = engineEcon.getDefaultPortProvinceIds();
          for (const [ck, cb] of Object.entries(prev.cityBuilds)) {
            if (cb?.portBuilt) allPortIds.add(Number(ck));
          }
          const loss = computeCutOffCityFactoryLoss(
            wDataEcon,
            wAdjEcon,
            prev.countryId,
            engineEcon.getAllCityProvinceIds(),
            allPortIds,
            prev.cityBuilds,
            prev.totalFactories
          );
          nextInactiveFactories = loss.inactiveFactories;
          nextCutOffCityIds = loss.cutOffCityIds;
        }

        return {
          ...prev,
          gameDateDays: prev.gameDateDays + 1,
          inactiveFactories: nextInactiveFactories,
          cutOffCityIds: nextCutOffCityIds,
          treasury: adminInfiniteMoneyRef.current
            ? ADMIN_INFINITE_TREASURY
            : prev.treasury + b.profit,
          manpower: nextManpower + b.effectiveDailyManpower,
          dailyManpower: nextDailyManpower,
          housingDecayDays: nextHousingDecay,
          politicalPower: prev.politicalPower + b.effectiveDailyPP + focusPPBonus,
          dailyPP: prev.dailyPP + focusDailyPPBonus,
          stability: Math.max(0, Math.min(100, prev.stability + focusStabilityBonus)),
          infantryEquipmentStock:
            Math.round((prev.infantryEquipmentStock + b.equipmentDaily) * 10) / 10,
          droneStock: totalDroneStock,
          droneStockByType: {
            fpv: Math.round(nextStockByType.fpv * 10) / 10,
            interceptor: Math.round(nextStockByType.interceptor * 10) / 10,
            bomber: Math.round(nextStockByType.bomber * 10) / 10,
          },
          droneQueue: nextDroneQueue,
          aircraftStockById: nextAircraftStock,
          selectedProductionAircraftId: nextSelectedAircraftId,
          missileStockByTier: nextMissileStock,
          selectedProductionMissileTier: nextSelectedMissileTier,
          completedTechs: [...completedSet],
          labs: nextLabs,
          completedFocuses: nextCompletedFocuses,
          activeFocus: nextActiveFocus,
          shipQueue: nextShipQueue,
          dockedShips: nextDocked,
          navyUpkeep: nextNavyUpkeep,
          researchSpeedPct: researchSpeedBonus,
          factoryProdPct: factoryProdBonus,
          taxBonusPct: prev.taxBonusPct + focusTaxBonus,
          armyAttackPct: prev.armyAttackPct + focusAttackBonus,
          armyDefensePct: prev.armyDefensePct + focusDefenseBonus,
          trainSpeedPct: prev.trainSpeedPct + focusTrainBonus,
          influenceBonus: prev.influenceBonus + focusInfluenceBonus,
          protectionDaysLeft: Math.max(0, prev.protectionDaysLeft - 1),
          sabotageDaysLeft: Math.max(0, (prev.sabotageDaysLeft ?? 0) - 1),
          peopleTrust: (() => {
            const nextDay = prev.gameDateDays + 1;
            const curTrust = prev.peopleTrust ?? 78;
            lastEconProfitRef.current = b.profit;
            if (lastFactoryCountRef.current === null) {
              lastFactoryCountRef.current = prev.totalFactories;
            }
            // Update trust gradually every 3 game days from real war course & economy (ZERO penalty just for declaring/being at war)
            if (nextDay - lastTrustEvalDayRef.current < 3) {
              return curTrust;
            }
            lastTrustEvalDayRef.current = nextDay;

            let delta = 0;

            // 1. War course factor (captures/city takes/enemy kills vs losses)
            const mom = warMomentumRef.current;
            if (mom >= 0.5) {
              delta += Math.min(3.2, 0.45 + mom * 0.35);
            } else if (mom <= -0.5) {
              delta -= Math.min(3.5, 0.5 + Math.abs(mom) * 0.4);
            }
            warMomentumRef.current = Math.abs(mom) < 0.25 ? 0 : mom * 0.4;

            // 2. Economy state factor (prosperity vs decline / deficit / factory changes)
            const prevFactories = lastFactoryCountRef.current ?? prev.totalFactories;
            const factoryDiff = prev.totalFactories - prevFactories;
            lastFactoryCountRef.current = prev.totalFactories;
            const nextTreasury = adminInfiniteMoneyRef.current
              ? ADMIN_INFINITE_TREASURY
              : prev.treasury + b.profit;
            const hasConsumerInvestment = (prev.consumerFactories ?? 0) > 0;

            if (nextTreasury < 0 || !hasConsumerInvestment || b.profit < -250) {
              delta -= nextTreasury < 0 ? 1.8 : !hasConsumerInvestment ? 1.3 : 0.9;
            } else if (b.profit > 0 && hasConsumerInvestment) {
              delta += 0.9;
            } else if (b.profit < 0) {
              delta -= 0.4;
            }

            if (factoryDiff > 0) {
              delta += Math.min(1.2, factoryDiff * 0.5);
            } else if (factoryDiff < 0) {
              delta -= Math.min(1.8, Math.abs(factoryDiff) * 0.65);
            }

            return Math.max(0, Math.min(100, curTrust + delta));
          })(),
          radium: nextRadium,
        };
      });

      // Softer separatism check: triggers ONLY in genuine deep crisis with sustained trust < 20%
      const sepWorld = worldDataRef.current;
      const sepPlayer = playerCountryRef.current;
      const sepEcon = economyRef.current;
      const sepCurDay = (sepEcon?.gameDateDays ?? 0) + 1;
      if (sepEcon) {
        if ((sepEcon.peopleTrust ?? 78) < 20) {
          lowTrustStreakDaysRef.current += 1;
        } else {
          lowTrustStreakDaysRef.current = 0;
        }
      }
      const inDeepCrisis =
        !!sepEcon &&
        (warMomentumRef.current < -0.5 ||
          sepEcon.treasury < 0 ||
          (sepEcon.consumerFactories ?? 0) <= 0 ||
          lastEconProfitRef.current < -150);
      if (
        sepWorld &&
        sepPlayer &&
        sepEcon &&
        (sepEcon.peopleTrust ?? 78) < 20 &&
        lowTrustStreakDaysRef.current >= 18 &&
        inDeepCrisis &&
        sepCurDay - lastSeparatismDayRef.current >= 45 &&
        Math.random() < 0.04
      ) {
        const res = spawnSeparatistState({
          world: sepWorld,
          brain: aiBrainRef.current,
          parentId: sepPlayer.id,
          divisions: divisionsRef.current,
          wars: warsRef.current,
          currentDay: sepCurDay,
          language: languageRef.current,
          worldAdj: worldAdjRef.current ?? undefined,
          triggerReason: 'unrest',
        });
        if (res.spawned && res.separatistCountry) {
          lastSeparatismDayRef.current = sepCurDay;
          lowTrustStreakDaysRef.current = 0;
          mapEngineRef.current?.registerDynamicCountry(res.separatistCountry.id);
          for (const rc of res.recoloredProvinces) {
            mapEngineRef.current?.recolorProvince(rc.provinceId, rc.color, rc.oldOwnerId);
          }
          if (res.capitalProvinceId !== undefined && res.capitalCityName) {
            mapEngineRef.current?.promoteProvinceCapital(
              res.capitalProvinceId,
              res.separatistCountry,
              res.capitalCityName
            );
          }
          divisionsRef.current = res.divisions;
          setDivisions(res.divisions);
          warsRef.current = res.wars;
          setWars(res.wars);
          setEconomy((prev) =>
            prev ? { ...prev, peopleTrust: Math.min(100, (prev.peopleTrust ?? 18) + 18) } : prev
          );
          setMoveNotice(res.message);
        }
      }

      // Compute countries with ZERO supply (Military = 0 or deficit + empty equipment stock)
      const unsuppliedCountryIds = new Set<string>();
      const pCountry = playerCountryRef.current;
      const pEconSnap = economyRef.current;
      if (
        pCountry &&
        pEconSnap &&
        isCountryUnsupplied(
          pEconSnap.militaryFactories,
          pEconSnap.treasury,
          pEconSnap.infantryEquipmentStock
        )
      ) {
        unsuppliedCountryIds.add(pCountry.id);
      }
      if (aiBrainRef.current) {
        for (const [cid, ae] of aiBrainRef.current.economies) {
          if (isCountryUnsupplied(ae.militaryFactories, ae.treasury, ae.infantryEquipmentStock)) {
            unsuppliedCountryIds.add(cid);
          }
        }
      }

      // Resolve active daily RPS naval battles (DD > Sub > BB > DD, DD screens TR, drowned embarked divs!)
      if (navalSquadronsRef.current.length >= 2 && warsRef.current.length > 0) {
        const navalRes = resolveDailyNavalCombat(
          navalSquadronsRef.current,
          divisionsRef.current,
          warsRef.current,
          languageRef.current
        );
        if (
          navalRes.notices.length > 0 ||
          navalRes.sunkShipsCount > 0 ||
          navalRes.drownedDivisionsCount > 0
        ) {
          navalSquadronsRef.current = navalRes.squadrons;
          setNavalSquadrons(navalRes.squadrons);
          if (navalRes.drownedDivisionsCount > 0) {
            divisionsRef.current = navalRes.divisions;
            setDivisions(navalRes.divisions);
          }
          if (navalRes.notices.length > 0) {
            setMoveNotice(navalRes.notices[navalRes.notices.length - 1]);
          }
        }
        setInCombatSquadronIds(navalRes.engagedSquadronIds);
      } else {
        setInCombatSquadronIds((prev) => (prev.length === 0 ? prev : []));
      }

      // Compute HOI4 port-city supply cut-off & active country defense bonuses (ideology + laws + focuses)
      const wData = worldDataRef.current;
      const wAdj = worldAdjRef.current;
      const allBuiltPortIds = mapEngineRef.current?.getDefaultPortProvinceIds() ?? new Set<number>();
      if (pEconSnap) {
        for (const [ck, cb] of Object.entries(pEconSnap.cityBuilds)) {
          if (cb?.portBuilt) allBuiltPortIds.add(Number(ck));
        }
      }
      const cutOffDivisionIds =
        wData && wAdj
          ? computePortCutOffDivisionIds(wData, wAdj, divisionsRef.current, allBuiltPortIds)
          : new Set<string>();
      const countryDefenseBonusPct = new Map<string, number>();
      if (pCountry && pEconSnap) {
        const lawMods = getActivePolicyModifiers(pEconSnap.activePolicies ?? []);
        const ideoDef = IDEOLOGY_BUFFS[pEconSnap.ideology]?.armyDefensePct ?? 0;
        countryDefenseBonusPct.set(
          pCountry.id,
          (pEconSnap.armyDefensePct ?? 0) + ideoDef + lawMods.armyDefensePct
        );
      }

      // Resolve active daily land battles (HP exchange, retreats w/ limit, exhaustion, encirclements, captures!)
      if (wData && wAdj && battlesRef.current.length > 0) {
        const prevBattles = battlesRef.current;
        const provinceBunkerLevels = new Map<number, number>();
        if (economyRef.current?.tileProjects) {
          for (const [tKey, tp] of Object.entries(economyRef.current.tileProjects)) {
            if ((tp?.bunkers ?? 0) > 0) {
              provinceBunkerLevels.set(Number(tKey), tp.bunkers);
            }
          }
        }
        const combatAlliedPairs = getAlliedPairsForPlayer();
        const prevDivsSnapshot = divisionsRef.current;
        const combatRes = resolveDailyCombat(
          wData,
          wAdj,
          prevDivsSnapshot,
          prevBattles,
          warsRef.current,
          languageRef.current,
          droneGroupsRef.current,
          unsuppliedCountryIds,
          cutOffDivisionIds,
          countryDefenseBonusPct,
          provinceBunkerLevels,
          airSquadronsRef.current,
          combatAlliedPairs
        );
        // Track player division losses vs enemy division kills for patriotic war momentum
        const pIdForMom = playerCountryRef.current?.id;
        if (pIdForMom) {
          const survivingIds = new Set(combatRes.divisions.map((d) => d.id));
          for (const prevD of prevDivsSnapshot) {
            if (survivingIds.has(prevD.id)) continue;
            if (prevD.countryId === pIdForMom) {
              warMomentumRef.current -= 2;
            } else if (areCountriesAtWar(warsRef.current, pIdForMom, prevD.countryId)) {
              warMomentumRef.current += 2;
            }
          }
        }
        let nextDivs = combatRes.divisions;
        let nextWars = warsRef.current;
        let splitNotice: string | null = null;
        const curDay = (economyRef.current?.gameDateDays ?? 0) + 1;

        for (const cap of combatRes.captures) {
          mapEngineRef.current?.recolorProvince(
            cap.provinceId,
            cap.newOwnerColor,
            cap.oldOwnerCountryId
          );
          // Check for capital capture -> Civil Split (rebel splinter state + 3x economic collapse!)
          const split = triggerCivilSplitOnCapitalLoss({
            world: wData,
            brain: aiBrainRef.current,
            lostCapitalProvId: cap.provinceId,
            oldOwnerId: cap.oldOwnerCountryId,
            divisions: nextDivs,
            wars: nextWars,
            truces: trucesRef.current,
            currentDay: curDay,
            language: languageRef.current,
            alreadySplitIds: civilSplitDoneRef.current,
          });
          if (split) {
            nextDivs = split.divisions;
            nextWars = split.wars;
            splitNotice = split.message;
            mapEngineRef.current?.registerDynamicCountry(split.rebelCountry.id);
            mapEngineRef.current?.registerDynamicCountry(cap.oldOwnerCountryId);
            for (const rid of split.reassignedProvinceIds) {
              mapEngineRef.current?.recolorProvince(
                rid,
                split.rebelCountry.meta.color,
                cap.oldOwnerCountryId
              );
            }
            if (playerCountryRef.current?.id === cap.oldOwnerCountryId) {
              setEconomy((prev) =>
                prev
                  ? {
                      ...prev,
                      civilWarCollapse: true,
                      civilWarPartnerId: split.rebelCountry.id,
                    }
                  : prev
              );
            }
            const splitNews = generateUpheavalNews(
              newsTrackerRef.current,
              wData,
              'civil_split',
              split.rebelCountry.id,
              cap.oldOwnerCountryId,
              curDay
            );
            const collapseNews = generateEconomyNews(
              newsTrackerRef.current,
              wData,
              'civil_collapse',
              cap.oldOwnerCountryId,
              curDay
            );
            const extraSplit = [splitNews, collapseNews].filter(Boolean) as WorldNewsIssue[];
            if (extraSplit.length > 0) {
              setNewsIssues((prev) => [...extraSplit.reverse(), ...prev].slice(0, 40));
            }
          }
        }

        divisionsRef.current = nextDivs;
        battlesRef.current = combatRes.battles;
        setDivisions(nextDivs);
        setBattles(combatRes.battles);
        if (nextWars !== warsRef.current) {
          warsRef.current = nextWars;
          setWars(nextWars);
        }
        if (splitNotice) {
          setMoveNotice(splitNotice);
        } else {
          // Keep bottom quick toast clean: ONLY show city/territory captures, never individual unit deaths/retreats!
          const importantNotice = combatRes.notices.find((n) => n.type === 'capture');
          if (importantNotice) setMoveNotice(importantNotice.message);
        }

        // Generate World News broadsheet issues for capital/city captures, breakthroughs, encirclements & civil splits
        const capturedIssues: WorldNewsIssue[] = [];
        for (const cap of combatRes.captures) {
          const isImportantCity =
            !!wData.provinces[cap.provinceId]?.isCapital ||
            !!mapEngineRef.current?.hasCityAtProvince(cap.provinceId);
          const capWeight = isImportantCity ? 3 : 1;
          if (cap.newOwnerCountryId === playerCountryRef.current?.id) {
            playerCapturedProvincesRef.current += 1;
            warMomentumRef.current += capWeight;
          } else if (cap.oldOwnerCountryId === playerCountryRef.current?.id) {
            warMomentumRef.current -= capWeight;
          }
          capturedIssues.push(
            ...generateCaptureNews(
              newsTrackerRef.current,
              wData,
              cap.provinceId,
              cap.newOwnerCountryId,
              cap.oldOwnerCountryId,
              curDay,
              playerCountryRef.current?.id ?? null
            )
          );
        }
        for (const n of combatRes.notices) {
          if (n.type !== 'encircled_kill' || n.provinceId === undefined) continue;
          const capMatch = combatRes.captures.find((c) => c.provinceId === n.provinceId);
          const battleMatch = prevBattles.find(
            (b) => b.defenderProvinceId === n.provinceId
          );
          const victorId = capMatch?.newOwnerCountryId ?? battleMatch?.attackerCountryId;
          const loserId = capMatch?.oldOwnerCountryId ?? battleMatch?.defenderCountryId;
          if (victorId && loserId) {
            // Instant -2 FPV cost when a friendly clear-sky drone group supports destroying an enemy division
            droneGroupsRef.current = consumeFpvOnEnemyKill(
              droneGroupsRef.current,
              n.provinceId,
              victorId
            );
            const pocketIssue = generateEncirclementNews(
              newsTrackerRef.current,
              wData,
              victorId,
              loserId,
              n.provinceId,
              curDay,
              playerCountryRef.current?.id ?? null
            );
            if (pocketIssue) capturedIssues.push(pocketIssue);
          }
        }
        if (capturedIssues.length > 0) {
          setNewsIssues((prev) => [...capturedIssues.reverse(), ...prev].slice(0, 40));
        }
      } else {
        // Keep noSupply & cutOffFromPort debuffs synced on every division even during peaceful days
        let supplyChanged = false;
        const syncedDivs = divisionsRef.current.map((d) => {
          if (d.embarkedOnSquadronId) return d;
          const ns = unsuppliedCountryIds.has(d.countryId);
          const co = cutOffDivisionIds.has(d.id);
          if (!!d.noSupply !== ns || !!d.cutOffFromPort !== co) {
            supplyChanged = true;
            return { ...d, noSupply: ns, cutOffFromPort: co };
          }
          return d;
        });
        if (supplyChanged) {
          divisionsRef.current = syncedDivs;
          setDivisions(syncedDivs);
        }
      }

      // Host broadcasts authoritative daily snapshot to all connected P2P clients
      if (mpSession?.role === 'host' && wData) {
        const provincePatches = wData.provinces
          .filter((p) => p.countryId !== p.owner)
          .slice(0, 300)
          .map((p) => ({
            provinceId: p.id,
            countryId: p.countryId,
            color: p.politicalHex,
          }));
        const mpSpeed: MpSpeed = paused ? 0 : gameSpeed === 1 ? 1 : gameSpeed === 2 ? 2 : 3;
        mpSession.hostBroadcastSnapshot({
          day: (economyRef.current?.gameDateDays ?? 0) + 1,
          speed: mpSpeed,
          paused,
          divisions: divisionsRef.current,
          battles: battlesRef.current,
          droneGroups: droneGroupsRef.current,
          wars: warsRef.current,
          provincePatches,
          timestamp: Date.now(),
        });
      }

      // Daily Drone Group tick: hidden RPS air combat, clear-sky 1 FPV / 2d duty cost, and returning flight
      if (droneGroupsRef.current.length > 0) {
        const tickRes = stepDroneGroupsDaily(
          droneGroupsRef.current,
          (aId, bId) => areCountriesAtWar(warsRef.current, aId, bId),
          playerCountryRef.current?.id ?? null
        );
        droneGroupsRef.current = tickRes.groups;
        setDroneGroups(tickRes.groups);
        if (
          tickRes.returnedToPlayer.fpv > 0 ||
          tickRes.returnedToPlayer.interceptor > 0 ||
          tickRes.returnedToPlayer.bomber > 0
        ) {
          const ret = tickRes.returnedToPlayer;
          setEconomy((prev) => {
            if (!prev) return prev;
            const byType: DroneCounts = {
              fpv: (prev.droneStockByType?.fpv ?? 0) + ret.fpv,
              interceptor: (prev.droneStockByType?.interceptor ?? 0) + ret.interceptor,
              bomber: (prev.droneStockByType?.bomber ?? 0) + ret.bomber,
            };
            return {
              ...prev,
              droneStockByType: byType,
              droneStock: Math.round((byType.fpv + byType.interceptor + byType.bomber) * 10) / 10,
            };
          });
        }
      }

      // Daily Air Squadron tick: hidden-HP air battles, CAS skyBlocked status, Bomber strikes & Bomber 2 Nuclear Drops
      if (airSquadronsRef.current.length > 0) {
        const airRes = stepAirSquadronsDaily(
          airSquadronsRef.current,
          (aId, bId) => areCountriesAtWar(warsRef.current, aId, bId),
          playerCountryRef.current?.id ?? null
        );
        airSquadronsRef.current = airRes.squadrons;
        setAirSquadrons(airRes.squadrons);

        if (Object.keys(airRes.returnedToPlayer).length > 0) {
          setEconomy((prev) => {
            if (!prev) return prev;
            const nextStock = { ...(prev.aircraftStockById ?? {}) };
            let returnedCount = 0;
            for (const [pid, cnt] of Object.entries(airRes.returnedToPlayer)) {
              nextStock[pid] = (nextStock[pid] ?? 0) + cnt;
              returnedCount += cnt;
            }
            return {
              ...prev,
              aircraftStockById: nextStock,
              airCapacityUsed: Math.max(0, prev.airCapacityUsed - returnedCount),
            };
          });
        }

        if (airRes.bomberStrikes.length > 0 && wData) {
          let nukeMessage: string | null = null;
          setEconomy((prev) => {
            if (!prev) return prev;
            let nextProjects = prev.tileProjects;
            let nextCityBuilds = prev.cityBuilds;
            let nextRadium = prev.radium;
            let nextTotalFactories = prev.totalFactories;
            let nextConsumer = prev.consumerFactories;
            let changed = false;

            for (const strike of airRes.bomberStrikes) {
              const targetProv = getProvinceById(wData, strike.targetProvinceId);
              if (!targetProv) continue;
              const isOwnHit = targetProv.countryId === prev.countryId;
              if (strike.dropNuke && strike.countryId === prev.countryId && nextRadium >= NUCLEAR_RADIUM_COST) {
                nextRadium -= NUCLEAR_RADIUM_COST;
                changed = true;
                nukeMessage =
                  languageRef.current === 'uk'
                    ? `☢ Ядерний удар Bomber II по регіону ${targetProv.code}!`
                    : `☢ Bomber II Nuclear Strike on ${targetProv.code}!`;
              }
              if (isOwnHit && strike.destroyBunker) {
                for (const pid of strike.regionProvinceIds) {
                  const tk = String(pid);
                  const tp = nextProjects[tk];
                  if (tp && tp.bunkers > 0) {
                    nextProjects = {
                      ...nextProjects,
                      [tk]: { ...tp, bunkers: Math.max(0, tp.bunkers - 1) },
                    };
                    changed = true;
                    break;
                  }
                }
              }
              if (isOwnHit && strike.damageFactory) {
                for (const pid of strike.regionProvinceIds) {
                  const ck = String(pid);
                  const cb = nextCityBuilds[ck];
                  if (cb && cb.factories > 0) {
                    nextCityBuilds = {
                      ...nextCityBuilds,
                      [ck]: { ...cb, factories: Math.max(0, cb.factories - 1) },
                    };
                    nextTotalFactories = Math.max(1, nextTotalFactories - 1);
                    nextConsumer = Math.max(0, nextConsumer - 1);
                    changed = true;
                    break;
                  }
                }
              }
            }

            return changed
              ? {
                  ...prev,
                  tileProjects: nextProjects,
                  cityBuilds: nextCityBuilds,
                  radium: nextRadium,
                  totalFactories: nextTotalFactories,
                  consumerFactories: nextConsumer,
                }
              : prev;
          });
          if (nukeMessage) setMoveNotice(nukeMessage);
        }
      }

      // Sweep undefended capital captures that occurred by marching without a battle
      if (wData && warsRef.current.length > 0) {
        const curDay = (economyRef.current?.gameDateDays ?? 0) + 1;
        for (const w of warsRef.current) {
          if (w.status !== 'active' || w.isCivilWar) continue;
          for (const victimId of [w.aggressorId, w.defenderId]) {
            if (civilSplitDoneRef.current.has(victimId)) continue;
            const victim = wData.countryById.get(victimId);
            if (!victim || victim.capitalProvinceId === null) continue;
            const cap = wData.provinces[victim.capitalProvinceId];
            if (!cap || cap.countryId === victimId) continue;
            const split = triggerCivilSplitOnCapitalLoss({
              world: wData,
              brain: aiBrainRef.current,
              lostCapitalProvId: cap.id,
              oldOwnerId: victimId,
              divisions: divisionsRef.current,
              wars: warsRef.current,
              truces: trucesRef.current,
              currentDay: curDay,
              language: languageRef.current,
              alreadySplitIds: civilSplitDoneRef.current,
            });
            if (split) {
              divisionsRef.current = split.divisions;
              warsRef.current = split.wars;
              setDivisions(split.divisions);
              setWars(split.wars);
              mapEngineRef.current?.registerDynamicCountry(split.rebelCountry.id);
              mapEngineRef.current?.registerDynamicCountry(victimId);
              for (const rid of split.reassignedProvinceIds) {
                mapEngineRef.current?.recolorProvince(rid, split.rebelCountry.meta.color, victimId);
              }
              if (playerCountryRef.current?.id === victimId) {
                setEconomy((prev) =>
                  prev
                    ? { ...prev, civilWarCollapse: true, civilWarPartnerId: split.rebelCountry.id }
                    : prev
                );
              }
              const splitNews = generateUpheavalNews(
                newsTrackerRef.current,
                wData,
                'civil_split',
                split.rebelCountry.id,
                victimId,
                curDay
              );
              const collapseNews = generateEconomyNews(
                newsTrackerRef.current,
                wData,
                'civil_collapse',
                victimId,
                curDay
              );
              const extraSplit = [splitNews, collapseNews].filter(Boolean) as WorldNewsIssue[];
              if (extraSplit.length > 0) {
                setNewsIssues((prev) => [...extraSplit.reverse(), ...prev].slice(0, 40));
              }
              setMoveNotice(split.message);
            }
          }
        }
      }

      // Run autonomous Bot AI tick (economy sliders, ROI factories, multi-hex pincer attacks, wars!)
      const brain = aiBrainRef.current;
      const currEcon = economyRef.current;
      if (wData && brain && currEcon) {
        const nowMs = Date.now();
        const canOfferPopupNow =
          !diplomaticOfferRef.current &&
          nowMs - lastGlobalOfferAtMsRef.current >= 20_000;
        const aiResult = runAiTick({
          world: wData,
          worldAdj: wAdj ?? undefined,
          brain,
          difficulty: aiDifficultyRef.current,
          day: currEcon.gameDateDays + 1,
          language: languageRef.current,
          playerCountryId: playerCountryRef.current?.id ?? null,
          playerIdeology: currEcon.ideology,
          playerRelations: currEcon.relations,
          playerTradeAllies: currEcon.tradeAllies ?? [],
          wars: warsRef.current,
          truces: trucesRef.current,
          divisions: divisionsRef.current,
          canOfferDiplomaticPopup: canOfferPopupNow,
          diplomaticCooldowns: countryOfferCooldownUntilRef.current,
          nowMs,
        });

        // Register coordinated AI multi-hex pincer attack orders!
        if (wAdj && aiResult.attackOrders.length > 0) {
          let nextBattles = battlesRef.current;
          const divById = new Map(divisionsRef.current.map((d) => [d.id, d]));
          for (const ord of aiResult.attackOrders) {
            const atk = divById.get(ord.attackerId);
            if (!atk) continue;
            nextBattles = registerAttackOrder(
              nextBattles,
              atk,
              ord.defenderProvinceId,
              wData,
              wAdj,
              divisionsRef.current,
              warsRef.current,
              getAlliedPairsForPlayer()
            );
          }
          battlesRef.current = nextBattles;
          setBattles(nextBattles);
        }

        if (aiResult.divisionMoves.length > 0 || aiResult.spawnedDivisions.length > 0) {
          const moveMap = new Map(aiResult.divisionMoves.map((m) => [m.divisionId, m]));
          setDivisions((prev) => {
            const moved = prev.map((d) => {
              const mv = moveMap.get(d.id);
              if (!mv) return d;
              // HARD LOCK: AI can never overwrite path of a division currently in combat or retreating!
              if (d.inCombat || d.isRetreating) return d;
              return {
                ...d,
                targetProvinceId: mv.targetProvinceId,
                path: mv.path,
                stepProgress: 0,
                facing: mv.facing,
              };
            });
            return aiResult.spawnedDivisions.length > 0
              ? [...moved, ...aiResult.spawnedDivisions]
              : moved;
          });
        }

        if (aiResult.launchedAiShips.length > 0 && waterGridRef.current) {
          const wGrid = waterGridRef.current;
          setNavalSquadrons((prev) => {
            const next = prev.map((s) => ({ ...s, ships: [...s.ships] }));
            for (const item of aiResult.launchedAiShips) {
              const unit = createShipUnit(item.specId, `ai_${currEcon.gameDateDays}_${Math.random().toString(36).slice(2, 5)}`);
              if (!unit) continue;
              const existing = next.find((s) => s.countryId === item.countryId);
              if (existing) {
                existing.ships.push(unit);
              } else {
                const c = wData.countryById.get(item.countryId);
                const launchCells = wGrid.coastalCellsByCountry.get(item.countryId);
                if (!c || !launchCells || launchCells.length === 0) continue;
                const cell = launchCells[0];
                next.push({
                  id: `sq_ai_${c.id}_${currEcon.gameDateDays}`,
                  countryId: c.id,
                  countryColor: c.meta.color,
                  countryCode: c.meta.code,
                  cellKey: cell.key,
                  wx: cell.wx,
                  wy: cell.wy,
                  targetCellKey: null,
                  path: [],
                  waypoints: [],
                  stepProgress: 0,
                  ships: [unit],
                  facing: 1,
                });
              }
            }
            return next;
          });
        }

        if (aiResult.newWars.length > 0) {
          const curDay = currEcon.gameDateDays + 1;
          setWars((prev) => {
            let next = prev;
            for (const nw of aiResult.newWars) {
              const dup = next.some(
                (w) =>
                  w.status === 'active' &&
                  ((w.aggressorId === nw.aggressorId && w.defenderId === nw.defenderId) ||
                    (w.defenderId === nw.aggressorId && w.aggressorId === nw.defenderId))
              );
              if (dup || hasActiveTruce(trucesRef.current, nw.aggressorId, nw.defenderId, curDay)) {
                continue;
              }
              next = [...next, nw];
            }
            warsRef.current = next;
            return next;
          });
        }

        // AI winners holding an enemy capital automatically press capitulation to end wars cleanly!
        if (aiResult.capitulations && aiResult.capitulations.length > 0) {
          const curDay = currEcon.gameDateDays + 1;
          let curWars = warsRef.current;
          let curTruces = trucesRef.current;
          let curDivs = divisionsRef.current;
          let curBattles = battlesRef.current;
          for (const capReq of aiResult.capitulations) {
            const res = executeForceCapitulation({
              world: wData,
              brain,
              victorId: capReq.victorId,
              loserId: capReq.loserId,
              wars: curWars,
              truces: curTruces,
              divisions: curDivs,
              battles: curBattles,
              currentDay: curDay,
              language: languageRef.current,
              annexAll: true,
              worldAdj: worldAdjRef.current ?? undefined,
            });
            if (res.allowed) {
              curWars = res.wars;
              curTruces = res.truces;
              curDivs = res.divisions;
              curBattles = res.battles;
              for (const rc of res.recoloredProvinces) {
                mapEngineRef.current?.recolorProvince(rc.provinceId, rc.color, rc.oldOwnerId);
              }
              for (const deadId of res.abolishedCountryIds) {
                mapEngineRef.current?.removeCountryContour(deadId);
              }
              mapEngineRef.current?.registerDynamicCountry(capReq.victorId);
              if (res.freeStateCountry && res.freeCapitalProvinceId !== undefined) {
                mapEngineRef.current?.registerDynamicCountry(res.freeStateCountry.id);
                mapEngineRef.current?.promoteProvinceCapital(
                  res.freeCapitalProvinceId,
                  res.freeStateCountry,
                  res.freeCapitalCityName
                );
              }
              if (res.message) setMoveNotice(res.message);
              const capNews = generateCapitulationNews(
                newsTrackerRef.current,
                wData,
                capReq.victorId,
                capReq.loserId,
                curDay,
                !res.freeStateCountry
              );
              if (capNews) setNewsIssues((prev) => [capNews, ...prev].slice(0, 40));
              if (capReq.loserId === playerCountryRef.current?.id) {
                const outcomeKey = `loss_${capReq.victorId}_${capReq.loserId}_${curDay}`;
                if (!recordedOutcomeKeysRef.current.has(outcomeKey)) {
                  recordedOutcomeKeysRef.current.add(outcomeKey);
                  void recordGameLoss();
                  const victorMeta = wData.countryById.get(capReq.victorId)?.meta;
                  setPaused(true);
                  setMatchOutcome({
                    result: 'defeat',
                    opponentName:
                      languageRef.current === 'uk'
                        ? victorMeta?.uk ?? capReq.victorId
                        : victorMeta?.en ?? capReq.victorId,
                  });
                }
              }
            }
          }
          warsRef.current = curWars;
          trucesRef.current = curTruces;
          divisionsRef.current = curDivs;
          battlesRef.current = curBattles;
          setWars(curWars);
          setTruces(curTruces);
          setDivisions(curDivs);
          setBattles(curBattles);
        }

        if (aiResult.relationBreaks.length > 0) {
          const prevRels = economyRef.current?.relations ?? {};
          const pIdForEvac = playerCountryRef.current?.id;
          let workingDivs = divisionsRef.current;
          let anyEvacChange = false;
          for (const cid of aiResult.relationBreaks) {
            if (pIdForEvac && prevRels[cid]?.status === 'alliance' && wData) {
              const evac = evacuateDivisionsFromFormerAlly(
                wData,
                wAdj,
                workingDivs,
                pIdForEvac,
                cid
              );
              if (evac.evacuatedCount > 0 || evac.disbandedCount > 0 || evac.divisions !== workingDivs) {
                workingDivs = evac.divisions;
                anyEvacChange = true;
              }
            }
          }
          if (anyEvacChange) {
            divisionsRef.current = workingDivs;
            setDivisions(workingDivs);
          }
          setEconomy((prev) => {
            if (!prev) return prev;
            const nextRels = { ...prev.relations };
            for (const cid of aiResult.relationBreaks) {
              nextRels[cid] = { opinion: -75, status: 'rival' };
            }
            return { ...prev, relations: nextRels };
          });
        }

        if (aiResult.notices.length > 0) {
          // Filter out routine/noisy minor notices — show only wars and betrayals on the quick toast
          const importantAi = aiResult.notices.find(
            (n) => n.type === 'war' || n.type === 'backstab'
          );
          if (importantAi) setMoveNotice(importantAi.message);
        }

        // Generate satirical EU/international columns, diplomacy & economy barometer editions from live events
        const generatedNews: WorldNewsIssue[] = [];
        const curNewsDay = currEcon.gameDateDays + 1;
        const pId = playerCountryRef.current?.id ?? null;
        for (const cid of aiResult.relationBreaks) {
          if (pId) {
            const bet = generateDiplomacyNews(
              newsTrackerRef.current,
              wData,
              'betrayal',
              cid,
              pId,
              curNewsDay
            );
            if (bet) generatedNews.push(bet);
          }
        }
        for (const nw of aiResult.newWars) {
          const sat = generateWarSatireNews(newsTrackerRef.current, wData, nw, curNewsDay);
          if (sat) generatedNews.push(sat);
        }
        const playerHasFleet = navalSquadronsRef.current.some((s) => s.countryId === pId);
        const playerHasNuclear = currEcon.completedTechs.some((t) => t.startsWith('air_nuc_'));
        const aiFleetIds = aiResult.launchedAiShips.map((s) => s.countryId);
        if (aiBrainRef.current) {
          generatedNews.push(
            ...evaluateWorldRecordNews(
              newsTrackerRef.current,
              wData,
              aiBrainRef.current,
              curNewsDay,
              pId,
              currEcon.totalFactories,
              playerHasFleet,
              playerHasNuclear,
              aiFleetIds,
              currEcon.militaryFactories,
              currEcon.treasury
            )
          );
        }
        if (generatedNews.length > 0) {
          setNewsIssues((prev) => [...generatedNews.reverse(), ...prev].slice(0, 40));
        }

        // Incoming interactive AI Diplomatic Offers (Auto-Pause Pop-up Modal with 20s real-time cooldown!)
        const pCountry = playerCountryRef.current;
        const curDay = currEcon.gameDateDays + 1;
        const offerNowMs = Date.now();
        const isCountryOffCooldown = (cid: string) =>
          (countryOfferCooldownUntilRef.current[cid] ?? 0) <= offerNowMs;
        if (
          pCountry &&
          !diplomaticOfferRef.current &&
          offerNowMs - lastGlobalOfferAtMsRef.current >= 20_000
        ) {
          const uk = languageRef.current === 'uk';
          const playerWars = warsRef.current.filter(
            (w) =>
              w.status === 'active' &&
              (w.aggressorId === pCountry.id || w.defenderId === pCountry.id)
          );

          // 1. Capitulation / Peace offer from enemy whose capital the player holds
          const capturableEnemyWar = playerWars.find((w) => {
            const enemyId = w.aggressorId === pCountry.id ? w.defenderId : w.aggressorId;
            return (
              isCapitalControlledBy(wData, enemyId, pCountry.id) &&
              isCountryOffCooldown(enemyId) &&
              !offeredKeysRef.current.has(`cap_${enemyId}`)
            );
          });
          // 1b. Ally Call to Arms: allied country invites player to jointly attack its active war enemy
          const callToArmsCand = (() => {
            const allyIds = Object.entries(currEcon.relations)
              .filter(([cid, rel]) => cid !== pCountry.id && rel.status === 'alliance' && isCountryOffCooldown(cid))
              .map(([cid]) => cid);
            for (const allyId of allyIds) {
              const allyWar = warsRef.current.find(
                (w) =>
                  w.status === 'active' &&
                  (w.aggressorId === allyId || w.defenderId === allyId) &&
                  w.aggressorId !== pCountry.id &&
                  w.defenderId !== pCountry.id
              );
              if (!allyWar) continue;
              const targetId = allyWar.aggressorId === allyId ? allyWar.defenderId : allyWar.aggressorId;
              if (areCountriesAtWar(warsRef.current, pCountry.id, targetId)) continue;
              if (hasActiveTruce(trucesRef.current, pCountry.id, targetId, curDay)) continue;
              if (currEcon.relations[targetId]?.status === 'alliance') continue;
              if (offeredKeysRef.current.has(`cta_${allyId}_${targetId}`)) continue;
              const ally = wData.countryById.get(allyId);
              const target = wData.countryById.get(targetId);
              if (ally && target && target.provinceCount > 0) return { ally, target };
            }
            return null;
          })();

          // 5. Resource Demand from a stronger hostile / rival neighbor
          const demandCand = (() => {
            if (curDay < 14) return null;
            const neighborIds = brain.neighborsByCountry.get(pCountry.id) ?? [];
            const foundId = neighborIds.find((cid) => {
              const rel = currEcon.relations[cid];
              const c = wData.countryById.get(cid);
              if (!c || !rel) return false;
              if (rel.status === 'alliance' || areCountriesAtWar(warsRef.current, pCountry.id, cid)) return false;
              if (c.provinceCount <= pCountry.provinceCount * 1.15) return false;
              if (!(rel.status === 'rival' || rel.opinion <= -10)) return false;
              return isCountryOffCooldown(cid) && !offeredKeysRef.current.has(`dem_${cid}`);
            });
            return foundId ? wData.countryById.get(foundId) ?? null : null;
          })();

          if (capturableEnemyWar) {
            const enemyId =
              capturableEnemyWar.aggressorId === pCountry.id
                ? capturableEnemyWar.defenderId
                : capturableEnemyWar.aggressorId;
            const enemyCountry = wData.countryById.get(enemyId);
            if (enemyCountry) {
              offeredKeysRef.current.add(`cap_${enemyId}`);
              showDiplomaticOffer({
                id: `offer_cap_${curDay}_${enemyId}`,
                type: 'capitulation',
                fromCountry: enemyCountry,
                title: uk ? 'Пропозиція капітуляції' : 'Offer of Capitulation',
                message: uk
                  ? `Держава ${enemyCountry.meta.uk} втратила столицю і пропонує негайно капітулювати.`
                  : `${enemyCountry.meta.en} lost its capital and offers immediate capitulation.`,
                payload: {
                  truceDays: TRUCE_DURATION_DAYS,
                  terms: uk
                    ? ['Повна передача контрольованих територій', 'Завершення війни']
                    : ['Cede remaining territory', 'End active war'],
                },
                onAccept: () => handleForceCapitulate(enemyId),
                onDecline: () => {},
              });
            }
          } else if (callToArmsCand) {
            const { ally, target } = callToArmsCand;
            offeredKeysRef.current.add(`cta_${ally.id}_${target.id}`);
            showDiplomaticOffer({
              id: `offer_cta_${curDay}_${ally.id}_${target.id}`,
              type: 'call_to_arms',
              fromCountry: ally,
              title: uk ? 'Заклик союзника до війни' : 'Ally Call to Arms',
              message: uk
                ? `Союзник ${ally.meta.uk} закликає разом напасти на ${target.meta.uk}!`
                : `Your ally ${ally.meta.en} calls on you to jointly declare war on ${target.meta.en}!`,
              payload: {
                targetCountry: target,
                terms: uk
                  ? [
                      `Оголошення війни державі ${target.meta.uk}`,
                      'Спільний прохід військ крізь територію союзника',
                      'Відносини з союзником +15',
                    ]
                  : [
                      `Declare war on ${target.meta.en}`,
                      'Shared military access through allied territory',
                      'Ally opinion +15',
                    ],
              },
              onAccept: () => {
                const warRes = declareWar(
                  warsRef.current,
                  trucesRef.current,
                  pCountry,
                  target,
                  curDay,
                  { idPrefix: 'war_cta' }
                );
                if (warRes.war) {
                  warsRef.current = [...warsRef.current, warRes.war];
                  setWars(warsRef.current);
                }
                setEconomy((prev) =>
                  prev
                    ? {
                        ...prev,
                        relations: {
                          ...prev.relations,
                          [ally.id]: {
                            opinion: Math.min(100, (prev.relations[ally.id]?.opinion ?? 40) + 15),
                            status: 'alliance',
                          },
                        },
                      }
                    : prev
                );
                const ctaNews = generateDiplomacyNews(
                  newsTrackerRef.current,
                  wData,
                  'call_to_arms',
                  ally.id,
                  target.id,
                  curDay
                );
                if (ctaNews) setNewsIssues((prev) => [ctaNews, ...prev].slice(0, 40));
                setMoveNotice(
                  uk
                    ? `Ви підтримали союзника ${ally.meta.uk} і вступили у війну проти ${target.meta.uk}!`
                    : `You answered ${ally.meta.en}'s call to arms against ${target.meta.en}!`
                );
              },
              onDecline: () => {},
            });
          } else if (aiResult.allianceProposals.length > 0) {
            // 2. Incoming Alliance proposal from compatible AI nation (blocked strictly at 4/4!)
            const curAlliances = Object.values(economyRef.current?.relations ?? {}).filter(
              (r) => r.status === 'alliance'
            ).length;
            const prop = aiResult.allianceProposals[0];
            const cand = wData.countryById.get(prop.fromCountryId);
            if (curAlliances < MAX_ALLIANCES && cand && isCountryOffCooldown(cand.id)) {
              const threatName = prop.sharedThreatId
                ? wData.countryById.get(prop.sharedThreatId)?.meta[languageRef.current] ?? ''
                : '';
              const enemyName = prop.sharedEnemyId
                ? wData.countryById.get(prop.sharedEnemyId)?.meta[languageRef.current] ?? ''
                : '';
              showDiplomaticOffer({
                id: `offer_ally_${curDay}_${cand.id}`,
                type: 'alliance',
                fromCountry: cand,
                title: uk ? 'Пропозиція військового альянсу' : 'Military Alliance Proposal',
                message:
                  prop.reason === 'enemy'
                    ? uk
                      ? `Держава ${cand.meta.uk} бореться проти спільного ворога (${enemyName}) і пропонує укласти військовий союз.`
                      : `${cand.meta.en} fights your common enemy (${enemyName}) and proposes a military alliance.`
                    : prop.reason === 'threat'
                      ? uk
                        ? `Держава ${cand.meta.uk} бачить спільну загрозу з боку країни ${threatName} і пропонує оборонний альянс.`
                        : `${cand.meta.en} sees a shared threat from ${threatName} and proposes a defensive alliance.`
                      : uk
                        ? `Держава ${cand.meta.uk} поділяє вашу ідеологію та пропонує укласти оборонний альянс.`
                        : `${cand.meta.en} shares your ideology and invites you to form a defensive alliance.`,
                payload: {
                  terms: uk
                    ? [
                        'Заборона взаємної атаки',
                        'Вільне право проходу військ в обидва боки',
                        'Спільна оборона та вступ у війни',
                      ]
                    : [
                        'No mutual attacks',
                        'Mutual military access across borders',
                        'Mutual defense in wars',
                      ],
                },
                onAccept: () => {
                  setEconomy((prev) => {
                    if (!prev) return prev;
                    const count = Object.values(prev.relations).filter((r) => r.status === 'alliance').length;
                    if (prev.relations[cand.id]?.status !== 'alliance' && count >= MAX_ALLIANCES) {
                      return prev;
                    }
                    const baseOp =
                      prev.relations[cand.id]?.opinion ??
                      getInitialRelationOpinion(
                        prev.ideology,
                        aiBrainRef.current?.economies.get(cand.id)?.ideology ?? 'authoritarianism'
                      );
                    return {
                      ...prev,
                      influenceBonus: prev.influenceBonus + (prev.relations[cand.id]?.status !== 'alliance' ? 5 : 0),
                      relations: {
                        ...prev.relations,
                        [cand.id]: {
                          opinion: Math.min(100, baseOp + 30),
                          status: 'alliance',
                        },
                      },
                    };
                  });
                  const allyNews = generateDiplomacyNews(
                    newsTrackerRef.current,
                    wData,
                    'alliance',
                    pCountry.id,
                    cand.id,
                    curDay
                  );
                  if (allyNews) setNewsIssues((prev) => [allyNews, ...prev].slice(0, 40));
                  setMoveNotice(
                    uk
                      ? `Укладено альянс із державою ${cand.meta.uk}! (+30 до відносин)`
                      : `Formed alliance with ${cand.meta.en}! (+30 opinion)`
                  );
                },
                onDecline: () => {},
              });
            }
          } else if (aiResult.tradeAllianceProposals.length > 0) {
            // 2b. Incoming Trade Alliance proposal (NO military access — resource exchange partnership)
            const tradeProp = aiResult.tradeAllianceProposals[0];
            const cand = wData.countryById.get(tradeProp.fromCountryId);
            const alreadyTrade = (economyRef.current?.tradeAllies ?? []).includes(tradeProp.fromCountryId);
            if (cand && !alreadyTrade && isCountryOffCooldown(cand.id)) {
              showDiplomaticOffer({
                id: `offer_trade_ally_${curDay}_${cand.id}`,
                type: 'trade_alliance',
                fromCountry: cand,
                title: uk ? 'Пропозиція торговельного альянсу' : 'Trade Alliance Proposal',
                message:
                  tradeProp.reason === 'neighbor'
                    ? uk
                      ? `Сусідня держава ${cand.meta.uk} пропонує укласти торговельний альянс для регулярного обміну ресурсами (без права проходу військ).`
                      : `Neighboring ${cand.meta.en} proposes a trade alliance for regular resource exchange (without military access).`
                    : tradeProp.reason === 'ideology'
                      ? uk
                        ? `Держава ${cand.meta.uk} поділяє ваші погляди та пропонує торговельний альянс (без права проходу військ).`
                        : `${cand.meta.en} shares your outlook and proposes a trade alliance (without military access).`
                      : uk
                        ? `Держава ${cand.meta.uk} високо цінує ваші відносини та пропонує торговельний альянс (без права проходу військ).`
                        : `${cand.meta.en} values your warm ties and proposes a trade alliance (without military access).`,
                payload: {
                  terms: uk
                    ? [
                        'Регулярний обмін ресурсами (підготується наступним оновленням)',
                        'НЕ надає права проходу військ',
                        'Покращення відносин +15',
                      ]
                    : [
                        'Regular resource exchange partnership',
                        'Does NOT grant military access',
                        'Opinion +15',
                      ],
                },
                onAccept: () => {
                  setEconomy((prev) => {
                    if (!prev) return prev;
                    const existingTrade = prev.tradeAllies ?? [];
                    const nextTradeAllies = existingTrade.includes(cand.id)
                      ? existingTrade
                      : [...existingTrade, cand.id];
                    const curr = prev.relations[cand.id] ?? {
                      opinion: getInitialRelationOpinion(
                        prev.ideology,
                        aiBrainRef.current?.economies.get(cand.id)?.ideology ?? 'authoritarianism'
                      ),
                      status: 'neutral' as const,
                    };
                    return {
                      ...prev,
                      tradeAllies: nextTradeAllies,
                      relations: {
                        ...prev.relations,
                        [cand.id]: {
                          opinion: Math.min(100, curr.opinion + 15),
                          status: curr.status === 'alliance' ? 'alliance' : curr.status === 'neutral' || curr.status === 'friendly' ? 'trade' : curr.status,
                        },
                      },
                    };
                  });
                  setMoveNotice(
                    uk
                      ? `Укладено торговельний альянс із ${cand.meta.uk}! (Без права проходу військ)`
                      : `Formed trade alliance with ${cand.meta.en}! (No military access)`
                  );
                },
                onDecline: () => {},
              });
            }
          } else if (playerWars.length > 0 && curDay >= 10) {
            // 3. Lend-lease / Financial Aid offer from a friendly nation while player is at war
            const donorEntry = Object.entries(currEcon.relations).find(
              ([cid, rel]) =>
                cid !== pCountry.id &&
                isCountryOffCooldown(cid) &&
                (rel.opinion >= 25 || rel.status === 'friendly' || rel.status === 'alliance') &&
                !playerWars.some((w) => w.aggressorId === cid || w.defenderId === cid) &&
                !offeredKeysRef.current.has(`ll_${cid}`)
            );
            if (donorEntry) {
              const donor = wData.countryById.get(donorEntry[0]);
              if (donor) {
                const moneyAmount = Math.max(4000, Math.min(25000, Math.round(donor.provinceCount * 450)));
                const equipmentAmount = 12;
                offeredKeysRef.current.add(`ll_${donor.id}`);
                showDiplomaticOffer({
                  id: `offer_ll_${curDay}_${donor.id}`,
                  type: 'lend_lease',
                  fromCountry: donor,
                  title: uk ? 'Грошова допомога та ленд-ліз' : 'Financial Aid & Lend-Lease',
                  message: uk
                    ? `Держава ${donor.meta.uk} підтримує вашу країну у війні та пропонує безкоштовну субсидію й партію спорядження.`
                    : `${donor.meta.en} supports your war effort and offers a financial subsidy plus infantry equipment.`,
                  payload: {
                    moneyAmount,
                    equipmentAmount,
                    terms: uk
                      ? ['Безкоштовна підтримка без боргів', 'Покращення відносин +10']
                      : ['No repayment required', 'Opinion +10'],
                  },
                  onAccept: () => {
                    setEconomy((prev) =>
                      prev
                        ? {
                            ...prev,
                            treasury: prev.treasury + moneyAmount,
                            infantryEquipmentStock: prev.infantryEquipmentStock + equipmentAmount,
                            relations: {
                              ...prev.relations,
                              [donor.id]: {
                                opinion: Math.min(100, (prev.relations[donor.id]?.opinion ?? 25) + 10),
                                status: prev.relations[donor.id]?.status ?? 'friendly',
                              },
                            },
                          }
                        : prev
                    );
                    setMoveNotice(
                      uk
                        ? `Отримано ленд-ліз від держави ${donor.meta.uk}: +${moneyAmount.toLocaleString()} 💰, +${equipmentAmount} спорядж.`
                        : `Accepted lend-lease from ${donor.meta.en}: +${moneyAmount.toLocaleString()} 💰, +${equipmentAmount} equip.`
                    );
                  },
                  onDecline: () => {},
                });
              }
            }
          } else if (demandCand) {
            const demandMoney = Math.random() < 0.6;
            const moneyAmount = demandMoney
              ? Math.max(2500, Math.min(12000, Math.round(currEcon.treasury * 0.12)))
              : undefined;
            const manpowerAmount = !demandMoney
              ? Math.max(1500, Math.min(8000, Math.round(currEcon.manpower * 0.1)))
              : undefined;
            offeredKeysRef.current.add(`dem_${demandCand.id}`);
            showDiplomaticOffer({
              id: `offer_dem_${curDay}_${demandCand.id}`,
              type: 'demand_resources',
              fromCountry: demandCand,
              title: uk ? 'Дипломатична вимога ресурсів' : 'Diplomatic Resource Demand',
              message: uk
                ? demandMoney
                  ? `Держава ${demandCand.meta.uk} вимагає виплати ${moneyAmount?.toLocaleString()} 💰 у якості поступки.`
                  : `Держава ${demandCand.meta.uk} вимагає передати ${manpowerAmount?.toLocaleString()} рекрутів.`
                : demandMoney
                  ? `${demandCand.meta.en} demands ${moneyAmount?.toLocaleString()} 💰 as a tribute payment.`
                  : `${demandCand.meta.en} demands ${manpowerAmount?.toLocaleString()} manpower.`,
              payload: {
                moneyAmount,
                manpowerAmount,
                isDemand: true,
                terms: uk
                  ? ['Поступка покращить відносини на +15', 'Відмова знизить відносини за обраною причиною']
                  : ['Complying improves opinion by +15', 'Refusing applies penalty from your chosen reason'],
              },
              onAccept: () => {
                setEconomy((prev) => {
                  if (!prev) return prev;
                  const curr = prev.relations[demandCand.id]?.opinion ?? -15;
                  return {
                    ...prev,
                    treasury: moneyAmount ? Math.max(0, prev.treasury - moneyAmount) : prev.treasury,
                    manpower: manpowerAmount ? Math.max(0, prev.manpower - manpowerAmount) : prev.manpower,
                    relations: {
                      ...prev.relations,
                      [demandCand.id]: {
                        opinion: Math.min(100, curr + 15),
                        status: curr + 15 >= 0 ? 'neutral' : prev.relations[demandCand.id]?.status ?? 'rival',
                      },
                    },
                  };
                });
                setMoveNotice(
                  uk
                    ? `Ви виконали вимогу держави ${demandCand.meta.uk} (+15 до відносин).`
                    : `You complied with ${demandCand.meta.en}'s demand (+15 opinion).`
                );
              },
              onDecline: () => {},
            });
          } else if (curDay >= 8) {
            // 4. Military access request from a friendly neighbor
            const neighborIds = brain.neighborsByCountry.get(pCountry.id) ?? [];
            const accessCandId = neighborIds.find((cid) => {
              const rel = currEcon.relations[cid];
              return (
                rel &&
                rel.opinion >= 15 &&
                rel.status !== 'alliance' &&
                rel.status !== 'rival' &&
                isCountryOffCooldown(cid) &&
                !offeredKeysRef.current.has(`access_${cid}`)
              );
            });
            if (accessCandId) {
              const cand = wData.countryById.get(accessCandId);
              if (cand) {
                offeredKeysRef.current.add(`access_${cand.id}`);
                showDiplomaticOffer({
                  id: `offer_access_${curDay}_${cand.id}`,
                  type: 'military_access',
                  fromCountry: cand,
                  title: uk ? 'Запит на право проходу військ' : 'Military Access Request',
                  message: uk
                    ? `Держава ${cand.meta.uk} просить взаємного права проходу військ та покращення відносин.`
                    : `${cand.meta.en} requests mutual military access and closer diplomatic ties.`,
                  payload: {
                    terms: uk
                      ? ['Взаємне покращення відносин +15', 'Статус: дружні відносини']
                      : ['Mutual opinion +15', 'Status: friendly ties'],
                  },
                  onAccept: () => {
                    setEconomy((prev) =>
                      prev
                        ? {
                            ...prev,
                            relations: {
                              ...prev.relations,
                              [cand.id]: {
                                opinion: Math.min(100, (prev.relations[cand.id]?.opinion ?? 15) + 15),
                                status:
                                  prev.relations[cand.id]?.status === 'alliance'
                                    ? 'alliance'
                                    : 'nap',
                              },
                            },
                          }
                        : prev
                    );
                    setMoveNotice(
                      uk
                        ? `Надано право проходу військ для держави ${cand.meta.uk}!`
                        : `Granted military access to ${cand.meta.en}!`
                    );
                  },
                  onDecline: () => {},
                });
              }
            }
          }
        }
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, gameSpeed, economy?.countryId]);

  // Live-upgrade player divisions (modelLevel, attack, defense, speed, maxHp, side buffs) when techs finish!
  const completedTechKey = economy ? economy.completedTechs.join(',') : '';
  useEffect(() => {
    if (!playerCountry || !economy) return;
    const techs = economy.completedTechs;
    setDivisions((prev) => {
      let changed = false;
      const next = prev.map((d) => {
        if (d.countryId !== playerCountry.id) return d;
        const up = syncDivisionTechStats(d, techs);
        if (
          up.modelLevel !== d.modelLevel ||
          up.attack !== d.attack ||
          up.defense !== d.defense ||
          up.speed !== d.speed ||
          up.maxHp !== d.maxHp ||
          up.vsTankBonusPct !== d.vsTankBonusPct ||
          up.trenchDefBonusPct !== d.trenchDefBonusPct ||
          up.vsTankDefBonusPct !== d.vsTankDefBonusPct ||
          up.urbanPenaltyReduction !== d.urbanPenaltyReduction
        ) {
          changed = true;
          return up;
        }
        return d;
      });
      return changed ? next : prev;
    });
  }, [completedTechKey, playerCountry?.id]);

  // Real-time 45-second base division training countdown loop (runs when unpaused)
  const hasTrainingItems = !!economy && economy.trainingItems.length > 0;
  useEffect(() => {
    if (paused || !hasTrainingItems || !playerCountry) return;
    const tickMs = 250;
    const id = window.setInterval(() => {
      const completedTypes: LandDivisionType[] = [];
      setEconomy((prev) => {
        if (!prev || prev.trainingItems.length === 0) return prev;
        const stillTraining: CountryEconomyState['trainingItems'] = [];
        let nextInf = prev.divisions;
        let nextAt = prev.atDivisions ?? 0;
        let nextTank = prev.tankDivisions;

        for (const item of prev.trainingItems) {
          const nextRem = item.remainingSec - tickMs / 1000;
          if (nextRem <= 0) {
            completedTypes.push(item.type);
            if (item.type === 'tank') nextTank += 1;
            else if (item.type === 'antitank') nextAt += 1;
            else nextInf += 1;
          } else {
            stillTraining.push({ ...item, remainingSec: nextRem });
          }
        }
        return {
          ...prev,
          divisions: nextInf,
          atDivisions: nextAt,
          tankDivisions: nextTank,
          trainingItems: stillTraining,
          trainingQueue: stillTraining.length,
        };
      });

      if (completedTypes.length > 0) {
        const capProv =
          playerCountry.provinces.find((p) => p.id === playerCountry.capitalProvinceId) ??
          playerCountry.provinces[0];
        const wData = worldDataRef.current;
        const wAdj = worldAdjRef.current;
        const techs = economyRef.current?.completedTechs ?? ['army_inf_1'];
        if (capProv && wData) {
          setDivisions((prev) => {
            const next = [...prev];
            for (const type of completedTypes) {
              const freeId = findNearestFreeFriendlyProvince(
                wData,
                wAdj,
                next,
                capProv.id,
                playerCountry.id,
                8
              );
              const spawnProv = freeId !== null ? wData.provinces[freeId] : null;
              if (spawnProv) {
                next.push(createDivisionUnit(playerCountry, spawnProv, type, undefined, techs));
              }
            }
            return next;
          });
        }
        setMoveNotice(
          languageRef.current === 'uk'
            ? `Дивізію сформовано (+${completedTypes.length})!`
            : `Division training completed (+${completedTypes.length})!`
        );
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [paused, hasTrainingItems, playerCountry]);

  // Smooth FREE open-water (x, y) sailing loop (ships curve around coasts, NEVER touch land!)
  const hasMovingSquadrons = useMemo(
    () => navalSquadrons.some((s) => s.waypoints && s.waypoints.length > 0),
    [navalSquadrons]
  );

  useEffect(() => {
    if (paused || !hasMovingSquadrons) return;
    const tickMs = 50;
    // Continuous world-units-per-second speed over free ocean space
    const unitsPerSec = gameSpeed === 5 ? 95 : gameSpeed === 2 ? 42 : 20;
    const stepDist = (unitsPerSec * tickMs) / 1000;
    const id = window.setInterval(() => {
      const arrivedToDock: Array<{ squadronId: string; provinceId: number }> = [];
      setNavalSquadrons((prev) =>
        prev.map((sq) => {
          if (!sq.waypoints || sq.waypoints.length === 0) return sq;
          const target = sq.waypoints[0];
          const dx = target.x - sq.wx;
          const dy = target.y - sq.wy;
          const dist = Math.hypot(dx, dy);
          if (dist <= stepDist) {
            const rem = sq.waypoints.slice(1);
            const after = rem[0];
            if (rem.length === 0 && sq.dockAtProvinceId != null) {
              arrivedToDock.push({ squadronId: sq.id, provinceId: sq.dockAtProvinceId });
            }
            return {
              ...sq,
              wx: target.x,
              wy: target.y,
              waypoints: rem,
              facing: (after ? (after.x < target.x ? -1 : 1) : sq.facing) as 1 | -1,
            };
          }
          const nx = sq.wx + (dx / dist) * stepDist;
          const ny = sq.wy + (dy / dist) * stepDist;
          return {
            ...sq,
            wx: nx,
            wy: ny,
            facing: (dx < 0 ? -1 : 1) as 1 | -1,
          };
        })
      );
      if (arrivedToDock.length > 0) {
        window.setTimeout(() => finalizeDockRef.current?.(arrivedToDock), 0);
      }
    }, tickMs);
    return () => window.clearInterval(id);
  }, [paused, hasMovingSquadrons, gameSpeed]);

  // Smooth real-time HOI4 province-to-province division march loop
  const hasMarchingDivisions = useMemo(
    () => divisions.some((d) => d.path.length > 0),
    [divisions]
  );

  useEffect(() => {
    if (paused || !hasMarchingDivisions || !worldData) return;
    const tickMs = 50;
    // Deliberately slower HOI4-paced march speed (multiplied by infantry 0.55 / tank 0.85)
    const stepsPerSec = gameSpeed === 5 ? 1.2 : gameSpeed === 2 ? 0.52 : 0.24;
    const id = window.setInterval(() => {
      setDivisions((prev) => {
        let changed = false;
        let nextBattles = battlesRef.current;
        let battlesDirty = false;
        const wAdj = worldAdjRef.current;

        const next = prev.map((div) => {
          if (div.path.length === 0) return div;
          // HARD LOCK: a division actively engaged in combat can NEVER move or slip past the front!
          if (div.inCombat) {
            changed = true;
            return { ...div, path: [], targetProvinceId: null, stepProgress: 0 };
          }
          const originProv = getProvinceById(worldData, div.provinceId);
          const nextProvId = div.path[0];
          const destProv = getProvinceById(worldData, nextProvId);
          if (!originProv || !destProv) {
            changed = true;
            return { ...div, path: [], targetProvinceId: null, stepProgress: 0 };
          }

          // If marching into a province occupied by a war enemy (never an ally!) -> HOLD position & start/join combat!
          const stepAlliedPairs = getAlliedPairsForPlayer();
          const enemiesAhead = prev.some(
            (ed) =>
              ed.provinceId === nextProvId &&
              !areCountriesAllied(div.countryId, ed.countryId, stepAlliedPairs) &&
              areCountriesAtWar(warsRef.current, div.countryId, ed.countryId)
          );
          if (enemiesAhead && wAdj) {
            nextBattles = registerAttackOrder(
              nextBattles,
              div,
              nextProvId,
              worldData,
              wAdj,
              prev,
              warsRef.current,
              stepAlliedPairs
            );
            battlesDirty = true;
            changed = true;
            return {
              ...div,
              path: [],
              targetProvinceId: null,
              stepProgress: 0,
              facing: (destProv.seedX < originProv.seedX ? -1 : 1) as 1 | -1,
            };
          }

          // Exhaustion debuff after retreat cuts speed by 50%; zero supply OR cut off from port ALSO cuts speed by -50%!
          const exhaustSpeedMult = div.exhaustedDaysLeft > 0 ? 0.5 : 1;
          const supplySpeedMult = div.noSupply || div.cutOffFromPort ? 0.5 : 1;
          const isPlayerDiv = div.countryId === playerCountryRef.current?.id;
          const pEcon = isPlayerDiv ? economyRef.current : null;
          const lawSpeedPct = pEcon
            ? getActivePolicyModifiers(pEcon.activePolicies ?? []).armySpeedPct
            : 0;
          const trustSpeedMult = pEcon
            ? Math.max(
                0.45,
                getTrustModifiers(pEcon.peopleTrust ?? 78, pEcon.sabotageDaysLeft ?? 0).speedFactor *
                  (1 + ((pEcon.armySpeedPct ?? 0) + lawSpeedPct) / 100)
              )
            : 1;
          const nextProgress =
            div.stepProgress +
            (stepsPerSec * div.speed * exhaustSpeedMult * supplySpeedMult * trustSpeedMult * tickMs) /
              1000;
          changed = true;
          if (nextProgress >= 1) {
            // STRICT NO-STACKING: never step onto a friendly/allied hex already occupied by another division!
            const isAlliedDest = areCountriesAllied(
              div.countryId,
              destProv.countryId,
              stepAlliedPairs
            );
            const isWarEnemyDest =
              !isAlliedDest &&
              areCountriesAtWar(warsRef.current, div.countryId, destProv.countryId);
            const isOccupiedFriendly =
              !isWarEnemyDest &&
              prev.some(
                (od) =>
                  od.id !== div.id &&
                  od.provinceId === nextProvId &&
                  (areCountriesAllied(div.countryId, od.countryId, stepAlliedPairs) ||
                    !areCountriesAtWar(warsRef.current, div.countryId, od.countryId))
              );
            if (isOccupiedFriendly) {
              return {
                ...div,
                x: originProv.seedX,
                y: originProv.seedY,
                path: [],
                targetProvinceId: null,
                stepProgress: 0,
                isRetreating: false,
                retreatDestProvinceId: null,
              };
            }

            // Capture undefended enemy province cleanly upon entering (never during retreat, NEVER on allied hexes)!
            let capturedEnemyHex = false;
            if (!div.isRetreating && isWarEnemyDest) {
              capturedEnemyHex = true;
              const winner = worldData.countryById.get(div.countryId);
              const oldOwnerId = destProv.countryId;
              if (winner) {
                destProv.countryId = winner.id;
                destProv.owner = winner.id;
                destProv.countryMeta = winner.meta;
                destProv.politicalHex = winner.meta.color;
                mapEngineRef.current?.recolorProvince(
                  destProv.id,
                  winner.meta.color,
                  oldOwnerId
                );
                const isImportantCity =
                  !!destProv.isCapital ||
                  !!mapEngineRef.current?.hasCityAtProvince(destProv.id);
                const capWeight = isImportantCity ? 3 : 1;
                if (winner.id === playerCountryRef.current?.id) {
                  playerCapturedProvincesRef.current += 1;
                  warMomentumRef.current += capWeight;
                } else if (oldOwnerId === playerCountryRef.current?.id) {
                  warMomentumRef.current -= capWeight;
                }
                const marchNews = generateCaptureNews(
                  newsTrackerRef.current,
                  worldData,
                  destProv.id,
                  winner.id,
                  oldOwnerId,
                  (economyRef.current?.gameDateDays ?? 0) + 1,
                  playerCountryRef.current?.id ?? null
                );
                if (marchNews.length > 0) {
                  setNewsIssues((prevNews) => [...marchNews.reverse(), ...prevNews].slice(0, 40));
                }
              }
            }

            // STRICT 1-STEP CAPTURE: after taking an enemy hex, STOP immediately (no inertia overrun into rear!)
            const remainingPath = capturedEnemyHex ? [] : div.path.slice(1);
            const arrivedRetreat =
              div.isRetreating &&
              (div.retreatDestProvinceId === nextProvId || remainingPath.length === 0);
            const afterProv =
              remainingPath.length > 0 ? getProvinceById(worldData, remainingPath[0]) : null;
            const facing: 1 | -1 = afterProv
              ? afterProv.seedX < destProv.seedX
                ? -1
                : 1
              : div.facing;
            return {
              ...div,
              provinceId: nextProvId,
              x: destProv.seedX,
              y: destProv.seedY,
              path: remainingPath,
              targetProvinceId: remainingPath.length > 0 ? div.targetProvinceId : null,
              stepProgress: 0,
              isRetreating: arrivedRetreat ? false : div.isRetreating,
              retreatDestProvinceId: arrivedRetreat ? null : div.retreatDestProvinceId,
              facing,
            };
          }
          return {
            ...div,
            stepProgress: nextProgress,
            x: originProv.seedX + (destProv.seedX - originProv.seedX) * nextProgress,
            y: originProv.seedY + (destProv.seedY - originProv.seedY) * nextProgress,
            facing: (destProv.seedX < originProv.seedX ? -1 : 1) as 1 | -1,
          };
        });

        if (battlesDirty) {
          battlesRef.current = nextBattles;
          setBattles(nextBattles);
        }
        return changed ? next : prev;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [paused, hasMarchingDivisions, gameSpeed, worldData]);

  // Dynamic soundtrack mood detection (Peace vs War)
  const isPlayerAtWar = Boolean(
    playerCountry &&
      (wars.some(
        (w) =>
          w.status === 'active' &&
          (w.aggressorId === playerCountry.id || w.defenderId === playerCountry.id)
      ) ||
        battles.some(
          (b) =>
            b.attackerCountryId === playerCountry.id ||
            b.defenderCountryId === playerCountry.id
        ))
  );

  useEffect(() => {
    onMusicMoodChange?.(isPlayerAtWar ? 'war' : 'peace');
  }, [isPlayerAtWar, onMusicMoodChange]);

  // Dedicated capture-phase listener for Ctrl + Q + 1 Admin Menu combo.
  // Kept with empty deps so economy ticks never tear down the listener.
  useEffect(() => {
    const activateAdminCombo = () => {
      const firstUnlock = !adminUnlockedRef.current;
      setAdminUnlocked(true);
      if (firstUnlock) {
        setAdminOpen(true);
        setAdminInfiniteMoney(true);
        setAdminInstantResearch(true);
        setEconomy((prev) => {
          if (!prev) return prev;
          if (savedTreasuryRef.current === null && prev.treasury < ADMIN_INFINITE_TREASURY) {
            savedTreasuryRef.current = prev.treasury;
          }
          return { ...prev, treasury: ADMIN_INFINITE_TREASURY };
        });
        setMoveNotice(
          languageRef.current === 'uk'
            ? 'Адмін-меню активовано (Ctrl+Q+1): ∞ грошей та миттєві дослідження!'
            : 'Admin Menu unlocked (Ctrl+Q+1): ∞ money & instant research!'
        );
      } else {
        setAdminOpen((prev) => !prev);
      }
    };

    const pressed = new Set<string>();
    let lastCtrlQ = 0;
    let lastCtrl1 = 0;

    const isQKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      return e.code === 'KeyQ' || k === 'q' || k === 'й';
    };
    const isOneKey = (e: KeyboardEvent) =>
      e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1';

    const onAdminKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code) pressed.add(e.code);

      const now = Date.now();
      const ctrlHeld =
        e.ctrlKey ||
        e.metaKey ||
        pressed.has('ControlLeft') ||
        pressed.has('ControlRight');
      const qDown = isQKey(e);
      const oneDown = isOneKey(e);

      if (ctrlHeld && qDown) {
        e.preventDefault();
        lastCtrlQ = now;
        const oneHeldOrRecent =
          pressed.has('Digit1') || pressed.has('Numpad1') || now - lastCtrl1 < 2500;
        if (!e.repeat && oneHeldOrRecent) {
          e.stopPropagation();
          lastCtrlQ = 0;
          lastCtrl1 = 0;
          activateAdminCombo();
        }
        return;
      }

      if (oneDown) {
        if (ctrlHeld) lastCtrl1 = now;
        const qHeldOrRecent = pressed.has('KeyQ') || now - lastCtrlQ < 4000;
        const ctrlHeldOrRecent = ctrlHeld || now - lastCtrlQ < 4000;
        if (!e.repeat && qHeldOrRecent && ctrlHeldOrRecent) {
          e.preventDefault();
          e.stopPropagation();
          lastCtrlQ = 0;
          lastCtrl1 = 0;
          activateAdminCombo();
        }
      }
    };

    const onAdminKeyUp = (e: KeyboardEvent) => {
      if (e.code) pressed.delete(e.code);
    };
    const onAdminBlur = () => {
      pressed.clear();
    };

    window.addEventListener('keydown', onAdminKeyDown, true);
    window.addEventListener('keyup', onAdminKeyUp, true);
    window.addEventListener('blur', onAdminBlur);
    return () => {
      window.removeEventListener('keydown', onAdminKeyDown, true);
      window.removeEventListener('keyup', onAdminKeyUp, true);
      window.removeEventListener('blur', onAdminBlur);
    };
  }, []);

  // General gameplay keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space' && economy && !countrySelectOpen && !adminOpen) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (
        e.code === 'KeyR' &&
        !countrySelectOpen &&
        !activePanel &&
        !adminOpen &&
        selectedCity &&
        selectedProvince &&
        economy &&
        (getCityInfrastructure(selectedCity).hasPort ||
          !!economy.cityBuilds[String(selectedProvince.id)]?.portBuilt)
      ) {
        setActivePanel('ports');
      } else if (e.code === 'KeyH' && !countrySelectOpen && !activePanel && !adminOpen) {
        setDockOpen((prev) => !prev);
      } else if (
        e.code === 'KeyF' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !countrySelectOpen &&
        !adminOpen &&
        economy
      ) {
        // Keep Fleet Inspector hotkey when a naval squadron is selected
        if (!selectedSquadronIdRef.current) {
          e.preventDefault();
          playSubtleClick(soundEnabled);
          setActivePanel((curr) => (curr === 'drone_workshop' ? null : 'drone_workshop'));
        }
      } else if (
        e.code === 'KeyG' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !countrySelectOpen &&
        !adminOpen &&
        economy
      ) {
        e.preventDefault();
        playSubtleClick(soundEnabled);
        setActivePanel((curr) => (curr === 'drone_launcher' ? null : 'drone_launcher'));
      } else if (
        e.code === 'KeyP' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !countrySelectOpen &&
        !adminOpen &&
        economy
      ) {
        e.preventDefault();
        playSubtleClick(soundEnabled);
        handleRecallDroneGroups();
      } else if (e.code === 'Escape') {
        if (airDeployMode) {
          setAirDeployMode(null);
        } else if (droneDeployMode) {
          setDroneDeployMode(null);
        } else if (adminOpen) {
          setAdminOpen(false);
        } else if (activePanel) {
          setActivePanel(null);
          setDiplomacyTargetId(null);
        } else if (countrySelectOpen) {
          setCountrySelectOpen(false);
        } else if (selectedDivisionId) {
          setSelectedDivisionId(null);
        } else if (selectedProvince) {
          mapEngineRef.current?.clearSelection();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedProvince, selectedCity, selectedDivisionId, countrySelectOpen, activePanel, adminOpen, economy, soundEnabled, droneDeployMode, airDeployMode]);

  const handleSelectCountry = (country: CountryData) => {
    const initEcon = computeInitialEconomy(country);
    if (worldDataRef.current && aiBrainRef.current) {
      const initialRelations: CountryEconomyState['relations'] = {};
      const playerNeighborIds = new Set(
        aiBrainRef.current.neighborsByCountry.get(country.id) ?? []
      );
      for (const other of worldDataRef.current.countries) {
        if (other.id === country.id) continue;
        const otherIdeo = aiBrainRef.current.economies.get(other.id)?.ideology ?? getCountryIdeology(other.meta.code);
        const isNeighborOrClose = areCountriesGeographicallyClose(
          country,
          other,
          playerNeighborIds.has(other.id)
        );
        initialRelations[other.id] = {
          opinion: getInitialRelationOpinion(initEcon.ideology, otherIdeo, isNeighborOrClose),
          status: 'neutral',
        };
      }
      initEcon.relations = initialRelations;
    }
    playerCapturedProvincesRef.current = 0;
    lowTrustStreakDaysRef.current = 0;
    warMomentumRef.current = 0;
    lastTrustEvalDayRef.current = 0;
    lastFactoryCountRef.current = initEcon.totalFactories;
    lastEconProfitRef.current = 0;
    if (adminInfiniteMoneyRef.current) {
      savedTreasuryRef.current = initEcon.treasury;
      initEcon.treasury = ADMIN_INFINITE_TREASURY;
    }
    setPlayerCountry(country);
    setEconomy(initEcon);
    // Keep all nations' armies visible on the map (do not clear foreign troops!)
    setSelectedDivisionId(null);
    setDiplomacyTargetId(null);
    setCountrySelectOpen(false);
    setActivePanel(null);
    mapEngineRef.current?.setActivePlayerCountry(country.id, true);
  };

  const handleTogglePanel = (panel: StrategyPanelId) => {
    setCountrySelectOpen(false);
    setActivePanel((prev) => {
      const next = prev === panel ? null : panel;
      if (next === 'news') {
        setPaused((p) => {
          pausedBeforeNewsRef.current = p;
          return true;
        });
        setNewsIssues((curr) => curr.map((item) => (item.read ? item : { ...item, read: true })));
      }
      return next;
    });
  };

  const openResearchBranch = (branch: ResearchBranch) => {
    setResearchBranchTarget(branch);
    setActivePanel('research');
  };

  const handleModeChange = (mode: MapColorMode) => {
    if (mode === colorMode) return;
    playSubtleClick(soundEnabled);
    setColorMode(mode);
    mapEngineRef.current?.setColorMode(mode);
  };

  const handlePreset = (preset: keyof typeof REGION_TARGETS) => {
    playSubtleClick(soundEnabled);
    setActiveRegion(preset);
    mapEngineRef.current?.flyToPreset(preset);
  };

  const handleReliefChange = (val: number) => {
    setReliefDepth(val);
    mapEngineRef.current?.setReliefDepth(val);
  };

  // Connect active P2P multiplayer session (auto-pick assigned country, host authority & client sync)
  useEffect(() => {
    if (!mpSession || !worldData) return;

    const assignedId = mpLobbyState?.players.find(
      (p) => p.playerId === profile?.playerId
    )?.countryId;
    if (assignedId && !playerCountryRef.current) {
      const targetCountry = worldData.countryById.get(assignedId);
      if (targetCountry) {
        handleSelectCountry(targetCountry);
      }
    }

    mpSession.setCallbacks({
      onSpeedChange: (spd, isPaused) => {
        setPaused(isPaused || spd === 0);
        if (spd === 1) setGameSpeed(1);
        else if (spd === 2) setGameSpeed(2);
        else if (spd >= 3) setGameSpeed(5);
      },
      onWorldSnapshot: (snap) => {
        if (mpSession.role !== 'client') return;
        const wData = worldDataRef.current;
        if (wData && snap.provincePatches.length > 0) {
          for (const patch of snap.provincePatches) {
            const prov = wData.provinces[patch.provinceId];
            if (prov && prov.countryId !== patch.countryId) {
              const oldOwnerId = prov.countryId;
              const newCountry = wData.countryById.get(patch.countryId);
              prov.countryId = patch.countryId;
              prov.owner = patch.countryId;
              if (newCountry) prov.countryMeta = newCountry.meta;
              prov.politicalHex = patch.color;
              mapEngineRef.current?.recolorProvince(patch.provinceId, patch.color, oldOwnerId);
            }
          }
        }
        setDivisions(snap.divisions);
        setBattles(snap.battles);
        setDroneGroups(snap.droneGroups);
        setWars(snap.wars);
        setPaused(snap.paused || snap.speed === 0);
        if (snap.speed === 1) setGameSpeed(1);
        else if (snap.speed === 2) setGameSpeed(2);
        else if (snap.speed >= 3) setGameSpeed(5);
      },
      onClientOrder: (_fromPlayerId, countryId, order: MpClientOrder) => {
        if (mpSession.role !== 'host') return;
        const wData = worldDataRef.current;
        const wAdj = worldAdjRef.current;
        if (order.kind === 'move_division' && wData && wAdj) {
          const unit = divisionsRef.current.find(
            (d) => d.id === order.divisionId && d.countryId === countryId
          );
          if (!unit || !canIssueDivisionOrder(unit).allowed) return;
          const destProv = getProvinceById(wData, order.targetProvinceId);
          if (!destProv) return;
          const mpAlliedPairs = getAlliedPairsForPlayer();
          const path = findProvincePath(wAdj, unit.provinceId, order.targetProvinceId, (pid) => {
            const pr = wData.provinces[pid];
            if (!pr) return false;
            return (
              pr.countryId === countryId ||
              areCountriesAllied(countryId, pr.countryId, mpAlliedPairs)
            );
          });
          if (!path || path.length === 0) return;
          setDivisions((prev) =>
            prev.map((d) =>
              d.id === unit.id && !d.inCombat && !d.isRetreating
                ? {
                    ...d,
                    path,
                    targetProvinceId: order.targetProvinceId,
                    stepProgress: 0,
                  }
                : d
            )
          );
        } else if (order.kind === 'set_factory_split' && aiBrainRef.current) {
          const ae = aiBrainRef.current.economies.get(countryId);
          if (ae) {
            const clamped = Math.max(0, Math.min(ae.totalFactories, order.militaryFactories));
            ae.militaryFactories = clamped;
            ae.consumerFactories = ae.totalFactories - clamped;
          }
        } else if (order.kind === 'recall_drones') {
          setDroneGroups((prev) =>
            prev.map((g) => {
              if (g.countryId !== countryId || g.inCombat || g.returning) return g;
              if (order.groupId && g.id !== order.groupId) return g;
              return { ...g, returning: true };
            })
          );
        }
      },
      onNotice: (txt) => setMoveNotice(txt),
      onDisconnect: () => {
        setMoveNotice(
          languageRef.current === 'uk'
            ? 'З’єднання з хостом втрачено.'
            : 'Lost connection to host.'
        );
        onLeaveMultiplayer?.();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mpSession, worldData]);

  // Economy / panel action handlers
  const handleFactorySplit = (nextMilitary: number) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const drone = prev.droneFactories ?? 0;
      const air = prev.aircraftFactories ?? 0;
      const msl = prev.missileFactories ?? 0;
      const available = Math.max(0, prev.totalFactories - drone - air - msl);
      const clampedMil = Math.max(0, Math.min(available, nextMilitary));
      if (mpSession?.role === 'client' && playerCountryRef.current) {
        mpSession.clientSendOrder(playerCountryRef.current.id, {
          kind: 'set_factory_split',
          militaryFactories: clampedMil,
        });
      }
      return {
        ...prev,
        militaryFactories: clampedMil,
        consumerFactories: available - clampedMil,
      };
    });
  };

  const handleDroneFactorySplit = (nextDrone: number) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const clampedDrone = Math.max(0, Math.min(prev.totalFactories, nextDrone));
      const remaining = prev.totalFactories - clampedDrone;
      const nextAir = Math.min(prev.aircraftFactories ?? 0, remaining);
      const nextMsl = Math.min(prev.missileFactories ?? 0, remaining - nextAir);
      const nextMil = Math.min(prev.militaryFactories, remaining - nextAir - nextMsl);
      return {
        ...prev,
        droneFactories: clampedDrone,
        aircraftFactories: nextAir,
        missileFactories: nextMsl,
        militaryFactories: nextMil,
        consumerFactories: remaining - nextAir - nextMsl - nextMil,
      };
    });
  };

  const handleAircraftFactorySplit = (nextAir: number) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const drone = prev.droneFactories ?? 0;
      const msl = prev.missileFactories ?? 0;
      const clampedAir = Math.max(0, Math.min(prev.totalFactories - drone - msl, nextAir));
      const remaining = prev.totalFactories - drone - msl - clampedAir;
      const nextMil = Math.min(prev.militaryFactories, remaining);
      return {
        ...prev,
        aircraftFactories: clampedAir,
        militaryFactories: nextMil,
        consumerFactories: remaining - nextMil,
      };
    });
  };

  const handleSelectProductionAircraft = (planeId: string) => {
    setEconomy((prev) => (prev ? { ...prev, selectedProductionAircraftId: planeId } : prev));
  };

  const handleMissileFactorySplit = (nextMsl: number) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const drone = prev.droneFactories ?? 0;
      const air = prev.aircraftFactories ?? 0;
      const clampedMsl = Math.max(0, Math.min(prev.totalFactories - drone - air, nextMsl));
      const remaining = prev.totalFactories - drone - air - clampedMsl;
      const nextMil = Math.min(prev.militaryFactories, remaining);
      return {
        ...prev,
        missileFactories: clampedMsl,
        militaryFactories: nextMil,
        consumerFactories: remaining - nextMil,
      };
    });
  };

  const handleSelectProductionMissileTier = (tier: MissileTier) => {
    setEconomy((prev) => (prev ? { ...prev, selectedProductionMissileTier: tier } : prev));
  };

  const getEffectiveTrainSec = (state: CountryEconomyState) => {
    const lawMods = getActivePolicyModifiers(state.activePolicies ?? []);
    const pct =
      state.trainSpeedPct +
      IDEOLOGY_BUFFS[state.ideology].trainSpeedPct +
      lawMods.trainSpeedPct;
    return Math.max(12, Math.round(DIVISION_TRAIN_SECONDS / (1 + pct / 100)));
  };

  const handleTrainInfantry = () => {
    if (!economy || !playerCountry) return;
    const infCommitted =
      economy.divisions + economy.trainingItems.filter((i) => i.type === 'infantry').length;
    const cost = getNextInfantryCost(infCommitted);
    if (economy.treasury < cost || economy.manpower < INFANTRY_TRAIN_MANPOWER) {
      return;
    }
    const sec = getEffectiveTrainSec(economy);
    setEconomy((prev) => {
      if (!prev) return prev;
      const committed =
        prev.divisions + prev.trainingItems.filter((i) => i.type === 'infantry').length;
      const prevCost = getNextInfantryCost(committed);
      if (prev.treasury < prevCost || prev.manpower < INFANTRY_TRAIN_MANPOWER) {
        return prev;
      }
      const nextItems = [
        ...prev.trainingItems,
        {
          id: `trn_inf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: 'infantry' as const,
          remainingSec: sec,
          totalSec: sec,
        },
      ];
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - prevCost,
        manpower: prev.manpower - INFANTRY_TRAIN_MANPOWER,
        housingDecayDays: Math.min(60, prev.housingDecayDays + 4),
        trainingItems: nextItems,
        trainingQueue: nextItems.length,
      };
    });
    setMoveNotice(
      language === 'uk'
        ? `Формування піхоти розпочато (${sec}с · -10k людей)`
        : `Infantry training started (${sec}s · -10k manpower)`
    );
  };

  const handleDisbandInfantry = () => {
    if (!economy || !playerCountry || economy.divisions <= 0) return;
    setEconomy((prev) => {
      if (!prev || prev.divisions <= 0) return prev;
      return {
        ...prev,
        divisions: prev.divisions - 1,
        manpower: prev.manpower + Math.round(INFANTRY_TRAIN_MANPOWER * 0.5),
      };
    });
    setDivisions((prev) => {
      if (selectedDivisionId) {
        const selIdx = prev.findIndex(
          (d) =>
            d.id === selectedDivisionId &&
            d.countryId === playerCountry.id &&
            d.type === 'infantry'
        );
        if (selIdx !== -1) {
          setSelectedDivisionId(null);
          return [...prev.slice(0, selIdx), ...prev.slice(selIdx + 1)];
        }
      }
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].countryId === playerCountry.id && prev[i].type === 'infantry') {
          return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
      }
      return prev;
    });
  };

  const handleTrainAntiTank = () => {
    if (!economy || !playerCountry) return;
    if (getAntiTankTechLevel(economy.completedTechs) < 1) {
      setMoveNotice(
        language === 'uk'
          ? 'Для формування ПТ-дивізій потрібна технологія «РПГ / Базові ПТ»'
          : 'Research RPG / Basic AT to unlock anti-tank divisions'
      );
      return;
    }
    const atCommitted =
      (economy.atDivisions ?? 0) + economy.trainingItems.filter((i) => i.type === 'antitank').length;
    const cost = getNextAntiTankCost(atCommitted);
    if (economy.treasury < cost || economy.manpower < AT_TRAIN_MANPOWER) return;
    const sec = getEffectiveTrainSec(economy);
    setEconomy((prev) => {
      if (!prev || getAntiTankTechLevel(prev.completedTechs) < 1) return prev;
      const committed =
        (prev.atDivisions ?? 0) + prev.trainingItems.filter((i) => i.type === 'antitank').length;
      const prevCost = getNextAntiTankCost(committed);
      if (prev.treasury < prevCost || prev.manpower < AT_TRAIN_MANPOWER) return prev;
      const nextItems = [
        ...prev.trainingItems,
        {
          id: `trn_at_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: 'antitank' as const,
          remainingSec: sec,
          totalSec: sec,
        },
      ];
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - prevCost,
        manpower: prev.manpower - AT_TRAIN_MANPOWER,
        housingDecayDays: Math.min(60, prev.housingDecayDays + 4),
        trainingItems: nextItems,
        trainingQueue: nextItems.length,
      };
    });
    setMoveNotice(
      language === 'uk'
        ? `Формування ПТ-дивізії розпочато (${sec}с · -10k людей)`
        : `Anti-tank training started (${sec}s · -10k manpower)`
    );
  };

  const handleDisbandAntiTank = () => {
    if (!economy || !playerCountry || (economy.atDivisions ?? 0) <= 0) return;
    setEconomy((prev) => {
      if (!prev || (prev.atDivisions ?? 0) <= 0) return prev;
      return {
        ...prev,
        atDivisions: (prev.atDivisions ?? 0) - 1,
        manpower: prev.manpower + Math.round(AT_TRAIN_MANPOWER * 0.5),
      };
    });
    setDivisions((prev) => {
      if (selectedDivisionId) {
        const selIdx = prev.findIndex(
          (d) =>
            d.id === selectedDivisionId &&
            d.countryId === playerCountry.id &&
            d.type === 'antitank'
        );
        if (selIdx !== -1) {
          setSelectedDivisionId(null);
          return [...prev.slice(0, selIdx), ...prev.slice(selIdx + 1)];
        }
      }
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].countryId === playerCountry.id && prev[i].type === 'antitank') {
          return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
      }
      return prev;
    });
  };

  const handleTrainTank = () => {
    if (!economy || !playerCountry) return;
    if (getTankTechLevel(economy.completedTechs) < 1) {
      setMoveNotice(
        language === 'uk'
          ? 'Для формування танків потрібна технологія «Базові танки»'
          : 'Research Basic Tanks to unlock tank divisions'
      );
      return;
    }
    const tankCommitted =
      economy.tankDivisions + economy.trainingItems.filter((i) => i.type === 'tank').length;
    const cost = getNextTankCost(tankCommitted);
    if (economy.treasury < cost || economy.manpower < TANK_TRAIN_MANPOWER) {
      return;
    }
    const sec = getEffectiveTrainSec(economy);
    setEconomy((prev) => {
      if (!prev || getTankTechLevel(prev.completedTechs) < 1) return prev;
      const committed =
        prev.tankDivisions + prev.trainingItems.filter((i) => i.type === 'tank').length;
      const prevCost = getNextTankCost(committed);
      if (prev.treasury < prevCost || prev.manpower < TANK_TRAIN_MANPOWER) {
        return prev;
      }
      const nextItems = [
        ...prev.trainingItems,
        {
          id: `trn_tnk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: 'tank' as const,
          remainingSec: sec,
          totalSec: sec,
        },
      ];
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - prevCost,
        manpower: prev.manpower - TANK_TRAIN_MANPOWER,
        housingDecayDays: Math.min(60, prev.housingDecayDays + 5),
        trainingItems: nextItems,
        trainingQueue: nextItems.length,
      };
    });
    setMoveNotice(
      language === 'uk'
        ? `Формування танків розпочато (${sec}с · -10k людей)`
        : `Tank training started (${sec}s · -10k manpower)`
    );
  };

  const handleDisbandTank = () => {
    if (!economy || !playerCountry || economy.tankDivisions <= 0) return;
    setEconomy((prev) => {
      if (!prev || prev.tankDivisions <= 0) return prev;
      return {
        ...prev,
        tankDivisions: prev.tankDivisions - 1,
        manpower: prev.manpower + Math.round(TANK_TRAIN_MANPOWER * 0.5),
      };
    });
    setDivisions((prev) => {
      if (selectedDivisionId) {
        const selIdx = prev.findIndex(
          (d) =>
            d.id === selectedDivisionId &&
            d.countryId === playerCountry.id &&
            d.type === 'tank'
        );
        if (selIdx !== -1) {
          setSelectedDivisionId(null);
          return [...prev.slice(0, selIdx), ...prev.slice(selIdx + 1)];
        }
      }
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].countryId === playerCountry.id && prev[i].type === 'tank') {
          return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
      }
      return prev;
    });
  };

  const handleSelectFocus = (focus: FocusNode) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      if (prev.completedFocuses.includes(focus.id)) return prev;
      if (prev.activeFocus) return prev; // Block selecting any other focus while researching
      if (prev.completedFocuses.length >= MAX_FOCUS_CHOICES) return prev; // Permanent max 2 per match
      if (focus.requires && !prev.completedFocuses.includes(focus.requires)) return prev;
      if (prev.politicalPower < focus.cost) return prev;
      return {
        ...prev,
        politicalPower: prev.politicalPower - focus.cost,
        activeFocus: {
          id: focus.id,
          daysLeft: FOCUS_DURATION_DAYS,
          totalDays: FOCUS_DURATION_DAYS,
        },
      };
    });
  };

  const applySeparatistSpawn = (res: ReturnType<typeof spawnSeparatistState>) => {
    if (!res.spawned || !res.separatistCountry) return false;
    mapEngineRef.current?.registerDynamicCountry(res.separatistCountry.id);
    for (const rc of res.recoloredProvinces) {
      mapEngineRef.current?.recolorProvince(rc.provinceId, rc.color, rc.oldOwnerId);
    }
    if (res.capitalProvinceId !== undefined && res.capitalCityName) {
      mapEngineRef.current?.promoteProvinceCapital(
        res.capitalProvinceId,
        res.separatistCountry,
        res.capitalCityName
      );
    }
    divisionsRef.current = res.divisions;
    setDivisions(res.divisions);
    warsRef.current = res.wars;
    setWars(res.wars);
    setMoveNotice(res.message);
    return true;
  };

  const handleChangeIdeology = (ideology: IdeologyId) => {
    const prevEcon = economyRef.current;
    const pCountry = playerCountryRef.current;
    const wData = worldDataRef.current;
    if (!prevEcon || prevEcon.ideology === ideology) return;
    if (
      !adminInfiniteMoneyRef.current &&
      prevEcon.treasury < IDEOLOGY_CHANGE_COST_MONEY
    ) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Недостатньо коштів для зміни ідеології: потрібно 35 000 $ та ${IDEOLOGY_CHANGE_COST_PP} ПВ.`
          : `Not enough funds to switch ideology: requires $35,000 and ${IDEOLOGY_CHANGE_COST_PP} PP.`
      );
      return;
    }
    if (prevEcon.politicalPower < IDEOLOGY_CHANGE_COST_PP) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Недостатньо політичної влади для зміни ідеології: потрібно ${IDEOLOGY_CHANGE_COST_PP} ПВ та 35 000 $.`
          : `Not enough political power to switch ideology: requires ${IDEOLOGY_CHANGE_COST_PP} PP and $35,000.`
      );
      return;
    }
    const isRadicalShock = RADICAL_IDEOLOGIES.has(ideology) && ideology !== prevEcon.ideology;
    const nextTrust = isRadicalShock
      ? Math.max(0, (prevEcon.peopleTrust ?? 78) - 28)
      : Math.max(0, Math.min(100, prevEcon.peopleTrust ?? 78));
    setEconomy((prev) =>
      prev
        ? {
            ...prev,
            treasury: adminInfiniteMoneyRef.current
              ? ADMIN_INFINITE_TREASURY
              : Math.max(0, prev.treasury - IDEOLOGY_CHANGE_COST_MONEY),
            politicalPower: Math.max(0, prev.politicalPower - IDEOLOGY_CHANGE_COST_PP),
            ideology,
            peopleTrust: nextTrust,
            activePolicies: sanitizeActivePolicies(prev.activePolicies ?? []),
          }
        : prev
    );
    if (isRadicalShock && pCountry && wData) {
      if (nextTrust <= 35) {
        const res = spawnSeparatistState({
          world: wData,
          brain: aiBrainRef.current,
          parentId: pCountry.id,
          divisions: divisionsRef.current,
          wars: warsRef.current,
          currentDay: prevEcon.gameDateDays,
          language: languageRef.current,
          worldAdj: worldAdjRef.current ?? undefined,
          triggerReason: 'ideology',
        });
        if (applySeparatistSpawn(res)) {
          lastSeparatismDayRef.current = prevEcon.gameDateDays;
          setEconomy((prev) =>
            prev ? { ...prev, peopleTrust: Math.min(100, nextTrust + 12) } : prev
          );
          return;
        }
      }
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Політичний шок! Зміна курсу (−35 000 $, −${IDEOLOGY_CHANGE_COST_PP} ПВ) знизила довіру на -28% (зараз: ${Math.round(nextTrust)}%).`
          : `Political shock! Switching ideology (−$35,000, −${IDEOLOGY_CHANGE_COST_PP} PP) cut public trust by -28% (now: ${Math.round(nextTrust)}%).`
      );
    } else {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Ідеологію змінено (витрачено 35 000 $ та ${IDEOLOGY_CHANGE_COST_PP} ПВ).`
          : `Ideology changed (spent $35,000 and ${IDEOLOGY_CHANGE_COST_PP} PP).`
      );
    }
  };

  const triggerLawTrustSecessionCheck = (nextTrust: number, currentDay: number) => {
    if (nextTrust >= CRITICAL_LAW_TRUST_THRESHOLD) return;
    const pCountry = playerCountryRef.current;
    const wData = worldDataRef.current;
    if (!pCountry || !wData) return;
    const res = spawnSeparatistState({
      world: wData,
      brain: aiBrainRef.current,
      parentId: pCountry.id,
      divisions: divisionsRef.current,
      wars: warsRef.current,
      currentDay,
      language: languageRef.current,
      worldAdj: worldAdjRef.current ?? undefined,
      triggerReason: 'unrest',
    });
    if (applySeparatistSpawn(res)) {
      lastSeparatismDayRef.current = currentDay;
      setEconomy((prev) =>
        prev ? { ...prev, peopleTrust: Math.min(100, nextTrust + 12) } : prev
      );
    }
  };

  const handleTogglePolicy = (policy: PolicyItem) => {
    const prevEcon = economyRef.current;
    if (!prevEcon) return;
    if (prevEcon.activePolicies.includes(policy.id)) return;
    if (prevEcon.activePolicies.length >= MAX_ACTIVE_LAWS) return;
    if (findConflictingActivePolicy(prevEcon.activePolicies, policy)) return;
    if (prevEcon.politicalPower < policy.cost) return;

    const nextTrust = Math.max(
      0,
      Math.min(100, (prevEcon.peopleTrust ?? 78) + (policy.apply.trustDelta ?? 0))
    );
    // Pure, drift-free update: modifiers are computed dynamically from activePolicies
    // (no destructive +=/-= accumulation that could duplicate or disappear after reload/ideology switch!)
    setEconomy((prev) => {
      if (
        !prev ||
        prev.activePolicies.includes(policy.id) ||
        prev.activePolicies.length >= MAX_ACTIVE_LAWS ||
        findConflictingActivePolicy(prev.activePolicies, policy) ||
        prev.politicalPower < policy.cost
      ) {
        return prev;
      }
      return {
        ...prev,
        politicalPower: prev.politicalPower - policy.cost,
        activePolicies: sanitizeActivePolicies([...prev.activePolicies, policy.id]),
        stability: Math.max(0, Math.min(100, prev.stability + (policy.apply.stabilityBonus ?? 0))),
        peopleTrust: nextTrust,
      };
    });

    // Natural limiter: never block harsh laws, split into «Вільна [Назва]» if trust drops < 25%
    triggerLawTrustSecessionCheck(nextTrust, prevEcon.gameDateDays);
  };

  const handleRepealPolicy = (policy: PolicyItem) => {
    const prevEcon = economyRef.current;
    if (!prevEcon || !prevEcon.activePolicies.includes(policy.id)) return;

    const nextTrust = Math.max(
      0,
      Math.min(
        100,
        (prevEcon.peopleTrust ?? 78) - (policy.apply.trustDelta ?? 0) - LAW_REPEAL_TRUST_PENALTY
      )
    );
    setEconomy((prev) => {
      if (!prev || !prev.activePolicies.includes(policy.id)) return prev;
      return {
        ...prev,
        activePolicies: sanitizeActivePolicies(prev.activePolicies.filter((id) => id !== policy.id)),
        stability: Math.max(0, Math.min(100, prev.stability - (policy.apply.stabilityBonus ?? 0))),
        peopleTrust: nextTrust,
      };
    });

    triggerLawTrustSecessionCheck(nextTrust, prevEcon.gameDateDays);
  };

  const getTargetIntel = (targetId: string) => {
    const econ = aiBrainRef.current?.economies.get(targetId);
    if (!econ) return null;
    return {
      peopleTrust: Math.round(econ.peopleTrust ?? 75),
      sabotageDaysLeft: econ.sabotageDaysLeft ?? 0,
      debuffCount: econ.enactedDebuffLawIds?.length ?? 0,
    };
  };

  const handleUpgradeSpyNetwork = () => {
    const upgradeCosts = [12000, 24000, 40000];
    setEconomy((prev) => {
      if (!prev) return prev;
      const lvl = getEffectiveSpyLevel(prev);
      if (lvl >= 3) return prev;
      const cost = upgradeCosts[lvl];
      if (prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: prev.treasury - cost,
        spyNetworkLevel: Math.max(prev.spyNetworkLevel ?? 0, lvl + 1),
      };
    });
  };

  const handleEspionageAction = (
    targetId: string,
    op: 'propaganda' | 'sabotage' | 'separatism'
  ) => {
    const prevEcon = economyRef.current;
    const wData = worldDataRef.current;
    const targetEcon = aiBrainRef.current?.economies.get(targetId);
    const targetCountry = wData?.countryById.get(targetId);
    if (!prevEcon || !wData || !targetEcon || !targetCountry) return;

    const spyLevel = getEffectiveSpyLevel(prevEcon);
    const day = prevEcon.gameDateDays;
    const cdKey = `${targetId}:${op}`;
    if ((prevEcon.espionageCooldowns?.[cdKey] ?? 0) > day) return;
    const uk = languageRef.current === 'uk';

    if (op === 'propaganda') {
      if (spyLevel < 1 || prevEcon.treasury < 8000) return;
      targetEcon.peopleTrust = Math.max(0, (targetEcon.peopleTrust ?? 75) - 15);
      setEconomy((prev) =>
        prev
          ? {
              ...prev,
              treasury: prev.treasury - 8000,
              infiltratedTargets: { ...(prev.infiltratedTargets ?? {}), [targetId]: day },
              espionageCooldowns: { ...(prev.espionageCooldowns ?? {}), [cdKey]: day + 12 },
            }
          : prev
      );
      setMoveNotice(
        uk
          ? `Розвідка: протестна пропаганда у ${targetCountry.meta.uk} (-15% довіри, зараз: ${Math.round(targetEcon.peopleTrust)}%).`
          : `Intel: protest propaganda in ${targetCountry.meta.en} (-15% trust, now: ${Math.round(targetEcon.peopleTrust)}%).`
      );
    } else if (op === 'sabotage') {
      if (spyLevel < 2 || prevEcon.treasury < 16000) return;
      targetEcon.sabotageDaysLeft = 20;
      setEconomy((prev) =>
        prev
          ? {
              ...prev,
              treasury: prev.treasury - 16000,
              infiltratedTargets: { ...(prev.infiltratedTargets ?? {}), [targetId]: day },
              espionageCooldowns: { ...(prev.espionageCooldowns ?? {}), [cdKey]: day + 25 },
            }
          : prev
      );
      setMoveNotice(
        uk
          ? `Розвідка: саботаж на заводах ${targetCountry.meta.uk} на 20 днів (-25% податки, -35% випуск зброї)!`
          : `Intel: factory sabotage in ${targetCountry.meta.en} for 20 days (-25% taxes, -35% arms output)!`
      );
    } else if (op === 'separatism') {
      if (spyLevel < 3 || prevEcon.treasury < 35000 || (targetEcon.peopleTrust ?? 75) >= 35) return;
      const res = spawnSeparatistState({
        world: wData,
        brain: aiBrainRef.current,
        parentId: targetId,
        divisions: divisionsRef.current,
        wars: warsRef.current,
        currentDay: day,
        language: languageRef.current,
        worldAdj: worldAdjRef.current ?? undefined,
        triggerReason: 'espionage',
      });
      if (!applySeparatistSpawn(res)) {
        setMoveNotice(res.message);
        return;
      }
      setEconomy((prev) =>
        prev
          ? {
              ...prev,
              treasury: prev.treasury - 35000,
              infiltratedTargets: { ...(prev.infiltratedTargets ?? {}), [targetId]: day },
              espionageCooldowns: { ...(prev.espionageCooldowns ?? {}), [cdKey]: day + 45 },
            }
          : prev
      );
    }
  };

  const startCountryOfferCooldown = (countryId: string) => {
    const until = Date.now() + 20_000;
    countryOfferCooldownUntilRef.current = {
      ...countryOfferCooldownUntilRef.current,
      [countryId]: until,
    };
    setAllianceCooldowns({ ...countryOfferCooldownUntilRef.current });
  };

  const showDiplomaticOffer = (offer: DiplomaticOffer, bypassCooldown = false) => {
    const now = Date.now();
    if (!bypassCooldown) {
      if (diplomaticOfferRef.current) return false;
      if (now - lastGlobalOfferAtMsRef.current < 20_000) return false;
      if ((countryOfferCooldownUntilRef.current[offer.fromCountry.id] ?? 0) > now) return false;
    }
    lastGlobalOfferAtMsRef.current = now;
    diplomaticOfferRef.current = offer;
    pausedBeforeOfferRef.current = paused;
    setPaused(true);
    setDiplomaticOffer(offer);
    return true;
  };

  const resolveDiplomaticOffer = (
    accepted: boolean,
    decline?: DiplomaticDeclineSelection
  ) => {
    const active = diplomaticOfferRef.current ?? diplomaticOffer;
    diplomaticOfferRef.current = null;
    setDiplomaticOffer(null);
    if (active) {
      if (accepted) {
        active.onAccept();
      } else {
        const country = active.fromCountry;
        startCountryOfferCooldown(country.id);
        active.onDecline();
        if (decline && decline.codes.length > 0) {
          const targetIdeo =
            aiBrainRef.current?.economies.get(country.id)?.ideology ?? 'authoritarianism';
          setEconomy((prev) => {
            if (!prev) return prev;
            const curr = prev.relations[country.id] ?? {
              opinion: getInitialRelationOpinion(prev.ideology, targetIdeo),
              status: 'neutral' as const,
            };
            const nextOpinion = Math.max(
              -100,
              Math.min(100, curr.opinion + decline.totalPenalty)
            );
            return {
              ...prev,
              relations: {
                ...prev.relations,
                [country.id]: {
                  opinion: nextOpinion,
                  status:
                    nextOpinion < -20 || decline.highWarRisk
                      ? 'rival'
                      : curr.status,
                },
              },
            };
          });
          const titles = ALLIANCE_REJECTION_REASONS.filter((r) =>
            decline.codes.includes(r.code)
          )
            .map((r) => r.title[languageRef.current])
            .join(', ');
          const uk = languageRef.current === 'uk';
          const wDataNow = worldDataRef.current;
          const pNow = playerCountryRef.current;
          if (wDataNow && pNow) {
            const refNews = generateDiplomacyNews(
              newsTrackerRef.current,
              wDataNow,
              'refusal',
              pNow.id,
              country.id,
              (economyRef.current?.gameDateDays ?? 0) + 1
            );
            if (refNews) setNewsIssues((prev) => [refNews, ...prev].slice(0, 40));
          }
          setMoveNotice(
            uk
              ? `Ви відхилили звернення держави ${country.meta.uk} (${decline.totalPenalty} до відносин). Причина: ${titles}.${decline.highWarRisk ? ' Високий ризик війни!' : ''}`
              : `Declined proposal from ${country.meta.en} (${decline.totalPenalty} opinion). Reason: ${titles}.${decline.highWarRisk ? ' High war risk!' : ''}`
          );
        }
      }
    }
    if (!pausedBeforeOfferRef.current) {
      setPaused(false);
    }
  };

  const handleForceCapitulate = (loserId: string) => {
    const wData = worldDataRef.current;
    const pCountry = playerCountryRef.current;
    const curEcon = economyRef.current;
    if (!wData || !pCountry || !curEcon) return;
    const res = executeForceCapitulation({
      world: wData,
      brain: aiBrainRef.current,
      victorId: pCountry.id,
      loserId,
      wars: warsRef.current,
      truces: trucesRef.current,
      divisions: divisionsRef.current,
      battles: battlesRef.current,
      currentDay: curEcon.gameDateDays,
      language: languageRef.current,
      annexAll: true,
      worldAdj: worldAdjRef.current ?? undefined,
    });
    if (!res.allowed) {
      if (res.reason) setMoveNotice(res.reason);
      return;
    }
    warsRef.current = res.wars;
    trucesRef.current = res.truces;
    divisionsRef.current = res.divisions;
    battlesRef.current = res.battles;
    setWars(res.wars);
    setTruces(res.truces);
    setDivisions(res.divisions);
    setBattles(res.battles);
    for (const rc of res.recoloredProvinces) {
      mapEngineRef.current?.recolorProvince(rc.provinceId, rc.color, rc.oldOwnerId);
    }
    for (const deadId of res.abolishedCountryIds) {
      mapEngineRef.current?.removeCountryContour(deadId);
    }
    mapEngineRef.current?.registerDynamicCountry(pCountry.id);
    if (res.freeStateCountry && res.freeCapitalProvinceId !== undefined) {
      mapEngineRef.current?.registerDynamicCountry(res.freeStateCountry.id);
      mapEngineRef.current?.promoteProvinceCapital(
        res.freeCapitalProvinceId,
        res.freeStateCountry,
        res.freeCapitalCityName
      );
      setDiplomacyTargetId(res.freeStateCountry.id);
    }
    if (res.clearedCollapseIds.includes(pCountry.id)) {
      setEconomy((prev) =>
        prev ? { ...prev, civilWarCollapse: false, civilWarPartnerId: null } : prev
      );
    }
    if (res.message) setMoveNotice(res.message);
    const capNews = generateCapitulationNews(
      newsTrackerRef.current,
      wData,
      pCountry.id,
      loserId,
      curEcon.gameDateDays,
      !res.freeStateCountry
    );
    if (capNews) setNewsIssues((prev) => [capNews, ...prev].slice(0, 40));
    if (loserId !== pCountry.id) {
      const outcomeKey = `win_${pCountry.id}_${loserId}_${curEcon.gameDateDays}`;
      if (!recordedOutcomeKeysRef.current.has(outcomeKey)) {
        recordedOutcomeKeysRef.current.add(outcomeKey);
        void recordGameWin();
        const loserMeta = wData.countryById.get(loserId)?.meta;
        setMatchOutcome({
          result: 'victory',
          opponentName:
            languageRef.current === 'uk'
              ? loserMeta?.uk ?? loserId
              : loserMeta?.en ?? loserId,
        });
      }
    }
  };

  const handlePressureAggressor = (warId: string) => {
    if (!economy || !playerCountry || !worldData) return;
    const war = wars.find((w) => w.id === warId && w.status === 'active');
    if (!war) return;
    const aggressor = worldData.countries.find((c) => c.id === war.aggressorId);
    if (!aggressor) return;

    // If the player controls the aggressor's capital -> direct forced capitulation!
    if (isCapitalControlledBy(worldData, aggressor.id, playerCountry.id)) {
      handleForceCapitulate(aggressor.id);
      return;
    }

    const cost = MICROSTATE_IDS.has(playerCountry.id) ? 8 : 15;
    if (economy.politicalPower < cost) return;

    const result = evaluatePressureVerdict(playerCountry, economy, aggressor, war);
    setLastVerdict({ warId, result });

    setEconomy((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        politicalPower:
          prev.politicalPower - cost + (result.verdict === 'peace' ? 8 : 0),
        stability: Math.min(
          100,
          prev.stability + (result.verdict === 'peace' ? 4 : 0)
        ),
      };
    });

    if (result.verdict === 'peace') {
      const nextTruces = addTruce(
        trucesRef.current,
        war.aggressorId,
        war.defenderId,
        economy.gameDateDays
      );
      trucesRef.current = nextTruces;
      setTruces(nextTruces);
    }

    setWars((prev) => {
      const next = prev.map((w) =>
        w.id === warId
          ? result.verdict === 'peace'
            ? { ...w, status: 'ended' as const }
            : { ...w, pressureScore: w.pressureScore + result.addedPressure }
          : w
      );
      warsRef.current = next;
      return next;
    });

    if (result.verdict === 'peace') {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Війну зупинено! Світова система визнала ваш тиск проти ${aggressor.meta.uk} (перемир'я ${TRUCE_DURATION_DAYS} дн.).`
          : `War ended! The global system enforced peace against ${aggressor.meta.en} (${TRUCE_DURATION_DAYS}d truce).`
      );
    }
  };

  const handleStartResearch = (tech: TechNode) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      if (adminInstantResearchRef.current) {
        if (prev.completedTechs.includes(tech.id)) return prev;
        return applyTechCompletion(prev, [tech.id]);
      }
      if (prev.treasury < tech.cost) return prev;
      const freeIdx = prev.labs.findIndex((l) => !l.locked && !l.techId);
      if (freeIdx === -1) return prev;
      const nextLabs = prev.labs.map((l, idx) =>
        idx === freeIdx
          ? { ...l, techId: tech.id, progressDays: 0, totalDays: tech.days }
          : l
      );
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - tech.cost,
        labs: nextLabs,
      };
    });
    if (adminInstantResearchRef.current) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `Досліджено миттєво: ${tech.name.uk}`
          : `Researched instantly: ${tech.name.en}`
      );
    }
  };

  const handleCancelLab = (labId: number) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        labs: prev.labs.map((l) =>
          l.id === labId ? { ...l, techId: null, progressDays: 0, totalDays: 0 } : l
        ),
      };
    });
  };

  const handleUnlockLab = () => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const locked = prev.labs.find((l) => l.locked);
      if (!locked || prev.treasury < locked.unlockCost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - locked.unlockCost,
        labs: prev.labs.map((l) => (l.id === locked.id ? { ...l, locked: false } : l)),
      };
    });
  };

  const handleBuildTileProject = (
    tileKey: string,
    type: 'bunkers' | 'missiles' | 'radiumLab' | 'droneWorkshop' | 'droneLauncher'
  ) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const current = prev.tileProjects[tileKey] ?? {
        bunkers: 0,
        missiles: 0,
        radiumLab: 0,
        droneWorkshop: 0,
        droneLauncher: 0,
      };
      if (type === 'radiumLab') {
        if (current.radiumLab >= 1 || !prev.completedTechs.includes('ind_fact_2')) return prev;
        if (prev.treasury < TILE_PROJECT_COSTS.radiumLab) return prev;
        return {
          ...prev,
          treasury: adminInfiniteMoneyRef.current
            ? ADMIN_INFINITE_TREASURY
            : prev.treasury - TILE_PROJECT_COSTS.radiumLab,
          hasRadiumAccess: true,
          tileProjects: {
            ...prev.tileProjects,
            [tileKey]: { ...current, radiumLab: 1 },
          },
        };
      }
      if (type === 'bunkers') {
        if (current.bunkers >= 3) return prev;
        const cost = TILE_PROJECT_COSTS.bunkers[current.bunkers];
        if (prev.treasury < cost) return prev;
        return {
          ...prev,
          treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
          tileProjects: {
            ...prev.tileProjects,
            [tileKey]: { ...current, bunkers: current.bunkers + 1 },
          },
        };
      }
      if (type === 'droneWorkshop') {
        const curWs = current.droneWorkshop ?? 0;
        if (curWs >= 3) return prev;
        const cost = TILE_PROJECT_COSTS.droneWorkshop[curWs];
        if (prev.treasury < cost) return prev;
        return {
          ...prev,
          treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
          tileProjects: {
            ...prev.tileProjects,
            [tileKey]: { ...current, droneWorkshop: curWs + 1 },
          },
        };
      }
      if (type === 'droneLauncher') {
        const curLn = current.droneLauncher ?? 0;
        if (curLn >= 3) return prev;
        const cost = TILE_PROJECT_COSTS.droneLauncher[curLn];
        if (prev.treasury < cost) return prev;
        return {
          ...prev,
          treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
          tileProjects: {
            ...prev.tileProjects,
            [tileKey]: { ...current, droneLauncher: curLn + 1 },
          },
        };
      }
      if (current.missiles >= 3) return prev;
      const cost = TILE_PROJECT_COSTS.missiles[current.missiles];
      if (prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
        tileProjects: {
          ...prev.tileProjects,
          [tileKey]: { ...current, missiles: current.missiles + 1 },
        },
      };
    });
  };

  // Sync Drone Launcher OR Airport red radius ring & ~6-hex region onto the world map
  useEffect(() => {
    const engine = mapEngineRef.current;
    const wData = worldDataRef.current;
    if (!engine || !wData) {
      return;
    }
    if (droneDeployMode) {
      const prov = getProvinceById(wData, Number(droneDeployMode.launcherTileKey));
      if (!prov) {
        engine.setDroneRangeOverlay(null);
        return;
      }
      const radiusPx = getDroneRangeWorldPx(prov.lat, droneDeployMode.rangeKm);
      engine.setDroneRangeOverlay({
        x: prov.seedX,
        y: prov.seedY,
        radiusPx,
        targetProvinceId: droneDeployMode.targetProvinceId,
        regionProvinceIds: droneDeployMode.regionProvinceIds,
      });
      return;
    }
    if (airDeployMode) {
      const prov = getProvinceById(wData, airDeployMode.airfieldProvinceId);
      if (!prov) {
        engine.setDroneRangeOverlay(null);
        return;
      }
      const radiusPx = getDroneRangeWorldPx(prov.lat, airDeployMode.rangeKm);
      engine.setDroneRangeOverlay({
        x: prov.seedX,
        y: prov.seedY,
        radiusPx,
        targetProvinceId: airDeployMode.targetProvinceId,
        regionProvinceIds: airDeployMode.regionProvinceIds,
      });
      return;
    }
    if (missileLaunchMode) {
      const prov = getProvinceById(wData, Number(missileLaunchMode.launcherTileKey));
      if (!prov) {
        engine.setDroneRangeOverlay(null);
        return;
      }
      const radiusPx = getDroneRangeWorldPx(prov.lat, missileLaunchMode.rangeKm);
      engine.setDroneRangeOverlay({
        x: prov.seedX,
        y: prov.seedY,
        radiusPx,
        targetProvinceId: missileLaunchMode.targetProvinceId,
        regionProvinceIds: [],
      });
      return;
    }
    engine.setDroneRangeOverlay(null);
  }, [droneDeployMode, airDeployMode, missileLaunchMode]);

  const handleStartMissileLaunch = (launcherTileKey: string, tier: MissileTier) => {
    const econ = economyRef.current;
    if (!econ) return;
    const launcherLv = econ.tileProjects[launcherTileKey]?.missiles ?? 0;
    // Strict tier match: launcher level MUST equal missile tier
    if (launcherLv !== tier) return;
    const readyCount = Math.floor(econ.missileStockByTier?.[tier] ?? 0);
    if (readyCount < 1) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? `На складі немає ракет ${tier}-го рівня! Виробіть їх у вкладці Production.`
          : `No Tier ${tier} missiles in stockpile! Produce them under Production.`
      );
      return;
    }
    const spec = MISSILE_SPECS[tier];
    setDroneDeployMode(null);
    setAirDeployMode(null);
    setMissileLaunchMode({
      launcherTileKey,
      tier,
      rangeKm: spec.rangeKm,
      targetProvinceId: null,
      splashProvinceIds: [],
    });
    mapEngineRef.current?.clearSelection();
  };

  const handleConfirmMissileLaunch = () => {
    const mode = missileLaunchMode;
    const wData = worldDataRef.current;
    const pCountry = playerCountryRef.current;
    const econ = economyRef.current;
    if (!mode || mode.targetProvinceId === null || !wData || !pCountry || !econ) return;

    const launcherProv = getProvinceById(wData, Number(mode.launcherTileKey));
    const targetProv = getProvinceById(wData, mode.targetProvinceId);
    if (!launcherProv || !targetProv) return;

    const readyCount = Math.floor(econ.missileStockByTier?.[mode.tier] ?? 0);
    if (readyCount < 1) {
      setMissileLaunchMode(null);
      return;
    }

    const spec = MISSILE_SPECS[mode.tier];
    const centerEnemies = divisionsRef.current.filter(
      (d) =>
        d.provinceId === targetProv.id &&
        areCountriesAtWar(warsRef.current, pCountry.id, d.countryId)
    );
    if (centerEnemies.length === 0) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Оберіть конкретний ворожий квадрат із дивізією всередині червоного кола!'
          : 'Select an enemy hex with a division inside the red range circle!'
      );
      return;
    }

    // Deduct EXACTLY 1 missile of the matching tier
    setEconomy((prev) => {
      if (!prev) return prev;
      const stock = {
        1: prev.missileStockByTier?.[1] ?? 0,
        2: prev.missileStockByTier?.[2] ?? 0,
        3: prev.missileStockByTier?.[3] ?? 0,
      };
      if (Math.floor(stock[mode.tier]) < 1) return prev;
      stock[mode.tier] = Math.max(0, Math.round((stock[mode.tier] - 1) * 1000) / 1000);
      return { ...prev, missileStockByTier: stock };
    });

    // Precision single-hex strike: damage ONLY enemy divisions on the exact chosen square (-35%/-55%/-75% maxHP).
    // HARD GUARANTEE: Missile NEVER kills a division — minimum 5 HP always survives!
    let hitCenterCount = 0;
    const nextDivs = divisionsRef.current.map((d) => {
      if (!areCountriesAtWar(warsRef.current, pCountry.id, d.countryId)) return d;
      if (d.provinceId !== targetProv.id) return d;
      hitCenterCount += 1;
      const maxHp = d.maxHp || 100;
      const dmg = (maxHp * spec.centerDmgPct) / 100;
      const nextHp = d.hp <= spec.minHpFloor ? d.hp : Math.max(spec.minHpFloor, d.hp - dmg);
      return { ...d, hp: Math.round(nextHp * 10) / 10 };
    });

    divisionsRef.current = nextDivs;
    setDivisions(nextDivs);
    mapEngineRef.current?.triggerMissileStrike(
      launcherProv.seedX,
      launcherProv.seedY,
      targetProv.seedX,
      targetProv.seedY,
      mode.tier
    );
    setMissileLaunchMode(null);
    setMoveNotice(
      languageRef.current === 'uk'
        ? `Точковий удар (Рів. ${mode.tier}) по квадрату ${targetProv.code}: уражено ${hitCenterCount} див. (-${spec.centerDmgPct}% HP, мін. 5 HP).`
        : `Precision strike (Tier ${mode.tier}) on hex ${targetProv.code}: hit ${hitCenterCount} div. (-${spec.centerDmgPct}% HP, min 5 HP).`
    );
  };

  // Sync built tile fortifications & drone structures to the 2.5D world map renderer
  useEffect(() => {
    mapEngineRef.current?.setTileProjects(economy?.tileProjects ?? {});
  }, [economy?.tileProjects]);

  // Sync player-built Ports & cut-off non-port cities to CanvasWorldMap
  useEffect(() => {
    const builtIds = new Set<number>();
    if (economy?.cityBuilds) {
      for (const [k, cb] of Object.entries(economy.cityBuilds)) {
        if (cb?.portBuilt) builtIds.add(Number(k));
      }
    }
    mapEngineRef.current?.setBuiltPortProvinceIds(builtIds);
  }, [economy?.cityBuilds]);

  useEffect(() => {
    mapEngineRef.current?.setCutOffCityProvinceIds(new Set(economy?.cutOffCityIds ?? []));
  }, [economy?.cutOffCityIds]);

  const resolveTileLabel = (tileKey: string): string => {
    const wData = worldDataRef.current;
    const prov = wData ? getProvinceById(wData, Number(tileKey)) : undefined;
    return prov ? prov.code : `#${tileKey}`;
  };

  const handleQueueDrone = (workshopTileKey: string, spec: DroneProjectSpec) => {
    setEconomy((prev) => {
      if (!prev || prev.treasury < spec.cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - spec.cost,
        droneQueue: [
          ...(prev.droneQueue ?? []),
          {
            id: spec.id,
            workshopTileKey,
            name: spec.name,
            droneType: spec.droneType,
            level: spec.level,
            daysLeft: spec.days,
            totalDays: spec.days,
            count: spec.batchCount,
          },
        ],
      };
    });
  };

  const handleStartDroneDeployMode = (
    launcherTileKey: string,
    counts: DroneCounts,
    rangeKm: number
  ) => {
    const total = getTotalDroneCount(counts);
    if (total <= 0) return;
    setActivePanel(null);
    setDroneDeployMode({
      launcherTileKey,
      counts: {
        fpv: Math.max(0, Math.floor(counts.fpv)),
        interceptor: Math.max(0, Math.floor(counts.interceptor)),
        bomber: Math.max(0, Math.floor(counts.bomber)),
      },
      rangeKm,
      targetProvinceId: null,
      regionProvinceIds: [],
    });
    const wData = worldDataRef.current;
    const prov = wData ? getProvinceById(wData, Number(launcherTileKey)) : undefined;
    if (prov) {
      setMoveNotice(
        language === 'uk'
          ? `Оберіть регіон (~6 клітинок) у червоному радіусі (${rangeKm} км) та натисніть «Висадити»`
          : `Click a target region (~6 hexes) inside the red range ring (${rangeKm} km) and press Deploy`
      );
    }
  };

  const handleConfirmDroneDeploy = () => {
    if (!droneDeployMode || droneDeployMode.targetProvinceId === null) return;
    const wData = worldDataRef.current;
    const wAdj = worldAdjRef.current;
    const player = playerCountryRef.current;
    const econ = economyRef.current;
    if (!wData || !player || !econ) return;

    const launcherProv = getProvinceById(wData, Number(droneDeployMode.launcherTileKey));
    const targetProv = getProvinceById(wData, droneDeployMode.targetProvinceId);
    if (!launcherProv || !targetProv) return;

    const avail = econ.droneStockByType ?? { fpv: 0, interceptor: 0, bomber: 0 };
    const sendCounts: DroneCounts = {
      fpv: Math.min(droneDeployMode.counts.fpv, Math.floor(avail.fpv)),
      interceptor: Math.min(droneDeployMode.counts.interceptor, Math.floor(avail.interceptor)),
      bomber: Math.min(droneDeployMode.counts.bomber, Math.floor(avail.bomber)),
    };
    const sendTotal = getTotalDroneCount(sendCounts);
    if (sendTotal <= 0) return;

    const regionIds =
      droneDeployMode.regionProvinceIds.length > 0
        ? droneDeployMode.regionProvinceIds
        : wAdj
          ? getDroneRegionCluster(wData, wAdj, targetProv.id, 6)
          : [targetProv.id];
    const targetLabel = targetProv.code ?? `#${targetProv.id}`;

    const newGroup: DroneGroup = {
      id: `drg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      countryId: player.id,
      countryColor: player.meta.color,
      launcherTileKey: droneDeployMode.launcherTileKey,
      originX: launcherProv.seedX,
      originY: launcherProv.seedY,
      targetProvinceId: targetProv.id,
      targetLabel,
      regionProvinceIds: regionIds,
      x: targetProv.seedX,
      y: targetProv.seedY,
      counts: sendCounts,
      levels: {
        fpv: getDroneTypeTechLevel(econ.completedTechs, 'fpv'),
        interceptor: getDroneTypeTechLevel(econ.completedTechs, 'interceptor'),
        bomber: getDroneTypeTechLevel(econ.completedTechs, 'bomber'),
      },
      damagePool: { fpv: 0, interceptor: 0, bomber: 0 },
      fpvDutyDayCounter: 0,
      inCombat: false,
      returning: false,
      returnProgress: 0,
    };

    const nextGroups = [...droneGroupsRef.current, newGroup];
    droneGroupsRef.current = nextGroups;
    setDroneGroups(nextGroups);

    setEconomy((prev) => {
      if (!prev) return prev;
      const byType: DroneCounts = {
        fpv: Math.max(0, Math.round(((prev.droneStockByType?.fpv ?? 0) - sendCounts.fpv) * 10) / 10),
        interceptor: Math.max(
          0,
          Math.round(((prev.droneStockByType?.interceptor ?? 0) - sendCounts.interceptor) * 10) / 10
        ),
        bomber: Math.max(
          0,
          Math.round(((prev.droneStockByType?.bomber ?? 0) - sendCounts.bomber) * 10) / 10
        ),
      };
      return {
        ...prev,
        droneStockByType: byType,
        droneStock: Math.round((byType.fpv + byType.interceptor + byType.bomber) * 10) / 10,
        droneDeployments: [
          ...(prev.droneDeployments ?? []),
          {
            id: newGroup.id,
            launcherTileKey: droneDeployMode.launcherTileKey,
            targetProvinceId: targetProv.id,
            targetLabel,
            count: sendTotal,
            launchedDay: prev.gameDateDays,
          },
        ],
      };
    });

    setMoveNotice(
      language === 'uk'
        ? `Висаджено змішану групу (${sendTotal}) → ${targetLabel} (${regionIds.length} кл.)`
        : `Deployed mixed group (${sendTotal}) → ${targetLabel} (${regionIds.length} hexes)`
    );
    setDroneDeployMode(null);
  };

  const handleRecallDroneGroups = () => {
    const pId = playerCountryRef.current?.id;
    if (!pId) return;
    const current = droneGroupsRef.current;
    const selId = selectedDroneGroupIdRef.current;

    if (selId) {
      const target = current.find((g) => g.id === selId && g.countryId === pId);
      if (target) {
        if (target.inCombat) {
          setMoveNotice(
            languageRef.current === 'uk'
              ? 'Неможливо повернути дрони під час повітряного бою!'
              : 'Cannot recall drones while engaged in air combat!'
          );
          return;
        }
        if (target.returning) return;
        const next = current.map((g) => (g.id === selId ? { ...g, returning: true } : g));
        droneGroupsRef.current = next;
        setDroneGroups(next);
        setMoveNotice(
          languageRef.current === 'uk'
            ? `Група дронів повертається на пускову (${target.targetLabel})`
            : `Drone group returning to launcher (${target.targetLabel})`
        );
        return;
      }
    }

    const mine = current.filter((g) => g.countryId === pId && !g.returning);
    if (mine.length === 0) return;
    const recallable = mine.filter((g) => !g.inCombat);
    if (recallable.length === 0) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Усі групи дронів зараз ведуть повітряний бій — повернення заблоковано!'
          : 'All drone groups are in air combat — recall blocked!'
      );
      return;
    }

    const next = current.map((g) =>
      g.countryId === pId && !g.returning && !g.inCombat ? { ...g, returning: true } : g
    );
    droneGroupsRef.current = next;
    setDroneGroups(next);
    const blockedCount = mine.length - recallable.length;
    setMoveNotice(
      languageRef.current === 'uk'
        ? `Повернення ${recallable.length} гр. дронів${blockedCount > 0 ? ` (${blockedCount} у бою)` : ''}`
        : `Recalling ${recallable.length} drone group(s)${blockedCount > 0 ? ` (${blockedCount} in combat)` : ''}`
    );
  };

  const handleBuildCityFactory = (provinceId: number) => {
    if (!selectedCity) return;
    const key = String(provinceId);
    setEconomy((prev) => {
      if (!prev) return prev;
      const current = prev.cityBuilds[key] ?? {
        factories: selectedCity.isCapital
          ? Math.min(5, prev.totalFactories)
          : Math.min(1, Math.max(0, prev.totalFactories - 1)),
        defense: selectedCity.isCapital ? 1 : 0,
      };
      const { maxFactories } = getCitySlotLimits(
        prev.completedTechs,
        !!selectedCity.isCapital,
        current.defense
      );
      if (current.factories >= maxFactories) return prev;
      const cost = getNextFactoryBuildCost(prev.builtFactoriesCount);
      if (prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
        totalFactories: prev.totalFactories + 1,
        consumerFactories: prev.consumerFactories + 1,
        builtFactoriesCount: prev.builtFactoriesCount + 1,
        cityBuilds: {
          ...prev.cityBuilds,
          [key]: { ...current, factories: current.factories + 1 },
        },
      };
    });
  };

  const handleBuildCityDefense = (provinceId: number) => {
    if (!selectedCity) return;
    const key = String(provinceId);
    setEconomy((prev) => {
      if (!prev) return prev;
      const current = prev.cityBuilds[key] ?? {
        factories: selectedCity.isCapital
          ? Math.min(5, prev.totalFactories)
          : Math.min(1, Math.max(0, prev.totalFactories - 1)),
        defense: selectedCity.isCapital ? 1 : 0,
      };
      const { maxDefense } = getCitySlotLimits(
        prev.completedTechs,
        !!selectedCity.isCapital,
        current.defense
      );
      if (current.defense >= maxDefense || prev.treasury < CITY_DEFENSE_FLAT_COST) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - CITY_DEFENSE_FLAT_COST,
        cityBuilds: {
          ...prev.cityBuilds,
          [key]: { ...current, defense: current.defense + 1 },
        },
      };
    });
  };

  const handleBuildCityPort = (provinceId: number) => {
    if (!selectedCity || !worldDataRef.current) return;
    const key = String(provinceId);
    const cityName = selectedCity[language];
    setEconomy((prev) => {
      if (!prev) return prev;
      const current = prev.cityBuilds[key] ?? {
        factories: selectedCity.isCapital
          ? Math.min(5, prev.totalFactories)
          : Math.min(1, Math.max(0, prev.totalFactories - 1)),
        defense: selectedCity.isCapital ? 1 : 0,
      };
      if (current.portBuilt || prev.treasury < PORT_BUILD_COST) return prev;
      const nextCityBuilds = {
        ...prev.cityBuilds,
        [key]: { ...current, portBuilt: true },
      };
      const wData = worldDataRef.current;
      const wAdj = worldAdjRef.current;
      const engine = mapEngineRef.current;
      let nextInactive = prev.inactiveFactories ?? 0;
      let nextCutOffIds = prev.cutOffCityIds ?? [];
      if (wData && wAdj && engine) {
        const allPortIds = engine.getDefaultPortProvinceIds();
        for (const [ck, cb] of Object.entries(nextCityBuilds)) {
          if (cb?.portBuilt) allPortIds.add(Number(ck));
        }
        const loss = computeCutOffCityFactoryLoss(
          wData,
          wAdj,
          prev.countryId,
          engine.getAllCityProvinceIds(),
          allPortIds,
          nextCityBuilds,
          prev.totalFactories
        );
        nextInactive = loss.inactiveFactories;
        nextCutOffIds = loss.cutOffCityIds;
      }
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - PORT_BUILD_COST,
        isCoastal: true,
        portCount: Math.max(1, prev.portCount + 1),
        portLevel: Math.max(1, prev.portLevel),
        cityBuilds: nextCityBuilds,
        inactiveFactories: nextInactive,
        cutOffCityIds: nextCutOffIds,
      };
    });
    playSubtleClick(soundEnabledRef.current);
    setMoveNotice(
      language === 'uk'
        ? `⚓ У місті ${cityName} збудовано Порт! Постачання і 100% виробництва заводів відновлено.`
        : `⚓ Port constructed in ${cityName}! Supply and 100% factory efficiency restored.`
    );
  };

  const handleUpgradePort = () => {
    setEconomy((prev) => {
      if (!prev || !prev.isCoastal || prev.portLevel >= 6) return prev;
      const cost = 5500 * Math.max(1, prev.portLevel);
      if (prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
        portLevel: prev.portLevel + 1,
      };
    });
  };

  const handleBuildShip = (
    shipId: string,
    name: { en: string; uk: string },
    cost: number,
    days: number
  ) => {
    setEconomy((prev) => {
      if (!prev || !prev.isCoastal || prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
        shipQueue: [...prev.shipQueue, { id: shipId, name, daysLeft: days }],
      };
    });
  };

  const handleDeploySquadron = (selection: Array<{ id: string; count: number }>) => {
    const player = playerCountryRef.current;
    const wGrid = waterGridRef.current;
    if (!player || !wGrid || selection.length === 0) return;
    const launchCells = wGrid.coastalCellsByCountry.get(player.id);
    if (!launchCells || launchCells.length === 0) {
      setMoveNotice(
        language === 'uk'
          ? 'Немає доступної прибережної водної клітинки для спуску флоту!'
          : 'No coastal water cell available to launch fleet!'
      );
      return;
    }

    const newShips: ShipUnit[] = [];
    for (const sel of selection) {
      for (let k = 0; k < sel.count; k++) {
        const unit = createShipUnit(sel.id, `pl_${Date.now()}_${k}`);
        if (unit) newShips.push(unit);
      }
    }
    if (newShips.length === 0) return;

    // Deduct launched ships from docked inventory
    setEconomy((prev) => {
      if (!prev) return prev;
      const deducted = new Map(selection.map((s) => [s.id, s.count]));
      const nextDocked = prev.dockedShips
        .map((ship) => {
          const take = deducted.get(ship.id) ?? 0;
          return { ...ship, count: Math.max(0, ship.count - take) };
        })
        .filter((ship) => ship.count > 0);
      return { ...prev, dockedShips: nextDocked };
    });

    const cell = launchCells[0];
    const sqId = `sq_pl_${Date.now()}`;
    const squadron: NavalSquadron = {
      id: sqId,
      countryId: player.id,
      countryColor: player.meta.color,
      countryCode: player.meta.code,
      cellKey: cell.key,
      wx: cell.wx,
      wy: cell.wy,
      targetCellKey: null,
      path: [],
      waypoints: [],
      stepProgress: 0,
      ships: newShips,
      facing: 1,
    };
    setNavalSquadrons((prev) => [...prev, squadron]);
    setSelectedSquadronId(sqId);
    setMoveNotice(
      language === 'uk'
        ? `Ескадру випущено (${newShips.length} кор.)! Клікніть по воді для руху · натисніть F для списку.`
        : `Squadron deployed (${newShips.length} ships)! Click water to move · press F to inspect.`
    );
  };

  const getAllKnownPortProvinceIds = (): Set<number> => {
    const ids = mapEngineRef.current?.getDefaultPortProvinceIds() ?? new Set<number>();
    const builds = economyRef.current?.cityBuilds;
    if (builds) {
      for (const [k, cb] of Object.entries(builds)) {
        if (cb?.portBuilt) ids.add(Number(k));
      }
    }
    return ids;
  };

  const getAllowedEmbarkOwnerIds = (playerId: string): Set<string> => {
    const allowed = new Set<string>([playerId]);
    const rels = economyRef.current?.relations;
    if (rels) {
      for (const [cid, rel] of Object.entries(rels)) {
        if (rel?.status === 'alliance') allowed.add(cid);
      }
    }
    return allowed;
  };

  const finalizeDockSquadrons = (arrived: Array<{ squadronId: string; provinceId: number }>) => {
    const wData = worldDataRef.current;
    const player = playerCountryRef.current;
    if (!wData || !player || arrived.length === 0) return;

    const arrivedMap = new Map(arrived.map((a) => [a.squadronId, a.provinceId]));
    const dockingSquadrons = navalSquadronsRef.current.filter(
      (s) => arrivedMap.has(s.id) && s.countryId === player.id
    );
    if (dockingSquadrons.length === 0) return;

    const dockedIds = new Set(dockingSquadrons.map((s) => s.id));
    const incomingShips: ShipUnit[] = [];
    let lastPortLabel = '';
    const unloadedDivById = new Map<string, { prov: VoronoiProvince }>();
    const occupiedProvIds = new Set(
      divisionsRef.current.filter((d) => !d.embarkedOnSquadronId).map((d) => d.provinceId)
    );

    for (const sq of dockingSquadrons) {
      const portPid = arrivedMap.get(sq.id)!;
      const portProv = getProvinceById(wData, portPid);
      if (portProv) lastPortLabel = portProv.code;
      incomingShips.push(...sq.ships);

      // If squadron carries divisions when returning to port, safely unload them onto the port hex or adjacent free own hex
      const carried = sq.embarkedDivisionIds ?? [];
      if (carried.length > 0 && portProv) {
        for (const divId of carried) {
          let target: VoronoiProvince | null = null;
          if (!occupiedProvIds.has(portProv.id)) {
            target = portProv;
          } else {
            const adj = worldAdjRef.current?.get(portProv.id) ?? [];
            for (const nid of adj) {
              const np = getProvinceById(wData, nid);
              if (np && np.countryId === player.id && !occupiedProvIds.has(nid)) {
                target = np;
                break;
              }
            }
          }
          if (target) {
            occupiedProvIds.add(target.id);
            unloadedDivById.set(divId, { prov: target });
          }
        }
      }
    }

    const nextSquadrons = navalSquadronsRef.current.filter((s) => !dockedIds.has(s.id));
    navalSquadronsRef.current = nextSquadrons;
    setNavalSquadrons(nextSquadrons);

    if (unloadedDivById.size > 0) {
      const nextDivs = divisionsRef.current.map((d) => {
        const dest = unloadedDivById.get(d.id);
        if (!dest) return d;
        return {
          ...d,
          embarkedOnSquadronId: null,
          provinceId: dest.prov.id,
          x: dest.prov.seedX,
          y: dest.prov.seedY,
          path: [],
          targetProvinceId: null,
          stepProgress: 0,
          cutOffFromPort: false,
        };
      });
      divisionsRef.current = nextDivs;
      setDivisions(nextDivs);
    }

    setEconomy((prev) => {
      if (!prev) return prev;
      const nextDocked = prev.dockedShips.map((s) => ({ ...s }));
      for (const ship of incomingShips) {
        const existing = nextDocked.find((s) => s.id === ship.specId);
        if (existing) existing.count += 1;
        else nextDocked.push({ id: ship.specId, name: ship.name, count: 1 });
      }
      return { ...prev, dockedShips: nextDocked };
    });

    if (selectedSquadronIdRef.current && dockedIds.has(selectedSquadronIdRef.current)) {
      setSelectedSquadronId(null);
      setInspectedSquadronId(null);
    }
    setLastDockedPortName(lastPortLabel || (languageRef.current === 'uk' ? 'Порт' : 'Port'));
    setActivePanel('ports');
    playSubtleClick(soundEnabledRef.current);
    setMoveNotice(
      languageRef.current === 'uk'
        ? `⚓ Ескадру успішно заведено в порт ${lastPortLabel} (${incomingShips.length} кор.) — кораблі перенесено у вкладку Порту й відремонтовано!`
        : `⚓ Squadron docked in port ${lastPortLabel} (${incomingShips.length} ships) — moved into the Ports tab and repaired!`
    );
  };

  finalizeDockRef.current = finalizeDockSquadrons;

  const handleOrderDockSquadron = (squadronId: string, provinceId: number) => {
    const wData = worldDataRef.current;
    const wGrid = waterGridRef.current;
    const player = playerCountryRef.current;
    if (!wData || !wGrid || !player) return;
    const sq = navalSquadronsRef.current.find((s) => s.id === squadronId);
    const portProv = getProvinceById(wData, provinceId);
    if (!sq || !portProv || sq.countryId !== player.id) return;
    if (portProv.countryId !== player.id) return;
    const allPortIds = getAllKnownPortProvinceIds();
    if (!hasProvinceBuiltPort(portProv.id, allPortIds)) return;

    const distToPort = Math.hypot(portProv.seedX - sq.wx, portProv.seedY - sq.wy);
    if (distToPort <= NAVAL_DOCK_DISTANCE) {
      finalizeDockSquadrons([{ squadronId, provinceId }]);
      return;
    }

    const harborCell = findBestWaterPointNearProvince(wGrid, portProv, NAVAL_DOCK_DISTANCE * 1.45);
    if (!harborCell) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Немає вільного підходу по воді до цього портового міста!'
          : 'No open-water approach found to this port city!'
      );
      return;
    }

    const waypoints = findFreeWaterRoute(wData, wGrid, sq.wx, sq.wy, harborCell.wx, harborCell.wy);
    if (!waypoints || waypoints.length === 0) {
      finalizeDockSquadrons([{ squadronId, provinceId }]);
      return;
    }

    const first = waypoints[0];
    const facing: 1 | -1 = first.x < sq.wx ? -1 : 1;
    setNavalSquadrons((prev) =>
      prev.map((s) =>
        s.id === squadronId
          ? {
              ...s,
              targetCellKey: null,
              path: [],
              waypoints,
              stepProgress: 0,
              facing,
              dockAtProvinceId: provinceId,
            }
          : s
      )
    );
    playSubtleClick(soundEnabledRef.current);
    setMoveNotice(
      languageRef.current === 'uk'
        ? `⚓ Ескадра прямує на швартування до порту ${portProv.code}.`
        : `⚓ Squadron sailing to dock at port ${portProv.code}.`
    );
  };

  dockHandlerRef.current = handleOrderDockSquadron;

  const handleEmbarkDivision = (squadronId: string) => {
    const wData = worldDataRef.current;
    const player = playerCountryRef.current;
    if (!wData || !player) return;
    const sq = navalSquadronsRef.current.find((s) => s.id === squadronId);
    if (!sq || sq.countryId !== player.id) return;
    if (getSquadronFreeCapacity(sq) <= 0) return;

    const allPortIds = getAllKnownPortProvinceIds();
    const allowedOwners = getAllowedEmbarkOwnerIds(player.id);
    const embarkablePorts = findEmbarkablePortProvincesForSquadron(
      sq,
      wData,
      allowedOwners,
      allPortIds,
      NAVAL_DOCK_DISTANCE
    );

    if (embarkablePorts.length === 0) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Посадка заборонена! Підпливіть до ВЛАСНОГО або СОЮЗНОГО міста з побудованим Портом.'
          : 'Boarding forbidden! Sail to an OWN or ALLIED coastal city with a built Port.'
      );
      return;
    }

    const portIds = new Set(embarkablePorts.map((p) => p.id));
    const candidate = divisionsRef.current.find(
      (d) =>
        d.countryId === player.id &&
        !d.embarkedOnSquadronId &&
        !d.inCombat &&
        !d.isRetreating &&
        portIds.has(d.provinceId)
    );
    if (!candidate) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Поставте вільну сухопутну дивізію безпосередньо на гекс цього портового міста для посадки!'
          : 'Move an idle friendly division onto this port city hex to board!'
      );
      return;
    }
    const res = embarkDivisionOnSquadron(sq, candidate, {
      world: wData,
      allowedOwnerIds: allowedOwners,
      portCityProvinceIds: allPortIds,
      maxDist: NAVAL_DOCK_DISTANCE,
    });
    if (!res) return;
    const nextSquadrons = navalSquadronsRef.current.map((s) => (s.id === sq.id ? res.squadron : s));
    const nextDivs = divisionsRef.current.map((d) => (d.id === candidate.id ? res.division : d));
    navalSquadronsRef.current = nextSquadrons;
    divisionsRef.current = nextDivs;
    setNavalSquadrons(nextSquadrons);
    setDivisions(nextDivs);
    playSubtleClick(soundEnabledRef.current);
    setMoveNotice(
      languageRef.current === 'uk'
        ? `Дивізію завантажено в порту на ескадру (${res.squadron.embarkedDivisionIds?.length ?? 1} на борту).`
        : `Division embarked at port onto squadron (${res.squadron.embarkedDivisionIds?.length ?? 1} aboard).`
    );
  };

  const handleDisembarkDivision = (squadronId: string) => {
    const wData = worldDataRef.current;
    const wAdj = worldAdjRef.current;
    const wGrid = waterGridRef.current;
    const player = playerCountryRef.current;
    if (!wData || !wAdj || !player) return;
    const sq = navalSquadronsRef.current.find((s) => s.id === squadronId);
    if (!sq || sq.countryId !== player.id) return;
    const carriedIds = sq.embarkedDivisionIds ?? [];
    if (carriedIds.length === 0) return;
    const div = divisionsRef.current.find((d) => d.id === carriedIds[0]);
    if (!div) return;

    const allPortIds = getAllKnownPortProvinceIds();
    const occupiedProvIds = new Set(
      divisionsRef.current.filter((d) => !d.embarkedOnSquadronId).map((d) => d.provinceId)
    );
    const coastal = findCoastalLandProvincesForSquadron(sq, wData, NAVAL_DOCK_DISTANCE);
    const enemyCoastal = coastal.filter(
      (p) =>
        areCountriesAtWar(warsRef.current, player.id, p.countryId) && !occupiedProvIds.has(p.id)
    );
    const friendlyCoastal = coastal.filter(
      (p) => p.countryId === player.id && !occupiedProvIds.has(p.id)
    );

    // Prioritize UNOCCUPIED coastal PORT CITIES first (HOI4 supply rule + 1 hex = 1 division!)
    let targetProv: VoronoiProvince | null =
      enemyCoastal.find((p) => isProvincePortCity(wData, p.id, allPortIds)) ??
      enemyCoastal[0] ??
      friendlyCoastal.find((p) => isProvincePortCity(wData, p.id, allPortIds)) ??
      friendlyCoastal[0] ??
      null;

    // Fallback check against AI port-targeting helper for distant war coasts
    if (!targetProv && wGrid) {
      for (const w of warsRef.current) {
        if (w.status !== 'active') continue;
        const enemyId =
          w.aggressorId === player.id
            ? w.defenderId
            : w.defenderId === player.id
              ? w.aggressorId
              : null;
        if (!enemyId) continue;
        const suggested = pickBestAmphibiousPortTarget(
          wData,
          wAdj,
          enemyId,
          divisionsRef.current,
          wGrid.coastalCellsByCountry
        );
        if (
          suggested &&
          !occupiedProvIds.has(suggested.id) &&
          Math.hypot(suggested.seedX - sq.wx, suggested.seedY - sq.wy) <= NAVAL_DOCK_DISTANCE
        ) {
          targetProv = suggested;
          break;
        }
      }
    }

    if (!targetProv) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? coastal.length > 0
            ? 'Усі прилеглі берегові гекси зайняті! Підійдіть до вільної ділянки берега для висадки.'
            : 'Підійдіть ближче до ворожого або свого узбережжя для висадки десанту!'
          : coastal.length > 0
            ? 'All adjacent coastal tiles are occupied! Sail to an open beachhead to disembark.'
            : 'Sail closer to a friendly or enemy coastline to disembark!'
      );
      return;
    }

    const oldOwnerId = targetProv.countryId;
    const res = disembarkDivisionFromSquadron(
      sq,
      div,
      targetProv,
      wData,
      wAdj,
      divisionsRef.current,
      warsRef.current,
      allPortIds
    );
    if (!res) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? 'Неможливо висадити: прибережний гекс уже зайнятий іншою дивізією.'
          : 'Cannot disembark: target coastal hex is already occupied by another division.'
      );
      return;
    }

    if (res.capturedProvince) {
      mapEngineRef.current?.recolorProvince(targetProv.id, player.meta.color, oldOwnerId);
      const engine = mapEngineRef.current;
      if (engine) {
        setEconomy((prev) => {
          if (!prev) return prev;
          const loss = computeCutOffCityFactoryLoss(
            wData,
            wAdj,
            prev.countryId,
            engine.getAllCityProvinceIds(),
            allPortIds,
            prev.cityBuilds,
            prev.totalFactories
          );
          return {
            ...prev,
            inactiveFactories: loss.inactiveFactories,
            cutOffCityIds: loss.cutOffCityIds,
          };
        });
      }
    }
    const nextSquadrons = navalSquadronsRef.current.map((s) => (s.id === sq.id ? res.squadron : s));
    const nextDivs = divisionsRef.current.map((d) => (d.id === div.id ? res.division : d));
    navalSquadronsRef.current = nextSquadrons;
    divisionsRef.current = nextDivs;
    setNavalSquadrons(nextSquadrons);
    setDivisions(nextDivs);
    playSubtleClick(soundEnabledRef.current);

    const isCity = mapEngineRef.current?.hasCityAtProvince(targetProv.id) ?? false;
    const hasPortHere = hasProvinceBuiltPort(targetProv.id, allPortIds);

    if (res.division.cutOffFromPort) {
      setMoveNotice(
        languageRef.current === 'uk'
          ? isCity && !hasPortHere
            ? '⚠ Десант захопив місто БЕЗ Порту: 0% виробництва заводів і 0% постачання! Побудуйте Порт або пробийте сухопутний коридор.'
            : '⚠ Десант висаджено БЕЗ порту (0% постачання): немає регену HP, -50% швидкості, -35% атаки/захисту! Захопіть або збудуйте Порт!'
          : isCity && !hasPortHere
            ? '⚠ Captured city WITHOUT a Port: 0% factory efficiency and 0% supply! Build a Port or reconnect by land.'
            : '⚠ Landed WITHOUT a port city (0% supply): no HP regen, -50% speed, -35% atk/def! Capture or build a Port!'
      );
    } else {
      setMoveNotice(
        languageRef.current === 'uk'
          ? '⚓ Десант висаджено з повним постачанням (100%)! Лінкор готовий підтримати обстрілом із моря.'
          : '⚓ Amphibious landing supplied (100%)! Battleships stay offshore ready for shore bombardment.'
      );
    }
  };

  const handleShoreBombard = (shipsCount: number) => {
    setMoveNotice(
      language === 'uk'
        ? `Виділіть ескадру з лінкорами (${shipsCount}) на карті й клікніть по підсвіченому ворожому гексу (2–3 гекси від берега)!`
        : `Select a Battleship squadron (${shipsCount}) on the map and click a highlighted enemy hex (2–3 hexes inland)!`
    );
  };

  const handleToggleInfiniteMoney = () => {
    setAdminInfiniteMoney((prevOn) => {
      const nextOn = !prevOn;
      setEconomy((econ) => {
        if (!econ) return econ;
        if (nextOn) {
          if (savedTreasuryRef.current === null && econ.treasury < ADMIN_INFINITE_TREASURY) {
            savedTreasuryRef.current = econ.treasury;
          }
          return { ...econ, treasury: ADMIN_INFINITE_TREASURY };
        }
        const restore = savedTreasuryRef.current ?? 50000;
        savedTreasuryRef.current = null;
        return { ...econ, treasury: restore };
      });
      return nextOn;
    });
  };

  const handleUnlockAllTechs = () => {
    setEconomy((prev) =>
      prev ? applyTechCompletion(prev, RESEARCH_TREE.map((t) => t.id)) : prev
    );
    setMoveNotice(
      language === 'uk'
        ? 'Усі технології миттєво досліджено!'
        : 'All technologies unlocked instantly!'
    );
  };

  const handleAdminAddManpower = () => {
    setEconomy((prev) => (prev ? { ...prev, manpower: prev.manpower + 100000 } : prev));
  };

  const handleAdminAddPP = () => {
    setEconomy((prev) => (prev ? { ...prev, politicalPower: prev.politicalPower + 500 } : prev));
  };

  const handleAdminFinishTraining = () => {
    if (!economy || !playerCountry || economy.trainingItems.length === 0) return;
    const completedTypes = economy.trainingItems.map((i) => i.type);
    const techs = economy.completedTechs;
    setEconomy((prev) => {
      if (!prev) return prev;
      let inf = prev.divisions;
      let at = prev.atDivisions ?? 0;
      let tnk = prev.tankDivisions;
      for (const item of prev.trainingItems) {
        if (item.type === 'tank') tnk += 1;
        else if (item.type === 'antitank') at += 1;
        else inf += 1;
      }
      return {
        ...prev,
        divisions: inf,
        atDivisions: at,
        tankDivisions: tnk,
        trainingItems: [],
        trainingQueue: 0,
      };
    });
    const capProv =
      playerCountry.provinces.find((p) => p.id === playerCountry.capitalProvinceId) ??
      playerCountry.provinces[0];
    const wData = worldDataRef.current;
    const wAdj = worldAdjRef.current;
    if (capProv && wData) {
      setDivisions((prev) => {
        const next = [...prev];
        for (const type of completedTypes) {
          const freeId = findNearestFreeFriendlyProvince(
            wData,
            wAdj,
            next,
            capProv.id,
            playerCountry.id,
            8
          );
          const spawnProv = freeId !== null ? wData.provinces[freeId] : null;
          if (spawnProv) {
            next.push(createDivisionUnit(playerCountry, spawnProv, type, undefined, techs));
          }
        }
        return next;
      });
    }
  };

  const handleAdminFinishShips = () => {
    setEconomy((prev) => {
      if (!prev || prev.shipQueue.length === 0) return prev;
      const nextDocked = [...prev.dockedShips];
      let nextNavyUpkeep = prev.navyUpkeep;
      for (const item of prev.shipQueue) {
        const existing = nextDocked.find((s) => s.id === item.id);
        if (existing) existing.count += 1;
        else nextDocked.push({ id: item.id, name: item.name, count: 1 });
        const spec = SHIP_PROJECTS.find((sp) => sp.id === item.id);
        if (spec) nextNavyUpkeep += spec.upkeep;
      }
      return {
        ...prev,
        shipQueue: [],
        dockedShips: nextDocked,
        navyUpkeep: nextNavyUpkeep,
      };
    });
  };

  const handleBuildCityAirport = (provinceId: number) => {
    if (!selectedCity) return;
    const key = String(provinceId);
    setEconomy((prev) => {
      if (!prev) return prev;
      const current = prev.cityBuilds[key] ?? {
        factories: selectedCity.isCapital
          ? Math.min(5, prev.totalFactories)
          : Math.min(1, Math.max(0, prev.totalFactories - 1)),
        defense: selectedCity.isCapital ? 1 : 0,
        airportLevel: 0,
      };
      if ((current.airportLevel ?? 0) > 0 || prev.treasury < AIRFIELD_BUILD_COST) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current
          ? ADMIN_INFINITE_TREASURY
          : prev.treasury - AIRFIELD_BUILD_COST,
        airfieldLevel: Math.max(prev.airfieldLevel, INITIAL_BUILT_AIRFIELD_LEVEL),
        cityBuilds: {
          ...prev.cityBuilds,
          [key]: { ...current, airportLevel: INITIAL_BUILT_AIRFIELD_LEVEL },
        },
      };
    });
    setMoveNotice(
      language === 'uk'
        ? `Аеропорт побудовано (${INITIAL_BUILT_AIRFIELD_LEVEL}/${MAX_AIRFIELD_LEVEL})!`
        : `Airport built (Level ${INITIAL_BUILT_AIRFIELD_LEVEL}/${MAX_AIRFIELD_LEVEL})!`
    );
  };

  const handleUpgradeAirfield = (provinceId: number | null) => {
    setEconomy((prev) => {
      if (!prev) return prev;
      const techCap = getAirfieldMaxCapFromTechs(prev.completedTechs);
      if (provinceId !== null) {
        const key = String(provinceId);
        const current = prev.cityBuilds[key] ?? {
          factories: 0,
          defense: 0,
          airportLevel: Math.max(INITIAL_BUILT_AIRFIELD_LEVEL, prev.airfieldLevel ?? 2),
        };
        const lvl = Math.max(INITIAL_BUILT_AIRFIELD_LEVEL, current.airportLevel ?? 2);
        if (lvl >= MAX_AIRFIELD_LEVEL || lvl >= techCap) return prev;
        const cost = getAirfieldUpgradeCost(lvl);
        if (prev.treasury < cost) return prev;
        const nextLvl = lvl + 1;
        return {
          ...prev,
          treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
          airfieldLevel: Math.max(prev.airfieldLevel, nextLvl),
          cityBuilds: {
            ...prev.cityBuilds,
            [key]: { ...current, airportLevel: nextLvl },
          },
        };
      }
      const lvl = Math.max(INITIAL_BUILT_AIRFIELD_LEVEL, prev.airfieldLevel ?? 2);
      if (lvl >= MAX_AIRFIELD_LEVEL || lvl >= techCap) return prev;
      const cost = getAirfieldUpgradeCost(lvl);
      if (prev.treasury < cost) return prev;
      return {
        ...prev,
        treasury: adminInfiniteMoneyRef.current ? ADMIN_INFINITE_TREASURY : prev.treasury - cost,
        airfieldLevel: lvl + 1,
      };
    });
  };

  const handleStartAirDeployMode = (
    airfieldProvinceId: number,
    planeId: string,
    count: number,
    rangeKm: number,
    nukeOrder: boolean
  ) => {
    if (count <= 0) return;
    setActivePanel(null);
    setDroneDeployMode(null);
    setAirDeployMode({
      airfieldProvinceId,
      planeId,
      count: Math.max(1, Math.floor(count)),
      rangeKm,
      nukeOrder,
      targetProvinceId: null,
      regionProvinceIds: [],
    });
    setMoveNotice(
      language === 'uk'
        ? `Оберіть регіон (~6 клітинок) у червоному радіусі (${rangeKm} км) та натисніть «Висадити»`
        : `Click a target region (~6 hexes) inside the red range ring (${rangeKm} km) and press Deploy`
    );
  };

  const handleConfirmAirDeploy = () => {
    if (!airDeployMode || airDeployMode.targetProvinceId === null) return;
    const wData = worldDataRef.current;
    const wAdj = worldAdjRef.current;
    const player = playerCountryRef.current;
    const econ = economyRef.current;
    if (!wData || !player || !econ) return;

    const airfieldProv = getProvinceById(wData, airDeployMode.airfieldProvinceId);
    const targetProv = getProvinceById(wData, airDeployMode.targetProvinceId);
    if (!airfieldProv || !targetProv) return;

    const avail = Math.floor(econ.aircraftStockById?.[airDeployMode.planeId] ?? 0);
    const sendCount = Math.min(airDeployMode.count, avail);
    if (sendCount <= 0) return;

    const regionIds =
      airDeployMode.regionProvinceIds.length > 0
        ? airDeployMode.regionProvinceIds
        : wAdj
          ? getDroneRegionCluster(wData, wAdj, targetProv.id, 6)
          : [targetProv.id];
    const targetLabel = targetProv.code ?? `#${targetProv.id}`;
    const { aircraftClass, tier } = getAircraftClassAndTier(airDeployMode.planeId);

    const newSq: AirSquadronGroup = {
      id: `air-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      countryId: player.id,
      countryColor: player.meta.color,
      airfieldProvinceId: airDeployMode.airfieldProvinceId,
      originX: airfieldProv.seedX,
      originY: airfieldProv.seedY,
      targetProvinceId: targetProv.id,
      targetLabel,
      regionProvinceIds: regionIds,
      x: targetProv.seedX,
      y: targetProv.seedY,
      planeId: airDeployMode.planeId,
      aircraftClass,
      tier,
      count: sendCount,
      damagePool: 0,
      inCombat: false,
      skyBlocked: false,
      returning: false,
      returnProgress: 0,
      nukeOrder: airDeployMode.nukeOrder,
      nukeDropped: false,
    };

    const nextSq = [...airSquadronsRef.current, newSq];
    airSquadronsRef.current = nextSq;
    setAirSquadrons(nextSq);

    setEconomy((prev) => {
      if (!prev) return prev;
      const nextStock = { ...(prev.aircraftStockById ?? {}) };
      nextStock[airDeployMode.planeId] = Math.max(
        0,
        Math.round(((nextStock[airDeployMode.planeId] ?? 0) - sendCount) * 1000) / 1000
      );
      return {
        ...prev,
        aircraftStockById: nextStock,
        airCapacityUsed: prev.airCapacityUsed + sendCount,
      };
    });

    setMoveNotice(
      language === 'uk'
        ? `Виліт ескадрильї (${sendCount}) → ${targetLabel} (${regionIds.length} кл.)`
        : `Deployed squadron (${sendCount}) → ${targetLabel} (${regionIds.length} hexes)`
    );
    setAirDeployMode(null);
  };

  const handleFormNation = (formable: FormableNationDef) => {
    const wData = worldDataRef.current;
    const player = playerCountryRef.current;
    if (!wData || !player || !economy) return;
    if (economy.formedNationIds?.includes(formable.id)) return;

    // Update country name, custom empire flag, and map color
    const nextMeta = {
      ...player.meta,
      en: formable.title.en,
      uk: formable.title.uk,
      color: formable.mapColor,
      formableFlag: formable.flag,
      isFreeState: false,
    };
    player.meta = nextMeta;
    const updatedCountry = { ...player, meta: nextMeta };
    const storedCountry = wData.countryById.get(player.id);
    if (storedCountry) storedCountry.meta = nextMeta;
    playerCountryRef.current = updatedCountry;
    setPlayerCountry(updatedCountry);

    // Recolor player's provinces on canvas so the newly formed empire visually stands out
    for (const p of wData.provinces) {
      if (p.countryId === player.id) {
        mapEngineRef.current?.recolorProvince(p.id, formable.mapColor, player.id);
      }
    }

    const b = formable.buffs;
    setEconomy((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        formedNationId: formable.id,
        formedNationIds: [...(prev.formedNationIds ?? []), formable.id],
        politicalPower: prev.politicalPower + (b.politicalPowerBonus ?? 120),
        taxBonusPct: prev.taxBonusPct + (b.taxBonusPct ?? 0),
        factoryProdPct: prev.factoryProdPct + (b.factoryProdPct ?? 0),
        researchSpeedPct: prev.researchSpeedPct + (b.researchSpeedPct ?? 0),
        armyAttackPct: prev.armyAttackPct + (b.armyAttackPct ?? 0),
        armyDefensePct: prev.armyDefensePct + (b.armyDefensePct ?? 0),
        armySpeedPct: prev.armySpeedPct + (b.armySpeedPct ?? 0),
        trainSpeedPct: prev.trainSpeedPct + (b.trainSpeedPct ?? 0),
        peopleTrust: Math.min(100, (prev.peopleTrust ?? 78) + (b.trustBonusPct ?? 10)),
      };
    });

    setMoveNotice(
      language === 'uk'
        ? `Сформовано державу «${formable.title.uk}»! Отримано новий прапор, національні кори та постійний баф: ${formable.reward.uk}`
        : `Formed ${formable.title.en}! New flag, national cores, and permanent buff unlocked: ${formable.reward.en}`
    );
  };

  const handleDiplomacyAction = (
    targetId: string,
    action:
      | 'improve'
      | 'trade'
      | 'guarantee'
      | 'nap'
      | 'alliance'
      | 'break_alliance'
      | 'trade_alliance'
      | 'break_trade_alliance'
      | 'sanction'
      | 'denounce'
      | 'justify_war'
      | 'declare_war'
      | 'offer_peace'
  ) => {
    const wData = worldDataRef.current;
    const player = playerCountryRef.current;
    const targetCountry = wData?.countries.find((c) => c.id === targetId);
    if (!economy || !player || !targetCountry) return;

    if (action === 'trade_alliance') {
      const existingTrade = economy.tradeAllies ?? [];
      if (existingTrade.includes(targetId)) return;
      const isAtWarWithTarget = areCountriesAtWar(warsRef.current, player.id, targetId);
      if (isAtWarWithTarget) return;
      setEconomy((prev) => {
        if (!prev) return prev;
        const list = prev.tradeAllies ?? [];
        if (list.includes(targetId)) return prev;
        const rel = prev.relations[targetId] ?? { opinion: 0, status: 'neutral' as const };
        return {
          ...prev,
          tradeAllies: [...list, targetId],
          relations: {
            ...prev.relations,
            [targetId]: {
              opinion: Math.min(100, rel.opinion + 15),
              status: rel.status === 'alliance' ? 'alliance' : rel.status === 'neutral' || rel.status === 'friendly' ? 'trade' : rel.status,
            },
          },
        };
      });
      setMoveNotice(
        language === 'uk'
          ? `Укладено торговельний альянс із ${targetCountry.meta.uk}! (Обмін ресурсами без права проходу військ)`
          : `Trade alliance formed with ${targetCountry.meta.en}! (Resource exchange, no military access)`
      );
      return;
    }

    if (action === 'break_trade_alliance') {
      const existingTrade = economy.tradeAllies ?? [];
      if (!existingTrade.includes(targetId)) return;
      setEconomy((prev) => {
        if (!prev) return prev;
        const rel = prev.relations[targetId] ?? { opinion: 0, status: 'neutral' as const };
        return {
          ...prev,
          tradeAllies: (prev.tradeAllies ?? []).filter((id) => id !== targetId),
          relations: {
            ...prev.relations,
            [targetId]: {
              opinion: Math.max(-100, rel.opinion - 10),
              status: rel.status === 'trade' ? 'neutral' : rel.status,
            },
          },
        };
      });
      setMoveNotice(
        language === 'uk'
          ? `Торговельний альянс із ${targetCountry.meta.uk} розірвано.`
          : `Trade alliance with ${targetCountry.meta.en} dissolved.`
      );
      return;
    }

    if (action === 'break_alliance') {
      const currRel = economy.relations[targetId];
      if (!currRel || currRel.status !== 'alliance') return;
      const curDay = economy.gameDateDays + 1;
      trucesRef.current = [
        ...trucesRef.current.filter(
          (t) =>
            !(
              (t.countryA === player.id && t.countryB === targetId) ||
              (t.countryA === targetId && t.countryB === player.id)
            )
        ),
        { countryA: player.id, countryB: targetId, untilDay: curDay + TRUCE_DURATION_DAYS },
      ];
      // Evacuate all stranded troops from former ally territory to nearest free own hex (or disband if none)
      let evacSummary = '';
      if (wData) {
        const evac = evacuateDivisionsFromFormerAlly(
          wData,
          worldAdjRef.current,
          divisionsRef.current,
          player.id,
          targetId
        );
        divisionsRef.current = evac.divisions;
        setDivisions(evac.divisions);
        if (evac.evacuatedCount > 0 || evac.disbandedCount > 0) {
          evacSummary =
            language === 'uk'
              ? ` Евакуйовано дивізій: ${evac.evacuatedCount}${evac.disbandedCount > 0 ? `, розформовано: ${evac.disbandedCount}` : ''}.`
              : ` Evacuated: ${evac.evacuatedCount}${evac.disbandedCount > 0 ? `, disbanded: ${evac.disbandedCount}` : ''}.`;
        }
      }
      setEconomy((prev) => {
        if (!prev) return prev;
        const rel = prev.relations[targetId] ?? { opinion: 0, status: 'alliance' as const };
        return {
          ...prev,
          relations: {
            ...prev.relations,
            [targetId]: {
              opinion: Math.max(-100, rel.opinion - 25),
              status: 'neutral',
            },
          },
        };
      });
      setMoveNotice(
        language === 'uk'
          ? `Альянс із ${targetCountry.meta.uk} розірвано (-25 до стосунків, перемир’я ${TRUCE_DURATION_DAYS} дн.). Слот альянсу звільнено!${evacSummary}`
          : `Alliance with ${targetCountry.meta.en} dissolved (-25 opinion, ${TRUCE_DURATION_DAYS}d truce). Alliance slot freed!${evacSummary}`
      );
      return;
    }

    if (action === 'declare_war') {
      if (economy.relations[targetId]?.status === 'alliance') {
        setMoveNotice(
          language === 'uk'
            ? `Неможливо оголосити війну союзнику (${targetCountry.meta.uk})!`
            : `Cannot declare war on an ally (${targetCountry.meta.en})!`
        );
        return;
      }
      if (!economy.justifiedWarGoals.includes(targetId)) return;
      const curDay = economy.gameDateDays;
      if (hasActiveTruce(trucesRef.current, player.id, targetId, curDay)) {
        setMoveNotice(
          language === 'uk'
            ? `Діє перемир'я з ${targetCountry.meta.uk} — оголошення війни неможливе!`
            : `Active truce with ${targetCountry.meta.en} — cannot declare war yet!`
        );
        return;
      }
      const res = declareWar(
        warsRef.current,
        trucesRef.current,
        player,
        targetCountry,
        curDay,
        { idPrefix: 'war_pl' }
      );
      if (!res.war) return;
      const isSecondFront = warsRef.current.some(
        (w) =>
          w.status === 'active' &&
          (w.aggressorId === targetId || w.defenderId === targetId) &&
          w.aggressorId !== player.id &&
          w.defenderId !== player.id
      );
      warsRef.current = res.wars;
      setWars(res.wars);
      setEconomy((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          justifiedWarGoals: prev.justifiedWarGoals.filter((id) => id !== targetId),
          relations: {
            ...prev.relations,
            [targetId]: { opinion: -100, status: 'rival' },
          },
        };
      });
      setMoveNotice(
        language === 'uk'
          ? isSecondFront
            ? `Другий фронт! Ви оголосили війну ${targetCountry.meta.uk}, поки вона зайнята іншим конфліктом!`
            : `Ви оголосили війну ${targetCountry.meta.uk}!`
          : isSecondFront
            ? `Second front! You declared war on ${targetCountry.meta.en} while they fight another war!`
            : `You declared war on ${targetCountry.meta.en}!`
      );
      return;
    }

    if (action === 'offer_peace') {
      const cost = 20;
      if (economy.politicalPower < cost) return;
      const nextTruces = addTruce(trucesRef.current, player.id, targetId, economy.gameDateDays);
      trucesRef.current = nextTruces;
      setTruces(nextTruces);
      setWars((prev) => {
        const next = prev.map((w) =>
          w.status === 'active' &&
          ((w.aggressorId === player.id && w.defenderId === targetId) ||
            (w.defenderId === player.id && w.aggressorId === targetId))
            ? { ...w, status: 'ended' as const }
            : w
        );
        warsRef.current = next;
        return next;
      });
      setEconomy((prev) =>
        prev
          ? {
              ...prev,
              politicalPower: prev.politicalPower - cost,
              civilWarCollapse:
                prev.civilWarPartnerId === targetId ? false : prev.civilWarCollapse,
              civilWarPartnerId:
                prev.civilWarPartnerId === targetId ? null : prev.civilWarPartnerId,
              relations: {
                ...prev.relations,
                [targetId]: { opinion: -15, status: 'neutral' },
              },
            }
          : prev
      );
      setMoveNotice(
        language === 'uk'
          ? `Підписано мирний договір з ${targetCountry.meta.uk} (перемир'я ${TRUCE_DURATION_DAYS} дн.).`
          : `Peace treaty signed with ${targetCountry.meta.en} (${TRUCE_DURATION_DAYS}d truce).`
      );
      return;
    }

    if (action === 'alliance') {
      const currentAllianceCount = Object.values(economy.relations).filter(
        (r) => r.status === 'alliance'
      ).length;
      if (
        economy.relations[targetId]?.status !== 'alliance' &&
        currentAllianceCount >= MAX_ALLIANCES
      ) {
        setMoveNotice(
          language === 'uk'
            ? `Досягнуто максимум альянсів (${MAX_ALLIANCES}/${MAX_ALLIANCES})!`
            : `Maximum alliances reached (${MAX_ALLIANCES}/${MAX_ALLIANCES})!`
        );
        return;
      }

      const now = Date.now();
      const cooldownUntil = countryOfferCooldownUntilRef.current[targetId] ?? 0;
      if (cooldownUntil > now) {
        const secsLeft = Math.ceil((cooldownUntil - now) / 1000);
        setMoveNotice(
          language === 'uk'
            ? `Кулдаун переговорів із державою ${targetCountry.meta.uk}: зачекайте ще ${secsLeft} с.`
            : `Negotiation cooldown with ${targetCountry.meta.en}: wait ${secsLeft}s.`
        );
        return;
      }

      const brain = aiBrainRef.current;
      const targetEcon = brain?.economies.get(targetId);
      const targetIdeology = targetEcon?.ideology ?? getCountryIdeology(targetCountry.meta.code);
      const playerNeighbors = new Set(brain?.neighborsByCountry.get(player.id) ?? []);
      const targetNeighbors = brain?.neighborsByCountry.get(targetId) ?? [];
      const isNeighbor = targetNeighbors.includes(player.id) || playerNeighbors.has(targetId);
      const isSameRegion = areCountriesGeographicallyClose(player, targetCountry, isNeighbor);
      const currRel = economy.relations[targetId] ?? {
        opinion: getInitialRelationOpinion(economy.ideology, targetIdeology, isSameRegion),
        status: 'neutral' as const,
      };
      const activeWarsNow = warsRef.current.filter((w) => w.status === 'active');
      const atWarWithEachOther = activeWarsNow.some(
        (w) =>
          (w.aggressorId === player.id && w.defenderId === targetId) ||
          (w.defenderId === player.id && w.aggressorId === targetId)
      );

      const playerEnemies = new Set<string>();
      for (const w of activeWarsNow) {
        if (w.aggressorId === player.id) playerEnemies.add(w.defenderId);
        else if (w.defenderId === player.id) playerEnemies.add(w.aggressorId);
      }
      const hasSharedEnemy = activeWarsNow.some(
        (w) =>
          (w.aggressorId === targetId && playerEnemies.has(w.defenderId)) ||
          (w.defenderId === targetId && playerEnemies.has(w.aggressorId))
      );

      const hasSharedThreat = targetNeighbors.some((nid) => {
        if (nid === player.id || !playerNeighbors.has(nid)) return false;
        const nEcon = brain?.economies.get(nid);
        const nCountry = wData?.countryById.get(nid);
        const nIdeology = nEcon?.ideology ?? (nCountry ? getCountryIdeology(nCountry.meta.code) : 'neutral');
        const isLargePower =
          !!nCountry &&
          (nCountry.provinceCount >= Math.max(player.provinceCount, targetCountry.provinceCount) * 0.9 ||
            nCountry.provinceCount >= 30);
        const isAggressiveOrHostile =
          activeWarsNow.some((w) => w.aggressorId === nid) ||
          nEcon?.phase === 'WAR' ||
          nEcon?.phase === 'STAGING' ||
          (nIdeology !== 'neutral' && areIdeologiesHostile(targetIdeology, nIdeology));
        return isAggressiveOrHostile && (isLargePower || activeWarsNow.some((w) => w.aggressorId === nid));
      });
      const playerAttacksFriend = activeWarsNow.some((w) => {
        if (w.aggressorId !== player.id || w.defenderId === targetId) return false;
        const victimEcon = brain?.economies.get(w.defenderId);
        const victimCountry = wData?.countryById.get(w.defenderId);
        const victimIdeo =
          victimEcon?.ideology ?? (victimCountry ? getCountryIdeology(victimCountry.meta.code) : null);
        return (
          !!victimIdeo &&
          areIdeologiesCompatible(targetIdeology, victimIdeo) &&
          !areIdeologiesHostile(targetIdeology, victimIdeo)
        );
      });
      const targetFearsHegemon = targetNeighbors.some((nid) => {
        if (nid === player.id) return false;
        const nCountry = wData?.countryById.get(nid);
        return (
          !!nCountry &&
          playerEnemies.has(nid) &&
          nCountry.provinceCount > targetCountry.provinceCount * 1.25
        );
      });

      const playerDivsCount = divisionsRef.current.filter((d) => d.countryId === player.id).length;
      const targetDivsCount = divisionsRef.current.filter((d) => d.countryId === targetId).length;

      const verdict = evaluateAllianceProposal({
        playerIdeology: economy.ideology,
        targetIdeology,
        opinion: currRel.opinion,
        status: currRel.status,
        atWarWithEachOther,
        hasSharedEnemy,
        hasSharedThreat,
        playerProvinceCount: player.provinceCount,
        targetProvinceCount: targetCountry.provinceCount,
        playerDivisionsCount: playerDivsCount,
        targetDivisionsCount: targetDivsCount,
        playerAtWar: playerEnemies.size > 0,
        playerCapturedProvinces: playerCapturedProvincesRef.current,
        isNeighbor,
        isSameRegion,
        playerAttacksFriend,
        targetFearsHegemon,
        targetIsStrictNeutral:
          targetIdeology === 'theocracy' ||
          targetIdeology === 'monarchism' ||
          (targetCountry.provinceCount <= 4 && !hasSharedEnemy),
        language,
        targetName: targetCountry.meta[language],
      });

      const newOpinion = Math.max(-100, Math.min(100, currRel.opinion + verdict.opinionDelta));

      if (!verdict.accepted) {
        startCountryOfferCooldown(targetId);
        setEconomy((prev) =>
          prev
            ? {
                ...prev,
                relations: {
                  ...prev.relations,
                  [targetId]: {
                    opinion: newOpinion,
                    status: newOpinion < -20 ? 'rival' : currRel.status,
                  },
                },
              }
            : prev
        );
        if (wData) {
          const botRefNews = generateDiplomacyNews(
            newsTrackerRef.current,
            wData,
            'refusal',
            targetId,
            player.id,
            economy.gameDateDays + 1
          );
          if (botRefNews) setNewsIssues((prev) => [botRefNews, ...prev].slice(0, 40));
        }
        setAllianceResponse({
          country: targetCountry,
          accepted: false,
          reason: verdict.reason,
          opinionDelta: verdict.opinionDelta,
          newOpinion,
          allianceCount: currentAllianceCount,
          maxAlliances: MAX_ALLIANCES,
        });
        return;
      }

      const cost = 40;
      const ppSpend = Math.min(economy.politicalPower, cost);
      const nextAllianceCount =
        currRel.status === 'alliance' ? currentAllianceCount : currentAllianceCount + 1;
      setEconomy((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          politicalPower: Math.max(0, prev.politicalPower - ppSpend),
          influenceBonus:
            prev.influenceBonus + (currRel.status !== 'alliance' ? 5 : 0),
          relations: {
            ...prev.relations,
            [targetId]: {
              opinion: newOpinion,
              status: 'alliance',
            },
          },
        };
      });
      if (wData) {
        const allyNews = generateDiplomacyNews(
          newsTrackerRef.current,
          wData,
          'alliance',
          player.id,
          targetId,
          economy.gameDateDays + 1
        );
        if (allyNews) setNewsIssues((prev) => [allyNews, ...prev].slice(0, 40));
      }
      setAllianceResponse({
        country: targetCountry,
        accepted: true,
        reason: verdict.reason,
        opinionDelta: verdict.opinionDelta,
        newOpinion,
        allianceCount: nextAllianceCount,
        maxAlliances: MAX_ALLIANCES,
      });
      return;
    }

    if (
      action === 'justify_war' &&
      economy.relations[targetId]?.status === 'alliance'
    ) {
      setMoveNotice(
        language === 'uk'
          ? `Неможливо готувати війну проти союзника (${targetCountry.meta.uk})!`
          : `Cannot justify war against an ally (${targetCountry.meta.en})!`
      );
      return;
    }

    const costMap: Record<typeof action, number> = {
      improve: 10,
      trade: 15,
      guarantee: 25,
      nap: 20,
      sanction: 15,
      denounce: 10,
      justify_war: 50,
    };
    const cost = costMap[action];
    if (economy.politicalPower < cost) return;

    setEconomy((prev) => {
      if (!prev || prev.politicalPower < cost) return prev;
      const curr = prev.relations[targetId] ?? { opinion: 0, status: 'neutral' as const };
      if (action === 'justify_war' && prev.justifiedWarGoals.includes(targetId)) return prev;

      const opinionDelta =
        action === 'improve'
          ? 25
          : action === 'nap'
            ? 20
            : action === 'trade' || action === 'guarantee'
              ? 15
              : action === 'sanction'
                ? -30
                : action === 'denounce'
                  ? -20
                  : -45;

      const nextStatus =
        curr.status === 'alliance' &&
        (action === 'improve' || action === 'trade' || action === 'nap' || action === 'guarantee')
          ? 'alliance'
          : action === 'guarantee'
            ? 'guarantee'
            : action === 'trade'
              ? 'trade'
              : action === 'nap'
                ? 'nap'
                : action === 'sanction'
                  ? 'sanctioned'
                  : action === 'denounce' || action === 'justify_war'
                    ? 'rival'
                    : 'friendly';

      const nextJustified =
        action === 'justify_war'
          ? [...prev.justifiedWarGoals, targetId]
          : prev.justifiedWarGoals;

      return {
        ...prev,
        politicalPower: prev.politicalPower - cost,
        taxBonusPct: prev.taxBonusPct + (action === 'trade' && curr.status !== 'trade' ? 2 : 0),
        influenceBonus: prev.influenceBonus + (action === 'denounce' ? 2 : 0),
        justifiedWarGoals: nextJustified,
        relations: {
          ...prev.relations,
          [targetId]: {
            opinion: Math.max(-100, Math.min(100, curr.opinion + opinionDelta)),
            status: nextStatus,
          },
        },
      };
    });

    if (action === 'justify_war') {
      const isSecondFront = warsRef.current.some(
        (w) =>
          w.status === 'active' &&
          (w.aggressorId === targetId || w.defenderId === targetId) &&
          w.aggressorId !== player.id &&
          w.defenderId !== player.id
      );
      setMoveNotice(
        language === 'uk'
          ? isSecondFront
            ? `Обвинувачення проти ${targetCountry.meta.uk} готове — можна відкривати другий фронт!`
            : `Обвинувачення для війни проти ${targetCountry.meta.uk} готове!`
          : isSecondFront
            ? `War justification against ${targetCountry.meta.en} ready — you can open a second front!`
            : `War justification against ${targetCountry.meta.en} is ready!`
      );
    } else if (action === 'sanction') {
      setMoveNotice(
        language === 'uk'
          ? `Накладено санкції проти ${targetCountry.meta.uk}.`
          : `Sanctions imposed on ${targetCountry.meta.en}.`
      );
    }
  };

  const hasAffordableFocus = useMemo(() => {
    if (!economy) return false;
    const done = new Set(economy.completedFocuses);
    const activeTree = FOCUS_TREES_BY_IDEOLOGY[economy.ideology];
    return activeTree.some(
      (f) => !done.has(f.id) && (!f.requires || done.has(f.requires)) && economy.politicalPower >= f.cost
    );
  }, [economy]);

  const hasFreeLab = useMemo(
    () => (economy ? economy.labs.some((l) => !l.locked && !l.techId) : false),
    [economy]
  );

  const inspectedProvince = selectedProvince ?? hoveredProvince;
  const inspectedCountry = selectedCountry ?? hoveredCountry;
  const inspectedCity = selectedProvince ? selectedCity : hoveredCity;

  const selectedDivision = useMemo(
    () => (selectedDivisionId ? divisions.find((d) => d.id === selectedDivisionId) ?? null : null),
    [divisions, selectedDivisionId]
  );

  // Clicking ANY OWN tile WITHOUT a white city dot opens Tile Projects (bottom-right)
  const showTileProjects =
    !countrySelectOpen &&
    !activePanel &&
    !selectedDivision &&
    !!economy &&
    !!selectedProvince &&
    !!selectedCountry &&
    selectedCountry.id === playerCountry?.id &&
    !selectedCity;

  // Clicking ANY OWN white-dot city or capital star opens CityPanel (bottom-right, matching Tirana screenshot!)
  const showCityPanel =
    !countrySelectOpen &&
    !activePanel &&
    !selectedDivision &&
    !!economy &&
    !!selectedProvince &&
    !!selectedCountry &&
    selectedCountry.id === playerCountry?.id &&
    !!selectedCity;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e3c6b] text-[#ece8df] select-none">
      {/* High-DPI 2.5D Textured World Map Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Game HUD (Top Economy Bar + Right 7-Button Dock) */}
      {worldData && !buildError && (
        <StrategyHUD
          country={playerCountry}
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          musicEnabled={musicEnabled}
          activePanel={activePanel}
          paused={paused}
          gameSpeed={gameSpeed}
          hasAffordableFocus={hasAffordableFocus}
          hasFreeLab={hasFreeLab}
          unreadNewsCount={newsIssues.reduce((acc, item) => acc + (item.read ? 0 : 1), 0)}
          adminInfiniteMoney={adminInfiniteMoney}
          adminUnlocked={adminUnlocked}
          playerNickname={profile?.nickname || undefined}
          gamesPlayed={profile?.gamesPlayed}
          streakDays={profile?.streakDays}
          wins={profile?.wins}
          losses={profile?.losses}
          mpRoomCode={mpLobbyState?.roomCode ?? null}
          mpPlayerCount={mpLobbyState?.players.length}
          onOpenProfile={onOpenProfile}
          onOpenAdmin={() => setAdminOpen(true)}
          onTogglePanel={handleTogglePanel}
          onOpenCountrySelect={() => {
            setActivePanel(null);
            setCountrySelectOpen(true);
          }}
          onOpenInternalState={() => setInternalStateOpen(true)}
          onTogglePause={() => {
            if (mpSession?.role === 'client') return;
            setPaused((p) => {
              const nextP = !p;
              if (mpSession?.role === 'host') {
                const spd: MpSpeed = nextP ? 0 : gameSpeed === 1 ? 1 : gameSpeed === 2 ? 2 : 3;
                mpSession.hostSetSpeed(spd, nextP);
              }
              return nextP;
            });
          }}
          onCycleSpeed={() => {
            if (mpSession?.role === 'client') return;
            setGameSpeed((s) => {
              const nextS: 1 | 2 | 5 = s === 1 ? 2 : s === 2 ? 5 : 1;
              if (mpSession?.role === 'host') {
                const spd: MpSpeed = paused ? 0 : nextS === 1 ? 1 : nextS === 2 ? 2 : 3;
                mpSession.hostSetSpeed(spd, paused);
              }
              return nextS;
            });
          }}
          onOpenSettings={onOpenSettings}
          onToggleMusic={onToggleMusic}
          onLanguageChange={onLanguageChange}
          onBackToMenu={onBackToMenu}
        />
      )}

      {/* Compact Top-Left Province Inspector */}
      {!countrySelectOpen && !activePanel && inspectedProvince && inspectedCountry && (
        <aside className="pointer-events-auto absolute top-[82px] left-4 z-20 w-[252px] rounded-[14px] border-2 border-[#161c24] bg-[#454d58]/90 p-3.5 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 shrink-0 rounded-[3px] border border-white/50"
                  style={{ backgroundColor: inspectedProvince.politicalHex }}
                />
                <span className="truncate font-display text-lg leading-tight font-bold text-white">
                  {inspectedProvince.countryMeta[language]}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold text-[#ffe170]">
                {inspectedCity
                  ? `${inspectedCity[language]} · ${inspectedProvince.code}`
                  : `${copy.provinceLabel} ${inspectedProvince.code}`}
              </div>
            </div>
            {selectedProvince && (
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  mapEngineRef.current?.clearSelection();
                }}
                aria-label={copy.close}
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center text-white/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <dl className="mt-2.5 space-y-1.5 border-t border-white/15 pt-2.5 text-xs font-semibold">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-white/75">{copy.countryProvincesLabel}</dt>
              <dd className="font-mono text-white tabular-nums">
                {inspectedCountry.provinceCount}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-white/75">{copy.terrainLabel}</dt>
              <dd className="text-white">{terrainLabel(inspectedProvince.terrain, copy)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-white/75">{copy.elevationLabel}</dt>
              <dd className="font-mono text-white tabular-nums">
                {inspectedProvince.elevationMeters.toLocaleString()} m
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-white/75">{copy.coordsLabel}</dt>
              <dd className="font-mono text-[11px] text-white/85 tabular-nums">
                {formatCoord(inspectedProvince.lon, inspectedProvince.lat)}
              </dd>
            </div>
          </dl>
        </aside>
      )}

      {/* Tile Projects Popup (bottom-right — clicking any tile WITHOUT a white city dot) */}
      {showTileProjects && selectedProvince && selectedCountry && economy && (
        <TileProjectsModal
          tileKey={String(selectedProvince.id)}
          tileLabel={selectedProvince.code}
          ownerName={selectedCountry.meta[language]}
          isOwnTile={selectedCountry.id === playerCountry?.id}
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onBuildProject={handleBuildTileProject}
          onLaunchMissile={handleStartMissileLaunch}
          onOpenTechBranch={openResearchBranch}
          onClose={() => mapEngineRef.current?.clearSelection()}
        />
      )}

      {/* City Panel (bottom-right — clicking any white-dot city or capital star!) */}
      {showCityPanel && selectedProvince && selectedCountry && selectedCity && economy && (
        <CityPanel
          provinceId={selectedProvince.id}
          city={selectedCity}
          ownerName={selectedCountry.meta[language]}
          isOwnCity={selectedCountry.id === playerCountry?.id}
          isCoastalCity={
            !!waterGridRef.current && isProvinceCoastal(waterGridRef.current, selectedProvince)
          }
          isCutOffNoPort={(economy.cutOffCityIds ?? []).includes(selectedProvince.id)}
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onBuildFactory={handleBuildCityFactory}
          onBuildDefense={handleBuildCityDefense}
          onBuildAirport={handleBuildCityAirport}
          onBuildPort={handleBuildCityPort}
          onOpenPorts={() => setActivePanel('ports')}
          onOpenAirforce={(provId) => {
            setSelectedAirportProvinceId(provId);
            setActivePanel('airforce');
          }}
          onClose={() => mapEngineRef.current?.clearSelection()}
        />
      )}

      {/* Selected 2.5D Division Order Card (bottom-left) */}
      {!countrySelectOpen && !activePanel && selectedDivision && worldData && (
        <aside className="pointer-events-auto absolute bottom-4 left-4 z-20 w-[262px] rounded-[14px] border-2 border-[#161c24] bg-[#444d58]/95 p-3 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-display text-lg leading-tight font-bold text-[#ffe58f]">
                {selectedDivision.type === 'tank'
                  ? language === 'uk'
                    ? 'Танкова дивізія'
                    : 'Armored Division'
                  : language === 'uk'
                    ? 'Піхотна дивізія'
                    : 'Infantry Division'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-bold text-white/80">
                {getProvinceById(worldData, selectedDivision.provinceId)?.code ?? '—'}
                {selectedDivision.targetProvinceId !== null && (
                  <span className="text-[#ffe066]">
                    {' '}
                    → {getProvinceById(worldData, selectedDivision.targetProvinceId)?.code ?? '—'}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDivisionId(null)}
              aria-label={copy.close}
              className="flex h-6 w-6 cursor-pointer items-center justify-center text-white/70 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-[#161c24] bg-[#222830]">
            <div
              className={`h-full transition-all ${
                selectedDivision.hp >= 60
                  ? 'bg-[#4ade80]'
                  : selectedDivision.hp >= 30
                    ? 'bg-[#fbbf24]'
                    : 'bg-[#ef4444]'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, selectedDivision.hp))}%` }}
            />
          </div>
          <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] font-bold text-white/80">
            <span>HP</span>
            <span>{Math.round(selectedDivision.hp)}/100</span>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-[8px] border border-[#161c24] bg-[#2f3640] px-2.5 py-1.5 text-xs font-bold text-white">
            <span className="inline-flex items-center gap-1">
              <Swords className="h-3.5 w-3.5 text-[#fca5a5]" />
              {selectedDivision.attack}
            </span>
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-[#93c5fd]" />
              {selectedDivision.defense}
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="h-3.5 w-3.5 text-[#fde047]" />
              {selectedDivision.speed.toFixed(2)}
            </span>
          </div>

          {(() => {
            const b = battles.find(
              (bt) =>
                bt.attackerIds.includes(selectedDivision.id) ||
                bt.defenderIds.includes(selectedDivision.id)
            );
            if (!b) return null;
            const isAtk = b.attackerIds.includes(selectedDivision.id);
            return (
              <div
                className={`mt-2 rounded-[8px] border px-2 py-1 text-[11px] font-bold ${
                  !isAtk && b.isEncircled
                    ? 'border-[#ff6b6b] bg-[#5c2323] text-[#ffbaba]'
                    : isAtk
                      ? 'border-[#ffe066] bg-[#364d3b] text-[#d9ffd9]'
                      : 'border-[#f59e0b] bg-[#4d3c23] text-[#ffe5b4]'
                }`}
              >
                {isAtk
                  ? language === 'uk'
                    ? `⚔ Атака · ${b.winProbabilityPct}%${b.flankDirections >= 2 ? ` · Фланг ×${b.flankDirections} (+${b.flankBonusPct}%)` : ''}`
                    : `⚔ Attack · ${b.winProbabilityPct}%${b.flankDirections >= 2 ? ` · Flank ×${b.flankDirections} (+${b.flankBonusPct}%)` : ''}`
                  : b.isEncircled
                    ? language === 'uk'
                      ? `⚠ КОТЕЛ! Захист -${b.encirclementDefPenaltyPct}%`
                      : `⚠ ENCIRCLED! Def -${b.encirclementDefPenaltyPct}%`
                    : language === 'uk'
                      ? `🛡 Оборона · -${b.encirclementDefPenaltyPct}% зах.`
                      : `🛡 Defending · -${b.encirclementDefPenaltyPct}% def`}
              </div>
            );
          })()}

          <p className="mt-2 text-[11px] font-semibold leading-snug text-white/80">
            {language === 'uk'
              ? 'ПКМ або клік по своїй/ворожій (у війні) провінції — марш або атака'
              : 'Click/Right-click own or war-enemy hex to march or flank'}
            {paused && selectedDivision.path.length > 0 && (
              <span className="mt-0.5 block text-[#ffe066]">
                {language === 'uk'
                  ? 'Натисніть Пробіл, щоб зняти паузу'
                  : 'Press Space to unpause & march'}
              </span>
            )}
          </p>

          {selectedDivision.path.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setDivisions((prev) =>
                  prev.map((d) =>
                    d.id === selectedDivision.id
                      ? { ...d, path: [], targetProvinceId: null, stepProgress: 0 }
                      : d
                  )
                );
              }}
              className="mt-2 inline-flex min-h-[30px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#161c24] bg-[#7f2d2d] text-xs font-bold text-white hover:bg-[#9c3a3a]"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>{language === 'uk' ? 'Зупинити марш' : 'Halt March'}</span>
            </button>
          )}
        </aside>
      )}

      {/* Brief movement notice if target province is unreachable by land */}
      {moveNotice && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-[10px] border-2 border-[#161c24] bg-[#7f2d2d]/95 px-4 py-2 text-xs font-bold text-white shadow-xl">
          {moveNotice}
        </div>
      )}

      {/* Loading Screen */}
      {!worldData && !buildError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0d1f36] px-6 text-center">
          <Globe className="mb-4 h-10 w-10 text-[#c9a15a]" />
          <h2 className="font-display text-2xl font-semibold tracking-[0.06em] text-[#f2eee5]">
            {copy.mapLoadingTitle}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#b4c3d6]">{copy.mapLoadingBody}</p>
        </div>
      )}

      {buildError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0b131d] px-6 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-[0.06em] text-[#f2eee5]">
            {copy.webglFallbackTitle}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#9aa7ba]">{copy.webglFallbackBody}</p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="mt-6 min-h-[42px] cursor-pointer bg-[#c9a15a] px-6 text-sm font-semibold text-[#0b0f14]"
          >
            {copy.backToMenu}
          </button>
        </div>
      )}

      {/* Drone Launcher Targeting Mode Bottom Bar (matching reference Image 3: Deploy / Cancel) */}
      {droneDeployMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-3">
          <div className="rounded-full border-2 border-[#161c24] bg-[#2a313a]/92 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
            {language === 'uk'
              ? `Радіус: ${droneDeployMode.rangeKm} км · Дронів: ${getTotalDroneCount(droneDeployMode.counts)}${
                  droneDeployMode.targetProvinceId !== null
                    ? ` · Регіон: ${resolveTileLabel(String(droneDeployMode.targetProvinceId))} (${droneDeployMode.regionProvinceIds.length} кл.)`
                    : ' · Оберіть клітинку в колі'
                }`
              : `Range: ${droneDeployMode.rangeKm} km · Drones: ${getTotalDroneCount(droneDeployMode.counts)}${
                  droneDeployMode.targetProvinceId !== null
                    ? ` · Region: ${resolveTileLabel(String(droneDeployMode.targetProvinceId))} (${droneDeployMode.regionProvinceIds.length} hexes)`
                    : ' · Click a tile inside ring'
                }`}
          </div>
          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              disabled={droneDeployMode.targetProvinceId === null}
              onClick={() => {
                playSubtleClick(soundEnabled);
                handleConfirmDroneDeploy();
              }}
              className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9dfe6] to-[#adb5bf] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
              style={{
                textShadow:
                  '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
              }}
            >
              <span>{language === 'uk' ? 'Висадити' : 'Deploy'}</span>
              <Download className="h-5 w-5 text-[#2d8a3e] stroke-[2.8]" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setDroneDeployMode(null);
              }}
              className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9dfe6] to-[#adb5bf] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110"
              style={{
                textShadow:
                  '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
              }}
            >
              <span>{language === 'uk' ? 'Скасувати' : 'Cancel'}</span>
              <Ban className="h-5 w-5 text-[#d9363e] stroke-[2.8]" />
            </button>
          </div>
        </div>
      )}

      {/* Airfield Targeting Mode Bottom Bar (same region mechanic as drones!) */}
      {airDeployMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-3">
          <div className="rounded-full border-2 border-[#161c24] bg-[#2a313a]/92 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
            {language === 'uk'
              ? `Радіус: ${airDeployMode.rangeKm} км · Літаків: ${airDeployMode.count}${
                  airDeployMode.targetProvinceId !== null
                    ? ` · Регіон: ${resolveTileLabel(String(airDeployMode.targetProvinceId))} (${airDeployMode.regionProvinceIds.length} кл.)`
                    : ' · Оберіть клітинку в колі'
                }`
              : `Range: ${airDeployMode.rangeKm} km · Aircraft: ${airDeployMode.count}${
                  airDeployMode.targetProvinceId !== null
                    ? ` · Region: ${resolveTileLabel(String(airDeployMode.targetProvinceId))} (${airDeployMode.regionProvinceIds.length} hexes)`
                    : ' · Click a tile inside ring'
                }`}
          </div>
          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              disabled={airDeployMode.targetProvinceId === null}
              onClick={() => {
                playSubtleClick(soundEnabled);
                handleConfirmAirDeploy();
              }}
              className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9dfe6] to-[#adb5bf] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
              style={{
                textShadow:
                  '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
              }}
            >
              <span>{language === 'uk' ? 'Висадити' : 'Deploy'}</span>
              <Download className="h-5 w-5 text-[#2d8a3e] stroke-[2.8]" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setAirDeployMode(null);
              }}
              className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9dfe6] to-[#adb5bf] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110"
              style={{
                textShadow:
                  '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
              }}
            >
              <span>{language === 'uk' ? 'Скасувати' : 'Cancel'}</span>
              <Ban className="h-5 w-5 text-[#d9363e] stroke-[2.8]" />
            </button>
          </div>
        </div>
      )}

      {/* Ballistic Missile Targeting Mode Bottom Bar */}
      {missileLaunchMode && (() => {
        const spec = MISSILE_SPECS[missileLaunchMode.tier];
        const enemyCountOnTarget =
          missileLaunchMode.targetProvinceId !== null && playerCountry
            ? divisions.filter(
                (d) =>
                  d.provinceId === missileLaunchMode.targetProvinceId &&
                  areCountriesAtWar(wars, playerCountry.id, d.countryId)
              ).length
            : 0;
        const canFire = missileLaunchMode.targetProvinceId !== null && enemyCountOnTarget > 0;
        return (
          <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-3">
            <div className="rounded-full border-2 border-[#161c24] bg-[#3a2426]/92 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
              {language === 'uk'
                ? `Ракета Рів. ${missileLaunchMode.tier} · Дальність: ${spec.rangeKm} км · 1 квадрат: -${spec.centerDmgPct}% HP (мін. 5)${
                    missileLaunchMode.targetProvinceId !== null
                      ? enemyCountOnTarget > 0
                        ? ` · Квадрат: ${resolveTileLabel(String(missileLaunchMode.targetProvinceId))} (${enemyCountOnTarget} див.)`
                        : ` · Немає ворожої дивізії у квадраті ${resolveTileLabel(String(missileLaunchMode.targetProvinceId))}`
                      : ' · Оберіть окремий ворожий квадрат у червоному колі'
                  }`
                : `Tier ${missileLaunchMode.tier} Missile · Range: ${spec.rangeKm} km · Single hex: -${spec.centerDmgPct}% HP (min 5)${
                    missileLaunchMode.targetProvinceId !== null
                      ? enemyCountOnTarget > 0
                        ? ` · Hex: ${resolveTileLabel(String(missileLaunchMode.targetProvinceId))} (${enemyCountOnTarget} div.)`
                        : ` · No enemy division on hex ${resolveTileLabel(String(missileLaunchMode.targetProvinceId))}`
                      : ' · Select a single enemy hex inside the red ring'
                  }`}
            </div>
            <div className="pointer-events-auto flex items-center gap-2.5">
              <button
                type="button"
                disabled={!canFire}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  handleConfirmMissileLaunch();
                }}
                className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9534f] to-[#9b2c2c] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55"
                style={{
                  textShadow:
                    '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
                }}
              >
                <Rocket className="h-5 w-5 text-[#ffe082]" />
                <span>{language === 'uk' ? 'Пуск (-1)' : 'Launch (-1)'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  setMissileLaunchMode(null);
                }}
                className="flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border-[3px] border-[#14191e] bg-gradient-to-b from-[#d9dfe6] to-[#adb5bf] px-5 font-display text-[22px] leading-none font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-all hover:brightness-110"
                style={{
                  textShadow:
                    '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22',
                }}
              >
                <span>{language === 'uk' ? 'Скасувати' : 'Cancel'}</span>
                <Ban className="h-5 w-5 text-[#d9363e] stroke-[2.8]" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* Collapsible Bottom Map Control Dock + Drone Quick-Access Buttons (F / G) */}
      {worldData && !buildError && !countrySelectOpen && !activePanel && !showTileProjects && !showCityPanel && !droneDeployMode && !airDeployMode && !missileLaunchMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3 pr-16 sm:pr-3">
          <div className="pointer-events-auto mb-1 flex items-end gap-1.5">
            {economy && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setActivePanel('drone_workshop');
                  }}
                  title={language === 'uk' ? 'Цех для дронів (F)' : 'Drone Workshop (F)'}
                  className="inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-t-[10px] border-2 border-b-0 border-[#161c24] bg-[#4a5b48]/95 px-3 text-[11px] font-bold tracking-[0.04em] text-[#dff5d7] whitespace-nowrap shadow hover:brightness-115"
                >
                  <Cog className="h-3.5 w-3.5 text-[#a2df8f]" />
                  <span>{language === 'uk' ? 'Цех' : 'Workshop'}</span>
                  <kbd className="rounded bg-[#1e2620]/80 px-1 py-[1px] font-mono text-[9.5px] text-[#ffe169]">
                    F
                  </kbd>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setActivePanel('drone_launcher');
                  }}
                  title={language === 'uk' ? 'Пускова установка (G)' : 'Drone Launcher (G)'}
                  className="inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-t-[10px] border-2 border-b-0 border-[#161c24] bg-[#5a4e42]/95 px-3 text-[11px] font-bold tracking-[0.04em] text-[#ffebd6] whitespace-nowrap shadow hover:brightness-115"
                >
                  <Radio className="h-3.5 w-3.5 text-[#f5b062]" />
                  <span>{language === 'uk' ? 'Установка' : 'Launcher'}</span>
                  <kbd className="rounded bg-[#261f19]/80 px-1 py-[1px] font-mono text-[9.5px] text-[#ffe169]">
                    G
                  </kbd>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setDockOpen((prev) => !prev);
              }}
              className="inline-flex min-h-[26px] cursor-pointer items-center gap-1.5 rounded-t-[10px] border-2 border-b-0 border-[#161c24] bg-[#4a525e]/92 px-3 text-[10.5px] font-bold tracking-[0.06em] text-white uppercase whitespace-nowrap hover:bg-[#596270]"
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="h-3 w-3 text-[#ffd45c]" />
                  <span>{copy.hideControls}</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3 w-3 text-[#ffd45c]" />
                  <span>{copy.showControls}</span>
                </>
              )}
            </button>
          </div>

          {dockOpen && (
            <div className="pointer-events-auto flex w-fit max-w-[90vw] flex-col items-center gap-1.5 rounded-[14px] border-2 border-[#161c24] bg-[#4a525e]/92 px-3 py-2 shadow-2xl">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                <div className="flex items-center overflow-hidden rounded-[9px] border border-[#161c24] bg-[#2e3540] p-0.5">
                  {(
                    [
                      ['world', copy.regionWorld],
                      ['europe', copy.regionEurope],
                      ['ukraine', copy.regionUkraine],
                      ['americas', copy.regionAmericas],
                      ['asia', copy.regionAsia],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handlePreset(key)}
                      aria-pressed={activeRegion === key}
                      className={`min-h-[28px] cursor-pointer rounded-[6px] px-2.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                        activeRegion === key
                          ? 'bg-[#e6c052] text-[#1a1508]'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center overflow-hidden rounded-[9px] border border-[#161c24] bg-[#2e3540] p-0.5">
                  <button
                    type="button"
                    onClick={() => handleModeChange('political')}
                    aria-pressed={colorMode === 'political'}
                    className={`min-h-[28px] cursor-pointer rounded-[6px] px-2.5 text-[11px] font-bold whitespace-nowrap ${
                      colorMode === 'political'
                        ? 'bg-[#697485] text-white'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {copy.modePolitical}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('terrain')}
                    aria-pressed={colorMode === 'terrain'}
                    className={`min-h-[28px] cursor-pointer rounded-[6px] px-2.5 text-[11px] font-bold whitespace-nowrap ${
                      colorMode === 'terrain'
                        ? 'bg-[#697485] text-white'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {copy.modeTerrain}
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-bold text-white/90 whitespace-nowrap">
                  <span>{copy.tiltLabel}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={reliefDepth}
                    onChange={(e) => handleReliefChange(Number(e.target.value))}
                    className="h-1 w-16 cursor-pointer accent-[#ffd45c] sm:w-20"
                  />
                </label>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      mapEngineRef.current?.zoomBy(1.35);
                    }}
                    aria-label="Zoom in"
                    className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border border-[#161c24] bg-[#2e3540] text-white hover:bg-[#3f4957]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      mapEngineRef.current?.zoomBy(1 / 1.35);
                    }}
                    aria-label="Zoom out"
                    className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border border-[#161c24] bg-[#2e3540] text-white hover:bg-[#3f4957]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreset('world')}
                    aria-label={copy.resetView}
                    className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border border-[#161c24] bg-[#2e3540] text-[#ffd45c] hover:bg-[#3f4957]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Select a Country Overlay */}
      <CountrySelectModal
        open={countrySelectOpen && !!worldData}
        countries={worldData?.countries ?? []}
        selectedCountryId={playerCountry?.id ?? null}
        language={language}
        soundEnabled={soundEnabled}
        onSelectCountry={handleSelectCountry}
        onClose={() => setCountrySelectOpen(false)}
        onBackToMenu={onBackToMenu}
      />

      {/* World News Broadsheet Newspaper Modal */}
      <WorldNewsModal
        open={activePanel === 'news'}
        issues={newsIssues}
        language={language}
        soundEnabled={soundEnabled}
        onCloseAndResume={() => {
          setNewsIssues((curr) => curr.map((item) => (item.read ? item : { ...item, read: true })));
          setActivePanel(null);
          setPaused(pausedBeforeNewsRef.current);
        }}
      />

      {/* Active Right-Dock Strategy Panels */}
      {activePanel === 'diplomacy' && playerCountry && economy && worldData && (
        <DiplomacyPanel
          key={diplomacyTargetId ?? playerCountry.id}
          initialSelectedId={diplomacyTargetId}
          playerCountry={playerCountry}
          countries={worldData.countries}
          economy={economy}
          wars={wars}
          lastVerdict={lastVerdict}
          language={language}
          soundEnabled={soundEnabled}
          onFocusCountry={(c) => mapEngineRef.current?.flyToCountry(c.id, false)}
          onDiplomacyAction={handleDiplomacyAction}
          onPressureAggressor={handlePressureAggressor}
          allianceCooldowns={allianceCooldowns}
          controlsEnemyCapital={(targetId) =>
            !!worldData && !!playerCountry && isCapitalControlledBy(worldData, targetId, playerCountry.id)
          }
          onForceCapitulate={handleForceCapitulate}
          getTargetIntel={getTargetIntel}
          onUpgradeSpyNetwork={handleUpgradeSpyNetwork}
          onEspionageAction={handleEspionageAction}
          onClose={() => {
            setActivePanel(null);
            setDiplomacyTargetId(null);
          }}
        />
      )}

      {internalStateOpen && playerCountry && economy && (
        <InternalStateModal
          country={playerCountry}
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onClose={() => setInternalStateOpen(false)}
          onOpenPolicies={() => {
            setGovInitialTab('policies');
            setActivePanel('government');
          }}
          onOpenCountrySelect={() => {
            setActivePanel(null);
            setCountrySelectOpen(true);
          }}
        />
      )}

      {activePanel === 'government' && economy && (
        <GovernmentPanel
          key={govInitialTab}
          initialTab={govInitialTab}
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          world={worldData}
          playerCountryId={playerCountry?.id ?? null}
          onFormNation={handleFormNation}
          onSelectFocus={handleSelectFocus}
          onChangeIdeology={handleChangeIdeology}
          onTogglePolicy={handleTogglePolicy}
          onRepealPolicy={handleRepealPolicy}
          onClose={() => {
            setActivePanel(null);
            setGovInitialTab('focuses');
          }}
        />
      )}

      {activePanel === 'research' && economy && (
        <ResearchPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          initialBranch={researchBranchTarget}
          adminInstantResearch={adminInstantResearch}
          onStartResearch={handleStartResearch}
          onUnlockLab={handleUnlockLab}
          onCancelLab={handleCancelLab}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'production' && economy && (
        <ProductionPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onChangeFactorySplit={handleFactorySplit}
          onChangeDroneFactories={handleDroneFactorySplit}
          onChangeAircraftFactories={handleAircraftFactorySplit}
          onSelectProductionAircraft={handleSelectProductionAircraft}
          onChangeMissileFactories={handleMissileFactorySplit}
          onSelectProductionMissileTier={handleSelectProductionMissileTier}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'army' && economy && (
        <ArmyPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onTrainInfantry={handleTrainInfantry}
          onDisbandInfantry={handleDisbandInfantry}
          onTrainAntiTank={handleTrainAntiTank}
          onDisbandAntiTank={handleDisbandAntiTank}
          onTrainTank={handleTrainTank}
          onDisbandTank={handleDisbandTank}
          onOpenHousingTech={() => openResearchBranch('industry')}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'ports' && economy && (
        <PortsPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          onUpgradePort={handleUpgradePort}
          onBuildShip={handleBuildShip}
          onShoreBombard={handleShoreBombard}
          onDeploySquadron={handleDeploySquadron}
          dockedPortName={lastDockedPortName}
          onClose={() => setActivePanel(null)}
        />
      )}

      {inspectedSquadronId && (() => {
        const sq = navalSquadrons.find((s) => s.id === inspectedSquadronId);
        if (!sq) return null;
        const c = worldData?.countryById.get(sq.countryId);
        const cName = c ? (language === 'uk' ? c.meta.uk : c.meta.en) : sq.countryCode;
        const isOwn = sq.countryId === playerCountry?.id;
        const allPortIds = getAllKnownPortProvinceIds();
        const allowedOwners = playerCountry ? getAllowedEmbarkOwnerIds(playerCountry.id) : new Set<string>();
        const coastal =
          isOwn && worldData
            ? findCoastalLandProvincesForSquadron(sq, worldData, NAVAL_DOCK_DISTANCE)
            : [];
        const embarkablePorts =
          isOwn && worldData
            ? findEmbarkablePortProvincesForSquadron(
                sq,
                worldData,
                allowedOwners,
                allPortIds,
                NAVAL_DOCK_DISTANCE
              )
            : [];
        const embarkPortIds = new Set(embarkablePorts.map((p) => p.id));
        const canEmbarkCount = isOwn
          ? divisions.filter(
              (d) =>
                d.countryId === playerCountry?.id &&
                !d.embarkedOnSquadronId &&
                !d.inCombat &&
                !d.isRetreating &&
                embarkPortIds.has(d.provinceId)
            ).length
          : 0;
        const embarkBlockedReason =
          isOwn && embarkablePorts.length === 0
            ? language === 'uk'
              ? 'Посадка можлива лише у власному або союзному портовому місті.'
              : 'Boarding requires an own or allied port city.'
            : isOwn && canEmbarkCount === 0
              ? language === 'uk'
                ? 'Поставте вільну дивізію на гекс цього портового міста.'
                : 'Station an idle division on this port city hex.'
              : null;
        const nearbyOwnPort =
          isOwn && playerCountry
            ? embarkablePorts.find((p) => p.countryId === playerCountry.id) ?? null
            : null;
        const canDisembark =
          isOwn &&
          (sq.embarkedDivisionIds?.length ?? 0) > 0 &&
          coastal.some(
            (p) =>
              p.countryId === playerCountry?.id ||
              areCountriesAtWar(wars, playerCountry!.id, p.countryId)
          );
        return (
          <NavalSquadronInspector
            squadron={sq}
            countryName={cName}
            isPlayerOwned={isOwn}
            canEmbarkCount={canEmbarkCount}
            embarkBlockedReason={embarkBlockedReason}
            canDisembark={canDisembark}
            canDockPort={!!nearbyOwnPort}
            dockPortName={nearbyOwnPort?.code ?? null}
            inNavalCombat={inCombatSquadronIds.includes(sq.id)}
            language={language}
            soundEnabled={soundEnabled}
            onEmbark={handleEmbarkDivision}
            onDisembark={handleDisembarkDivision}
            onDockInPort={(sid) => {
              if (nearbyOwnPort) handleOrderDockSquadron(sid, nearbyOwnPort.id);
            }}
            onClose={() => setInspectedSquadronId(null)}
          />
        );
      })()}

      {activePanel === 'airforce' && economy && (
        <AirforcePanel
          economy={economy}
          airportProvinceId={selectedAirportProvinceId ?? selectedProvince?.id ?? null}
          airportLabel={
            selectedCity
              ? selectedCity[language]
              : selectedAirportProvinceId !== null
                ? resolveTileLabel(String(selectedAirportProvinceId))
                : undefined
          }
          language={language}
          soundEnabled={soundEnabled}
          onUpgradeAirfield={handleUpgradeAirfield}
          onStartAirDeployMode={handleStartAirDeployMode}
          onOpenAirforceTech={() => openResearchBranch('airforce')}
          onOpenProduction={() => setActivePanel('production')}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'drone_workshop' && economy && (
        <DroneWorkshopPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          resolveTileLabel={resolveTileLabel}
          onUpgradeWorkshop={(tileKey) => handleBuildTileProject(tileKey, 'droneWorkshop')}
          onQueueDrone={handleQueueDrone}
          onOpenProduction={() => setActivePanel('production')}
          onOpenAirforceTech={() => openResearchBranch('airforce')}
          onOpenLauncher={() => setActivePanel('drone_launcher')}
          onClose={() => setActivePanel(null)}
        />
      )}

      {activePanel === 'drone_launcher' && economy && (
        <DroneLauncherPanel
          economy={economy}
          language={language}
          soundEnabled={soundEnabled}
          resolveTileLabel={resolveTileLabel}
          playerDroneGroups={droneGroups.filter(
            (g) => g.countryId === playerCountryRef.current?.id
          )}
          onUpgradeLauncher={(tileKey) => handleBuildTileProject(tileKey, 'droneLauncher')}
          onStartDeployMode={handleStartDroneDeployMode}
          onRecallAllIdleGroups={handleRecallDroneGroups}
          onOpenAirforceTech={() => openResearchBranch('airforce')}
          onClose={() => setActivePanel(null)}
        />
      )}

      <AdminMenuModal
        open={adminOpen}
        language={language}
        soundEnabled={soundEnabled}
        infiniteMoney={adminInfiniteMoney}
        instantResearch={adminInstantResearch}
        completedTechsCount={economy?.completedTechs.length ?? 0}
        totalTechsCount={RESEARCH_TREE.length}
        trainingQueueCount={economy?.trainingItems.length ?? 0}
        shipQueueCount={economy?.shipQueue.length ?? 0}
        onToggleInfiniteMoney={handleToggleInfiniteMoney}
        onToggleInstantResearch={() => setAdminInstantResearch((v) => !v)}
        onUnlockAllTechs={handleUnlockAllTechs}
        onAddManpower={handleAdminAddManpower}
        onAddPoliticalPower={handleAdminAddPP}
        onFinishTrainingQueue={handleAdminFinishTraining}
        onFinishShipQueue={handleAdminFinishShips}
        onClose={() => setAdminOpen(false)}
      />

      <DiplomaticOfferModal
        offer={diplomaticOffer}
        language={language}
        soundEnabled={soundEnabled}
        onResolve={resolveDiplomaticOffer}
      />

      <AllianceResponseModal
        response={allianceResponse}
        language={language}
        soundEnabled={soundEnabled}
        onClose={() => setAllianceResponse(null)}
      />

      {matchOutcome && (
        <div className="backdrop-enter fixed inset-0 z-[130] flex items-center justify-center bg-[#06090e]/82 p-4 backdrop-blur-sm">
          <div
            className={`panel-enter w-full max-w-[440px] rounded-[18px] border-2 p-6 text-center shadow-2xl ${
              matchOutcome.result === 'victory'
                ? 'border-[#22c55e]/75 bg-gradient-to-b from-[#13261d] to-[#0b1210]'
                : 'border-[#ef4444]/75 bg-gradient-to-b from-[#2b1518] to-[#120b0d]'
            }`}
          >
            <div
              className={`mx-auto inline-flex rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.16em] uppercase ${
                matchOutcome.result === 'victory'
                  ? 'border-[#22c55e]/50 bg-[#22c55e]/15 text-[#86efac]'
                  : 'border-[#ef4444]/50 bg-[#ef4444]/15 text-[#fca5a5]'
              }`}
            >
              {matchOutcome.result === 'victory'
                ? language === 'uk'
                  ? 'Перемога зафіксована'
                  : 'Victory Recorded'
                : language === 'uk'
                  ? 'Капітуляція · Поразка'
                  : 'Capitulation · Defeat'}
            </div>

            <h2 className="mt-3 font-display text-4xl font-bold tracking-wider text-[#f7f3eb] uppercase">
              {matchOutcome.result === 'victory'
                ? language === 'uk'
                  ? 'ПЕРЕМОГА!'
                  : 'VICTORY!'
                : language === 'uk'
                  ? 'ПОРАЗКА'
                  : 'DEFEAT'}
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#cfd6df]">
              {matchOutcome.result === 'victory'
                ? language === 'uk'
                  ? `Держава ${matchOutcome.opponentName} капітулювала. +1 перемога миттєво збережена у ваш профіль.`
                  : `${matchOutcome.opponentName} has capitulated. +1 win has been saved to your profile.`
                : language === 'uk'
                  ? `Вашу столицю захоплено державою ${matchOutcome.opponentName}. +1 поразка записана у ваш профіль.`
                  : `Your capital fell to ${matchOutcome.opponentName}. +1 loss has been recorded in your profile.`}
            </p>

            <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
              {matchOutcome.result === 'victory' && (
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setMatchOutcome(null);
                  }}
                  className="cursor-pointer rounded-[10px] border border-[#c9a15a]/70 bg-[#c9a15a]/20 px-5 py-2.5 text-xs font-bold tracking-wider text-[#f2eee5] uppercase hover:bg-[#c9a15a]/35"
                >
                  {language === 'uk' ? 'Продовжити кампанію' : 'Continue Campaign'}
                </button>
              )}
              {matchOutcome.result === 'defeat' && (
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setMatchOutcome(null);
                  }}
                  className="cursor-pointer rounded-[10px] border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-bold tracking-wider text-[#cfd6df] uppercase hover:bg-white/15"
                >
                  {language === 'uk' ? 'Оглянути карту' : 'View Map'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  setMatchOutcome(null);
                  onBackToMenu();
                }}
                className="cursor-pointer rounded-[10px] bg-[#c9a15a] px-5 py-2.5 text-xs font-bold tracking-wider text-[#0b0f14] uppercase hover:bg-[#e0bb76]"
              >
                {language === 'uk' ? 'Головне меню' : 'Main Menu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
