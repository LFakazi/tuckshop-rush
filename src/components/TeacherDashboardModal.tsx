import React, { useEffect, useState } from 'react';
import { formatRand } from '../engine/mathEngine';
import type { GradePhase, MathSkillCategory, RunSummaryRecord } from '../engine/types';
import {
  createClassroom,
  fetchClassAnalytics,
  fetchDailyLeaderboard,
  type ClassAnalyticsResponse,
  type LeaderboardEntry,
} from '../storage/apiClient';
import { getLocalRuns } from '../storage/offlineDb';

interface TeacherDashboardModalProps {
  currentClassCode: string;
  currentGrade: GradePhase;
  dailyDate: string;
  onAssignClassCode: (code: string) => void;
  onClose: () => void;
}

const SKILL_LABELS: Record<MathSkillCategory, string> = {
  change: 'Exact Change (Basic)',
  bridging_10: 'Bridging to 10',
  multiplication: 'Multiplication Bundles',
  cents: '50c / Decimal Rand',
  percentages: 'Percentage Discounts',
  algebra: 'Algebra Bundles (2x + b)',
};

export const TeacherDashboardModal: React.FC<TeacherDashboardModalProps> = ({
  currentClassCode,
  currentGrade,
  dailyDate,
  onAssignClassCode,
  onClose,
}) => {
  const [tab, setTab] = useState<'classroom' | 'daily' | 'local'>('classroom');
  const [codeInput, setCodeInput] = useState(currentClassCode || '');
  const [classNameInput, setClassNameInput] = useState('Grade 4B Maths');
  const [analytics, setAnalytics] = useState<ClassAnalyticsResponse | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [localRuns, setLocalRuns] = useState<RunSummaryRecord[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getLocalRuns().then(setLocalRuns).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'daily') {
      fetchDailyLeaderboard(dailyDate, currentGrade)
        .then(setLeaderboard)
        .catch(() => setLeaderboard([]));
    }
  }, [tab, dailyDate, currentGrade]);

  useEffect(() => {
    if (tab === 'classroom' && currentClassCode) {
      loadClass(currentClassCode);
    }
  }, [tab, currentClassCode]);

  const loadClass = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const data = await fetchClassAnalytics(clean);
      setAnalytics(data);
    } catch {
      setAnalytics(null);
      setStatusMsg('Could not load class right now (offline or code not found).');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const created = await createClassroom(classNameInput.trim() || 'My Tuckshop Class', currentGrade);
      setCodeInput(created.classCode);
      onAssignClassCode(created.classCode);
      await loadClass(created.classCode);
      setStatusMsg(`Created class code ${created.classCode}! Share it with your learners.`);
    } catch {
      setStatusMsg('Backend offline — reconnect to create a synced classroom code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="teacher-title">
      <div className="modal-panel wide">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h2 id="teacher-title" className="font-display" style={{ margin: 0, fontSize: '1.5rem' }}>
              📊 Classroom &amp; Mastery Hub
            </h2>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#57534e' }}>
              Offline-first telemetry • Privacy-safe learner nicknames
            </div>
          </div>
          <button type="button" className="btn btn-tactile" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        {/* Tab Strip */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${tab === 'classroom' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('classroom')}
          >
            🏫 Teacher Class Heatmap
          </button>
          <button
            type="button"
            className={`btn ${tab === 'daily' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('daily')}
          >
            🏆 Daily Challenge ({dailyDate})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'local' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('local')}
          >
            📱 This Device ({localRuns.length})
          </button>
        </div>

        {tab === 'classroom' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="selector-grid-2">
              <div className="metric-box" style={{ textAlign: 'left' }}>
                <div className="section-micro-label">Inspect Existing Class Code</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input-field"
                    value={codeInput}
                    placeholder="e.g. MZ4B2K"
                    onChange={e => setCodeInput(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    className="btn btn-sky btn-tactile"
                    disabled={loading}
                    onClick={() => {
                      onAssignClassCode(codeInput.trim().toUpperCase());
                      loadClass(codeInput);
                    }}
                  >
                    Load
                  </button>
                </div>
              </div>

              <div className="metric-box" style={{ textAlign: 'left' }}>
                <div className="section-micro-label">Create New Classroom Code</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input-field"
                    value={classNameInput}
                    placeholder="Class Name"
                    onChange={e => setClassNameInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-tactile"
                    disabled={loading}
                    onClick={handleCreateClass}
                    data-testid="btn-create-class"
                  >
                    Create
                  </button>
                </div>
              </div>
            </div>

            {statusMsg && <div className="hint-box">{statusMsg}</div>}

            {analytics ? (
              <div className="metric-box" style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <div>
                    <strong className="font-display" style={{ fontSize: '1.1rem' }}>
                      {analytics.classroom.name}
                    </strong>{' '}
                    <span className="pill pill-ink">{analytics.classroom.classCode}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#57534e' }}>
                    {analytics.totalRuns} synced runs • Avg 1st-try accuracy: <strong>{analytics.avgFirstTryAccuracyPct}%</strong>
                  </div>
                </div>

                <div className="section-micro-label" style={{ marginBottom: 0 }}>
                  CAPS Skill Mastery Heatmap (1st-Try Mastery %)
                </div>
                {(Object.keys(SKILL_LABELS) as MathSkillCategory[]).map(skill => {
                  const s = analytics.skillHeatmap[skill];
                  const attempts = s?.attempts || 0;
                  const pct = attempts > 0 ? Math.round((s.firstTryCorrect / attempts) * 100) : 0;
                  const barColor = pct >= 80 ? '#10b981' : pct >= 55 ? '#f59e0b' : '#ef4444';
                  return (
                    <div className="heatmap-row tabular-nums" key={skill}>
                      <span style={{ width: 170 }}>{SKILL_LABELS[skill]}</span>
                      <div className="heatmap-track">
                        <div style={{ width: `${pct}%`, height: '100%', background: attempts ? barColor : '#d6d3d1' }} />
                      </div>
                      <span style={{ width: 92, textAlign: 'right', fontSize: '0.75rem' }}>
                        {attempts > 0 ? `${pct}% (${attempts})` : 'No data'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="metric-box" style={{ color: '#57534e', fontSize: '0.84rem', fontWeight: 600 }}>
                Create or load a Class Code to track which CAPS mental-math skills your learners master on the 1st try vs. Guided Retry.
              </div>
            )}
          </div>
        )}

        {tab === 'daily' && (
          <div className="metric-box" style={{ textAlign: 'left' }}>
            <div className="section-micro-label">
              Daily Tuckshop Leaderboard • {currentGrade.toUpperCase()} ({dailyDate})
            </div>
            {leaderboard.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: '#57534e', fontWeight: 600 }}>
                No Daily Challenge runs synced yet for {currentGrade} today — be the first on the board!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {leaderboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className="tabular-nums"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 10,
                      background: idx === 0 ? '#fef9c3' : '#fafaf9',
                      border: '1.5px solid #d6d3d1',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                    }}
                  >
                    <span>
                      #{idx + 1} <strong>{row.nickname}</strong>{' '}
                      <span style={{ color: '#57534e', fontSize: '0.74rem' }}>
                        (Day {row.daysCleared} • {row.mode})
                      </span>
                    </span>
                    <span>
                      🎯 {row.firstTryAccuracyPct}% • 💰 {formatRand(row.totalProfitCents)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'local' && (
          <div className="metric-box" style={{ textAlign: 'left' }}>
            <div className="section-micro-label">Saved Offline Runs on This Tablet/Browser</div>
            {localRuns.length === 0 ? (
              <div style={{ fontSize: '0.84rem', color: '#57534e', fontWeight: 600 }}>
                Complete a shift to see your offline IndexedDB history here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                {localRuns.slice(0, 12).map(run => (
                  <div
                    key={run.id}
                    className="tabular-nums"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 10,
                      background: '#fafaf9',
                      border: '1.5px solid #e7e5e4',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                    }}
                  >
                    <span>
                      {run.grade} ({run.mode}) • Day {run.daysCleared}
                    </span>
                    <span>
                      {run.firstTryAccuracyPct}% acc • {formatRand(run.totalProfitCents)}{' '}
                      {run.synced ? '☁️' : '📱'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
