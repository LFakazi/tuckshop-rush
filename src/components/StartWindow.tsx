import React from 'react';
import { formatRand } from '../engine/mathEngine';
import { getArtUrl } from '../engine/sprites/assetLoader';
import type { GradePhase, LearnerProfile, LearnerSettings, ShiftMode } from '../engine/types';
import { t } from '../i18n/translations';

interface StartWindowProps {
  profile: LearnerProfile;
  settings: LearnerSettings;
  onUpdateSettings: (patch: Partial<LearnerSettings>) => void;
  onStartGame: () => void;
  onStartTutorial: () => void;
}

export const StartWindow: React.FC<StartWindowProps> = ({
  profile,
  settings,
  onUpdateSettings,
  onStartGame,
  onStartTutorial,
}) => {
  const lang = settings.language;

  const handleSelectGrade = (grade: GradePhase) => {
    const defaultMode: ShiftMode = grade === 'foundation' ? 'cozy' : 'rush';
    onUpdateSettings({
      grade,
      mode: defaultMode,
      showSumHelper: grade !== 'senior' ? true : settings.showSumHelper,
    });
  };

  return (
    <main className="start-window" aria-label="Tuckshop Rush Starting Window" data-testid="start-window">
      {/* Upper Illustrated Storybook Tuckshop Hero */}
      <section className="start-hero-frame" aria-label="Illustrated South African Tuckshop Storefront">
        <img
          src={getArtUrl('title_hero')}
          alt="Sunlit South African schoolyard tuckshop with terracotta striped awning and jacaranda blossoms"
          className="start-hero-img"
        />
        <div className="start-hero-vignette" aria-hidden="true" />
        <div className="start-hero-overlay">
          <div className="start-hero-badges">
            <span className="hero-tag-pill">🇿🇦 CAPS Grades 1–9</span>
            {profile.campaignWeeksCleared > 0 && (
              <span className="hero-tag-pill is-gold">👑 {profile.campaignWeeksCleared}× Champ</span>
            )}
          </div>
          <div className="start-hero-title-group">
            <h2 className="font-display start-hero-title">
              {settings.nickname.trim()
                ? `${settings.nickname.trim()}’s Tuckshop`
                : t(lang, 'app_title')}
            </h2>
            <p className="start-hero-sub">
              Pack snacks onto the counter &amp; slide exact Rand change!
            </p>
          </div>
        </div>
      </section>

      {/* Lower Zero-Scroll Welcome & Setup Card */}
      <section className="start-welcome-card card" aria-label="Shopkeeper Setup">
        {/* Name Entry Row */}
        <div className="start-name-row">
          <label htmlFor="learner-name-input" className="start-field-label">
            🪪 Your Name
          </label>
          <input
            id="learner-name-input"
            type="text"
            className="input-field start-name-input"
            value={settings.nickname}
            maxLength={18}
            placeholder="e.g. Thabo"
            autoComplete="given-name"
            onChange={e => onUpdateSettings({ nickname: e.target.value })}
            data-testid="input-learner-name"
          />
          {profile.bestDayByGrade[settings.grade] > 0 && (
            <span className="start-best-chip tabular-nums" title="Best day cleared for this grade">
              🏆 D{profile.bestDayByGrade[settings.grade]}
            </span>
          )}
        </div>

        {/* Grade Selection Row */}
        <div className="start-grade-group">
          <div className="section-micro-label start-group-label">Choose Your Grade</div>
          <div className="seg-bar-3" role="group" aria-label="Select CAPS Grade Phase">
            {(
              [
                { id: 'foundation', icon: '🎒', title: t(lang, 'grade_foundation'), sub: 'Ages 6–9' },
                { id: 'intermediate', icon: '🧮', title: t(lang, 'grade_intermediate'), sub: 'Ages 10–12' },
                { id: 'senior', icon: '📐', title: t(lang, 'grade_senior'), sub: 'Ages 13–15' },
              ] as const
            ).map(opt => (
              <button
                key={opt.id}
                type="button"
                className={`seg-btn start-grade-btn ${settings.grade === opt.id ? 'is-active' : ''}`}
                onClick={() => handleSelectGrade(opt.id)}
                data-testid={`grade-${opt.id}`}
              >
                <span className="start-grade-icon" aria-hidden="true">{opt.icon}</span>
                <strong className="font-display">{opt.title}</strong>
                <small>{opt.sub}</small>
              </button>
            ))}
          </div>
        </div>

        {/* Compact Pacing Row */}
        <div className="start-pacing-row">
          <div className="seg-bar-2" role="group" aria-label="Select Shift Pacing">
            <button
              type="button"
              className={`seg-btn seg-mode ${settings.mode === 'cozy' ? 'is-cozy' : ''}`}
              onClick={() => onUpdateSettings({ mode: 'cozy' })}
              data-testid="mode-cozy"
            >
              ☀️ Cozy (No Timer)
            </button>
            <button
              type="button"
              className={`seg-btn seg-mode ${settings.mode === 'rush' ? 'is-rush' : ''}`}
              onClick={() => onUpdateSettings({ mode: 'rush' })}
              data-testid="mode-rush"
            >
              ⚡ Rush Shift
            </button>
          </div>

          {settings.grade === 'senior' && settings.mode === 'rush' && (
            <button
              type="button"
              className={`seg-modifier-btn ${settings.rushHourModifier ? 'is-on' : ''}`}
              onClick={() => onUpdateSettings({ rushHourModifier: !settings.rushHourModifier })}
              aria-pressed={settings.rushHourModifier}
              title={t(lang, 'rush_hour_toggle')}
            >
              🔥1.5×
            </button>
          )}
        </div>

        {/* Primary Play & Coached Tutorial Actions */}
        <div className="start-cta-stack">
          <button
            type="button"
            className="start-open-btn font-display"
            onClick={onStartGame}
            data-testid="btn-start-run"
          >
            <span aria-hidden="true">🏪</span>
            <span>OPEN MY TUCKSHOP</span>
            {profile.treasuryCents > 0 && (
              <span className="start-cta-treasury tabular-nums">
                {formatRand(profile.treasuryCents)}
              </span>
            )}
          </button>

          <button
            type="button"
            className="start-tutorial-btn font-display"
            onClick={onStartTutorial}
            data-testid="btn-start-tutorial"
          >
            <span aria-hidden="true">🎓</span>
            <span>PLAY GUIDED TUTORIAL</span>
            <span className="start-tut-badge">Animated</span>
          </button>
        </div>
      </section>
    </main>
  );
};
