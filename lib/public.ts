import { bytesToBase64Url, bytesToUtf8, utf8ToBytes } from "@/lib/bytes";
import { base64ToBytes } from "@/lib/bytes";
import { fingerprintPublic } from "@/lib/fingerprint";
import { hexToBytes } from "@noble/hashes/utils.js";
import { PQC, SPEC_ID } from "@/lib/spec";
import type { KeyFile, PublicBundle } from "@/lib/types";

const FORBIDDEN = new Set([
  "mnemonic",
  "privateKey",
  "privateKeyHex",
  "secretKey",
  "secretKeyBase64",
  "wif",
  "ciphertext",
  "password",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function containsForbidden(value: unknown): boolean {
  if (!isRecord(value) && !Array.isArray(value)) return false;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN.has(key)) return true;
    if (containsForbidden(child)) return true;
  }
  return false;
}

export function toPublicBundle(key: KeyFile): PublicBundle {
  return {
    format: "hybrid-btc-public",
    version: 1,
    spec: SPEC_ID,
    createdAt: key.createdAt,
    algorithms: key.algorithms,
    classical: key.classical.algorithm,
    postQuantum: key.postQuantum.algorithm,
    nistCategory: key.postQuantum.nistCategory,
    classicalPublicKey: key.classical.publicKeyHex,
    postQuantumPublicKey: key.postQuantum.publicKeyBase64,
    ...(key.classical.address
      ? { address: key.classical.address, addressType: "p2wpkh" as const }
      : {}),
    fingerprint: key.fingerprint,
  };
}

export function toShareToken(bundle: PublicBundle): string {
  return `qkey1.${bytesToBase64Url(utf8ToBytes(JSON.stringify(bundle)))}`;
}

export function bundleFromToken(token: string): PublicBundle {
  const trimmed = token.trim().replace(/^#/, "");
  const prefix = "qkey1.";
  if (!trimmed.startsWith(prefix)) {
    throw new Error("This link is not a Qkey public key.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytesToUtf8(base64ToBytes(trimmed.slice(prefix.length))));
  } catch {
    throw new Error("This link is damaged.");
  }
  if (containsForbidden(parsed)) {
    throw new Error("This link contains private material. Close the tab and do not share it.");
  }
  return assertBundle(parsed);
}

export function assertBundle(value: unknown): PublicBundle {
  if (!isRecord(value)) throw new Error("This public key is unreadable.");
  if (containsForbidden(value)) {
    throw new Error("This record contains private material and was not saved.");
  }
  if (value.format !== "hybrid-btc-public" || value.version !== 1 || value.spec !== SPEC_ID) {
    throw new Error("This public key is not from this version of Qkey.");
  }
  const classical = value.classical;
  const postQuantum = value.postQuantum;
  if (classical !== "secp256k1" && classical !== "ed25519") {
    throw new Error("Unknown classical algorithm.");
  }
  if (postQuantum !== "ML-DSA-44" && postQuantum !== "ML-DSA-65" && postQuantum !== "ML-DSA-87") {
    throw new Error("Unknown post-quantum algorithm.");
  }
  if (typeof value.classicalPublicKey !== "string" || typeof value.postQuantumPublicKey !== "string") {
    throw new Error("This public key is missing.");
  }
  if (typeof value.fingerprint !== "string" || !/^[0-9a-f]{64}$/.test(value.fingerprint)) {
    throw new Error("This fingerprint is unreadable.");
  }
  const classicalPublic = hexToBytes(value.classicalPublicKey);
  const pqcPublic = base64ToBytes(value.postQuantumPublicKey);
  const expected = fingerprintPublic(classical, classicalPublic, postQuantum, pqcPublic);
  if (expected !== value.fingerprint) {
    throw new Error("This fingerprint does not match the public keys.");
  }
  if (value.nistCategory !== PQC[postQuantum].category) {
    throw new Error("The security category does not match the parameter set.");
  }
  const bundle: PublicBundle = {
    format: "hybrid-btc-public",
    version: 1,
    spec: SPEC_ID,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
    algorithms: `${classical}+${postQuantum}`,
    classical,
    postQuantum,
    nistCategory: PQC[postQuantum].category,
    classicalPublicKey: value.classicalPublicKey.toLowerCase(),
    postQuantumPublicKey: value.postQuantumPublicKey,
    fingerprint: value.fingerprint,
  };
  if (classical === "secp256k1") {
    if (typeof value.address !== "string" || !value.address.startsWith("bc1q")) {
      throw new Error("This Bitcoin address is missing.");
    }
    bundle.address = value.address;
    bundle.addressType = "p2wpkh";
  }
  return bundle;
}
