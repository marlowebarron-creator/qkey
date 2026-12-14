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
    // Hide a repeat visit before paint. sessionStorage is not available during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read after mount, before the browser paints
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
    const timer = window.setTimeout(finish, 2300);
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
        <div className="load-intro-mark" aria-hidden>
          <span className="load-slab load-slab-a" />
          <span className="load-slab load-slab-b" />
        </div>
        <div className="load-intro-word">
          <span>Qkey</span>
        </div>
        <p className="load-intro-tag">Classical and post-quantum</p>
        <div className="load-intro-line" aria-hidden />
      </div>
    </div>
  );
}
