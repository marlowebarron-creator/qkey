import Link from "next/link";

const LINKS = [
  { href: "/risk", label: "Why hybrid" },
  { href: "/compare", label: "Compare" },
  { href: "/faq", label: "FAQ" },
  { href: "/checklist", label: "Checklist" },
  { href: "/how-it-works", label: "How this works" },
];

export function SiteFooter() {
  return (
    <footer className="no-print relative z-10 hidden border-t border-border bg-background/90 backdrop-blur-xl md:block">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-6 text-[13px] text-muted-foreground">
        <p>No login and no account. The key is made in this browser and stays on this device.</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="font-medium text-foreground hover:text-primary">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
