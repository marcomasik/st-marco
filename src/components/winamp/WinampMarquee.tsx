import type { CSSProperties } from 'react';

/**
 * Scrolling song title of the player display. The text runs twice in a row, so the loop
 * has no jump; with reduced motion it stands still and is cut off with an ellipsis.
 */
export function WinampMarquee({ text }: { text: string }) {
  const looped = `${text}  ***  `;
  return (
    <p className="winamp-marquee">
      <span className="visually-hidden">{text}</span>
      <span
        className="winamp-marquee__track"
        aria-hidden="true"
        style={{ '--marquee-chars': looped.length } as CSSProperties}
      >
        <span className="winamp-marquee__text">{looped}</span>
        <span className="winamp-marquee__text is-copy">{looped}</span>
      </span>
    </p>
  );
}
