import type { GradePhase, RunSummaryRecord, SkillStatsMap } from '../engine/types';
import { getUnsyncedRuns, markRunSynced } from './offlineDb';

export interface DailyChallengeInfo {
  date: string;
  seed: string;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  grade: GradePhase;
  mode: string;
  daysCleared: number;
  totalProfitCents: number;
  firstTryAccuracyPct: number;
  createdAt: string;
}

export interface ClassAnalyticsResponse {
  classroom: {
    classCode: string;
    name: string;
    grade: GradePhase;
    createdAt: string;
  };
  totalRuns: number;
  avgFirstTryAccuracyPct: number;
  skillHeatmap: SkillStatsMap;
  recentRuns: LeaderboardEntry[];
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function fetchDailyChallenge(grade: GradePhase): Promise<DailyChallengeInfo> {
  const fallbackDate = getTodayIsoDate();
  try {
    const res = await fetch(`/api/daily?grade=${encodeURIComponent(grade)}`);
    if (!res.ok) throw new Error('offline');
    return (await res.json()) as DailyChallengeInfo;
  } catch {
    return {
      date: fallbackDate,
      seed: `tuckshop-${fallbackDate}-${grade}`,
    };
  }
}

export async function pushProfileToServer(profile: unknown & { learnerId: string }): Promise<boolean> {
  try {
    const res = await fetch(`/api/profile/${encodeURIComponent(profile.learnerId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pushRunToServer(run: RunSummaryRecord): Promise<boolean> {
  try {
    const res = await fetch('/api/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(run),
    });
    if (!res.ok) return false;
    await markRunSynced(run.id);
    return true;
  } catch {
    return false;
  }
}

export async function syncPendingRuns(): Promise<number> {
  const pending = await getUnsyncedRuns();
  let remaining = pending.length;
  for (const run of pending) {
    const ok = await pushRunToServer(run);
    if (ok) remaining -= 1;
  }
  return remaining;
}

export async function createClassroom(
  name: string,
  grade: GradePhase
): Promise<{ classCode: string; name: string; grade: GradePhase }> {
  const res = await fetch('/api/classes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, grade }),
  });
  if (!res.ok) throw new Error('Failed to create classroom');
  return res.json();
}

export async function fetchClassAnalytics(classCode: string): Promise<ClassAnalyticsResponse> {
  const res = await fetch(`/api/classes/${encodeURIComponent(classCode)}/analytics`);
  if (!res.ok) throw new Error('Classroom not found');
  return res.json();
}

export async function fetchDailyLeaderboard(
  date: string,
  grade: GradePhase
): Promise<LeaderboardEntry[]> {
  const res = await fetch(
    `/api/daily/leaderboard?date=${encodeURIComponent(date)}&grade=${encodeURIComponent(grade)}`
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { entries: LeaderboardEntry[] };
  return data.entries || [];
}
