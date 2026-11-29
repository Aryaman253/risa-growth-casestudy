/** Hand-drawn SVG mascots. Cora = staff growth analyst (violet, antenna + chart spark). Cupa = visitor helper (sunset, party flag). */
export function CoraFace({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="cora-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818cf8" />
          <stop offset="0.55" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="url(#cora-g)" />
      <line x1="32" y1="9" x2="32" y2="15" stroke="#e0e7ff" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="7.5" r="3" fill="#fde68a" />
      <rect x="13" y="17" width="38" height="28" rx="13" fill="#eef2ff" />
      <g className="mascot-eye">
        <circle cx="24.5" cy="30" r="4.2" fill="#1e1b4b" />
        <circle cx="39.5" cy="30" r="4.2" fill="#1e1b4b" />
      </g>
      <circle cx="26" cy="28.5" r="1.3" fill="#fff" />
      <circle cx="41" cy="28.5" r="1.3" fill="#fff" />
      <polyline points="25,39 29,36 33,38.5 39,34.5" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17" cy="37" r="2.4" fill="#c4b5fd" opacity=".8" />
      <circle cx="47" cy="37" r="2.4" fill="#c4b5fd" opacity=".8" />
      <path d="M50 49 l2 -4 l2 4 l-2 4 z" fill="#fde68a" />
    </svg>
  );
}

export function CupaFace({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="cupa-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbbf24" />
          <stop offset="0.5" stopColor="#f97316" />
          <stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="url(#cupa-g)" />
      <path d="M40 6 L40 18" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 6 L50 9 L40 12 z" fill="#22d3ee" />
      <circle cx="32" cy="35" r="17" fill="#fff7ed" />
      <g className="mascot-eye">
        <ellipse cx="25.5" cy="32" rx="3.2" ry="4" fill="#431407" />
        <ellipse cx="38.5" cy="32" rx="3.2" ry="4" fill="#431407" />
      </g>
      <circle cx="26.6" cy="30.6" r="1.1" fill="#fff" />
      <circle cx="39.6" cy="30.6" r="1.1" fill="#fff" />
      <path d="M26 40 Q32 46 38 40" fill="none" stroke="#9a3412" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="20" cy="39" r="2.6" fill="#fda4af" />
      <circle cx="44" cy="39" r="2.6" fill="#fda4af" />
      <circle cx="12" cy="20" r="1.6" fill="#fef3c7" />
      <circle cx="53" cy="44" r="1.4" fill="#fef3c7" />
    </svg>
  );
}
