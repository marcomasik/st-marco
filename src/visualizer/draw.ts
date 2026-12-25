import { bassOf, type Bars } from './bars';

// Canvas drawing for the winamp skin's visualizers. Colours come from the custom properties
// in _tokens.scss (read once per canvas), so the palette stays in one place.

export interface VisColours {
  background: string;
  low: string;
  mid: string;
  high: string;
  peak: string;
}

export function readColours(element: Element): VisColours {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    background: read('--winamp-vis-bg'),
    low: read('--winamp-vis-low'),
    mid: read('--winamp-vis-mid'),
    high: read('--winamp-vis-high'),
    peak: read('--winamp-vis-peak'),
  };
}

function barGradient(
  ctx: CanvasRenderingContext2D,
  bottom: number,
  top: number,
  colours: VisColours,
): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, bottom, 0, top);
  gradient.addColorStop(0, colours.low);
  gradient.addColorStop(0.55, colours.mid);
  gradient.addColorStop(1, colours.high);
  return gradient;
}

/**
 * Wiggly line built from the band levels: a sine per band, its phase moving with time.
 * Not the real waveform (that would need the Web Audio API), but it moves with the music.
 * Returns -1..1 at position x (0-1).
 */
function scopeAt(levels: Float32Array, x: number, seconds: number): number {
  let sum = 0;
  let weight = 0;
  for (let b = 0; b < levels.length; b++) {
    const level = levels[b] ?? 0;
    const cycles = 1 + b * 0.75;
    sum += level * Math.sin(2 * Math.PI * cycles * x + seconds * (3 + b * 1.7));
    weight += 1;
  }
  return weight > 0 ? (sum / weight) * 2.2 : 0;
}

// Small visualizer in the player window: a pixel canvas (one canvas pixel per LCD dot),
// scaled up by CSS with image-rendering: pixelated.

export const MINI_WIDTH = 79;
export const MINI_HEIGHT = 24;
const MINI_BAR = 3;
const MINI_GAP = 1;

export function drawMiniBars(ctx: CanvasRenderingContext2D, bars: Bars, colours: VisColours) {
  ctx.clearRect(0, 0, MINI_WIDTH, MINI_HEIGHT);
  ctx.fillStyle = barGradient(ctx, MINI_HEIGHT, 0, colours);
  for (let i = 0; i < bars.levels.length; i++) {
    const height = Math.round((bars.levels[i] ?? 0) * MINI_HEIGHT);
    if (height > 0) {
      ctx.fillRect(i * (MINI_BAR + MINI_GAP), MINI_HEIGHT - height, MINI_BAR, height);
    }
  }
  ctx.fillStyle = colours.peak;
  for (let i = 0; i < bars.peaks.length; i++) {
    const peak = Math.round((bars.peaks[i] ?? 0) * MINI_HEIGHT);
    if (peak > 0) {
      ctx.fillRect(i * (MINI_BAR + MINI_GAP), Math.max(MINI_HEIGHT - peak - 1, 0), MINI_BAR, 1);
    }
  }
}

export function drawMiniScope(
  ctx: CanvasRenderingContext2D,
  bars: Bars,
  seconds: number,
  colours: VisColours,
) {
  ctx.clearRect(0, 0, MINI_WIDTH, MINI_HEIGHT);
  const middle = MINI_HEIGHT / 2;
  let previous = middle;
  for (let x = 0; x < MINI_WIDTH; x++) {
    const value = Math.max(-1, Math.min(1, scopeAt(bars.levels, x / MINI_WIDTH, seconds)));
    const y = Math.round(middle - value * (middle - 1));
    const from = Math.min(previous, y);
    const to = Math.max(previous, y);
    const distance = Math.abs(value);
    ctx.fillStyle = distance > 0.7 ? colours.high : distance > 0.35 ? colours.mid : colours.low;
    ctx.fillRect(x, from, 1, Math.max(to - from, 1));
    previous = y;
  }
}

// The big visualizer window: presets that draw on a canvas at about half the screen
// resolution (smooth scaling hides it, and it keeps phones cool).

export interface VisFrame {
  ctx: CanvasRenderingContext2D;
  /** Scratch canvas of the same size, for the feedback presets. */
  scratch: CanvasRenderingContext2D;
  width: number;
  height: number;
  bars: Bars;
  seconds: number;
  dt: number;
  colours: VisColours;
}

export interface VisPreset {
  name: string;
  draw: (frame: VisFrame) => void;
}

