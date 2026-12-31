import { expect, it } from 'vitest';

import { clean } from './server';

it('keeps what the recipes write, and nothing more', () => {
  expect(clean('<p><kbd>Enter</kbd></p>')).toBe('<p><kbd>Enter</kbd></p>');
  expect(clean('<p><kbd class="x" onclick="a()">Enter</kbd></p>')).toBe('<p><kbd>Enter</kbd></p>');
  expect(clean('<div class="product-card"><a href="/a">A</a></div>')).toContain('product-card');
});
