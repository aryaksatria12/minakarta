import type { KomoditasEnum } from '../types/database';

export type FishIconKind = KomoditasEnum | 'Semua' | 'Benih';

interface FishSpeciesIconProps {
  kind: FishIconKind;
  className?: string;
}

export function FishSpeciesIcon({ kind, className = 'h-5 w-5' }: FishSpeciesIconProps) {
  switch (kind) {
    case 'Semua':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="3" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      );

    case 'Nila':
      // Deep-bodied Tilapia with spiny dorsal fin & subtle vertical flank bars
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 12.5C6.5 8 11.2 6.5 16 7C19.5 7.4 22.5 9.6 24.5 12C22.5 14.4 19.5 16.6 16 17C11.2 17.5 6.5 16 4 12.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M4 12.5L1.5 8.5V16.5L4 12.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 7.2L11 4.5L13 6.8L15 4.5L17 7.1"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12.5 9.5V14.5M15.5 9.5V14.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
          <circle cx="20.5" cy="11.2" r="1.1" fill="currentColor" />
        </svg>
      );

    case 'Lele':
      // Elongated catfish with prominent curved barbels (kumis khas lele)
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 12.5C7 9.8 11.8 9 17 9.5C20.5 9.8 23.2 11 24.5 12.5C23.2 14 20.5 15.2 17 15.5C11.8 16 7 15.2 4.5 12.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M4.5 12.5L1.5 9.5V15.5L4.5 12.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9.5 9.4C11.5 7.2 14.5 7.2 16.8 9.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          {/* 4 characteristic catfish whiskers (kumis lele) */}
          <path d="M24 11.5C25.8 10 26.5 8.2 26.2 6.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M24.2 12.6C26 12.8 26.8 14 26.6 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M22.8 14.2C24 15.8 24.2 17.2 23.4 18.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22.5 10.6C23.5 9 23.8 7.5 23 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="20.5" cy="11.6" r="1" fill="currentColor" />
        </svg>
      );

    case 'Patin':
      // Sleek shark-catfish silhouette with tall dorsal fin and deeply forked tail
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 12.5C8 8.8 13.5 8.2 18.5 9C21.5 9.5 23.8 11 25 12.5C23.5 14 21 15.4 18 15.8C13 16.5 8 15.5 5 12.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M5 12.5L1.5 8L3 12.5L1.5 17L5 12.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M13.5 8.7L15 4.2L17.5 8.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24.5 13.4C25.5 14.3 26.2 15.2 26 16.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="21" cy="11.6" r="1" fill="currentColor" />
        </svg>
      );

    case 'Gurame':
      // Tall oval gourami body with long trailing ventral feeler rays
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 11.5C7 6.2 12.5 4.5 17.5 5.8C21.2 6.8 23.8 9.2 24.8 11.5C23.5 14.2 20.8 16.5 17 17.2C12 18 7 16.5 5 11.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M5 11.5L1.8 8V15L5 11.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Characteristic long ventral feelers of Gurame */}
          <path d="M16.5 17.2C14 19.5 10.5 20.5 7.5 20.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M18 16.9C16 18.8 13.5 19.4 11 19.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20.8" cy="10.4" r="1.1" fill="currentColor" />
        </svg>
      );

    case 'Ikan Mas':
      // Plump golden carp silhouette with scale arcs
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 12.5C6.8 7.5 12 6.2 17.2 7.2C20.5 7.8 23.2 9.8 24.8 12.2C23.2 14.8 20.2 16.8 16.8 17.2C11.8 17.8 6.8 16.2 4.5 12.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M4.5 12.5L1.5 8.5L2.6 12.5L1.5 16.5L4.5 12.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M10.5 7.1C12.5 5 15.5 5 17.5 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M13 10.5C13.8 11.5 13.8 13 13 14M16 10.5C16.8 11.5 16.8 13 16 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
          <circle cx="20.6" cy="11.2" r="1" fill="currentColor" />
        </svg>
      );

    case 'Bawal':
      // Broad diamond-disc pomfret/pacu shape
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5.5 12L14 4.2L24 11.5L14 19.5L5.5 12Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M5.5 12L2 8.2L3.2 12L2 15.8L5.5 12Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="19.8" cy="11.2" r="1.1" fill="currentColor" />
        </svg>
      );

    case 'Udang':
      // Curved freshwater prawn (Udang Galah) with long sweeping antennae & segmented tail
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19 9.5C16.5 6.5 11.5 6.5 8.5 9.5C6 12 6 16 9.5 17.5C11.5 18.2 13.5 17.8 14.5 16.8"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path d="M19 9.5L22.5 8.5L20 12.2C18 13 16.5 12 15.5 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          {/* Long antennae of Udang Galah */}
          <path d="M22.2 8.6C24.5 6.5 25.5 4.2 24.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M22.2 9.4C24.8 9.2 26.2 8.2 26.8 6.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M9.5 17.5L7.5 20.5L11.5 19.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 7.5L11.8 11.5M15.5 8L14.5 11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
          <circle cx="20.4" cy="9.6" r="0.9" fill="currentColor" />
        </svg>
      );

    case 'Benih':
      // Twin small fingerlings / fry with tiny ripple
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 8.5C8.5 6.5 12.5 6.5 15 8.5C12.5 10.5 8.5 10.5 6.5 8.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M6.5 8.5L4 6.5V10.5L6.5 8.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12.5" cy="8.2" r="0.8" fill="currentColor" />
          <path
            d="M12.5 15.5C14.8 13.5 19.2 13.5 22 15.5C19.2 17.5 14.8 17.5 12.5 15.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12.5 15.5L9.8 13.5V17.5L12.5 15.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="19.3" cy="15.2" r="0.8" fill="currentColor" />
        </svg>
      );

    case 'Lainnya':
    default:
      // Water ripples + fish silhouette
      return (
        <svg viewBox="0 0 28 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7.5 10.5C10 7.2 15.5 7 19.5 9.8C15.5 12.8 10 12.8 7.5 10.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M7.5 10.5L4.5 7.8V13.2L7.5 10.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M4 17.5C6.5 16 9 16 11.5 17.5C14 19 16.5 19 19 17.5C21 16.3 22.8 16.3 24.5 17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}
