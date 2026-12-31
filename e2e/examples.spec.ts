import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import { expect, type Locator, type Page } from '@playwright/test';

import { caret, press, test } from './helpers';

const ROOT = join(import.meta.dirname, '..');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};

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

/** The server keeps one text for everyone, so a test beside this one can save over it. */
const published = (page: Page, write: () => Promise<Locator>) =>
  expect(async () => {
    await page.goto('http://localhost:5174/');
    await page.getByRole('textbox', { name: 'Body' }).locator('p').first().click();
    const result = await write();
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect(result).toBeVisible({ timeout: 2000 });
  }).toPass();
const unique = (word: string) => `${word}-${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

test('the Next.js example saves on the server and shows the clean result', async ({ page }) => {
  await published(page, async () => {
    const words = unique('next');
    await page.keyboard.type(` ${words}`);
    return page.locator('article').getByText(words);
  });
});

test('the plain HTML example has a mark and a window of its own', async ({ page }) => {
  await serve(page, 'plain-example.test', ROOT);
  await page.goto('http://plain-example.test/examples/vanilla-html/index.html');
  await addWords(page, 'Enter');
  await page.keyboard.press('ControlOrMeta+a');
  await page.getByRole('button', { name: 'Keyboard key' }).click();
  await expect(page.getByRole('textbox', { name: 'Body' })).toBeFocused();
  await caret(page, 'ArrowRight');
  await page.getByRole('button', { name: 'Office' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Dhaka' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await expect(page.locator('#sent')).toContainText('<kbd>Enter');
  await expect(page.locator('#sent')).toContainText('Dhaka');
});

test('the Next.js example stores a block of its own, and refuses what is no picture', async ({
  page,
}) => {
  await published(page, async () => {
    const words = unique('buy');
    await press(page, 'Call to action');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Words').fill(words);
    await dialog.getByLabel('Address').fill('/shop');
    await dialog.getByRole('button', { name: 'Insert' }).click();
    await expect(dialog).toBeHidden();
    return page.locator('article .cta a[href="/shop"]', { hasText: words });
  });
  const send = (type: string, data: string) =>
    page.request.post('http://localhost:5174/uploads', { headers: { 'content-type': type }, data });
  expect((await send('text/html', '<script>1</script>')).status()).toBe(415);
  const stored = (await (await send('image/png', 'x')).json()) as { src: string };
  const picture = await page.request.get(`http://localhost:5174${stored.src}`);
  expect(picture.headers()['content-type']).toBe('image/png');
});
