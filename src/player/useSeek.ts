import { useState, type CSSProperties, type InputHTMLAttributes } from 'react';
import { describeTime } from './format';
import { usePlayer, usePlayerState } from './usePlayer';

/**
 * Everything a position slider needs. While dragging it only shows the target time; the
 * seek happens on release, so a remote file does not get a burst of range requests.
 */
export function useSeek() {
  const player = usePlayer();
  const currentTime = usePlayerState((state) => state.currentTime);
  const duration = usePlayerState((state) => state.duration);
  const hasMix = usePlayerState((state) => state.mixId !== null);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  const max = Math.max(Math.floor(duration), 0);
  const value = Math.min(scrubTime ?? currentTime, max);

  function commit() {
    if (scrubTime === null) return;
    player.seek(scrubTime);
    setScrubTime(null);
  }

  const inputProps = {
    type: 'range',
    min: 0,
    max,
    step: 1,
    value: Math.floor(value),
    disabled: !hasMix,
    'aria-label': 'Position in the mix',
    'aria-valuetext': `${describeTime(value)} of ${describeTime(duration)}`,
    style: { '--progress': max > 0 ? value / max : 0 } as CSSProperties,
    onChange: (event) => setScrubTime(Number(event.currentTarget.value)),
    onPointerUp: commit,
    onKeyUp: commit,
    onBlur: commit,
  } satisfies InputHTMLAttributes<HTMLInputElement>;

  return { value, duration, inputProps };
}
