import React, { useState } from 'react';
import { STICKERS } from '../engine/cosmetics';
import { formatRand } from '../engine/mathEngine';
import type { GradePhase, LearnerProfile, LearnerSettings, ShiftMode } from '../engine/types';
import { t } from '../i18n/translations';

interface TitleWorldOverlayProps {
  profile: LearnerProfile;
  settings: LearnerSettings;
  dailyDate: string;
  onUpdateSettings: (patch: Partial<LearnerSettings>) => void;
  onPullShutterOpen: (isDaily: boolean) => void;
  onOpenCustomizer: () => void;
  onOpenStickers: () => void;
  onOpenTeacher: () => void;
}

export const TitleWorldOverlay: React.FC<TitleWorldOverlayProps> = ({
  profile,
  settings,
  dailyDate,
  onUpdateSettings,
  onPullShutterOpen,
  onOpenCustomizer,
  onOpenStickers,
  onOpenTeacher,
}) => {
  const [showProfileModal, setShowProfileModal] = useState(false);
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
    <>
      <section className="title-dock card" aria-label="Tuckshop Opening Controls">
        {/* Row 1: Segmented CAPS Phase Bar */}
        <div className="seg-bar-3" role="group" aria-label="Select CAPS Grade Phase">
          {(
            [
              { id: 'foundation', title: t(lang, 'grade_foundation'), sub: 'Ages 6–9' },
              { id: 'intermediate', title: t(lang, 'grade_intermediate'), sub: 'Ages 10–12' },
              { id: 'senior', title: t(lang, 'grade_senior'), sub: 'Ages 13–15' },
            ] as const
          ).map(opt => (
            <button
              key={opt.id}
              type="button"
              className={`seg-btn ${settings.grade === opt.id ? 'is-active' : ''}`}
              onClick={() => handleSelectGrade(opt.id)}
              data-testid={`grade-${opt.id}`}
            >
              <strong className="font-display">{opt.title}</strong>
              <small>{opt.sub}</small>
            </button>
          ))}
        </div>

        {/* Row 2: Segmented Pacing + Optional Senior Rush Hour + Learner ID Chip */}
        <div className="title-row-2">
          <div className="seg-bar-2" role="group" aria-label="Select Shift Pacing">
            <button
              type="button"
              className={`seg-btn seg-mode ${settings.mode === 'cozy' ? 'is-cozy' : ''}`}
              onClick={() => onUpdateSettings({ mode: 'cozy' })}
              data-testid="mode-cozy"
            >
              ☀️ Cozy
            </button>
            <button
              type="button"
              className={`seg-btn seg-mode ${settings.mode === 'rush' ? 'is-rush' : ''}`}
              onClick={() => onUpdateSettings({ mode: 'rush' })}
              data-testid="mode-rush"
            >
              ⚡ Rush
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

          <button
            type="button"
            className="seg-profile-btn"
            onClick={() => setShowProfileModal(true)}
            data-testid="btn-edit-profile"
            aria-label="Edit learner name and class code"
          >
            🪪 {settings.nickname ? settings.nickname.slice(0, 8) : 'Learner'}
          </button>
        </div>

        {/* Row 3: Primary Metallic Shutter Handle CTA */}
        <button
          type="button"
          className="shutter-pull-btn font-display"
          onClick={() => onPullShutterOpen(false)}
          data-testid="btn-start-run"
        >
          <span className="shutter-pull-icon" aria-hidden="true">
            ⬆️
          </span>
          <span>PULL SHUTTER — {t(lang, 'btn_open_shop').toUpperCase()}</span>
        </button>

        {/* Row 4: 4-Icon Bottom Hub Dock */}
        <div className="title-hub-dock">
          <button
            type="button"
            className="dock-tile dock-amber"
            onClick={() => onPullShutterOpen(true)}
            data-testid="btn-daily-challenge"
            title={`Seeded Daily Challenge for ${dailyDate}`}
          >
            <span className="dock-icon" aria-hidden="true">🏆</span>
            <span className="dock-label">Daily</span>
          </button>

          <button
            type="button"
            className="dock-tile dock-sky"
            onClick={onOpenCustomizer}
            data-testid="btn-open-customizer"
          >
            <span className="dock-icon" aria-hidden="true">🎨</span>
            <span className="dock-label tabular-nums">{formatRand(profile.treasuryCents)}</span>
          </button>

          <button
            type="button"
            className="dock-tile dock-yellow"
            onClick={onOpenStickers}
            data-testid="btn-open-stickers"
          >
            <span className="dock-icon" aria-hidden="true">⭐</span>
            <span className="dock-label tabular-nums">
              {profile.unlockedStickers.length}/{STICKERS.length}
            </span>
          </button>

          <button
            type="button"
            className="dock-tile"
            onClick={onOpenTeacher}
            data-testid="btn-open-teacher"
          >
            <span className="dock-icon" aria-hidden="true">📊</span>
            <span className="dock-label">Class</span>
          </button>
        </div>
      </section>

      {/* Lightweight Profile Modal so typing never breaks Title zero-scroll */}
      {showProfileModal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={e => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 400 }} role="dialog" aria-modal="true">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
                🪪 Learner Card
              </h2>
              <button type="button" className="btn" onClick={() => setShowProfileModal(false)}>
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="section-micro-label" style={{ marginBottom: 4 }}>Learner Nickname</div>
                <input
                  className="input-field"
                  value={settings.nickname}
                  maxLength={18}
                  placeholder="e.g. Thabo"
                  onChange={e => onUpdateSettings({ nickname: e.target.value })}
                />
              </div>
              <div>
                <div className="section-micro-label" style={{ marginBottom: 4 }}>Class Code (Optional)</div>
                <input
                  className="input-field"
                  value={settings.classCode}
                  maxLength={8}
                  placeholder="e.g. GR4B"
                  onChange={e => onUpdateSettings({ classCode: e.target.value.toUpperCase().trim() })}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                <span className="pill pill-emerald tabular-nums">
                  💰 Treasury: {formatRand(profile.treasuryCents)}
                </span>
                <span className="pill pill-amber">
                  🏆 Best: Day {profile.bestDayByGrade[settings.grade] || 0}
                </span>
                {profile.campaignWeeksCleared > 0 && (
                  <span className="pill pill-gold">
                    👑 {profile.campaignWeeksCleared}× Champ
                  </span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-tactile btn-primary"
                style={{ minHeight: 48, marginTop: 6 }}
                onClick={() => setShowProfileModal(false)}
              >
                Done ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
