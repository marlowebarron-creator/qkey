import type { Metadata } from "next";
import { ToolScreen } from "@/components/tool-screen";
import { VerifyTool } from "@/components/verify-tool";

export const metadata: Metadata = { title: "Verify" };

export default function VerifyPage() {
  return (
    <ToolScreen
      title="Check a backup"
      lede="Rebuild the public keys from the words, or open a sealed wallet. The private key is not shown again."
    >
      <VerifyTool />
    </ToolScreen>
  );
}
