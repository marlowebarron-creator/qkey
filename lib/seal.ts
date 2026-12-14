import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { ml_kem1024, ml_kem512, ml_kem768 } from "@noble/post-quantum/ml-kem.js";
import { parseKeyFile } from "@/lib/backup";
import { base64ToBytes, bytesToBase64, bytesToUtf8, copyBytes, utf8ToBytes as utf8 } from "@/lib/bytes";
import { KeyError, recoverySeed } from "@/lib/hybrid";
import {
  ENCRYPT_ITERATIONS,
  MAX_KDF_ITERATIONS,
  MIN_KDF_ITERATIONS,
  MIN_PASSWORD_LENGTH,
  SPEC_ID,
  encryptionOption,
  type EncryptionId,
  type KemName,
} from "@/lib/spec";
import type { EncryptedFile, KeyFile } from "@/lib/types";

const KEM = {
  "ML-KEM-512": ml_kem512,
  "ML-KEM-768": ml_kem768,
  "ML-KEM-1024": ml_kem1024,
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function sealedEncryption(value: unknown): EncryptionId | null {
  if (!isRecord(value) || value.format !== "hybrid-btc-encrypted-backup") return null;
  const encryption = value.encryption;
  if (encryption === "aes-256-passphrase") return encryption;
  if (encryption === "ml-kem-512" || encryption === "ml-kem-768" || encryption === "ml-kem-1024") return encryption;
  if (encryption === "ml-kem-768-passphrase") return encryption;
  return null;
}

async function pbkdf2Bits(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const base = await crypto.subtle.importKey("raw", copyBytes(utf8(password)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: copyBytes(salt), iterations, hash: "SHA-256" },
    base,
    256,
  );
  return new Uint8Array(bits);
}

function kemSeed(mnemonic: string, kem: KemName): { seed: Uint8Array; impl: (typeof KEM)[KemName] } {
  const impl = KEM[kem];
  const seedLen = impl.lengths.seed;
  if (!seedLen) throw new KeyError("This ML-KEM parameter set cannot be derived.");
  const seed = hkdf(sha256, recoverySeed(mnemonic), utf8ToBytes(SPEC_ID), utf8ToBytes(kem), seedLen);
  return { seed, impl };
}

async function aesEncrypt(keyBytes: Uint8Array, plaintext: Uint8Array, aad: Uint8Array): Promise<{ iv: Uint8Array; ciphertext: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cryptoKey = await crypto.subtle.importKey("raw", copyBytes(keyBytes), "AES-GCM", false, ["encrypt"]);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: copyBytes(iv), additionalData: copyBytes(aad) },
    cryptoKey,
    copyBytes(plaintext),
  );
  return { iv, ciphertext: new Uint8Array(ciphertext) };
}

async function aesDecrypt(keyBytes: Uint8Array, iv: Uint8Array, ciphertext: Uint8Array, aad: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey("raw", copyBytes(keyBytes), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: copyBytes(iv), additionalData: copyBytes(aad) },
    cryptoKey,
    copyBytes(ciphertext),
  );
  return new Uint8Array(plain);
}

function aadFor(encryption: EncryptionId, algorithms: string): Uint8Array {
  return utf8(`${SPEC_ID}:${encryption}:${algorithms}`);
}

