import type { Metadata } from "next";
import Link from "next/link";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Guide" };

const STEPS = [
  {
    title: "Use a machine you trust",
    body: "This site cannot see the key. Malware on the computer can. For a rehearsal, a normal browser is enough to learn the steps. For a key you might fund later, use a clean profile with no extensions, or a computer that is offline.",
  },
  {
    title: "Leave the defaults if you are unsure",
    body: "Bitcoin, ML-DSA-65, and an ML-KEM-768 lock is the default. Ed25519 is not a Bitcoin key and it is not a Phantom account. Write down the exact pair you chose. The words restore a different post-quantum key if the size differs.",
  },
  {
    title: "Read the estimate, then decide",
    body: "The estimate is a published cost, not a date. The classical key can fall to a future quantum computer. ML-DSA and ML-KEM have no known practical crack. A short passphrase can be guessed today.",
  },
  {
    title: "Write the words and the algorithms",
    body: "The 24 words restore both keys only with the same algorithms, for example secp256k1 + ML-DSA-65. There is no extra BIP-39 passphrase. Make a second paper copy and store the copies apart. Do not photograph them.",
  },
  {
    title: "Seal the file to match how you will open it",
    body: "ML-KEM locks open with the words. A passphrase lock opens with the passphrase. The combined lock needs both. The unencrypted JSON is the private key in the clear.",
  },
  {
    title: "Check it before you close the tab",
    body: "Open Verify. The address and fingerprint should match. If you skip this, you will not know the backup works.",
    href: "/verify",
    hrefLabel: "Check a backup",
  },
  {
    title: "Know what is spendable today",
    body: "A bc1q address is a normal native SegWit address. Coins sent there are protected only by secp256k1. Bitcoin does not look at the ML-DSA signature.",
    href: "/risk",
    hrefLabel: "Why that matters",
  },
  {
    title: "Do not expect your current wallet to import the hybrid",
    body: "Sparrow, Bitcoin Core, Ledger, Trezor, Electrum, MetaMask, and Phantom do not treat this as a hybrid key. Some Bitcoin apps can import the classical half alone. Hardware wallets have their own seeds. Do not type these words into a device setup screen.",
    href: "/checklist",
    hrefLabel: "Make a checklist",
  },
];

export default function GuidePage() {
  return (
    <ToolScreen
      width="read"
      title="What to do with the key"
      lede="Eight steps. The short version: write the words, write the algorithms, check the backup, and do not send savings to the address."
    >
      <ol className="space-y-10">
        {STEPS.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-3">
            <span className="pt-0.5 text-[15px] font-medium text-muted-foreground tabular-nums">{index + 1}</span>
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{step.title}</h2>
              <p className="mt-2 text-base leading-7">{step.body}</p>
              {step.href ? (
                <Link href={step.href} className="mt-2 inline-block text-[15px] font-medium text-primary">
                  {step.hrefLabel}
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </ToolScreen>
  );
}
