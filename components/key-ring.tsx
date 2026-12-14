"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PublicBundle } from "@/lib/types";
import { formatWhen } from "@/lib/format";

export function KeyRing() {
  const [items, setItems] = useState<PublicBundle[] | null>(null);

  useEffect(() => {
    void import("@/lib/ring").then((ring) => setItems(ring.loadRing()));
  }, []);

  if (!items) return <p className="text-[15px] text-muted-foreground">Loading…</p>;
  if (items.length === 0) {
    return (
      <div>
        <p className="text-[15px] leading-6">No public keys saved in this browser.</p>
        <Link href="/" className="mt-4 inline-block text-[15px] font-medium text-primary">Create a key</Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
      {items.map((item) => (
        <li key={item.fingerprint} className="px-4 py-4">
          <p className="text-[15px] font-medium">{item.classical} + {item.postQuantum}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{item.createdAt ? formatWhen(item.createdAt) : "Saved in this browser"}</p>
          <p className="mt-2 font-mono text-[13px] break-all">{item.address ?? item.classicalPublicKey}</p>
          <button
            type="button"
            className="mt-3 text-[13px] font-medium text-destructive"
            onClick={() => {
              void import("@/lib/ring").then((ring) => {
                ring.removeFromRing(item.fingerprint);
                setItems(ring.loadRing());
              });
            }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
