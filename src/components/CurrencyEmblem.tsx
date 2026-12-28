import React from 'react';

interface CurrencyEmblemProps {
  denomCents: number;
}

/**
 * Colorblind-safe South African coin flora/fauna & Big 5 banknote crests.
 * Distinguishable by silhouette, border ring, pattern, and numeral even in full grayscale.
 */
export const CurrencyEmblem: React.FC<CurrencyEmblemProps> = ({ denomCents }) => {
  switch (denomCents) {
    case 50: // 50c - Strelitzia (Bird of Paradise) crest
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 18 Q11 5 21 8 Q14 14 11 19 Z" fill="currentColor" opacity="0.9" />
          <path d="M9 12 L13.5 4 L15.5 11" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.5" cy="14" r="1.4" fill="#fef3c7" />
        </svg>
      );
    case 100: // R1 - Leaping Springbok silhouette
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 15 Q10.5 9.5 17 12 L20 6.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 10.5 L18 5 M9.5 14 L6.5 20.5 M15 13 L17.5 20.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="19.5" cy="6.8" r="1.6" fill="currentColor" />
        </svg>
      );
    case 200: // R2 - Spiraled Kudu horns emblem
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16 C8 13 6 9.5 7.5 4.5 M12 16 C16 13 18 9.5 16.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M9.5 11.5 L7.5 10.2 M14.5 11.5 L16.5 10.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <ellipse cx="12" cy="18" rx="3" ry="2.4" fill="currentColor" />
        </svg>
      );
    case 500: // R5 - Black Wildebeest curved horns crest
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 8.5 C4.5 13.5 8 14 12 13.5 C16 14 19.5 13.5 19.5 8.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8.5 14 L15.5 14 L14 20 L10 20 Z" fill="currentColor" opacity="0.92" />
          <circle cx="10.4" cy="16.2" r="0.8" fill="#fef08a" />
          <circle cx="13.6" cy="16.2" r="0.8" fill="#fef08a" />
        </svg>
      );
    case 1000: // R10 - Rhino
      return (
        <svg width="24" height="18" viewBox="0 0 28 22" aria-hidden="true">
          <path d="M4 16 L4.5 10.5 Q6 6.5 12 6.8 L19 7.8 L22.5 3.5 L23 9.2 L25.5 11.8 L22.5 14 L21 18.5 L17.8 18.5 L17.8 15 L10 15 L10 18.5 L6.5 18.5 Z" fill="currentColor" />
          <circle cx="19" cy="10.5" r="0.9" fill="#dcfce7" />
        </svg>
      );
    case 2000: // R20 - Elephant
      return (
        <svg width="24" height="18" viewBox="0 0 28 22" aria-hidden="true">
          <path d="M5 17.5 L5.5 10 Q6 4.8 13 4.8 Q19.5 4.8 21.5 9.2 Q23.8 12.5 22.8 17.8 Q20.4 17.8 20 14.5 L18 14.5 L18 18.5 L14.8 18.5 L14.8 14.5 L11 14.5 L11 18.5 L7.5 18.5 Z" fill="currentColor" />
          <ellipse cx="14.5" cy="9.5" rx="3.2" ry="3.8" fill="#ffedd5" opacity="0.34" />
          <path d="M21 12.5 Q24.5 13 24.8 15" fill="none" stroke="#ffedd5" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 5000: // R50 - Lion mane
      return (
        <svg width="24" height="18" viewBox="0 0 28 22" aria-hidden="true">
          <path d="M14 2.5 L17.2 4.4 L20.8 4.4 L21.8 8 L24 11 L21.8 14 L20.8 17.6 L17.2 17.6 L14 19.5 L10.8 17.6 L7.2 17.6 L6.2 14 L4 11 L6.2 8 L7.2 4.4 L10.8 4.4 Z" fill="currentColor" opacity="0.9" />
          <circle cx="14" cy="11" r="4.8" fill="#ffe4e6" opacity="0.45" />
          <circle cx="12.3" cy="10" r="1" fill="currentColor" />
          <circle cx="15.7" cy="10" r="1" fill="currentColor" />
          <path d="M13 12.8 L15 12.8 L14 14 Z" fill="currentColor" />
        </svg>
      );
    case 10000: // R100 - Cape Buffalo boss horns
      return (
        <svg width="24" height="18" viewBox="0 0 28 22" aria-hidden="true">
          <path d="M3.5 9.2 C5.8 4.2 10.5 4.2 14 7.2 C17.5 4.2 22.2 4.2 24.5 9.2 C24.5 12.8 21.2 13.5 19.2 11.4 L18 18 L10 18 L8.8 11.4 C6.8 13.5 3.5 12.8 3.5 9.2 Z" fill="currentColor" />
          <circle cx="12" cy="11.5" r="0.9" fill="#dbeafe" />
          <circle cx="16" cy="11.5" r="0.9" fill="#dbeafe" />
        </svg>
      );
    case 20000: // R200 - Spotted Leopard
    default:
      return (
        <svg width="24" height="18" viewBox="0 0 28 22" aria-hidden="true">
          <circle cx="8" cy="6.8" r="2.8" fill="currentColor" />
          <circle cx="20" cy="6.8" r="2.8" fill="currentColor" />
          <circle cx="14" cy="12" r="7.2" fill="currentColor" opacity="0.92" />
          <circle cx="11.2" cy="11.4" r="1.2" fill="#fef9c3" />
          <circle cx="16.8" cy="11.4" r="1.2" fill="#fef9c3" />
          <path d="M12.8 14.2 L15.2 14.2 L14 15.6 Z" fill="#fef9c3" />
          <circle cx="14" cy="7.8" r="0.9" fill="#fef9c3" opacity="0.65" />
          <circle cx="9.6" cy="14" r="0.8" fill="#fef9c3" opacity="0.55" />
          <circle cx="18.4" cy="14" r="0.8" fill="#fef9c3" opacity="0.55" />
        </svg>
      );
  }
};
