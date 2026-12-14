"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, KeyRound, Menu, ShieldCheck } from "lucide-react";
import { requestHome } from "@/components/logo";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Create", icon: KeyRound },
  { href: "/guide", label: "Guide", icon: BookOpen },
  { href: "/verify", label: "Verify", icon: ShieldCheck },
  { href: "/more", label: "More", icon: Menu },
];

const MORE = ["/more", "/risk", "/compare", "/faq", "/checklist", "/recovery-kit", "/keys", "/how-it-works"];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/more") return MORE.some((path) => pathname === path);
  return pathname === href;
}

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 backdrop-blur-xl md:hidden" aria-label="Primary">
      <ul className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={
                  item.href === "/"
                    ? (event) => {
                        event.preventDefault();
                        requestHome(router, pathname);
                      }
                    : undefined
                }
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-[11px] font-medium",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
