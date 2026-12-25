import { useNavigate } from 'react-router';
import type { Mix } from '../../data/types';
import { formatDate, formatTime } from '../../player/format';
import { findCurrentTrackIndex } from '../../player/tracklist';
import { usePlayer, usePlayerState } from '../../player/usePlayer';
import { WinampCloseIcon, WinampPauseIcon, WinampPlayIcon } from './WinampIcons';
import { WinampTitleButton, WinampWindow } from './WinampWindow';

/** Round St. Marco avatar (scripts/make-images.mjs), for mixes without a cover. */
const AVATAR = '/icons/artwork-256.png';

function WinampTracklist({ mix }: { mix: Mix }) {
  const player = usePlayer();
  const tracks = mix.tracklist ?? [];
  const currentIndex = usePlayerState((state) =>
    state.mixId === mix.id ? findCurrentTrackIndex(tracks, state.currentTime) : -1,
  );

  return (
    <section className="winamp-tracks" aria-labelledby="winamp-tracks-title">
      <h2 id="winamp-tracks-title" className="winamp-tracks__heading">
        Tracklist
      </h2>
      <ol className="winamp-tracks__items" role="list">
        {tracks.map((track, index) => {
          const isCurrent = index === currentIndex;
          return (
            <li
              key={track.time}
              className={`winamp-tracks__item${isCurrent ? ' is-current' : ''}`}
              aria-current={isCurrent ? 'true' : undefined}
            >
              <button
                type="button"
                className="winamp-tracks__button"
                aria-label={`Play from ${formatTime(track.time)}: ${track.artist}, ${track.title}`}
                onClick={() => player.playMix(mix.id, { startAt: track.time })}
              >
                <span className="winamp-tracks__time">{formatTime(track.time)}</span>
                <span className="winamp-tracks__name">
                  {track.artist} - {track.title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The info window for /mix/:slug: cover, date, play button, description and tracklist. */
export function WinampMixInfo({ mix }: { mix: Mix }) {
  const player = usePlayer();
  const navigate = useNavigate();
  const isPlaying = usePlayerState((state) => state.isPlaying && state.mixId === mix.id);

  return (
    <WinampWindow
      title="MIX INFO"
      className="winamp-info"
      actions={
        <WinampTitleButton label="Close mix info" onClick={() => void navigate('/')}>
          <WinampCloseIcon />
        </WinampTitleButton>
      }
    >
      <title>{`${mix.title} · St. Marco`}</title>
      <div className="winamp-info__head">
        <img
          className="winamp-info__cover"
          src={mix.cover ?? AVATAR}
          alt=""
          width={256}
          height={256}
          decoding="async"
        />
        <div className="winamp-info__intro">
          <h1 className="winamp-info__title">{mix.title}</h1>
          <p className="winamp-info__meta">
            <time dateTime={mix.date}>{formatDate(mix.date)}</time>
            <span aria-hidden="true"> · </span>
            <span>{formatTime(mix.durationSeconds)}</span>
          </p>
          <button
            type="button"
            className="winamp-button is-wide"
            aria-pressed={isPlaying}
            onClick={() => player.toggle(mix.id)}
          >
            {isPlaying ? <WinampPauseIcon /> : <WinampPlayIcon />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>
      {mix.description && <p className="winamp-info__description">{mix.description}</p>}
      {mix.tracklist && mix.tracklist.length > 0 && <WinampTracklist mix={mix} />}
    </WinampWindow>
  );
}
