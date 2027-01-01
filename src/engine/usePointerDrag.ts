import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export type DragPayload =
  | {
      kind: 'snack';
      itemId: string;
      label: string;
      priceCents: number;
    }
  | {
      kind: 'currency';
      denomCents: number;
      isCoin: boolean;
    };

export interface ActiveDragState {
  payload: DragPayload;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  isDragging: boolean;
  overZone: 'none' | 'tray' | 'mat';
}

interface UsePointerDragOptions {
  stageRef: React.RefObject<HTMLCanvasElement | null>;
  disabled: boolean;
  onTap: (payload: DragPayload) => void;
  onDrop: (payload: DragPayload, clientPos: { x: number; y: number }) => void;
  onHoverZoneChange?: (zone: 'none' | 'tray' | 'mat', hovering: boolean) => void;
}

const DRAG_THRESHOLD_PX = 8;

/**
 * Unified Pointer Events hook enabling smooth Drag-First + Tap-Friendly Hybrid
 * controls across touch screens and desktop mouse without HTML5 drag quirks.
 */
export function usePointerDrag({
  stageRef,
  disabled,
  onTap,
  onDrop,
  onHoverZoneChange,
}: UsePointerDragOptions) {
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const dragRef = useRef<ActiveDragState | null>(null);

  const onTapRef = useRef(onTap);
  const onDropRef = useRef(onDrop);
  const onHoverRef = useRef(onHoverZoneChange);
  onTapRef.current = onTap;
  onDropRef.current = onDrop;
  onHoverRef.current = onHoverZoneChange;

  const isOverStage = useCallback(
    (clientX: number, clientY: number): boolean => {
      const el = stageRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      // Slightly generous bottom/side forgiveness (+22px) so small fingers dropping on counter rim always land cleanly
      return (
        clientX >= rect.left - 14 &&
        clientX <= rect.right + 14 &&
        clientY >= rect.top - 10 &&
        clientY <= rect.bottom + 26
      );
    },
    [stageRef]
  );

  const clearDrag = useCallback(() => {
    dragRef.current = null;
    setActiveDrag(null);
    onHoverRef.current?.('none', false);
  }, []);

  useEffect(() => {
    if (disabled && dragRef.current) {
      clearDrag();
    }
  }, [disabled, clearDrag]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;

      const dx = e.clientX - cur.startX;
      const dy = e.clientY - cur.startY;
      const dist = Math.hypot(dx, dy);
      const nowDragging = cur.isDragging || dist >= DRAG_THRESHOLD_PX;
      const liftY = e.pointerType === 'touch' ? 30 : 8;
      const over = nowDragging && isOverStage(e.clientX, e.clientY);
      const targetZone = cur.payload.kind === 'snack' ? 'tray' : 'mat';
      const overZone = over ? targetZone : 'none';

      if (nowDragging) {
        onHoverRef.current?.(targetZone, over);
      }

      const next: ActiveDragState = {
        ...cur,
        x: e.clientX,
        y: e.clientY - liftY,
        isDragging: nowDragging,
        overZone,
      };
      dragRef.current = next;
      if (nowDragging) {
        setActiveDrag(next);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;

      const over = isOverStage(e.clientX, e.clientY);
      const payload = cur.payload;
      const wasDragging = cur.isDragging;
      clearDrag();

      if (!wasDragging) {
        onTapRef.current(payload);
      } else if (over) {
        onDropRef.current(payload, { x: e.clientX, y: e.clientY });
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;
      clearDrag();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [isOverStage, clearDrag]);

  const startPointer = useCallback(
    (e: React.PointerEvent, payload: DragPayload) => {
      if (disabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const liftY = e.pointerType === 'touch' ? 30 : 8;
      const initial: ActiveDragState = {
        payload,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY - liftY,
        isDragging: false,
        overZone: 'none',
      };
      dragRef.current = initial;
    },
    [disabled]
  );

  return {
    activeDrag: activeDrag?.isDragging ? activeDrag : null,
    startPointer,
  };
}
