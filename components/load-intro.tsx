"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SEEN = "qkey.intro.v1";

export function LoadIntro() {
  const [show, setShow] = useState(true);
  const done = useRef(false);

  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN) === "1";
    } catch {
      seen = false;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only available after mount
    if (reduce || seen) setShow(false);
  }, []);

  function finish() {
    if (done.current) return;
    done.current = true;
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {
      /* private mode */
    }
    setShow(false);
  }

  useEffect(() => {
    if (!show) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(finish, 3400);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="load-intro no-print" role="presentation">
      <button type="button" className="load-intro-hit" onClick={finish} aria-label="Skip introduction">
        <span className="load-intro-skip">Skip</span>
      </button>
      <div className="load-intro-stage">
        <svg className="intro-sphere" viewBox="0 0 200 220" aria-hidden>
          <circle className="intro-stroke s1" cx="100" cy="96" r="68" />
          <ellipse className="intro-stroke s2" cx="100" cy="96" rx="68" ry="20" />
          <ellipse className="intro-stroke s3" cx="100" cy="96" rx="22" ry="68" />
          <line className="intro-stroke s4" x1="100" y1="28" x2="100" y2="164" />
          <g className="intro-vector">
            <line x1="100" y1="96" x2="100" y2="36" />
            <circle cx="100" cy="36" r="3.2" />
          </g>
          <text className="intro-ket" x="112" y="26">|0⟩</text>
          <text className="intro-ket" x="112" y="176">|1⟩</text>
        </svg>
        <div className="load-intro-word">
          <span>Qkey</span>
        </div>
        <p className="load-intro-tag">A classical key, then a post-quantum one</p>
      </div>
    </div>
  );
}
