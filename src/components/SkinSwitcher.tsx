import { useId } from 'react';
import { preferences, SKINS, type Skin } from '../skins/preferences';
import { useSkin } from '../skins/usePreferences';

const NAMES: Record<Skin, string> = {
  winamp: 'Winamp',
  island: 'Island',
};

/**
 * Switch between the two skins, at the bottom of both. The music keeps playing: the audio
 * element lives outside the skins (PlayerProvider).
 */
export function SkinSwitcher({ look }: { look: Skin }) {
  const skin = useSkin();
  const labelId = useId();

  function choose(next: Skin) {
    if (next === skin) return;
    preferences.setSkin(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className={`skin-switcher is-${look}`} role="group" aria-labelledby={labelId}>
      <span id={labelId} className="skin-switcher__label">
        Skin
      </span>
      {SKINS.map((option) => (
        <button
          key={option}
          type="button"
          className={`skin-switcher__option is-${look}${option === skin ? ' is-active' : ''}`}
          aria-pressed={option === skin}
          onClick={() => choose(option)}
        >
          {NAMES[option]}
        </button>
      ))}
    </div>
  );
}
