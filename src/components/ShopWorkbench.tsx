import React from 'react';
import { formatRand } from '../engine/mathEngine';
import {
  getPackedItemCounts,
  getRemainingItemCounts,
  getRequiredItemCounts,
  getTotalOrderedCount,
  getVisibleShelfItems,
  isOrderFullyPacked,
} from '../engine/tutorialEngine';
import type { CustomerOrder, GradePhase, LanguageCode } from '../engine/types';
import type { DragPayload } from '../engine/usePointerDrag';
import { CurrencyTill } from './CurrencyTill';
import { SnackIcon } from './SnackIcon';

interface ShopWorkbenchProps {
  order: CustomerOrder | null;
  grade: GradePhase;
  lang: LanguageCode;
  activeTab: 'shelf' | 'till';
  onChangeTab: (tab: 'shelf' | 'till') => void;
  packedItems: string[];
  visibleDenoms: number[];
  tray: number[];
  showSumHelper: boolean;
  guidedActive: boolean;
  disabled: boolean;
  calmMode: boolean;
  tutorialHighlightSnackId?: string | null;
  tutorialHighlightDenom?: number | null;
  tutorialHighlightGive?: boolean;
  onStartDrag: (e: React.PointerEvent, payload: DragPayload) => void;
  onQuickTapSnack: (itemId: string) => void;
  onAddDenom: (cents: number) => void;
  onRemoveAt: (index: number) => void;
  onUndo: () => void;
  onClear: () => void;
  onGive: () => void;
}

/**
 * 2-Step Shopkeeper Workstation:
 * Step 1: Illustrated Tuckshop Display Shelf (drag/tap snacks onto counter tray)
 * Step 2: Wooden & Brass Cash Till (drag/tap SA coins & Big 5 notes onto counter mat)
 * Auto-switches tabs on portrait phones; renders side-by-side on wide desktops.
 */
