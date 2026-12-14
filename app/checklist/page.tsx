import type { Metadata } from "next";
import { ChecklistForm } from "@/components/checklist-form";
import { ToolScreen } from "@/components/tool-screen";

export const metadata: Metadata = { title: "Checklist" };

export default function ChecklistPage() {
  return (
    <ToolScreen
      title="A checklist for your wallets"
      lede="Answer three questions. The list stays on this device. It does not receive your key."
    >
      <ChecklistForm />
    </ToolScreen>
  );
}
