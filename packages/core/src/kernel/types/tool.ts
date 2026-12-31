import type { Editor, Range } from '@tiptap/core';

import type { ContentConfig } from '../../content';
import type { Translate } from '../../i18n/translate';

import type { Adapters } from './adapters';
import type { UiBridge } from './ui';

/** The headings of the `+` menu, in order. */
export const SECTIONS = ['insert', 'text', 'paragraph', 'tools'] as const;
export type Section = (typeof SECTIONS)[number];

/** What a tool remembers between presses, per editor. */
export interface ToolMemory {
  get: <T>(key: string, fallback: T) => T;
  set: (key: string, value: unknown) => void;
}

export interface ToolContext {
  editor: Editor;
  content: ContentConfig;
  t: Translate;
  /** The locale of the editor, such as `en` or `bn`. */
  locale: string;
  adapters: Adapters;
  ui: UiBridge;
  memory: ToolMemory;
  blocks: readonly Block[];
}

/** One choice behind a tool's ▾, ready to draw. */
export interface ToolOption {
  id: string;
  label: string;
  icon?: string;
  /** Drawn before the name: "i, ii, iii". */
  sample?: string;
  /** A swatch of this colour is drawn before the label. */
  color?: string;
  /** Draws the label in this font. */
  fontFamily?: string;
  group?: string;
  active?: boolean;
  disabled?: boolean;
  shortcut?: string;
  run: () => void;
}

/**
 * An option of your own in the ▾ list of a tool that exists already, such as "From our media" under
 * the image button.
 */
export interface OwnToolOption {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** The name of an icon: one of the editor's, or one you give in `icons`. */
  icon?: string;
  /** Where it stands in the list. Default `end`. */
  at?: 'start' | 'end';
  /** Also lists it in the `/` menu; `keywords` are extra words that find it there. */
  slash?: boolean;
  keywords?: string;
  isDisabled?: (context: ToolContext) => boolean;
  run: (context: ToolContext) => void;
}

type FromContext<T> = T | ((context: ToolContext) => T);

/**
 * One tool of the editor: a button, a toggle, a dropdown or a panel. It is plain data and
 * functions, so any UI can draw it. Add your own with `defineTool`.
 */
export interface Tool {
  /** What a toolbar string names. A tool with the id of a built-in one replaces it. */
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** What its button does, when that is only one of its choices. */
  barLabel?: (context: ToolContext) => string;
  /** The name of an icon; the UI draws it. */
  icon: FromContext<string>;
  /** Tools of one group sit together. */
  group?: string;
  /** Its heading in the `+` menu. */
  section?: Section;
  /** A control of its own instead of a button, such as `blockSelect` or `fontSize`. */
  control?: string;
  /** "Mod+Shift+L"; Mod is Ctrl, or ⌘ on a Mac. */
  shortcut?: string;
  /** A panel behind ▾, such as `ink` or `tableGrid`. */
  panel?: string;
  /** The button does nothing by itself: all of it opens the list. */
  listOnly?: boolean;
  /** Never leaves the bar. */
  pinned?: boolean;
  /** Gets a place in the bar only when the others have theirs. */
  late?: boolean;
  /** Listed in the `+` menu of a preset that has one, without being named. */
  inMenu?: boolean;
  /** Stands at the right end of the bar. */
  end?: boolean;
  /** Also works, and is shown, in an editor whose text can only be read. */
  whileReadOnly?: boolean;
  run?: (context: ToolContext) => void;
  isActive?: (context: ToolContext) => boolean;
  isDisabled?: (context: ToolContext) => boolean;
  /** A message key saying why it is disabled. */
  disabledReason?: string;
  /** `false` when the tool can't exist here (its adapter is missing): it is not shown at all. */
  isAvailable?: (context: ToolContext) => boolean;
  options?: (context: ToolContext) => ToolOption[];
  /** A message key naming the list behind ▾. */
  optionsLabel?: string;
  /** The colour drawn under the icon. */
  color?: (context: ToolContext) => string | undefined;
  /** What a control such as a select shows. */
  value?: (context: ToolContext) => string | number | null;
}

/** A tool as it is right now: everything resolved and translated, ready to draw. */
export interface ToolState {
  id: string;
  label: string;
  barLabel: string;
  icon: string;
  group: string;
  section: Section;
  control: string;
  shortcut?: string;
  panel?: string;
  listOnly: boolean;
  pinned: boolean;
  late: boolean;
  end: boolean;
  whileReadOnly: boolean;
  active: boolean | undefined;
  disabled: boolean;
  reason?: string;
  options?: ToolOption[];
  /** Options of yours for a tool with a panel: they are drawn under it. */
  panelOptions?: ToolOption[];
  optionsLabel?: string;
  color?: string;
  value: string | number | null;
  run: () => void;
}

/** A block the author can insert: an entry of the `/` menu. */
export interface Block {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** Extra words the `/` menu matches. */
  keywords: string;
  icon: string;
  /** Set on the kinds of text line, which the block select lists; `tag` is shown beside it. */
  textStyle?: { tag: string; isActive: (context: ToolContext) => boolean };
  isAvailable?: (context: ToolContext) => boolean;
  run: (context: ToolContext, range?: Range) => void;
}