export const ShopWorkbench: React.FC<ShopWorkbenchProps> = ({
  order,
  grade,
  lang,
  activeTab,
  onChangeTab,
  packedItems,
  visibleDenoms,
  tray,
  showSumHelper,
  guidedActive,
  disabled,
  calmMode,
  tutorialHighlightSnackId = null,
  tutorialHighlightDenom = null,
  tutorialHighlightGive = false,
  onStartDrag,
  onQuickTapSnack,
  onAddDenom,
  onRemoveAt,
  onUndo,
  onClear,
  onGive,
}) => {
  const shelfItems = getVisibleShelfItems(grade, order);
  const requiredCounts = getRequiredItemCounts(order);
  const packedCounts = getPackedItemCounts(packedItems);
  const remainingCounts = getRemainingItemCounts(order, packedItems);
  const totalNeeded = getTotalOrderedCount(order);
  const packedTotal = packedItems.length;
  const fullyPacked = isOrderFullyPacked(order, packedItems);
  const traySumCents = tray.reduce((a, b) => a + b, 0);

  const nextNeededEntry = Object.entries(remainingCounts)[0];
  const nextNeededItem = nextNeededEntry
    ? shelfItems.find(i => i.id === nextNeededEntry[0])
    : null;

  return (
    <section
      className="shop-workbench"
      aria-label="Tuckshop Shelf and Cash Till Workstation"
      data-testid="shop-workbench"
    >
      {/* Mobile 2-Step Tab Switcher (hidden on >=960px side-by-side desktop view) */}
      <div className="workbench-tabs" role="tablist" aria-label="Serving Steps">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'shelf'}
          className={`workbench-tab ${activeTab === 'shelf' ? 'is-active' : ''} ${
            fullyPacked ? 'is-complete' : ''
          }`}
          onClick={() => onChangeTab('shelf')}
          data-testid="tab-shelf"
        >
          <span className="wb-step-num">{fullyPacked ? '✓' : '1'}</span>
          <span className="wb-tab-label font-display">Tuckshop Shelf</span>
          <span className="wb-tab-badge tabular-nums">
            {packedTotal}/{totalNeeded}
          </span>
        </button>

        <span className="wb-tab-arrow" aria-hidden="true">→</span>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'till'}
          className={`workbench-tab ${activeTab === 'till' ? 'is-active' : ''} ${
            fullyPacked && activeTab !== 'till' && !calmMode ? 'is-ready-pulse' : ''
          }`}
          onClick={() => onChangeTab('till')}
          data-testid="tab-till"
        >
          <span className="wb-step-num">2</span>
          <span className="wb-tab-label font-display">Cash Till</span>
          <span className="wb-tab-badge tabular-nums">
            {showSumHelper || guidedActive ? formatRand(traySumCents) : `${tray.length}pc`}
          </span>
        </button>
      </div>

      {/* Dual-Column Container on Desktop, Active Tab Panel on Mobile */}
      <div className={`workbench-panels active-${activeTab}`}>
        {/* PANEL 1: Illustrated Tuckshop Display Shelf */}
        <div
          className="tuckshop-shelf-panel"
          role="tabpanel"
          aria-label="Tuckshop Display Shelf"
          data-testid="tuckshop-shelf"
        >
          <div className="shelf-helper-bar">
            {fullyPacked ? (
              <button
                type="button"
                className="shelf-ready-cta font-display"
                onClick={() => onChangeTab('till')}
              >
                ✓ Order on Counter! Open ② Cash Till →
              </button>
            ) : nextNeededItem && nextNeededEntry ? (
              <span className="shelf-prompt-text">
                <strong>Step 1:</strong> Drag{' '}
                <span className="shelf-prompt-highlight">
                  {nextNeededEntry[1]}× {nextNeededItem.name}
                </span>{' '}
                up to the counter tray (or tap)
              </span>
            ) : (
              <span className="shelf-prompt-text">Drag snacks up onto the counter tray!</span>
            )}
          </div>

          <div
            className={`shelf-cubbies-grid ${shelfItems.length <= 6 ? 'is-six' : 'is-nine'}`}
          >
            {shelfItems.map(item => {
              const needed = requiredCounts[item.id] || 0;
              const have = packedCounts[item.id] || 0;
              const isOrdered = needed > 0;
              const isDone = isOrdered && have >= needed;
              const isPendingOrder = isOrdered && have < needed;
              const isSpotlight = tutorialHighlightSnackId === item.id;
              const isChilled = !item.food;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  className={`shelf-cubby ${isChilled ? 'is-cooler' : 'is-wooden'} ${
                    isPendingOrder ? 'is-ordered' : ''
                  } ${isDone ? 'is-packed' : ''} ${isSpotlight ? 'tutorial-spotlight' : ''}`}
                  onPointerDown={e =>
                    onStartDrag(e, {
                      kind: 'snack',
                      itemId: item.id,
                      label: item.name,
                      priceCents: item.basePriceCents,
                    })
                  }
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onQuickTapSnack(item.id);
                    }
                  }}
                  data-testid={`shelf-item-${item.id}`}
                  aria-label={`Serve ${item.name} (${formatRand(item.basePriceCents)})`}
                >
                  {isOrdered && (
                    <span
                      className={`cubby-order-badge tabular-nums ${isDone ? 'is-done' : ''}`}
                    >
                      {isDone ? '✓' : `${have}/${needed}`}
                    </span>
                  )}
                  <span className="cubby-sprite" aria-hidden="true">
                    <SnackIcon itemId={item.id} size={shelfItems.length <= 6 ? 38 : 30} />
                  </span>
                  <span className="cubby-meta">
                    <span className="cubby-name">{item.name}</span>
                    <span className="cubby-price tabular-nums">
                      {formatRand(item.basePriceCents)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PANEL 2: Draggable Wooden & Brass Cash Till */}
        <div className="workbench-till-panel" role="tabpanel" aria-label="Wooden Cash Till">
          <CurrencyTill
            visibleDenoms={visibleDenoms}
            tray={tray}
            showSumHelper={showSumHelper}
            lang={lang}
            guidedActive={guidedActive}
            disabled={disabled}
            calmMode={calmMode}
            needsPacking={!fullyPacked}
            tutorialHighlightDenom={tutorialHighlightDenom}
            tutorialHighlightGive={tutorialHighlightGive}
            onStartDrag={onStartDrag}
            onAddDenom={onAddDenom}
            onRemoveAt={onRemoveAt}
            onUndo={onUndo}
            onClear={onClear}
            onGive={onGive}
          />
        </div>
      </div>
    </section>
  );
};
