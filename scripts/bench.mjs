/**
 * How long the browser works for one typed letter, one moved mouse and one cursor step, in short
 * and long texts. Start `pnpm --filter @lipikit/playground build` first, or give the address of a
 * running playground: `node scripts/bench.mjs [address]`.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from '@playwright/test';

const PORT = 4179;
const given = process.argv[2];
const address = given ?? `http://localhost:${PORT}/`;
const LETTERS = 60;

const playground = fileURLToPath(new URL('../apps/playground/', import.meta.url));

async function serve() {
  const vite = createRequire(`${playground}package.json`).resolve('vite');
  const { preview } = await import(pathToFileURL(vite).href);
  return preview({
    root: playground,
    preview: { port: PORT, strictPort: true },
    logLevel: 'error',
  });
}
const server = given ? null : await serve();

const text = (paragraphs) =>
  Array.from({ length: paragraphs }, (_, i) =>
    i % 50 === 25
      ? '<figure data-kind="mediaImage"><img src="/pictures/wide.svg" alt="A" width="240" height="150"></figure>'
      : i % 20 === 0
        ? `<h2>Part ${i}</h2>`
        : `<p>Paragraph ${i} has <strong>some words</strong> to read and a <a href="/x">link</a>.</p>`,
  ).join('');

async function open(browser, query, paragraphs) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.goto(address + query);
  await page.waitForSelector('[data-part=content]');
  await page.evaluate((html) => {
    const { editor } = document.querySelector('[data-part=content]');
    editor.commands.setContent(html);
    editor.commands.setTextSelection(30);
    editor.view.focus();
  }, text(paragraphs));
  await page.waitForTimeout(800);
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const busy = async () => {
    const { metrics } = await session.send('Performance.getMetrics');
    return metrics.find(({ name }) => name === 'TaskDuration').value * 1000;
  };
  const measure = async (times, act) => {
    const start = await busy();
    for (let i = 0; i < times; i += 1) {
      await act(i);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())));
    }
    return (((await busy()) - start) / times).toFixed(1);
  };
  return { page, measure };
}

const browser = await chromium.launch(
  process.env.LIPIKIT_CHROMIUM ? { executablePath: process.env.LIPIKIT_CHROMIUM } : {},
);
const rows = [];
try {
  for (const paragraphs of [50, 500, 2000]) {
    const row = { paragraphs };
    const { page, measure } = await open(browser, '', paragraphs);
    await measure(10, () => page.keyboard.type('a'));
    row['letter, ms'] = await measure(LETTERS, () => page.keyboard.type('a'));
    row['cursor, ms'] = await measure(LETTERS, () => page.keyboard.press('ArrowLeft'));
    const picture = page.locator('[data-part=content] figure img').first();
    await picture.scrollIntoViewIfNeeded();
    const box = await picture.boundingBox();
    row['mouse on a picture, ms'] = await measure(LETTERS, (i) =>
      page.mouse.move(box.x + 20 + i, box.y + 40),
    );
    await page.evaluate(() => {
      const { editor } = document.querySelector('[data-part=content]');
      editor.commands.setTextSelection(30);
      editor.view.focus();
    });
    await page.keyboard.press('ControlOrMeta+f');
    await page.keyboard.type('words');
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const { editor } = document.querySelector('[data-part=content]');
      editor.commands.setTextSelection(30);
      editor.view.focus();
    });
    row['letter while finding, ms'] = await measure(LETTERS, () => page.keyboard.type('a'));
    await page.close();
    const plugins = await open(browser, '?plugins', paragraphs);
    row['letter with all plugins, ms'] = await plugins.measure(LETTERS, () =>
      plugins.page.keyboard.type('a'),
    );
    await plugins.page.close();
    rows.push(row);
  }
} finally {
  await browser.close();
  await server?.close();
}
console.table(rows);
