/**
 * Bar physics of the classic spectrum analyser: a bar jumps up to the music at once and
 * falls slowly; a peak cap sits on top, waits a moment and then drops.
 */

/** How fast a bar falls, in full heights per second. */
export const BAR_FALL_PER_SECOND = 2.4;
/** How long a peak cap waits at the top before it drops, in seconds. */
export const PEAK_HOLD_SECONDS = 0.35;
/** How fast a dropping peak cap falls, in full heights per second. */
export const PEAK_FALL_PER_SECOND = 0.9;

export interface Bars {
  levels: Float32Array;
  peaks: Float32Array;
  /** Seconds each peak still waits before it drops. */
  holds: Float32Array;
}

export function createBars(count: number): Bars {
  return {
    levels: new Float32Array(count),
    peaks: new Float32Array(count),
    holds: new Float32Array(count),
  };
}

/**
 * Moves the bars `seconds` forward towards `targets` (0-1, or null for silence).
 * Returns true while anything is still above zero, i.e. while there is something to draw.
 */
export function stepBars(bars: Bars, targets: Float32Array | null, seconds: number): boolean {
  const dt = Math.min(Math.max(seconds, 0), 0.25);
  let moving = false;
  for (let i = 0; i < bars.levels.length; i++) {
    const target = targets?.[i] ?? 0;
    const level = Math.max(target, (bars.levels[i] ?? 0) - BAR_FALL_PER_SECOND * dt);
    bars.levels[i] = level;

    let peak = bars.peaks[i] ?? 0;
    let hold = bars.holds[i] ?? 0;
    if (level >= peak) {
      peak = level;
      hold = PEAK_HOLD_SECONDS;
    } else if (hold > 0) {
      hold -= dt;
    } else {
      peak = Math.max(level, peak - PEAK_FALL_PER_SECOND * dt);
    }
    bars.peaks[i] = peak;
    bars.holds[i] = hold;
    if (level > 0 || peak > 0) moving = true;
  }
  return moving;
}

/** Average of the lowest bands, a cheap "how much bass right now" (0-1). */
export function bassOf(levels: Float32Array, bands = 4): number {
  let sum = 0;
  const count = Math.min(bands, levels.length);
  for (let i = 0; i < count; i++) sum += levels[i] ?? 0;
  return count > 0 ? sum / count : 0;
}
