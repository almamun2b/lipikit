import { parseRgb } from './contrast';

/** `h` in 0–360, `s` and `v` in 0–1: what a colour picker's area and hue slider show. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

export const COLOR_FORMATS = ['hex', 'rgb', 'hsl'] as const;
export type ColorFormat = (typeof COLOR_FORMATS)[number];

type Rgb = [number, number, number];

const byte = (n: number) => Math.round(Math.min(255, Math.max(0, n)));
const toHex = (rgb: Rgb) =>
  `#${rgb.map((part) => byte(part).toString(16).padStart(2, '0')).join('')}`;

function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return byte(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return [channel(5), channel(3), channel(1)];
}

function rgbToHsv([r, g, b]: Rgb): Hsv {
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  const sector =
    span === 0
      ? 0
      : max === r
        ? ((g - b) / span + 6) % 6
        : max === g
          ? (b - r) / span + 2
          : (r - g) / span + 4;
  return { h: sector * 60, s: max === 0 ? 0 : span / max, v: max / 255 };
}

export const hsvToHex = (color: Hsv) => toHex(hsvToRgb(color));
export const hexToHsv = (hex: string): Hsv => rgbToHsv(parseRgb(hex) ?? [0, 0, 0]);

const HSL = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?\s*\)$/i;

/** Reads `#rgb`, `#rrggbb` (with or without `#`), `rgb()` and `hsl()` into `#rrggbb`. */
export function parseColor(text: string): string | null {
  const value = text.trim();
  const bare = /^(?:[\da-f]{3}|[\da-f]{6})$/i.test(value) ? `#${value}` : value;
  const rgb = parseRgb(bare);
  if (rgb) return toHex(rgb);
  const hsl = HSL.exec(value);
  if (!hsl) return null;
  const [h, s, l] = [Number(hsl[1]) % 360, Number(hsl[2]) / 100, Number(hsl[3]) / 100];
  if (s > 1 || l > 1) return null;
  const v = l + s * Math.min(l, 1 - l);
  return hsvToHex({ h, s: v === 0 ? 0 : 2 * (1 - l / v), v });
}

/** A `#rrggbb` colour the way the format writes it. */
export function formatColor(hex: string, format: ColorFormat): string {
  if (format === 'hex') return hex.toLowerCase();
  const rgb = parseRgb(hex) ?? [0, 0, 0];
  if (format === 'rgb') return `rgb(${rgb.join(' ')})`;
  const { h, s, v } = rgbToHsv(rgb);
  const l = v * (1 - s / 2);
  const span = Math.min(l, 1 - l);
  const percent = (n: number) => `${Math.round(n * 100)}%`;
  return `hsl(${Math.round(h) % 360} ${percent(span === 0 ? 0 : (v - l) / span)} ${percent(l)})`;
}
