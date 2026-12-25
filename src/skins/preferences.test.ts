import { describe, expect, it } from 'vitest';
import type { StorageLike } from '../player/positionStorage';
import { createPreferences, WINAMP_KEY, SKIN_KEY } from './preferences';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const throwing: StorageLike = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

describe('preferences', () => {
  it('starts with the winamp skin and remembers a switch', () => {
    const storage = memoryStorage();
    const prefs = createPreferences(storage);
    expect(prefs.store.getState().skin).toBe('winamp');

    prefs.setSkin('island');
    expect(storage.data[SKIN_KEY]).toBe('island');
    expect(createPreferences(storage).store.getState().skin).toBe('island');
  });

  it('ignores unknown or broken saved values', () => {
    const storage = memoryStorage({
      [SKIN_KEY]: 'neon',
      [WINAMP_KEY]: '{"miniVis":"lasers","visOpen":"yes","visPreset":2,"showRemaining":true}',
    });
    const { skin, winamp } = createPreferences(storage).store.getState();
    expect(skin).toBe('winamp');
    expect(winamp).toEqual({
      miniVis: 'bars',
      visPreset: 2,
      visOpen: true,
      playlistOpen: true,
      showRemaining: true,
    });
    expect(
      createPreferences(memoryStorage({ [WINAMP_KEY]: '{' })).store.getState().winamp.miniVis,
    ).toBe('bars');
  });

  it('starts the visualizers switched off with reduced motion', () => {
    const { winamp } = createPreferences(memoryStorage(), { reducedMotion: true }).store.getState();
    expect(winamp.miniVis).toBe('off');
    expect(winamp.visOpen).toBe(false);
  });

  it('keeps working when storage is blocked', () => {
    const prefs = createPreferences(throwing);
    expect(prefs.store.getState().skin).toBe('winamp');
    prefs.setSkin('island');
    prefs.updateWinamp({ visOpen: false });
    expect(prefs.store.getState().skin).toBe('island');
    expect(prefs.store.getState().winamp.visOpen).toBe(false);
  });
});
