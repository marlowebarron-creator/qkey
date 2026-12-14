"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EstimateDialog } from "@/components/estimate-dialog";
import { YearFigures } from "@/components/year-figures";
import { buildEstimate } from "@/lib/estimate";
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
import { consumeHomeRequest, HOME_EVENT } from "@/components/logo";
import { cn } from "@/lib/utils";
import type { KeyFile } from "@/lib/types";

const STEPS = [
  {
    title: "Which classical key?",
    lede: "Bitcoin is the one to leave selected if you are not sure. Ed25519 is not a Bitcoin, Solana, or Phantom key.",
  },
  {
    title: "Which post-quantum signature?",
    lede: "ML-DSA-65 is the default. Larger means more to store. The network does not check this signature yet.",
  },
  {
    title: "How should the file be sealed?",
    lede: "This locks the download. The 24 words still restore the key. Leave ML-KEM-768 if you are not sure.",
  },
  {
    title: "Generate the key",
    lede: "Both keys come from the same 24 words, in this browser. Nothing is uploaded.",
  },
] as const;

function errorText(error: unknown): string {
  if (error instanceof Error && error.name === "KeyError") return error.message;
  return "Something went wrong before a key was created. Nothing was saved.";
}

function Choice({
  index,
  selected,
  title,
  detail,
  recommended,
  bitcoin,
  years,
  name,
  value,
  onChange,
}: {
  index: number;
  selected: boolean;
  title: string;
  detail: string;
  recommended?: boolean;
  bitcoin?: boolean;
  years: string;
  name: string;
  value: string;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "relative flex flex-1 cursor-pointer flex-col justify-center border-b py-4 pl-5 transition-colors",
        selected ? "border-white/40 bg-white/[0.035]" : "border-white/10 hover:bg-white/[0.025]",
      )}
    >
      <span
        aria-hidden
        className={cn("absolute top-4 bottom-4 left-0 w-px", selected ? (bitcoin ? "bg-bitcoin" : "bg-primary") : "bg-transparent")}
      />
      <input type="radio" name={name} value={value} checked={selected} onChange={onChange} className="sr-only" />
      <span className={cn("pt-2 font-mono text-[11px] tracking-[0.14em]", selected ? (bitcoin ? "text-bitcoin" : "text-primary") : "text-muted-foreground")}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <span>
        <span className="flex flex-wrap items-baseline gap-3">
          <span className="font-display text-[2rem] leading-none">
            {bitcoin ? <span className="mr-2 text-bitcoin">₿</span> : null}
            {title}
          </span>
          {recommended ? <span className={cn("font-mono text-[11px] tracking-[0.14em] uppercase", bitcoin ? "text-bitcoin" : "text-primary")}>Default</span> : null}
        </span>
        <span className="mt-1.5 block max-w-[36rem] text-[15px] leading-6 text-muted-foreground">{detail}</span>
        <span className={cn("mt-2 block font-display text-[1.35rem] leading-none", selected ? "text-foreground" : "text-muted-foreground")}>{years}</span>
      </span>
    </label>
  );
}

