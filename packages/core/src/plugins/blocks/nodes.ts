import { mergeAttributes, Node } from '@tiptap/core';

/** A standfirst: the paragraph that introduces a text. */
export const Lede = Node.create({
  name: 'lede',
  group: 'block',
  content: 'inline*',
  // The rule outranks the plain paragraph's. The node itself must not: the first block is the default one.
  parseHTML: () => [{ tag: 'p.lede', priority: 60 }],
  renderHTML: ({ HTMLAttributes }) => ['p', mergeAttributes(HTMLAttributes, { class: 'lede' }), 0],
});

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'paragraph+',
  defining: true,
  addAttributes: () => ({
    icon: {
      default: 'info',
      parseHTML: (element) => element.getAttribute('data-icon') ?? 'info',
      renderHTML: ({ icon }) => ({ 'data-icon': icon as string }),
    },
  }),
  parseHTML: () => [{ tag: 'div.callout' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { class: 'callout' }),
    ['div', 0],
  ],
});
