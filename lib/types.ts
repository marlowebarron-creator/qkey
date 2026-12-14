import type { ClassicalAlgorithm, EncryptionId, KemName, PqcAlgorithm } from "@/lib/spec";
import type { IMPLEMENTATION } from "@/lib/spec";

export type KeyFile = {
  format: "hybrid-btc-key";
  version: 1;
  spec: "hybrid-btc-1";
  warning: string;
  createdAt: string;
  passphrase: "";
  algorithms: string;
  classical: {
    algorithm: ClassicalAlgorithm;
    publicKeyHex: string;
    privateKeyHex: string;
    wif?: string;
    address?: string;
    addressType?: "p2wpkh";
  };
  postQuantum: {
    algorithm: PqcAlgorithm;
    nistCategory: 2 | 3 | 5;
    publicKeyBase64: string;
    secretKeyBase64: string;
    publicKeyBytes: number;
    secretKeyBytes: number;
  };
  mnemonic: string;
  fingerprint: string;
  implementation: typeof IMPLEMENTATION;
};

export type PublicBundle = {
  format: "hybrid-btc-public";
  version: 1;
  spec: "hybrid-btc-1";
  createdAt: string;
  algorithms: string;
  classical: ClassicalAlgorithm;
  postQuantum: PqcAlgorithm;
  nistCategory: 2 | 3 | 5;
  classicalPublicKey: string;
  postQuantumPublicKey: string;
  address?: string;
  addressType?: "p2wpkh";
  fingerprint: string;
};

export type EncryptedFile = {
  format: "hybrid-btc-encrypted-backup";
  version: 1;
  spec: "hybrid-btc-1";
  encryption: EncryptionId;
  kdf?: "PBKDF2-SHA-256";
  iterations?: number;
  kem?: KemName;
  kemCiphertext?: string;
  cipher: "AES-256-GCM";
  salt?: string;
  iv: string;
  ciphertext: string;
  createdAt: string;
  algorithms: string;
};
