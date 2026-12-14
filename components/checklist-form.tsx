"use client";

import { useMemo, useState } from "react";
import { CHAINS, STAKES, WALLETS, buildChecklist, type ChainId, type StakeId, type WalletId } from "@/lib/checklist";
import { cn } from "@/lib/utils";

export function ChecklistForm() {
  const [wallets, setWallets] = useState<WalletId[]>([]);
  const [chains, setChains] = useState<ChainId[]>([]);
  const [stake, setStake] = useState<StakeId>("practice");
  const [built, setBuilt] = useState(false);
  const steps = useMemo(() => (built ? buildChecklist({ wallets, chains, stake }) : []), [built, wallets, chains, stake]);

  function toggleWallet(id: WalletId) {
    setBuilt(false);
    setWallets((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleChain(id: ChainId) {
    setBuilt(false);
    setChains((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <div>
      <fieldset>
        <legend className="text-[13px] font-medium">Bitcoin wallets you use</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {WALLETS.map((wallet) => {
            const on = wallets.includes(wallet.id);
            return (
              <button
                key={wallet.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleWallet(wallet.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[14px]",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
              >
                {wallet.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-[13px] font-medium">Anything else</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CHAINS.map((chain) => {
            const on = chains.includes(chain.id);
            return (
              <button
                key={chain.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleChain(chain.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[14px]",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
              >
                {chain.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-[13px] font-medium">What is this key for?</legend>
        <div className="mt-3 space-y-2">
          {STAKES.map((item) => (
            <label key={item.id} className={cn("block rounded-2xl border px-4 py-3.5", stake === item.id ? "border-primary bg-primary/5" : "border-border")}>
              <input type="radio" name="stake" checked={stake === item.id} onChange={() => { setStake(item.id); setBuilt(false); }} className="mr-2 accent-primary" />
              <span className="text-[15px] font-medium">{item.title}</span>
              <span className="mt-1 block pl-6 text-[13px] leading-5 text-muted-foreground">{item.detail}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" onClick={() => setBuilt(true)} className="mt-6 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">
        Build my checklist
      </button>
      {built ? (
        <ol className="mt-8 space-y-6">
          {steps.map((step, index) => (
            <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="text-[15px] font-medium text-muted-foreground tabular-nums">{index + 1}</span>
              <div>
                <h2 className="text-[16px] font-semibold">{step.title}</h2>
                <p className="mt-1 text-[15px] leading-6">{step.body}</p>
              </div>
            </li>
          ))}
          <li className="no-print">
            <button type="button" onClick={() => window.print()} className="text-[14px] font-medium text-primary">
              Print this checklist
            </button>
          </li>
        </ol>
      ) : null}
    </div>
  );
}
