import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-[22px] leading-none tracking-[-0.03em] text-foreground">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden className="text-primary">
        <rect width="28" height="28" rx="8" fill="currentColor" />
        <rect x="6" y="8" width="10" height="12" rx="2.5" fill="none" stroke="white" strokeWidth="1.6" />
        <rect x="12" y="8" width="10" height="12" rx="2.5" fill="none" stroke="white" strokeWidth="1.6" />
      </svg>
      {compact ? null : "Qkey"}
    </Link>
  );
}
