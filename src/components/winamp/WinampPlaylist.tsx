import { Link } from 'react-router';
import { formatTime } from '../../player/format';
import { usePlayer, usePlayerState } from '../../player/usePlayer';
import { preferences } from '../../skins/preferences';
import { WinampCloseIcon, WinampPauseIcon, WinampPlayIcon } from './WinampIcons';
import { WinampTitleButton, WinampWindow } from './WinampWindow';

/**
 * The playlist window: every mix, newest first (the next/previous order). The button plays,
 * the row opens the mix info. The current mix is lit, the one shown in the info is selected.
 */
export function WinampPlaylist({ selectedId }: { selectedId?: string }) {
  const player = usePlayer();
  const currentId = usePlayerState((state) => state.mixId);
  const isPlaying = usePlayerState((state) => state.isPlaying);
  const total = player.mixes.reduce((sum, mix) => sum + mix.durationSeconds, 0);

  return (
    <WinampWindow
      title="PLAYLIST"
      className="winamp-playlist"
      actions={
        <WinampTitleButton
          label="Close playlist"
          onClick={() => preferences.updateWinamp({ playlistOpen: false })}
        >
          <WinampCloseIcon />
        </WinampTitleButton>
      }
    >
      <ol className="winamp-playlist__items" role="list">
        {player.mixes.map((mix, index) => {
          const isCurrent = mix.id === currentId;
          const playing = isCurrent && isPlaying;
          const classes = [
            'winamp-playlist__item',
            isCurrent ? 'is-current' : '',
            mix.id === selectedId ? 'is-selected' : '',
          ].join(' ');
          return (
            <li key={mix.id} className={classes}>
              <button
                type="button"
                className="winamp-playlist__play"
                aria-label={`${playing ? 'Pause' : 'Play'} ${mix.title}`}
                onClick={() => player.toggle(mix.id)}
              >
                {playing ? <WinampPauseIcon /> : <WinampPlayIcon />}
              </button>
              <Link
                to={`/mix/${mix.slug}`}
                className="winamp-playlist__link"
                aria-current={mix.id === selectedId ? 'page' : undefined}
              >
                <span className="winamp-playlist__number">{index + 1}.</span>
                <span className="winamp-playlist__title">{mix.title}</span>
                <span className="winamp-playlist__length">{formatTime(mix.durationSeconds)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="winamp-playlist__footer">
        <span>
          {player.mixes.length} {player.mixes.length === 1 ? 'MIX' : 'MIXES'}
        </span>
        <span>{formatTime(total)}</span>
      </p>
    </WinampWindow>
  );
}
