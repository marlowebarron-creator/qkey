import { describe, expect, it } from "vitest";
import {
  COLS,
  ROWS,
  SHIFT,
  amplitude,
  createMaze,
  extendMaze,
  idx,
  isOpen,
  stepWave,
  towardExit,
} from "@/lib/quantum-maze";

describe("quantum maze", () => {
  it("builds a walled maze the walker can follow, then extends it without a dead end", () => {
    const sim = createMaze();
    expect(sim.dist[idx(1, 1)]).toBeGreaterThan(10);
    for (let y = 0; y < ROWS; y++) {
      expect(sim.open[idx(0, y)]).toBe(0);
      expect(sim.open[idx(COLS - 1, y)]).toBe(0);
    }
    expect(sim.open[idx(sim.exit.x, sim.exit.y)]).toBe(1);

    let x = 1;
    let y = 1;
    let steps = 0;
    let extensions = 0;
    while (steps < 420 && extensions < 12) {
      if (sim.dist[idx(x, y)] < 14) {
        const before = sim.exit.y;
        extendMaze(sim);
        y -= SHIFT;
        extensions++;
        expect(isOpen(sim, x, y)).toBe(true);
        expect(sim.exit.y).toBeGreaterThan(before - SHIFT);
        expect(sim.dist[idx(x, y)]).toBeGreaterThan(8);
        continue;
      }
      const next = towardExit(sim, x, y);
      expect(next).not.toBeNull();
      x = next!.x;
      y = next!.y;
      steps++;
    }
    expect(steps).toBe(420);
    expect(extensions).toBeGreaterThanOrEqual(1);
  });

  it("spreads amplitude into a neighboring corridor", () => {
    const sim = createMaze();
    const next = towardExit(sim, 1, 1);
    expect(next).not.toBeNull();
    for (let n = 0; n < 24; n++) {
      stepWave(sim, [{ x: 1, y: 1, phase: n * 0.4, amp: 0.8 }], 0.05);
    }
    expect(amplitude(sim, 1, 1)).toBeGreaterThan(0.2);
    expect(amplitude(sim, next!.x, next!.y)).toBeGreaterThan(0.02);
  });
});
