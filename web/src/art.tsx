import { ReactNode, useId } from 'react';
import { logoPath } from './Logo';
import { Texts } from './texts';

// The shop's gold box, seen from above, on the home and order pages. Colors come from site.css
export type CakeColor = keyof Texts['order']['colors'];

// Baking paper printed with the shop's logo
function Paper({ children }: { children: ReactNode }) {
  const id = useId();
  return (
    <>
      <pattern id={id} width="170" height="116" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
        <path className="print" d={logoPath} transform="translate(2 0) scale(0.1)" />
        <path className="print" d={logoPath} transform="translate(-83 58) scale(0.1)" />
        <path className="print" d={logoPath} transform="translate(87 58) scale(0.1)" />
      </pattern>
      <path className="box-lid" d="M52 -128 H548 L588 6 H12 Z" />
      <path className="box-name" d={logoPath} transform="translate(165 -128) scale(0.23)" />
      <rect className="box" width="600" height="600" rx="10" />
      <rect className="box-inside" x="20" y="20" width="560" height="560" rx="4" />
      <rect className="paper" x="32" y="32" width="536" height="536" />
      <rect fill={`url(#${id})`} x="32" y="32" width="536" height="536" />
      {children}
    </>
  );
}

// Long names go on two lines, split at the space nearest to the middle
export function nameLines(name: string) {
  const text = name.trim();
  const spaces = [...text.matchAll(/\s+/g)].map((space) => space.index);
  if (text.length <= 10 || !spaces.length) return [text];
  const at = spaces.reduce((best, i) => (Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2) ? i : best));
  return [text.slice(0, at).trim(), text.slice(at).trim()];
}

// Places on a circle around the middle of the box
const around = (count: number, radius: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count;
    return { x: 300 + radius * Math.cos(angle), y: 300 + radius * Math.sin(angle), turn: (i * 360) / count };
  });

type CakeProps = { name: string; color?: CakeColor; label: string };

// The cake seen from above, with the name written on it
function Cake({ name }: { name: string }) {
  const lines = nameLines(name);
  const longest = Math.max(...lines.map((line) => line.length), 1);
  const size = Math.min(lines.length > 1 ? 74 : 104, 500 / longest);
  const first = 300 + size * 0.32 - ((lines.length - 1) * size * 1.1) / 2;
  return (
    <>
      <circle className="shade" cx="308" cy="312" r="240" />
      <circle className="board" cx="300" cy="300" r="240" />
      <circle className="cake" cx="300" cy="300" r="222" />
      {around(30, 200).map(({ x, y, turn }) => (
        <g key={turn} transform={`translate(${x} ${y}) rotate(${turn + 70})`}>
          <ellipse className="cream" rx="27" ry="19" />
          <path className="cream-line" d="M-17 6 Q-2 -14 19 -4 M-9 12 Q4 -4 21 5" />
        </g>
      ))}
      {around(10, 163).map(({ x, y, turn }) => (
        <circle className="pearl" key={turn} cx={x} cy={y} r="5" />
      ))}
      {lines.map((line, i) => (
        <text key={i} className="piped" fontSize={size} x="300" y={first + i * size * 1.1} textAnchor="middle">
          {line}
        </text>
      ))}
    </>
  );
}

// An open box with a cake in it, and the name written on the cake
export function CakeBox({ name, color = 'raspberry', label }: CakeProps) {
  return (
    <svg className={`cake-box cake-${color}`} viewBox="0 -130 600 734" role="img" aria-label={label}>
      <Paper>
        <Cake name={name} />
      </Paper>
    </svg>
  );
}

// The open box with nothing in it, for empty pages
export function EmptyBox() {
  return (
    <svg className="cake-box empty-box" viewBox="0 -130 600 734" aria-hidden="true">
      <Paper>{null}</Paper>
    </svg>
  );
}

// The same cake without the box
export function CakeTop({ name, color = 'cocoa', label }: CakeProps) {
  return (
    <svg className={`cake-box cake-${color}`} viewBox="50 50 510 512" role="img" aria-label={label}>
      <Cake name={name} />
    </svg>
  );
}

// White paper printed with the logo, as a background
export function PaperPrint({ className }: { className: string }) {
  const id = useId();
  return (
    <svg className={className} aria-hidden="true">
      <pattern id={id} width="170" height="116" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
        <path className="print" d={logoPath} transform="translate(2 0) scale(0.1)" />
        <path className="print" d={logoPath} transform="translate(-83 58) scale(0.1)" />
        <path className="print" d={logoPath} transform="translate(87 58) scale(0.1)" />
      </pattern>
      <rect fill={`url(#${id})`} width="100%" height="100%" />
    </svg>
  );
}

const loop = 'M100 62 C74 22 26 2 11 26 C-2 50 8 84 32 88 C60 92 84 78 100 62Z';
const fold = 'M100 62 C78 44 46 32 34 44 C26 56 38 70 56 71 C76 72 90 67 100 62Z';
const tail = 'M96 62 C86 92 74 116 54 138 L73 136 L82 150 C98 126 106 96 108 66Z';

// A bow of gold satin
export function Bow({ className }: { className: string }) {
  const id = useId();
  const half = (
    <>
      <path d={tail} fill={`url(#${id}t)`} />
      <path d={loop} fill={`url(#${id}l)`} />
      <path d={fold} fill="#6d4e00" />
    </>
  );
  return (
    <svg className={`block h-auto ${className}`} viewBox="0 0 200 152" aria-hidden="true">
      <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#a87c10" />
        <stop offset="0.4" stopColor="#e6c364" />
        <stop offset="1" stopColor="#8a6200" />
      </linearGradient>
      <linearGradient id={`${id}t`} x1="0" y1="1" x2="0.5" y2="0">
        <stop offset="0" stopColor="#d4aa3f" />
        <stop offset="1" stopColor="#7d5900" />
      </linearGradient>
      {half}
      <g transform="matrix(-1 0 0 1 200 0)">{half}</g>
      <rect x="85" y="46" width="30" height="33" rx="9" fill={`url(#${id}l)`} />
    </svg>
  );
}

export function Arrow() {
  return (
    <span className="relay" aria-hidden="true">
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 20 14">
          <path d="M1 7h16M12 2l5 5-5 5" />
        </svg>
      ))}
    </span>
  );
}
