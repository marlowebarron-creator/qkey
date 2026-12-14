"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SEEN = "qkey.intro.v2";
const LETTERS = ["Q", "k", "e", "y"] as const;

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
    const timer = window.setTimeout(finish, 11200);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="load-intro no-print" role="presentation">
      <div className="cine-bar cine-bar-top" aria-hidden />
      <div className="cine-bar cine-bar-bottom" aria-hidden />
      <button type="button" className="load-intro-hit" onClick={finish} aria-label="Skip introduction">
        <span className="load-intro-skip">Skip</span>
      </button>
      <div className="load-intro-stage">
        <div className="cine-rule" aria-hidden />
        <svg className="intro-mark" viewBox="0 0 220 220" aria-hidden>
          <circle className="intro-stroke" pathLength="1" cx="110" cy="104" r="58" />
          <ellipse className="intro-stroke dim" pathLength="1" cx="110" cy="104" rx="58" ry="16" />
          <ellipse className="intro-stroke dim later" pathLength="1" cx="110" cy="104" rx="18" ry="58" />
          <path className="intro-stroke ember tail" pathLength="1" d="M150 146 L184 182" />
          <path className="intro-stroke ember bars" pathLength="1" d="M110 70 v42 M94 86 h26 a12 12 0 0 1 0 24 H94" />
          <g className="intro-vector">
            <line x1="110" y1="104" x2="156" y2="64" />
            <circle cx="156" cy="64" r="3.2" />
          </g>
        </svg>
        <div className="load-intro-word" aria-label="Qkey">
          {LETTERS.map((letter, index) => (
            <span key={letter} style={{ animationDelay: `${6.15 + index * 0.18}s` }}>
              {letter}
            </span>
          ))}
        </div>
        <p className="load-intro-tag">
          <span className="intro-btc">₿</span>
          Bitcoin, held with a second lock
        </p>
      </div>
    </div>
  );
}
