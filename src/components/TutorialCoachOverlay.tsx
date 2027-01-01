import React, { useEffect, useState } from 'react';
import { getTutorialCoachMeta, type TutorialStep } from '../engine/tutorialEngine';

interface Point {
  x: number;
  y: number;
}

interface TutorialCoachOverlayProps {
  step: TutorialStep;
  traySumCents: number;
  calmMode: boolean;
  canSpeak: boolean;
  getDropZoneRect: (zone: 'tray' | 'mat') => { x: number; y: number; w: number; h: number } | null;
  onNext: () => void;
  onSkip: () => void;
  onSpeak: (text: string) => void;
}

/**
 * Active animated coaching overlay for Gogo Nomsa's 5-beat interactive tutorial.
 * Measures exact bounding boxes of shelf items, till coins, and counter drop zones
 * to animate a friendly ghost hand gliding along the real drag path.
 */
export const TutorialCoachOverlay: React.FC<TutorialCoachOverlayProps> = ({
  step,
  traySumCents,
  calmMode,
  canSpeak,
  getDropZoneRect,
  onNext,
  onSkip,
  onSpeak,
}) => {
  const meta = getTutorialCoachMeta(step, traySumCents);
  const [dragPath, setDragPath] = useState<{ from: Point; to: Point } | null>(null);

  useEffect(() => {
    if (!meta.dragFromTestId || !meta.dragToZone) {
      setDragPath(null);
      return;
    }

    const measure = () => {
      const fromEl = document.querySelector<HTMLElement>(`[data-testid="${meta.dragFromTestId}"]`);
      const toRect = getDropZoneRect(meta.dragToZone!);
      if (!fromEl || !toRect) {
        setDragPath(null);
        return;
      }
      const fr = fromEl.getBoundingClientRect();
      if (fr.width <= 0 || fr.height <= 0) {
        setDragPath(null);
        return;
      }
      setDragPath({
        from: { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 },
        to: { x: toRect.x + toRect.w / 2, y: toRect.y + toRect.h / 2 },
      });
    };

    measure();
    const timer = window.setInterval(measure, 220);
    window.addEventListener('resize', measure);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', measure);
    };
  }, [meta.dragFromTestId, meta.dragToZone, getDropZoneRect, step]);

  const dx = dragPath ? dragPath.to.x - dragPath.from.x : 0;
  const dy = dragPath ? dragPath.to.y - dragPath.from.y : 0;
  const midX = dragPath ? (dragPath.from.x + dragPath.to.x) / 2 - 18 : 0;
  const midY = dragPath ? (dragPath.from.y + dragPath.to.y) / 2 - 22 : 0;

  return (
    <>
      {/* Compact Non-Blocking Coaching Card tucked cleanly at top of playfield */}
      <aside
        className="tutorial-coach-card"
        role="status"
        aria-live="polite"
        data-testid="tutorial-coach-card"
      >
        <div className="tutorial-coach-top">
          <div className="tutorial-coach-avatar" aria-hidden="true">
            👵🏾
          </div>
          <div className="tutorial-coach-copy">
            <div className="tutorial-coach-meta-row">
              <span className="pill pill-gold tutorial-step-pill">
                🎓 Step {meta.stepIndex} of {meta.totalSteps}
              </span>
              <div className="tutorial-coach-mini-actions">
                {canSpeak && (
                  <button
                    type="button"
                    className="tutorial-mini-btn"
                    onClick={() => onSpeak(`${meta.title}. ${meta.body}`)}
                    aria-label="Read coaching instruction aloud"
                    title="Read aloud"
                  >
                    🗣️
                  </button>
                )}
                <button
                  type="button"
                  className="tutorial-skip-btn"
                  onClick={onSkip}
                  data-testid="btn-skip-tutorial"
                >
                  Skip
                </button>
              </div>
            </div>
            <strong className="font-display tutorial-coach-title">{meta.title}</strong>
            <p className="tutorial-coach-body">{meta.body}</p>
          </div>
        </div>

        {/* Visual Equation Showcase during Beat 3 (R10 - R6 = R4) */}
        {meta.showEquationBanner && (
          <div className="tutorial-equation-strip tabular-nums font-display">
            <span className="tut-eq-pill is-paid">Pays R10</span>
            <span className="tut-eq-op">−</span>
            <span className="tut-eq-pill is-cost">Vetkoek R6</span>
            <span className="tut-eq-op">=</span>
            <span className="tut-eq-pill is-change">Change R4</span>
          </div>
        )}

        {meta.ctaLabel && (
          <button
            type="button"
            className="btn btn-tactile btn-primary tutorial-cta-btn font-display"
            onClick={onNext}
            data-testid="btn-tutorial-next"
          >
            {meta.ctaLabel}
          </button>
        )}
      </aside>

      {/* Non-Interactive Animated Ghost-Hand Drag Trajectory */}
      {dragPath && (
        <div className="tutorial-drag-guide" aria-hidden="true" data-testid="tutorial-ghost-hand">
          <svg className="tutorial-drag-svg" width="100%" height="100%">
            <defs>
              <marker
                id="tut-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#facc15" stroke="#78350f" strokeWidth="1" />
              </marker>
            </defs>
            <path
              d={`M ${dragPath.from.x} ${dragPath.from.y} Q ${midX} ${midY} ${dragPath.to.x} ${dragPath.to.y}`}
              fill="none"
              stroke="#78350f"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="8 8"
              opacity="0.55"
            />
            <path
              d={`M ${dragPath.from.x} ${dragPath.from.y} Q ${midX} ${midY} ${dragPath.to.x} ${dragPath.to.y}`}
              fill="none"
              stroke="#facc15"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="8 8"
              markerEnd="url(#tut-arrow)"
            />
            <circle
              cx={dragPath.to.x}
              cy={dragPath.to.y}
              r="18"
              fill="rgba(250, 204, 21, 0.24)"
              stroke="#facc15"
              strokeWidth="2.5"
              className={calmMode ? '' : 'tutorial-target-pulse'}
            />
          </svg>

          {!calmMode && (
            <div
              className="tutorial-ghost-hand-icon"
              style={
                {
                  left: `${dragPath.from.x}px`,
                  top: `${dragPath.from.y}px`,
                  '--drag-dx': `${dx}px`,
                  '--drag-dy': `${dy}px`,
                } as React.CSSProperties
              }
            >
              👆
            </div>
          )}
        </div>
      )}
    </>
  );
};
