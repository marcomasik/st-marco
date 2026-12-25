// Precomputes the visualizer data for the winamp skin: one small .spectrum file next to each
// mix (public/mixes/New_Mix_1.m4a -> public/mixes/New_Mix_1.spectrum).
//
// Why a file and not live analysis: live analysis needs the Web Audio API, and routing the
// <audio> element through it lets iPhones stop the music in the background. The visualizer
// reads this file at the audio's current time instead, so playback stays plain <audio>.
//
//   node scripts/make-spectrum.mjs            every mix in src/data/mixes.json (skips files
//                                             that are newer than their audio)
//   node scripts/make-spectrum.mjs --force    the same, but rebuilds everything
//   node scripts/make-spectrum.mjs a.mp3 ...  just these files
//
// Needs ffmpeg. Format (little endian), read by src/visualizer/spectrum.ts:
//   "SMSP", u8 version, u8 bands, u8 frames per second, u8 0, u32 frame count,
//   then frame count x bands bytes (0-255, low to high frequencies).

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Frames per second in the file. The visualizer interpolates between frames. */
const FPS = 20;
/** Bars, low to high. The small visualizer in the player shows exactly this many. */
const BANDS = 20;
const SAMPLE_RATE = 24000;
const HOP = SAMPLE_RATE / FPS;
const FFT_SIZE = 2048;
/** Lowest and highest frequency shown, in Hz (bands are spaced evenly in octaves). */
const LOW_HZ = 30;
const HIGH_HZ = 12000;
/** dB added per octave above LOW_HZ, so the highs light up as well as the bass. */
const TILT_DB_PER_OCTAVE = 2.5;
/** Loudness range from an empty bar to a full one, in dB. */
const RANGE_DB = 40;
/** Share of all values that may reach the top (the loudest moments). */
const TOP_PERCENTILE = 0.997;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = (-2 * Math.PI) / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const angle = step * k;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const a = start + k;
        const b = a + half;
        const tr = re[b] * cos - im[b] * sin;
        const ti = re[b] * sin + im[b] * cos;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** FFT bin ranges [from, to] and the centre frequency of every band. */
function bandLayout() {
  const binHz = SAMPLE_RATE / FFT_SIZE;
  const ratio = HIGH_HZ / LOW_HZ;
  const bands = [];
  for (let b = 0; b < BANDS; b++) {
    const lo = LOW_HZ * ratio ** (b / BANDS);
    const hi = LOW_HZ * ratio ** ((b + 1) / BANDS);
    let from = Math.ceil(lo / binHz);
    let to = Math.floor(hi / binHz);
    if (to < from) from = to = Math.round(Math.sqrt(lo * hi) / binHz);
    bands.push({ from, to, centre: Math.sqrt(lo * hi) });
  }
  return bands;
}

function analyse(file) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn(
      'ffmpeg',
      ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-'],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let stderr = '';
    ffmpeg.stderr.on('data', (chunk) => (stderr += chunk));

    const hann = Float64Array.from(
      { length: FFT_SIZE },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)),
    );
    const layout = bandLayout();
    const tilt = layout.map(({ centre }) => TILT_DB_PER_OCTAVE * Math.log2(centre / LOW_HZ));
    const ring = new Float32Array(FFT_SIZE);
    const re = new Float64Array(FFT_SIZE);
    const im = new Float64Array(FFT_SIZE);
    const frames = [];
    // Frame k is centred on sample k * HOP; the ring starts as the silence before the mix.
    let received = FFT_SIZE / 2;
    let nextFrameAt = FFT_SIZE;
    let leftover = Buffer.alloc(0);

    function frame() {
      for (let i = 0; i < FFT_SIZE; i++) {
        re[i] = ring[(received + i) % FFT_SIZE] * hann[i];
        im[i] = 0;
      }
      fft(re, im);
      const values = new Float32Array(BANDS);
      layout.forEach(({ from, to }, b) => {
        let power = 0;
        for (let k = from; k <= to; k++) power += re[k] * re[k] + im[k] * im[k];
        values[b] = 10 * Math.log10(power / (to - from + 1) + 1e-12) + tilt[b];
      });
      frames.push(values);
    }

    function push(sample) {
      ring[received % FFT_SIZE] = sample;
      received++;
      if (received === nextFrameAt) {
        frame();
        nextFrameAt += HOP;
      }
    }

    ffmpeg.stdout.on('data', (chunk) => {
      const data = leftover.length ? Buffer.concat([leftover, chunk]) : chunk;
      const whole = data.length - (data.length % 4);
      for (let offset = 0; offset < whole; offset += 4) push(data.readFloatLE(offset));
      leftover = data.subarray(whole);
    });

    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => {
      if (code !== 0) return reject(new Error(`ffmpeg failed for ${file}:\n${stderr}`));
      // Silence after the end, until every frame centred inside the mix is out.
      const realSamples = received - FFT_SIZE / 2;
      while (nextFrameAt - FFT_SIZE < realSamples) push(0);
      resolve(frames);
    });
  });
}

function encode(frames) {
  const all = Float32Array.from(frames.flatMap((values) => [...values])).sort();
  const top = all[Math.floor((all.length - 1) * TOP_PERCENTILE)] ?? 0;
  const floor = top - RANGE_DB;
  const out = Buffer.alloc(12 + frames.length * BANDS);
  out.write('SMSP', 0, 'ascii');
  out.writeUInt8(1, 4);
  out.writeUInt8(BANDS, 5);
  out.writeUInt8(FPS, 6);
  out.writeUInt32LE(frames.length, 8);
  frames.forEach((values, f) => {
    values.forEach((db, b) => {
      const level = Math.min(Math.max((db - floor) / RANGE_DB, 0), 1);
      out.writeUInt8(Math.round(level * 255), 12 + f * BANDS + b);
    });
  });
  return out;
}

function targetFor(audioFile) {
  return audioFile.replace(/\.[^./]+$/, '') + '.spectrum';
}

function realMixFiles() {
  const mixes = JSON.parse(readFileSync(join(root, 'src/data/mixes.json'), 'utf8'));
  return mixes
    .map((mix) => mix.audioUrl)
    .filter((url) => !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(url))
    .map((key) => join(root, 'public', 'mixes', key));
}

async function main() {
  if (spawnSync('which', ['ffmpeg'], { stdio: 'ignore' }).status !== 0) {
    fail('ffmpeg is needed (brew install ffmpeg).');
  }
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const named = args.filter((arg) => !arg.startsWith('--'));
  const files = named.length > 0 ? named : realMixFiles();

  for (const file of files) {
    if (!existsSync(file)) {
      console.warn(`missing, skipped: ${file}`);
      continue;
    }
    const target = targetFor(file);
    if (!force && existsSync(target) && statSync(target).mtimeMs >= statSync(file).mtimeMs) {
      console.log(`up to date: ${target}`);
      continue;
    }
    const started = Date.now();
    const frames = await analyse(file);
    const data = encode(frames);
    writeFileSync(target, data);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    console.log(
      `wrote ${target} (${frames.length} frames, ${(data.length / 1e6).toFixed(2)} MB, ${seconds}s)`,
    );
  }
}

main().catch((error) => fail(error.stack ?? String(error)));
