import type { ReactNode } from 'react';

// Pixel icons for the winamp skin, drawn on a 16 x 16 grid in currentColor.

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="winamp-icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      {children}
    </svg>
  );
}

export function WinampPreviousIcon() {
  return (
    <Icon>
      <rect x={2} y={3} width={2} height={10} />
      <path d="M14 3 L5 8 L14 13 Z" />
    </Icon>
  );
}

export function WinampNextIcon() {
  return (
    <Icon>
      <path d="M2 3 L11 8 L2 13 Z" />
      <rect x={12} y={3} width={2} height={10} />
    </Icon>
  );
}

export function WinampPlayIcon() {
  return (
    <Icon>
      <path d="M4 2 L14 8 L4 14 Z" />
    </Icon>
  );
}

export function WinampPauseIcon() {
  return (
    <Icon>
      <rect x={3} y={3} width={3} height={10} />
      <rect x={10} y={3} width={3} height={10} />
    </Icon>
  );
}

export function WinampStopIcon() {
  return (
    <Icon>
      <rect x={3} y={3} width={10} height={10} />
    </Icon>
  );
}

export function WinampCloseIcon() {
  return (
    <Icon>
      <path d="M3 4 L4 3 L8 7 L12 3 L13 4 L9 8 L13 12 L12 13 L8 9 L4 13 L3 12 L7 8 Z" />
    </Icon>
  );
}

export function WinampMaximizeIcon() {
  return (
    <Icon>
      <path d="M2 2 H14 V14 H2 Z M4 6 V12 H12 V6 Z" fillRule="evenodd" />
    </Icon>
  );
}

export function WinampNextPresetIcon() {
  return (
    <Icon>
      <path d="M2 4 L8 8 L2 12 Z M8 4 L14 8 L8 12 Z" />
    </Icon>
  );
}
