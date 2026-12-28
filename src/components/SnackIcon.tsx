import React from 'react';

interface SnackIconProps {
  itemId: string;
  size?: number;
}

/**
 * Cel-shaded SVG icons matching client/src/engine/sprites/snacks.ts 1:1
 * so counter snacks and order-strip icons feel unified and crisp at any DPI.
 */
export const SnackIcon: React.FC<SnackIconProps> = ({ itemId, size = 32 }) => {
  switch (itemId) {
    case 'vetkoek':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="30" rx="11.5" ry="2.8" fill="rgba(30,27,24,0.22)" />
          <ellipse cx="18" cy="20" rx="13.5" ry="10" fill="#d97706" stroke="#1e1b18" strokeWidth="2.2" />
          <ellipse cx="17.2" cy="18.4" rx="11.2" ry="7.4" fill="#f59e0b" />
          <ellipse cx="19.5" cy="22.4" rx="9" ry="3.2" fill="#78350f" stroke="#451a03" strokeWidth="1.2" />
          <circle cx="15.5" cy="22" r="1.4" fill="#4ade80" />
          <circle cx="22.5" cy="21.8" r="1.2" fill="#4ade80" />
          <ellipse cx="13.5" cy="14.5" rx="5.2" ry="2.3" fill="#fef08a" transform="rotate(-14 13.5 14.5)" />
          <ellipse cx="11.8" cy="13.5" rx="2" ry="0.9" fill="#ffffff" opacity="0.7" transform="rotate(-14 11.8 13.5)" />
        </svg>
      );
    case 'chips':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="32" rx="10" ry="2.4" fill="rgba(30,27,24,0.22)" />
          <path
            d="M8 5 L12 3 L16 5 L20 3 L24 5 L28 3 L29 31 L24 33 L20 31 L16 33 L12 31 L8 33 Z"
            fill="#dc2626"
            stroke="#1e1b18"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="23" y="6" width="4.5" height="24" fill="#b91c1c" />
          <path d="M8.5 17 L27.5 11 L27.5 22 L8.5 28 Z" fill="#fde047" stroke="#1e1b18" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="18" cy="19.5" rx="4.2" ry="3" fill="#f59e0b" stroke="#78350f" strokeWidth="1.1" transform="rotate(-12 18 19.5)" />
          <line x1="11.5" y1="8" x2="11.5" y2="27" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'juice':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="32" rx="10" ry="2.4" fill="rgba(30,27,24,0.22)" />
          <path d="M21 10 L24 3 L29 4.5" fill="none" stroke="#1e1b18" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 10 L24 3 L29 4.5" fill="none" stroke="#fef2f2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 10 L24 3 L29 4.5" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeDasharray="2.2 2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="8.5" y="9.5" width="19" height="22" rx="2.8" fill="#f59e0b" stroke="#1e1b18" strokeWidth="2.1" />
          <rect x="21.5" y="10.5" width="5.2" height="20" fill="#d97706" />
          <path d="M8.5 9.5 L14 5.5 L27.5 9.5 Z" fill="#fde68a" stroke="#1e1b18" strokeWidth="1.9" strokeLinejoin="round" />
          <ellipse cx="17" cy="21.5" rx="5.2" ry="4.4" fill="#fef08a" stroke="#b45309" strokeWidth="1.3" transform="rotate(-18 17 21.5)" />
          <ellipse cx="20.5" cy="17.2" rx="3" ry="1.5" fill="#16a34a" transform="rotate(-32 20.5 17.2)" />
          <line x1="11.2" y1="12.5" x2="11.2" y2="28.5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'samoosa':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="30" rx="12" ry="2.6" fill="rgba(30,27,24,0.22)" />
          <path d="M18 5 L31.5 28.5 L4.5 28.5 Z" fill="#d97706" stroke="#1e1b18" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 8.5 L27.2 25.5 L7.8 25.5 Z" fill="#f59e0b" />
          <line x1="11.2" y1="17.5" x2="26.4" y2="26.2" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="15.5" cy="19.2" r="2.1" fill="#fde047" />
          <circle cx="21" cy="22" r="1.4" fill="#fde047" />
          <circle cx="17.5" cy="13.8" r="1.5" fill="#fde047" />
        </svg>
      );
    case 'pie':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="29.5" rx="13" ry="2.8" fill="rgba(30,27,24,0.22)" />
          <rect x="4" y="10.5" width="28" height="18" rx="7.5" fill="#a16207" stroke="#1e1b18" strokeWidth="2.2" />
          <ellipse cx="18" cy="17" rx="11.5" ry="6.8" fill="#eab308" />
          <path d="M9 25.5 L9.8 27.8 M13.5 25.5 L14.3 27.8 M18 25.5 L18.8 27.8 M22.5 25.5 L23.3 27.8 M27 25.5 L27.8 27.8" stroke="#713f12" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13.2 14.5 L22.2 20 M22.8 14.5 L13.8 20" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="12.5" cy="14" rx="4" ry="1.7" fill="#fef9c3" opacity="0.72" transform="rotate(-14 12.5 14)" />
        </svg>
      );
    case 'fizz':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="32" rx="6" ry="2" fill="rgba(30,27,24,0.2)" />
          <line x1="18" y1="20" x2="18" y2="32" stroke="#1e1b18" strokeWidth="4.6" strokeLinecap="round" />
          <line x1="18" y1="20" x2="18" y2="32" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10 12 L3.5 7.5 L4.5 17 Z" fill="#f472b6" stroke="#1e1b18" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M26 12 L32.5 7.5 L31.5 17 Z" fill="#f472b6" stroke="#1e1b18" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="18" cy="13" r="9.5" fill="#db2777" stroke="#1e1b18" strokeWidth="2.2" />
          <circle cx="16.6" cy="11.8" r="7.2" fill="#ec4899" />
          <path d="M12.5 10.2 A6 6 0 0 1 20.5 7.6" fill="none" stroke="#fbcfe8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13.8" cy="8.8" r="1.5" fill="#ffffff" />
        </svg>
      );
    case 'slush':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="31.5" rx="8.5" ry="2.2" fill="rgba(30,27,24,0.22)" />
          <line x1="20" y1="14" x2="23.5" y2="2.5" stroke="#1e1b18" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="20" y1="14" x2="23.5" y2="2.5" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8.8 14.5 A9.2 9.2 0 0 1 27.2 14.5 Z" fill="#e0f2fe" stroke="#1e1b18" strokeWidth="2" />
          <path d="M8.8 14.5 L27.2 14.5 L24.6 30.5 L11.4 30.5 Z" fill="#06b6d4" stroke="#1e1b18" strokeWidth="2" strokeLinejoin="round" />
          <path d="M20.4 15.5 L26.1 15.5 L23.8 29.4 L19.2 29.4 Z" fill="#0891b2" />
          <path d="M12.2 20 Q18 17 22.5 22 M13.2 25.5 Q18 23.5 22 27" fill="none" stroke="#a5f3fc" strokeWidth="2" strokeLinecap="round" />
          <rect x="7.5" y="12.8" width="21" height="3.8" rx="1.9" fill="#f8fafc" stroke="#1e1b18" strokeWidth="1.6" />
        </svg>
      );
    case 'gatsby':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="29.5" rx="14" ry="2.6" fill="rgba(30,27,24,0.22)" />
          <rect x="3" y="19" width="30" height="9.5" rx="4.8" fill="#b45309" stroke="#1e1b18" strokeWidth="2.1" />
          <rect x="8.5" y="15.8" width="4.5" height="4.8" rx="1.2" fill="#facc15" />
          <rect x="14" y="15.8" width="4.5" height="4.8" rx="1.2" fill="#facc15" />
          <rect x="19.5" y="15.8" width="4.5" height="4.8" rx="1.2" fill="#facc15" />
          <rect x="25" y="15.8" width="4.5" height="4.8" rx="1.2" fill="#facc15" />
          <rect x="4.5" y="17.5" width="27" height="3.2" rx="1.6" fill="#22c55e" />
          <rect x="7" y="16.4" width="22" height="2.2" fill="#7f1d1d" />
          <path d="M8 18.5 Q13 15.8 18 18.8 Q23 15.8 28 18.6" fill="none" stroke="#ef4444" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M3.2 13.5 A14.8 6.2 0 0 1 32.8 13.5 L32.8 15.8 L3.2 15.8 Z" fill="#d97706" stroke="#1e1b18" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M10 10.8 L13 13 M18 9.8 L21 12.4 M25 11.2 L27.5 13.2" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="29" rx="12" ry="2.4" fill="rgba(30,27,24,0.22)" />
          <path d="M4 19 L32 19 L29 28.5 L7 28.5 Z" fill="#d69e66" stroke="#1e1b18" strokeWidth="2" strokeLinejoin="round" />
          <g transform="translate(16 16.5) rotate(-10)">
            <rect x="-10" y="-3.5" width="20" height="7" rx="3.2" fill="#7f1d1d" stroke="#1e1b18" strokeWidth="1.7" />
            <rect x="-6" y="-1.2" width="5" height="1.8" fill="#fca5a5" />
            <circle cx="-1" cy="-1.6" r="0.9" fill="#fef3c7" />
          </g>
          <g transform="translate(20 13.2) rotate(8)">
            <rect x="-10" y="-3.5" width="20" height="7" rx="3.2" fill="#7f1d1d" stroke="#1e1b18" strokeWidth="1.7" />
            <rect x="2" y="0.2" width="4" height="1.4" fill="#fca5a5" />
            <circle cx="6.5" cy="-1" r="0.9" fill="#fef3c7" />
          </g>
        </svg>
      );
  }
};
