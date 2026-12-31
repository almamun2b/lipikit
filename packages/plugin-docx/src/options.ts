import type { PageSetup } from '@lipikit/plugin-pages/layout';

import type { FetchImage } from './image';

export interface DocxOptions extends PageSetup {
  /** The title in the file's properties. */
  title?: string;
  /** The direction of the text where a block has none of its own. */
  dir?: 'ltr' | 'rtl';
  /** Hex colours for the site's named colours, such as `{ 'ink-red': '#c00000' }`. */
  colors?: Record<string, string>;
  /** Gets a picture's bytes; by default `fetch`, which the picture's site must allow. */
  fetchImage?: FetchImage;
}
