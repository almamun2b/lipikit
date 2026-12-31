import type { Editor } from '@tiptap/core';

export type UiFlag = 'find' | 'focus' | 'fullscreen' | 'spellcheck';

/** What core asks of whatever draws the editor. */
export interface UiBridge {
  openDialog: (name: string, data?: unknown) => void;
  toggle: (flag: UiFlag) => void;
  isOn: (flag: UiFlag) => boolean;
  notify: (message: string, kind: 'error' | 'info') => void;
}

export interface FormField {
  name: string;
  /** A message key, or the text itself. */
  label: string;
  multiline?: boolean;
  /** A long field of code, such as a formula: in a code font, with its lines as they are. */
  code?: boolean;
  value?: string;
  /** A line under the field; a message key, or the text itself. */
  hint?: string;
  /** The value is HTML: it is shown as the editor would show it, and not typed. */
  html?: boolean;
}

/** A small window of fields, asked for with `ui.openDialog('form', request)`. */
export interface FormRequest {
  title: string;
  submitLabel: string;
  fields: readonly FormField[];
  /** What is wrong with the values, as a message key or text; nothing when they are fine. */
  validate?: (values: Readonly<Record<string, string>>) => string | null;
  /**
   * Brings the values while the window is open, such as the answer of a model as it is written.
   * The author can stop it, keep what has come and ask again. `signal` is aborted then, and when
   * the window closes. A rejected promise shows its error.
   */
  fill?: (
    set: (values: Readonly<Record<string, string>>) => void,
    signal: AbortSignal,
  ) => Promise<void>;
  /** What is said while `fill` works; a message key, or the text itself. */
  fillLabel?: string;
  /** Called once the window has closed and the text has the focus again. */
  onSubmit: (values: Readonly<Record<string, string>>) => void;
  /** Called when the window closes without being sent. */
  onCancel?: () => void;
}

/** What a UI package hands to core when it creates the extensions. */
export interface UiExtensions {
  /** Draws the lists that open while typing: the `/` menu, mentions and `:` emoji. */
  suggestionMenu?: () => SuggestionMenuRenderer;
}

/** One entry of a list that opens while typing, ready to draw. */
export interface SuggestionItem {
  id: string;
  label: string;
  /** The name of an icon. */
  icon?: string;
  /** Drawn in place of an icon, such as the emoji itself. */
  sample?: string;
  /** A second line. */
  detail?: string;
}

export interface SuggestionMenuProps {
  editor: Editor;
  /** What the list is called for a screen reader. */
  name: string;
  items: readonly SuggestionItem[];
  /** Shown when nothing matches; without it the list is not drawn then. */
  emptyText?: string;
  command: (item: SuggestionItem) => void;
  /** Places the element by the cursor; returns how to let go of it. */
  mount: (element: HTMLElement) => () => void;
}

export interface SuggestionMenuRenderer {
  onStart: (props: SuggestionMenuProps) => void;
  onUpdate: (props: SuggestionMenuProps) => void;
  onKeyDown: (event: KeyboardEvent) => boolean;
  onExit: () => void;
}
