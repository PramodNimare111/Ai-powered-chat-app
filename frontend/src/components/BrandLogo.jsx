import { useId } from "react";

function BrandMark({ className = "" }) {
  const uid = useId().replace(/:/g, "");
  const strokeId = `brand-stroke-${uid}`;
  const fillId = `brand-fill-${uid}`;
  const glowId = `brand-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={strokeId} x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5f3fc" />
          <stop offset="0.45" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id={fillId} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22d3ee" stopOpacity="0.22" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0.08" />
        </linearGradient>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter={`url(#${glowId})`}>
        {/* speech bubble */}
        <path
          d="M32 6.5C17.4 6.5 5.5 17.1 5.5 30.2c0 6.1 2.3 11.7 6.1 15.9l-2.9 10.5c-.4 1.6 1.2 3 2.8 2.2l9.7-4.8c3.3 1.1 6.9 1.7 10.8 1.7 14.6 0 26.5-10.6 26.5-23.7S46.6 6.5 32 6.5Z"
          fill={`url(#${fillId})`}
          stroke={`url(#${strokeId})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* eyes (blink together) */}
        <g className="brand-eyes">
          <circle cx="24" cy="29.5" r="3.2" fill={`url(#${strokeId})`} />
          <circle cx="40" cy="29.5" r="3.2" fill={`url(#${strokeId})`} />
        </g>

        {/* friendly smile */}
        <path
          d="M24.8 38.2c3.2 3 11.2 3 14.4 0"
          stroke={`url(#${strokeId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.9"
        />
      </g>

      {/* AI sparkles */}
      <path
        className="brand-sparkle"
        d="M52 5.5c.5 3.6 1.6 4.7 5.2 5.2-3.6.5-4.7 1.6-5.2 5.2-.5-3.6-1.6-4.7-5.2-5.2 3.6-.5 4.7-1.6 5.2-5.2Z"
        fill="#67e8f9"
      />
      <path
        className="brand-sparkle brand-sparkle-delay"
        d="M56.5 36.5c.3 2.2 1 2.9 3.2 3.2-2.2.3-2.9 1-3.2 3.2-.3-2.2-1-2.9-3.2-3.2 2.2-.3 2.9-1 3.2-3.2Z"
        fill="#93c5fd"
      />
    </svg>
  );
}

function BrandLogo({ className = "", compact = false }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`flex items-center ${compact ? "gap-2" : "gap-3"}`}>
        <div className="brand-float relative shrink-0">
          <span
            className={`brand-halo absolute rounded-full bg-cyan-400/30 blur-xl ${
              compact ? "inset-0.5" : "inset-1"
            }`}
            aria-hidden="true"
          />
          <BrandMark
            className={`relative drop-shadow-[0_0_16px_rgba(34,211,238,0.35)] ${
              compact ? "h-9 w-9" : "h-14 w-14 sm:h-16 sm:w-16"
            }`}
          />
        </div>

        <div className="flex flex-col items-start">
          <span
            className={`brand-shimmer bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text font-extrabold leading-none tracking-tight text-transparent drop-shadow-[0_0_18px_rgba(34,211,238,0.2)] ${
              compact ? "text-2xl" : "text-3xl sm:text-4xl"
            }`}
          >
            CueChat
          </span>
          {!compact && (
            <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-400 sm:text-[10px] sm:tracking-[0.24em]">
              Cue the conversation
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export { BrandMark };
export default BrandLogo;
