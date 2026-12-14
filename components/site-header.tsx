"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo, requestHome } from "@/components/logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Create" },
  { href: "/guide", label: "Guide" },
  { href: "/verify", label: "Verify" },
  { href: "/more", label: "More" },
];

const MORE = ["/more", "/risk", "/compare", "/faq", "/checklist", "/recovery-kit", "/keys", "/how-it-works"];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/more") return MORE.some((path) => pathname === path);
  return pathname === href;
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <header className="no-print sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={
                  link.href === "/"
                    ? (event) => {
                        event.preventDefault();
                        requestHome(router, pathname);
                      }
                    : undefined
                }
                className={cn(
                  "border-b px-1 py-1 font-mono text-[11px] tracking-[0.16em] uppercase",
                  active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <p className="border-t border-white/10 px-5 py-2 text-center text-[14px] leading-5 text-muted-foreground">
        No login. There is no account here, so there is nothing to sign in to. The key is made in this browser and stays on this device.
      </p>
    </header>
  );
}
