import { Extension, type Editor } from '@tiptap/core';

import { toKeymap } from './shortcuts';
import type { Tool, ToolContext } from './types';

export interface ShortcutOptions {
  overrides: Readonly<Record<string, string | false>>;
  tools: ReadonlyMap<string, Tool>;
  /** Tools of added plugins. The built-in ones have their keys in their TipTap extensions. */
  added: ReadonlySet<Tool>;
  context: (editor: Editor) => ToolContext;
}

/**
 * Binds the keys of added tools, and applies the consumer's keys: the new key runs the tool, and
 * the tool's own key does nothing any more.
 */
export const shortcutOverrides = ({ overrides, tools, added, context }: ShortcutOptions) =>
  Extension.create({
    name: 'lipikitShortcuts',
    // Before the extensions whose keys are being taken over.
    priority: 1500,
    addKeyboardShortcuts() {
      const keymap: Record<string, () => boolean> = {};
      const changed = Object.entries(overrides).filter(([id]) => tools.has(id));
      const own = [...added].flatMap(({ id, shortcut }) =>
        shortcut && !(id in overrides) ? [[id, shortcut] as const] : [],
      );
      for (const [id] of changed) {
        const old = tools.get(id)?.shortcut;
        if (old) keymap[toKeymap(old)] = () => true;
      }
      // Set after, so a key that moved from one tool to another does its new job.
      for (const [id, keys] of [...own, ...changed]) {
        const tool = tools.get(id);
        if (!keys || !tool?.run) continue;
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
