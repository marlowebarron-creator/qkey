"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatWhen } from "@/lib/format";
import type { PublicBundle } from "@/lib/types";

export function ShareView() {
  const [state, setState] = useState<"wait" | "empty" | "ready" | "error">("wait");
  const [bundle, setBundle] = useState<PublicBundle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = window.location.hash.replace(/^#/, "");
    if (!token) {
      void Promise.resolve().then(() => setState("empty"));
      return;
    }
    void import("@/lib/public").then(({ bundleFromToken }) => {
      try {
        setBundle(bundleFromToken(token));
        setState("ready");
      } catch (err) {
        setError(err instanceof Error ? err.message : "This link could not be read.");
        setState("error");
      }
    });
  }, []);

  if (state === "wait") return <p className="text-[15px] text-muted-foreground">Reading the public key…</p>;
  if (state === "empty") {
    return (
      <div>
        <p className="text-[15px] leading-6">This page shows a public key when you open a share link. Create a key, then choose Copy public link.</p>
        <Link href="/" className="mt-4 inline-block font-medium text-primary">Create a key</Link>
      </div>
    );
  }
  if (state === "error" || !bundle) {
    return <p role="alert" className="text-[15px] leading-6 text-destructive">{error}</p>;
  }

  return (
    <div>
      <p className="text-[13px] font-medium text-primary">Public only</p>
      <h2 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.03em]">{bundle.classical} + {bundle.postQuantum}</h2>
      <p className="mt-2 text-[14px] text-muted-foreground">
        {bundle.createdAt ? formatWhen(bundle.createdAt) : "Undated"} · category {bundle.nistCategory}
      </p>
      <div className="mt-5 rounded-2xl bg-muted px-4 py-4">
        <p className="text-[13px] text-muted-foreground">{bundle.address ? "Bitcoin address" : "Classical public key"}</p>
        <p className="mt-2 font-mono text-[14px] leading-6 break-all">{bundle.address ?? bundle.classicalPublicKey}</p>
      </div>
      <div className="mt-3 rounded-2xl border border-border px-4 py-4">
        <p className="text-[13px] text-muted-foreground">Fingerprint</p>
        <p className="mt-2 font-mono text-[13px] leading-5">
          {bundle.fingerprint.slice(0, 32)}
          <br />
          {bundle.fingerprint.slice(32)}
        </p>
      </div>
      <p className="mt-4 text-[13px] leading-5 text-muted-foreground">
        This link does not contain a private key. Paying the Bitcoin address does not use the post-quantum signature.
      </p>
    </div>
  );
}
