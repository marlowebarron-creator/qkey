import { assertBundle } from "@/lib/public";
import type { PublicBundle } from "@/lib/types";

const KEY = "qkey.public.v1";
const MAX = 30;

function read(): PublicBundle[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const bundles: PublicBundle[] = [];
    for (const item of parsed) {
      try {
        bundles.push(assertBundle(item));
      } catch {
        /* drop damaged records */
      }
    }
    return bundles;
  } catch {
    return [];
  }
}

export function loadRing(): PublicBundle[] {
  return read();
}

export function saveToRing(bundle: PublicBundle): "saved" | "duplicate" | "full" | "blocked" {
  try {
    const all = read();
    if (all.some((item) => item.fingerprint === bundle.fingerprint)) return "duplicate";
    if (all.length >= MAX) return "full";
    all.unshift(bundle);
    window.localStorage.setItem(KEY, JSON.stringify(all));
    return "saved";
  } catch {
    return "blocked";
  }
}

export function removeFromRing(fingerprint: string): void {
  const next = read().filter((item) => item.fingerprint !== fingerprint);
  window.localStorage.setItem(KEY, JSON.stringify(next));
}
