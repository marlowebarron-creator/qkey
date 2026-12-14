"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };
type Sphere = {
  x: number;
  y: number;
  r: number;
  theta: number;
  phi: number;
  omega: number;
  drift: number;
  trail: Point[];
};

const INK = "#070b12";
const RGB = "186, 214, 255";

function project(theta: number, phi: number, radius: number) {
  const x = Math.sin(theta) * Math.cos(phi);
  const y = Math.sin(theta) * Math.sin(phi);
  const z = Math.cos(theta);
  const tilt = 0.7;
  return {
    x: x * radius,
    y: (y * Math.cos(tilt) - z * Math.sin(tilt)) * radius,
  };
}

export function QuantumField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let spheres: Sphere[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let stopped = false;

    function layout() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const unit = Math.min(width, height);
      const spots = width < 760
        ? [[0.2, 0.24, 0.18], [0.8, 0.68, 0.22], [0.28, 0.8, 0.12]]
        : [[0.14, 0.32, 0.145], [0.86, 0.2, 0.1], [0.78, 0.74, 0.16], [0.16, 0.8, 0.085], [0.48, 0.14, 0.055]];
      spheres = spots.map(([nx, ny, nr], index) => ({
        x: width * nx,
        y: height * ny,
        r: unit * nr,
        theta: 0.9 + index * 0.4,
        phi: index * 1.15,
        omega: 0.42 + index * 0.07,
        drift: index * 1.8,
        trail: [],
      }));
    }

    function line(alpha: number, widthPx: number) {
      ctx.strokeStyle = `rgba(${RGB}, ${alpha})`;
      ctx.lineWidth = widthPx;
    }

    function fringes(now: number) {
      for (let band = 0; band < 14; band += 1) {
        ctx.beginPath();
        const base = ((band + 0.5) / 14) * height;
        for (let x = 0; x <= width; x += 12) {
          const y =
            base +
            Math.sin(x * 0.0065 + now * 0.00032 + band * 0.7) * 22 +
            Math.sin(x * 0.018 - now * 0.00055 + band) * 6;
          if (x === 0) ctx.moveTo(0, y);
          else ctx.lineTo(x, y);
        }
        line(0.028 + (band % 3) * 0.008, 1);
        ctx.stroke();
      }
    }

    function drawSphere(item: Sphere, now: number) {
      if (!reduce) {
        item.phi += item.omega * 0.012;
        item.theta = Math.PI / 2 + Math.sin(now * 0.00032 + item.drift) * 1.15;
      }
      const { x, y, r } = item;
      const glow = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.05, x, y, r * 1.15);
      glow.addColorStop(0, `rgba(${RGB}, 0.18)`);
      glow.addColorStop(0.45, `rgba(${RGB}, 0.05)`);
      glow.addColorStop(1, `rgba(${RGB}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      line(0.55, 1.2);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let lat = 1; lat <= 5; lat += 1) {
        const t = -1 + (lat / 6) * 2;
        const ring = Math.sqrt(Math.max(0.04, 1 - t * t));
        line(0.1, 1);
        ctx.beginPath();
        ctx.ellipse(x, y + t * r * 0.22, r * ring, r * ring * 0.3, item.phi * 0.12, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let meridian = 0; meridian < 4; meridian += 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(item.phi * 0.45 + (meridian * Math.PI) / 4);
        line(0.13, 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.3, r, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      line(0.2, 1);
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.stroke();

      const tip = project(item.theta, item.phi, r * 0.9);
      const point = { x: x + tip.x, y: y + tip.y };
      item.trail.push(point);
      if (item.trail.length > 28) item.trail.shift();
      ctx.beginPath();
      item.trail.forEach((p, index) => {
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      line(0.35, 1.2);
      ctx.stroke();

      line(0.95, 1.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${RGB}, 1)`;
      ctx.shadowColor = `rgba(${RGB}, 0.95)`;
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function correlation(a: Sphere, b: Sphere, now: number) {
      const ta = project(a.theta, a.phi, a.r * 0.9);
      const tb = project(b.theta, b.phi, b.r * 0.9);
      const x1 = a.x + ta.x;
      const y1 = a.y + ta.y;
      const x2 = b.x + tb.x;
      const y2 = b.y + tb.y;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 - Math.min(80, Math.hypot(x2 - x1, y2 - y1) * 0.18);
      ctx.setLineDash([2, 8]);
      line(0.28, 1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const offset of [0, 0.33, 0.66]) {
        const travel = (now * 0.00012 + offset) % 1;
        const u = 1 - travel;
        const px = u * u * x1 + 2 * u * travel * cx + travel * travel * x2;
        const py = u * u * y1 + 2 * u * travel * cy + travel * travel * y2;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${RGB}, 0.85)`;
        ctx.fill();
      }
    }

    function draw(now: number) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, width, height);
      fringes(now);
      const order = spheres.map((item, index) => ({ item, index })).sort((a, b) => a.item.r - b.item.r);
      if (spheres[0] && spheres[1]) correlation(spheres[0], spheres[1], now);
      if (spheres[2] && spheres[3]) correlation(spheres[2], spheres[3], now + 900);
      for (const entry of order) drawSphere(entry.item, now);
      const veil = ctx.createRadialGradient(width * 0.42, height * 0.42, 20, width * 0.5, height * 0.45, Math.max(width, height) * 0.48);
      veil.addColorStop(0, "rgba(7, 11, 18, 0.78)");
      veil.addColorStop(0.45, "rgba(7, 11, 18, 0.4)");
      veil.addColorStop(1, "rgba(7, 11, 18, 0)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);
    }

    function tick(now: number) {
      if (stopped) return;
      if (!document.hidden) draw(now);
      if (!reduce) frame = window.requestAnimationFrame(tick);
    }

    layout();
    draw(0);
    if (!reduce) frame = window.requestAnimationFrame(tick);
    window.addEventListener("resize", layout);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", layout);
    };
  }, []);

  return <canvas ref={ref} className="quantum-field" aria-hidden />;
}
