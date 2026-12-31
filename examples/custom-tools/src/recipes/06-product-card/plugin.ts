import { definePlugin, defineTool, type ToolContext } from 'lipikit';
import { toHref, type FormRequest } from 'lipikit/core';

import { messages } from './messages';
import { productCardNode, type Product } from './node';

/** Asks for the product. With a card selected it is changed, otherwise a new one is put in. */
function askProduct({ editor, content, t, ui }: ToolContext) {
  const old = editor.isActive('productCard')
    ? (editor.getAttributes('productCard') as Product)
    : null;
  ui.openDialog('form', {
    title: t('product.label'),
    submitLabel: t('product.save'),
    fields: [
      { name: 'name', label: 'product.name', value: old?.name ?? '' },
      { name: 'price', label: 'product.price', value: old?.price ?? '' },
      { name: 'href', label: 'product.href', value: old?.href ?? '' },
    ],
    validate: ({ name = '', href = '' }) => {
      if (!name.trim()) return t('product.noName');
      return toHref(content, href) ? null : t('product.badHref');
    },
    onSubmit: ({ name = '', price = '', href = '' }) => {
      const attrs: Product = {
        name: name.trim(),
        price: price.trim(),
        href: toHref(content, href),
      };
      if (old) editor.commands.updateAttributes('productCard', attrs);
      else editor.commands.insertContent({ type: 'productCard', attrs });
    },
  } satisfies FormRequest);
}

export const productCard = definePlugin({
  name: 'productCard',
  messages,
  extensions: ({ content }) => [productCardNode(content)],
  tools: [
    defineTool({
      id: 'productCard',
      label: 'product.label',
      icon: 'product',
      section: 'insert',
      isActive: ({ editor }) => editor.isActive('productCard'),
      run: askProduct,
    }),
  ],
  blocks: [
    {
      id: 'productCard',
      label: 'product.label',
      keywords: 'shop buy price',
      icon: 'product',
      run: (context, range) => {
        // `range` is the typed "/product": it goes, or it would stay in the text.
        if (range) context.editor.commands.deleteRange(range);
        askProduct(context);
      },
    },
  ],
});
