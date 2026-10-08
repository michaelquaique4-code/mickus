type MarkProps = { className?: string };

/** The M.tech submark: a standing figure formed from an 'm'. */
export function MtechMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 64 80" className={className} aria-hidden="true" fill="currentColor">
      <circle cx="32" cy="10" r="9.5" />
      <path d="M4 80V44a20 20 0 0 1 20-20h16a20 20 0 0 1 20 20v36H45.5V45.5a5.5 5.5 0 0 0-5.5-5.5h-4v40H21.5V40h-2a5.5 5.5 0 0 0-5.5 5.5V80H4Z" />
    </svg>
  );
}

/** The bag submark used on stickers and small spaces. */
export function MtechBag({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 64 72" className={className} aria-hidden="true">
      <path
        d="M8 22h48l4 46H4L8 22Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M22 26V16a10 10 0 0 1 20 0v10"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="40" r="3.4" fill="currentColor" />
      <path
        d="M25 58V50a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v8"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MtechWordmark({ className }: MarkProps) {
  return (
    <span className={className}>
      <span className="font-extrabold tracking-[-0.05em]">m.tech</span>
    </span>
  );
}
