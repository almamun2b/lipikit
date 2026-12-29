type Rgb = [number, number, number];

/** `#rgb`, `#rrggbb` or `rgb(r, g, b)`; null for anything else (variables, names). */
export function parseRgb(color: string): Rgb | null {
  const text = color.trim();
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(text);
  if (short) return short.slice(1).map((c) => parseInt(c + c, 16)) as Rgb;
  const long = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(text);
  if (long) return long.slice(1).map((c) => parseInt(c, 16)) as Rgb;
  const rgb = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(text);
  return rgb ? (rgb.slice(1).map((c) => Math.min(255, Number(c))) as Rgb) : null;
}

function luminance([r, g, b]: Rgb) {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast of two colours, 1 to 21; 0 when either can't be read. */
export function contrast(a: string, b: string): number {
  const first = parseRgb(a);
  const second = parseRgb(b);
  if (!first || !second) return 0;
  const [hi, lo] = [luminance(first), luminance(second)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better on `background`. */
export const textOn = (background: string): '#000000' | '#ffffff' =>
  contrast('#000000', background) >= contrast('#ffffff', background) ? '#000000' : '#ffffff';
