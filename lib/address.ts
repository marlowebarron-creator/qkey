import { ripemd160 } from "@noble/hashes/legacy.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bech32, createBase58check } from "@scure/base";

export function p2wpkhAddress(compressedPublicKey: Uint8Array): string {
  if (
    compressedPublicKey.length !== 33 ||
    (compressedPublicKey[0] !== 2 && compressedPublicKey[0] !== 3)
  ) {
    throw new Error("Expected a compressed secp256k1 public key.");
  }
  const program = ripemd160(sha256(compressedPublicKey));
  return bech32.encode("bc", [0, ...bech32.toWords(program)]);
}

export function toWif(secretKey: Uint8Array): string {
  if (secretKey.length !== 32) throw new Error("Expected a 32-byte secret key.");
  const payload = new Uint8Array(34);
  payload[0] = 0x80;
  payload.set(secretKey, 1);
  payload[33] = 0x01;
  return createBase58check(sha256).encode(payload);
}

export function wifToSecret(wif: string): Uint8Array {
  const decoded = createBase58check(sha256).decode(wif);
  if (decoded.length !== 34 || decoded[0] !== 0x80 || decoded[33] !== 0x01) {
    throw new Error("Expected a compressed mainnet WIF.");
  }
  return decoded.slice(1, 33);
}
