import { useSyncExternalStore } from 'react';
import { preferences, type WinampPreferences, type Skin } from './preferences';

export function useSkin(): Skin {
  return useSyncExternalStore(preferences.store.subscribe, () => preferences.store.getState().skin);
}

export function useWinampPreference<K extends keyof WinampPreferences>(
  key: K,
): WinampPreferences[K] {
  return useSyncExternalStore(
    preferences.store.subscribe,
    () => preferences.store.getState().winamp[key],
  );
}
