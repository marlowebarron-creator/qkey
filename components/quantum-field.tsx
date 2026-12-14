"use client";

import { useEffect, useRef } from "react";
import { COLS, ROWS, createMaze, idx, isOpen, neighbors, type Cell, type MazeSim } from "@/lib/quantum-maze";

const CELL = 36;
const SEEN = "qkey.intro.v5";

type Path = {
  cells: Cell[];
  lane: number;
  speed: number;
  phase: number;
  measured: boolean;
  travel: number;
};

function paintMaze(sim: MazeSim, world: HTMLCanvasElement, g: CanvasRenderingContext2D) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#070b12";
  g.fillRect(0, 0, world.width, world.height);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!isOpen(sim, x, y)) continue;
      const x0 = (x + 0.5) * CELL;
      const y0 = (y + 0.5) * CELL;
      if (isOpen(sim, x + 1, y)) {
        g.moveTo(x0, y0);
        g.lineTo(x0 + CELL, y0);
      }
      if (isOpen(sim, x, y + 1)) {
        g.moveTo(x0, y0);
        g.lineTo(x0, y0 + CELL);
      }
    }
  }
  g.strokeStyle = "#152033";
  g.lineWidth = CELL * 0.82;
  g.stroke();
  g.strokeStyle = "#24344a";
  g.lineWidth = CELL * 0.07;
  g.stroke();
}

function buildPaths(sim: MazeSim): Path[] {
  const parent = new Int32Array(COLS * ROWS).fill(-1);
  const start = idx(1, 1);
  parent[start] = start;
  const queue: Cell[] = [{ x: 1, y: 1 }];
  const leaves: Cell[] = [];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    let children = 0;
    for (const next of neighbors(sim, cell.x, cell.y)) {
      const id = idx(next.x, next.y);
      if (parent[id] !== -1) continue;
      parent[id] = idx(cell.x, cell.y);
      queue.push(next);
      children++;
    }
    if (children === 0 && !(cell.x === 1 && cell.y === 1)) leaves.push(cell);
  }

  const ranked = leaves
    .map((leaf) => {
      const cells: Cell[] = [];
      let cursor = idx(leaf.x, leaf.y);
      while (true) {
        cells.push({ x: cursor % COLS, y: (cursor / COLS) | 0 });
        if (cursor === start) break;
        cursor = parent[cursor];
      }
      cells.reverse();
      return cells;
    })
    .sort((a, b) => b.length - a.length);

  const chosen: Cell[][] = [];
  for (const cells of ranked) {
    const end = cells[cells.length - 1];
    const separated = chosen.every((path) => {
      const other = path[path.length - 1];
      return Math.abs(other.x - end.x) + Math.abs(other.y - end.y) > 6;
    });
    if (separated) chosen.push(cells);
    if (chosen.length >= 11) break;
  }
  for (const cells of ranked) {
    if (chosen.length >= 11) break;
    if (!chosen.includes(cells)) chosen.push(cells);
  }

  return chosen.map((cells, index) => {
    const span = Math.max(1, cells.length - 1);
    return {
      cells,
      lane: 0,
      speed: 1.85 + (index % 5) * 0.18,
      phase: (index / Math.max(1, chosen.length)) * span,
      measured: index === 0,
      travel: (index / Math.max(1, chosen.length)) * span,
    };
  });
}

function assignLanes(paths: Path[]) {
  const mid = (paths.length - 1) / 2;
  for (let i = 0; i < paths.length; i++) paths[i].lane = (i - mid) * 0.064;
}

function bounce(travel: number, span: number) {
  const loop = span * 2;
  let p = travel % loop;
  if (p < 0) p += loop;
  return p > span ? loop - p : p;
}

