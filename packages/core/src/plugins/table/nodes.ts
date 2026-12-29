import { Table, TableCell, TableHeader, TableRow, TableView } from '@tiptap/extension-table';
import type { Node } from '@tiptap/pm/model';

import { colorOf, isCustomColor, textOn, type ContentConfig } from '../../content';

export const TABLE_STYLES = ['plain', 'borderless'] as const;
export const CELL_ALIGNS = ['middle', 'bottom'] as const;

const oneOf = <T extends string>(values: readonly T[], value: unknown): T | null =>
  values.includes(value as T) ? (value as T) : null;

/** A cell may have a background of the highlight colours, and sit its text lower. */
const cellLooks = (content: ContentConfig) => ({
  background: {
    default: null,
    parseHTML: (element: HTMLElement) => colorOf(content, 'mark', element.style.backgroundColor),
    renderHTML: ({ background }: { background?: unknown }) => {
      const color = colorOf(content, 'mark', background);
      if (!color) return {};
      // The site's colours bring their own text colour; one of your own gets black or white.
      const text = isCustomColor(color) ? `;color: ${textOn(color)}` : '';
      return { style: `background-color: ${color}${text}` };
    },
  },
  valign: {
    default: null,
    parseHTML: (element: HTMLElement) => oneOf(CELL_ALIGNS, element.dataset.valign),
    renderHTML: ({ valign }: { valign?: unknown }) => {
      const value = oneOf(CELL_ALIGNS, valign);
      return value ? { 'data-valign': value } : {};
    },
  },
});

/** The table as shown while its columns can be dragged: it must carry its style too. */
class StyledTableView extends TableView {
  constructor(...args: ConstructorParameters<typeof TableView>) {
    super(...args);
    const style = oneOf(TABLE_STYLES, (args[0] as Node).attrs.tableStyle);
    if (style) this.table.dataset.style = style;
  }
}

export const tableNodes = (content: ContentConfig) => [
  Table.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        tableStyle: {
          default: null,
          parseHTML: (element: HTMLElement) => oneOf(TABLE_STYLES, element.dataset.style),
          renderHTML: ({ tableStyle }: { tableStyle?: unknown }) => {
            const value = oneOf(TABLE_STYLES, tableStyle);
            return value ? { 'data-style': value } : {};
          },
        },
      };
    },
  }).configure({ resizable: content.tableColumnResize, View: StyledTableView }),
  TableRow,
  ...[TableCell, TableHeader].map((cell) =>
    cell.extend({
      addAttributes() {
        return { ...this.parent?.(), ...cellLooks(content) };
      },
    }),
  ),
];
