import React from 'react';

/**
 * Custom high-contrast black + signal-crimson duotone vector icons
 * matching the approved STELLA SHIELD super-app visual identity.
 */

export function VerifyPayIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 5L32 9.5V19.2C32 27.1 26.8 33.4 20 35.5V5Z"
        fill="#E11D2E"
      />
      <path
        d="M20 5L8 9.5V19.2C8 27.1 13.2 33.4 20 35.5C26.8 33.4 32 27.1 32 19.2V9.5L20 5Z"
        stroke="#000000"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 20.2L18.2 23.8L25.8 15.8"
        stroke="#000000"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 22.1L25.8 15.8"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ScamSmsIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M26 9H10C8.3 9 7 10.3 7 12V25C7 26.7 8.3 28 10 28H12V33L18.5 28H29C30.7 28 32 26.7 32 25V19"
        stroke="#000000"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="12.5" y1="16.5" x2="23.5" y2="16.5" stroke="#E11D2E" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="12.5" y1="21.5" x2="20.5" y2="21.5" stroke="#E11D2E" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="29.5" y1="6.5" x2="29.5" y2="12.8" stroke="#E11D2E" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="29.5" cy="16.2" r="1.4" fill="#E11D2E" />
      <line x1="34" y1="6.5" x2="34" y2="12.8" stroke="#E11D2E" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="34" cy="16.2" r="1.4" fill="#E11D2E" />
    </svg>
  );
}

export function LinkCheckIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 5L8 9.5V19.2C8 27.1 13.2 33.4 20 35.5C26.8 33.4 32 27.1 32 19.2V9.5L20 5Z"
        stroke="#000000"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 22.5L15.6 24.4C14.3 25.7 12.2 25.7 10.9 24.4"
        stroke="#E11D2E"
        strokeWidth="0"
      />
      <path
        d="M17.2 22.8L15.8 24.2C14.6 25.4 12.7 25.4 11.5 24.2"
        stroke="none"
      />
      <path
        d="M18.2 21.8L16.3 23.7C15 25 12.9 25 11.6 23.7"
        stroke="none"
      />
      <path
        d="M18.4 22.6L16.7 24.3C15.5 25.5 13.5 25.5 12.3 24.3C11.1 23.1 11.1 21.1 12.3 19.9L14.5 17.7"
        transform="translate(2.5 -1.5)"
        stroke="#E11D2E"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M19.1 17.4L20.8 15.7C22 14.5 24 14.5 25.2 15.7C26.4 16.9 26.4 18.9 25.2 20.1L23 22.3"
        transform="translate(0.5 -0.5)"
        stroke="#E11D2E"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <line x1="17.2" y1="21.8" x2="22.8" y2="16.2" stroke="#000000" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function FraudMapIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <ellipse cx="20" cy="31" rx="11.5" ry="3.8" stroke="#E11D2E" strokeWidth="2" />
      <ellipse cx="20" cy="31" rx="6.2" ry="2" stroke="#E11D2E" strokeWidth="1.8" />
      <path
        d="M20 28C20 28 28 20.6 28 14.5C28 10.1 24.4 6.5 20 6.5C15.6 6.5 12 10.1 12 14.5C12 20.6 20 28 20 28Z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="14.5" r="3" fill="#000000" />
    </svg>
  );
}

export function ReportFraudIcon({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <line x1="11" y1="8" x2="11" y2="33" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M11 9.5H28.5L25 16L28.5 22.5H11V9.5Z"
        fill="#E11D2E"
        stroke="#000000"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="18.5" y1="13" x2="18.5" y2="16.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="18.5" cy="19.6" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

export function AiScannerNavIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Crisp tactical scan-frame corners */}
      <path
        d="M4 8V5.5C4 4.67 4.67 4 5.5 4H8M16 4H18.5C19.33 4 20 4.67 20 5.5V8M20 16V18.5C20 19.33 19.33 20 18.5 20H16M8 20H5.5C4.67 20 4 19.33 4 18.5V16"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Inner protective shield contour */}
      <path
        d="M12 6.8L7.8 8.5V12.2C7.8 15.1 9.6 17.5 12 18.4C14.4 17.5 16.2 15.1 16.2 12.2V8.5L12 6.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Signature crimson laser scan beam */}
      <line
        x1="5.5"
        y1="12"
        x2="18.5"
        y2="12"
        stroke="#E11D2E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LaserScanBannerGraphic({ className = 'w-28 h-24' }) {
  return (
    <svg viewBox="0 0 130 100" fill="none" className={className} aria-hidden="true">
      {/* Scanner Spotlight Cone */}
      <polygon points="104,16 44,44 96,64" fill="#E11D2E" fillOpacity="0.24" />
      {/* Scanner Emitter Pill */}
      <rect
        x="98"
        y="9"
        width="16"
        height="8"
        rx="3"
        transform="rotate(38 98 9)"
        fill="#E11D2E"
      />
      <rect
        x="96"
        y="12"
        width="11"
        height="4"
        rx="1.5"
        transform="rotate(38 96 12)"
        fill="#FFFFFF"
      />
      {/* Message Bubble */}
      <path
        d="M30 28H82C85.3 28 88 30.7 88 34V62C88 65.3 85.3 68 82 68H48L36 78V68H30C26.7 68 24 65.3 24 62V34C24 30.7 26.7 28 30 28Z"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="36" y1="40" x2="72" y2="40" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="36" y1="56" x2="62" y2="56" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />
      {/* Red Laser Scan Beam */}
      <line x1="12" y1="48" x2="98" y2="48" stroke="#E11D2E" strokeWidth="3.2" strokeLinecap="round" />
      {/* Half-Crimson Shield Overlay */}
      <path
        d="M91 53L79 57.5V67C79 74.2 84.1 80.1 91 82.5C97.9 80.1 103 74.2 103 67V57.5L91 53Z"
        fill="#0B0B0B"
        stroke="#E11D2E"
        strokeWidth="2.2"
      />
      <path
        d="M91 53L103 57.5V67C103 74.2 97.9 80.1 91 82.5V53Z"
        fill="#E11D2E"
      />
    </svg>
  );
}

