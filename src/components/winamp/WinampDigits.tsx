// Seven-segment LCD digits for the player clock. Unlit segments show faintly, like a real LCD.

const SEGMENTS = {
  a: 'M2 1 H10 L9 2.6 H3 Z',
  b: 'M10.4 1.4 V8.4 L9 9 L8.6 3 Z',
  c: 'M10.4 9.6 V16.6 L8.6 15 L9 10 Z',
  d: 'M2 17 H10 L9 15.4 H3 Z',
  e: 'M1.6 9.6 V16.6 L3.4 15 L3 10 Z',
  f: 'M1.6 1.4 V8.4 L3 9 L3.4 3 Z',
  g: 'M2.4 9 L3.4 8.2 H8.6 L9.6 9 L8.6 9.8 H3.4 Z',
} as const;

type Segment = keyof typeof SEGMENTS;
const ALL = Object.keys(SEGMENTS) as Segment[];

const LIT: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
  ' ': '',
};

const DIGIT_WIDTH = 12;
const COLON_WIDTH = 5;
const HEIGHT = 18;

/** Draws text made of digits, "-", " " and ":" (e.g. "-12:05"). Decorative: give the
 * surrounding element the readable label. */
export function WinampDigits({ text }: { text: string }) {
  let x = 0;
  const parts = [...text].map((char, index) => {
    if (char === ':') {
      const part = (
        <g key={index} transform={`translate(${x} 0)`}>
          <rect className="winamp-digits__on" x={1.5} y={5} width={2} height={2} />
          <rect className="winamp-digits__on" x={1.5} y={12} width={2} height={2} />
        </g>
      );
      x += COLON_WIDTH;
      return part;
    }
    const lit = LIT[char] ?? '';
    // Only digits show their unlit segments; a sign slot stays dark.
    const isDigit = char >= '0' && char <= '9';
    const part = (
      <g key={index} transform={`translate(${x} 0)`}>
        {ALL.filter((segment) => isDigit || lit.includes(segment)).map((segment) => (
          <path
            key={segment}
            className={lit.includes(segment) ? 'winamp-digits__on' : 'winamp-digits__off'}
            d={SEGMENTS[segment]}
          />
        ))}
      </g>
    );
    x += DIGIT_WIDTH;
    return part;
  });

  return (
    <svg
      className="winamp-digits"
      viewBox={`0 0 ${x} ${HEIGHT}`}
      style={{ aspectRatio: `${x} / ${HEIGHT}` }}
      aria-hidden="true"
      focusable="false"
    >
      {parts}
    </svg>
  );
}
