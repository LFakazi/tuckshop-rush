import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BridgingNumberLine } from './components/BridgingNumberLine';
import { CurrencyTill } from './components/CurrencyTill';
import { EndOfDayRitualModal } from './components/EndOfDayRitualModal';
import { MorningGazetteModal } from './components/MorningGazetteModal';
import { OrderTicket } from './components/OrderTicket';
import { PerkDraftModal } from './components/PerkDraftModal';
import { RunReportModal } from './components/RunReportModal';
import { SettingsSheet } from './components/SettingsSheet';
import { ShopCustomizerModal } from './components/ShopCustomizerModal';
import { StickerBookModal } from './components/StickerBookModal';
import { TeacherDashboardModal } from './components/TeacherDashboardModal';
import { TitleWorldOverlay } from './components/TitleWorldOverlay';
import { TopHud } from './components/TopHud';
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
  const [showSettings, setShowSettings] = useState(false);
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
  const [timeLeftSec, setTimeLeftSec] = useState(60);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [perks, setPerks] = useState<string[]>([]);
  const [draftChoices, setDraftChoices] = useState<PerkDefinition[]>([]);
  const [gameoverReason, setGameoverReason] = useState('');

  // Order & Guided Retry state
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [nextOrder, setNextOrder] = useState<CustomerOrder | null>(null);
  const [banterLine, setBanterLine] = useState('');
  const [tray, setTray] = useState<number[]>([]);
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
  const toastTimerRef = useRef<number | null>(null);

  const settings = profile.settings;
  const lang = settings.language;
  const campaignEvent = useMemo(() => getCampaignDayEvent(day), [day]);
  const comboMult = useMemo(() => getComboMultiplier(streak, perks), [streak, perks]);
  const visibleDenoms = useMemo(
    () => getVisibleDenominations(settings.grade, day),
    [settings.grade, day]
  );

  // Sync audio mute & music preference + adaptive Marimba mood
  useEffect(() => {
    sound.muted = settings.muted;
    sound.musicEnabled = settings.musicEnabled;

    let mood: MusicMood = 'off';
    if (!settings.muted && settings.musicEnabled) {
      if (phase === 'title' || phase === 'opening' || phase === 'gazette') {
        mood = 'title';
      } else if (phase === 'playing') {
        if (guidedRetryActive) mood = 'guided';
        else if (comboMult >= 3) mood = 'fever3';
        else if (comboMult >= 2) mood = 'fever2';
        else mood = 'base';
      } else if (phase === 'ritual' || phase === 'draft') {
        mood = 'title';
      }
    }
    sound.setMusicMood(mood, settings.calmMode);
  }, [comboMult, guidedRetryActive, phase, settings.calmMode, settings.musicEnabled, settings.muted]);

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

  // Mount & re-bind Canvas 2D ShopStageEngine cleanly across Title Hero <-> Shift transitions
  const isTitleHero = phase === 'title' || phase === 'opening';
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new ShopStageEngine(canvasRef.current, !isTitleHero);
    stageRef.current = engine;
    engine.start();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.stop();
      stageRef.current = null;
    };
  }, [isTitleHero]);

  // Push React state snapshot into decoupled Canvas engine
  useEffect(() => {
    stageRef.current?.sync({
      phase,
      grade: settings.grade,
      mode: settings.mode,
      calmMode: settings.calmMode,
      guidedRetryActive,
      dayEarningsCents,
      dayRentCents,
      comboMultiplier: comboMult,
      patience,
      order,
      nextOrder,
      banterLine,
      activePerks: perks,
      equipped: profile.equipped,
      weather: phase === 'title' ? 'sunny' : campaignEvent.weather,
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
    patience,
    perks,
    phase,
    profile.equipped,
    settings.calmMode,
    settings.grade,
    settings.mode,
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
    (updater: (prev: LearnerProfile) => LearnerProfile, stickerCtx?: Parameters<typeof evaluateNewStickers>[0]) => {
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

  const queueNextOrders = useCallback(
    (
      gradeVal: LearnerSettings['grade'],
      dayVal: number,
      perksVal: string[],
      promotedOrder?: CustomerOrder | null,
      startWithTutorial = false
    ) => {
      const evt = getCampaignDayEvent(dayVal);
      let current: CustomerOrder;
      if (startWithTutorial) {
        current = createGogoTutorialOrder();
      } else if (promotedOrder) {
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
      setBanterLine(
        current.isTutorial
          ? 'Sawubona! 1 Vetkoek is R6. Here’s R10 — tap my R4 change!'
          : pickGreetingBanter(lang, current.archetype, current.orderNumber)
      );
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
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      if (handoverTimerRef.current) {
        window.clearTimeout(handoverTimerRef.current);
        handoverTimerRef.current = null;
      }
      setHandoverLocked(false);
      sound.shutterRoll(false);
      const surplus = Math.max(0, earnedCents - rentCents);
      const nextBank = currentBank + surplus;
      setBankCents(nextBank);
      setDraftChoices(pickDraftPerks(settings.grade, activePerks, rngRef.current));
      setPhase('ritual');

      // Bank surplus into persistent Tuckshop Treasury & check campaign stickers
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
    [commitProfileUpdate, profile, settings.calmMode, settings.grade]
  );

  const endRun = useCallback(
    (reason: string) => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      if (handoverTimerRef.current) {
        window.clearTimeout(handoverTimerRef.current);
        handoverTimerRef.current = null;
      }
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

  // Pull Shutter Up from Living Title World -> Animated Shutter Clatter -> Morning Gazette!
  const pullShutterAndStartRun = useCallback(
    async (daily: boolean) => {
      sound.unlock();
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      if (handoverTimerRef.current) {
        window.clearTimeout(handoverTimerRef.current);
        handoverTimerRef.current = null;
      }
      setHandoverLocked(false);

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

      // Choreographed Shutter-Up Opening Sequence!
      setPhase('opening');
      sound.shutterRoll(true);

      const delayMs = settings.calmMode ? 240 : 720;
      transitionTimerRef.current = window.setTimeout(() => {
        setPhase('gazette');
      }, delayMs);
    },
    [settings.calmMode, settings.grade, settings.mode, settings.rushHourModifier]
  );

  const handleRingMorningBell = useCallback(() => {
    sound.unlock();
    sound.schoolBell();
    setPhase('playing');
    const shouldRunTutorial = day === 1 && !profile.tutorialCompleted && !isDailyChallenge;
    queueNextOrders(settings.grade, day, perks, null, shouldRunTutorial);
  }, [day, isDailyChallenge, perks, profile.tutorialCompleted, queueNextOrders, settings.grade]);

  const handleSkipTutorial = useCallback(() => {
    commitProfileUpdate(prev => ({ ...prev, tutorialCompleted: true }));
    queueNextOrders(settings.grade, day, perks, nextOrder, false);
  }, [commitProfileUpdate, day, nextOrder, perks, queueNextOrders, settings.grade]);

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
      setPhase('gazette');
    },
    [day, perks, settings.grade, settings.mode, settings.rushHourModifier]
  );

  // Rush shift timer & customer patience loop (paused cleanly during Guided Retry, Handover, Settings & Tutorial)
  useEffect(() => {
    if (phase !== 'playing' || !order || order.isTutorial) return;

    const interval = window.setInterval(() => {
      if (
        guidedRetryActive ||
        handoverLocked ||
        showSettings ||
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

        const baseDrain =
          settings.grade === 'foundation'
            ? 0.036
            : settings.grade === 'intermediate'
              ? 0.044
              : 0.05;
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
    showSettings,
    showStickers,
    showTeacher,
  ]);

  const handleAddDenom = useCallback(
    (cents: number) => {
      if (phase !== 'playing' || !order || handoverLocked) return;
      sound.unlock();
      setTray(prev => {
        if (prev.length >= 20) return prev;
        return [...prev, cents];
      });
      sound.coin(cents);
      stageRef.current?.tossCurrency(cents);
    },
    [handoverLocked, order, phase]
  );

  const handleRemoveAt = useCallback(
    (index: number) => {
      if (phase !== 'playing' || handoverLocked) return;
      setTray(prev => prev.filter((_, i) => i !== index));
      sound.undo();
      stageRef.current?.removeCurrencyAt(index);
    },
    [handoverLocked, phase]
  );

  const handleUndo = useCallback(() => {
    if (phase !== 'playing' || handoverLocked) return;
    setTray(prev => prev.slice(0, -1));
    sound.undo();
    stageRef.current?.popLastCurrency();
  }, [handoverLocked, phase]);

  const handleClear = useCallback(() => {
    if (phase !== 'playing' || handoverLocked) return;
    setTray([]);
    sound.undo();
    stageRef.current?.clearCurrencyTray();
  }, [handoverLocked, phase]);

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
    const givenCents = tray.reduce((a, b) => a + b, 0);

    if (givenCents === order.expectedChangeCents) {
      const wasGuided = guidedRetryActive;
      const elapsedSec = (performance.now() - orderStartTimeRef.current) / 1000;
      const usedFewestCoins =
        tray.length === minCoinsNeeded(order.expectedChangeCents, visibleDenoms);

      // Record skill mastery telemetry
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
        setFirstTryCorrect(c => c + 1);
        setDayFirstTryCorrect(c => c + 1);

        const nextMult = getComboMultiplier(nextStreak, perks);
        const speedFactor = settings.mode === 'cozy' && elapsedSec > 20 ? 0.7 : 1;
        const drinkBoost = hasDrinks ? campaignEvent.drinkTipMultiplier : 1;
        tipCents =
          Math.round((300 * nextMult * order.tipMultiplier * speedFactor * drinkBoost) / 50) * 50;

        if (!settings.showSumHelper) {
          const mentalBonus = perks.includes('mental_master') ? 800 : 300;
          tipCents += mentalBonus;
          bonusTags.push(`Mental +${formatRand(mentalBonus)}`);
        }
        if (perks.includes('turbo_bell') && elapsedSec < 8) {
          fastServe = true;
          tipCents += 600;
          if (settings.mode === 'rush') {
            setTimeLeftSec(tSec => Math.min(90, tSec + 2));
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

      const nextDayEarnings = dayEarningsCents + totalGainCents;
      setDayEarningsCents(nextDayEarnings);
      setTotalRunProfitCents(p => p + totalGainCents);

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
        `+${formatRand(totalGainCents)}${labelTag}`,
        wasGuided,
        thanksText,
        fastServe
      );

      // Update lifetime mastery counters & check Sticker unlocks!
      commitProfileUpdate(
        prev => ({
          ...prev,
          tutorialCompleted: prev.tutorialCompleted || Boolean(order.isTutorial),
          totalOrdersServed: prev.totalOrdersServed + 1,
          totalGuidedWins: prev.totalGuidedWins + (wasGuided ? 1 : 0),
          totalFewestCoinWins: prev.totalFewestCoinWins + (!wasGuided && usedFewestCoins ? 1 : 0),
        }),
        {
          profile,
          justServedOrder: true,
          justCompletedTutorial: Boolean(order.isTutorial),
          justUsedMentalMode: !wasGuided && !settings.showSumHelper,
          currentStreak: nextStreak,
        }
      );

      setHandoverLocked(true);
      setTray([]);
      setGuidedRetryActive(false);
      setHintText(null);
      const handoverMs = getHandoverDurationMs(settings.calmMode);
      if (handoverTimerRef.current) window.clearTimeout(handoverTimerRef.current);
      handoverTimerRef.current = window.setTimeout(() => {
        handoverTimerRef.current = null;
        setHandoverLocked(false);
        if (settings.mode === 'cozy' && nextDayEarnings >= dayRentCents) {
          openEndOfDayRitual(nextDayEarnings, dayRentCents, day, bankCents, perks);
        } else {
          queueNextOrders(settings.grade, day, perks, nextOrder, false);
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
    visibleDenoms,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        phase !== 'playing' ||
        showSettings ||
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
        handleAddDenom(keyToDenom[e.key]);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' || e.key === ' ') {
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
    showSettings,
    showStickers,
    showTeacher,
    visibleDenoms,
  ]);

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

  // Compute Gogo Nomsa 10-second tutorial spotlight (R4 change = R2 + R2 -> Give ✓)
  const isTutorialOrder = Boolean(phase === 'playing' && order?.isTutorial && !handoverLocked);
  const tutorialHighlightDenom =
    isTutorialOrder && traySumCents < 400
      ? 400 - traySumCents >= 200
        ? 200
        : 100
      : null;
  const tutorialHighlightGive = isTutorialOrder && traySumCents === 400;

  return (
    <>
      <div className="awning-bar" />
      <main className="app-shell">
        <TopHud
          grade={settings.grade}
          mode={settings.mode}
          day={day}
          weekdayName={campaignEvent.weekdayName}
          isTitleScreen={isTitleHero}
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
          onOpenSettings={() => setShowSettings(true)}
        />

        {/* LIVING ANIMATED TITLE WORLD vs ZERO-SCROLL SHIFT THEATER */}
        {isTitleHero ? (
          <div className="title-world-shell">
            <section className="card stage-frame is-title-hero" aria-label="Living Tuckshop Title World">
              <div className="canvas-wrap">
                <canvas ref={canvasRef} />
              </div>
              <div className="sill-goal-bar is-title">
                <span className="sill-title-text">🌅 MON–FRI CAMPAIGN • ENDLESS</span>
                <span className="sill-title-status">
                  {phase === 'opening' ? '⬆️ OPENING...' : 'READY'}
                </span>
              </div>
            </section>

            <TitleWorldOverlay
              profile={profile}
              settings={settings}
              dailyDate={dailyDate}
              onUpdateSettings={updateSettings}
              onPullShutterOpen={pullShutterAndStartRun}
              onOpenCustomizer={() => setShowCustomizer(true)}
              onOpenStickers={() => setShowStickers(true)}
              onOpenTeacher={() => setShowTeacher(true)}
            />
          </div>
        ) : (
          <div className="play-theater">
            {/* Primary Column: Living Stage + Overlaid Tutorial/Hint/Guided + Compact Order Strip */}
            <div className="stage-col-primary">
              <section className="card stage-frame" aria-label="Animated Tuckshop Counter">
                <div className="canvas-wrap">
                  <canvas ref={canvasRef} />

                  {/* Gogo Nomsa 10-Second Interactive Onboarding Overlay (zero layout shift) */}
                  {isTutorialOrder && (
                    <div className="tutorial-float-banner" data-testid="gogo-tutorial-banner">
                      <span className="tutorial-float-text">
                        🧺{' '}
                        {traySumCents < 400
                          ? `Tap R2 (${formatRand(400 - traySumCents)} left)`
                          : 'Now tap Give ✓!'}
                      </span>
                      <button
                        type="button"
                        className="tutorial-skip-btn"
                        onClick={handleSkipTutorial}
                      >
                        Skip →
                      </button>
                    </div>
                  )}

                  {/* Non-Reflowing Floating Hint Pill */}
                  {hintText && !guidedRetryActive && (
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
                  grade={settings.grade}
                  lang={lang}
                  autoShowTotal={autoShowTotal}
                  canSpeak={canSpeak}
                  onHint={handleHint}
                  onSpeak={() => sound.speakOrder(order, lang)}
                />
              )}

              {/* Single DOM instance: overlays Order Strip on mobile & desktop (zero reflow!) */}
              {guidedRetryActive && order && (
                <BridgingNumberLine
                  order={order}
                  currentTrayCents={traySumCents}
                  lang={lang}
                />
              )}
            </div>

            {/* Thumb-Zone Wooden & Brass Cash Drawer */}
            <CurrencyTill
              visibleDenoms={visibleDenoms}
              tray={tray}
              showSumHelper={settings.showSumHelper}
              lang={lang}
              guidedActive={guidedRetryActive}
              disabled={phase !== 'playing' || handoverLocked}
              calmMode={settings.calmMode}
              tutorialHighlightDenom={tutorialHighlightDenom}
              tutorialHighlightGive={tutorialHighlightGive}
              onAddDenom={handleAddDenom}
              onRemoveAt={handleRemoveAt}
              onUndo={handleUndo}
              onClear={handleClear}
              onGive={handleGiveChange}
            />
          </div>
        )}
      </main>

      {/* Modals & Rituals */}
      {showSettings && (
        <SettingsSheet
          isTitleScreen={isTitleHero}
          showSumHelper={settings.showSumHelper}
          calmMode={settings.calmMode}
          muted={settings.muted}
          musicEnabled={settings.musicEnabled}
          lang={lang}
          isOnline={isOnline}
          pendingSyncCount={pendingSyncCount}
          activePerks={perks}
          onToggleSum={() => updateSettings({ showSumHelper: !settings.showSumHelper })}
          onToggleCalm={() => updateSettings({ calmMode: !settings.calmMode })}
          onToggleMute={() => updateSettings({ muted: !settings.muted })}
          onToggleMusic={() => {
            sound.unlock();
            updateSettings({ musicEnabled: !settings.musicEnabled });
          }}
          onChangeLang={language => updateSettings({ language })}
          onOpenTitle={() => {
            if (handoverTimerRef.current) {
              window.clearTimeout(handoverTimerRef.current);
              handoverTimerRef.current = null;
            }
            setHandoverLocked(false);
            setOrder(null);
            setNextOrder(null);
            setTray([]);
            setGuidedRetryActive(false);
            setHintText(null);
            sound.shutterRoll(false);
            setPhase('title');
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {phase === 'gazette' && (
        <MorningGazetteModal
          event={campaignEvent}
          dayRentCents={dayRentCents}
          mode={settings.mode}
          isDailyChallenge={isDailyChallenge}
          showTutorialHint={day === 1 && !profile.tutorialCompleted && !isDailyChallenge}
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
          onChangeSetup={() => setPhase('title')}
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

      {/* Non-intrusive Sticker Unlock Toast */}
      {stickerToast && (
        <div className="sticker-toast" role="status" aria-live="polite">
          <span style={{ fontSize: '1.6rem' }}>{stickerToast.icon}</span>
          <div>
            <div style={{ fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase', color: '#b45309' }}>
              Sticker Unlocked!
            </div>
            <div className="font-display" style={{ fontSize: '0.94rem', fontWeight: 700 }}>
              {stickerToast.title}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
