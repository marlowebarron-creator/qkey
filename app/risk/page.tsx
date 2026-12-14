import type { Metadata } from "next";
import Link from "next/link";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Why hybrid" };

export default function RiskPage() {
  return (
    <ToolScreen
      width="read"
      title="Why the classical key is not enough, later"
      lede="A hybrid key is a plan for a migration. It is not a quantum-safe Bitcoin address today."
    >
      <div className="space-y-8 text-base leading-7">
        <section>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">What would actually break</h2>
          <p className="mt-2">
            Bitcoin signatures use secp256k1. Shor’s algorithm, on a large enough fault-tolerant quantum computer, could forge a signature from a public key. That computer is not public. Published designs put a 256-bit elliptic-curve break at minutes to days of runtime once the machine exists. Nobody can honestly date the machine.
          </p>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">This is not “harvest now, decrypt later”</h2>
          <p className="mt-2">
            That phrase is about encryption: store a ciphertext, decrypt it years later. A signature is different. The attacker needs the public key at the time they forge. A bc1q address publishes a hash of the key. The key appears when you spend. After that, the curve is the only protection the network enforces.
          </p>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Why not a post-quantum key alone</h2>
          <p className="mt-2">
            ML-DSA is a NIST standard, FIPS 204. Bitcoin, Ethereum, Solana, and the wallets people use do not accept those signatures. A pure post-quantum key cannot receive or spend those coins today.
          </p>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Why hybrid is the usual recommendation</h2>
          <p className="mt-2">
            You keep a classical signature the network already understands, and a post-quantum signature for a protocol that might later require both. If the new algorithm fails, the classical key remains. If a quantum computer later breaks the curve, the post-quantum key is the part a future wallet can require. Nothing in Bitcoin requires it yet.
          </p>
        </section>
        <section>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">What the wallet lock changes</h2>
          <p className="mt-2">
            Sealing the file with ML-KEM protects that file against someone who steals it. It does not change what Bitcoin checks when coins move. AES-256 is in the same category: the cipher is not the practical crack, a short passphrase can be.
          </p>
          <p className="mt-3">
            <Link href="/" className="font-medium text-primary">See the estimate for your choices</Link>
          </p>
        </section>
      </div>
    </ToolScreen>
  );
}
