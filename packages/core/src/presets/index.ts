import type { ToolbarInput } from '../kernel/toolbar';

export interface Preset {
  /** `|` separates groups. What doesn't fit the width moves into the `+` menu. */
  toolbar: ToolbarInput;
  /** Tools that are only ever in the `+` menu. */
  moreMenu: string;
  /** The line under the text. */
  statusBar: string;
}

const HISTORY = 'undo redo';
const MEDIA = 'image video audio';
const RARE =
  'callout divider characters emoji date painter ltr rtl find source check spellcheck invisible help';
const COUNTS = 'words readingTime autosave';

export const presets = {
  /** Comments and short messages. */
  minimal: {
    toolbar: 'bold italic underline | bulletList orderedList | link',
    moreMenu: '',
    statusBar: 'words autosave',
  },
  /** A description field. */
  basic: {
    toolbar: `${HISTORY} | block | bold italic underline strike | bulletList orderedList | link | clear`,
    moreMenu: '',
    statusBar: COUNTS,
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
    statusBar: COUNTS,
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
      'video audio quote code codeBlock callout divider characters emoji date up down ltr rtl source check spellcheck invisible help preview',
    statusBar: `path | ${COUNTS}`,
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
    statusBar: `path | ${COUNTS}`,
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof presets;
