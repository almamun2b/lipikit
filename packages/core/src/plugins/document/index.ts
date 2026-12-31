import { findByBlock } from '../../kernel/by-block';
import { definePlugin } from '../../kernel/define';
import type { Tool, UiFlag } from '../../kernel/types';
import { isBusy } from '../media/element';

import { FindReplace } from './find/find-replace';

const dialogTool = (id: string, icon: string, dialog: string, extra: Partial<Tool> = {}): Tool => ({
  id,
  label: `tool.${id}`,
  icon,
  group: 'work',
  section: 'tools',
  run: ({ ui }) => {
    ui.openDialog(dialog);
  },
  ...extra,
});

const flagTool = (
  id: string,
  flag: UiFlag,
  icon: Tool['icon'],
  extra: Partial<Tool> = {},
): Tool => ({
  id,
  label: `tool.${id}`,
  icon,
  group: 'work',
  section: 'tools',
  isActive: ({ ui }) => ui.isOn(flag),
  run: ({ ui }) => {
    ui.toggle(flag);
  },
  ...extra,
});

const busy = findByBlock((node) => isBusy(node.attrs));
const isUploading: NonNullable<Tool['isDisabled']> = ({ editor }) =>
  busy(editor.state.doc).length > 0;

/** Tools for the whole document rather than a piece of it. */
export const documentPlugin = definePlugin({
  name: 'document',
  extensions: () => [FindReplace],
  tools: [
    dialogTool('preview', 'preview', 'preview', {
      end: true,
      isAvailable: ({ adapters }) => Boolean(adapters.preview),
    }),
    flagTool(
      'fullscreen',
      'fullscreen',
      ({ ui }) => (ui.isOn('fullscreen') ? 'minimize' : 'maximize'),
      { end: true, shortcut: 'Mod+Shift+F' },
    ),
    flagTool('focus', 'focus', 'focus'),
    flagTool('find', 'find', 'find', { shortcut: 'Mod+F' }),
    dialogTool('source', 'source', 'source', {
      isDisabled: isUploading,
      disabledReason: 'reason.uploading',
    }),
    dialogTool('check', 'accessibility', 'check'),
    flagTool('spellcheck', 'spellcheck', 'spellcheck'),
    dialogTool('characters', 'omega', 'characters', { group: 'insert', section: 'insert' }),
    dialogTool('emoji', 'emoji', 'emoji', { group: 'insert', section: 'insert' }),
  ],
});

export * from './check/a11y';
export * from './find/find-replace';
export { formatHtml } from './source/format-html';
export { openSource } from './source/open-source';
export * from './path';
export * from './symbols';
