import { Link, useMatch } from 'react-router';
import { WinampMixInfo } from '../components/winamp/WinampMixInfo';
import { WinampNotFound } from '../components/winamp/WinampNotFound';
import { WinampPlayer } from '../components/winamp/WinampPlayer';
import { WinampPlaylist } from '../components/winamp/WinampPlaylist';
import { WinampVisWindow } from '../components/winamp/WinampVisWindow';
import { SkinSwitcher } from '../components/SkinSwitcher';
import { Wordmark } from '../components/Wordmark';
import { getMixBySlug } from '../data/mixes';
import { useWinampPreference } from '../skins/usePreferences';
import { useMediaQuery } from '../skins/useMediaQuery';

/** Same width as $winamp-wide in base/_breakpoints.scss: windows in two columns from here. */
const TWO_COLUMNS = '(min-width: 1060px)';

/**
 * The winamp skin: a 90s media player on the island photo as desktop wallpaper. The windows
 * stand in for the pages, so this layout reads the route itself instead of using <Outlet />.
 */
export function WinampLayout() {
  const isList = useMatch('/') !== null;
  const detail = useMatch('/mix/:slug');
  const mix = getMixBySlug(detail?.params.slug);
  const isNotFound = !isList && !mix;
  const playlistOpen = useWinampPreference('playlistOpen');
  const visOpen = useWinampPreference('visOpen');
  const twoColumns = useMediaQuery(TWO_COLUMNS);

  const player = <WinampPlayer />;
  const vis = visOpen ? <WinampVisWindow /> : null;
  const info = mix ? (
    <WinampMixInfo key={mix.id} mix={mix} />
  ) : isNotFound ? (
    <WinampNotFound />
  ) : null;
  const playlist = playlistOpen ? <WinampPlaylist selectedId={mix?.id} /> : null;

  return (
    <div className="winamp">
      {isList && <title>St. Marco</title>}
      <header className="winamp__header">
        <Link to="/" className="winamp__home" aria-label="St. Marco, all mixes">
          <Wordmark />
        </Link>
      </header>
      <main className="winamp__desk">
        {isList && <h1 className="visually-hidden">St. Marco: mixes</h1>}
        {twoColumns ? (
          <>
            <div className="winamp__column">
              {player}
              {playlist}
            </div>
            <div className="winamp__column is-side">
              {info}
              {vis}
            </div>
          </>
        ) : (
          <div className="winamp__column">
            {player}
            {vis}
            {info}
            {playlist}
          </div>
        )}
      </main>
      <footer className="winamp__taskbar">
        <SkinSwitcher look="winamp" />
      </footer>
    </div>
  );
}
