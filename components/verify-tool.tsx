"use client";

import { useState } from "react";
import {
  CLASSICAL,
  ENCRYPTION_OPTIONS,
  PQC_ALGORITHMS,
  type ClassicalAlgorithm,
  type EncryptionId,
  type PqcAlgorithm,
} from "@/lib/spec";
import { formatWhen } from "@/lib/format";
import { cn } from "@/lib/utils";

type Result = {
  ok: boolean;
  title: string;
  detail: string;
  address?: string;
  fingerprint?: string;
  algorithms?: string;
  createdAt?: string;
};

function messageOf(error: unknown): string {
  if (error instanceof Error && (error.name === "KeyError" || error.message)) return error.message;
  return "Could not read that backup.";
}

export function VerifyTool() {
  const [mode, setMode] = useState<"words" | "file">("words");
  const [words, setWords] = useState("");
  const [classical, setClassical] = useState<ClassicalAlgorithm>("secp256k1");
  const [pqc, setPqc] = useState<PqcAlgorithm>("ML-DSA-65");
  const [password, setPassword] = useState("");
  const [fileText, setFileText] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [needs, setNeeds] = useState<{ password: boolean; words: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function onFile(file: File) {
    const text = await file.text();
    setFileText(text);
    setFileName(file.name);
    setResult(null);
    setError(null);
    try {
      const { parseUploaded } = await import("@/lib/backup");
      const { sealedEncryption } = await import("@/lib/seal");
      const parsed = parseUploaded(text);
      if (parsed.kind === "encrypted") {
        const encryption = sealedEncryption(parsed.value) as EncryptionId | null;
        const option = ENCRYPTION_OPTIONS.find((item) => item.id === encryption);
        setNeeds({ password: option?.needsPassword ?? true, words: Boolean(option?.kem) });
      } else {
        setNeeds(null);
      }
    } catch (err) {
      setError(messageOf(err));
      setNeeds(null);
    }
  }

  async function checkWords() {
    setBusy(true);
    setError(null);
    try {
      const { restoreFromMnemonic } = await import("@/lib/hybrid");
      const key = restoreFromMnemonic(words, classical, pqc);
      setResult({
        ok: true,
        title: "These words rebuild a key",
        detail: "Compare the address and fingerprint with what you wrote down.",
        address: key.classical.address ?? key.classical.publicKeyHex,
        fingerprint: key.fingerprint,
        algorithms: `${key.classical.algorithm} + ${key.postQuantum.algorithm}`,
        createdAt: key.createdAt,
      });
    } catch (err) {
      setResult(null);
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function checkFile() {
    if (!fileText) return;
    setBusy(true);
    setError(null);
    try {
      const { parseUploaded, parseKeyFile } = await import("@/lib/backup");
      const { openSealedFile } = await import("@/lib/seal");
      const parsed = parseUploaded(fileText);
      const key = parsed.kind === "encrypted"
        ? await openSealedFile(parsed.value, { password, mnemonic: words })
        : parseKeyFile(parsed.value);
      setResult({
        ok: true,
        title: "This file matches its recovery words",
        detail: "The public keys were rebuilt from the words and they match the file.",
        address: key.classical.address ?? key.classical.publicKeyHex,
        fingerprint: key.fingerprint,
        algorithms: `${key.classical.algorithm} + ${key.postQuantum.algorithm}`,
        createdAt: key.createdAt,
      });
    } catch (err) {
      setResult(null);
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 rounded-full bg-muted p-1">
        {[
          ["words", "Recovery words"],
          ["file", "Key file"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id as "words" | "file");
              setResult(null);
              setError(null);
            }}
            className={cn(
              "rounded-full px-3 py-2 text-[14px] font-medium",
              mode === id ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.35)] ring-1 ring-white/10" : "text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "words" ? (
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            void checkWords();
          }}
        >
          <label className="block text-[13px] font-medium" htmlFor="words">
            24 words
          </label>
          <textarea
            id="words"
            value={words}
            onChange={(event) => setWords(event.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="mt-1.5 min-h-28 w-full rounded-xl border border-input bg-card px-3 py-3 text-base text-foreground"
            placeholder="Paste the 24 words"
          />
          <fieldset className="mt-4">
            <legend className="text-[13px] font-medium">Algorithms you wrote down</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(Object.keys(CLASSICAL) as ClassicalAlgorithm[]).map((id) => (
                <label key={id} className={cn("rounded-xl border px-3 py-2 text-[14px]", classical === id ? "border-primary" : "border-border")}>
                  <input type="radio" name="v-classical" checked={classical === id} onChange={() => setClassical(id)} className="mr-2 accent-primary" />
                  {CLASSICAL[id].label}
                </label>
              ))}
            </div>
            <div className="mt-2 grid gap-2">
              {PQC_ALGORITHMS.map((id) => (
                <label key={id} className={cn("rounded-xl border px-3 py-2 text-[14px]", pqc === id ? "border-primary" : "border-border")}>
                  <input type="radio" name="v-pqc" checked={pqc === id} onChange={() => setPqc(id)} className="mr-2 accent-primary" />
                  {id}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" disabled={busy} className="mt-5 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Checking…" : "Rebuild public keys"}
          </button>
        </form>
      ) : (
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            void checkFile();
          }}
        >
          <label className="flex h-24 cursor-pointer items-center justify-center rounded-2xl border border-border text-center hover:bg-muted">
            <input
              type="file"
              accept="application/json,.json,.txt,text/plain"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void onFile(file);
              }}
            />
            <span>
              <span className="block text-[15px] font-medium">{fileName ?? "Choose a key file"}</span>
              <span className="mt-1 block text-[13px] text-muted-foreground">JSON, text, or a sealed wallet</span>
            </span>
          </label>
          {needs?.words ? (
            <label className="mt-4 block">
              <span className="text-[13px] font-medium">24 words</span>
              <textarea
                value={words}
                onChange={(event) => setWords(event.target.value)}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="mt-1.5 min-h-24 w-full rounded-xl border border-input bg-card px-3 py-3 text-base text-foreground"
              />
            </label>
          ) : null}
          {needs?.password ? (
            <label className="mt-4 block">
              <span className="text-[13px] font-medium">Passphrase</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="mt-1.5 h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground"
              />
            </label>
          ) : null}
          <button type="submit" disabled={busy || !fileText} className="mt-5 h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Checking…" : "Check file"}
          </button>
        </form>
      )}

      {error ? <p role="alert" className="mt-4 text-[14px] leading-6 text-destructive">{error}</p> : null}
      {result ? (
        <div className="mt-5 rounded-2xl bg-success px-4 py-4 text-success-foreground">
          <p className="text-[15px] font-medium">{result.title}</p>
          <p className="mt-1 text-[14px] leading-6">{result.detail}</p>
          {result.algorithms ? <p className="mt-3 text-[14px]">{result.algorithms}</p> : null}
          {result.createdAt ? <p className="text-[13px]">{formatWhen(result.createdAt)}</p> : null}
          {result.address ? <p className="mt-3 font-mono text-[13px] leading-5 break-all text-foreground">{result.address}</p> : null}
          {result.fingerprint ? (
            <p className="mt-2 font-mono text-[12px] leading-5 text-foreground">
              {result.fingerprint.slice(0, 32)}
              <br />
              {result.fingerprint.slice(32)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
