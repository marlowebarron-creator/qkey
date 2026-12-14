import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { SPEC_ID } from "@/lib/spec";

function prefixed(data: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length, false);
  return concatBytes(len, data);
}

export function fingerprintPublic(
  classicalAlgorithm: string,
  classicalPublicKey: Uint8Array,
  pqcAlgorithm: string,
  pqcPublicKey: Uint8Array,
): string {
  return bytesToHex(
    sha256(
      concatBytes(
        utf8ToBytes(SPEC_ID),
        prefixed(utf8ToBytes(classicalAlgorithm)),
        prefixed(classicalPublicKey),
        prefixed(utf8ToBytes(pqcAlgorithm)),
        prefixed(pqcPublicKey),
      ),
    ),
  );
}
