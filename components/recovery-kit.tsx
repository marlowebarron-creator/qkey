"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatWhen } from "@/lib/format";
import type { KeyFile } from "@/lib/types";

export function RecoveryKit() {
  const [state, setState] = useState<"wait" | "empty" | "ready">("wait");
  const [key, setKey] = useState<KeyFile | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await import("@/lib/session");
      const raw = session.readSessionRaw();
      if (!raw) {
        if (!cancelled) setState("empty");
        return;
      }
      try {
        const { parseKeyFile } = await import("@/lib/backup");
        const parsed = parseKeyFile(JSON.parse(raw));
        if (!cancelled) {
          setKey(parsed);
          setState("ready");
        }
      } catch {
        session.clearSession();
        if (!cancelled) setState("empty");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "wait") return <p className="text-[15px] text-muted-foreground">Opening this tab’s key…</p>;
  if (state === "empty" || !key) {
    return (
      <div>
        <p className="text-[15px] leading-6">Generate a key, then open the paper kit. The words stay in this tab until you clear them or close it.</p>
        <Link href="/" className="mt-4 inline-block text-[15px] font-medium text-primary">Create a key</Link>
      </div>
    );
  }

  const words = key.mnemonic.split(" ");
  return (
    <div>
      <div className="no-print mb-6 flex gap-4">
        <button type="button" onClick={() => window.print()} className="h-11 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground">
          Print
        </button>
        <button
          type="button"
          className="text-[14px] font-medium text-muted-foreground"
          onClick={() => {
            void import("@/lib/session").then((session) => session.clearSession());
            setKey(null);
            setState("empty");
          }}
        >
          Clear from this browser
        </button>
      </div>
      <article className="print-sheet rounded-2xl border border-border px-5 py-6">
        <p className="text-[13px] font-medium text-muted-foreground">Qkey recovery sheet</p>
        <h2 className="mt-2 text-[1.4rem] font-semibold tracking-[-0.03em]">
          {key.classical.algorithm} + {key.postQuantum.algorithm}
        </h2>
        <p className="mt-2 text-[14px] text-muted-foreground">{formatWhen(key.createdAt)} · {key.spec}</p>
        <p className="mt-4 font-mono text-[13px] leading-5">
          {key.fingerprint.slice(0, 32)}
          <br />
          {key.fingerprint.slice(32)}
        </p>
        {key.classical.address ? <p className="mt-3 font-mono text-[14px] break-all">{key.classical.address}</p> : null}
        <ol className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border sm:grid-cols-3">
          {words.map((word, index) => (
            <li key={`${word}-${index}`} className="flex gap-2 bg-card px-3 py-2">
              <span className="w-5 text-[12px] text-muted-foreground tabular-nums">{index + 1}</span>
              <span className="text-[18px] font-semibold tracking-[-0.01em]">{word}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[14px] leading-6">
          No extra passphrase. These words restore both keys only with the algorithms above.
        </p>
        <ul className="mt-6 space-y-3 text-[14px]">
          {["Written by hand", "Second copy stored somewhere else", "Verify completed", "I understand Bitcoin does not enforce ML-DSA"].map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-0.5 size-4 shrink-0 rounded-[3px] border border-foreground" />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[13px] leading-5 text-muted-foreground">Second copy location: ________________________________</p>
      </article>
    </div>
  );
}
