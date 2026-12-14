import {
  PASSPHRASE_SAMPLES,
  classicalSearchLabel,
  passphraseBits,
  type EstimateBlock,
} from "@/lib/estimate";

export function YearFigures({ blocks }: { blocks: EstimateBlock[] }) {
  return (
    <div className={blocks.length > 1 ? "mt-5 grid gap-4 sm:grid-cols-3" : "mt-5"}>
      {blocks.map((block) => (
        <figure key={block.title} className="border-t border-white/20 pt-3">
          <figcaption className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            {block.title}
          </figcaption>
          <p className="mt-1 font-display text-[2.5rem] leading-none sm:text-[2.8rem]">{block.years}</p>
          <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{block.yearsNote}</p>
          {block.status === "depends" ? (
            <ul className="mt-3 space-y-1 text-[14px]">
              {PASSPHRASE_SAMPLES.map((sample) => (
                <li key={sample.label} className="flex items-baseline justify-between gap-3">
                  <span className="text-muted-foreground">{sample.label}</span>
                  <span className="font-medium">{classicalSearchLabel(passphraseBits(sample.example)).label}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </figure>
      ))}
    </div>
  );
}
