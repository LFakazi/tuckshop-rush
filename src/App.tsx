import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { BridgingNumberLine } from './components/BridgingNumberLine';
import { DragGhostLayer } from './components/DragGhostLayer';
import { EndOfDayRitualModal } from './components/EndOfDayRitualModal';
import { MorningGazetteModal } from './components/MorningGazetteModal';
import { OrderTicket } from './components/OrderTicket';
import { PerkDraftModal } from './components/PerkDraftModal';
import { RunReportModal } from './components/RunReportModal';
import { ShopCustomizerModal } from './components/ShopCustomizerModal';
import { ShopWorkbench } from './components/ShopWorkbench';
import { StartWindow } from './components/StartWindow';
import { StickerBookModal } from './components/StickerBookModal';
import { TeacherDashboardModal } from './components/TeacherDashboardModal';
import { TopHud } from './components/TopHud';
import { TutorialCoachOverlay } from './components/TutorialCoachOverlay';
import { UnifiedMenuDrawer } from './components/UnifiedMenuDrawer';
import { sound, type MusicMood } from './engine/audioEngine';
import { getCampaignDayEvent } from './engine/campaign';
import { evaluateNewStickers, STICKERS, type StickerDefinition } from './engine/cosmetics';
import { getHandoverDurationMs } from './engine/handover';
import {
  calcDayRentCents,
  createGogoTutorialOrder,
  createSeededRng,
  formatRand,
  generateCustomerOrder,
  getComboMultiplier,
  getShiftDurationSeconds,
  getVisibleDenominations,
  minCoinsNeeded,
} from './engine/mathEngine';
import { pickDraftPerks } from './engine/perks';
import { ShopStageEngine } from './engine/ShopStageEngine';
import { preloadCoreArt } from './engine/sprites/assetLoader';
import {
  advanceTutorialStep,
  canPlaceItemOnTray,
  getTutorialCoachMeta,
  isOrderFullyPacked,
  type TutorialStep,
} from './engine/tutorialEngine';
import {
  EMPTY_SKILL_STATS,
  type AwningStyleId,
  type CounterPetId,
  type CustomerOrder,
  type LearnerProfile,
  type LearnerSettings,
  type PerkDefinition,
  type RegionalThemeId,
  type RunSummaryRecord,
  type SkillStatsMap,
} from './engine/types';
import { usePointerDrag, type DragPayload } from './engine/usePointerDrag';
import { pickGreetingBanter, pickThanksBanter } from './i18n/banter';
import {
  fetchDailyChallenge,
  getTodayIsoDate,
  pushProfileToServer,
  pushRunToServer,
  syncPendingRuns,
} from './storage/apiClient';
import {
  createDefaultProfile,
  getUnsyncedRuns,
  loadProfile,
  saveProfile,
  saveRunLocally,
} from './storage/offlineDb';

type PhaseState =
  | 'title'
  | 'opening'
  | 'gazette'
  | 'playing'
  | 'ritual'
  | 'draft'
  | 'gameover';

