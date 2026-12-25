import { useEffect, useState } from 'react';
import type { Mix } from '../data/types';
import { parseSpectrum, spectrumUrlFor, type Spectrum } from './spectrum';

/** One download per file per visit, shared by every visualizer on the page. */
const cache = new Map<string, Promise<Spectrum | null>>();

function load(url: string): Promise<Spectrum | null> {
  let request = cache.get(url);
  if (!request) {
    request = fetch(url)
      .then(async (response) => (response.ok ? parseSpectrum(await response.arrayBuffer()) : null))
      .catch(() => {
        // Not a spectrum file or a dropped connection: no visualizer, try again next time.
        cache.delete(url);
        return null;
      });
    cache.set(url, request);
  }
  return request;
}

export type SpectrumStatus = 'off' | 'loading' | 'ready' | 'missing';

/**
 * The precomputed spectrum of the mix (scripts/make-spectrum.mjs). Nothing is downloaded
 * while `enabled` is false. "missing": there is no spectrum file for this mix.
 */
export function useSpectrum(
  mix: Mix | undefined,
  enabled: boolean,
): { spectrum: Spectrum | null; status: SpectrumStatus } {
  const url = mix && enabled ? spectrumUrlFor(mix.audioUrl) : null;
  const [loaded, setLoaded] = useState<{ url: string; spectrum: Spectrum | null } | null>(null);

  useEffect(() => {
    if (!url) return;
    let current = true;
    void load(url).then((spectrum) => {
      if (current) setLoaded({ url, spectrum });
    });
    return () => {
      current = false;
    };
  }, [url]);

  if (!url) return { spectrum: null, status: 'off' };
  if (!loaded || loaded.url !== url) return { spectrum: null, status: 'loading' };
  return loaded.spectrum
    ? { spectrum: loaded.spectrum, status: 'ready' }
    : { spectrum: null, status: 'missing' };
}
