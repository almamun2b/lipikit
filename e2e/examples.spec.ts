import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import { expect, type Page } from '@playwright/test';

import { test } from './helpers';

// The example apps, as they are built. Vue has its own file, `vue.spec.ts`.

const ROOT = join(import.meta.dirname, '..');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
};

/** Serves a folder of built files at an address of its own. */
const serve = (page: Page, host: string, folder: string) =>
  page.route(`http://${host}/**`, (route) => {
    const path = join(folder, new URL(route.request().url()).pathname);
    const file = path.endsWith('/') ? join(path, 'index.html') : path;
    if (!file.startsWith(folder) || !existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({
      body: readFileSync(file),
      contentType: TYPES[extname(file)] ?? 'application/octet-stream',
    });
  });

const addWords = async (page: Page, words: string) => {
  const field = page.getByRole('textbox', { name: 'Body' });
  await field.getByText('Hello').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(words);
};

test('the React and Vite example gives its state what is typed', async ({ page }) => {
  await serve(page, 'react-example.test', join(ROOT, 'examples/vite-react/dist'));
  await page.goto('http://react-example.test/');
  await addWords(page, 'from React');
  await expect(page.locator('pre')).toHaveText('<p>from React</p>');
});

test('the plain HTML example sends the text with its form', async ({ page }) => {
  await serve(page, 'plain-example.test', ROOT);
  await page.goto('http://plain-example.test/examples/vanilla-html/index.html');
  await addWords(page, 'from plain HTML');
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.locator('#sent')).toHaveText('<p>from plain HTML</p>');
});

test('the Next.js example saves on the server and shows the clean result', async ({ page }) => {
  await page.goto('http://localhost:5174/');
  const field = page.getByRole('textbox', { name: 'Body' });
  // Every run adds words of its own, as the server keeps the text between them.
  const words = ` next-${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
  await field.locator('p').first().click();
  await page.keyboard.type(words);
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.locator('article')).toContainText(words.trim());
});
