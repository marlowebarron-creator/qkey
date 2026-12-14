import { Generator } from "@/components/generator";

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-5 pt-8 pb-10 sm:pt-12">
      <h1 className="text-[2rem] font-semibold tracking-[-0.03em] leading-[1.15]">Create a hybrid key</h1>
      <p className="mt-3 text-[15px] leading-6 text-pretty text-muted-foreground">
        A classical key and a post-quantum key, from the same 24 words. Sealed in this browser. Nothing is uploaded.
      </p>
      <div className="mt-8">
        <Generator />
      </div>
    </div>
  );
}
