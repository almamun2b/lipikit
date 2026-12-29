import { Extension, Node } from '@tiptap/core';

import { ANCHOR_NAME } from '../../content';

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface NoteItem {
  id: string;
  note: string;
}

/** Headings keep the id the table of contents links to, or one they arrived with. */
export const HeadingId = Extension.create({
  name: 'headingId',
  addGlobalAttributes: () => [
    {
      types: ['heading'],
      attributes: {
        id: {
          default: null,
          // The second half of a split heading is another heading.
          keepOnSplit: false,
          parseHTML: (element) => element.getAttribute('id'),
          renderHTML: ({ id }) => (typeof id === 'string' && id ? { id } : {}),
        },
      },
    },
  ],
});

/** A place in the text that a link can point to with `#name`. */
export const Anchor = Node.create({
  name: 'anchor',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ name: { default: '', rendered: false } }),
  parseHTML: () => [
    {
      tag: 'span.anchor[id]',
      // Before the span of text styles.
      priority: 100,
      getAttrs: (element) => {
        const name = element.getAttribute('id') ?? '';
        return ANCHOR_NAME.test(name) ? { name } : false;
      },
    },
  ],
  renderHTML: ({ node }) => ['span', { class: 'anchor', id: String(node.attrs.name) }],
});

/** The list of headings. It is rewritten as they change. */
export const TableOfContents = (label: string) =>
  Node.create({
    name: 'toc',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => ({
      items: { default: [], rendered: false },
      label: { default: label, rendered: false },
    }),
    parseHTML: () => [
      {
        tag: 'nav.toc',
        getAttrs: (element) => ({
          label: element.getAttribute('aria-label') ?? label,
          items: [...element.querySelectorAll('li > a[href^="#"]')].map((a) => ({
            id: a.getAttribute('href')!.slice(1),
            text: a.textContent,
            level: Number(a.parentElement!.getAttribute('data-level')) || 2,
          })),
        }),
      },
    ],
    renderHTML: ({ node }) => [
      'nav',
      { class: 'toc', 'aria-label': String(node.attrs.label) },
      [
        'ol',
        ...(node.attrs.items as TocItem[]).map(({ id, text, level }) => [
          'li',
          { 'data-level': String(level) },
          ['a', { href: `#${id}` }, text],
        ]),
      ],
    ],
  });

/** The mark in the text that points to a note at the end. */
export const Footnote = Node.create({
  name: 'footnote',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: { default: '', rendered: false },
    note: { default: '', rendered: false },
    number: { default: 1, rendered: false },
  }),
  parseHTML: () => [
    {
      tag: 'sup.footnote',
      // Before the superscript mark.
      priority: 100,
      getAttrs: (element) => ({
        id: element.getAttribute('data-id') ?? '',
        note: element.getAttribute('data-note') ?? '',
        number: Number(element.textContent) || 1,
      }),
    },
  ],
  // In the editor it is not a link, so it can be selected and double-clicked. Its note shows
  // when the mouse rests on it.
  addNodeView: () => (props) => {
    const { note, number } = props.node.attrs as { note: string; number: number };
    const dom = document.createElement('sup');
    dom.className = 'footnote';
    dom.title = note;
    dom.textContent = `[${number}]`;
    return { dom };
  },
  renderHTML: ({ node }) => {
    const { id, note, number } = node.attrs as { id: string; note: string; number: number };
    return [
      'sup',
      { class: 'footnote', 'data-id': id, 'data-note': note },
      ['a', { href: `#fn-${id}`, id: `fnref-${id}` }, String(number)],
    ];
  },
});

/** The notes themselves, made from the marks in the text. */
export const Footnotes = (label: string, back: string) =>
  Node.create({
    name: 'footnotes',
    group: 'block',
    atom: true,
    selectable: false,
    addAttributes: () => ({
      items: { default: [], rendered: false },
      label: { default: label, rendered: false },
    }),
    parseHTML: () => [
      {
        tag: 'section.footnotes',
        getAttrs: (element) => ({
          label: element.getAttribute('aria-label') ?? label,
          items: [...element.querySelectorAll('li[id^="fn-"]')].map((li) => ({
            id: li.id.slice(3),
            note: (li.textContent ?? '').replace(/\s*↩\s*$/, ''),
          })),
        }),
      },
    ],
    renderHTML: ({ node }) => [
      'section',
      { class: 'footnotes', 'aria-label': String(node.attrs.label) },
      [
        'ol',
        ...(node.attrs.items as NoteItem[]).map(({ id, note }) => [
          'li',
          { id: `fn-${id}` },
          [
            'p',
            `${note} `,
            ['a', { class: 'footnote-back', href: `#fnref-${id}`, 'aria-label': back }, '↩'],
          ],
        ]),
      ],
    ],
  });