export function LinkShieldBannerGraphic({ className = 'w-28 h-24' }) {
  return (
    <svg viewBox="0 0 130 100" fill="none" className={className} aria-hidden="true">
      {/* Subtle Crimson Radar Glow */}
      <circle cx="62" cy="48" r="34" stroke="#E11D2E" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="5 5" />
      {/* Browser Window Frame */}
      <rect x="20" y="22" width="76" height="52" rx="8" stroke="#FFFFFF" strokeWidth="2.4" />
      <line x1="20" y1="34" x2="96" y2="34" stroke="#52525B" strokeWidth="2" />
      <circle cx="29" cy="28" r="2" fill="#E11D2E" />
      <circle cx="36" cy="28" r="2" fill="#71717A" />
      {/* Interlocking Link Icon in Crimson */}
      <path
        d="M49 57L44 62C41.5 64.5 37.5 64.5 35 62C32.5 59.5 32.5 55.5 35 53L41 47"
        stroke="#E11D2E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M55 47L60 42C62.5 39.5 66.5 39.5 69 42C71.5 44.5 71.5 48.5 69 51L63 57"
        stroke="#E11D2E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <line x1="46" y1="56" x2="58" y2="44" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      {/* Protective Half-Crimson Shield */}
      <path
        d="M94 52L82 56.5V66C82 73.2 87.1 79.1 94 81.5C100.9 79.1 106 73.2 106 66V56.5L94 52Z"
        fill="#0B0B0B"
        stroke="#E11D2E"
        strokeWidth="2.2"
      />
      <path
        d="M94 52L106 56.5V66C106 73.2 100.9 79.1 94 81.5V52Z"
        fill="#E11D2E"
      />
    </svg>
  );
}

export function ReceiptRedactBannerGraphic({ className = 'w-28 h-24' }) {
  return (
    <svg viewBox="0 0 130 100" fill="none" className={className} aria-hidden="true">
      {/* Spotlight Beam */}
      <polygon points="104,16 38,40 92,66" fill="#E11D2E" fillOpacity="0.2" />
      {/* Receipt Card */}
      <path
        d="M32 18H80C82.8 18 85 20.2 85 23V78L76 73L68 78L60 73L52 78L44 73L35 78V23C35 20.2 37.2 18 40 18Z"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <line x1="44" y1="30" x2="72" y2="30" stroke="#9CA3AF" strokeWidth="2.4" strokeLinecap="round" />
      {/* Auto-Redaction Crimson Bars */}
      <rect x="43" y="40" width="32" height="8" rx="3" fill="#E11D2E" />
      <rect x="43" y="53" width="24" height="7" rx="3" fill="#E11D2E" fillOpacity="0.7" />
      {/* Half-Crimson Shield */}
      <path
        d="M92 53L80 57.5V67C80 74.2 85.1 80.1 92 82.5C98.9 80.1 104 74.2 104 67V57.5L92 53Z"
        fill="#0B0B0B"
        stroke="#E11D2E"
        strokeWidth="2.2"
      />
      <path
        d="M92 53L104 57.5V67C104 74.2 98.9 80.1 92 82.5V53Z"
        fill="#E11D2E"
      />
    </svg>
  );
}

export function AppealScaleBannerGraphic({ className = 'w-28 h-24' }) {
  return (
    <svg viewBox="0 0 130 100" fill="none" className={className} aria-hidden="true">
      <circle cx="64" cy="50" r="32" stroke="#27272A" strokeWidth="2" />
      {/* Large Minimalist Shield + Check */}
      <path
        d="M64 18L36 28.5V49.5C36 66.2 47.9 79.8 64 85C80.1 79.8 92 66.2 92 49.5V28.5L64 18Z"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M64 23L87 31.6V49.5C87 63.4 77.2 74.8 64 79.4V23Z"
        fill="#E11D2E"
        fillOpacity="0.28"
      />
      <path
        d="M50 51L59.5 60.5L78 41.5"
        stroke="#E11D2E"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 51L59.5 60.5"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
