import React, { useEffect, useState } from 'react';
import { sound } from '../engine/audioEngine';
import { formatRand } from '../engine/mathEngine';
import type { CampaignDayEvent } from '../engine/types';

interface EndOfDayRitualModalProps {
  event: CampaignDayEvent;
  dayEarningsCents: number;
  dayRentCents: number;
  treasuryAfterCents: number;
  firstTryAccuracyPct: number;
  calmMode: boolean;
  onContinueToPerks: () => void;
}

export const EndOfDayRitualModal: React.FC<EndOfDayRitualModalProps> = ({
  event,
  dayEarningsCents,
  dayRentCents,
  treasuryAfterCents,
  firstTryAccuracyPct,
  calmMode,
  onContinueToPerks,
}) => {
  const surplusCents = Math.max(0, dayEarningsCents - dayRentCents);
  const [displayedPour, setDisplayedPour] = useState(calmMode ? dayRentCents : 0);
  const [stamped, setStamped] = useState(calmMode);

  useEffect(() => {
    if (calmMode) {
      sound.rentStamp();
      return;
    }

    let step = 0;
    const totalSteps = 12;
    const timer = window.setInterval(() => {
      step += 1;
      const frac = Math.min(1, step / totalSteps);
      setDisplayedPour(Math.round((dayRentCents * frac) / 50) * 50);
      sound.coinTick(step);
      if (step >= totalSteps) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          setStamped(true);
          sound.rentStamp();
        }, 160);
      }
    }, 65);

    return () => window.clearInterval(timer);
  }, [calmMode, dayRentCents]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ritual-title">
      <div className="modal-panel" style={{ maxWidth: 500, textAlign: 'center' }} data-testid="rent-ritual-modal">
        <div className="pill pill-amber" style={{ marginBottom: 8 }}>
          🌅 Sunset Closing Bell • {event.weekdayName}
        </div>
        <h2 id="ritual-title" className="font-display" style={{ margin: '0 0 12px', fontSize: '1.75rem' }}>
          {event.isBossDay ? '🏆 Week Champion Ledger!' : 'Settling Today’s Rent'}
        </h2>

        {/* Physical Landlord Rent Envelope */}
        <div className="rent-envelope">
          <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: '#78350f' }}>
            LANDLORD RENT ENVELOPE
          </div>
          <div className="font-display tabular-nums" style={{ fontSize: '2rem', fontWeight: 700, margin: '4px 0' }}>
            {formatRand(displayedPour)}{' '}
            <span style={{ fontSize: '1rem', color: '#78716c' }}>/ {formatRand(dayRentCents)}</span>
          </div>

          {stamped && (
            <div className="rent-paid-stamp font-display" data-testid="rent-paid-stamp">
              RENT PAID ✓
            </div>
          )}
        </div>

        <div className="summary-grid-3 tabular-nums" style={{ margin: '14px 0' }}>
          <div className="metric-box">
            <div className="metric-label">Shift Earned</div>
            <div className="metric-val" style={{ color: '#047857' }}>
              {formatRand(dayEarningsCents)}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Added to Treasury</div>
            <div className="metric-val" style={{ color: '#d97706' }}>
              +{formatRand(surplusCents)}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">1st-Try Acc.</div>
            <div className="metric-val" style={{ color: '#0369a1' }}>
              {firstTryAccuracyPct}%
            </div>
          </div>
        </div>

        {event.isBossDay && (
          <div className="hint-box" style={{ marginBottom: 12, background: '#fef9c3', borderColor: '#ca8a04' }}>
            🎉 You survived the entire School Week! <strong>Endless Mode (Day 6+)</strong> is unlocked — keep going or visit the Shop Customizer!
          </div>
        )}

        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#57534e', marginBottom: 12 }}>
          Total Persistent Treasury: <strong style={{ color: '#047857' }}>{formatRand(treasuryAfterCents)}</strong>
        </div>

        <button
          type="button"
          className="btn btn-tactile btn-primary font-display"
          style={{ width: '100%', minHeight: 52, fontSize: '1.15rem' }}
          disabled={!stamped}
          onClick={onContinueToPerks}
          data-testid="btn-proceed-to-perks"
        >
          Pick Shop Upgrade Perk →
        </button>
      </div>
    </div>
  );
};
