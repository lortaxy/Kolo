/** Kolo – Croatian for “wheel”. A ring with an offset pickup dot. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="var(--accent)" />
        <circle cx="16" cy="16" r="7.5" fill="none" stroke="#fff" strokeWidth="3.2" />
        <circle cx="23.5" cy="8.5" r="3.2" fill="var(--amber)" />
      </svg>
      <span className="logo-word">kolo</span>
    </span>
  );
}
