import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const listRowClass =
  "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

export function ListGroup({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white">{children}</div>;
}

export function ListLink({ href, title, detail }: { href: string; title: string; detail?: string }) {
  return (
    <Link href={href} className={listRowClass}>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{title}</span>
        {detail ? <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">{detail}</span> : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

export function rowButtonClass(className?: string) {
  return cn(listRowClass, className);
}
