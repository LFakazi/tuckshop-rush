import React, { useEffect } from 'react';
import { STICKERS } from '../engine/cosmetics';
import { formatRand } from '../engine/mathEngine';
import { PERKS } from '../engine/perks';
import type { LanguageCode, LearnerProfile, LearnerSettings } from '../engine/types';
import { LANGUAGE_LABELS, t, type TranslationKey } from '../i18n/translations';

interface UnifiedMenuDrawerProps {
  isTitleScreen: boolean;
  profile: LearnerProfile;
  settings: LearnerSettings;
  dailyDate: string;
  isOnline: boolean;
  pendingSyncCount: number;
  activePerks: string[];
  onUpdateSettings: (patch: Partial<LearnerSettings>) => void;
  onToggleSum: () => void;
  onToggleCalm: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onChangeLang: (lang: LanguageCode) => void;
  onStartTutorial: () => void;
  onStartDaily: () => void;
  onOpenCustomizer: () => void;
  onOpenStickers: () => void;
  onOpenTeacher: () => void;
  onOpenTitle: () => void;
  onClose: () => void;
}

export const UnifiedMenuDrawer: React.FC<UnifiedMenuDrawerProps> = ({
  isTitleScreen,
  profile,
  settings,
  dailyDate,
  isOnline,
  pendingSyncCount,
  activePerks,
  onUpdateSettings,
  onToggleSum,
  onToggleCalm,
  onToggleMute,
  onToggleMusic,
  onChangeLang,
  onStartTutorial,
  onStartDaily,
  onOpenCustomizer,
  onOpenStickers,
  onOpenTeacher,
  onOpenTitle,
  onClose,
}) => {
  const lang = settings.language;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="menu-drawer-backdrop"
      role="presentation"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="menu-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Tuckshop Menu"
        data-testid="game-menu-drawer"
      >
        <div className="sheet-grab-bar" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 className="font-display sheet-title">☰ Tuckshop Menu</h2>
            <p className="menu-subtitle">
              {settings.nickname.trim() ? `Shopkeeper: ${settings.nickname.trim()}` : 'Explore, Customize & Settings'}
            </p>
          </div>
          <button
            type="button"
            className="btn sheet-close-btn"
            onClick={onClose}
            data-testid="btn-close-menu"
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        {/* Section 1: Collapsed Explore, Tutorial & Class Hubs */}
        <div className="sheet-section">
          <div className="section-micro-label">Explore &amp; Learn</div>
          <div className="menu-hubs-grid">
            <button
              type="button"
              className="menu-hub-card is-gold"
              onClick={() => {
                onClose();
                onStartTutorial();
              }}
              data-testid="btn-menu-tutorial"
            >
              <span className="menu-hub-icon" aria-hidden="true">🎓</span>
              <span className="menu-hub-text">
                <strong>Guided Tutorial</strong>
                <small>Animated Gogo lesson</small>
              </span>
            </button>

            <button
              type="button"
              className="menu-hub-card is-amber"
              onClick={() => {
                onClose();
                onStartDaily();
              }}
              data-testid="btn-daily-challenge"
              title={`Seeded Daily Challenge for ${dailyDate}`}
            >
              <span className="menu-hub-icon" aria-hidden="true">🏆</span>
              <span className="menu-hub-text">
                <strong>Daily Challenge</strong>
                <small>{dailyDate}</small>
              </span>
            </button>

            <button
              type="button"
              className="menu-hub-card is-sky"
              onClick={() => {
                onClose();
                onOpenCustomizer();
              }}
              data-testid="btn-open-customizer"
            >
              <span className="menu-hub-icon" aria-hidden="true">🎨</span>
              <span className="menu-hub-text">
                <strong>Shop Customizer</strong>
                <small className="tabular-nums">Treasury: {formatRand(profile.treasuryCents)}</small>
              </span>
            </button>

            <button
              type="button"
              className="menu-hub-card is-emerald"
              onClick={() => {
                onClose();
                onOpenStickers();
              }}
              data-testid="btn-open-stickers"
            >
              <span className="menu-hub-icon" aria-hidden="true">⭐</span>
              <span className="menu-hub-text">
                <strong>Sticker Book</strong>
                <small className="tabular-nums">
                  {profile.unlockedStickers.length}/{STICKERS.length} collected
                </small>
              </span>
            </button>
          </div>

          <button
            type="button"
            className="menu-teacher-bar"
            onClick={() => {
              onClose();
              onOpenTeacher();
            }}
            data-testid="btn-open-teacher"
          >
            <span className="menu-hub-icon" aria-hidden="true">📊</span>
            <span className="menu-hub-text">
              <strong>Teacher &amp; Class Hub</strong>
              <small>Skill mastery report, class leaderboard &amp; CSV export</small>
            </span>
            <span className="menu-chevron" aria-hidden="true">›</span>
          </button>
        </div>

        {/* Section 2: Classroom Code (Optional) */}
        <div className="sheet-section">
          <div className="menu-class-row">
            <label htmlFor="menu-class-code" className="section-micro-label">
              Class Code
            </label>
            <input
              id="menu-class-code"
              className="input-field menu-class-input"
              value={settings.classCode}
              maxLength={8}
              placeholder="e.g. GR4B"
              onChange={e =>
                onUpdateSettings({ classCode: e.target.value.toUpperCase().trim() })
              }
            />
          </div>
        </div>

        {/* Section 3: Gameplay, Sensory & Audio Toggles */}
        <div className="sheet-section">
          <div className="section-micro-label">Play, Sensory &amp; Audio</div>
          <div className="sheet-toggles-grid">
            <button
              type="button"
              className={`sheet-toggle-card ${!settings.showSumHelper ? 'is-on' : ''}`}
              onClick={onToggleSum}
              data-testid="btn-toggle-sum"
            >
              <span className="sheet-toggle-icon" aria-hidden="true">
                {settings.showSumHelper ? '🧮' : '🧠'}
              </span>
              <span className="sheet-toggle-text">
                <strong>{settings.showSumHelper ? t(lang, 'sum_on') : t(lang, 'mental_bonus')}</strong>
                <small>{settings.showSumHelper ? 'Shows running mat total' : 'Bonus tip for mental math'}</small>
              </span>
            </button>

            <button
              type="button"
              className={`sheet-toggle-card ${settings.calmMode ? 'is-on' : ''}`}
              onClick={onToggleCalm}
              data-testid="btn-toggle-calm"
            >
              <span className="sheet-toggle-icon" aria-hidden="true">🌿</span>
              <span className="sheet-toggle-text">
                <strong>{settings.calmMode ? t(lang, 'calm_on') : t(lang, 'calm_off')}</strong>
                <small>Gentle motion &amp; steady cues</small>
              </span>
            </button>

            <button
              type="button"
              className={`sheet-toggle-card ${settings.musicEnabled && !settings.muted ? 'is-amber' : ''}`}
              onClick={onToggleMusic}
              data-testid="btn-toggle-music"
            >
              <span className="sheet-toggle-icon" aria-hidden="true">
                {settings.musicEnabled && !settings.muted ? '🎵' : '🎶'}
              </span>
              <span className="sheet-toggle-text">
                <strong>Marimba: {settings.musicEnabled && !settings.muted ? 'ON' : 'OFF'}</strong>
                <small>SA marimba soundtrack</small>
              </span>
            </button>

            <button
              type="button"
              className={`sheet-toggle-card ${settings.muted ? '' : 'is-amber'}`}
              onClick={onToggleMute}
              data-testid="btn-toggle-mute"
            >
              <span className="sheet-toggle-icon" aria-hidden="true">
                {settings.muted ? '🔇' : '🔊'}
              </span>
              <span className="sheet-toggle-text">
                <strong>Sound: {settings.muted ? 'MUTED' : 'ON'}</strong>
                <small>Coins, shelf &amp; bag SFX</small>
              </span>
            </button>
          </div>
        </div>

        {/* Section 4: 5 SA CAPS Languages */}
        <div className="sheet-section">
          <div className="section-micro-label">Language (SA CAPS)</div>
          <div className="sheet-lang-row">
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map(code => (
              <button
                key={code}
                type="button"
                className={`sheet-lang-pill ${lang === code ? 'is-selected' : ''}`}
                onClick={() => onChangeLang(code)}
                data-testid={`lang-${code}`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>

        {/* Section 5: Active Perks Inspector */}
        {!isTitleScreen && activePerks.length > 0 && (
          <div className="sheet-section">
            <div className="section-micro-label">Active Shop Perks ({activePerks.length})</div>
            <div className="sheet-perks-list">
              {activePerks.map(pid => {
                const p = PERKS.find(x => x.id === pid);
                if (!p) return null;
                return (
                  <div
                    key={pid}
                    className="sheet-perk-row"
                    style={{ background: p.accentBg, borderColor: p.accentBorder }}
                  >
                    <span className="sheet-perk-icon">{p.icon}</span>
                    <div>
                      <strong>{t(lang, p.nameKey as TranslationKey)}</strong>
                      <small>{t(lang, p.descKey as TranslationKey)}</small>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer: Sync Status & Back to Start */}
        <div className="sheet-footer">
          <span
            className={`pill ${
              !isOnline ? 'pill-amber' : pendingSyncCount > 0 ? 'pill-sky' : 'pill-emerald'
            }`}
          >
            {!isOnline
              ? `📡 ${t(lang, 'offline_badge')}`
              : pendingSyncCount > 0
                ? `☁️ ${t(lang, 'syncing_badge')}`
                : `✓ ${t(lang, 'synced_badge')}`}
          </span>

          {!isTitleScreen && (
            <button
              type="button"
              className="btn btn-tactile btn-amber sheet-exit-btn"
              onClick={() => {
                onClose();
                onOpenTitle();
              }}
              data-testid="btn-menu"
            >
              🚪 Back to Start Window
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
