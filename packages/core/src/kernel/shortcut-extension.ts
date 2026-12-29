import { Extension, type Editor } from '@tiptap/core';

import { toKeymap } from './shortcuts';
import type { Tool, ToolContext } from './types';

export interface ShortcutOptions {
  overrides: Readonly<Record<string, string | false>>;
  tools: ReadonlyMap<string, Tool>;
  context: (editor: Editor) => ToolContext;
}

/**
 * Applies the consumer's keys: the new key runs the tool, and the tool's own key does nothing
 * any more.
 */
export const shortcutOverrides = ({ overrides, tools, context }: ShortcutOptions) =>
  Extension.create({
    name: 'lipikitShortcuts',
    // Before the extensions whose keys are being taken over.
    priority: 1500,
    addKeyboardShortcuts() {
      const keymap: Record<string, () => boolean> = {};
      const changed = Object.entries(overrides).filter(([id]) => tools.has(id));
      for (const [id] of changed) {
        const own = tools.get(id)?.shortcut;
        if (own) keymap[toKeymap(own)] = () => true;
      }
      // Set after, so a key that moved from one tool to another does its new job.
      for (const [id, keys] of changed) {
        const tool = tools.get(id);
        if (!keys || !tool) continue;
        keymap[toKeymap(keys)] = () => {
          const current = context(this.editor);
          if (tool.isAvailable?.(current) === false || tool.isDisabled?.(current)) return false;
          tool.run?.(current);
          return true;
        };
      }
      return keymap;
    },
  });
