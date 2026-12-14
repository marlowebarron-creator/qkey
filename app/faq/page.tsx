import type { Metadata } from "next";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "FAQ" };

const FAQ = [
  ["Is the bc1q address quantum-safe?", "No. It is a standard native SegWit address. The post-quantum key sits beside it in your backup. Bitcoin will not ask for an ML-DSA signature when those coins move."],
  ["Is this safe today?", "The math runs on your device and the private key is not uploaded. That is the part this tool can promise. It cannot promise your computer is clean, or that a future wallet will import hybrid-btc-1. Do not put money you cannot lose behind a key from any website, including this one, until you have practiced recovery."],
  ["Can I use this with Phantom or MetaMask?", "No. Phantom is a Solana wallet and MetaMask is an Ethereum wallet. This tool does not create those accounts. Choosing Ed25519 still does not create a Phantom account, because Phantom uses its own derivation. There is nowhere in those apps to paste an ML-DSA or ML-KEM key."],
  ["Can I import it into a Bitcoin wallet?", "Some wallets import a WIF, which is only the secp256k1 key. They will not store or check ML-DSA. Importing also copies that private key into the wallet. Hardware wallets have their own seeds. Do not type these words into a device setup."],
  ["How long would a quantum computer take?", "For the classical key, published estimates are minutes to days on a fault-tolerant machine that does not exist, or about 2^128 steps on today’s computers. For ML-DSA and ML-KEM, no known attack finishes. For a passphrase, it depends on the passphrase. The estimate popup on the create screen states the assumptions."],
  ["Is the post-quantum part uncrackable?", "No known attack finishes. That is not a mathematical proof that one never will. NIST category 3 or 5 means the published cost sits at that level, including known quantum search."],
  ["What if I lose the key?", "If you lose the words and the files, no one can restore it. There is no account and no email reset. A sealed ML-KEM file opens with the words. A passphrase file opens with the passphrase. If you lose the one the file requires, that file cannot be opened."],
  ["Do I need this right now?", "You do not need it to keep using Bitcoin. You might want a rehearsal before you need a migration. Making a key here does not shield coins already in another wallet."],
];

export default function FaqPage() {
  return (
    <ToolScreen width="read" title="Questions" lede="Short answers. The guide and the risk note are the longer versions.">
      <Accordion multiple className="border-t border-border">
        {FAQ.map(([question, answer]) => (
          <AccordionItem key={question} value={question}>
            <AccordionTrigger className="py-4 text-[16px] font-medium hover:no-underline">{question}</AccordionTrigger>
            <AccordionContent className="text-[15px] leading-6 text-muted-foreground">{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </ToolScreen>
  );
}
