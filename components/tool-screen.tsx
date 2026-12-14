import { cn } from "@/lib/utils";

export function ToolScreen({
  title,
  lede,
  width = "narrow",
  children,
}: {
  title: string;
  lede?: string;
  width?: "narrow" | "read" | "wide";
  children: React.ReactNode;
}) {
  const widths = {
    narrow: "max-w-[560px]",
    read: "max-w-[680px]",
    wide: "max-w-[880px]",
  };
  return (
    <div className={cn("mx-auto w-full px-5 pt-8 pb-10 sm:pt-12", widths[width])}>
      <h1 className="text-[2rem] font-semibold tracking-[-0.03em] text-balance leading-[1.15]">{title}</h1>
      {lede ? <p className="mt-3 text-[15px] leading-6 text-pretty text-muted-foreground">{lede}</p> : null}
      <div className="mt-8">{children}</div>
    </div>
  );
}
