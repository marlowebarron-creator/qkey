"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SEEN = "qkey.intro.v1";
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
    const timer = window.setTimeout(finish, 4600);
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
        <svg className="intro-mark" viewBox="0 0 220 220" aria-hidden>
          <circle className="intro-stroke ice" cx="110" cy="96" r="62" />
          <ellipse className="intro-stroke ice dim" cx="110" cy="96" rx="62" ry="18" />
          <path className="intro-stroke ember tail" d="M154 140 L186 176" />
          <path className="intro-stroke ember bars" d="M110 62 v46 M92 78 h28 a14 14 0 0 1 0 28 H92" />
          <g className="intro-vector">
            <line x1="110" y1="96" x2="158" y2="58" />
            <circle cx="158" cy="58" r="3.4" />
          </g>
        </svg>
        <div className="load-intro-word" aria-label="Qkey">
          {LETTERS.map((letter, index) => (
            <span key={letter} style={{ animationDelay: `${1.05 + index * 0.09}s` }}>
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
