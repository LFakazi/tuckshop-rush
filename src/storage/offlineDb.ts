import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  EMPTY_SKILL_STATS,
  type LearnerProfile,
  type LearnerSettings,
  type RunSummaryRecord,
} from '../engine/types';

interface TuckshopDbSchema extends DBSchema {
  profile: {
    key: string;
    value: LearnerProfile;
  };
  runs: {
    key: string;
    value: RunSummaryRecord;
    indexes: { 'by-date': string };
  };
}

let dbPromise: Promise<IDBPDatabase<TuckshopDbSchema>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<TuckshopDbSchema>('tuckshop-rush-v2', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile');
        }
        if (!db.objectStoreNames.contains('runs')) {
          const store = db.createObjectStore('runs', { keyPath: 'id' });
          store.createIndex('by-date', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export function createDefaultSettings(): LearnerSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    nickname: 'Tuckshop Star',
    grade: 'foundation',
    mode: 'cozy',
    calmMode: Boolean(prefersReduced),
    muted: false,
    musicEnabled: !prefersReduced,
    showSumHelper: true,
    readAloud: false,
    language: 'en',
    rushHourModifier: false,
    classCode: '',
  };
}

export function createDefaultProfile(): LearnerProfile {
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `lrn_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;

  return {
    learnerId: id,
    settings: createDefaultSettings(),
    treasuryCents: 0,
    unlockedThemes: ['highveld_jacaranda'],
    unlockedPets: ['none'],
    unlockedAwnings: ['terracotta'],
    equipped: {
      theme: 'highveld_jacaranda',
      pet: 'none',
      awning: 'terracotta',
    },
    unlockedStickers: [],
    tutorialCompleted: false,
    campaignWeeksCleared: 0,
    totalGuidedWins: 0,
    totalFewestCoinWins: 0,
    bestDayByGrade: { foundation: 0, intermediate: 0, senior: 0 },
    bestBankCentsByGrade: { foundation: 0, intermediate: 0, senior: 0 },
    totalOrdersServed: 0,
    skills: EMPTY_SKILL_STATS(),
    updatedAt: new Date().toISOString(),
  };
}

export async function loadProfile(): Promise<LearnerProfile> {
  try {
    const db = await getDb();
    const existing = await db.get('profile', 'active');
    if (existing) {
      const defaults = createDefaultProfile();
      return {
        ...defaults,
        ...existing,
        settings: { ...defaults.settings, ...existing.settings },
        equipped: { ...defaults.equipped, ...(existing.equipped || {}) },
        unlockedThemes: existing.unlockedThemes?.length
          ? existing.unlockedThemes
          : defaults.unlockedThemes,
        unlockedPets: existing.unlockedPets?.length
          ? existing.unlockedPets
          : defaults.unlockedPets,
        unlockedAwnings: existing.unlockedAwnings?.length
          ? existing.unlockedAwnings
          : defaults.unlockedAwnings,
        unlockedStickers: existing.unlockedStickers ?? [],
      };
    }
    const fresh = createDefaultProfile();
    await db.put('profile', fresh, 'active');
    return fresh;
  } catch {
    return createDefaultProfile();
  }
}

export async function saveProfile(profile: LearnerProfile): Promise<void> {
  try {
    const db = await getDb();
    await db.put('profile', { ...profile, updatedAt: new Date().toISOString() }, 'active');
  } catch {
    // Fallback gracefully in restricted contexts
  }
}

export async function saveRunLocally(run: RunSummaryRecord): Promise<void> {
  try {
    const db = await getDb();
    await db.put('runs', run);
  } catch {
    // Ignore storage quota errors
  }
}

export async function getLocalRuns(): Promise<RunSummaryRecord[]> {
  try {
    const db = await getDb();
    const all = await db.getAll('runs');
    return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch {
    return [];
  }
}

export async function getUnsyncedRuns(): Promise<RunSummaryRecord[]> {
  const all = await getLocalRuns();
  return all.filter(r => !r.synced);
}

export async function markRunSynced(runId: string): Promise<void> {
  try {
    const db = await getDb();
    const rec = await db.get('runs', runId);
    if (rec) {
      rec.synced = true;
      await db.put('runs', rec);
    }
  } catch {
    // Ignore
  }
}
