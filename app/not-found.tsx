import { ToolScreen } from "@/components/tool-screen";
import Link from "next/link";

export default function NotFound() {
  return (
    <ToolScreen title="This page is not here" lede="The link may be old.">
      <Link href="/" className="text-[15px] font-medium text-primary">
        Back to create
      </Link>
    </ToolScreen>
  );
}
