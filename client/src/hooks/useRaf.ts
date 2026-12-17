import { useEffect, useRef } from 'react';

/** Calls `callback` every animation frame with the elapsed seconds (capped to avoid jumps). */
export function useRaf(callback: (dtSec: number) => void, active = true) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    if (!active) return;
    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      saved.current(dt);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}
