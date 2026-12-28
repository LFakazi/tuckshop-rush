import React, { useState } from 'react';
import { AWNING_STYLES, COUNTER_PETS, REGIONAL_THEMES } from '../engine/cosmetics';
import { formatRand } from '../engine/mathEngine';
import type {
  AwningStyleId,
  CounterPetId,
  LearnerProfile,
  RegionalThemeId,
} from '../engine/types';

interface ShopCustomizerModalProps {
  profile: LearnerProfile;
  onUnlockOrEquipTheme: (id: RegionalThemeId, priceCents: number) => void;
  onUnlockOrEquipPet: (id: CounterPetId, priceCents: number) => void;
  onUnlockOrEquipAwning: (id: AwningStyleId, priceCents: number) => void;
  onClose: () => void;
}

export const ShopCustomizerModal: React.FC<ShopCustomizerModalProps> = ({
  profile,
  onUnlockOrEquipTheme,
  onUnlockOrEquipPet,
  onUnlockOrEquipAwning,
  onClose,
}) => {
  const [tab, setTab] = useState<'themes' | 'pets' | 'awnings'>('themes');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="customizer-title">
      <div className="modal-panel wide" data-testid="shop-customizer-modal">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <div>
            <h2 id="customizer-title" className="font-display" style={{ margin: 0, fontSize: '1.55rem' }}>
              🎨 Tuckshop Customizer
            </h2>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#57534e' }}>
              Spend your banked Surplus Rands to transform your South African shop!
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pill pill-emerald tabular-nums" style={{ fontSize: '0.84rem', padding: '5px 11px' }}>
              💰 Treasury: {formatRand(profile.treasuryCents)}
            </span>
            <button type="button" className="btn btn-tactile" onClick={onClose}>
              ✕ Close
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${tab === 'themes' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('themes')}
          >
            🗺️ SA Regional Themes
          </button>
          <button
            type="button"
            className={`btn ${tab === 'pets' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('pets')}
          >
            🐱 Counter Companions
          </button>
          <button
            type="button"
            className={`btn ${tab === 'awnings' ? 'btn-active-toggle' : ''}`}
            onClick={() => setTab('awnings')}
          >
            ⛺ Awning Fabrics
          </button>
        </div>

        {tab === 'themes' && (
          <div className="selector-grid-2">
            {REGIONAL_THEMES.map(item => {
              const owned = profile.unlockedThemes.includes(item.id);
              const equipped = profile.equipped.theme === item.id;
              const canAfford = profile.treasuryCents >= item.priceCents;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`perk-card ${equipped ? 'choice-card selected' : ''}`}
                  disabled={!owned && !canAfford}
                  onClick={() => onUnlockOrEquipTheme(item.id, item.priceCents)}
                  data-testid={`theme-${item.id}`}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '1.6rem' }}>{item.icon}</span>
                      <span
                        className="pill"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatchPrimary}, ${item.swatchSecondary})`,
                          color: '#1e1b18',
                        }}
                      >
                        {equipped ? '✓ Equipped' : owned ? 'Owned' : formatRand(item.priceCents)}
                      </span>
                    </div>
                    <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#57534e', fontWeight: 600, marginTop: 4 }}>
                      {item.tagline}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: equipped ? '#047857' : owned ? '#0369a1' : canAfford ? '#b45309' : '#78716c' }}>
                    {equipped ? 'Active Backdrop' : owned ? 'Tap to Equip' : canAfford ? `Unlock for ${formatRand(item.priceCents)} →` : `Need ${formatRand(item.priceCents - profile.treasuryCents)} more`}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'pets' && (
          <div className="selector-grid-2">
            {COUNTER_PETS.map(item => {
              const owned = profile.unlockedPets.includes(item.id);
              const equipped = profile.equipped.pet === item.id;
              const canAfford = profile.treasuryCents >= item.priceCents;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`perk-card ${equipped ? 'choice-card selected' : ''}`}
                  disabled={!owned && !canAfford}
                  onClick={() => onUnlockOrEquipPet(item.id, item.priceCents)}
                  data-testid={`pet-${item.id}`}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '1.6rem' }}>{item.icon}</span>
                      <span className="pill pill-amber">
                        {equipped ? '✓ Equipped' : owned ? 'Owned' : formatRand(item.priceCents)}
                      </span>
                    </div>
                    <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#57534e', fontWeight: 600, marginTop: 4 }}>
                      {item.tagline}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: equipped ? '#047857' : owned ? '#0369a1' : canAfford ? '#b45309' : '#78716c' }}>
                    {equipped ? 'On Your Counter' : owned ? 'Tap to Place' : canAfford ? `Adopt for ${formatRand(item.priceCents)} →` : `Need ${formatRand(item.priceCents - profile.treasuryCents)} more`}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'awnings' && (
          <div className="selector-grid-2">
            {AWNING_STYLES.map(item => {
              const owned = profile.unlockedAwnings.includes(item.id);
              const equipped = profile.equipped.awning === item.id;
              const canAfford = profile.treasuryCents >= item.priceCents;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`perk-card ${equipped ? 'choice-card selected' : ''}`}
                  disabled={!owned && !canAfford}
                  onClick={() => onUnlockOrEquipAwning(item.id, item.priceCents)}
                  data-testid={`awning-${item.id}`}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '1.6rem' }}>{item.icon}</span>
                      <span
                        className="pill"
                        style={{
                          background: item.swatchPrimary,
                          color: '#ffffff',
                        }}
                      >
                        {equipped ? '✓ Equipped' : owned ? 'Owned' : formatRand(item.priceCents)}
                      </span>
                    </div>
                    <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#57534e', fontWeight: 600, marginTop: 4 }}>
                      {item.tagline}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: equipped ? '#047857' : owned ? '#0369a1' : canAfford ? '#b45309' : '#78716c' }}>
                    {equipped ? 'Hanging Above Shop' : owned ? 'Tap to Hang' : canAfford ? `Buy for ${formatRand(item.priceCents)} →` : `Need ${formatRand(item.priceCents - profile.treasuryCents)} more`}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
