import { useEffect, useEffectEvent } from 'react';

/**
 * Calls `step(seconds since the last frame, now)` on every animation frame while `running`
 * is true, and after that for as long as `step` returns true (so bars can fall to rest).
 * Browsers pause animation frames in hidden tabs, so a locked phone draws nothing.
 * `restartKey` starts a new loop when it changes (e.g. new data to draw).
 */
export function useAnimationLoop(
  step: (seconds: number, now: number) => boolean,
  running: boolean,
  restartKey?: unknown,
): void {
  const onFrame = useEffectEvent(step);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const seconds = (now - last) / 1000;
      last = now;
      const moving = onFrame(seconds, now);
      if (running || moving) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, restartKey]);
}
