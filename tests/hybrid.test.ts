import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { p2wpkhAddress, toWif, wifToSecret } from "@/lib/address";
import { buildChecklist } from "@/lib/checklist";
import { buildEstimate, classicalSearchLabel, passphraseBits, yearsFromLog2Ops } from "@/lib/estimate";
import { formatWhen } from "@/lib/format";
import { createHybridKey, restoreFromMnemonic } from "@/lib/hybrid";
import { toPublicBundle, toShareToken, bundleFromToken } from "@/lib/public";
import { openSealedFile, sealKeyFile } from "@/lib/seal";
import { IMPLEMENTATION } from "@/lib/spec";
import * as secp from "@noble/secp256k1";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

const entropy = Uint8Array.from({ length: 32 }, (_, i) => i + 1);

describe("bitcoin address", () => {
  it("round-trips the known compressed WIF for private key 1", () => {
    const secret = new Uint8Array(32);
    secret[31] = 1;
    expect(toWif(secret)).toBe("KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn");
    expect(wifToSecret(toWif(secret))).toEqual(secret);
    const address = p2wpkhAddress(secp.getPublicKey(secret, true));
    expect(address.startsWith("bc1q")).toBe(true);
  });
});

describe("hybrid keys", () => {
  it("is deterministic and the post-quantum size does not change the Bitcoin address", () => {
    const a = createHybridKey({ classical: "secp256k1", pqc: "ML-DSA-65", entropy, now: new Date("2026-01-01T00:00:00.000Z") });
    const b = createHybridKey({ classical: "secp256k1", pqc: "ML-DSA-65", entropy, now: new Date("2026-01-01T00:00:00.000Z") });
    const c = createHybridKey({ classical: "secp256k1", pqc: "ML-DSA-44", entropy, now: new Date("2026-01-01T00:00:00.000Z") });
    expect(a.fingerprint).toBe(b.fingerprint);
    expect(a.classical.address).toBe(c.classical.address);
    expect(a.postQuantum.publicKeyBase64).not.toBe(c.postQuantum.publicKeyBase64);
    expect(a.mnemonic.split(" ")).toHaveLength(24);
    expect(a.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(restoreFromMnemonic(a.mnemonic, "secp256k1", "ML-DSA-65", new Date("2026-01-01T00:00:00.000Z")).fingerprint).toBe(a.fingerprint);
    expect(ml_dsa65.lengths.publicKey).toBe(a.postQuantum.publicKeyBytes);
  });

  it("makes an Ed25519 key with no Bitcoin address", () => {
    const key = createHybridKey({ classical: "ed25519", pqc: "ML-DSA-65", entropy });
    expect(key.classical.address).toBeUndefined();
    expect(key.classical.publicKeyHex).toHaveLength(64);
  });
});

describe("wallet seal", () => {
  const key = createHybridKey({ classical: "secp256k1", pqc: "ML-DSA-65", entropy, now: new Date("2026-01-01T00:00:00.000Z") });

  it("round-trips a passphrase seal and rejects the wrong passphrase", async () => {
    const file = await sealKeyFile(key, "aes-256-passphrase", "correct-horse-battery", 100_000);
    expect(file.encryption).toBe("aes-256-passphrase");
    const opened = await openSealedFile(file, { password: "correct-horse-battery" });
    expect(opened.fingerprint).toBe(key.fingerprint);
    await expect(openSealedFile(file, { password: "wrong-horse-battery" })).rejects.toThrow(/passphrase/i);
  });

  it("round-trips an ML-KEM seal with the words and not with a passphrase", async () => {
    const file = await sealKeyFile(key, "ml-kem-768");
    expect(file.kem).toBe("ML-KEM-768");
    expect(file.kemCiphertext).toBeTruthy();
    expect(JSON.stringify(file)).not.toContain(key.mnemonic.split(" ")[0]);
    const opened = await openSealedFile(file, { mnemonic: key.mnemonic });
    expect(opened.fingerprint).toBe(key.fingerprint);
    await expect(openSealedFile(file, { mnemonic: key.mnemonic.split(" ").reverse().join(" ") })).rejects.toThrow();
    expect(ml_kem768.lengths.publicKey).toBe(1184);
  });
});

describe("public links", () => {
  it("does not carry private material and checks the fingerprint", () => {
    const key = createHybridKey({ classical: "secp256k1", pqc: "ML-DSA-44", entropy });
    const bundle = toPublicBundle(key);
    const encoded = JSON.stringify(bundle);
    expect(encoded).not.toContain(key.mnemonic);
    expect(encoded).not.toContain(key.classical.privateKeyHex);
    expect(bundleFromToken(toShareToken(bundle)).fingerprint).toBe(key.fingerprint);
  });
});

describe("timestamps", () => {
  it("formats a creation time without throwing", () => {
    expect(() => formatWhen("2026-01-01T00:00:00.000Z")).not.toThrow();
    expect(formatWhen("2026-01-01T00:00:00.000Z").length).toBeGreaterThan(8);
    expect(formatWhen("not-a-date")).toBe("not-a-date");
  });
});

describe("estimates", () => {
  it("states the Litinski range and refuses to call ML-DSA uncrackable", () => {
    const estimate = buildEstimate({ classical: "secp256k1", pqc: "ML-DSA-65", encryption: "ml-kem-768" });
    expect(estimate.blocks[0].detail).toContain("10 minutes");
    expect(estimate.blocks[0].detail).toContain("38 hours");
    expect(estimate.blocks[1].headline).toBe("No known attack");
    expect(estimate.blocks[1].detail.toLowerCase()).toContain("overstates the proof");
    expect(yearsFromLog2Ops(128)).toBe("10^19 years");
    expect(estimate.blocks[0].years).toBe("10^19 years");
    expect(estimate.blocks[1].years).toBe("10^38 years");
    expect(estimate.blocks[2].years).toMatch(/years$/);
  });

  it("marks a short passphrase as guessable and a long random one as impractical", () => {
    expect(classicalSearchLabel(passphraseBits("abcdefgh")).status).toBe("guessable");
    expect(classicalSearchLabel(passphraseBits("Abcdefghijkl12!@")).status).toBe("no-practical-attack");
  });
});

describe("checklist", () => {
  it("warns hardware-wallet users not to type the words into the device", () => {
    const steps = buildChecklist({ wallets: ["ledger"], chains: ["solana"], stake: "savings" });
    const text = steps.map((step) => `${step.title} ${step.body}`).join(" ");
    expect(text).toMatch(/Do not move savings/);
    expect(text).toMatch(/Do not type these words/);
    expect(text).toMatch(/Phantom/);
  });
});

describe("library versions", () => {
  it("matches the installed packages", () => {
    const version = (name: string) => JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8")).version as string;
    expect(version("@noble/post-quantum")).toBe(IMPLEMENTATION.noblePostQuantum);
    expect(version("@noble/secp256k1")).toBe(IMPLEMENTATION.nobleSecp256k1);
  });
});
