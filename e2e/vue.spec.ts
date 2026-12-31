import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import { expect } from '@playwright/test';

import { test } from './helpers';

const DIST = join(import.meta.dirname, '../examples/vue/dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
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
  await page.keyboard.type('XY');
  await expect(field).toHaveText('abXYc');
  await expect(page.getByTestId('body')).toHaveText('<p>abXYc</p>');
});

test('a tool and a window made with Vue change the text', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Body' }).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Signature' }).click();
  await expect(page.getByTestId('body')).toHaveText('<p>Hello— The team</p>');
  await page.getByRole('button', { name: 'More ways to add an image' }).click();
  await page.getByRole('menuitem', { name: 'From our pictures' }).click();
  await page.getByRole('button', { name: 'Moon' }).click();
  await expect(page.getByTestId('body')).toContainText('src="./pictures/moon.svg"');
});
