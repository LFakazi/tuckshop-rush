import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { ActiveDragState } from '../engine/usePointerDrag';
import { CurrencyEmblem } from './CurrencyEmblem';
import { SnackIcon } from './SnackIcon';

interface DragGhostLayerProps {
  activeDrag: ActiveDragState | null;
}

/**
 * Full-screen non-interactive floating layer rendering the lifted snack or SA currency
 * sprite directly beneath the learner's finger/cursor during drag-and-drop.
 */
export const DragGhostLayer: React.FC<DragGhostLayerProps> = ({ activeDrag }) => {
  if (!activeDrag) return null;

  const { payload, x, y, overZone } = activeDrag;
  const isOver = overZone !== 'none';

  return (
    <div className="drag-ghost-layer" aria-hidden="true">
      <div
        className={`drag-ghost-token ${isOver ? 'is-over-target' : ''}`}
        style={{
          transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${isOver ? 1.18 : 1.08})`,
        }}
      >
        {payload.kind === 'snack' ? (
          <div className="drag-ghost-snack-pill">
            <SnackIcon itemId={payload.itemId} size={52} />
            <span className="drag-ghost-caption font-display">{payload.label}</span>
          </div>
        ) : payload.isCoin ? (
          <div className={`drag-ghost-coin coin-${payload.denomCents}`}>
            <CurrencyEmblem denomCents={payload.denomCents} />
            <span className="font-display tabular-nums">{formatRand(payload.denomCents)}</span>
          </div>
        ) : (
          <div className={`drag-ghost-note note-${payload.denomCents}`}>
            <CurrencyEmblem denomCents={payload.denomCents} />
            <span className="font-display tabular-nums">{formatRand(payload.denomCents)}</span>
          </div>
        )}

        {isOver && (
          <span className="drag-drop-badge font-display">
            {payload.kind === 'snack' ? '✓ Drop on Tray' : '✓ Drop on Mat'}
          </span>
        )}
      </div>
    </div>
  );
};
