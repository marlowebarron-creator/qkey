"use client";

import { useEffect, useRef } from "react";

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 m = (u_mouse - 0.5) * vec2(0.35, 0.22);
  float t = u_time * 0.12;

  vec2 q = uv + m;
  q += 0.18 * vec2(
    sin(q.y * 2.4 + t * 1.3),
    cos(q.x * 2.1 - t)
  );
  q += 0.07 * vec2(
    sin(q.y * 6.0 - t * 1.7),
    cos(q.x * 5.2 + t * 0.8)
  );

  float wave = sin(q.x * 7.5 + t) * cos(q.y * 6.2 - t * 0.65);
  float ring = sin(length(q * vec2(1.15, 0.92)) * 11.0 - t * 1.8);
  float shear = sin((q.x * 1.4 + q.y) * 9.0 + wave * 1.6);
  float field = wave * 0.46 + ring * 0.34 + shear * 0.2;

  float hair = smoothstep(0.035, 0.0, abs(sin(field * 14.0)));
  float glow = smoothstep(0.55, 0.0, abs(field));

  float ember = smoothstep(0.045, 0.0, abs(sin(field * 6.5 + 2.1)));
  vec3 ink = vec3(0.027, 0.04, 0.063);
  vec3 ice = vec3(0.73, 0.84, 1.0);
  vec3 btc = vec3(0.97, 0.576, 0.102);
  vec3 col = ink + ice * hair * 0.34 + ice * glow * 0.06 + btc * ember * 0.28;

  float well = smoothstep(0.05, 0.72, length(uv - vec2(-0.08, 0.02)));
  col = mix(ink, col, mix(0.28, 1.0, well));

  float vig = smoothstep(1.25, 0.25, length(uv));
  col *= mix(0.55, 1.0, vig);

  float grain = hash(gl_FragCoord.xy + fract(u_time) * 13.0);
  col += (grain - 0.5) * 0.028;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function QuantumField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false });
    if (!gl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vert = compile(gl, gl.VERTEX_SHADER, VERT);
    const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vert || !frag) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const attrib = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(attrib);
    gl.vertexAttribPointer(attrib, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const mouse = { x: 0.5, y: 0.5 };
    let frame = 0;
    let stopped = false;
    const start = performance.now();

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      canvas!.width = w;
      canvas!.height = h;
      gl!.viewport(0, 0, w, h);
    }

    function draw(now: number) {
      if (stopped) return;
      if (!document.hidden) {
        gl!.uniform2f(uRes, canvas!.width, canvas!.height);
        gl!.uniform1f(uTime, reduce ? 4 : (now - start) / 1000);
        gl!.uniform2f(uMouse, mouse.x, mouse.y);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      }
      if (!reduce) frame = window.requestAnimationFrame(draw);
    }

    function onMove(event: PointerEvent) {
      mouse.x = event.clientX / window.innerWidth;
      mouse.y = 1 - event.clientY / window.innerHeight;
    }

    resize();
    draw(start);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return <canvas ref={ref} className="quantum-field" aria-hidden />;
}
