"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EstimateDialog } from "@/components/estimate-dialog";
import { KeyResult } from "@/components/key-result";
import {
  CLASSICAL,
  ENCRYPTION_OPTIONS,
  PQC,
  PQC_ALGORITHMS,
  PQC_SIZES,
  type ClassicalAlgorithm,
  type EncryptionId,
  type PqcAlgorithm,
} from "@/lib/spec";
import { cn } from "@/lib/utils";
import type { KeyFile } from "@/lib/types";

function errorText(error: unknown): string {
  if (error instanceof Error && error.name === "KeyError") return error.message;
  return "Something went wrong before a key was created. Nothing was saved.";
}

export function Generator() {
  const [classical, setClassical] = useState<ClassicalAlgorithm>("secp256k1");
  const [pqc, setPqc] = useState<PqcAlgorithm>("ML-DSA-65");
  const [encryption, setEncryption] = useState<EncryptionId>("ml-kem-768");
  const [key, setKey] = useState<KeyFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState(false);
  const [estimateOpen, setEstimateOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await import("@/lib/session");
      const raw = session.readSessionRaw();
      const storedEncryption = session.readEncryptionId();
      if (!cancelled && storedEncryption && ENCRYPTION_OPTIONS.some((option) => option.id === storedEncryption)) {
        setEncryption(storedEncryption as EncryptionId);
      }
      if (!raw) return;
      try {
        const { parseKeyFile } = await import("@/lib/backup");
        const parsed = parseKeyFile(JSON.parse(raw));
        if (!cancelled) {
          setKey(parsed);
          setSaved(true);
        }
      } catch {
        session.clearSession();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!key) return;
    const onBefore = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBefore);
    return () => window.removeEventListener("beforeunload", onBefore);
  }, [key]);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 30));
      const { createHybridKey } = await import("@/lib/hybrid");
      const session = await import("@/lib/session");
      const created = createHybridKey({ classical, pqc });
      session.writeSessionRaw(JSON.stringify(created));
      session.writeEncryptionId(encryption);
      setKey(created);
      setSaved(false);
      setEstimateOpen(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    void import("@/lib/session").then((session) => session.clearSession());
    setKey(null);
    setSaved(false);
    setConfirmReset(false);
  }

  return (
    <>
      {key ? (
        <KeyResult
          keyFile={key}
          encryption={encryption}
          saved={saved}
          onSaved={() => setSaved(true)}
          onEstimate={() => setEstimateOpen(true)}
          onStartOver={() => setConfirmReset(true)}
          confirmReset={confirmReset}
          onKeep={() => setConfirmReset(false)}
          onDiscard={discard}
        />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void generate();
          }}
        >
          <div className="rounded-2xl bg-warning px-4 py-3 text-[14px] leading-6 text-warning-foreground">
            Bitcoin does not check the post-quantum signature. Do not send savings to the address this creates.{" "}
            <Link href="/risk" className="font-medium text-foreground underline underline-offset-4">
              Why that matters
            </Link>
          </div>

          <fieldset className="mt-8">
            <legend className="text-[13px] font-medium">Classical key</legend>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">Not sure? Leave Bitcoin selected.</p>
            <div className="mt-3 grid grid-cols-2 rounded-full bg-muted p-1">
              {(Object.keys(CLASSICAL) as ClassicalAlgorithm[]).map((id) => {
                const selected = classical === id;
                return (
                  <label
                    key={id}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-2 text-center text-[14px] font-medium",
                      selected ? "bg-white text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.06)] ring-1 ring-black/5" : "text-muted-foreground",
                    )}
                  >
                    <input
                      type="radio"
                      name="classical"
                      value={id}
                      checked={selected}
                      onChange={() => setClassical(id)}
                      className="sr-only"
                    />
                    {CLASSICAL[id].label}
                  </label>
                );
              })}
            </div>
            <p className="mt-3 text-[14px] leading-6 text-muted-foreground">{CLASSICAL[classical].summary}</p>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-[13px] font-medium">Post-quantum signature</legend>
            <div className="mt-3 space-y-2">
              {PQC_ALGORITHMS.map((id) => {
                const selected = pqc === id;
                const size = PQC_SIZES[id].publicKey.toLocaleString("en-US");
                return (
                  <label
                    key={id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3.5",
                      selected ? "border-primary bg-primary/5" : "border-border",
                    )}
                  >
                    <input
                      type="radio"
                      name="pqc"
                      value={id}
                      checked={selected}
                      onChange={() => setPqc(id)}
                      className="mt-1 accent-primary"
                    />
                    <span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-medium">{id}</span>
                        {PQC[id].recommended ? (
                          <span className="text-[12px] font-medium text-primary">Recommended</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">
                        Category {PQC[id].category} · {size} byte public key. {PQC[id].detail}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-[13px] font-medium">Wallet encryption</legend>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              This seals the downloaded file. Not sure? Leave ML-KEM-768 selected. The 24 words still restore the key.
            </p>
            <div className="mt-3 space-y-2">
              {ENCRYPTION_OPTIONS.map((option) => {
                const selected = encryption === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3.5",
                      selected ? "border-primary bg-primary/5" : "border-border",
                    )}
                  >
                    <input
                      type="radio"
                      name="encryption"
                      value={option.id}
                      checked={selected}
                      onChange={() => setEncryption(option.id)}
                      className="mt-1 accent-primary"
                    />
                    <span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-medium">{option.title}</span>
                        {option.recommended ? (
                          <span className="text-[12px] font-medium text-primary">Recommended</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">{option.detail}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={() => setEstimateOpen(true)}
            className="mt-4 text-[14px] font-medium text-primary"
          >
            See the quantum estimate
          </button>

          {error ? (
            <p role="alert" className="mt-4 text-[14px] leading-6 text-destructive">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Generating both keys…" : "Generate hybrid key"}
          </button>
        </form>
      )}
      <EstimateDialog
        open={estimateOpen}
        onClose={() => setEstimateOpen(false)}
        classical={key?.classical.algorithm ?? classical}
        pqc={key?.postQuantum.algorithm ?? pqc}
        encryption={encryption}
      />
    </>
  );
}
