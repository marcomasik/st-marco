import { useRef } from 'react';
import { MINI_VIS_MODES, preferences, type MiniVisMode } from '../../skins/preferences';
import { useWinampPreference } from '../../skins/usePreferences';
import { useCurrentMix, usePlayer, usePlayerState } from '../../player/usePlayer';
import { createBars, stepBars, type Bars } from '../../visualizer/bars';
import {
  drawMiniBars,
  drawMiniScope,
  MINI_HEIGHT,
  MINI_WIDTH,
  readColours,
  type VisColours,
} from '../../visualizer/draw';
import { sampleSpectrum } from '../../visualizer/spectrum';
import { useAnimationLoop } from '../../visualizer/useAnimationLoop';
import { useSpectrum } from '../../visualizer/useSpectrum';

const BARS = 20;

const MODE_NAMES: Record<MiniVisMode, string> = {
  bars: 'spectrum bars',
  scope: 'oscilloscope',
  off: 'off',
};

/**
 * The small analyser in the player display. A tap switches between bars, oscilloscope and
 * off. It reads the mix's precomputed spectrum at the audio's current time.
 */
export function MiniVisualizer() {
  const player = usePlayer();
  const mix = useCurrentMix();
  const isPlaying = usePlayerState((state) => state.isPlaying);
  const mode = useWinampPreference('miniVis');
  const { spectrum } = useSpectrum(mix, mode !== 'off');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barsRef = useRef<Bars | null>(null);
  const targetsRef = useRef<Float32Array | null>(null);
  const coloursRef = useRef<VisColours | null>(null);

  useAnimationLoop(
    (seconds, now) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return false;
      coloursRef.current ??= readColours(canvas);
      barsRef.current ??= createBars(BARS);
      targetsRef.current ??= new Float32Array(BARS);
      const bars = barsRef.current;

      const targets =
        isPlaying && spectrum
          ? sampleSpectrum(spectrum, player.exactTime(), targetsRef.current)
          : null;
      const moving = stepBars(bars, mode === 'off' ? null : targets, seconds);
      if (mode === 'bars') drawMiniBars(ctx, bars, coloursRef.current);
      else if (mode === 'scope') drawMiniScope(ctx, bars, now / 1000, coloursRef.current);
      else ctx.clearRect(0, 0, MINI_WIDTH, MINI_HEIGHT);
      return moving;
    },
    isPlaying && mode !== 'off' && spectrum !== null,
    `${mode}:${spectrum ? 'data' : 'none'}`,
  );

  const next = MINI_VIS_MODES[(MINI_VIS_MODES.indexOf(mode) + 1) % MINI_VIS_MODES.length] ?? 'bars';

  return (
    <button
      type="button"
      className={`mini-vis is-${mode}`}
      aria-label={`Visualizer: ${MODE_NAMES[mode]}. Switch to ${MODE_NAMES[next]}`}
      onClick={() => preferences.updateWinamp({ miniVis: next })}
    >
      <canvas
        ref={canvasRef}
        className="mini-vis__canvas"
        width={MINI_WIDTH}
        height={MINI_HEIGHT}
      />
    </button>
  );
}
