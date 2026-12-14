"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { ListGroup } from "@/components/list";
import { buildEstimate, classicalSearchLabel, passphraseBits } from "@/lib/estimate";
import { YearFigures } from "@/components/year-figures";
import { formatWhen } from "@/lib/format";
import {
  CLASSICAL,
  ENCRYPTION_OPTIONS,
  MIN_PASSWORD_LENGTH,
  PQC,
  SPEC_ID,
  encryptionOption,
  type EncryptionId,
} from "@/lib/spec";
import type { KeyFile } from "@/lib/types";
import { cn } from "@/lib/utils";

const SAFETY = [
  ["Do not share the private key", "The words, the key file, and the WIF are the key. The address and fingerprint are safe to show."],
  ["Keep a copy offline", "Write the words on paper. A photo, a cloud drive, or email is a copy you do not control."],
  ["Make two copies", "Store them in different places. One copy is not a backup."],
  ["Check it", "Open Verify and confirm the address and fingerprint before you close this tab."],
  ["Do not fund it with savings", "Bitcoin will not require the post-quantum signature. This is preparation, not a vault."],
] as const;

function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && error.name === "KeyError") return error.message;
  return fallback;
}

function CopyControl({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          window.setTimeout(() => setDone(false), 1600);
        } catch {
          setDone(false);
        }
      }}
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary"
    >
      {done ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export function KeyResult({
  keyFile,
  encryption,
  saved,
  onSaved,
  onEstimate,
  onStartOver,
  confirmReset,
  onKeep,
  onDiscard,
}: {
  keyFile: KeyFile;
  encryption: EncryptionId;
  saved: boolean;
  onSaved: () => void;
  onEstimate: () => void;
  onStartOver: () => void;
  confirmReset: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  const router = useRouter();
  const option = encryptionOption(encryption);
  const [showWords, setShowWords] = useState(false);
  const [panel, setPanel] = useState<"password" | "qr" | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sealError, setSealError] = useState<string | null>(null);
  const [sealing, setSealing] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [qrs, setQrs] = useState<{ address?: string; fingerprint: string } | null>(null);
  const words = keyFile.mnemonic.split(" ");
  const category = PQC[keyFile.postQuantum.algorithm].category;
  const search = classicalSearchLabel(passphraseBits(password));
  const passwordReady = !option.needsPassword || (password.length >= MIN_PASSWORD_LENGTH && password === confirm);

  async function downloadPlain(kind: "json" | "text") {
    const backup = await import("@/lib/backup");
    const { downloadText } = await import("@/lib/download");
    if (kind === "json") {
      downloadText(backup.keyFilename(keyFile, "json"), JSON.stringify(keyFile, null, 2), "application/json");
      setFlash("Unencrypted key file downloaded. Anyone who can read it has the key.");
    } else {
      downloadText(backup.keyFilename(keyFile, "txt"), backup.toTextFile(keyFile), "text/plain");
      setFlash("Text file downloaded. It contains the private key.");
    }
    onSaved();
  }

  async function downloadSealed() {
    setSealing(true);
    setSealError(null);
    try {
      const { sealKeyFile } = await import("@/lib/seal");
      const { downloadText } = await import("@/lib/download");
      const { keyFilename } = await import("@/lib/backup");
      const file = await sealKeyFile(keyFile, encryption, option.needsPassword ? password : undefined);
      downloadText(keyFilename(keyFile, "sealed.json"), JSON.stringify(file, null, 2), "application/json");
      setFlash(
        option.kem
          ? "Sealed wallet downloaded. Open it later with the 24 words."
          : "Sealed wallet downloaded. The passphrase is not stored in the file.",
      );
      setPanel(null);
      onSaved();
    } catch (error) {
      setSealError(errorText(error, "Could not seal the wallet."));
    } finally {
      setSealing(false);
    }
  }

  async function showQr() {
    if (panel === "qr") {
      setPanel(null);
      return;
    }
    const { default: QR } = await import("qrcode");
    const fingerprint = await QR.toDataURL(`qkey:${keyFile.fingerprint}`, {
      margin: 1,
      width: 240,
      errorCorrectionLevel: "M",
      color: { dark: "#1a1d24", light: "#ffffff" },
    });
    let address: string | undefined;
    if (keyFile.classical.address) {
      address = await QR.toDataURL(keyFile.classical.address, {
        margin: 1,
        width: 240,
        errorCorrectionLevel: "M",
        color: { dark: "#1a1d24", light: "#ffffff" },
      });
    }
    setQrs({ address, fingerprint });
    setPanel("qr");
  }

  async function savePublic() {
    const { toPublicBundle, toShareToken } = await import("@/lib/public");
    const { saveToRing } = await import("@/lib/ring");
    const bundle = toPublicBundle(keyFile);
    const result = saveToRing(bundle);
    if (result === "saved") setFlash("Public key saved in this browser.");
    else if (result === "duplicate") setFlash("This public key is already saved in this browser.");
    else if (result === "full") setFlash("This browser already has 30 public keys. Remove one first.");
    else setFlash("This browser blocked local storage. The key is still on this screen.");
    if (result === "saved" || result === "duplicate") onSaved();
    return toShareToken(bundle);
  }

  async function copyLink() {
    try {
      const { toPublicBundle, toShareToken } = await import("@/lib/public");
      const token = toShareToken(toPublicBundle(keyFile));
      await navigator.clipboard.writeText(`${window.location.origin}/share#${token}`);
      setFlash("Public link copied. It does not contain the private key.");
    } catch {
      setFlash("Could not copy the link. You can still download the public record.");
    }
  }

  async function openKit() {
    const session = await import("@/lib/session");
    session.writeSessionRaw(JSON.stringify(keyFile));
    session.writeEncryptionId(encryption);
    router.push("/recovery-kit");
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[1.35rem] font-semibold tracking-[-0.03em]">
            {keyFile.classical.algorithm} + {keyFile.postQuantum.algorithm}
          </h2>
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
            {CLASSICAL[keyFile.classical.algorithm].title} is the classical signature. {keyFile.postQuantum.algorithm} is the NIST post-quantum signature, category {category}. The network does not check the second one.
          </p>
        </div>
      </div>

      <div className="mt-4" aria-hidden>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((step) => (
            <div key={step} className={cn("h-1 flex-1 rounded-full", step <= category ? "bg-primary" : "bg-border")} />
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">NIST security category {category} of 5</p>
      </div>

      <YearFigures blocks={buildEstimate({ classical: keyFile.classical.algorithm, pqc: keyFile.postQuantum.algorithm, encryption }).blocks} />
      <button type="button" onClick={onEstimate} className="mt-3 text-[14px] font-medium text-primary">
        Read the full estimate
      </button>

      <p className="mt-6 text-[13px] text-muted-foreground">
        {formatWhen(keyFile.createdAt)} · {SPEC_ID}
      </p>

      <div className="mt-3 rounded-2xl bg-muted px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-muted-foreground">
            {keyFile.classical.address ? "Bitcoin address" : "Ed25519 public key"}
          </p>
          <CopyControl value={keyFile.classical.address ?? keyFile.classical.publicKeyHex} />
        </div>
        <p className="mt-2 font-mono text-[14px] leading-6 break-all">
          {keyFile.classical.address ?? keyFile.classical.publicKeyHex}
        </p>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
          {keyFile.classical.address
            ? "Only secp256k1 protects coins sent here. The ML-DSA key is not enforced."
            : "This is not a Solana address and will not work in Phantom."}
        </p>
      </div>

      <div className="mt-3 rounded-2xl border border-border px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-muted-foreground">Fingerprint</p>
          <CopyControl value={keyFile.fingerprint} />
        </div>
        <p className="mt-2 font-mono text-[13px] leading-5">
          {keyFile.fingerprint.slice(0, 32)}
          <br />
          {keyFile.fingerprint.slice(32)}
        </p>
      </div>

      <section className="mt-8">
        <h3 className="text-[15px] font-medium">Recovery words</h3>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
          These 24 words restore both keys, together with {keyFile.classical.algorithm} + {keyFile.postQuantum.algorithm}. There is no extra passphrase.
        </p>
        {showWords ? (
          <>
            <ol className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border sm:grid-cols-3">
              {words.map((word, index) => (
                <li key={`${word}-${index}`} className="flex items-baseline gap-2 bg-card px-3 py-2.5">
                  <span className="w-5 text-[12px] text-muted-foreground tabular-nums">{index + 1}</span>
                  <span className="text-[18px] font-semibold tracking-[-0.01em]">{word}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 flex gap-4">
              <CopyControl value={keyFile.mnemonic} />
              <button type="button" onClick={() => setShowWords(false)} className="text-[13px] font-medium text-muted-foreground">
                Hide
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowWords(true);
              onSaved();
            }}
            className="mt-3 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground"
          >
            Show the 24 words
          </button>
        )}
      </section>

      <section className="mt-8">
        <h3 className="text-[15px] font-medium">Before you close this tab</h3>
        <ul className="mt-3 overflow-hidden rounded-2xl bg-muted">
          {SAFETY.map(([title, body]) => (
            <li key={title} className="px-4 py-3.5 not-last:border-b not-last:border-background">
              <p className="text-[15px] font-medium">{title}</p>
              <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h3 className="text-[15px] font-medium">Save a sealed wallet</h3>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
          {ENCRYPTION_OPTIONS.find((item) => item.id === encryption)?.title}. {option.detail}
        </p>
        {option.needsPassword ? (
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="text-[13px] font-medium">Passphrase</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                className="mt-1.5 h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground"
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-medium">Confirm passphrase</span>
              <input
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
                className="mt-1.5 h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground"
              />
            </label>
            {password.length > 0 ? (
              <p className={cn("text-[13px] leading-5", search.status === "guessable" ? "text-destructive" : "text-muted-foreground")}>
                If these characters were random: {search.label}. A sentence of common words is weaker.
              </p>
            ) : (
              <p className="text-[13px] leading-5 text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters. This cannot be reset.</p>
            )}
            {password !== confirm && confirm.length > 0 ? (
              <p className="text-[13px] text-destructive">Those passphrases do not match.</p>
            ) : null}
          </div>
        ) : null}
        {sealError ? <p className="mt-3 text-[14px] text-destructive">{sealError}</p> : null}
        <button
          type="button"
          disabled={sealing || !passwordReady}
          onClick={() => void downloadSealed()}
          className="mt-3 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
        >
          {sealing ? "Sealing…" : "Download sealed wallet"}
        </button>
        <div className="mt-3">
        <ListGroup>
          <button type="button" className="flex w-full items-center px-4 py-3.5 text-left hover:bg-muted" onClick={() => void downloadPlain("json")}>
            <span>
              <span className="block text-[15px] font-medium">Unencrypted key file</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">JSON. This is the private key in the clear.</span>
            </span>
          </button>
          <button type="button" className="flex w-full items-center px-4 py-3.5 text-left hover:bg-muted" onClick={() => void downloadPlain("text")}>
            <span>
              <span className="block text-[15px] font-medium">Text file</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">The words and the keys, for a plain editor.</span>
            </span>
          </button>
          <button type="button" className="flex w-full items-center px-4 py-3.5 text-left hover:bg-muted" onClick={() => void showQr()}>
            <span>
              <span className="block text-[15px] font-medium">QR codes</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Address and fingerprint. Not the private key.</span>
            </span>
          </button>
          <button type="button" className="flex w-full items-center px-4 py-3.5 text-left hover:bg-muted" onClick={() => void copyLink()}>
            <span>
              <span className="block text-[15px] font-medium">Copy public link</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">A page with the public keys only.</span>
            </span>
          </button>
        </ListGroup>
        </div>
        {flash ? <p className="mt-3 text-[13px] leading-5 text-muted-foreground">{flash}</p> : null}
        {panel === "qr" && qrs ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {qrs.address ? (
              <figure className="rounded-2xl border border-border p-4 text-center">
                <Image src={qrs.address} alt="QR code of the Bitcoin address" width={240} height={240} unoptimized className="mx-auto" />
                <figcaption className="mt-2 text-[13px] leading-5 text-muted-foreground">
                  Bitcoin address. Sending funds here does not use the post-quantum key.
                </figcaption>
              </figure>
            ) : null}
            <figure className="rounded-2xl border border-border p-4 text-center">
              <Image src={qrs.fingerprint} alt="QR code of the key fingerprint" width={240} height={240} unoptimized className="mx-auto" />
              <figcaption className="mt-2 text-[13px] leading-5 text-muted-foreground">
                Fingerprint. The post-quantum public key is too large for a reliable QR code.
              </figcaption>
            </figure>
          </div>
        ) : null}
      </section>

      <section className="mt-8">
        <h3 className="text-[15px] font-medium">Next</h3>
        <div className="mt-3">
          <ListGroup>
            <Link href="/verify" className="block px-4 py-3.5 hover:bg-muted">
              <span className="block text-[15px] font-medium">Check this backup</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Rebuild the address from the words or the file.</span>
            </Link>
            <button type="button" onClick={() => void openKit()} className="block w-full px-4 py-3.5 text-left hover:bg-muted">
              <span className="block text-[15px] font-medium">Paper recovery kit</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">A sheet you can print from this tab.</span>
            </button>
            <Link href="/checklist" className="block px-4 py-3.5 hover:bg-muted">
              <span className="block text-[15px] font-medium">Wallet checklist</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">A plan based on the wallets you already use.</span>
            </Link>
            <button type="button" onClick={() => void savePublic()} className="block w-full px-4 py-3.5 text-left hover:bg-muted">
              <span className="block text-[15px] font-medium">Save the public key here</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">Stored in this browser. Never the private key.</span>
            </button>
          </ListGroup>
        </div>
      </section>

      <div className="mt-8">
        {confirmReset ? (
          <div className="rounded-2xl bg-muted px-4 py-4">
            <p className="text-[15px] leading-6">
              {saved
                ? "Starting over clears this tab. Files you downloaded, and words you wrote down, stay where you put them."
                : "This key is only on this screen. Starting over discards it."}
            </p>
            <div className="mt-3 flex gap-4">
              <button type="button" onClick={onDiscard} className="text-[14px] font-medium text-destructive">
                Start over
              </button>
              <button type="button" onClick={onKeep} className="text-[14px] font-medium">
                Keep this key
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={onStartOver} className="text-[14px] font-medium text-muted-foreground">
            Start over
          </button>
        )}
      </div>
    </div>
  );
}
