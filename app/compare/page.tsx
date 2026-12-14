import type { Metadata } from "next";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Compare" };

const ROWS = [
  ["Public key", "32–33 bytes", "1.3–2.6 KB", "Both"],
  ["Signature", "64 bytes", "2.4–4.6 KB", "Both, when a protocol asks"],
  ["Bitcoin today", "Spendable with secp256k1", "Not recognized", "Only the classical half"],
  ["Phantom or MetaMask", "Not this key", "No", "No"],
  ["If the new math fails", "Unaffected", "The key fails", "The classical key remains"],
  ["If a quantum computer breaks the curve", "Exposed once the public key is seen", "Built for that case", "The new half matters only after wallets enforce it"],
  ["Sealed file", "AES-256, passphrase decides", "ML-KEM, no known practical crack", "You can choose either, or both"],
];

export default function ComparePage() {
  return (
    <ToolScreen
      width="wide"
      title="Classical, post-quantum, hybrid"
      lede="Hybrid keeps the key wallets understand and adds a lock they do not enforce yet."
    >
      <div className="hidden overflow-hidden rounded-2xl border border-border md:block">
        <table className="w-full text-left text-[14px]">
          <thead className="bg-muted text-[13px] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium"> </th>
              <th className="px-4 py-3 font-medium">Classical only</th>
              <th className="px-4 py-3 font-medium">Post-quantum only</th>
              <th className="px-4 py-3 font-medium">Hybrid</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]} className="border-t border-border">
                {row.map((cell, index) => (
                  <td key={`${row[0]}-${index}`} className={index === 0 ? "px-4 py-3 font-medium" : "px-4 py-3 text-muted-foreground"}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {ROWS.map((row) => (
          <section key={row[0]} className="rounded-2xl border border-border px-4 py-4">
            <h2 className="text-[15px] font-medium">{row[0]}</h2>
            <dl className="mt-3 space-y-3 text-[14px]">
              {["Classical only", "Post-quantum only", "Hybrid"].map((label, index) => (
                <div key={label}>
                  <dt className="text-[12px] text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5">{row[index + 1]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="mt-6 text-[14px] leading-6 text-muted-foreground">
        ML-DSA signatures are much larger than a 64-byte Bitcoin signature. That is one reason wallets have not switched.
      </p>
    </ToolScreen>
  );
}
