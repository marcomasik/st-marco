import { describe, expect, it } from 'vitest';
import { createBars, PEAK_HOLD_SECONDS, stepBars } from './bars';
import { parseSpectrum, sampleSpectrum, spectrumUrlFor } from './spectrum';

function makeFile(bands: number, fps: number, frames: number[][]): ArrayBuffer {
  const bytes = new Uint8Array(12 + frames.length * bands);
  bytes.set([...'SMSP'].map((c) => c.charCodeAt(0)));
  bytes[4] = 1;
  bytes[5] = bands;
  bytes[6] = fps;
  new DataView(bytes.buffer).setUint32(8, frames.length, true);
  frames.forEach((frame, f) => bytes.set(frame, 12 + f * bands));
  return bytes.buffer;
}

describe('spectrum files', () => {
  it('reads the header and the levels', () => {
    const spectrum = parseSpectrum(
      makeFile(2, 10, [
        [0, 255],
        [51, 102],
      ]),
    );
    expect(spectrum).toMatchObject({ bands: 2, fps: 10, frames: 2 });
    expect([...spectrum.data]).toEqual([0, 255, 51, 102]);
  });

  it('rejects other files and cut-off files', () => {
    expect(() => parseSpectrum(new ArrayBuffer(4))).toThrow('too short');
    expect(() => parseSpectrum(new TextEncoder().encode('<!doctype html>').buffer)).toThrow(
      'Not a spectrum file',
    );
    const cut = makeFile(2, 10, [
      [1, 2],
      [3, 4],
    ]).slice(0, 14);
    expect(() => parseSpectrum(cut)).toThrow('cut short');
  });

  it('interpolates between frames and is silent outside the mix', () => {
    const spectrum = parseSpectrum(
      makeFile(2, 10, [
        [0, 255],
        [255, 0],
      ]),
    );
    const out = new Float32Array(2);
    expect([...sampleSpectrum(spectrum, 0.05, out)]).toEqual([0.5, 0.5]);
    expect([...sampleSpectrum(spectrum, 0.1, out)]).toEqual([1, 0]);
    expect([...sampleSpectrum(spectrum, -1, out)]).toEqual([0, 0]);
    expect([...sampleSpectrum(spectrum, 5, out)]).toEqual([0, 0]);
    expect([...sampleSpectrum(spectrum, Number.NaN, out)]).toEqual([0, 0]);
  });

  it('sits next to the audio file', () => {
    expect(spectrumUrlFor('/mixes/New_Mix_1.m4a')).toBe('/mixes/New_Mix_1.spectrum');
    expect(spectrumUrlFor('https://cdn.example/a.b/mix.mp3?v=2')).toBe(
      'https://cdn.example/a.b/mix.spectrum',
    );
  });
});

describe('analyser bars', () => {
  it('jump up at once and fall slowly, with a peak cap that waits', () => {
    const bars = createBars(1);
    stepBars(bars, Float32Array.of(1), 1 / 60);
    expect(bars.levels[0]).toBe(1);

    stepBars(bars, Float32Array.of(0), 0.1);
    expect(bars.levels[0]).toBeCloseTo(0.76);
    expect(bars.peaks[0]).toBe(1);

    stepBars(bars, null, PEAK_HOLD_SECONDS);
    stepBars(bars, null, 0.1);
    expect(bars.peaks[0]).toBeLessThan(1);
  });

  it('report when everything has come to rest', () => {
    const bars = createBars(2);
    expect(stepBars(bars, Float32Array.of(0.5, 0), 0.1)).toBe(true);
    let moving = true;
    for (let i = 0; i < 40 && moving; i++) moving = stepBars(bars, null, 0.1);
    expect(moving).toBe(false);
  });
});
