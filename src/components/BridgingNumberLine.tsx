import React from 'react';
import { formatRand } from '../engine/mathEngine';
import type { CustomerOrder, LanguageCode } from '../engine/types';
import { t } from '../i18n/translations';

interface BridgingNumberLineProps {
  order: CustomerOrder;
  currentTrayCents: number;
  lang: LanguageCode;
}

export const BridgingNumberLine: React.FC<BridgingNumberLineProps> = ({
  order,
  currentTrayCents,
  lang,
}) => {
  const steps = order.bridgingSteps;
  const target = order.expectedChangeCents;
  const isMatched = currentTrayCents === target;
  const isOver = currentTrayCents > target;

  const points = [order.finalTotalCents, ...steps.map(s => s.toCents)];
  const svgW = Math.max(340, points.length * 108);
  const svgH = 74;
  const padX = 36;
  const lineY = 50;
  const spanX = points.length > 1 ? (svgW - padX * 2) / (points.length - 1) : 0;

  let cumJump = 0;

  return (
    <section
      className="guided-card guided-overlay-sheet"
      aria-live="polite"
      data-testid="guided-retry-coach"
    >
      <div className="guided-head">
        <div>
          <div className="guided-title">🧭 {t(lang, 'guided_title')}</div>
          <div className="guided-sub">{t(lang, 'guided_subtitle')}</div>
        </div>
        <span className="pill pill-sky tabular-nums">
          {t(lang, 'guided_target')}: {formatRand(target)}
        </span>
      </div>

      {order.algebra && (
        <div className="guided-formula-strip">
          📐 {order.algebra.equation} → {order.algebra.step1} → <strong>{order.algebra.solution}</strong>
        </div>
      )}

      {order.discountPct > 0 && (
        <div className="guided-formula-strip is-sale">
          🏷️ {formatRand(order.rawTotalCents)} − {order.discountPct}% = <strong>{formatRand(order.finalTotalCents)}</strong>
        </div>
      )}

      {steps.length === 0 ? (
        <div className="guided-zero-box">
          ✓ {t(lang, 'guided_exact_zero')}
        </div>
      ) : (
        <div className="guided-svg-wrap">
          <svg
            width="100%"
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ display: 'block', maxHeight: 74 }}
            role="img"
            aria-label={`Number line from ${formatRand(order.finalTotalCents)} to ${formatRand(order.paidCents)}`}
          >
            <line
              x1={padX}
              y1={lineY}
              x2={svgW - padX}
              y2={lineY}
              stroke="#1e1b18"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {steps.map((step, idx) => {
              const x1 = padX + idx * spanX;
              const x2 = padX + (idx + 1) * spanX;
              const midX = (x1 + x2) / 2;
              const arcPeakY = 14;
              cumJump += step.jumpCents;
              const reached = currentTrayCents >= cumJump && !isOver;
              const arcColor = reached ? '#059669' : '#0284c7';

              return (
                <g key={`${step.fromCents}-${step.toCents}`}>
                  <path
                    d={`M ${x1} ${lineY - 4} Q ${midX} ${arcPeakY} ${x2} ${lineY - 4}`}
                    fill="none"
                    stroke={arcColor}
                    strokeWidth={reached ? '3.5' : '2.8'}
                    strokeDasharray={reached ? undefined : '6 4'}
                  />
                  <polygon
                    points={`${x2},${lineY - 4} ${x2 - 7},${lineY - 11} ${x2 - 2},${lineY - 13}`}
                    fill={arcColor}
                  />
                  <rect
                    x={midX - 26}
                    y={2}
                    width="52"
                    height="20"
                    rx="10"
                    fill={reached ? '#d1fae5' : '#e0f2fe'}
                    stroke={arcColor}
                    strokeWidth="2"
                  />
                  <text
                    x={midX}
                    y={16}
                    textAnchor="middle"
                    fontFamily="Fredoka, Inter, sans-serif"
                    fontWeight="700"
                    fontSize="11.5"
                    fill={reached ? '#065f46' : '#0c4a6e'}
                  >
                    +{formatRand(step.jumpCents)}
                  </text>
                </g>
              );
            })}

            {points.map((pt, idx) => {
              const x = padX + idx * spanX;
              const isStart = idx === 0;
              const isEnd = idx === points.length - 1;
              return (
                <g key={`${pt}-${idx}`}>
                  <circle
                    cx={x}
                    cy={lineY}
                    r={isStart || isEnd ? 6.5 : 5}
                    fill={isEnd ? '#10b981' : isStart ? '#f59e0b' : '#ffffff'}
                    stroke="#1e1b18"
                    strokeWidth="2.2"
                  />
                  <text
                    x={x}
                    y={lineY + 18}
                    textAnchor="middle"
                    fontFamily="Fredoka, Inter, sans-serif"
                    fontWeight="700"
                    fontSize="12"
                    fill="#1e1b18"
                  >
                    {formatRand(pt)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="guided-footer">
        <span style={{ color: isMatched ? '#047857' : isOver ? '#b91c1c' : '#0369a1' }}>
          {isMatched
            ? `✓ ${t(lang, 'guided_ready')}`
            : isOver
              ? `Too much by ${formatRand(currentTrayCents - target)} — tap Undo!`
              : `${t(lang, 'guided_almost')} (${formatRand(currentTrayCents)} / ${formatRand(target)})`}
        </span>
      </div>
    </section>
  );
};
