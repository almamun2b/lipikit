import { createKit, createLipikitEditor } from 'lipikit/core';
import { createSanitizer } from 'lipikit/server';
import { afterEach, describe, expect, it } from 'vitest';

import { messages } from './messages';
import { productCard } from './plugin';
import { allowProductCard } from './server';

const CARD =
  '<div class="product-card"><a href="/shop/cup">Cup</a><span class="product-card-price">৳ 350</span></div>';

const clean = createSanitizer({ extend: allowProductCard });

let close = () => {};
const open = (html: string) => {
  const kit = createKit({ plugins: [productCard] });
  const editor = createLipikitEditor({
    kit,
    content: html,
    element: document.createElement('div'),
  });
  close = () => editor.destroy();
  return editor;
};
afterEach(() => close());

describe('the product card', () => {
  it('opens as it was stored', () => {
    expect(open(CARD).getHTML()).toContain(CARD);
  });

  it('comes through the server unharmed, and can be opened again', () => {
    const stored = clean(open(CARD).getHTML());
    expect(stored).toContain('class="product-card"');
    expect(open(stored).getHTML()).toContain(CARD);
  });

  it('takes no dangerous address, in the editor or on the server', () => {
    const bad = CARD.replace('/shop/cup', 'javascript:alert(1)');
    expect(open(bad).getHTML()).not.toContain('javascript:');
    expect(clean(bad)).not.toContain('javascript:');
  });

  it('lets no other class through', () => {
    expect(clean('<div class="site-header product-card">x</div>')).toBe(
      '<div class="product-card">x</div>',
    );
  });

  it('is written in every language it speaks', () => {
    expect(Object.keys(messages.bn)).toEqual(Object.keys(messages.en));
  });
});
