import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-[26px] leading-none text-foreground">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <circle cx="14.5" cy="14" r="8.2" fill="none" stroke="#c5dcff" strokeWidth="2.6" />
        <path d="M20.5 20.2 27.2 27.4" fill="none" stroke="#f7931a" strokeWidth="2.7" strokeLinecap="round" />
        <path d="M14.5 9.2v9.6M11.2 12.4h5.1a2.5 2.5 0 0 1 0 5H11.2" fill="none" stroke="#f7931a" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {compact ? null : "Qkey"}
    </Link>
  );
}