function requirePassword(password: string | undefined): string {
  const normalized = (password ?? "").normalize("NFC");
  if (normalized.length < MIN_PASSWORD_LENGTH) {
    throw new KeyError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  return normalized;
}

function checkIterations(iterations: number): void {
  if (!Number.isInteger(iterations) || iterations < MIN_KDF_ITERATIONS || iterations > MAX_KDF_ITERATIONS) {
    throw new KeyError("This backup uses an unsupported number of password iterations.");
  }
}

export async function sealKeyFile(
  key: KeyFile,
  encryption: EncryptionId,
  password?: string,
  iterations = ENCRYPT_ITERATIONS,
): Promise<EncryptedFile> {
  const option = encryptionOption(encryption);
  const plain = utf8(JSON.stringify(key));
  const aad = aadFor(encryption, key.algorithms);

  if (!option.kem) {
    const passphrase = requirePassword(password);
    checkIterations(iterations);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const aesKey = await pbkdf2Bits(passphrase, salt, iterations);
    const sealed = await aesEncrypt(aesKey, plain, aad);
    return {
      format: "hybrid-btc-encrypted-backup",
      version: 1,
      spec: SPEC_ID,
      encryption,
      kdf: "PBKDF2-SHA-256",
      iterations,
      cipher: "AES-256-GCM",
      salt: bytesToBase64(salt),
      iv: bytesToBase64(sealed.iv),
      ciphertext: bytesToBase64(sealed.ciphertext),
      createdAt: key.createdAt,
      algorithms: key.algorithms,
    };
  }

  const { seed, impl } = kemSeed(key.mnemonic, option.kem);
  const pair = impl.keygen(seed);
  const encapsulated = impl.encapsulate(pair.publicKey);
  let aesKey = encapsulated.sharedSecret;
  let salt: Uint8Array | undefined;
  if (option.needsPassword) {
    const passphrase = requirePassword(password);
    checkIterations(iterations);
    salt = crypto.getRandomValues(new Uint8Array(16));
    const passwordKey = await pbkdf2Bits(passphrase, salt, iterations);
    aesKey = hkdf(
      sha256,
      concatBytes(encapsulated.sharedSecret, passwordKey),
      utf8ToBytes(SPEC_ID),
      utf8ToBytes("wallet-aes"),
      32,
    );
  }
  const sealed = await aesEncrypt(aesKey, plain, aad);
  return {
    format: "hybrid-btc-encrypted-backup",
    version: 1,
    spec: SPEC_ID,
    encryption,
    kem: option.kem,
    kemCiphertext: bytesToBase64(encapsulated.cipherText),
    ...(option.needsPassword
      ? { kdf: "PBKDF2-SHA-256" as const, iterations, salt: bytesToBase64(salt!) }
      : {}),
    cipher: "AES-256-GCM",
    iv: bytesToBase64(sealed.iv),
    ciphertext: bytesToBase64(sealed.ciphertext),
    createdAt: key.createdAt,
    algorithms: key.algorithms,
  };
}

export async function openSealedFile(
  file: unknown,
  opener: { password?: string; mnemonic?: string },
): Promise<KeyFile> {
  if (!isRecord(file) || file.format !== "hybrid-btc-encrypted-backup") {
    throw new KeyError("This file is not a sealed wallet.");
  }
  const encryption = sealedEncryption(file);
  if (!encryption || file.version !== 1 || file.spec !== SPEC_ID || file.cipher !== "AES-256-GCM") {
    throw new KeyError("This sealed wallet uses an unsupported format.");
  }
  const option = encryptionOption(encryption);
  if (typeof file.iv !== "string" || typeof file.ciphertext !== "string" || typeof file.algorithms !== "string") {
    throw new KeyError("This sealed wallet is missing its ciphertext.");
  }
  const iv = base64ToBytes(file.iv);
  const ciphertext = base64ToBytes(file.ciphertext);
  if (iv.length !== 12) throw new KeyError("This sealed wallet is damaged.");
  const aad = aadFor(encryption, file.algorithms);

  try {
    let aesKey: Uint8Array;
    if (!option.kem) {
      if (file.kdf !== "PBKDF2-SHA-256" || typeof file.salt !== "string" || typeof file.iterations !== "number") {
        throw new KeyError("This sealed wallet is missing its passphrase settings.");
      }
      checkIterations(file.iterations);
      aesKey = await pbkdf2Bits(requirePassword(opener.password), base64ToBytes(file.salt), file.iterations);
    } else {
      if (typeof file.kemCiphertext !== "string" || file.kem !== option.kem) {
        throw new KeyError("This sealed wallet is missing its post-quantum lock.");
      }
      if (!opener.mnemonic) throw new KeyError("Enter the 24 words to open this file.");
      const { seed, impl } = kemSeed(opener.mnemonic, option.kem);
      const pair = impl.keygen(seed);
      const shared = impl.decapsulate(base64ToBytes(file.kemCiphertext), pair.secretKey);
      aesKey = shared;
      if (option.needsPassword) {
        if (file.kdf !== "PBKDF2-SHA-256" || typeof file.salt !== "string" || typeof file.iterations !== "number") {
          throw new KeyError("This sealed wallet is missing its passphrase settings.");
        }
        checkIterations(file.iterations);
        const passwordKey = await pbkdf2Bits(requirePassword(opener.password), base64ToBytes(file.salt), file.iterations);
        aesKey = hkdf(sha256, concatBytes(shared, passwordKey), utf8ToBytes(SPEC_ID), utf8ToBytes("wallet-aes"), 32);
      }
    }
    const plain = await aesDecrypt(aesKey, iv, ciphertext, aad);
    return parseKeyFile(JSON.parse(bytesToUtf8(plain)));
  } catch (error) {
    if (error instanceof KeyError) throw error;
    if (option.needsPassword && option.kem) {
      throw new KeyError("The words or the passphrase did not open the file.");
    }
    if (option.kem) throw new KeyError("Those words did not open the file.");
    throw new KeyError("That passphrase did not open the file, or the file is damaged.");
  }
}
