import type { Metadata } from "next";
import { ShareView } from "@/components/share-view";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Public key" };

export default function SharePage() {
  return (
    <ToolScreen title="Public key" lede="Only the public half. The words never belong in this link.">
      <ShareView />
    </ToolScreen>
  );
}
