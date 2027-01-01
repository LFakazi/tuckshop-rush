import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { LanguageCode } from '../engine/types';
import type { DragPayload } from '../engine/usePointerDrag';
import { t } from '../i18n/translations';
import { CurrencyEmblem } from './CurrencyEmblem';

interface CurrencyTillProps {
  visibleDenoms: number[];
  tray: number[];
  showSumHelper: boolean;
  lang: LanguageCode;
  guidedActive: boolean;
  disabled: boolean;
  calmMode?: boolean;
  needsPacking?: boolean;
  tutorialHighlightDenom?: number | null;
  tutorialHighlightGive?: boolean;
  onStartDrag: (e: React.PointerEvent, payload: DragPayload) => void;
  onAddDenom: (cents: number) => void;
  onRemoveAt: (index: number) => void;
  onUndo: () => void;
  onClear: () => void;
  onGive: () => void;
}

const HOTKEY_BY_DENOM: Record<number, string> = {
  50: '0',
  100: '1',
  200: '2',
  500: '3',
  1000: '4',
  2000: '5',
  5000: '6',
  10000: '7',
  20000: '8',
};

export const CurrencyTill: React.FC<CurrencyTillProps> = ({
  visibleDenoms,
  tray,
  showSumHelper,
  lang,
  guidedActive,
  disabled,
  calmMode = false,
  needsPacking = false,
  tutorialHighlightDenom = null,
  tutorialHighlightGive = false,
  onStartDrag,
  onAddDenom,
  onRemoveAt,
  onUndo,
  onClear,
  onGive,
}) => {
  const coins = visibleDenoms.filter(d => d <= 500);
  const notes = visibleDenoms.filter(d => d >= 1000);
  const traySumCents = tray.reduce((a, b) => a + b, 0);
  const noteCols = Math.min(Math.max(notes.length, 1), 3);

  const handleKeyboardDenom = (denom: number) => {
    if (!calmMode && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
    onAddDenom(denom);
  };

  return (
    <section
      className="cash-drawer-dock cash-drawer-bezel"
      aria-label="South African Wooden Cash Register Drawer"
    >
      {/* 1-Line Interactive Change Mat Tray Bar */}
      <div className="drawer-tray-bar">
        <span className="drawer-tray-icon" aria-hidden="true">🪙</span>
        <div className="change-tray-rail" data-testid="change-tray">
          {tray.length === 0 ? (
            <span className="tray-empty-hint">Drag or tap coins &amp; notes ↑</span>
          ) : (
            tray.map((denom, idx) => {
              const isCoin = denom <= 500;
              return (
                <button
                  key={`${denom}-${idx}`}
                  type="button"
                  className={`tray-token ${isCoin ? `is-coin coin-${denom}` : `is-note note-${denom}`}`}
                  onClick={() => onRemoveAt(idx)}
                  title="Tap to return to till"
                  aria-label={`Remove ${formatRand(denom)}`}
                >
                  {formatRand(denom)}
                </button>
              );
            })
          )}
        </div>
        <span className="tray-sum-pill font-display tabular-nums" data-testid="tray-sum">
          {showSumHelper || guidedActive ? formatRand(traySumCents) : `${tray.length}pc`}
        </span>
      </div>

      {/* Single-Row Recessed Felt Coin Rail (Drag or Tap!) */}
      <div className="felt-well felt-coins-well">
        <div
          className="coins-rail"
          style={{ gridTemplateColumns: `repeat(${Math.max(coins.length, 1)}, minmax(0, 1fr))` }}
        >
          {coins.map(denom => {
            const spotlight = tutorialHighlightDenom === denom;
            return (
              <button
                key={denom}
                type="button"
                disabled={disabled}
                className={`money-btn coin-btn coin-${denom} ${spotlight ? 'tutorial-spotlight' : ''}`}
                onPointerDown={e =>
                  onStartDrag(e, { kind: 'currency', denomCents: denom, isCoin: true })
                }
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleKeyboardDenom(denom);
                  }
                }}
                data-testid={`denom-${denom}`}
                aria-label={`Drag or tap ${formatRand(denom)} coin`}
              >
                <CurrencyEmblem denomCents={denom} />
                <span className="coin-label tabular-nums">{formatRand(denom)}</span>
                <span className="money-hotkey">[{HOTKEY_BY_DENOM[denom]}]</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 3-Column Spring-Clipped Banknote Grid (Drag or Tap!) */}
      <div className="felt-well felt-notes-well">
        <div
          className="notes-grid"
          style={{ gridTemplateColumns: `repeat(${noteCols}, minmax(0, 1fr))` }}
        >
          {notes.map(denom => {
            const spotlight = tutorialHighlightDenom === denom;
            return (
              <button
                key={denom}
                type="button"
                disabled={disabled}
                className={`money-btn note-btn note-${denom} ${spotlight ? 'tutorial-spotlight' : ''}`}
                onPointerDown={e =>
                  onStartDrag(e, { kind: 'currency', denomCents: denom, isCoin: false })
                }
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleKeyboardDenom(denom);
                  }
                }}
                data-testid={`denom-${denom}`}
                aria-label={`Drag or tap ${formatRand(denom)} banknote`}
              >
                <span className="note-clip-bar" aria-hidden="true" />
                <span className="note-inner">
                  <CurrencyEmblem denomCents={denom} />
                  <span className="note-label tabular-nums">{formatRand(denom)}</span>
                </span>
                <span className="money-hotkey">[{HOTKEY_BY_DENOM[denom]}]</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ergonomic Thumb-Zone Mechanical Register Keys */}
      <div className="action-row">
        <button
          type="button"
          className="btn btn-tactile action-btn action-icon"
          onClick={onUndo}
          disabled={disabled || tray.length === 0}
          data-testid="btn-undo"
          aria-label={t(lang, 'btn_undo')}
        >
          ⌫ <span className="action-label-hide-xs">{t(lang, 'btn_undo')}</span>
        </button>
        <button
          type="button"
          className="btn btn-tactile btn-danger action-btn action-icon"
          onClick={onClear}
          disabled={disabled || tray.length === 0}
          data-testid="btn-clear"
          aria-label={t(lang, 'btn_clear')}
        >
          ✕ <span className="action-label-hide-xs">{t(lang, 'btn_clear')}</span>
        </button>
        <button
          type="button"
          className={`btn btn-tactile btn-primary action-btn action-give ${
            tutorialHighlightGive ? 'tutorial-spotlight' : ''
          } ${needsPacking ? 'is-needs-packing' : ''}`}
          onClick={onGive}
          disabled={disabled}
          data-testid="btn-give"
        >
          {needsPacking ? '📦 Pack Order First' : `${t(lang, 'btn_give')} ✓`}
        </button>
      </div>
    </section>
  );
};
