import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { CampaignDayEvent, ShiftMode } from '../engine/types';

interface MorningGazetteModalProps {
  event: CampaignDayEvent;
  dayRentCents: number;
  mode: ShiftMode;
  isDailyChallenge: boolean;
  showTutorialHint: boolean;
  onBeginShift: () => void;
}

export const MorningGazetteModal: React.FC<MorningGazetteModalProps> = ({
  event,
  dayRentCents,
  mode,
  isDailyChallenge,
  showTutorialHint,
  onBeginShift,
}) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gazette-title">
      <div className="modal-panel gazette-paper" data-testid="morning-gazette">
        <div className="gazette-masthead">
          <span>📰 THE TUCKSHOP DAILY GAZETTE</span>
          <span>
            {isDailyChallenge ? '🏆 DAILY EDITION' : `DAY ${event.dayNumber} • ${event.weekdayName.toUpperCase()}`}
          </span>
        </div>

        <div style={{ textAlign: 'center', margin: '12px 0' }}>
          <div style={{ fontSize: '2.3rem', lineHeight: 1 }}>
            {event.weather === 'rain'
              ? '🌧️'
              : event.weather === 'sports'
                ? '🏅'
                : event.weather === 'golden_market'
                  ? '🎉'
                  : '🌅'}
          </div>
          <h2 id="gazette-title" className="font-display" style={{ margin: '6px 0 4px', fontSize: '1.75rem' }}>
            {event.weekdayName}: {event.headline}
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600, color: '#44403c', lineHeight: 1.45 }}>
            {event.subheadline}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <span className="pill pill-amber" style={{ fontSize: '0.78rem', padding: '4px 10px' }}>
            {event.twistBadge}
          </span>
          <span className="pill pill-emerald tabular-nums" style={{ fontSize: '0.78rem', padding: '4px 10px' }}>
            💰 {mode === 'cozy' ? 'Daylight Goal' : 'Daily Rent'}: {formatRand(dayRentCents)}
          </span>
        </div>

        {showTutorialHint && (
          <div className="hint-box" style={{ marginBottom: 14, textAlign: 'center' }}>
            🧺 <strong>Gogo Nomsa</strong> is first in line to warm up the till with you!
          </div>
        )}

        <button
          type="button"
          className="btn btn-tactile btn-primary font-display"
          style={{ width: '100%', minHeight: 54, fontSize: '1.2rem' }}
          onClick={onBeginShift}
          data-testid="btn-ring-bell"
        >
          🔔 Ring Morning Bell &amp; Serve! →
        </button>
      </div>
    </div>
  );
};
