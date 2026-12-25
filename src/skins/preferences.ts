import { createStore, type Store } from '../player/playerStore';
import { getBrowserStorage, type StorageLike } from '../player/positionStorage';

/**
 * The site has two skins: "winamp" (a 90s desktop media player, the default) and "island"
 * (the photo with the hanging panel). The music keeps playing when the skin changes.
 */
export type Skin = 'winamp' | 'island';
export const SKINS: readonly Skin[] = ['winamp', 'island'];
export const DEFAULT_SKIN: Skin = 'winamp';
export const SKIN_KEY = 'stmarco:skin:v1';
export const WINAMP_KEY = 'stmarco:winamp:v1';

/** Styles of the small visualizer in the player window. A tap moves to the next one. */
export const MINI_VIS_MODES = ['bars', 'scope', 'off'] as const;
export type MiniVisMode = (typeof MINI_VIS_MODES)[number];

export interface WinampPreferences {
  miniVis: MiniVisMode;
  /** Index into the big visualizer's presets. */
  visPreset: number;
  visOpen: boolean;
  playlistOpen: boolean;
  /** The player clock counts down instead of up. */
  showRemaining: boolean;
}

export interface Preferences {
  skin: Skin;
  winamp: WinampPreferences;
}

export interface PreferencesStore {
  readonly store: Store<Preferences>;
  setSkin(skin: Skin): void;
  updateWinamp(patch: Partial<WinampPreferences>): void;
}

/** With reduced motion, the visualizers start switched off (a tap still turns them on). */
export function defaultWinampPreferences(reducedMotion: boolean): WinampPreferences {
  return {
    miniVis: reducedMotion ? 'off' : 'bars',
    visPreset: 0,
    visOpen: !reducedMotion,
    playlistOpen: true,
    showRemaining: false,
  };
}

function readSkin(storage: StorageLike | null): Skin {
  try {
    const value = storage?.getItem(SKIN_KEY);
    return SKINS.find((skin) => skin === value) ?? DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

function readWinamp(storage: StorageLike | null, defaults: WinampPreferences): WinampPreferences {
  try {
    const raw = storage?.getItem(WINAMP_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw) as Partial<Record<keyof WinampPreferences, unknown>>;
    const flag = (value: unknown, fallback: boolean) =>
      typeof value === 'boolean' ? value : fallback;
    return {
      miniVis: MINI_VIS_MODES.find((mode) => mode === saved.miniVis) ?? defaults.miniVis,
      visPreset:
        typeof saved.visPreset === 'number' && Number.isInteger(saved.visPreset)
          ? Math.max(saved.visPreset, 0)
          : defaults.visPreset,
      visOpen: flag(saved.visOpen, defaults.visOpen),
      playlistOpen: flag(saved.playlistOpen, defaults.playlistOpen),
      showRemaining: flag(saved.showRemaining, defaults.showRemaining),
    };
  } catch {
    return defaults;
  }
}

export function createPreferences(
  storage: StorageLike | null,
  { reducedMotion = false } = {},
): PreferencesStore {
  const store = createStore<Preferences>({
    skin: readSkin(storage),
    winamp: readWinamp(storage, defaultWinampPreferences(reducedMotion)),
  });

  function write(key: string, value: string) {
    try {
      storage?.setItem(key, value);
    } catch {
      // Storage full or blocked: the choice still applies until the page is closed.
    }
  }

  return {
    store,
    setSkin(skin) {
      store.setState({ skin });
      write(SKIN_KEY, skin);
    },
    updateWinamp(patch) {
      const winamp = { ...store.getState().winamp, ...patch };
      store.setState({ winamp });
      write(WINAMP_KEY, JSON.stringify(winamp));
    },
  };
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** The app's preferences, kept in localStorage. */
export const preferences: PreferencesStore = createPreferences(getBrowserStorage(), {
  reducedMotion: typeof window !== 'undefined' && prefersReducedMotion(),
});
