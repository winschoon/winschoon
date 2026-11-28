export function WinschoonMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-ink" />
      <path d="M7 10l3.2 12L16 12l5.8 10L25 10" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary" />
    </svg>
  );
}
