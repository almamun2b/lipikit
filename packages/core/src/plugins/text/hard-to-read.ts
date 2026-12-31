import { contrast, isCustomColor } from '../../content';

export interface ThemeBackgrounds {
  dark: string;
  light: string;
}

/**
 * No single colour reaches the 4.5 of WCAG AA on both a dark and a light page: the best one
 * gets about 4.3. So this asks for 4, which can be met.
 */
const READABLE_IN_BOTH = 4;

/** The themes a custom text colour is hard to read in. */
export function hardToRead(
  color: string,
  backgrounds: ThemeBackgrounds,
): (keyof ThemeBackgrounds)[] {
  if (!isCustomColor(color)) return [];
  // 0 is a background we can't read, about which nothing can be said.
  return (['dark', 'light'] as const).filter(
    (theme) => (contrast(color, backgrounds[theme]) || READABLE_IN_BOTH) < READABLE_IN_BOTH,
  );
}
