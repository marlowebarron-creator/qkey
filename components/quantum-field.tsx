"use client";

import { useEffect, useRef } from "react";

type Qubit = { x: number; y: number; phase: number; speed: number; radius: number };
type Bond = { a: number; b: number; age: number };

const BLUE = "166, 196, 255";
const FIELD = "#070b12";

export function QuantumField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let qubits: Qubit[] = [];
    let lattice: Array<[number, number]> = [];
    let bonds: Bond[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let spawn = 0;
    let stopped = false;

    function layout() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = width < 700 ? 118 : 148;
      const next: Qubit[] = [];
      for (let y = gap * 0.45; y < height + gap; y += gap) {
        for (let x = gap * 0.35; x < width + gap; x += gap) {
          const jitterX = Math.sin(x * 0.017 + y * 0.011) * 16;
          const jitterY = Math.cos(y * 0.013 + x * 0.009) * 14;
          next.push({
            x: x + jitterX,
            y: y + jitterY,
            phase: (x * 0.013 + y * 0.017) % (Math.PI * 2),
            speed: 0.35 + ((x + y) % 17) / 40,
            radius: width < 700 ? 7 : 9,
          });
        }
      }
      qubits = next;
      const links: Array<[number, number]> = [];
      const reach = gap * 1.2;
      for (let i = 0; i < next.length; i += 1) {
        for (let j = i + 1; j < next.length; j += 1) {
          if (Math.hypot(next[i].x - next[j].x, next[i].y - next[j].y) <= reach) links.push([i, j]);
        }
      }
      lattice = links;
      bonds = [];
    }

    function pair(now: number) {
      if (now - spawn < 700 || bonds.length > 9 || qubits.length < 2) return;
      spawn = now;
      const a = qubits[Math.floor(Math.random() * qubits.length)];
      let best = -1;
      let bestDist = 210;
      for (let i = 0; i < qubits.length; i += 1) {
        const other = qubits[i];
        if (other === a) continue;
        const dist = Math.hypot(other.x - a.x, other.y - a.y);
        if (dist < bestDist && dist > 40) {
          bestDist = dist;
          best = i;
        }
      }
      if (best === -1) return;
      const index = qubits.indexOf(a);
      if (bonds.some((bond) => (bond.a === index && bond.b === best) || (bond.a === best && bond.b === index))) return;
      bonds.push({ a: index, b: best, age: 0 });
    }

    function draw(now: number) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = FIELD;
      ctx.fillRect(0, 0, width, height);

      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${BLUE}, 0.22)`;
      ctx.beginPath();
      for (const [i, j] of lattice) {
        ctx.moveTo(qubits[i].x, qubits[i].y);
        ctx.lineTo(qubits[j].x, qubits[j].y);
      }
      ctx.stroke();

      bonds = bonds.filter((bond) => bond.age < 1);
      for (const bond of bonds) {
        bond.age += reduce ? 1 : 0.008;
        const from = qubits[bond.a];
        const to = qubits[bond.b];
        if (!from || !to) continue;
        const fade = Math.sin(Math.min(bond.age, 1) * Math.PI);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = `rgba(${BLUE}, ${0.2 + fade * 0.55})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        const travel = bond.age;
        ctx.beginPath();
        ctx.arc(from.x + (to.x - from.x) * travel, from.y + (to.y - from.y) * travel, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${BLUE}, ${0.7 + fade * 0.3})`;
        ctx.shadowColor = `rgba(${BLUE}, 0.85)`;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      for (const qubit of qubits) {
        if (!reduce) qubit.phase += qubit.speed * 0.012;
        const wave = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(qubit.x * 0.01 + now * 0.00035));
        ctx.beginPath();
        ctx.arc(qubit.x, qubit.y, qubit.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${BLUE}, ${0.28 + wave * 0.4})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(qubit.x, qubit.y, qubit.radius * 0.72, qubit.radius * 0.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${BLUE}, ${0.16 + wave * 0.16})`;
        ctx.stroke();
        const dotX = qubit.x + Math.cos(qubit.phase) * qubit.radius * 0.72;
        const dotY = qubit.y + Math.sin(qubit.phase) * qubit.radius * 0.28;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 1.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${BLUE}, 1)`;
        ctx.globalAlpha = 0.55 + wave * 0.45;
        ctx.shadowColor = `rgba(${BLUE}, 0.7)`;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }

      const veil = ctx.createRadialGradient(width * 0.5, height * 0.28, width * 0.05, width * 0.5, height * 0.4, Math.max(width, height) * 0.62);
      veil.addColorStop(0, "rgba(7, 11, 18, 0.78)");
      veil.addColorStop(1, "rgba(7, 11, 18, 0.2)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);
    }

    function tick(now: number) {
      if (stopped) return;
      if (!document.hidden) {
        if (!reduce) pair(now);
        draw(now);
      }
      if (!reduce) frame = window.requestAnimationFrame(tick);
    }

    layout();
    draw(0);
    if (!reduce) frame = window.requestAnimationFrame(tick);

    const onResize = () => layout();
    window.addEventListener("resize", onResize);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="quantum-field" aria-hidden />;
}
