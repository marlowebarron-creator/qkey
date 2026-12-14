import type { Metadata } from "next";
import { SPEC_ID, IMPLEMENTATION } from "@/lib/spec";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "How this works" };

export default function HowPage() {
  return (
    <ToolScreen
      width="read"
      title="How a key is made"
      lede="Everything below runs in your browser. There is no account, no analytics, and no server route that accepts a key."
    >
      <div className="space-y-8 text-base leading-7">
        <section>
          <h2 className="text-[17px] font-semibold">Derivation, {SPEC_ID}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Draw 32 bytes from the browser’s cryptographic random source.</li>
            <li>Encode them as a BIP-39 English mnemonic. The BIP-39 passphrase is empty.</li>
            <li>Derive the 64-byte BIP-39 seed with PBKDF2-HMAC-SHA512, 2,048 iterations.</li>
            <li>HKDF-SHA-256, salt is the UTF-8 spec id, info is the algorithm name, 32-byte output.</li>
            <li>For secp256k1, if that output is not a valid scalar, try info secp256k1#1, then #2, then #3.</li>
            <li>ML-DSA key generation uses that 32-byte output as the FIPS 204 seed.</li>
            <li>The fingerprint is SHA-256 of the spec id and the length-prefixed algorithm names and public keys. Lengths are 4-byte big-endian. It is a label, not a Bitcoin rule.</li>
          </ol>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold">Wallet encryption</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Passphrase: PBKDF2-SHA-256, 600,000 iterations, then AES-256-GCM.</li>
            <li>ML-KEM-512, 768, or 1024: the KEM seed is HKDF from the same BIP-39 seed. The file key is the encapsulated shared secret. The words open it. The secret key is not stored in the file.</li>
            <li>ML-KEM-768 and a passphrase: both are required. The passphrase is stretched with PBKDF2 and mixed with the shared secret.</li>
            <li>The ciphertext is bound to the spec id, the encryption name, and the algorithm pair.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold">Libraries in this build</h2>
          <ul className="mt-3 space-y-1 font-mono text-[13px] leading-6">
            <li>@noble/post-quantum {IMPLEMENTATION.noblePostQuantum}</li>
            <li>@noble/secp256k1 {IMPLEMENTATION.nobleSecp256k1}</li>
            <li>@noble/ed25519 {IMPLEMENTATION.nobleEd25519}</li>
            <li>@noble/hashes {IMPLEMENTATION.nobleHashes}</li>
            <li>@scure/bip39 {IMPLEMENTATION.scureBip39}</li>
            <li>@scure/base {IMPLEMENTATION.scureBase}</li>
          </ul>
          <p className="mt-3">
            ML-DSA is FIPS 204. ML-KEM is FIPS 203. The code that derives keys is in <span className="font-mono text-[13px]">lib/hybrid.ts</span> and <span className="font-mono text-[13px]">lib/seal.ts</span>.
          </p>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold">What leaves the device</h2>
          <p className="mt-2">
            Nothing private. A public share link keeps public keys in the URL fragment, which the browser does not send to the server. A sealed file and the words stay where you put them.
          </p>
        </section>
      </div>
    </ToolScreen>
  );
}
