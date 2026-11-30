/** Owner's name wordmark with a modern-style KIA script beside it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 52" className={className} aria-label="Moddather · KIA" role="img" direction="ltr" style={{ direction: "ltr" }}>
      <text x="4" textAnchor="start" direction="ltr" y="34" fontFamily="Rajdhani, sans-serif" fontWeight="700" fontSize="27" letterSpacing="1.5" fill="currentColor">
        Moddather
      </text>
      <line x1="146" y1="12" x2="146" y2="40" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Modern KIA script: one continuous stroke, open "A" without crossbar */}
      <path
        d="M160 38 L166 14 M166 26 L184 14 M172 24 L182 38 M192 14 L186 38 M196 38 L210 14 L222 38"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
