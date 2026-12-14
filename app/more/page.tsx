import type { Metadata } from "next";
import { ListGroup, ListLink } from "@/components/list";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "More" };

const ITEMS = [
  { href: "/risk", title: "Why hybrid", detail: "What a quantum computer would change, in plain language." },
  { href: "/compare", title: "Compare approaches", detail: "Classical, post-quantum, and hybrid." },
  { href: "/faq", title: "FAQ", detail: "Phantom, MetaMask, lost keys, and whether you need this." },
  { href: "/checklist", title: "Wallet checklist", detail: "A plan based on the wallets you use." },
  { href: "/recovery-kit", title: "Paper recovery kit", detail: "A sheet you can print from this tab." },
  { href: "/keys", title: "Saved public keys", detail: "Public records kept in this browser." },
  { href: "/how-it-works", title: "How this works", detail: "The derivation, the locks, and what never leaves the device." },
];

export default function MorePage() {
  return (
    <ToolScreen title="More" lede="The rest of the tool. Creating a key stays on the first screen.">
      <ListGroup>
        {ITEMS.map((item) => (
          <ListLink key={item.href} {...item} />
        ))}
      </ListGroup>
    </ToolScreen>
  );
}
