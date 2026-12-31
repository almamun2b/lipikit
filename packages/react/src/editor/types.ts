import type { AutosaveOptions, Editor, LipikitOptions, RichDoc } from '@lipikit/core';
import type { CSSProperties, ReactNode, Ref } from 'react';

import type { Components, Part, Theme } from './context';

/** What a `ref` on the editor gives. */
export interface LipikitHandle {
  editor: Editor | null;
  focus: () => void;
  /** The text as it should be stored; `""` when empty. */
  getHTML: () => string;
  getJSON: () => RichDoc | null;
  /** Replaces the text. `onChange` is not called. */
  setContent: (content: string | RichDoc) => void;
  /** With `uploadOn: "save"`: stores the files that wait, then gives the final HTML. */
  uploadPending: () => Promise<{ ok: true; html: string } | { ok: false; error: string }>;
  /** With `autosave`: lets go of the draft, once your form or server has the text. */
  clearDraft: () => void;
  /** Says the text is stored as it is now: the draft goes, and `warnOnLeave` is satisfied. */
  markSaved: () => void;
}

export interface LipikitRootProps extends LipikitOptions {
  ref?: Ref<LipikitHandle>;
  /** The text, when you keep it: HTML or a JSON document. */
  value?: string | RichDoc | null;
  /** The starting text, when the editor keeps it. */
  defaultValue?: string | RichDoc;
  /** Called with HTML after every change. */
  onChange?: (html: string, editor: Editor) => void;
  /** The same as a JSON document. */
  onChangeJSON?: (doc: RichDoc, editor: Editor) => void;
  onReady?: (editor: Editor) => void;
  onFocus?: (editor: Editor) => void;
  onBlur?: (editor: Editor) => void;
  /** Keeps a draft in the browser while typing, and can send it to your server. */
  autosave?: AutosaveOptions;
  /**
   * Asks before the page is closed or left with changes. They count as saved after `markSaved()`,
   * after `autosave.save`, and when the browser sends the form around the editor.
   */
  warnOnLeave?: boolean;
  /** Edits in place: no frame, and the toolbar floats over the text while it has the focus. */
  inline?: boolean;
  /** `false` shows the text without letting it be changed. */
  editable?: boolean;
  autoFocus?: boolean;
  /** The accessible name of the text field. */
  label?: string;
  id?: string;
  /** With a name, the HTML is sent with the form around the editor. */
  name?: string;
  /** The direction of the text. The toolbar follows the page around the editor. */
  dir?: 'ltr' | 'rtl' | 'auto';
  lang?: string;
  invalid?: boolean;
  'aria-describedby'?: string;
  theme?: Theme;
  /** Extra classes for each part. */
  classNames?: Partial<Record<Part, string>>;
  /** Your icons, by the name a tool uses. */
  icons?: Readonly<Record<string, ReactNode>>;
  components?: Components;
  /** No Lipikit classes: style the `data-part` attributes (or your classNames) yourself. */
  unstyled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Shown while the editor is being set up (and on the server). */
  fallback?: ReactNode;
  children?: ReactNode;
}