export function App() {
  const [profile, setProfile] = useState<LearnerProfile>(() => createDefaultProfile());
  const [phase, setPhase] = useState<PhaseState>('title');
  const [showMenu, setShowMenu] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [stickerToast, setStickerToast] = useState<StickerDefinition | null>(null);
  const [handoverLocked, setHandoverLocked] = useState(false);

  // Run state
  const [isDailyChallenge, setIsDailyChallenge] = useState(false);
  const [dailyDate, setDailyDate] = useState(() => getTodayIsoDate());
  const [day, setDay] = useState(1);
  const [bankCents, setBankCents] = useState(0);
  const [totalRunProfitCents, setTotalRunProfitCents] = useState(0);
  const [dayEarningsCents, setDayEarningsCents] = useState(0);
  const [dayRentCents, setDayRentCents] = useState(5500);
  const [hearts, setHearts] = useState(3);
  const [timeLeftSec, setTimeLeftSec] = useState(75);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [perks, setPerks] = useState<string[]>([]);
  const [draftChoices, setDraftChoices] = useState<PerkDefinition[]>([]);
  const [gameoverReason, setGameoverReason] = useState('');

  // Order, 2-Step Packing, Interactive Tutorial & Guided Retry state
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [nextOrder, setNextOrder] = useState<CustomerOrder | null>(null);
  const [banterLine, setBanterLine] = useState('');
  const [packedItems, setPackedItems] = useState<string[]>([]);
  const [activeWorkbenchTab, setActiveWorkbenchTab] = useState<'shelf' | 'till'>('shelf');
  const [tray, setTray] = useState<number[]>([]);
  const [tutorialStep, setTutorialStep] = useState<TutorialStep | null>(null);
  const [guidedRetryActive, setGuidedRetryActive] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [patience, setPatience] = useState(1);

  // Telemetry & accuracy counters
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [guidedCompletions, setGuidedCompletions] = useState(0);
  const [dayFirstTryCorrect, setDayFirstTryCorrect] = useState(0);
  const [dayGuidedCompletions, setDayGuidedCompletions] = useState(0);
  const [skills, setSkills] = useState<SkillStatsMap>(() => EMPTY_SKILL_STATS());

  // Online/offline status
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  // Mutable refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<ShopStageEngine | null>(null);
  const rngRef = useRef<() => number>(Math.random);
  const orderCounterRef = useRef(0);
  const orderStartTimeRef = useRef(0);
  const transitionTimerRef = useRef<number | null>(null);
  const handoverTimerRef = useRef<number | null>(null);
  const autoSwitchTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const packedItemsRef = useRef<string[]>([]);
  packedItemsRef.current = packedItems;
  const trayRef = useRef<number[]>([]);
  trayRef.current = tray;

  const settings = profile.settings;
  const lang = settings.language;
  const campaignEvent = useMemo(() => getCampaignDayEvent(day), [day]);
  const comboMult = useMemo(() => getComboMultiplier(streak, perks), [streak, perks]);
  const visibleDenoms = useMemo(
    () =>
      tutorialStep !== null
        ? [100, 200, 500, 1000]
        : getVisibleDenominations(settings.grade, day),
    [settings.grade, day, tutorialStep]
  );
  const orderFullyPacked = useMemo(() => isOrderFullyPacked(order, packedItems), [order, packedItems]);

  // Preload painted South African backdrops & wood texture early
  useEffect(() => {
    preloadCoreArt(profile.equipped.theme);
  }, [profile.equipped.theme]);

  // Sync audio mute & music preference + adaptive Marimba mood
  useEffect(() => {
    sound.muted = settings.muted;
    sound.musicEnabled = settings.musicEnabled;

    let mood: MusicMood = 'off';
    if (!settings.muted && settings.musicEnabled) {
      if (phase === 'title' || phase === 'opening' || phase === 'gazette') {
        mood = 'title';
      } else if (phase === 'playing') {
        if (guidedRetryActive || tutorialStep !== null) mood = 'guided';
        else if (comboMult >= 3) mood = 'fever3';
        else if (comboMult >= 2) mood = 'fever2';
        else mood = 'base';
      } else if (phase === 'ritual' || phase === 'draft') {
        mood = 'title';
      }
    }
    sound.setMusicMood(mood, settings.calmMode);
  }, [
    comboMult,
    guidedRetryActive,
    phase,
    settings.calmMode,
    settings.musicEnabled,
    settings.muted,
    tutorialStep,
  ]);

  // Apply Calm Mode attribute to document root
  useEffect(() => {
    document.documentElement.dataset.calm = String(settings.calmMode);
  }, [settings.calmMode]);

  // Load persisted profile & sync any pending offline runs on mount
  useEffect(() => {
    loadProfile().then(loaded => {
      setProfile(loaded);
      sound.muted = loaded.settings.muted;
      sound.musicEnabled = loaded.settings.musicEnabled;
    });
    getUnsyncedRuns().then(r => setPendingSyncCount(r.length));
    syncPendingRuns().then(rem => setPendingSyncCount(rem));

    const handleOnline = () => {
      setIsOnline(true);
      syncPendingRuns().then(rem => setPendingSyncCount(rem));
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      sound.stopSequencer();
    };
  }, []);

  // Mount Canvas 2D ShopStageEngine whenever outside the Start Window
  const isTitleScreen = phase === 'title';
  useEffect(() => {
    if (isTitleScreen || !canvasRef.current) return;
    const engine = new ShopStageEngine(canvasRef.current, phase !== 'opening');
    stageRef.current = engine;
    engine.start();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.stop();
      stageRef.current = null;
    };
    // Intentionally re-mount only when entering/exiting the play theater
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTitleScreen]);

  // Push React state snapshot into decoupled Canvas engine
  useEffect(() => {
    stageRef.current?.sync({
      phase,
      grade: settings.grade,
      mode: settings.mode,
      calmMode: settings.calmMode,
      guidedRetryActive,
      needsPacking: Boolean(order && !orderFullyPacked),
      dayEarningsCents,
      dayRentCents,
      comboMultiplier: comboMult,
      patience,
      order,
      nextOrder,
      banterLine,
      activePerks: perks,
      equipped: profile.equipped,
      weather: phase === 'title' || tutorialStep !== null ? 'sunny' : campaignEvent.weather,
    });
  }, [
    banterLine,
    campaignEvent.weather,
    comboMult,
    dayEarningsCents,
    dayRentCents,
    guidedRetryActive,
    nextOrder,
    order,
    orderFullyPacked,
    patience,
    perks,
    phase,
    profile.equipped,
    settings.calmMode,
    settings.grade,
    settings.mode,
    tutorialStep,
  ]);

  const showStickerBanner = useCallback((stickerId: string) => {
    const def = STICKERS.find(s => s.id === stickerId);
    if (!def) return;
    setStickerToast(def);
    sound.stickerUnlock();
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStickerToast(null), 3400);
  }, []);

  const commitProfileUpdate = useCallback(
    (
      updater: (prev: LearnerProfile) => LearnerProfile,
      stickerCtx?: Parameters<typeof evaluateNewStickers>[0]
    ) => {
      setProfile(prev => {
        let next = updater(prev);
        if (stickerCtx) {
          const newly = evaluateNewStickers({ ...stickerCtx, profile: next });
          if (newly.length > 0) {
            next = {
              ...next,
              unlockedStickers: [...next.unlockedStickers, ...newly],
            };
            showStickerBanner(newly[0]);
          }
        }
        next = { ...next, updatedAt: new Date().toISOString() };
        saveProfile(next);
        pushProfileToServer(next);
        return next;
      });
    },
    [showStickerBanner]
  );

  const updateSettings = useCallback(
    (patch: Partial<LearnerSettings>) => {
      commitProfileUpdate(prev => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commitProfileUpdate]
  );

  // Shop Customizer Unlock / Equip Handlers
  const handleUnlockOrEquipTheme = useCallback(
    (id: RegionalThemeId, priceCents: number) => {
      sound.perk();
      commitProfileUpdate(
        prev => {
          const owned = prev.unlockedThemes.includes(id);
          if (!owned && prev.treasuryCents < priceCents) return prev;
          return {
            ...prev,
            treasuryCents: owned ? prev.treasuryCents : prev.treasuryCents - priceCents,
            unlockedThemes: owned ? prev.unlockedThemes : [...prev.unlockedThemes, id],
            equipped: { ...prev.equipped, theme: id },
          };
        },
        { profile }
      );
    },
    [commitProfileUpdate, profile]
  );

  const handleUnlockOrEquipPet = useCallback(
    (id: CounterPetId, priceCents: number) => {
      sound.perk();
      commitProfileUpdate(
        prev => {
          const owned = prev.unlockedPets.includes(id);
          if (!owned && prev.treasuryCents < priceCents) return prev;
          return {
            ...prev,
            treasuryCents: owned ? prev.treasuryCents : prev.treasuryCents - priceCents,
            unlockedPets: owned ? prev.unlockedPets : [...prev.unlockedPets, id],
            equipped: { ...prev.equipped, pet: id },
          };
        },
        { profile }
      );
    },
    [commitProfileUpdate, profile]
  );

  const handleUnlockOrEquipAwning = useCallback(
    (id: AwningStyleId, priceCents: number) => {
      sound.perk();
      commitProfileUpdate(prev => {
        const owned = prev.unlockedAwnings.includes(id);
        if (!owned && prev.treasuryCents < priceCents) return prev;
        return {
          ...prev,
          treasuryCents: owned ? prev.treasuryCents : prev.treasuryCents - priceCents,
          unlockedAwnings: owned ? prev.unlockedAwnings : [...prev.unlockedAwnings, id],
          equipped: { ...prev.equipped, awning: id },
        };
      });
    },
    [commitProfileUpdate]
  );

  const persistRunOutcome = useCallback(
    async (
      daysCleared: number,
      profitCents: number,
      bestStrk: number,
      ftCorrect: number,
      gCompletions: number,
      skillMap: SkillStatsMap,
      activePerks: string[],
      dailyFlag: boolean,
      dDate: string,
      finalBankCents: number
    ) => {
      const totalServed = ftCorrect + gCompletions;
      const acc = totalServed > 0 ? Math.round((ftCorrect / totalServed) * 100) : 100;

      commitProfileUpdate(prev => {
        const g = prev.settings.grade;
        const mergedSkills: SkillStatsMap = { ...prev.skills };
        (Object.keys(skillMap) as Array<keyof SkillStatsMap>).forEach(k => {
          mergedSkills[k] = {
            attempts: (prev.skills[k]?.attempts || 0) + skillMap[k].attempts,
            firstTryCorrect: (prev.skills[k]?.firstTryCorrect || 0) + skillMap[k].firstTryCorrect,
            guidedCompletions:
              (prev.skills[k]?.guidedCompletions || 0) + skillMap[k].guidedCompletions,
          };
        });
        return {
          ...prev,
          bestDayByGrade: {
            ...prev.bestDayByGrade,
            [g]: Math.max(prev.bestDayByGrade[g] || 0, daysCleared),
          },
          bestBankCentsByGrade: {
            ...prev.bestBankCentsByGrade,
            [g]: Math.max(prev.bestBankCentsByGrade[g] || 0, finalBankCents),
          },
          totalOrdersServed: prev.totalOrdersServed + totalServed,
          skills: mergedSkills,
        };
      });

      const runRecord: RunSummaryRecord = {
        id: `run_${Date.now()}_${Math.floor(Math.random() * 1e5)}`,
        learnerId: profile.learnerId,
        nickname: profile.settings.nickname.trim() || 'Tuckshop Star',
        classCode: profile.settings.classCode.trim() || undefined,
        createdAt: new Date().toISOString(),
        isDailyChallenge: dailyFlag,
        dailyDate: dailyFlag ? dDate : undefined,
        grade: profile.settings.grade,
        mode: profile.settings.mode,
        daysCleared,
        totalProfitCents: profitCents,
        bestStreak: bestStrk,
        firstTryAccuracyPct: acc,
        guidedCompletions: gCompletions,
        ordersCompleted: totalServed,
        perks: activePerks,
        skills: skillMap,
        synced: false,
      };

      await saveRunLocally(runRecord);
      const ok = await pushRunToServer(runRecord);
      if (!ok) {
        const pending = await getUnsyncedRuns();
        setPendingSyncCount(pending.length);
      } else {
        const rem = await syncPendingRuns();
        setPendingSyncCount(rem);
      }
    },
    [commitProfileUpdate, profile.learnerId, profile.settings]
  );

  const clearTimers = useCallback(() => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (handoverTimerRef.current) {
      window.clearTimeout(handoverTimerRef.current);
      handoverTimerRef.current = null;
    }
    if (autoSwitchTimerRef.current) {
      window.clearTimeout(autoSwitchTimerRef.current);
      autoSwitchTimerRef.current = null;
    }
  }, []);

  const queueNextOrders = useCallback(
    (
      gradeVal: LearnerSettings['grade'],
      dayVal: number,
      perksVal: string[],
      promotedOrder?: CustomerOrder | null
    ) => {
      if (autoSwitchTimerRef.current) {
        window.clearTimeout(autoSwitchTimerRef.current);
        autoSwitchTimerRef.current = null;
      }
      const evt = getCampaignDayEvent(dayVal);
      let current: CustomerOrder;
      if (promotedOrder) {
        current = promotedOrder;
      } else {
        orderCounterRef.current += 1;
        current = generateCustomerOrder({
          grade: gradeVal,
          day: dayVal,
          orderNumber: orderCounterRef.current,
          perks: perksVal,
          campaignEvent: evt,
          rand: rngRef.current,
        });
      }

      orderCounterRef.current += 1;
      const upcoming = generateCustomerOrder({
        grade: gradeVal,
        day: dayVal,
        orderNumber: orderCounterRef.current,
        perks: perksVal,
        campaignEvent: evt,
        rand: rngRef.current,
        excludeName: current.puppet.name,
      });

      setOrder(current);
      setNextOrder(upcoming);
      setBanterLine(pickGreetingBanter(lang, current.archetype, current.orderNumber));
      setPackedItems([]);
      setActiveWorkbenchTab('shelf');
      setTray([]);
      setGuidedRetryActive(false);
      setHintUsed(false);
      setHintText(null);
      setPatience(1);
      orderStartTimeRef.current = performance.now();
    },
    [lang]
  );

  const openEndOfDayRitual = useCallback(
    (
      earnedCents: number,
      rentCents: number,
      currentDay: number,
      currentBank: number,
      activePerks: string[]
    ) => {
      clearTimers();
      setHandoverLocked(false);
      sound.shutterRoll(false);
      const surplus = Math.max(0, earnedCents - rentCents);
      const nextBank = currentBank + surplus;
      setBankCents(nextBank);
      setDraftChoices(pickDraftPerks(settings.grade, activePerks, rngRef.current));
      setPhase('ritual');

      commitProfileUpdate(
        prev => {
          const g = prev.settings.grade;
          return {
            ...prev,
            treasuryCents: prev.treasuryCents + surplus,
            campaignWeeksCleared:
              currentDay === 5 ? prev.campaignWeeksCleared + 1 : prev.campaignWeeksCleared,
            bestDayByGrade: {
              ...prev.bestDayByGrade,
              [g]: Math.max(prev.bestDayByGrade[g] || 0, currentDay),
            },
            bestBankCentsByGrade: {
              ...prev.bestBankCentsByGrade,
              [g]: Math.max(prev.bestBankCentsByGrade[g] || 0, nextBank),
            },
          };
        },
        {
          profile,
          dayJustCleared: currentDay,
          calmModeActive: settings.calmMode,
        }
      );
    },
    [clearTimers, commitProfileUpdate, profile, settings.calmMode, settings.grade]
  );

  const endRun = useCallback(
    (reason: string) => {
      clearTimers();
      setHandoverLocked(false);
      setGameoverReason(reason);
      setPhase('gameover');
      persistRunOutcome(
        day,
        totalRunProfitCents,
        bestStreak,
        firstTryCorrect,
        guidedCompletions,
        skills,
        perks,
        isDailyChallenge,
        dailyDate,
        bankCents
      );
    },
    [
      bankCents,
      bestStreak,
      clearTimers,
      dailyDate,
      day,
      firstTryCorrect,
      guidedCompletions,
      isDailyChallenge,
      perks,
      persistRunOutcome,
      skills,
      totalRunProfitCents,
    ]
  );

  const pullShutterAndStartRun = useCallback(
    async (daily: boolean) => {
      sound.unlock();
      clearTimers();
      setHandoverLocked(false);
      setTutorialStep(null);

      let seedStr = `free_${Date.now()}_${Math.random()}`;
      let dDate = getTodayIsoDate();
      if (daily) {
        const info = await fetchDailyChallenge(settings.grade);
        seedStr = info.seed;
        dDate = info.date;
      }

      rngRef.current = createSeededRng(seedStr);
      orderCounterRef.current = 0;

      const initialRent = calcDayRentCents(
        settings.grade,
        1,
        [],
        settings.rushHourModifier
      );
      const initialTime = getShiftDurationSeconds(settings.grade, settings.mode, []);

      setIsDailyChallenge(daily);
      setDailyDate(dDate);
      setDay(1);
      setBankCents(0);
      setTotalRunProfitCents(0);
      setDayEarningsCents(0);
      setDayRentCents(initialRent);
      setHearts(3);
      setTimeLeftSec(initialTime);
      setStreak(0);
      setBestStreak(0);
      setPerks([]);
      setFirstTryCorrect(0);
      setGuidedCompletions(0);
      setDayFirstTryCorrect(0);
      setDayGuidedCompletions(0);
      setSkills(EMPTY_SKILL_STATS());
      setOrder(null);
      setNextOrder(null);
      setPackedItems([]);
      setTray([]);
      setActiveWorkbenchTab('shelf');

      setPhase('opening');
      sound.shutterRoll(true);

      const delayMs = settings.calmMode ? 220 : 620;
      transitionTimerRef.current = window.setTimeout(() => {
        setPhase('gazette');
      }, delayMs);
    },
    [clearTimers, settings.calmMode, settings.grade, settings.mode, settings.rushHourModifier]
  );

  /**
   * Launches the dedicated 5-beat Animated Coached Tutorial with Gogo Nomsa.
   */
  const startInteractiveTutorial = useCallback(() => {
    sound.unlock();
    clearTimers();
    setHandoverLocked(false);
    setShowMenu(false);
    setIsDailyChallenge(false);
    setDay(1);
    setDayEarningsCents(0);
    setDayRentCents(5500);
    setStreak(0);
    setPerks([]);
    setGuidedRetryActive(false);
    setHintUsed(false);
    setHintText(null);
    setPatience(1);
    setPackedItems([]);
    setTray([]);
    setActiveWorkbenchTab('shelf');
    setOrder(createGogoTutorialOrder());
    setNextOrder(null);
    setBanterLine('Sawubona! 1 warm Vetkoek please — here is R10!');
    setTutorialStep('meet_customer');
    orderStartTimeRef.current = performance.now();
    sound.schoolBell();
    setPhase('playing');
  }, [clearTimers]);

  const handleTutorialNextCta = useCallback(() => {
    if (!tutorialStep) return;
    if (tutorialStep === 'complete') {
      commitProfileUpdate(prev => ({ ...prev, tutorialCompleted: true }));
      setTutorialStep(null);
      pullShutterAndStartRun(false);
      return;
    }
    const next = advanceTutorialStep(tutorialStep, { type: 'CTA_NEXT' });
    setTutorialStep(next);
    const meta = getTutorialCoachMeta(next, trayRef.current.reduce((a, b) => a + b, 0));
    if (meta.requiredTab) {
      setActiveWorkbenchTab(meta.requiredTab);
    }
  }, [commitProfileUpdate, pullShutterAndStartRun, tutorialStep]);

  const handleSkipTutorial = useCallback(() => {
    commitProfileUpdate(prev => ({ ...prev, tutorialCompleted: true }));
    setTutorialStep(null);
    pullShutterAndStartRun(false);
  }, [commitProfileUpdate, pullShutterAndStartRun]);

  const handleReturnToStart = useCallback(() => {
    clearTimers();
    setHandoverLocked(false);
    setTutorialStep(null);
    setOrder(null);
    setNextOrder(null);
    setPackedItems([]);
    setTray([]);
    setActiveWorkbenchTab('shelf');
    setGuidedRetryActive(false);
    setHintText(null);
    sound.shutterRoll(false);
    setPhase('title');
  }, [clearTimers]);

  const handleRingMorningBell = useCallback(() => {
    sound.unlock();
    sound.schoolBell();
    setPhase('playing');
    queueNextOrders(settings.grade, day, perks, null);
  }, [day, perks, queueNextOrders, settings.grade]);

  const handleSelectPerk = useCallback(
    (perkId: string) => {
      const nextPerks = perks.includes(perkId) ? perks : [...perks, perkId];
      const nextDay = day + 1;
      const nextRent = calcDayRentCents(
        settings.grade,
        nextDay,
        nextPerks,
        settings.rushHourModifier
      );
      const nextTime = getShiftDurationSeconds(settings.grade, settings.mode, nextPerks);

      if (perkId === 'second_wind') {
        setHearts(h => Math.min(3, h + 1));
      }

      sound.perk();
      sound.shutterRoll(true);
      setPerks(nextPerks);
      setDay(nextDay);
      setDayEarningsCents(0);
      setDayRentCents(nextRent);
      setTimeLeftSec(nextTime);
      setDayFirstTryCorrect(0);
      setDayGuidedCompletions(0);
      setOrder(null);
      setPackedItems([]);
      setTray([]);
      setActiveWorkbenchTab('shelf');
      setPhase('gazette');
    },
    [day, perks, settings.grade, settings.mode, settings.rushHourModifier]
  );

  // Rush shift timer & customer patience loop (paused cleanly during Guided Retry, Handover, Menu & Tutorial)
  useEffect(() => {
    if (phase !== 'playing' || !order || order.isTutorial || tutorialStep !== null) return;

    const interval = window.setInterval(() => {
      if (
        guidedRetryActive ||
        handoverLocked ||
        showMenu ||
        showTeacher ||
        showCustomizer ||
        showStickers
      ) {
        return;
      }

      const dt = 0.1;
      if (settings.mode === 'rush') {
        setTimeLeftSec(prev => {
          const next = Math.max(0, prev - dt);
          if (next <= 0) {
            if (dayEarningsCents >= dayRentCents) {
              openEndOfDayRitual(dayEarningsCents, dayRentCents, day, bankCents, perks);
            } else {
              endRun(
                `Earned ${formatRand(dayEarningsCents)}, needed ${formatRand(dayRentCents)} for ${campaignEvent.weekdayName} rent.`
              );
            }
          }
          return next;
        });

        // Gentler base drain while packing so 2-step serving feels brisk without math anxiety
        const baseDrain =
          settings.grade === 'foundation'
            ? 0.028
            : settings.grade === 'intermediate'
              ? 0.036
              : 0.042;
        const awningScale = perks.includes('patient_queue') ? 0.75 : 1;
        const drain = dt * baseDrain * order.patienceDrainMultiplier * awningScale;

        setPatience(prev => {
          const next = prev - drain;
          if (next <= 0) {
            const protectWalkout = settings.grade === 'foundation' && day <= 2;
            if (protectWalkout) return 0.12;

            sound.walkout();
            stageRef.current?.triggerWalkout();
            setStreak(0);
            setHearts(h => {
              const nh = h - 1;
              if (nh <= 0) {
                endRun('Customers ran out of patience!');
              } else {
                queueNextOrders(settings.grade, day, perks, nextOrder);
              }
              return nh;
            });
            return 1;
          }
          return next;
        });
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    bankCents,
    campaignEvent.weekdayName,
    day,
    dayEarningsCents,
    dayRentCents,
    endRun,
    guidedRetryActive,
    handoverLocked,
    nextOrder,
    openEndOfDayRitual,
    order,
    perks,
    phase,
    queueNextOrders,
    settings.grade,
    settings.mode,
    showCustomizer,
    showMenu,
    showStickers,
    showTeacher,
    tutorialStep,
  ]);

  // Step 1: Place a snack from the Tuckshop Shelf onto the Counter Serving Tray
  const handleServeSnack = useCallback(
    (itemId: string, dropClientPos?: { x: number; y: number }) => {
      if (phase !== 'playing' || !order || handoverLocked) return;
      sound.unlock();
      const check = canPlaceItemOnTray(order, packedItemsRef.current, itemId);
      if (!check.ok) {
        sound.undo();
        const msg =
          check.reason === 'already_full'
            ? 'Already packed enough of those!'
            : 'Check the customer’s order!';
        stageRef.current?.rejectWrongSnack(itemId, msg, dropClientPos);
        return;
      }

      const nextPacked = [...packedItemsRef.current, itemId];
      setPackedItems(nextPacked);
      sound.coin(500);
      if (!settings.calmMode && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
      stageRef.current?.placeSnackOnTray(itemId, dropClientPos);

      const nowFull = isOrderFullyPacked(order, nextPacked);
      if (tutorialStep !== null) {
        const nextStep = advanceTutorialStep(tutorialStep, {
          type: 'SNACK_PACKED',
          isFullyPacked: nowFull,
        });
        setTutorialStep(nextStep);
        if (nowFull) {
          setActiveWorkbenchTab('till');
        }
      } else if (nowFull) {
        if (autoSwitchTimerRef.current) window.clearTimeout(autoSwitchTimerRef.current);
        autoSwitchTimerRef.current = window.setTimeout(() => {
          setActiveWorkbenchTab('till');
          autoSwitchTimerRef.current = null;
        }, settings.calmMode ? 120 : 280);
      }
    },
    [handoverLocked, order, phase, settings.calmMode, tutorialStep]
  );

  // Step 2: Move a coin or Big 5 banknote from the Wooden Cash Till onto the Counter Change Mat
  const handleAddDenom = useCallback(
    (cents: number, dropClientPos?: { x: number; y: number }) => {
      if (phase !== 'playing' || !order || handoverLocked) return;
      sound.unlock();
      if (trayRef.current.length >= 20) return;

      const nextTray = [...trayRef.current, cents];
      setTray(nextTray);
      sound.coin(cents);
      if (!settings.calmMode && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(8);
      }
      stageRef.current?.tossCurrency(cents, dropClientPos);

      if (tutorialStep !== null) {
        const nextSum = nextTray.reduce((a, b) => a + b, 0);
        setTutorialStep(prev =>
          prev
            ? advanceTutorialStep(prev, {
                type: 'CHANGE_UPDATED',
                traySumCents: nextSum,
                expectedChangeCents: order.expectedChangeCents,
              })
            : null
        );
      }
    },
    [handoverLocked, order, phase, settings.calmMode, tutorialStep]
  );

  const handleRemoveAt = useCallback(
    (index: number) => {
      if (phase !== 'playing' || handoverLocked) return;
      const nextTray = trayRef.current.filter((_, i) => i !== index);
      setTray(nextTray);
      sound.undo();
      stageRef.current?.removeCurrencyAt(index);

      if (tutorialStep !== null && order) {
        const nextSum = nextTray.reduce((a, b) => a + b, 0);
        setTutorialStep(prev =>
          prev
            ? advanceTutorialStep(prev, {
                type: 'CHANGE_UPDATED',
                traySumCents: nextSum,
                expectedChangeCents: order.expectedChangeCents,
              })
            : null
        );
      }
    },
    [handoverLocked, order, phase, tutorialStep]
  );

  const handleUndo = useCallback(() => {
    if (phase !== 'playing' || handoverLocked || trayRef.current.length === 0) return;
    handleRemoveAt(trayRef.current.length - 1);
  }, [handleRemoveAt, handoverLocked, phase]);

  const handleClear = useCallback(() => {
    if (phase !== 'playing' || handoverLocked) return;
    setTray([]);
    sound.undo();
    stageRef.current?.clearCurrencyTray();
    if (tutorialStep !== null && order) {
      setTutorialStep(prev =>
        prev
          ? advanceTutorialStep(prev, {
              type: 'CHANGE_UPDATED',
              traySumCents: 0,
              expectedChangeCents: order.expectedChangeCents,
            })
          : null
      );
    }
  }, [handoverLocked, order, phase, tutorialStep]);

  // Unified Drag-First + Tap-Friendly Pointer Drag Engine
  const handleDragTap = useCallback(
    (payload: DragPayload) => {
      if (payload.kind === 'snack') {
        handleServeSnack(payload.itemId);
      } else {
        handleAddDenom(payload.denomCents);
      }
    },
    [handleAddDenom, handleServeSnack]
  );

  const handleDragDrop = useCallback(
    (payload: DragPayload, clientPos: { x: number; y: number }) => {
      if (payload.kind === 'snack') {
        handleServeSnack(payload.itemId, clientPos);
      } else {
        handleAddDenom(payload.denomCents, clientPos);
      }
    },
    [handleAddDenom, handleServeSnack]
  );

  const handleHoverZoneChange = useCallback(
    (zone: 'none' | 'tray' | 'mat', hovering: boolean) => {
      stageRef.current?.setDragHighlight(zone, hovering);
    },
    []
  );

  const { activeDrag, startPointer } = usePointerDrag({
    stageRef: canvasRef,
    disabled: phase !== 'playing' || handoverLocked,
    onTap: handleDragTap,
    onDrop: handleDragDrop,
    onHoverZoneChange: handleHoverZoneChange,
  });

  // Allow tapping directly on placed snacks or coins on the counter canvas to return them
  const handleStageCanvasTap = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (phase !== 'playing' || handoverLocked || activeDrag) return;
      const hit = stageRef.current?.hitTestCounterToken(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.kind === 'currency') {
        handleRemoveAt(hit.index);
      } else if (hit.kind === 'snack') {
        setPackedItems(prev => prev.filter((_, i) => i !== hit.index));
        stageRef.current?.removeSnackAt(hit.index);
        sound.undo();
      }
    },
    [activeDrag, handleRemoveAt, handoverLocked, phase]
  );

  const handleHint = useCallback(() => {
    if (phase !== 'playing' || !order || handoverLocked) return;
    setHintUsed(true);
    let msg = `Order Total = ${formatRand(order.finalTotalCents)}. `;
    if (order.algebra) {
      msg = `${order.algebra.equation} → ${order.algebra.step1} → ${order.algebra.solution}. `;
    } else if (order.discountPct > 0) {
      msg = `${formatRand(order.rawTotalCents)} − ${order.discountPct}% = ${formatRand(
        order.finalTotalCents
      )}. `;
    }
    msg += `Count up from ${formatRand(order.finalTotalCents)} to ${formatRand(order.paidCents)}!`;
    setHintText(msg);
    sound.coin(200);
  }, [handoverLocked, order, phase]);

  const handleGiveChange = useCallback(() => {
    if (phase !== 'playing' || !order || handoverLocked) return;
    sound.unlock();

    // Enforce Step 1 gently with zero penalty if snacks aren't all on the counter tray yet
    if (!isOrderFullyPacked(order, packedItemsRef.current)) {
      sound.undo();
      setActiveWorkbenchTab('shelf');
      stageRef.current?.rejectWrongSnack(
        order.lines[0]?.item.id || 'vetkoek',
        'Pack snacks onto tray first!'
      );
      return;
    }

    const givenCents = tray.reduce((a, b) => a + b, 0);

    if (givenCents === order.expectedChangeCents) {
      const wasGuided = guidedRetryActive;
      const elapsedSec = (performance.now() - orderStartTimeRef.current) / 1000;
      const usedFewestCoins =
        tray.length === minCoinsNeeded(order.expectedChangeCents, visibleDenoms);

      // Record skill mastery telemetry (only for real shift orders, not tutorial practice)
      if (!order.isTutorial) {
        setSkills(prev => {
          const cur = prev[order.category];
          return {
            ...prev,
            [order.category]: {
              attempts: cur.attempts + 1,
              firstTryCorrect: cur.firstTryCorrect + (wasGuided ? 0 : 1),
              guidedCompletions: cur.guidedCompletions + (wasGuided ? 1 : 0),
            },
          };
        });
      }

      // Base profit + Campaign Day event twists + Perks
      let baseProfit = Math.max(800, Math.round((order.finalTotalCents * 0.55) / 100) * 100);
      baseProfit = Math.round((baseProfit * order.profitMultiplier) / 100) * 100;

      const foodCount = order.lines.filter(l => l.item.food).reduce((s, l) => s + l.qty, 0);
      const hasDrinks = order.lines.some(l => !l.item.food);

      if (perks.includes('hot_oven')) {
        baseProfit += foodCount * 400;
      }
      if (campaignEvent.foodTipBonusCents > 0 && foodCount > 0) {
        baseProfit += foodCount * campaignEvent.foodTipBonusCents;
      }
      if (perks.includes('extra_coins')) {
        baseProfit += 400;
      }

      let tipCents = 0;
      const bonusTags: string[] = [];
      let nextStreak = streak;
      let fastServe = false;

      if (!wasGuided) {
        nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak(b => Math.max(b, nextStreak));
        if (!order.isTutorial) {
          setFirstTryCorrect(c => c + 1);
          setDayFirstTryCorrect(c => c + 1);
        }

        const nextMult = getComboMultiplier(nextStreak, perks);
        const speedFactor = settings.mode === 'cozy' && elapsedSec > 24 ? 0.7 : 1;
        const drinkBoost = hasDrinks ? campaignEvent.drinkTipMultiplier : 1;
        tipCents =
          Math.round((300 * nextMult * order.tipMultiplier * speedFactor * drinkBoost) / 50) * 50;

        if (!settings.showSumHelper && !order.isTutorial) {
          const mentalBonus = perks.includes('mental_master') ? 800 : 300;
          tipCents += mentalBonus;
          bonusTags.push(`Mental +${formatRand(mentalBonus)}`);
        }
        if (perks.includes('turbo_bell') && elapsedSec < 10) {
          fastServe = true;
          tipCents += 600;
          if (settings.mode === 'rush') {
            setTimeLeftSec(tSec => Math.min(105, tSec + 2));
            bonusTags.push('Turbo +2s');
          } else {
            bonusTags.push('Fast +R6');
          }
        }
        if (perks.includes('magnet_till') && usedFewestCoins) {
          tipCents += 1000;
          bonusTags.push('Fewest Coins +R10');
        }
      } else {
        setGuidedCompletions(c => c + 1);
        setDayGuidedCompletions(c => c + 1);
        bonusTags.push('Guided Mastery ✓');
      }

      let totalGainCents = baseProfit + tipCents;
      if (!wasGuided && order.isDoubleDiscount && order.discountPct > 0) {
        totalGainCents = Math.round((totalGainCents * 2.5) / 100) * 100;
        bonusTags.push('Sale 2.5×');
      }
      if (!wasGuided && settings.rushHourModifier && settings.grade === 'senior') {
        totalGainCents = Math.round((totalGainCents * 1.5) / 100) * 100;
      }

      const nextDayEarnings = order.isTutorial ? dayEarningsCents : dayEarningsCents + totalGainCents;
      if (!order.isTutorial) {
        setDayEarningsCents(nextDayEarnings);
        setTotalRunProfitCents(p => p + totalGainCents);
      }

      if (wasGuided) {
        sound.guidedComplete();
      } else {
        sound.kaching(nextStreak);
      }

      const labelTag = bonusTags.length ? ` (${bonusTags[0]})` : '';
      const thanksText = order.isTutorial
        ? 'Wonderful! You’re a natural!'
        : pickThanksBanter(lang, wasGuided, order.orderNumber);
      if (!settings.calmMode && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([12, 24, 18]);
      }
      stageRef.current?.triggerCelebration(
        order.isTutorial ? '✓ Exact R4!' : `+${formatRand(totalGainCents)}${labelTag}`,
        wasGuided,
        thanksText,
        fastServe
      );

      commitProfileUpdate(
        prev => ({
          ...prev,
          tutorialCompleted: prev.tutorialCompleted || Boolean(order.isTutorial),
          totalOrdersServed: prev.totalOrdersServed + (order.isTutorial ? 0 : 1),
          totalGuidedWins: prev.totalGuidedWins + (wasGuided ? 1 : 0),
          totalFewestCoinWins:
            prev.totalFewestCoinWins + (!wasGuided && !order.isTutorial && usedFewestCoins ? 1 : 0),
        }),
        {
          profile,
          justServedOrder: !order.isTutorial,
          justCompletedTutorial: Boolean(order.isTutorial),
          justUsedMentalMode: !wasGuided && !order.isTutorial && !settings.showSumHelper,
          currentStreak: nextStreak,
        }
      );

      setHandoverLocked(true);
      setTray([]);
      setPackedItems([]);
      setGuidedRetryActive(false);
      setHintText(null);
      const handoverMs = getHandoverDurationMs(settings.calmMode);
      if (handoverTimerRef.current) window.clearTimeout(handoverTimerRef.current);
      handoverTimerRef.current = window.setTimeout(() => {
        handoverTimerRef.current = null;
        setHandoverLocked(false);
        if (order.isTutorial && tutorialStep !== null) {
          setTutorialStep(prev =>
            prev ? advanceTutorialStep(prev, { type: 'ORDER_HANDED_OVER' }) : 'complete'
          );
          return;
        }
        if (settings.mode === 'cozy' && nextDayEarnings >= dayRentCents) {
          openEndOfDayRitual(nextDayEarnings, dayRentCents, day, bankCents, perks);
        } else {
          queueNextOrders(settings.grade, day, perks, nextOrder);
        }
      }, handoverMs);
    } else {
      // ZERO-SHAME GUIDED RETRY EVERYWHERE
      setStreak(0);
      sound.guidedNudge();
      stageRef.current?.triggerGuidedNudge(givenCents);

      if (!guidedRetryActive) {
        setGuidedRetryActive(true);
        setTray([]);
        stageRef.current?.clearCurrencyTray();
      }
    }
  }, [
    bankCents,
    campaignEvent.drinkTipMultiplier,
    campaignEvent.foodTipBonusCents,
    commitProfileUpdate,
    day,
    dayEarningsCents,
    dayRentCents,
    guidedRetryActive,
    handoverLocked,
    lang,
    nextOrder,
    openEndOfDayRitual,
    order,
    perks,
    phase,
    profile,
    queueNextOrders,
    settings.calmMode,
    settings.grade,
    settings.mode,
    settings.rushHourModifier,
    settings.showSumHelper,
    streak,
    tray,
    tutorialStep,
    visibleDenoms,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        phase !== 'playing' ||
        showMenu ||
        showTeacher ||
        showCustomizer ||
        showStickers
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      const keyToDenom: Record<string, number> = {
        '0': 50,
        '1': 100,
        '2': 200,
        '3': 500,
        '4': 1000,
        '5': 2000,
        '6': 5000,
        '7': 10000,
        '8': 20000,
      };

      if (keyToDenom[e.key] && visibleDenoms.includes(keyToDenom[e.key])) {
        e.preventDefault();
        setActiveWorkbenchTab('till');
        handleAddDenom(keyToDenom[e.key]);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleGiveChange();
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleHint();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleAddDenom,
    handleClear,
    handleGiveChange,
    handleHint,
    handleUndo,
    phase,
    showCustomizer,
    showMenu,
    showStickers,
    showTeacher,
    visibleDenoms,
  ]);

  const getDropZoneRect = useCallback((zone: 'tray' | 'mat') => {
    return stageRef.current?.getDropZoneClientRect(zone) ?? null;
  }, []);

  const speakText = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore speech synthesis errors on muted/restricted devices
    }
  }, []);

  const goalPct = Math.min(100, Math.round((dayEarningsCents / Math.max(1, dayRentCents)) * 100));
  const traySumCents = tray.reduce((a, b) => a + b, 0);
  const autoShowTotal = Boolean(
    order &&
      ((order.lines.length === 1 && order.lines[0].qty === 1 && order.discountPct === 0 && !order.algebra) ||
        perks.includes('auto_calc') ||
        hintUsed ||
        guidedRetryActive)
  );
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const dayTotalServed = dayFirstTryCorrect + dayGuidedCompletions;
  const dayAccPct =
    dayTotalServed > 0 ? Math.round((dayFirstTryCorrect / dayTotalServed) * 100) : 100;
  const runTotalServed = firstTryCorrect + guidedCompletions;
  const runAccPct =
    runTotalServed > 0 ? Math.round((firstTryCorrect / runTotalServed) * 100) : 100;

  // Tutorial spotlight targets
  const tutorialHighlightSnackId =
    tutorialStep === 'drag_item' ? 'vetkoek' : null;
  const tutorialHighlightDenom =
    tutorialStep === 'drag_change'
      ? traySumCents < 400
        ? 400 - traySumCents >= 200
          ? 200
          : 100
        : null
      : null;
  const tutorialHighlightGive = tutorialStep === 'hand_over';

  return (
    <>
      <div className="awning-bar" />
      <div className="app-shell">
        <TopHud
          grade={settings.grade}
          mode={settings.mode}
          day={day}
          weekdayName={campaignEvent.weekdayName}
          isTitleScreen={isTitleScreen}
          isTutorialActive={tutorialStep !== null}
          dayEarningsCents={dayEarningsCents}
          dayRentCents={dayRentCents}
          treasuryCents={profile.treasuryCents}
          comboMult={comboMult}
          hearts={hearts}
          maxHearts={3}
          timeLeftSec={timeLeftSec}
          isDailyChallenge={isDailyChallenge}
          calmMode={settings.calmMode}
          lang={lang}
          isOnline={isOnline}
          pendingSyncCount={pendingSyncCount}
          activePerkCount={perks.length}
          onOpenMenu={() => setShowMenu(true)}
        />

        {isTitleScreen ? (
          <StartWindow
            profile={profile}
            settings={settings}
            onUpdateSettings={updateSettings}
            onStartGame={() => pullShutterAndStartRun(false)}
            onStartTutorial={startInteractiveTutorial}
          />
        ) : (
          <main className="play-theater">
            {/* Upper Zone: Painted Illustrated Tuckshop Stage + Order Strip */}
            <div className="stage-col-primary">
              <section className="card stage-frame" aria-label="Animated Tuckshop Counter">
                <div className="canvas-wrap">
                  <canvas
                    ref={canvasRef}
                    data-testid="stage-canvas"
                    onPointerUp={handleStageCanvasTap}
                  />

                  {/* Non-Reflowing Floating Hint Pill */}
                  {hintText && !guidedRetryActive && tutorialStep === null && (
                    <div className="floating-hint-pill tabular-nums" role="status">
                      <span>💡 {hintText}</span>
                      <button
                        type="button"
                        className="hint-dismiss-btn"
                        onClick={() => setHintText(null)}
                        aria-label="Dismiss hint"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Active Animated Tutorial Coach Overlay */}
                  {tutorialStep !== null && (
                    <TutorialCoachOverlay
                      step={tutorialStep}
                      traySumCents={traySumCents}
                      calmMode={settings.calmMode}
                      canSpeak={canSpeak}
                      getDropZoneRect={getDropZoneRect}
                      onNext={handleTutorialNextCta}
                      onSkip={handleSkipTutorial}
                      onSpeak={speakText}
                    />
                  )}
                </div>

                {/* Integrated 6px Sill Progress Bar */}
                <div className="sill-goal-bar" title={`Daily Goal: ${goalPct}%`}>
                  <div className="sill-goal-fill" style={{ width: `${goalPct}%` }} />
                </div>
              </section>

              {order && (
                <OrderTicket
                  order={order}
                  nextOrder={nextOrder}
                  packedItems={packedItems}
                  grade={tutorialStep !== null ? 'foundation' : settings.grade}
                  lang={lang}
                  autoShowTotal={autoShowTotal}
                  canSpeak={canSpeak}
                  onHint={handleHint}
                  onSpeak={() => sound.speakOrder(order, lang)}
                />
              )}

              {/* Zero-Shame Guided Retry Bridging Number Line (overlays Order Strip, zero reflow) */}
              {guidedRetryActive && order && (
                <BridgingNumberLine
                  order={order}
                  currentTrayCents={traySumCents}
                  lang={lang}
                />
              )}
            </div>

            {/* Bottom Zone: 2-Step Draggable Tuckshop Shelf + Wooden Cash Till */}
            <ShopWorkbench
              order={order}
              grade={tutorialStep !== null ? 'foundation' : settings.grade}
              lang={lang}
              activeTab={activeWorkbenchTab}
              onChangeTab={setActiveWorkbenchTab}
              packedItems={packedItems}
              visibleDenoms={visibleDenoms}
              tray={tray}
              showSumHelper={tutorialStep !== null ? true : settings.showSumHelper}
              guidedActive={guidedRetryActive}
              disabled={phase !== 'playing' || handoverLocked || tutorialStep === 'complete'}
              calmMode={settings.calmMode}
              tutorialHighlightSnackId={tutorialHighlightSnackId}
              tutorialHighlightDenom={tutorialHighlightDenom}
              tutorialHighlightGive={tutorialHighlightGive}
              onStartDrag={startPointer}
              onQuickTapSnack={itemId => handleServeSnack(itemId)}
              onAddDenom={cents => handleAddDenom(cents)}
              onRemoveAt={handleRemoveAt}
              onUndo={handleUndo}
              onClear={handleClear}
              onGive={handleGiveChange}
            />
          </main>
        )}
      </div>

      {/* Floating GPU-Accelerated Drag Ghost Sprite Layer */}
      <DragGhostLayer activeDrag={activeDrag} />

      {/* Unified ☰ Game Menu Drawer (Collapsed Mobile Navigation & Settings) */}
      {showMenu && (
        <UnifiedMenuDrawer
          isTitleScreen={isTitleScreen}
          profile={profile}
          settings={settings}
          dailyDate={dailyDate}
          isOnline={isOnline}
          pendingSyncCount={pendingSyncCount}
          activePerks={perks}
          onUpdateSettings={updateSettings}
          onToggleSum={() => updateSettings({ showSumHelper: !settings.showSumHelper })}
          onToggleCalm={() => updateSettings({ calmMode: !settings.calmMode })}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onToggleMusic={() => {
            sound.unlock();
            updateSettings({ musicEnabled: !settings.musicEnabled });
          }}
          onChangeLang={language => updateSettings({ language })}
          onStartTutorial={startInteractiveTutorial}
          onStartDaily={() => pullShutterAndStartRun(true)}
          onOpenCustomizer={() => setShowCustomizer(true)}
          onOpenStickers={() => setShowStickers(true)}
          onOpenTeacher={() => setShowTeacher(true)}
          onOpenTitle={handleReturnToStart}
          onClose={() => setShowMenu(false)}
        />
      )}

      {/* Campaign Modals & Rituals */}
      {phase === 'gazette' && (
        <MorningGazetteModal
          event={campaignEvent}
          dayRentCents={dayRentCents}
          mode={settings.mode}
          isDailyChallenge={isDailyChallenge}
          showTutorialHint={false}
          onBeginShift={handleRingMorningBell}
        />
      )}

      {phase === 'ritual' && (
        <EndOfDayRitualModal
          event={campaignEvent}
          dayEarningsCents={dayEarningsCents}
          dayRentCents={dayRentCents}
          treasuryAfterCents={profile.treasuryCents}
          firstTryAccuracyPct={dayAccPct}
          calmMode={settings.calmMode}
          onContinueToPerks={() => setPhase('draft')}
        />
      )}

      {phase === 'draft' && (
        <PerkDraftModal
          day={day}
          dayEarningsCents={dayEarningsCents}
          dayRentCents={dayRentCents}
          bankCents={bankCents}
          firstTryAccuracyPct={dayAccPct}
          choices={draftChoices}
          lang={lang}
          onSelectPerk={handleSelectPerk}
        />
      )}

      {phase === 'gameover' && (
        <RunReportModal
          reason={gameoverReason}
          dayReached={day}
          totalProfitCents={totalRunProfitCents}
          bestStreak={bestStreak}
          firstTryAccuracyPct={runAccPct}
          guidedCompletions={guidedCompletions}
          skills={skills}
          lang={lang}
          onChangeSetup={handleReturnToStart}
          onRetry={() => pullShutterAndStartRun(isDailyChallenge)}
        />
      )}

      {showCustomizer && (
        <ShopCustomizerModal
          profile={profile}
          onUnlockOrEquipTheme={handleUnlockOrEquipTheme}
          onUnlockOrEquipPet={handleUnlockOrEquipPet}
          onUnlockOrEquipAwning={handleUnlockOrEquipAwning}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {showStickers && (
        <StickerBookModal
          unlockedStickers={profile.unlockedStickers}
          onClose={() => setShowStickers(false)}
        />
      )}

      {showTeacher && (
        <TeacherDashboardModal
          currentClassCode={settings.classCode}
          currentGrade={settings.grade}
          dailyDate={dailyDate}
          onAssignClassCode={code => updateSettings({ classCode: code })}
          onClose={() => setShowTeacher(false)}
        />
      )}

      {/* Celebratory Sticker Unlock Toast */}
      {stickerToast && (
        <div className="sticker-toast" role="status" aria-live="polite">
          <span className="sticker-toast-icon">{stickerToast.icon}</span>
          <div>
            <div className="sticker-toast-kicker">STICKER UNLOCKED!</div>
            <div className="font-display sticker-toast-title">{stickerToast.title}</div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
