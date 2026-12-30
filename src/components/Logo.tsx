interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function Logo({ className = '', showWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="8" fill="url(#fileverse-mark-grad)" />
        <path
          d="M8.5 8.5H16.2L19.5 11.8V19.5H8.5V8.5Z"
          stroke="white"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M15.75 8.5V12.25H19.5"
          stroke="white"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 15.75H16.5"
          stroke="white"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient
            id="fileverse-mark-grad"
            x1="0"
            y1="0"
            x2="28"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#6366F1" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-zinc-900 dark:text-white">
          FILEVERSE
        </span>
      )}
    </span>
  );
}