export function Generator() {
  const [step, setStep] = useState(0);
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
    const goToStart = () => {
      cancelled = true;
      consumeHomeRequest();
      setKey(null);
      setStep(0);
      setConfirmReset(false);
      setEstimateOpen(false);
      setError(null);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener(HOME_EVENT, goToStart);
    (async () => {
      if (consumeHomeRequest()) return;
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
      window.removeEventListener(HOME_EVENT, goToStart);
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

  function go(next: number) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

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
    setStep(0);
  }

  const current = STEPS[step];
  const estimate = buildEstimate({ classical, pqc, encryption });
  const visibleYears = step >= 3 ? estimate.blocks : [estimate.blocks[step]];

  return (
    <>
      {key ? (
        <div className="mx-auto w-full max-w-2xl px-5 pt-5 pb-8">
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
        </div>
      ) : (
        <div className="mx-auto w-full max-w-5xl px-5 pt-5 pb-8">
          <nav className="mb-8 flex flex-wrap gap-x-5 gap-y-2" aria-label="Steps">
            {["Classical", "Signature", "Seal", "Generate"].map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => index < step && go(index)}
                className={cn(
                  "font-mono text-[11px] tracking-[0.16em] uppercase",
                  index === step ? "text-foreground" : index < step ? "text-primary" : "text-muted-foreground",
                )}
              >
                {String(index + 1).padStart(2, "0")} {label}
              </button>
            ))}
          </nav>

          <div className="grid min-h-0 flex-1 items-stretch gap-6 md:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.15fr)] md:gap-14">
            <div className="flex flex-col justify-end md:pb-16">
              <p className="font-mono text-[11px] tracking-[0.16em] text-primary uppercase">{String(step + 1).padStart(2, "0")}</p>
              <h1 className="mt-2 font-display text-[2.9rem] leading-[1.02] sm:text-[3.4rem]">{current.title}</h1>
              <p className="mt-2 text-[16px] leading-7 text-muted-foreground">{current.lede}</p>
              {step === 0 ? (
                <p className="mt-4 text-[13px] leading-5 text-muted-foreground">
                  Bitcoin will not check the post-quantum signature.{" "}
                  <Link href="/risk" className="font-medium text-primary">
                    Why that matters
                  </Link>
                </p>
              ) : null}
            </div>

            <div key={step} className="step-panel flex min-h-[52vh] flex-col md:min-h-0">
              {step === 0 ? (
                <fieldset className="flex min-h-0 flex-1 flex-col border-t border-white/10">
                  <legend className="sr-only">Classical key</legend>
                  {(Object.keys(CLASSICAL) as ClassicalAlgorithm[]).map((id) => (
                    <Choice
                      key={id}
                      index={Object.keys(CLASSICAL).indexOf(id)}
                      name="classical"
                      value={id}
                      selected={classical === id}
                      title={CLASSICAL[id].label}
                      detail={CLASSICAL[id].summary}
                      recommended={id === "secp256k1"}
                      bitcoin={id === "secp256k1"}
                      years={buildEstimate({ classical: id, pqc, encryption }).blocks[0].years}
                      onChange={() => setClassical(id)}
                    />
                  ))}
                </fieldset>
              ) : null}

              {step === 1 ? (
                <fieldset className="flex min-h-0 flex-1 flex-col border-t border-white/10">
                  <legend className="sr-only">Post-quantum signature</legend>
                  {PQC_ALGORITHMS.map((id) => (
                    <Choice
                      key={id}
                      index={PQC_ALGORITHMS.indexOf(id)}
                      name="pqc"
                      value={id}
                      selected={pqc === id}
                      title={id}
                      recommended={PQC[id].recommended}
                      detail={`Category ${PQC[id].category} · ${PQC_SIZES[id].publicKey.toLocaleString("en-US")} byte public key. ${PQC[id].detail}`}
                      years={buildEstimate({ classical, pqc: id, encryption }).blocks[1].years}
                      onChange={() => setPqc(id)}
                    />
                  ))}
                </fieldset>
              ) : null}

              {step === 2 ? (
                <fieldset className="flex min-h-0 flex-1 flex-col border-t border-white/10">
                  <legend className="sr-only">Wallet encryption</legend>
                  {ENCRYPTION_OPTIONS.map((option) => (
                    <Choice
                      key={option.id}
                      index={ENCRYPTION_OPTIONS.indexOf(option)}
                      name="encryption"
                      value={option.id}
                      selected={encryption === option.id}
                      title={option.title}
                      detail={option.detail}
                      recommended={option.recommended}
                      years={buildEstimate({ classical, pqc, encryption: option.id }).blocks[2].years}
                      onChange={() => setEncryption(option.id)}
                    />
                  ))}
                </fieldset>
              ) : null}

              {step === 3 ? (
                <div className="border-t border-border">
                  {[
                    { label: "Classical", value: CLASSICAL[classical].label, jump: 0 },
                    { label: "Signature", value: pqc, jump: 1 },
                    {
                      label: "Seal",
                      value: ENCRYPTION_OPTIONS.find((option) => option.id === encryption)?.title ?? encryption,
                      jump: 2,
                    },
                  ].map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={() => go(row.jump)}
                      className="flex w-full items-center justify-between border-b border-border py-3 text-left"
                    >
                      <span>
                        <span className="block text-[12px] text-muted-foreground">{row.label}</span>
                        <span className="text-[15px] font-medium">{row.value}</span>
                      </span>
                      <span className="text-[13px] font-medium text-primary">Change</span>
                    </button>
                  ))}
                  <button type="button" onClick={() => setEstimateOpen(true)} className="pt-1 text-[14px] font-medium text-primary">
                    See the quantum estimate
                  </button>
                </div>
              ) : null}

              <div key={`${step}-${classical}-${pqc}-${encryption}`} className="year-pop">
                <YearFigures blocks={visibleYears} />
              </div>

              {error ? (
                <p role="alert" className="mt-3 text-[14px] leading-6 text-destructive">
                  {error}
                </p>
              ) : null}

              <div className="mt-8 flex items-center justify-between">
                {step > 0 ? (
                  <button type="button" onClick={() => go(step - 1)} className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Back
                  </button>
                ) : (
                  <span />
                )}
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => go(step + 1)}
                    className="inline-flex h-12 items-center gap-4 border border-foreground/30 bg-foreground px-5 font-mono text-[11px] tracking-[0.18em] text-background uppercase"
                  >
                    Continue
                    <span aria-hidden>→</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void generate()}
                    className="inline-flex h-12 items-center gap-4 border border-foreground/30 bg-foreground px-5 font-mono text-[11px] tracking-[0.18em] text-background uppercase disabled:opacity-60"
                  >
                    {busy ? "Generating" : "Generate"}
                    <span aria-hidden>→</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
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
