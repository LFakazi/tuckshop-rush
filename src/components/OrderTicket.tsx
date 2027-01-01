import React from 'react';
import { formatRand } from '../engine/mathEngine';
import { getPackedItemCounts } from '../engine/tutorialEngine';
import type { CustomerOrder, GradePhase, LanguageCode } from '../engine/types';
import { t } from '../i18n/translations';
import { SnackIcon } from './SnackIcon';

interface OrderTicketProps {
  order: CustomerOrder;
  nextOrder: CustomerOrder | null;
  packedItems: string[];
  grade: GradePhase;
  lang: LanguageCode;
  autoShowTotal: boolean;
  canSpeak: boolean;
  onHint: () => void;
  onSpeak: () => void;
}

export const OrderTicket: React.FC<OrderTicketProps> = ({
  order,
  nextOrder,
  packedItems,
  grade,
  lang,
  autoShowTotal,
  canSpeak,
  onHint,
  onSpeak,
}) => {
  const packedCounts = getPackedItemCounts(packedItems);
  const archetypeIcon = order.isVip
    ? '⭐'
    : order.archetype === 'rushed_commuter'
      ? '⏱️'
      : order.archetype === 'gogo_parent'
        ? '🧺'
        : '🎒';

  return (
    <section
      className={`order-strip ${grade === 'senior' ? 'receipt-style' : ''}`}
      aria-label="Customer Order"
      data-testid="order-ticket"
    >
      {/* Left/Center: Compact meta line + phase-adapted horizontal snack chips with live pack checkmarks */}
      <div className="order-strip-main">
        <div className="order-strip-meta">
          <span className="pill pill-ink order-meta-pill">
            {archetypeIcon} {order.puppet.name}
            {order.isTutorial ? '' : ` #${order.orderNumber}`}
          </span>
          {order.discountPct > 0 && (
            <span className="pill pill-rose order-meta-pill">
              −{order.discountPct}%{order.isDoubleDiscount ? ' 2.5×' : ''}
            </span>
          )}
          {grade === 'senior' && nextOrder && (
            <span className="pill order-next-pill" title={`Next: ${nextOrder.puppet.name}`}>
              👀 {nextOrder.puppet.name}
            </span>
          )}
        </div>

        {/* Phase-Adapted Items Rail with live 2-step pack progress */}
        <div className="order-strip-items">
          {grade === 'foundation' &&
            order.lines.map((line, idx) => {
              const have = packedCounts[line.item.id] || 0;
              const isDone = have >= line.qty;
              return (
                <div
                  className={`strip-item-chip ${isDone ? 'is-packed-done' : ''}`}
                  key={`${line.item.id}-${idx}`}
                >
                  <span className="strip-icons-row" aria-label={`${line.qty} ${line.item.name}`}>
                    {Array.from({ length: Math.min(line.qty, 3) }).map((_, i) => (
                      <SnackIcon key={i} itemId={line.item.id} size={22} />
                    ))}
                    {line.qty > 3 && <span className="strip-qty-more">+{line.qty - 3}</span>}
                  </span>
                  <span className="strip-item-price tabular-nums">
                    {line.qty > 1 ? `${line.qty}×` : ''}
                    {formatRand(line.unitPriceCents)}
                  </span>
                  <span className={`strip-pack-pill tabular-nums ${isDone ? 'is-done' : ''}`}>
                    {isDone ? '✓' : `${have}/${line.qty}`}
                  </span>
                </div>
              );
            })}

          {grade === 'intermediate' &&
            order.lines.map((line, idx) => {
              const have = packedCounts[line.item.id] || 0;
              const isDone = have >= line.qty;
              return (
                <div
                  className={`strip-item-chip ${isDone ? 'is-packed-done' : ''}`}
                  key={`${line.item.id}-${idx}`}
                >
                  <SnackIcon itemId={line.item.id} size={22} />
                  <div className="strip-item-col">
                    <span className="strip-item-price tabular-nums">
                      {line.qty}×{formatRand(line.unitPriceCents)}
                    </span>
                    <span className="array-dots" aria-hidden="true">
                      {Array.from({ length: Math.min(line.qty, 6) }).map((_, i) => (
                        <span
                          key={i}
                          className="array-dot"
                          style={{
                            background: i < have ? '#10b981' : line.item.accent,
                          }}
                        />
                      ))}
                    </span>
                  </div>
                  <span className={`strip-pack-pill tabular-nums ${isDone ? 'is-done' : ''}`}>
                    {isDone ? '✓' : `${have}/${line.qty}`}
                  </span>
                </div>
              );
            })}

          {grade === 'senior' &&
            (order.algebra ? (
              <div
                className={`strip-algebra-chip ${
                  (packedCounts[order.lines[0].item.id] || 0) >= order.lines[0].qty
                    ? 'is-packed-done'
                    : ''
                }`}
              >
                <SnackIcon itemId={order.lines[0].item.id} size={22} />
                <span className="tabular-nums font-display">
                  📐 {order.algebra.equation}
                </span>
                <span
                  className={`strip-pack-pill tabular-nums ${
                    (packedCounts[order.lines[0].item.id] || 0) >= order.lines[0].qty
                      ? 'is-done'
                      : ''
                  }`}
                >
                  {(packedCounts[order.lines[0].item.id] || 0) >= order.lines[0].qty
                    ? '✓'
                    : `${packedCounts[order.lines[0].item.id] || 0}/${order.lines[0].qty}`}
                </span>
              </div>
            ) : (
              order.lines.map((line, idx) => {
                const have = packedCounts[line.item.id] || 0;
                const isDone = have >= line.qty;
                return (
                  <div
                    className={`strip-item-chip ${isDone ? 'is-packed-done' : ''}`}
                    key={`${line.item.id}-${idx}`}
                  >
                    <SnackIcon itemId={line.item.id} size={20} />
                    <span className="strip-item-price tabular-nums">
                      {line.qty}×{formatRand(line.unitPriceCents)}
                    </span>
                    <span className={`strip-pack-pill tabular-nums ${isDone ? 'is-done' : ''}`}>
                      {isDone ? '✓' : `${have}/${line.qty}`}
                    </span>
                  </div>
                );
              })
            ))}
        </div>
      </div>

      {/* Right: Compact Total & Pays badges + Read / Hint icon buttons */}
      <div className="order-strip-right">
        <div className="order-strip-totals tabular-nums">
          <div className="mini-total-box">
            <span className="mini-total-label">Tot</span>
            <span className="mini-total-val font-display" data-testid="order-total">
              {autoShowTotal ? formatRand(order.finalTotalCents) : '?'}
            </span>
          </div>
          <div className="mini-total-box is-pays">
            <span className="mini-total-label">
              {t(lang, 'customer_pays').replace('Customer ', '')}
            </span>
            <span className="mini-total-val font-display" data-testid="customer-pays">
              {formatRand(order.paidCents)}
            </span>
          </div>
        </div>

        <div className="order-strip-actions">
          {grade === 'foundation' && canSpeak && (
            <button
              type="button"
              className="strip-icon-btn btn-sky"
              onClick={onSpeak}
              aria-label="Read order aloud"
              title={t(lang, 'btn_read_aloud')}
            >
              🗣️
            </button>
          )}
          <button
            type="button"
            className="strip-icon-btn btn-amber"
            onClick={onHint}
            data-testid="btn-hint"
            aria-label="Show hint"
            title={`${t(lang, 'btn_hint')} (H)`}
          >
            💡<span className="desktop-hotkey">H</span>
          </button>
        </div>
      </div>
    </section>
  );
};
