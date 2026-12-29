/** The size an author gave a picture, video or player, in CSS pixels. */
export const MEDIA_MIN = 20;
export const MEDIA_MAX = 4000;
/** A narrower audio player hides its own controls. */
export const AUDIO_MIN = 160;

/** Whole pixels inside the range, from an attribute or a field; null for anything else. */
export function mediaPixels(value: unknown): number | null {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d{1,4}$/.test(value.trim())
        ? Number(value)
        : NaN;
  return Number.isInteger(number) && number >= MEDIA_MIN && number <= MEDIA_MAX ? number : null;
}

/**
 * The attributes that hold a size; none unless both sides are valid. The style is what makes it
 * shrink in proportion on a narrow screen: `max-width: 100%` narrows the box and
 * `aspect-ratio` brings the height along.
 */
export function mediaSizeAttrs(width: unknown, height: unknown): Record<string, string> {
  const w = mediaPixels(width);
  const h = mediaPixels(height);
  if (w === null || h === null) return {};
  return {
    width: String(w),
    height: String(h),
    style: `width: ${w}px; aspect-ratio: ${w} / ${h}`,
  };
}

/** The width of an audio player, which has no attribute for it: read from its style. */
export function audioWidth(style: unknown): number | null {
  const text = typeof style === 'string' ? style : '';
  const width = mediaPixels(/^\s*width:\s*(\d{3,4})px;?\s*$/.exec(text)?.[1]);
  return width !== null && width >= AUDIO_MIN ? width : null;
}

export function audioWidthAttrs(width: unknown): Record<string, string> {
  const w = mediaPixels(width);
  return w === null || w < AUDIO_MIN ? {} : { style: `width: ${w}px` };
}

/** The side media stands on; null for the middle, which is where it is by itself. */
export const mediaAlign = (value: unknown) =>
  value === 'left' || value === 'right' ? value : null;

/** The other side of a box that keeps `ratio` (width / height). */
export function sideFor(side: 'width' | 'height', value: number, ratio: number) {
  const other = side === 'width' ? value / ratio : value * ratio;
  return Math.min(MEDIA_MAX, Math.max(MEDIA_MIN, Math.round(other)));
}
