import type { Metadata } from "next";
import { KeyRing } from "@/components/key-ring";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Saved keys" };

export default function KeysPage() {
  return (
    <ToolScreen title="Saved public keys" lede="Only public records. Private keys are never written to this list.">
      <KeyRing />
    </ToolScreen>
  );
}
