import { base64ToBytes } from "@/lib/bytes";
import { KeyError, normalizeMnemonic, restoreFromMnemonic } from "@/lib/hybrid";
import {
  KEY_WARNING,
  MAX_UPLOAD_CHARS,
  PQC,
  SPEC_ID,
  algorithmId,
  type ClassicalAlgorithm,
  type PqcAlgorithm,
} from "@/lib/spec";
import type { EncryptedFile, KeyFile } from "@/lib/types";
import { fileStamp } from "@/lib/format";

const BEGIN = "-----BEGIN QKEY JSON-----";
const END = "-----END QKEY JSON-----";

const CLASSICAL = new Set<ClassicalAlgorithm>(["secp256k1", "ed25519"]);
const PQC_SET = new Set<PqcAlgorithm>(["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"]);

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function keyFilename(key: Pick<KeyFile, "algorithms" | "createdAt">, ext: string): string {
  const algorithms = key.algorithms.toLowerCase().replace(/\+/g, "-");
  return `qkey-${algorithms}-${fileStamp(key.createdAt)}.${ext}`;
}

export function toTextFile(key: KeyFile): string {
  const lines = [
    "QKEY",
    KEY_WARNING,
    "",
    `Spec: ${key.spec}`,
    `Created: ${key.createdAt}`,
    `Algorithms: ${key.classical.algorithm} + ${key.postQuantum.algorithm}`,
    `Fingerprint: ${key.fingerprint}`,
  ];
  if (key.classical.address) lines.push(`Bitcoin address: ${key.classical.address}`);
  else lines.push(`Classical public key: ${key.classical.publicKeyHex}`);
  lines.push(
    "",
    "Recovery words (no extra passphrase):",
    key.mnemonic,
    "",
    "Write the algorithm pair next to the words. A different ML-DSA size restores a different post-quantum key.",
    "",
    BEGIN,
    JSON.stringify(key, null, 2),
    END,
    "",
  );
  return lines.join("\n");
}

export function parseUploaded(text: string):
  | { kind: "key"; value: unknown }
  | { kind: "encrypted"; value: unknown } {
  if (text.length > MAX_UPLOAD_CHARS) throw new KeyError("That file is too large.");
  const source = text.replace(/^\uFEFF/, "");
  let data: unknown;
  try {
    const start = source.indexOf(BEGIN);
    const end = source.indexOf(END);
    if (start !== -1 && end > start) {
      data = JSON.parse(source.slice(start + BEGIN.length, end).trim());
    } else {
      data = JSON.parse(source);
    }
  } catch {
    throw new KeyError("This file is not a Qkey backup.");
  }
  if (isEncryptedFile(data)) return { kind: "encrypted", value: data };
  return { kind: "key", value: data };
}

export function isEncryptedFile(value: unknown): value is EncryptedFile {
  return isRecord(value) && value.format === "hybrid-btc-encrypted-backup";
}

export function parseKeyFile(value: unknown): KeyFile {
  if (!isRecord(value)) throw new KeyError("This file is not a Qkey backup.");
  if (value.format !== "hybrid-btc-key" || value.version !== 1 || value.spec !== SPEC_ID) {
    throw new KeyError("This file is not a hybrid-btc-1 key.");
  }
  const classical = isRecord(value.classical) ? value.classical : null;
  const postQuantum = isRecord(value.postQuantum) ? value.postQuantum : null;
  if (!classical || !postQuantum) throw new KeyError("This file is missing its keys.");
  const classicalAlgorithm = classical.algorithm;
  const pqcAlgorithm = postQuantum.algorithm;
  if (typeof classicalAlgorithm !== "string" || !CLASSICAL.has(classicalAlgorithm as ClassicalAlgorithm)) {
    throw new KeyError("This file has an unknown classical algorithm.");
  }
  if (typeof pqcAlgorithm !== "string" || !PQC_SET.has(pqcAlgorithm as PqcAlgorithm)) {
    throw new KeyError("This file has an unknown post-quantum algorithm.");
  }
  if (typeof value.mnemonic !== "string") throw new KeyError("This file has no recovery words.");
  if (value.passphrase !== "") {
    throw new KeyError("This version does not use an extra BIP-39 passphrase.");
  }

  const rebuilt = restoreFromMnemonic(
    value.mnemonic,
    classicalAlgorithm as ClassicalAlgorithm,
    pqcAlgorithm as PqcAlgorithm,
    new Date(typeof value.createdAt === "string" ? value.createdAt : Date.now()),
  );

  const same =
    rebuilt.classical.publicKeyHex === String(classical.publicKeyHex).toLowerCase() &&
    rebuilt.classical.privateKeyHex === String(classical.privateKeyHex).toLowerCase() &&
    rebuilt.fingerprint === value.fingerprint &&
    rebuilt.mnemonic === normalizeMnemonic(value.mnemonic) &&
    rebuilt.algorithms === value.algorithms &&
    bytesEqual(base64ToBytes(String(postQuantum.publicKeyBase64)), base64ToBytes(rebuilt.postQuantum.publicKeyBase64)) &&
    bytesEqual(base64ToBytes(String(postQuantum.secretKeyBase64)), base64ToBytes(rebuilt.postQuantum.secretKeyBase64));

  if (!same) {
    throw new KeyError("This file does not match its recovery words. It may have been edited.");
  }
  if (classicalAlgorithm === "secp256k1") {
    if (classical.address !== rebuilt.classical.address || classical.wif !== rebuilt.classical.wif) {
      throw new KeyError("This file does not match its recovery words. It may have been edited.");
    }
  } else if (classical.address || classical.wif) {
    throw new KeyError("This Ed25519 file should not contain a Bitcoin address.");
  }
  if (algorithmId(classicalAlgorithm as ClassicalAlgorithm, pqcAlgorithm as PqcAlgorithm) !== value.algorithms) {
    throw new KeyError("The algorithm label does not match the keys.");
  }
  if (postQuantum.nistCategory !== PQC[pqcAlgorithm as PqcAlgorithm].category) {
    throw new KeyError("The security category does not match the parameter set.");
  }
  if (typeof value.warning !== "string" || value.warning.length < 20) {
    throw new KeyError("This file is missing its warning.");
  }

  return {
    ...rebuilt,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : rebuilt.createdAt,
    warning: value.warning,
  };
}