export function QuantumField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cold = true;
    try {
      cold = sessionStorage.getItem(SEEN) !== "1";
    } catch {
      cold = true;
    }

    const sim = createMaze();
    const world = document.createElement("canvas");
    world.width = COLS * CELL;
    world.height = ROWS * CELL;
    const worldCtx = world.getContext("2d");
    if (!worldCtx) return;
    paintMaze(sim, world, worldCtx);

    const paths = buildPaths(sim);
    assignLanes(paths);
    let camY = ((paths[0]?.cells[0].y ?? 1) + 0.5) * CELL;
    const camX = (COLS * CELL) / 2;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let stopped = false;
    let frame = 0;
    const start = performance.now();
    let last = start;

    function pointAt(path: Path, at: number) {
      const cells = path.cells;
      const span = Math.max(1, cells.length - 1);
      const clamped = Math.min(span, Math.max(0, at));
      const i = Math.min(cells.length - 2, Math.floor(clamped));
      const f = clamped - i;
      const a = cells[Math.max(0, i)];
      const b = cells[Math.min(cells.length - 1, i + 1)];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }

    function strokePath(path: Path, scale: number, ox: number, oy: number, width: number) {
      const cells = path.cells;
      ctx!.beginPath();
      for (let i = 0; i < cells.length; i++) {
        const prev = cells[Math.max(0, i - 1)];
        const next = cells[Math.min(cells.length - 1, i + 1)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const x = cells[i].x + (-dy / len) * path.lane;
        const y = cells[i].y + (dx / len) * path.lane;
        const sx = ox + (x + 0.5) * CELL * scale;
        const sy = oy + (y + 0.5) * CELL * scale;
        if (i === 0) ctx!.moveTo(sx, sy);
        else ctx!.lineTo(sx, sy);
      }
      ctx!.lineWidth = width;
      ctx!.stroke();
    }

    function draw(now: number) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (canvas!.width !== pw || canvas!.height !== ph) {
        canvas!.width = pw;
        canvas!.height = ph;
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.imageSmoothingEnabled = true;

      const elapsed = (now - start) / 1000;
      const dt = reduce ? 0 : Math.min(0.032, (now - last) / 1000);
      last = now;
      if (!reduce) {
        for (const path of paths) path.travel += dt * path.speed;
        pointer.x += (pointer.tx - pointer.x) * 0.08;
        pointer.y += (pointer.ty - pointer.y) * 0.08;
      }

      let hy = 0;
      for (const path of paths) {
        const span = Math.max(1, path.cells.length - 1);
        const head = pointAt(path, bounce(path.travel + path.phase, span));
        hy += head.y;
      }
      const targetY = (hy / Math.max(1, paths.length) + 0.5) * CELL;
      camY += (targetY - camY) * (1 - Math.exp(-Math.max(dt, 0.016) * 1.6));

      let zoom = 1;
      if (cold && !reduce) {
        if (elapsed < 1) zoom = 1.18;
        else if (elapsed < 5) zoom = 1.18 - ((elapsed - 1) / 4) * 0.18;
      }
      const scale = (w / (COLS * CELL)) * zoom;
      const ox = w / 2 - camX * scale + pointer.x;
      const oy = h / 2 - camY * scale + pointer.y;

      ctx!.fillStyle = "#070b12";
      ctx!.fillRect(0, 0, w, h);
      ctx!.drawImage(world, ox, oy, world.width * scale, world.height * scale);
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";

      const glow = Math.max(3, scale * 6);
      const core = Math.max(1.2, scale * 1.25);
      ctx!.strokeStyle = "rgba(186, 214, 255, 0.18)";
      for (const path of paths) {
        if (path.measured) continue;
        strokePath(path, scale, ox, oy, glow);
      }
      ctx!.strokeStyle = "rgba(226, 238, 255, 0.92)";
      for (const path of paths) {
        if (path.measured) continue;
        strokePath(path, scale, ox, oy, core);
      }
      ctx!.strokeStyle = "rgba(247, 147, 26, 0.22)";
      for (const path of paths) {
        if (!path.measured) continue;
        strokePath(path, scale, ox, oy, glow);
      }
      ctx!.strokeStyle = "rgba(255, 206, 140, 0.98)";
      for (const path of paths) {
        if (!path.measured) continue;
        strokePath(path, scale, ox, oy, core);
      }

      for (const path of paths) {
        const span = Math.max(1, path.cells.length - 1);
        const head = pointAt(path, bounce(path.travel + path.phase, span));
        const prev = pointAt(path, Math.max(0, bounce(path.travel + path.phase, span) - 0.6));
        const dx = head.x - prev.x;
        const dy = head.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const x = head.x + (-dy / len) * path.lane;
        const y = head.y + (dx / len) * path.lane;
        const sx = ox + (x + 0.5) * CELL * scale;
        const sy = oy + (y + 0.5) * CELL * scale;
        ctx!.beginPath();
        ctx!.arc(sx, sy, Math.max(1.8, scale * 2.1), 0, Math.PI * 2);
        ctx!.fillStyle = path.measured ? "#ffe0b8" : "#f5f9ff";
        ctx!.fill();
      }

      const vignette = ctx!.createRadialGradient(w * 0.5, h * 0.46, w * 0.2, w * 0.5, h * 0.5, w * 0.75);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(0,0,0,0.4)");
      ctx!.fillStyle = vignette;
      ctx!.fillRect(0, 0, w, h);

      if (!cold || elapsed > 12.2) {
        const scrim = ctx!.createLinearGradient(0, 0, w, 0);
        scrim.addColorStop(0, "rgba(7,11,18,0.05)");
        scrim.addColorStop(0.3, "rgba(7,11,18,0.76)");
        scrim.addColorStop(0.7, "rgba(7,11,18,0.76)");
        scrim.addColorStop(1, "rgba(7,11,18,0.05)");
        ctx!.fillStyle = scrim;
        ctx!.fillRect(0, 0, w, h);
      }
    }

    function onMove(event: PointerEvent) {
      pointer.tx = (event.clientX / window.innerWidth - 0.5) * 14;
      pointer.ty = (event.clientY / window.innerHeight - 0.5) * 8;
    }

    function tick(now: number) {
      if (stopped) return;
      draw(now);
      frame = window.requestAnimationFrame(tick);
    }

    if (reduce) draw(start);
    else {
      frame = window.requestAnimationFrame(tick);
      window.addEventListener("pointermove", onMove);
    }
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="quantum-field" aria-hidden />;
}