/** Draws the previous frame back in, slightly zoomed and turned: the trails. */
function feedback(frame: VisFrame, zoom: number, turn: number, keep: number) {
  const { ctx, scratch, width, height, colours } = frame;
  scratch.clearRect(0, 0, width, height);
  scratch.drawImage(ctx.canvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colours.background;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.globalAlpha = keep;
  ctx.translate(width / 2, height / 2);
  ctx.rotate(turn);
  ctx.scale(zoom, zoom);
  ctx.drawImage(scratch.canvas, -width / 2, -height / 2);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Colour that drifts around the colour wheel with time and jumps a little on bass. */
function hue(seconds: number, bass: number, shift = 0): string {
  const degrees = (seconds * 24 + bass * 80 + shift) % 360;
  return `hsl(${degrees.toFixed(0)} 95% ${(55 + bass * 15).toFixed(0)}%)`;
}

const spectrum: VisPreset = {
  name: 'Spectrum',
  draw({ ctx, width, height, bars, colours }) {
    ctx.fillStyle = colours.background;
    ctx.fillRect(0, 0, width, height);
    const count = bars.levels.length;
    const slot = width / count;
    const barWidth = Math.max(slot - Math.max(2, slot * 0.18), 1);
    const segment = Math.max(Math.round(height / 40), 3);
    const usable = height - segment;
    ctx.fillStyle = barGradient(ctx, height, 0, colours);
    for (let i = 0; i < count; i++) {
      const x = i * slot + (slot - barWidth) / 2;
      const top = height - (bars.levels[i] ?? 0) * usable;
      for (let y = height - segment; y >= top; y -= segment) {
        ctx.fillRect(x, y + 1, barWidth, segment - 1);
      }
    }
    ctx.fillStyle = colours.peak;
    for (let i = 0; i < count; i++) {
      const peak = bars.peaks[i] ?? 0;
      if (peak <= 0) continue;
      const x = i * slot + (slot - barWidth) / 2;
      ctx.fillRect(x, height - peak * usable - segment, barWidth, segment - 1);
    }
  },
};

const lagoon: VisPreset = {
  name: 'Lagoon',
  draw(frame) {
    const { ctx, width, height, bars, seconds } = frame;
    const bass = bassOf(bars.levels);
    feedback(frame, 1.012 + bass * 0.05, 0.004 + bass * 0.018, 0.9);

    const count = bars.levels.length;
    const points = count * 2;
    const radius = Math.min(width, height) * (0.2 + bass * 0.08);
    const spin = seconds * 0.3;
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      // Mirrored, so bass sits left and right and the ring closes without a jump.
      const band = i < count ? i : points - i - 1;
      const level = bars.levels[Math.max(0, Math.min(band, count - 1))] ?? 0;
      const angle = (i / points) * Math.PI * 2 + spin;
      const r = radius * (1 + level * 0.9);
      const x = width / 2 + Math.cos(angle) * r;
      const y = height / 2 + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.lineWidth = 1.5 + bass * 3;
    ctx.strokeStyle = hue(seconds, bass);
    ctx.stroke();
  },
};

const tunnel: VisPreset = {
  name: 'Tunnel',
  draw(frame) {
    const { ctx, width, height, bars, seconds } = frame;
    const bass = bassOf(bars.levels);
    feedback(frame, 0.965 - bass * 0.03, -0.006, 0.93);

    const middle = height / 2;
    ctx.beginPath();
    const steps = Math.max(Math.round(width / 3), 24);
    for (let s = 0; s <= steps; s++) {
      const x = s / steps;
      const y = middle - scopeAt(bars.levels, x, seconds) * height * 0.28;
      if (s === 0) ctx.moveTo(x * width, y);
      else ctx.lineTo(x * width, y);
    }
    ctx.lineWidth = 2 + bass * 3;
    ctx.strokeStyle = hue(seconds, bass, 180);
    ctx.stroke();

    // A spark on the strongest band.
    let loudest = 0;
    for (let i = 1; i < bars.levels.length; i++) {
      if ((bars.levels[i] ?? 0) > (bars.levels[loudest] ?? 0)) loudest = i;
    }
    const level = bars.levels[loudest] ?? 0;
    if (level > 0.6) {
      ctx.fillStyle = hue(seconds, bass, 60);
      const x = ((loudest + 0.5) / bars.levels.length) * width;
      ctx.fillRect(x - 2, middle - 2, 4, 4);
    }
  },
};

export const VIS_PRESETS: readonly VisPreset[] = [spectrum, lagoon, tunnel];
