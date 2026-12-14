import type { Metadata } from "next";
import { RecoveryKit } from "@/components/recovery-kit";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Paper kit" };

export default function RecoveryPage() {
  return (
    <ToolScreen title="Paper recovery kit" lede="Print the words, the algorithms, and the fingerprint. Clear this tab when you are done.">
      <RecoveryKit />
    </ToolScreen>
  );
}
