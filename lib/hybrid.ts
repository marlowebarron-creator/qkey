import { entropyToMnemonic, mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import * as ed from "@noble/ed25519";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { ml_dsa44, ml_dsa65, ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import * as secp from "@noble/secp256k1";
import { p2wpkhAddress, toWif } from "@/lib/address";
import { bytesToBase64 } from "@/lib/bytes";
import { ensureCurves } from "@/lib/curves";
import { fingerprintPublic } from "@/lib/fingerprint";
import {
  IMPLEMENTATION,
  KEY_WARNING,
  PQC,
  SELF_TEST_MESSAGE,
  SPEC_ID,
  algorithmId,
  type ClassicalAlgorithm,
  type PqcAlgorithm,
} from "@/lib/spec";
import type { KeyFile } from "@/lib/types";

const PQC_IMPL = {
  "ML-DSA-44": ml_dsa44,
  "ML-DSA-65": ml_dsa65,
  "ML-DSA-87": ml_dsa87,
} as const;

export class KeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KeyError";
  }
}

export function normalizeMnemonic(value: string): string {
  return value.trim().toLowerCase().split(/\s+/).filter(Boolean).join(" ");
}

export function recoverySeed(mnemonic: string): Uint8Array {
  ensureCurves();
  const phrase = normalizeMnemonic(mnemonic);
  const words = phrase.split(" ");
  if (words.length !== 24) throw new KeyError("Enter all 24 words.");
  if (!validateMnemonic(phrase, wordlist)) {
    throw new KeyError("Those words are not a valid recovery phrase. Check for a typo.");
  }
  return mnemonicToSeedSync(phrase, "");
}

function randomEntropy(): Uint8Array {
  if (typeof crypto === "undefined" || !crypto.getRandomValues) {
    throw new KeyError("Could not read randomness from this browser.");
  }
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytes;
}

function derive(seed: Uint8Array, info: string): Uint8Array {
  return hkdf(sha256, seed, utf8ToBytes(SPEC_ID), utf8ToBytes(info), 32);
}

function deriveSecp256k1(seed: Uint8Array): Uint8Array {
  for (let i = 0; i < 4; i += 1) {
    const info = i === 0 ? "secp256k1" : `secp256k1#${i}`;
    const key = derive(seed, info);
    if (secp.utils.isValidSecretKey(key)) return key;
  }
  throw new KeyError("Could not derive a valid secp256k1 key.");
}

function selfTest(key: {
  classicalAlgorithm: ClassicalAlgorithm;
  classicalSecret: Uint8Array;
  classicalPublic: Uint8Array;
  pqcAlgorithm: PqcAlgorithm;
  pqcSecret: Uint8Array;
  pqcPublic: Uint8Array;
}): void {
  const message = utf8ToBytes(SELF_TEST_MESSAGE);
  if (key.classicalAlgorithm === "secp256k1") {
    const signature = secp.sign(message, key.classicalSecret);
    if (!secp.verify(signature, message, key.classicalPublic)) {
      throw new KeyError("The key failed a signature check and was discarded.");
    }
  } else {
    const signature = ed.sign(message, key.classicalSecret);
    if (!ed.verify(signature, message, key.classicalPublic)) {
      throw new KeyError("The key failed a signature check and was discarded.");
    }
  }
  const impl = PQC_IMPL[key.pqcAlgorithm];
  const signature = impl.sign(message, key.pqcSecret, { extraEntropy: false });
  if (!impl.verify(signature, message, key.pqcPublic)) {
    throw new KeyError("The key failed a signature check and was discarded.");
  }
}

export function restoreFromMnemonic(
  mnemonic: string,
  classical: ClassicalAlgorithm,
  pqc: PqcAlgorithm,
  now = new Date(),
): KeyFile {
  ensureCurves();
  const phrase = normalizeMnemonic(mnemonic);
  const words = phrase.split(" ");
  if (words.length !== 24) {
    throw new KeyError("Enter all 24 words.");
  }
  if (!validateMnemonic(phrase, wordlist)) {
    throw new KeyError("Those words are not a valid recovery phrase. Check for a typo.");
  }
  if (!(classical in { secp256k1: true, ed25519: true })) {
    throw new KeyError("Choose Bitcoin or Ed25519.");
  }
  if (!PQC_IMPL[pqc]) throw new KeyError("Choose an ML-DSA parameter set.");

  const seed = recoverySeed(phrase);
  const classicalSecret =
    classical === "secp256k1" ? deriveSecp256k1(seed) : derive(seed, "ed25519");
  const classicalPublic =
    classical === "secp256k1"
      ? secp.getPublicKey(classicalSecret, true)
      : ed.getPublicKey(classicalSecret);

  const pqcSeed = derive(seed, pqc);
  const impl = PQC_IMPL[pqc];
  const pair = impl.keygen(pqcSeed);
  const fingerprint = fingerprintPublic(classical, classicalPublic, pqc, pair.publicKey);

  selfTest({
    classicalAlgorithm: classical,
    classicalSecret,
    classicalPublic,
    pqcAlgorithm: pqc,
    pqcSecret: pair.secretKey,
    pqcPublic: pair.publicKey,
  });

  const meta = PQC[pqc];
  const key: KeyFile = {
    format: "hybrid-btc-key",
    version: 1,
    spec: SPEC_ID,
    warning: KEY_WARNING,
    createdAt: now.toISOString(),
    passphrase: "",
    algorithms: algorithmId(classical, pqc),
    classical: {
      algorithm: classical,
      publicKeyHex: bytesToHex(classicalPublic),
      privateKeyHex: bytesToHex(classicalSecret),
      ...(classical === "secp256k1"
        ? {
            wif: toWif(classicalSecret),
            address: p2wpkhAddress(classicalPublic),
            addressType: "p2wpkh" as const,
          }
        : {}),
    },
    postQuantum: {
      algorithm: pqc,
      nistCategory: meta.category,
      publicKeyBase64: bytesToBase64(pair.publicKey),
      secretKeyBase64: bytesToBase64(pair.secretKey),
      publicKeyBytes: pair.publicKey.length,
      secretKeyBytes: pair.secretKey.length,
    },
    mnemonic: phrase,
    fingerprint,
    implementation: IMPLEMENTATION,
  };
  return key;
}

export function createHybridKey(options: {
  classical: ClassicalAlgorithm;
  pqc: PqcAlgorithm;
  entropy?: Uint8Array;
  now?: Date;
}): KeyFile {
  ensureCurves();
  const entropy = options.entropy ? new Uint8Array(options.entropy) : randomEntropy();
  if (entropy.length !== 32) throw new KeyError("Entropy must be 32 bytes.");
  const mnemonic = entropyToMnemonic(entropy, wordlist);
  if (!options.entropy) entropy.fill(0);
  return restoreFromMnemonic(mnemonic, options.classical, options.pqc, options.now ?? new Date());
}

export function publicMaterial(key: KeyFile): {
  classicalPublic: Uint8Array;
  pqcPublic: Uint8Array;
} {
  return {
    classicalPublic: hexToBytes(key.classical.publicKeyHex),
    pqcPublic: Uint8Array.from(atob(key.postQuantum.publicKeyBase64), (c) => c.charCodeAt(0)),
  };
}
