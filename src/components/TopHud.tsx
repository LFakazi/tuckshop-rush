import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { GradePhase, LanguageCode, ShiftMode } from '../engine/types';
import { t } from '../i18n/translations';

interface TopHudProps {
  grade: GradePhase;
  mode: ShiftMode;
  day: number;
  weekdayName: string;
  isTitleScreen: boolean;
  isTutorialActive?: boolean;
  dayEarningsCents: number;
  dayRentCents: number;
  treasuryCents: number;
  comboMult: number;
  hearts: number;
  maxHearts: number;
  timeLeftSec: number;
  isDailyChallenge: boolean;
  calmMode: boolean;
  lang: LanguageCode;
  isOnline: boolean;
  pendingSyncCount: number;
  activePerkCount: number;
  onOpenMenu: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  grade,
  mode,
  day,
  weekdayName,
  isTitleScreen,
  isTutorialActive = false,
  dayEarningsCents,
  dayRentCents,
  treasuryCents,
  comboMult,
  hearts,
  maxHearts,
  timeLeftSec,
  isDailyChallenge,
  calmMode,
  lang,
  isOnline,
  pendingSyncCount,
  activePerkCount,
  onOpenMenu,
}) => {
  const dayPrefix = weekdayName.startsWith('Endless')
    ? ''
    : `${weekdayName.slice(0, 3)}·`;
  const sunPct = Math.min(100, Math.round((dayEarningsCents / Math.max(1, dayRentCents)) * 100));
  const gradeLabel =
    grade === 'foundation'
      ? 'Gr 1–3'
      : grade === 'intermediate'
        ? 'Gr 4–6'
        : 'Gr 7–9';

  return (
    <header className="hud-fascia" aria-label="Game status bar">
      <div className="hud-left">
        {isTitleScreen ? (
          <>
            <div className="brand-icon-sm" aria-hidden="true">
              🏪
            </div>
            <h1 className="font-display brand-title-sm">{t(lang, 'app_title')}</h1>
            <span className="pill pill-amber hud-hide-xs">{gradeLabel}</span>
          </>
        ) : isTutorialActive ? (
          <>
            <span className="hud-desktop-brand font-display">
              🏪 {t(lang, 'app_title')}
            </span>
            <span className="hud-chip hud-tutorial-badge">🎓 Guided Tutorial</span>
          </>
        ) : (
          <>
            <span className="hud-desktop-brand font-display">
              🏪 {t(lang, 'app_title')}
            </span>
            <span className="hud-chip hud-day tabular-nums">
              {isDailyChallenge ? '🏆 ' : ''}
              {dayPrefix && <span className="hud-day-prefix">{dayPrefix}</span>}D{day}
            </span>
          </>
        )}
      </div>

      {!isTitleScreen && !isTutorialActive ? (
        <div className="hud-stats-inline tabular-nums">
          <div className="hud-chip hud-earnings" title="Day Earnings vs Daily Rent">
            <span className="hud-earn-text">
              💰 {formatRand(dayEarningsCents)}
              <span className="hud-rent-sep">/{formatRand(dayRentCents)}</span>
            </span>
            <span className="hud-micro-track" aria-hidden="true">
              <span className="hud-micro-fill" style={{ width: `${sunPct}%` }} />
            </span>
          </div>

          <div className={`hud-chip hud-combo ${comboMult >= 3 && !calmMode ? 'fever-active' : ''}`}>
            🔥{comboMult}×
          </div>

          {mode === 'rush' ? (
            <>
              <div className="hud-chip hud-hearts" aria-label={`${hearts} of ${maxHearts} hearts`}>
                <span className="hud-hearts-compact">❤️{Math.max(0, hearts)}</span>
                <span className="hud-hearts-full" aria-hidden="true">
                  {'❤️'.repeat(Math.max(0, hearts))}
                  {'🖤'.repeat(Math.max(0, maxHearts - hearts))}
                </span>
              </div>
              <div className="hud-chip hud-timer">⏱{Math.ceil(timeLeftSec)}s</div>
            </>
          ) : (
            <div className="hud-chip hud-sun" title="Daylight Sun Progress (Untimed)">
              ☀️{sunPct}%
            </div>
          )}

          {activePerkCount > 0 && (
            <span className="hud-chip hud-perks-badge hud-hide-sm" title="Active Perks (open Menu)">
              ✨{activePerkCount}
            </span>
          )}
        </div>
      ) : (
        <div className="hud-stats-inline tabular-nums">
          <span className="hud-chip hud-earnings" title="Persistent Tuckshop Treasury">
            🏦 {formatRand(treasuryCents)}
          </span>
          <span
            className={`hud-sync-dot ${
              !isOnline ? 'is-offline' : pendingSyncCount > 0 ? 'is-syncing' : 'is-online'
            }`}
            title={!isOnline ? 'Offline mode' : pendingSyncCount > 0 ? 'Syncing' : 'Synced'}
            aria-label={!isOnline ? 'Offline' : pendingSyncCount > 0 ? 'Syncing' : 'Synced'}
          />
        </div>
      )}

      <button
        type="button"
        className="hud-menu-btn"
        onClick={onOpenMenu}
        data-testid="btn-open-menu"
        aria-label="Open tuckshop menu"
        title="Menu: Tutorial, Customizer, Stickers, Class Hub & Settings"
      >
        <span aria-hidden="true">☰</span>
      </button>
    </header>
  );
};
