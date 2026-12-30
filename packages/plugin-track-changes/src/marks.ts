import { Mark } from '@tiptap/core';

/** Who made a change, and when. */
const attributes = () => ({
  id: {
    default: '',
    parseHTML: (element: HTMLElement) => element.getAttribute('data-change'),
    renderHTML: ({ id }: { id?: unknown }) => ({ 'data-change': String(id) }),
  },
  author: {
    default: '',
    parseHTML: (element: HTMLElement) => element.getAttribute('data-author'),
    renderHTML: ({ author }: { author?: unknown }) => ({ 'data-author': String(author) }),
  },
  date: {
    default: '',
    parseHTML: (element: HTMLElement) => element.getAttribute('data-date'),
    renderHTML: ({ date }: { date?: unknown }) => ({ 'data-date': String(date) }),
  },
});

const change = (name: string, tag: string) =>
  Mark.create({
    name,
    // What is typed next to a change is a change of its own.
    inclusive: false,
    addAttributes: attributes,
    // Before the strike mark, which would otherwise take every `<del>`.
    parseHTML: () => [{ tag: `${tag}[data-change]`, priority: 100 }],
    renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
  });

export const Insertion = change('insertion', 'ins');
export const Deletion = change('deletion', 'del');

/** Text whose formatting was changed, remembering what it was. */
export const FormatChange = Mark.create({
  name: 'formatChange',
  inclusive: false,
  addAttributes: () => ({
    ...attributes(),
    before: {
      default: '[]',
      parseHTML: (element: HTMLElement) => element.getAttribute('data-before'),
      renderHTML: ({ before }: { before?: unknown }) => ({ 'data-before': String(before) }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-before][data-change]', priority: 100 }],
  renderHTML: ({ HTMLAttributes }) => ['span', { class: 'format-change', ...HTMLAttributes }, 0],
});

export const CHANGE_MARKS = ['insertion', 'deletion', 'formatChange'];
