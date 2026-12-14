import * as ed from "@noble/ed25519";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import * as secp from "@noble/secp256k1";

let ready = false;

export function ensureCurves(): void {
  if (ready) return;
  secp.hashes.sha256 = (message) => sha256(message);
  secp.hashes.hmacSha256 = (key, message) => hmac(sha256, key, message);
  ed.hashes.sha512 = (message) => sha512(message);
  ready = true;
}
