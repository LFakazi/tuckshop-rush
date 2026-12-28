import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { LanguageCode, PerkDefinition } from '../engine/types';
import { t, type TranslationKey } from '../i18n/translations';

interface PerkDraftModalProps {
  day: number;
  dayEarningsCents: number;
  dayRentCents: number;
  bankCents: number;
  firstTryAccuracyPct: number;
  choices: PerkDefinition[];
  lang: LanguageCode;
  onSelectPerk: (perkId: string) => void;
}

export const PerkDraftModal: React.FC<PerkDraftModalProps> = ({
  day,
  dayEarningsCents,
  dayRentCents,
  bankCents,
  firstTryAccuracyPct,
  choices,
  lang,
  onSelectPerk,
}) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="draft-title">
      <div className="modal-panel wide">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <span className="pill pill-emerald">{t(lang, 'draft_badge')}</span>
            <h2
              id="draft-title"
              className="font-display"
              style={{ margin: '6px 0 0', fontSize: '1.65rem' }}
            >
              {t(lang, 'day_label')} {day} {t(lang, 'draft_title_prefix')}
            </h2>
          </div>
          <div style={{ textAlign: 'right' }} className="tabular-nums">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#57534e' }}>
              {t(lang, 'draft_surplus')}
            </div>
            <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: '#047857' }}>
              {formatRand(bankCents)}
            </div>
          </div>
        </div>

        <div className="summary-grid-3 tabular-nums" style={{ marginBottom: 16 }}>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'draft_earned')}</div>
            <div className="metric-val" style={{ color: '#047857' }}>
              {formatRand(dayEarningsCents)}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'draft_rent_paid')}</div>
            <div className="metric-val" style={{ color: '#be123c' }}>
              −{formatRand(dayRentCents)}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">{t(lang, 'draft_accuracy')}</div>
            <div className="metric-val" style={{ color: '#0369a1' }}>
              {firstTryAccuracyPct}%
            </div>
          </div>
        </div>

        <div className="selector-grid-3">
          {choices.map(perk => (
            <button
              key={perk.id}
              type="button"
              className="perk-card"
              onClick={() => onSelectPerk(perk.id)}
              data-testid={`perk-${perk.id}`}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '1.75rem' }}>{perk.icon}</span>
                  <span
                    className="pill"
                    style={{
                      background: perk.accentBg,
                      borderColor: perk.accentBorder,
                    }}
                  >
                    {perk.rarity}
                  </span>
                </div>
                <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                  {t(lang, perk.nameKey as TranslationKey)}
                </div>
                <p style={{ margin: '5px 0 0', fontSize: '0.78rem', fontWeight: 600, color: '#57534e', lineHeight: 1.38 }}>
                  {t(lang, perk.descKey as TranslationKey)}
                </p>
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#047857' }}>
                {t(lang, 'draft_select')}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
