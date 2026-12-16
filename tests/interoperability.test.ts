import { describe, expect, it } from "vitest";
import { createHybridKey, restoreFromMnemonic } from "@/lib/hybrid";
import { bundleFromToken, toPublicBundle, toShareToken } from "@/lib/public";
import { CLASSICAL, PQC_ALGORITHMS, SPEC_ID } from "@/lib/spec";
import type { PublicBundle } from "@/lib/types";
import fixture from "../fixtures/hybrid-btc-1.json";

const cases = fixture.cases as PublicBundle[];

describe("published hybrid-btc-1 vectors", () => {
  it("includes one vector for each supported algorithm pair", () => {
    const pairs = Object.keys(CLASSICAL).flatMap((classical) =>
      PQC_ALGORITHMS.map((postQuantum) => `${classical}+${postQuantum}`),
    );

    expect(fixture.spec).toBe(SPEC_ID);
    expect(cases.map(({ algorithms }) => algorithms).sort()).toEqual(pairs.sort());
  });

  it.each(cases)("reproduces $algorithms", (expected) => {
    const now = new Date(expected.createdAt);
    const generated = createHybridKey({
      classical: expected.classical,
      pqc: expected.postQuantum,
      entropy: Buffer.from(fixture.entropyHex, "hex"),
      now,
    });
    const restored = restoreFromMnemonic(
      fixture.mnemonic,
      expected.classical,
      expected.postQuantum,
      now,
    );

    expect(generated.mnemonic).toBe(fixture.mnemonic);
    expect(toPublicBundle(generated)).toEqual(expected);
    expect(toPublicBundle(restored)).toEqual(expected);
    expect(bundleFromToken(toShareToken(expected))).toEqual(expected);
  });
});
