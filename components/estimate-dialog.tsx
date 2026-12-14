"use client";

import { useEffect, useRef } from "react";
import {
  PASSPHRASE_SAMPLES,
  buildEstimate,
  classicalSearchLabel,
  passphraseBits,
  type EstimateStatus,
} from "@/lib/estimate";
import { encryptionOption, type ClassicalAlgorithm, type EncryptionId, type PqcAlgorithm } from "@/lib/spec";
import { cn } from "@/lib/utils";

const TONE: Record<EstimateStatus, string> = {
  "no-practical-attack": "bg-success text-success-foreground",
  "not-today": "bg-warning text-warning-foreground",
  depends: "bg-muted text-foreground",
  guessable: "bg-destructive/10 text-destructive",
};

export function EstimateDialog({
  open,
  onClose,
  classical,
  pqc,
  encryption,
}: {
  open: boolean;
  onClose: () => void;
  classical: ClassicalAlgorithm;
  pqc: PqcAlgorithm;
  encryption: EncryptionId;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const estimate = buildEstimate({ classical, pqc, encryption });
  const needsPassword = encryptionOption(encryption).needsPassword;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="estimate-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="estimate-title"
      onClose={onClose}
    >
      <div className="max-h-[inherit] overflow-y-auto px-6 pt-6 pb-5">
        <p className="text-[13px] font-medium text-primary">Quantum estimate</p>
        <h2 id="estimate-title" className="mt-2 text-[1.65rem] font-semibold tracking-[-0.03em] leading-[1.2]">
          {estimate.headline}
        </h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{estimate.lede}</p>
        <div className="mt-6 divide-y divide-border border-y border-border">
          {estimate.blocks.map((block) => (
            <section key={block.title} className="py-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-medium">{block.title}</h3>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium", TONE[block.status])}>
                  {block.statusLabel}
                </span>
              </div>
              <p className="mt-2 font-display text-[2.2rem] leading-none">{block.years}</p>
              <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{block.yearsNote}</p>
              <p className="mt-2 text-[15px] font-medium leading-6">{block.headline}</p>
              <p className="mt-1.5 text-[14px] leading-6 text-muted-foreground">{block.detail}</p>
            </section>
          ))}
        </div>
        {needsPassword ? (
          <div className="mt-5">
            <h3 className="text-[15px] font-medium">If the passphrase is random</h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              One million guesses per second. Common words are easier than this.
            </p>
            <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
              {PASSPHRASE_SAMPLES.map((sample) => {
                const result = classicalSearchLabel(passphraseBits(sample.example));
                return (
                  <li key={sample.label} className="flex items-center justify-between gap-4 px-4 py-3">
                    <span className="text-[14px]">{sample.label}</span>
                    <span className="text-right text-[14px] font-medium">{result.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        <p className="mt-5 text-[12px] leading-5 text-muted-foreground">{estimate.footnote}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground"
        >
          Done
        </button>
      </div>
    </dialog>
  );
}
