"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const SEEN = "qkey.intro.v5";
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
    const timer = window.setTimeout(finish, 13400);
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
        <div className="load-intro-word" aria-label="Qkey">
          {LETTERS.map((letter, index) => (
            <span key={letter} style={{ animationDelay: `${6.5 + index * 0.14}s` }}>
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
