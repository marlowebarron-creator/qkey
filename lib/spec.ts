export const SPEC_ID = "hybrid-btc-1" as const;

export const PRODUCT_NAME = "Qkey";

export const SELF_TEST_MESSAGE = "hybrid-btc-1 self-test";

export const ENCRYPT_ITERATIONS = 600_000;

export const MIN_PASSWORD_LENGTH = 12;

export const MIN_KDF_ITERATIONS = 100_000;

export const MAX_KDF_ITERATIONS = 1_000_000;

export const MAX_UPLOAD_CHARS = 1_500_000;

export const KEY_WARNING =
  "This file is a private key. Anyone who can read it can recreate both keys. Qkey never receives a copy.";

export const IMPLEMENTATION = {
  noblePostQuantum: "0.8.0",
  nobleSecp256k1: "3.3.0",
  nobleEd25519: "3.3.0",
  nobleHashes: "2.5.0",
  scureBip39: "2.5.0",
  scureBase: "2.5.1",
} as const;

export type ClassicalAlgorithm = "secp256k1" | "ed25519";

export type PqcAlgorithm = "ML-DSA-44" | "ML-DSA-65" | "ML-DSA-87";

export const CLASSICAL: Record<
  ClassicalAlgorithm,
  { label: string; title: string; summary: string }
> = {
  secp256k1: {
    label: "Bitcoin",
    title: "secp256k1",
    summary: "The curve Bitcoin uses. You get a native SegWit address, starting with bc1q.",
  },
  ed25519: {
    label: "Ed25519",
    title: "Ed25519",
    summary: "A modern classical signature. This is not a Bitcoin, Solana, or Phantom key.",
  },
};

export const PQC_SIZES: Record<
  PqcAlgorithm,
  { publicKey: number; secretKey: number; signature: number }
> = {
  "ML-DSA-44": { publicKey: 1312, secretKey: 2560, signature: 2420 },
  "ML-DSA-65": { publicKey: 1952, secretKey: 4032, signature: 3309 },
  "ML-DSA-87": { publicKey: 2592, secretKey: 4896, signature: 4627 },
};

export const PQC: Record<
  PqcAlgorithm,
  { category: 2 | 3 | 5; detail: string; recommended?: boolean }
> = {
  "ML-DSA-44": {
    category: 2,
    detail: "Smallest files, lowest category.",
  },
  "ML-DSA-65": {
    category: 3,
    detail: "The default for most people.",
    recommended: true,
  },
  "ML-DSA-87": {
    category: 5,
    detail: "The most margin, the most to store.",
  },
};

export const PQC_ALGORITHMS = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"] as const;

export const KEM_SIZES = {
  "ML-KEM-512": { publicKey: 800, ciphertext: 768, category: 1 as const },
  "ML-KEM-768": { publicKey: 1184, ciphertext: 1088, category: 3 as const },
  "ML-KEM-1024": { publicKey: 1568, ciphertext: 1568, category: 5 as const },
};

export type EncryptionId =
  | "aes-256-passphrase"
  | "ml-kem-512"
  | "ml-kem-768"
  | "ml-kem-1024"
  | "ml-kem-768-passphrase";

export type KemName = keyof typeof KEM_SIZES;

export const ENCRYPTION_OPTIONS: {
  id: EncryptionId;
  title: string;
  detail: string;
  needsPassword: boolean;
  kem: KemName | null;
  recommended?: boolean;
}[] = [
  {
    id: "aes-256-passphrase",
    title: "Passphrase, AES-256",
    detail: "A long random passphrase is not a practical quantum crack. A short one can be guessed.",
    needsPassword: true,
    kem: null,
  },
  {
    id: "ml-kem-512",
    title: "ML-KEM-512",
    detail: "Sealed to your 24 words. NIST category 1. Smallest post-quantum lock.",
    needsPassword: false,
    kem: "ML-KEM-512",
  },
  {
    id: "ml-kem-768",
    title: "ML-KEM-768",
    detail: "The default lock. NIST category 3. Open the file with the same 24 words.",
    needsPassword: false,
    kem: "ML-KEM-768",
    recommended: true,
  },
  {
    id: "ml-kem-1024",
    title: "ML-KEM-1024",
    detail: "NIST category 5. The largest lock and the largest sealed file.",
    needsPassword: false,
    kem: "ML-KEM-1024",
  },
  {
    id: "ml-kem-768-passphrase",
    title: "ML-KEM-768 and a passphrase",
    detail: "Both are required. The file needs the words and the passphrase.",
    needsPassword: true,
    kem: "ML-KEM-768",
  },
];

export function encryptionOption(id: EncryptionId) {
  const option = ENCRYPTION_OPTIONS.find((item) => item.id === id);
  if (!option) throw new Error("Unknown wallet encryption.");
  return option;
}

export function algorithmLabel(classical: ClassicalAlgorithm, pqc: PqcAlgorithm): string {
  return `${classical} + ${pqc}`;
}

export function algorithmId(classical: ClassicalAlgorithm, pqc: PqcAlgorithm): string {
  return `${classical}+${pqc}`;
}
