import type { ToolbarInput } from '../kernel/toolbar';

export interface Preset {
  /** `|` separates groups. What doesn't fit the width moves into the `+` menu. */
  toolbar: ToolbarInput;
  /** Tools that are only ever in the `+` menu. */
  moreMenu: string;
}

const HISTORY = 'undo redo';
const MEDIA = 'image video audio';
const RARE = 'callout divider characters emoji painter ltr rtl find source check spellcheck';

export const presets = {
  /** Comments and short messages. */
  minimal: {
    toolbar: 'bold italic underline | bulletList orderedList | link',
    moreMenu: '',
  },
  /** A description field. */
  basic: {
    toolbar: `${HISTORY} | block | bold italic underline strike | bulletList orderedList | link | clear`,
    moreMenu: '',
  },
  /** An article or a blog post. */
  blog: {
    toolbar: [
      HISTORY,
      'block fontFamily fontSize',
      'bold italic underline strike',
      'color highlight',
      'align lineHeight bulletList orderedList taskList outdent indent',
      `link ${MEDIA} table`,
      'quote code codeBlock clear',
      'case up down subscript superscript',
      'preview fullscreen',
    ].join(' | '),
    moreMenu: RARE,
  },
  /** A word processor: every text tool. */
  document: {
    toolbar: [
      HISTORY,
      'painter clear',
      'block fontFamily fontSize',
      'bold italic underline strike subscript superscript',
      'color highlight case',
      'align lineHeight bulletList orderedList taskList outdent indent',
      'link image table',
      'find fullscreen',
    ].join(' | '),
    moreMenu:
      'video audio quote code codeBlock callout divider characters emoji up down ltr rtl source check spellcheck preview',
  },
  /** Everything. */
  full: {
    toolbar: [
      HISTORY,
      'block fontFamily fontSize',
      'bold italic underline strike',
      'color highlight',
      'align lineHeight bulletList orderedList taskList outdent indent',
      `link ${MEDIA} table`,
      'quote code codeBlock clear',
      'case up down subscript superscript',
      'preview fullscreen',
    ].join(' | '),
    moreMenu: RARE,
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof presets;
