import React, { useEffect } from 'react';
import { PERKS } from '../engine/perks';
import type { LanguageCode } from '../engine/types';
import { LANGUAGE_LABELS, t, type TranslationKey } from '../i18n/translations';

interface SettingsSheetProps {
  isTitleScreen: boolean;
  showSumHelper: boolean;
  calmMode: boolean;
  muted: boolean;
  musicEnabled: boolean;
  lang: LanguageCode;
  isOnline: boolean;
  pendingSyncCount: number;
  activePerks: string[];
  onToggleSum: () => void;
  onToggleCalm: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onChangeLang: (lang: LanguageCode) => void;
  onOpenTitle: () => void;
  onClose: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  isTitleScreen,
  showSumHelper,
  calmMode,
  muted,
  musicEnabled,
  lang,
  isOnline,
  pendingSyncCount,
  activePerks,
  onToggleSum,
  onToggleCalm,
  onToggleMute,
  onToggleMusic,
  onChangeLang,
  onOpenTitle,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="settings-sheet-backdrop"
      role="presentation"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="settings-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Shop Settings"
        data-testid="settings-sheet"
      >
        <div className="sheet-grab-bar" aria-hidden="true" />
        <div className="sheet-head">
          <h2 className="font-display sheet-title">⚙️ Shop Settings</h2>
          <button
            type="button"
            className="btn sheet-close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>

        {/* 2x2 Tactile Toggle Grid */}
        <div className="sheet-toggles-grid">
          {!isTitleScreen && (
            <button
              type="button"
              className={`sheet-toggle-card ${!showSumHelper ? 'is-on' : ''}`}
              onClick={onToggleSum}
              data-testid="btn-toggle-sum"
            >
              <span className="sheet-toggle-icon" aria-hidden="true">
                {showSumHelper ? '🧮' : '🧠'}
              </span>
              <span className="sheet-toggle-text">
                <strong>{showSumHelper ? t(lang, 'sum_on') : t(lang, 'mental_bonus')}</strong>
                <small>{showSumHelper ? 'Shows running tray total' : 'Bonus tip for mental math'}</small>
              </span>
            </button>
          )}

          <button
            type="button"
            className={`sheet-toggle-card ${calmMode ? 'is-on' : ''}`}
            onClick={onToggleCalm}
            data-testid="btn-toggle-calm"
          >
            <span className="sheet-toggle-icon" aria-hidden="true">
              🌿
            </span>
            <span className="sheet-toggle-text">
              <strong>{calmMode ? t(lang, 'calm_on') : t(lang, 'calm_off')}</strong>
              <small>Gentle motion &amp; calm pacing</small>
            </span>
          </button>

          <button
            type="button"
            className={`sheet-toggle-card ${musicEnabled && !muted ? 'is-amber' : ''}`}
            onClick={onToggleMusic}
            data-testid="btn-toggle-music"
          >
            <span className="sheet-toggle-icon" aria-hidden="true">
              {musicEnabled && !muted ? '🎵' : '🎶'}
            </span>
            <span className="sheet-toggle-text">
              <strong>Marimba: {musicEnabled && !muted ? 'ON' : 'OFF'}</strong>
              <small>SA marimba soundtrack</small>
            </span>
          </button>

          <button
            type="button"
            className={`sheet-toggle-card ${muted ? '' : 'is-amber'}`}
            onClick={onToggleMute}
            data-testid="btn-toggle-mute"
          >
            <span className="sheet-toggle-icon" aria-hidden="true">
              {muted ? '🔇' : '🔊'}
            </span>
            <span className="sheet-toggle-text">
              <strong>Sound: {muted ? 'MUTED' : 'ON'}</strong>
              <small>Coins, bell &amp; paper bag SFX</small>
            </span>
          </button>
        </div>

        {/* 5-Language Pill Bar */}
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

        {/* Active Perks Inspector */}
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

        {/* Connection Status & Return to Shutters */}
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
              🚪 Close Shutters (Exit)
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
