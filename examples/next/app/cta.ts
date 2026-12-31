import { definePlugin, defineTool } from 'lipikit';
import { isSafeHref, Node, toHref, type FormRequest } from 'lipikit/core';

/** A block of your own: one large link. `clean.ts` allows the same markup on the server. */
export const callToAction = definePlugin({
  name: 'callToAction',
  extensions: ({ content }) => [
    Node.create({
      name: 'callToAction',
      group: 'block',
      atom: true,
      addAttributes: () => ({
        words: { default: '', rendered: false },
        href: { default: '', rendered: false },
      }),
      parseHTML: () => [
        {
          tag: 'div.cta',
          getAttrs: (element) => {
            const link = element.querySelector('a');
            const href = link?.getAttribute('href') ?? '';
            return link && isSafeHref(content, href) ? { words: link.textContent, href } : false;
          },
        },
      ],
      renderHTML: ({ node }) => [
        'div',
        { class: 'cta' },
        ['a', { href: String(node.attrs.href) }, String(node.attrs.words)],
      ],
    }),
  ],
  tools: [
    defineTool({
      id: 'cta',
      label: 'Call to action',
      icon: 'cta',
      section: 'insert',
      run: ({ editor, content, ui }) => {
        ui.openDialog('form', {
          title: 'Call to action',
          submitLabel: 'Insert',
          fields: [
            { name: 'words', label: 'Words' },
            { name: 'href', label: 'Address' },
          ],
          validate: ({ words = '', href = '' }) =>
            words.trim() && toHref(content, href) ? null : 'Give it words and an address.',
          onSubmit: ({ words = '', href = '' }) => {
            editor.commands.insertContent({
              type: 'callToAction',
              attrs: { words: words.trim(), href: toHref(content, href) },
            });
          },
        } satisfies FormRequest);
      },
    }),
  ],
});
