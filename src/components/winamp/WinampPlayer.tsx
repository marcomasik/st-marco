import type { ReactNode } from 'react';
import { formatClock, describeTime, formatDate, formatTime } from '../../player/format';
import { SKIP_SECONDS } from '../../player/playerController';
import { findCurrentTrackIndex } from '../../player/tracklist';
import { useCurrentMix, usePlayer, usePlayerState } from '../../player/usePlayer';
import { useSeek } from '../../player/useSeek';
import { preferences } from '../../skins/preferences';
import { useWinampPreference } from '../../skins/usePreferences';
import { MiniVisualizer } from './MiniVisualizer';
import { WinampDigits } from './WinampDigits';
import {
  WinampNextIcon,
  WinampPauseIcon,
  WinampPlayIcon,
  WinampPreviousIcon,
  WinampStopIcon,
} from './WinampIcons';
import { WinampMarquee } from './WinampMarquee';
import { WinampWindow } from './WinampWindow';

interface TransportButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

function TransportButton({
  label,
  onClick,
  disabled = false,
  pressed,
  className = '',
  children,
}: TransportButtonProps) {
  return (
    <button
      type="button"
      className={`winamp-button ${className}`}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** What the display scrolls: the current track when the mix has a tracklist, else the mix. */
function useMarqueeText(): string {
  const player = usePlayer();
  const mix = useCurrentMix();
  const trackIndex = usePlayerState((state) =>
    mix ? findCurrentTrackIndex(mix.tracklist, state.currentTime) : -1,
  );
  if (!mix) return 'ST. MARCO  ***  PICK A MIX AND PRESS PLAY';
  const number = player.mixes.indexOf(mix) + 1;
  const track = mix.tracklist?.[trackIndex];
  const now = track ? `${track.artist} - ${track.title}` : mix.title;
  return `${number}. ${now} (${formatTime(mix.durationSeconds)})`;
}

/**
 * The main window of the winamp skin: LCD display (clock, small visualizer, scrolling
 * title), position bar and the transport buttons. All audio logic lives in src/player.
 */
export function WinampPlayer() {
  const player = usePlayer();
  const mix = useCurrentMix();
  const isPlaying = usePlayerState((state) => state.isPlaying);
  const isBuffering = usePlayerState((state) => state.isBuffering);
  const error = usePlayerState((state) => state.error);
  const showRemaining = useWinampPreference('showRemaining');
  const playlistOpen = useWinampPreference('playlistOpen');
  const visOpen = useWinampPreference('visOpen');
  const { value, duration, inputProps } = useSeek();
  const marquee = useMarqueeText();

  const index = mix ? player.mixes.indexOf(mix) : -1;
  const hasPrevious = index > 0;
  const hasNext = index >= 0 && index < player.mixes.length - 1;
  const state = isPlaying ? 'playing' : value > 0 ? 'paused' : 'stopped';
  const shown = showRemaining ? Math.max(duration - value, 0) : value;
  const status = isPlaying && isBuffering ? 'BUFFERING' : state.toUpperCase();

  return (
    <WinampWindow title="ST. MARCO" className={`winamp-player is-${state}`}>
      <div className="winamp-player__display">
        <div className="winamp-player__left">
          <span className="winamp-player__state" aria-hidden="true">
            {isPlaying ? <WinampPlayIcon /> : value > 0 ? <WinampPauseIcon /> : <WinampStopIcon />}
          </span>
          <button
            type="button"
            className={`winamp-player__clock${state === 'paused' ? ' is-blinking' : ''}`}
            aria-label={`${showRemaining ? 'Remaining' : 'Elapsed'}: ${describeTime(shown)}. Show ${showRemaining ? 'elapsed' : 'remaining'} time`}
            onClick={() => preferences.updateWinamp({ showRemaining: !showRemaining })}
          >
            <WinampDigits text={formatClock(shown, showRemaining)} />
          </button>
          <MiniVisualizer />
        </div>
        <div className="winamp-player__right">
          <WinampMarquee text={marquee} />
          <p className="winamp-player__meta">
            <span className="winamp-player__field">
              {mix ? formatDate(mix.date).toUpperCase() : 'NO MIX'}
            </span>
            <span className="winamp-player__field">
              {index >= 0 ? `${index + 1}/${player.mixes.length}` : `-/${player.mixes.length}`}
            </span>
            <span className={`winamp-player__field is-status${isBuffering ? ' is-busy' : ''}`}>
              {status}
            </span>
          </p>
        </div>
      </div>

      <input className="winamp-seek" {...inputProps} />

      <div className="winamp-player__controls">
        <div className="winamp-player__transport">
          <TransportButton
            label="Previous mix"
            disabled={!hasPrevious}
            onClick={() => player.previous()}
          >
            <WinampPreviousIcon />
          </TransportButton>
          <TransportButton label="Play" onClick={() => player.play()}>
            <WinampPlayIcon />
          </TransportButton>
          <TransportButton label="Pause" disabled={!isPlaying} onClick={() => player.pause()}>
            <WinampPauseIcon />
          </TransportButton>
          <TransportButton
            label="Stop"
            disabled={!mix}
            onClick={() => {
              player.pause();
              player.seek(0);
            }}
          >
            <WinampStopIcon />
          </TransportButton>
          <TransportButton label="Next mix" disabled={!hasNext} onClick={() => player.next()}>
            <WinampNextIcon />
          </TransportButton>
        </div>
        <div className="winamp-player__extras">
          <TransportButton
            label={`Back ${SKIP_SECONDS} seconds`}
            className="is-text"
            disabled={!mix}
            onClick={() => player.skip(-SKIP_SECONDS)}
          >
            -{SKIP_SECONDS}
          </TransportButton>
          <TransportButton
            label={`Forward ${SKIP_SECONDS} seconds`}
            className="is-text"
            disabled={!mix}
            onClick={() => player.skip(SKIP_SECONDS)}
          >
            +{SKIP_SECONDS}
          </TransportButton>
          <TransportButton
            label="Playlist window"
            className="is-text is-toggle"
            pressed={playlistOpen}
            onClick={() => preferences.updateWinamp({ playlistOpen: !playlistOpen })}
          >
            PL
          </TransportButton>
          <TransportButton
            label="Visualizer window"
            className="is-text is-toggle"
            pressed={visOpen}
            onClick={() => preferences.updateWinamp({ visOpen: !visOpen })}
          >
            VIS
          </TransportButton>
        </div>
      </div>

      {error && (
        <p className="winamp-player__error" role="alert">
          {error}
        </p>
      )}
    </WinampWindow>
  );
}
