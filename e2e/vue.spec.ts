import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import { expect } from '@playwright/test';

import { test } from './helpers';

const DIST = join(import.meta.dirname, '../examples/vue/dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
};

test.beforeEach(async ({ page }) => {
  await page.route('**/vue-example/**', (route) => {
    const path = new URL(route.request().url()).pathname.split('/vue-example/')[1] || 'index.html';
    return route.fulfill({
      body: readFileSync(join(DIST, path)),
      contentType: TYPES[extname(path)] ?? 'application/octet-stream',
    });
  });
  await page.goto('/vue-example/index.html');
});

test('a two-way binding in Vue follows the text and keeps the cursor', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Body' });
  await field.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('abc');
  await page.keyboard.press('ArrowLeft');
  // Typed one by one: a replaced text would throw the cursor to the end after the first.
  await page.keyboard.type('XY');
  await expect(field).toHaveText('abXYc');
  await expect(page.getByTestId('body')).toHaveText('<p>abXYc</p>');
});
