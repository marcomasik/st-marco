import { formatTime } from '../player/format';
import { useSeek } from '../player/useSeek';

/** Position slider of the island skin's boombox. Logic in useSeek. */
export function SeekBar() {
  const { value, duration, inputProps } = useSeek();

  return (
    <div className="seek-bar">
      <span className="seek-bar__time">{formatTime(value)}</span>
      <input className="seek-bar__input" {...inputProps} />
      <span className="seek-bar__time">{formatTime(duration)}</span>
    </div>
  );
}
