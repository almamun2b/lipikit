import { TaskItem, TaskList } from '@tiptap/extension-list';

import { listStylesOf, type ListKind } from '../../content';
import { definePlugin } from '../../kernel/define';
import type { Tool } from '../../kernel/types';
import { at } from '../blocks';

import { bullets, currentList, numbers, setListStyle } from './lists';

const listTool = (
  kind: ListKind,
  icon: string,
  shortcut: string,
  toggle: 'toggleBulletList' | 'toggleOrderedList',
): Tool => ({
  id: kind,
  label: `block.${kind}`,
  icon,
  group: 'lists',
  section: 'paragraph',
  shortcut,
  isActive: ({ editor }) => currentList(editor.state).list === kind,
  run: ({ editor }) => editor.chain().focus()[toggle]().run(),
  optionsLabel: `tool.${kind}.styles`,
  options: ({ editor, content, t }) => {
    const now = currentList(editor.state);
    return listStylesOf(content, kind).map(({ value, label, sample }) => ({
      id: `${kind}-${value}`,
      label: t(label),
      sample,
      active: now.list === kind && now.listStyle === value,
      run: () => {
        setListStyle(editor, kind, value);
      },
    }));
  },
});

export const listsPlugin = definePlugin({
  name: 'lists',
  extensions: ({ content }) => [
    TaskList,
    TaskItem.configure({ nested: true }),
    bullets(content),
    numbers(content),
  ],
  blocks: [
    {
      id: 'bulletList',
      label: 'block.bulletList',
      keywords: 'ul bullet list',
      icon: 'bullet-list',
      run: (context, range) => at(context, range).toggleBulletList().run(),
    },
    {
      id: 'orderedList',
      label: 'block.orderedList',
      keywords: 'ol numbered list',
      icon: 'ordered-list',
      run: (context, range) => at(context, range).toggleOrderedList().run(),
    },
    {
      id: 'taskList',
      label: 'block.taskList',
      keywords: 'task todo checklist',
      icon: 'task-list',
      run: (context, range) => at(context, range).toggleTaskList().run(),
    },
  ],
  tools: [
    listTool('bulletList', 'bullet-list', 'Mod+Shift+8', 'toggleBulletList'),
    listTool('orderedList', 'ordered-list', 'Mod+Shift+7', 'toggleOrderedList'),
    {
      id: 'taskList',
      label: 'block.taskList',
      icon: 'task-list',
      group: 'lists',
      section: 'paragraph',
      late: true,
      shortcut: 'Mod+Shift+9',
      isActive: ({ editor }) => currentList(editor.state).list === 'taskList',
      run: ({ editor }) => editor.chain().focus().toggleTaskList().run(),
    },
  ],
});

export { currentList, setListStyle } from './lists';
