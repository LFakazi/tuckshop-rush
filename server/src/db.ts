import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'tuckshop.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS classrooms (
    class_code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    grade TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    learner_id TEXT NOT NULL,
    nickname TEXT NOT NULL,
    class_code TEXT,
    created_at TEXT NOT NULL,
    is_daily_challenge INTEGER NOT NULL DEFAULT 0,
    daily_date TEXT,
    grade TEXT NOT NULL,
    mode TEXT NOT NULL,
    days_cleared INTEGER NOT NULL,
    total_profit_cents INTEGER NOT NULL,
    best_streak INTEGER NOT NULL,
    first_try_accuracy_pct INTEGER NOT NULL,
    guided_completions INTEGER NOT NULL,
    orders_completed INTEGER NOT NULL,
    perks_json TEXT NOT NULL,
    skills_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS learner_profiles (
    learner_id TEXT PRIMARY KEY,
    profile_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_runs_class ON runs(class_code);
  CREATE INDEX IF NOT EXISTS idx_runs_daily ON runs(daily_date, grade);
`);

export function upsertLearnerProfile(learnerId: string, profile: Record<string, unknown>) {
  db.prepare(
    `INSERT OR REPLACE INTO learner_profiles (learner_id, profile_json, updated_at) VALUES (?, ?, ?)`
  ).run(learnerId.slice(0, 64), JSON.stringify(profile), new Date().toISOString());
}

export function getLearnerProfile(learnerId: string): Record<string, unknown> | null {
  const row = db
    .prepare('SELECT profile_json FROM learner_profiles WHERE learner_id = ?')
    .get(learnerId.slice(0, 64)) as { profile_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.profile_json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export interface StoredRun {
  id: string;
  learnerId: string;
  nickname: string;
  classCode?: string;
  createdAt: string;
  isDailyChallenge: boolean;
  dailyDate?: string;
  grade: string;
  mode: string;
  daysCleared: number;
  totalProfitCents: number;
  bestStreak: number;
  firstTryAccuracyPct: number;
  guidedCompletions: number;
  ordersCompleted: number;
  perks: string[];
  skills: Record<string, { attempts: number; firstTryCorrect: number; guidedCompletions: number }>;
}

const insertRunStmt = db.prepare(`
  INSERT OR REPLACE INTO runs (
    id, learner_id, nickname, class_code, created_at,
    is_daily_challenge, daily_date, grade, mode, days_cleared,
    total_profit_cents, best_streak, first_try_accuracy_pct,
    guided_completions, orders_completed, perks_json, skills_json
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

export function upsertRun(run: StoredRun) {
  insertRunStmt.run(
    run.id,
    run.learnerId,
    run.nickname.slice(0, 24),
    run.classCode ? run.classCode.toUpperCase().slice(0, 8) : null,
    run.createdAt,
    run.isDailyChallenge ? 1 : 0,
    run.dailyDate ?? null,
    run.grade,
    run.mode,
    run.daysCleared,
    run.totalProfitCents,
    run.bestStreak,
    run.firstTryAccuracyPct,
    run.guidedCompletions,
    run.ordersCompleted,
    JSON.stringify(run.perks || []),
    JSON.stringify(run.skills || {})
  );
}

export function createClassRecord(name: string, grade: string) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO classrooms (class_code, name, grade, created_at) VALUES (?, ?, ?, ?)'
  ).run(code, name.slice(0, 40), grade, createdAt);
  return { classCode: code, name: name.slice(0, 40), grade, createdAt };
}

export function getClassroomAnalytics(classCode: string) {
  const clean = classCode.trim().toUpperCase();
  const classroom = db
    .prepare('SELECT class_code, name, grade, created_at FROM classrooms WHERE class_code = ?')
    .get(clean) as
    | { class_code: string; name: string; grade: string; created_at: string }
    | undefined;

  if (!classroom) return null;

  const rows = db
    .prepare(
      `SELECT id, nickname, grade, mode, days_cleared, total_profit_cents,
              first_try_accuracy_pct, skills_json, created_at
       FROM runs WHERE class_code = ? ORDER BY created_at DESC LIMIT 200`
    )
    .all(clean) as Array<{
    id: string;
    nickname: string;
    grade: string;
    mode: string;
    days_cleared: number;
    total_profit_cents: number;
    first_try_accuracy_pct: number;
    skills_json: string;
    created_at: string;
  }>;

  const skillHeatmap: Record<
    string,
    { attempts: number; firstTryCorrect: number; guidedCompletions: number }
  > = {
    change: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
    bridging_10: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
    multiplication: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
    cents: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
    percentages: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
    algebra: { attempts: 0, firstTryCorrect: 0, guidedCompletions: 0 },
  };

  let accSum = 0;
  for (const r of rows) {
    accSum += r.first_try_accuracy_pct;
    try {
      const parsed = JSON.parse(r.skills_json) as Record<
        string,
        { attempts?: number; firstTryCorrect?: number; guidedCompletions?: number }
      >;
      for (const k of Object.keys(skillHeatmap)) {
        if (parsed[k]) {
          skillHeatmap[k].attempts += parsed[k].attempts || 0;
          skillHeatmap[k].firstTryCorrect += parsed[k].firstTryCorrect || 0;
          skillHeatmap[k].guidedCompletions += parsed[k].guidedCompletions || 0;
        }
      }
    } catch {
      // Ignore malformed rows
    }
  }

  return {
    classroom: {
      classCode: classroom.class_code,
      name: classroom.name,
      grade: classroom.grade,
      createdAt: classroom.created_at,
    },
    totalRuns: rows.length,
    avgFirstTryAccuracyPct: rows.length > 0 ? Math.round(accSum / rows.length) : 0,
    skillHeatmap,
    recentRuns: rows.slice(0, 15).map(r => ({
      id: r.id,
      nickname: r.nickname,
      grade: r.grade,
      mode: r.mode,
      daysCleared: r.days_cleared,
      totalProfitCents: r.total_profit_cents,
      firstTryAccuracyPct: r.first_try_accuracy_pct,
      createdAt: r.created_at,
    })),
  };
}

export function getDailyLeaderboard(dailyDate: string, grade: string) {
  const rows = db
    .prepare(
      `SELECT id, nickname, grade, mode, days_cleared, total_profit_cents,
              first_try_accuracy_pct, created_at
       FROM runs
       WHERE is_daily_challenge = 1 AND daily_date = ? AND grade = ?
       ORDER BY first_try_accuracy_pct DESC, total_profit_cents DESC
       LIMIT 25`
    )
    .all(dailyDate, grade) as Array<{
    id: string;
    nickname: string;
    grade: string;
    mode: string;
    days_cleared: number;
    total_profit_cents: number;
    first_try_accuracy_pct: number;
    created_at: string;
  }>;

  return rows.map(r => ({
    id: r.id,
    nickname: r.nickname,
    grade: r.grade,
    mode: r.mode,
    daysCleared: r.days_cleared,
    totalProfitCents: r.total_profit_cents,
    firstTryAccuracyPct: r.first_try_accuracy_pct,
    createdAt: r.created_at,
  }));
}
