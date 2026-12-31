import type { Editor, Extensions } from '@tiptap/core';

import type { ContentConfig } from '../../content';
import type { MessageCatalog, Translate } from '../../i18n/translate';

import type { Adapters } from './adapters';
import type { Block, Tool, ToolContext } from './tool';
import type { UiExtensions } from './ui';

export interface PluginContext {
  /** Whether a plugin shares the text with others while it is edited. */
  shared: boolean;
  content: ContentConfig;
  t: Translate;
  locale: string;
  adapters: Adapters;
  placeholder: string;
  /** The context of one of the kit's editors, for extensions that act like a tool. */
  context: (editor: Editor) => ToolContext;
  /** How the `/` menu is drawn; given by the UI. */
  ui: UiExtensions;
}

/** Something a plugin keeps in the line under the text, such as who else is here. */
export interface StatusEntry {
  /** Its name in the `statusBar` option. It stands at the end when it is not named there. */
  name: string;
  /** Draws it in `element` and keeps it up to date. Returns how to stop. */
  mount: (element: HTMLElement, context: ToolContext) => () => void;
}

export interface LipikitPlugin {
  /** A plugin with the name of a built-in one replaces it. */
  name: string;
  /** Differs when the plugin was made with other options that need a new editor. */
  key?: string;
  /**
   * The text is edited by several people at once: the plugin brings its own undo history, the
   * text is not set from outside, and files being added elsewhere are left to who added them.
   */
  shared?: boolean;
  extensions?: (context: PluginContext) => Extensions;
  tools?: readonly Tool[];
  blocks?: readonly Block[];
  status?: readonly StatusEntry[];
  messages?: MessageCatalog;
}
