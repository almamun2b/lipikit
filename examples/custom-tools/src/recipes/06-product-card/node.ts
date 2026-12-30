import { isSafeHref, Node, type ContentConfig } from 'lipikit/core';

export interface Product {
  name: string;
  price: string;
  href: string;
}

/**
 * How a product is kept in the text. What it shows is real HTML, so a published page needs no
 * script: `<div class="product-card"><a href="…">Name</a><span class="product-card-price">…`.
 */
export const productCardNode = (content: ContentConfig) =>
  Node.create({
    name: 'productCard',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => ({
      name: { default: '', rendered: false },
      price: { default: '', rendered: false },
      href: { default: '', rendered: false },
    }),
    parseHTML: () => [
      {
        tag: 'div.product-card',
        getAttrs: (element) => {
          const link = element.querySelector('a');
          const href = link?.getAttribute('href') ?? '';
          const name = link?.textContent.trim() ?? '';
          // Pasted HTML comes this way too, so the address is checked here.
          if (!name || !isSafeHref(content, href)) return false;
          const price = element.querySelector('.product-card-price')?.textContent.trim() ?? '';
          return { name, price, href };
        },
      },
    ],
    renderHTML: ({ node }) => {
      const { name, price, href } = node.attrs as Product;
      return [
        'div',
        { class: 'product-card' },
        ['a', { href }, name],
        ['span', { class: 'product-card-price' }, price],
      ];
    },
  });
