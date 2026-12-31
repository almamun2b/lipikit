import type { Editor, Kit, MessageKey, ThemeBackgrounds, ToolState } from '@lipikit/core';
import { createContext, useContext, type ComponentType, type ReactNode } from 'react';

import type { ButtonProps } from '../ui/button';
import type { DialogProps } from '../ui/dialog';

import type { ThemeColors, ThemeTokens } from './theme';
import type { Autosave } from './use-autosave';

/** Every styled piece of the editor: `classNames` adds classes to it. */
export type Part =
  | 'root'
  | 'menubar'
  | 'toolbar'
  | 'toolbar-group'
  | 'button'
  | 'split-button'
  | 'popover'
  | 'menu'
  | 'menu-item'
  | 'dialog'
  | 'find-panel'
  | 'scroller'
  | 'content'
  | 'bubble-menu'
  | 'suggestion-menu'
  | 'status-bar'
  | 'draft-banner'
  | 'toast';

/** Replace a whole piece with your own component. */
export interface Components {
  /** Every button of the toolbar and the menus over the text. */
  Button?: ComponentType<ButtonProps>;
  Dialog?: ComponentType<DialogProps>;
}

export interface Theme {
  /** `inherit` (default) follows a `.dark` or `data-theme` around the editor. */
  mode?: 'light' | 'dark' | 'auto' | 'inherit';
  /** The corners of the editor's frame: a step of the theme, or any CSS length such as `12px`. */
  radius?: 'none' | 'sm' | 'md' | 'lg' | (string & {});
  /**
   * `more` gives every text and border a high contrast, `no-preference` never does. By default the
   * system setting of the reader decides.
   */
  contrast?: 'more' | 'no-preference' | 'auto';
  /**
   * Your colours; the rest of the editor is made to match. A string is for light and dark both:
   * `{ primary: '#0f766e', background: { light: '#fffdf7', dark: '#1c1917' } }`.
   */
  colors?: Readonly<ThemeColors>;
  /** One token at a time, without its prefix: `{ 'button-radius': '999px' }`. */
  tokens?: ThemeTokens;
  /**
   * The page backgrounds a custom text colour is checked against. By default the editor's own;
   * set them when the text is published on another colour.
   */
  backgrounds?: ThemeBackgrounds;
}

export interface DialogRequest {
  name: string;
  data?: unknown;
}

export interface LipikitContextValue {
  editor: Editor;
  kit: Kit;
  /** The label of the whole editor, used to name its parts. */
  label: string;
  t: (key: MessageKey | (string & {}), params?: Record<string, string | number>) => string;
  /** Saving, and the unsaved draft of last time. */
  autosave: Autosave;
  /** `className` and `data-part` of one piece. */
  part: (
    name: Part,
    ...extra: (string | false | null | undefined)[]
  ) => {
    className: string;
    'data-part': Part;
  };
  /** Joins class names; ours are left out when the editor is `unstyled`. */
  cx: (...names: (string | false | null | undefined)[]) => string;
  icons: Readonly<Record<string, ReactNode>>;
  components: Components;
  /** What is behind the text on a light and on a dark page. */
  readBackgrounds: () => ThemeBackgrounds;
  /** Where popovers and dialogs are drawn, so they get the editor's tokens. */
  rootElement: HTMLElement | null;
  /** The element that scrolls the text. */
  scroller: HTMLElement | null;
  setScroller: (element: HTMLElement | null) => void;
  dialog: DialogRequest | null;
  openDialog: (name: string, data?: unknown) => void;
  closeDialog: () => void;
  finding: boolean;
  fullscreen: boolean;
  /** Only the text is shown, over the whole page. */
  focusMode: boolean;
  toggleFind: () => void;
  toggleFullscreen: () => void;
  notify: (message: string, kind: 'error' | 'info') => void;
  /** A tool as it is now; null when it can't exist here. */
  tool: (id: string) => ToolState | null;
}

export const LipikitContext = createContext<LipikitContextValue | null>(null);

/** The editor around your component: use it inside `LipikitRoot` or `LipikitEditor`. */
export function useLipikit(): LipikitContextValue {
  const value = useContext(LipikitContext);
  if (!value) throw new Error('useLipikit must be used inside <LipikitRoot> or <LipikitEditor>.');
  return value;
}
