/**
 * Precomputed spectrum of a mix, made by scripts/make-spectrum.mjs (format described there).
 * The visualizer reads it at the audio's current time, so the music never goes through the
 * Web Audio API (which phones can suspend in the background).
 */
export interface Spectrum {
  bands: number;
  fps: number;
  frames: number;
  /** frames x bands levels, 0-255, low to high frequencies. */
  data: Uint8Array;
}

const MAGIC = 'SMSP';
const HEADER_BYTES = 12;

export function parseSpectrum(buffer: ArrayBuffer): Spectrum {
  const view = new DataView(buffer);
  if (buffer.byteLength < HEADER_BYTES) throw new Error('Spectrum file is too short.');
  const magic = String.fromCharCode(...new Uint8Array(buffer, 0, 4));
  if (magic !== MAGIC) throw new Error('Not a spectrum file.');
  if (view.getUint8(4) !== 1) throw new Error('Unknown spectrum file version.');
  const bands = view.getUint8(5);
  const fps = view.getUint8(6);
  const frames = view.getUint32(8, true);
  if (bands === 0 || fps === 0) throw new Error('Spectrum file has no bands.');
  if (buffer.byteLength < HEADER_BYTES + frames * bands) {
    throw new Error('Spectrum file is cut short.');
  }
  return { bands, fps, frames, data: new Uint8Array(buffer, HEADER_BYTES, frames * bands) };
}

/** "/mixes/New_Mix_1.m4a" -> "/mixes/New_Mix_1.spectrum" (query and hash are dropped). */
export function spectrumUrlFor(audioUrl: string): string {
  const path = audioUrl.replace(/[?#].*$/, '');
  return path.replace(/\.[^./]*$/, '') + '.spectrum';
}

/**
 * Levels (0-1) at `time` seconds, interpolated between frames, written into `out` (one
 * value per band of the file). Outside the mix everything is 0.
 */
export function sampleSpectrum(spectrum: Spectrum, time: number, out: Float32Array): Float32Array {
  const { bands, fps, frames, data } = spectrum;
  const position = time * fps;
  if (!Number.isFinite(position) || position < 0 || position > frames - 1) {
    out.fill(0);
    return out;
  }
  const frame = Math.floor(position);
  const mix = position - frame;
  const next = Math.min(frame + 1, frames - 1);
  for (let band = 0; band < out.length; band++) {
    const source = Math.min(band, bands - 1);
    const a = data[frame * bands + source] ?? 0;
    const b = data[next * bands + source] ?? 0;
    out[band] = (a + (b - a) * mix) / 255;
  }
  return out;
}
