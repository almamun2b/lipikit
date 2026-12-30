import { TABLE_TOOL_IDS } from '../plugins/table/tools';

/** One menu of the menubar. `items` are tool names; `|` draws a line between them. */
export interface MenuSpec {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  items: string;
}

const table = (from: number, to: number) => TABLE_TOOL_IDS.slice(from, to).join(' ');

export const DEFAULT_MENUS: readonly MenuSpec[] = [
  { id: 'edit', label: 'menubar.edit', items: 'undo redo | find | painter clear' },
  {
    id: 'view',
    label: 'menubar.view',
    items: 'fullscreen focus preview source | invisible spellcheck check',
  },
  {
    id: 'insert',
    label: 'menubar.insert',
    items:
      'link image video audio | characters emoji date | quote callout codeBlock divider details | toc footnote anchor | math mathBlock pageBreak | comment | template',
  },
  {
    id: 'format',
    label: 'menubar.format',
    items:
      'bold italic underline strike code subscript superscript | color highlight case | align lineHeight | bulletList orderedList taskList outdent indent | up down ltr rtl | painter clear',
  },
  {
    id: 'table',
    label: 'menubar.table',
    items: `table | ${table(0, 4)} | ${table(4, 8)} | ${table(8, 12)} | ${table(12, 15)}`,
  },
  { id: 'help', label: 'menubar.help', items: 'help' },
];

/** What the right-click menu offers inside something. */
export interface ContextMenuSpec {
  /** A node or mark such as `table` or `link`, `selection` for selected text, or `*` for anywhere. */
  in: string;
  /** Tool names; `|` draws a line between them. */
  items: string;
}

export const DEFAULT_CONTEXT_MENU: readonly ContextMenuSpec[] = [
  { in: 'link', items: 'link' },
  {
    in: 'table',
    items: `${table(0, 4)} | ${table(4, 8)} | ${table(8, 12)} | ${table(12, 15)}`,
  },
];
