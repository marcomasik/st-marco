import { Link } from 'react-router';
import { WinampWindow } from './WinampWindow';

/** Unknown address: an error dialog in the winamp style. */
export function WinampNotFound() {
  return (
    <WinampWindow title="ERROR" className="winamp-error">
      <title>Not found · St. Marco</title>
      <h1 className="winamp-error__title">File not found</h1>
      <p className="winamp-error__text">This address is not in the playlist.</p>
      <Link to="/" className="winamp-button is-wide">
        OK
      </Link>
    </WinampWindow>
  );
}
