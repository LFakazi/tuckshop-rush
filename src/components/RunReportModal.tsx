import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { LanguageCode, SkillStatsMap } from '../engine/types';
import { t } from '../i18n/translations';

interface RunReportModalProps {
  reason: string;
  dayReached: number;
  totalProfitCents: number;
  bestStreak: number;
  firstTryAccuracyPct: number;
  guidedCompletions: number;
  skills: SkillStatsMap;
  lang: LanguageCode;
  onChangeSetup: () => void;
  onRetry: () => void;
}

function buildMasteryInsight(skills: SkillStatsMap): string {
  if (skills.algebra.guidedCompletions > 0) {
    return '💡 Math Tip: For equations like 2x + R10 = R40, subtract the extra R10 first, then divide by 2!';
  }
  if (skills.percentages.guidedCompletions > 0) {
    return '💡 Math Tip: For 20% off, find 10% first (divide by 10), then double it and subtract from the subtotal!';
  }
  if (skills.cents.guidedCompletions > 0) {
    return '💡 Math Tip: When you see 50c, add 50c first to reach a clean whole Rand, then jump to the banknote!';
  }
  if (skills.multiplication.guidedCompletions > 0) {
    return '💡 Math Tip: Group multi-item orders into clean mental bundles before counting up to the note.';
  }
  if (skills.bridging_10.guidedCompletions > 0 || skills.change.guidedCompletions > 0) {
    return '💡 Math Tip: Count UP to the nearest R10 first (e.g. R37 + R3 = R40), then jump straight to the banknote!';
  }
  return '🌟 Sharp mental math! Try toggling "Sum: OFF" for Mental Math bonus tips on every order.';
}

export const RunReportModal: React.FC<RunReportModalProps> = ({
  reason,
  dayReached,
  totalProfitCents,
  bestStreak,
  firstTryAccuracyPct,
  guidedCompletions,
  skills,
  lang,
  onChangeSetup,
  onRetry,
}) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div style={{ textAlign: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: '2.4rem' }}>🏪</div>
          <h2 id="gameover-title" className="font-display" style={{ margin: '4px 0 0', fontSize: '1.75rem' }}>
            {t(lang, 'gameover_title')}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', fontWeight: 700, color: '#be123c' }}>
            {reason}
          </p>
        </div>

        <div className="summary-grid-2 tabular-nums" style={{ marginBottom: 12 }}>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'gameover_days')}</div>
            <div className="metric-val">
              {t(lang, 'day_label')} {dayReached}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'gameover_profit')}</div>
            <div className="metric-val" style={{ color: '#047857' }}>
              {formatRand(totalProfitCents)}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'gameover_streak')}</div>
            <div className="metric-val" style={{ color: '#d97706' }}>
              {bestStreak}×
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'gameover_accuracy')}</div>
            <div className="metric-val" style={{ color: '#0369a1' }}>
              {firstTryAccuracyPct}%
              {guidedCompletions > 0 && (
                <span style={{ display: 'block', fontSize: '0.68rem', color: '#047857' }}>
                  +{guidedCompletions} {t(lang, 'gameover_guided')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="hint-box" style={{ marginBottom: 14 }}>
          {buildMasteryInsight(skills)}
        </div>

        <div className="selector-grid-2">
          <button type="button" className="btn btn-tactile" style={{ minHeight: 48 }} onClick={onChangeSetup}>
            {t(lang, 'gameover_change_grade')}
          </button>
          <button
            type="button"
            className="btn btn-tactile btn-primary font-display"
            style={{ minHeight: 48, fontSize: '1.05rem' }}
            onClick={onRetry}
          >
            {t(lang, 'gameover_retry')}
          </button>
        </div>
      </div>
    </div>
  );
};
