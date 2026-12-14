export const COLS = 23;
export const ROWS = 57;
export const SHIFT = 16;

const DX = [1, -1, 0, 0];
const DY = [0, 0, 1, -1];

export type Cell = { x: number; y: number };
export type Source = { x: number; y: number; phase: number; amp: number };

export type MazeSim = {
  open: Uint8Array;
  dist: Int16Array;
  re: Float32Array;
  im: Float32Array;
  exit: Cell;
};

export function idx(x: number, y: number) {
  return y * COLS + x;
}

export function isOpen(sim: MazeSim, x: number, y: number) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
  return sim.open[idx(x, y)] === 1;
}

export function neighbors(sim: MazeSim, x: number, y: number): Cell[] {
  const out: Cell[] = [];
  for (let k = 0; k < 4; k++) {
    const nx = x + DX[k];
    const ny = y + DY[k];
    if (isOpen(sim, nx, ny)) out.push({ x: nx, y: ny });
  }
  return out;
}

function carveAll(open: Uint8Array) {
  open.fill(0);
  const stack = [idx(1, 1)];
  open[idx(1, 1)] = 1;
  while (stack.length) {
    const i = stack[stack.length - 1];
    const x = i % COLS;
    const y = (i / COLS) | 0;
    const options: number[] = [];
    for (let k = 0; k < 4; k++) {
      const nx = x + DX[k] * 2;
      const ny = y + DY[k] * 2;
      if (nx <= 0 || ny <= 0 || nx >= COLS - 1 || ny >= ROWS - 1) continue;
      if (open[idx(nx, ny)]) continue;
      options.push(k);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const k = options[(Math.random() * options.length) | 0];
    const nx = x + DX[k] * 2;
    const ny = y + DY[k] * 2;
    open[idx(x + DX[k], y + DY[k])] = 1;
    open[idx(nx, ny)] = 1;
    stack.push(idx(nx, ny));
  }
}

function carveAhead(open: Uint8Array, seam: number) {
  const stack: number[] = [];
  for (let x = 1; x < COLS - 1; x++) {
    if (open[idx(x, seam)]) stack.push(idx(x, seam));
  }
  while (stack.length) {
    const i = stack[stack.length - 1];
    const x = i % COLS;
    const y = (i / COLS) | 0;
    const options: number[] = [];
    for (let k = 0; k < 4; k++) {
      const nx = x + DX[k] * 2;
      const ny = y + DY[k] * 2;
      if (nx <= 0 || ny <= seam || nx >= COLS - 1 || ny >= ROWS - 1) continue;
      if (open[idx(nx, ny)]) continue;
      options.push(k);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const k = options[(Math.random() * options.length) | 0];
    const nx = x + DX[k] * 2;
    const ny = y + DY[k] * 2;
    open[idx(x + DX[k], y + DY[k])] = 1;
    open[idx(nx, ny)] = 1;
    stack.push(idx(nx, ny));
  }
}

function placeExit(sim: MazeSim) {
  let best: Cell = { x: 1, y: 1 };
  for (let y = ROWS - 2; y >= 1; y--) {
    for (let x = 1; x < COLS - 1; x++) {
      if (!sim.open[idx(x, y)]) continue;
      if (y > best.y || (y === best.y && Math.abs(x - (COLS >> 1)) < Math.abs(best.x - (COLS >> 1)))) {
        best = { x, y };
      }
    }
    if (best.y === y && y > ROWS - 8) break;
  }
  sim.exit = best;
  const dist = sim.dist;
  dist.fill(-1);
  const q = [idx(best.x, best.y)];
  dist[q[0]] = 0;
  for (let head = 0; head < q.length; head++) {
    const i = q[head];
    const x = i % COLS;
    const y = (i / COLS) | 0;
    const d = dist[i] + 1;
    for (let k = 0; k < 4; k++) {
      const nx = x + DX[k];
      const ny = y + DY[k];
      if (!isOpen(sim, nx, ny)) continue;
      const j = idx(nx, ny);
      if (dist[j] !== -1) continue;
      dist[j] = d;
      q.push(j);
    }
  }
}

export function createMaze(): MazeSim {
  const sim: MazeSim = {
    open: new Uint8Array(COLS * ROWS),
    dist: new Int16Array(COLS * ROWS),
    re: new Float32Array(COLS * ROWS),
    im: new Float32Array(COLS * ROWS),
    exit: { x: 1, y: 1 },
  };
  carveAll(sim.open);
  placeExit(sim);
  return sim;
}

export function extendMaze(sim: MazeSim) {
  const next = new Uint8Array(sim.open.length);
  const nre = new Float32Array(sim.re.length);
  const nim = new Float32Array(sim.im.length);
  for (let y = SHIFT; y < ROWS; y++) {
    const dy = y - SHIFT;
    for (let x = 0; x < COLS; x++) {
      const from = idx(x, y);
      const to = idx(x, dy);
      next[to] = sim.open[from];
      nre[to] = sim.re[from];
      nim[to] = sim.im[from];
    }
  }
  const border = ROWS - 1 - SHIFT;
  for (let y = border; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) next[idx(x, y)] = 0;
  }
  for (let y = 0; y < ROWS; y++) {
    next[idx(0, y)] = 0;
    next[idx(COLS - 1, y)] = 0;
  }
  sim.open = next;
  sim.re = nre;
  sim.im = nim;
  carveAhead(sim.open, border - 1);
  placeExit(sim);
}

export function towardExit(sim: MazeSim, x: number, y: number): Cell | null {
  const d = sim.dist[idx(x, y)];
  if (d <= 0) return null;
  const options = neighbors(sim, x, y).filter((n) => sim.dist[idx(n.x, n.y)] === d - 1);
  if (!options.length) return null;
  return options[(Math.random() * options.length) | 0];
}

export function amplitude(sim: MazeSim, x: number, y: number) {
  if (!isOpen(sim, x, y)) return 0;
  const i = idx(x, y);
  return Math.hypot(sim.re[i], sim.im[i]);
}

export function argument(sim: MazeSim, x: number, y: number) {
  const i = idx(x, y);
  return Math.atan2(sim.im[i], sim.re[i]);
}

export function stepWave(sim: MazeSim, sources: Source[], dt: number) {
  const { open, re, im } = sim;
  const decay = Math.exp(-dt * 0.42);
  for (let i = 0; i < re.length; i++) {
    re[i] *= decay;
    im[i] *= decay;
  }
  for (const source of sources) {
    if (!isOpen(sim, source.x, source.y)) continue;
    const i = idx(source.x, source.y);
    re[i] += Math.cos(source.phase) * source.amp;
    im[i] += Math.sin(source.phase) * source.amp;
  }

  const nre = new Float32Array(re.length);
  const nim = new Float32Array(im.length);
  const sub = 2;
  const h = (dt * 3.1) / sub;
  for (let s = 0; s < sub; s++) {
    nre.fill(0);
    nim.fill(0);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (!open[i]) continue;
        let sr = 0;
        let si = 0;
        for (let k = 0; k < 4; k++) {
          const nx = x + DX[k];
          const ny = y + DY[k];
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
          const j = idx(nx, ny);
          if (!open[j]) continue;
          sr += re[j];
          si += im[j];
        }
        nre[i] = re[i] - si * h;
        nim[i] = im[i] + sr * h;
      }
    }
    re.set(nre);
    im.set(nim);
  }

  let max = 0.0001;
  for (let i = 0; i < re.length; i++) {
    const m = Math.hypot(re[i], im[i]);
    if (m > max) max = m;
  }
  if (max > 1) {
    const scale = 1 / max;
    for (let i = 0; i < re.length; i++) {
      re[i] *= scale;
      im[i] *= scale;
    }
  }
}
