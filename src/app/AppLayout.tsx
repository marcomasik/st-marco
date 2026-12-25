import { useLayoutEffect } from 'react';
import { ScrollRestoration } from 'react-router';
import { useSkin } from '../skins/usePreferences';
import { IslandLayout } from './IslandLayout';
import { WinampLayout } from './WinampLayout';

/**
 * Every page, in the chosen skin (src/skins/preferences.ts). Switching skins only swaps
 * what is drawn: the audio element lives in PlayerProvider, outside the router.
 */
export function AppLayout() {
  const skin = useSkin();

  // `is-winamp-skin` on <html> dims the photo into a desktop wallpaper (_winamp-desktop.scss).
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('is-winamp-skin', skin === 'winamp');
  }, [skin]);

  return (
    <>
      {skin === 'winamp' ? <WinampLayout /> : <IslandLayout />}
      <ScrollRestoration />
    </>
  );
}
