import React from 'react';
import { STICKERS } from '../engine/cosmetics';

interface StickerBookModalProps {
  unlockedStickers: string[];
  onClose: () => void;
}

export const StickerBookModal: React.FC<StickerBookModalProps> = ({
  unlockedStickers,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="stickers-title">
      <div className="modal-panel wide corkboard-panel" data-testid="sticker-book-modal">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h2 id="stickers-title" className="font-display" style={{ margin: 0, fontSize: '1.55rem', color: '#fff8ed' }}>
              📌 Tuckshop Trophy &amp; Sticker Corkboard
            </h2>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fef08a' }}>
              Collected {unlockedStickers.length} of {STICKERS.length} Mzansi Shopkeeper Stickers
            </div>
          </div>
          <button type="button" className="btn btn-tactile" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="stickers-grid">
          {STICKERS.map(st => {
            const earned = unlockedStickers.includes(st.id);
            return (
              <div
                key={st.id}
                className={`sticker-note ${earned ? 'earned' : 'locked'}`}
                style={{ background: earned ? st.color : '#e7e5e4' }}
              >
                <div className="sticker-pin" aria-hidden="true" />
                <div style={{ fontSize: '1.85rem', filter: earned ? 'none' : 'grayscale(1) opacity(0.45)' }}>
                  {st.icon}
                </div>
                <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 700, marginTop: 4 }}>
                  {st.title}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#44403c', marginTop: 2, lineHeight: 1.3 }}>
                  {st.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
