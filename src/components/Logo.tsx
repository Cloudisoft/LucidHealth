export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3FD6CF" />
          <stop offset="1" stopColor="#12A3A0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#lm)" />
      <path className="logo-pulse" d="M10 34h11l5-12 8 22 6-15 3 5h11" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <LogoMark />
      <span className="font-display text-[17px] font-semibold tracking-[-0.01em] text-white">Lucid Health</span>
    </span>
  )
}
