"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export const HOME_EVENT = "qkey-home";
const HOME_FLAG = "qkey.home-view";

export function requestHome(router: { push: (href: string) => void }, pathname: string) {
  try {
    sessionStorage.setItem(HOME_FLAG, "1");
  } catch {
    /* private mode */
  }
  if (pathname !== "/") router.push("/");
  window.dispatchEvent(new Event(HOME_EVENT));
}

export function consumeHomeRequest(): boolean {
  try {
    if (sessionStorage.getItem(HOME_FLAG) !== "1") return false;
    sessionStorage.removeItem(HOME_FLAG);
    return true;
  } catch {
    return false;
  }
}

export function Logo({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <Link
      href="/"
      aria-label="Qkey home"
      onClick={(event) => {
        event.preventDefault();
        requestHome(router, pathname);
      }}
      className="relative z-10 flex items-center gap-2.5 font-display text-[26px] leading-none text-foreground"
    >
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <circle cx="14.5" cy="14" r="8.2" fill="none" stroke="#c5dcff" strokeWidth="2.6" />
        <path d="M20.5 20.2 27.2 27.4" fill="none" stroke="#f7931a" strokeWidth="2.7" strokeLinecap="round" />
        <path
          d="M14.5 9.2v9.6M11.2 12.4h5.1a2.5 2.5 0 0 1 0 5H11.2"
          fill="none"
          stroke="#f7931a"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {compact ? null : "Qkey"}
    </Link>
  );
}
