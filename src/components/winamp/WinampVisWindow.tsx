import { useEffect, useRef, useState } from 'react';
import { useParentSize } from '../../drawing/useParentSize';
import { useCurrentMix, usePlayer, usePlayerState } from '../../player/usePlayer';
import { preferences } from '../../skins/preferences';
import { useWinampPreference } from '../../skins/usePreferences';
import { createBars, stepBars, type Bars } from '../../visualizer/bars';
import { readColours, VIS_PRESETS, type VisColours } from '../../visualizer/draw';
import { sampleSpectrum } from '../../visualizer/spectrum';
import { useAnimationLoop } from '../../visualizer/useAnimationLoop';
import { useSpectrum } from '../../visualizer/useSpectrum';
import { WinampCloseIcon, WinampMaximizeIcon, WinampNextPresetIcon } from './WinampIcons';
import { WinampTitleButton, WinampWindow } from './WinampWindow';

const BARS = 20;
/** Canvas pixels per screen pixel, and the widest canvas. Lower is cheaper on phones. */
const RESOLUTION = 0.5;
const MAX_CANVAS_WIDTH = 640;

/**
 * The big visualizer window. Presets live in src/visualizer/draw.ts; a tap on the screen
 * or the title bar button moves to the next one. "Full screen" covers the page (and uses
 * the browser's full screen where there is one).
 */
export function WinampVisWindow() {
  const player = usePlayer();
  const mix = useCurrentMix();
  const isPlaying = usePlayerState((state) => state.isPlaying);
  const presetIndex = useWinampPreference('visPreset') % VIS_PRESETS.length;
  const preset = VIS_PRESETS[presetIndex] ?? VIS_PRESETS[0]!;
  const { spectrum, status } = useSpectrum(mix, true);
  const [isMax, setMax] = useState(false);

  const windowRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scratchRef = useRef<CanvasRenderingContext2D | null>(null);
  const barsRef = useRef<Bars | null>(null);
  const targetsRef = useRef<Float32Array | null>(null);
  const coloursRef = useRef<VisColours | null>(null);
  const screen = useParentSize(canvasRef);

  const scale = screen ? Math.min(RESOLUTION, MAX_CANVAS_WIDTH / Math.max(screen.width, 1)) : 1;
  const width = screen ? Math.max(Math.round(screen.width * scale), 16) : 320;
  const height = screen ? Math.max(Math.round(screen.height * scale), 16) : 180;

  useAnimationLoop(
    (seconds, now) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return false;
      coloursRef.current ??= readColours(canvas);
      barsRef.current ??= createBars(BARS);
      targetsRef.current ??= new Float32Array(BARS);
      if (!scratchRef.current) {
        scratchRef.current = document.createElement('canvas').getContext('2d');
      }
      const scratch = scratchRef.current;
      if (!scratch) return false;
      if (scratch.canvas.width !== canvas.width || scratch.canvas.height !== canvas.height) {
        scratch.canvas.width = canvas.width;
        scratch.canvas.height = canvas.height;
      }

      const targets =
        isPlaying && spectrum
          ? sampleSpectrum(spectrum, player.exactTime(), targetsRef.current)
          : null;
      const moving = stepBars(barsRef.current, targets, seconds);
      preset.draw({
        ctx,
        scratch,
        width: canvas.width,
        height: canvas.height,
        bars: barsRef.current,
        seconds: now / 1000,
        dt: seconds,
        colours: coloursRef.current,
      });
      return moving;
    },
    isPlaying && spectrum !== null,
    `${presetIndex}:${spectrum ? 'data' : 'none'}:${width}x${height}`,
  );

  function leaveMax() {
    setMax(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }

  // Esc, or leaving the browser's full screen (swipe, browser button), ends full screen.
  useEffect(() => {
    if (!isMax) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leaveMax();
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setMax(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [isMax]);

  function toggleMax() {
    if (isMax) {
      leaveMax();
      return;
    }
    setMax(true);
    const element = windowRef.current;
    if (element && typeof element.requestFullscreen === 'function') {
      // iPhones have no element full screen: the window then just covers the page.
      void element.requestFullscreen().catch(() => undefined);
    }
  }

  const nextPreset = () =>
    preferences.updateWinamp({ visPreset: (presetIndex + 1) % VIS_PRESETS.length });
  const following = VIS_PRESETS[(presetIndex + 1) % VIS_PRESETS.length]?.name ?? '';
  const message =
    status === 'missing' ? 'NO VISUALIZER DATA FOR THIS MIX' : !isPlaying ? 'PRESS PLAY' : null;

  return (
    <WinampWindow
      ref={windowRef}
      title={`VIS: ${preset.name.toUpperCase()}`}
      className={`winamp-vis${isMax ? ' is-max' : ''}`}
      actions={
        <>
          <WinampTitleButton label={`Next preset: ${following}`} onClick={nextPreset}>
            <WinampNextPresetIcon />
          </WinampTitleButton>
          <WinampTitleButton label="Full screen" pressed={isMax} onClick={toggleMax}>
            <WinampMaximizeIcon />
          </WinampTitleButton>
          <WinampTitleButton
            label="Close visualizer"
            onClick={() => {
              leaveMax();
              preferences.updateWinamp({ visOpen: false });
            }}
          >
            <WinampCloseIcon />
          </WinampTitleButton>
        </>
      }
    >
      <button
        type="button"
        className="winamp-vis__screen"
        aria-label={`Visualizer preset ${preset.name}. Switch to ${following}`}
        onClick={nextPreset}
      >
        <canvas ref={canvasRef} className="winamp-vis__canvas" width={width} height={height} />
        {message && (
          <span className="winamp-vis__message" aria-hidden="true">
            {message}
          </span>
        )}
      </button>
    </WinampWindow>
  );
}
