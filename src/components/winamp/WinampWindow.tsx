import { useId, type ReactNode, type Ref } from 'react';

interface WinampWindowProps {
  title: string;
  className?: string;
  /** Buttons at the right end of the title bar (WinampTitleButton). */
  actions?: ReactNode;
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** A window of the winamp skin: bevelled frame, striped title bar, content below. */
export function WinampWindow({ title, className = '', actions, children, ref }: WinampWindowProps) {
  const titleId = useId();
  return (
    <section className={`winamp-window ${className}`} aria-labelledby={titleId} ref={ref}>
      <header className="winamp-window__bar">
        <span className="winamp-window__stripes" aria-hidden="true" />
        <h2 id={titleId} className="winamp-window__title">
          {title}
        </h2>
        <span className="winamp-window__stripes" aria-hidden="true" />
        {actions && <div className="winamp-window__actions">{actions}</div>}
      </header>
      <div className="winamp-window__body">{children}</div>
    </section>
  );
}

interface WinampTitleButtonProps {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}

/** Small square button in a title bar. The visible box is small, the tap area is 44px. */
export function WinampTitleButton({ label, onClick, pressed, children }: WinampTitleButtonProps) {
  return (
    <button
      type="button"
      className="winamp-window__button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <span className="winamp-window__button-face">{children}</span>
    </button>
  );
}
