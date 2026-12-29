// Draws the pictures search engines and social sites show. Run after changing the logo or the
// title: `node apps/docs/scripts/images.mjs`.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const images = fileURLToPath(new URL('../static/img/', import.meta.url));
const logo = `data:image/svg+xml;base64,${(await readFile(`${images}logo.svg`)).toString('base64')}`;

const card = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px;
    font-family: system-ui, sans-serif; color: #fff;
    background: linear-gradient(135deg, #2e1065, #6d28d9 70%, #8b5cf6); }
  header { display: flex; align-items: center; gap: 24px; font-size: 64px; font-weight: 700; }
  img { width: 96px; height: 96px; border: 3px solid rgb(255 255 255 / 35%); border-radius: 22px; }
  h1 { margin: 56px 0 24px; font-size: 68px; line-height: 1.12; max-width: 960px; }
  p { margin: 0; font-size: 30px; color: #ddd6fe; }
  div { display: flex; gap: 14px; margin-top: 56px; font-size: 24px; }
  span { padding: 10px 22px; border: 2px solid rgb(255 255 255 / 35%); border-radius: 40px; }
</style>
<header><img src="${logo}" alt="">Lipikit</header>
<h1>Rich text editor for React and any website</h1>
<p>Free and open source · built on TipTap and ProseMirror</p>
<div><span>WYSIWYG</span><span>Customisable</span><span>Accessible</span><span>TypeScript</span></div>`;

const icon = `<!doctype html><style>body{margin:0;background:#6d28d9}img{display:block;width:180px;height:180px}</style><img src="${logo}" alt="">`;

const browser = await chromium.launch(
  process.env.LIPIKIT_CHROMIUM ? { executablePath: process.env.LIPIKIT_CHROMIUM } : {},
);
const page = await browser.newPage();
for (const [name, html, width, height] of [
  ['social-card.png', card, 1200, 630],
  ['apple-touch-icon.png', icon, 180, 180],
]) {
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  await page.screenshot({ path: `${images}${name}` });
}
await browser.close();
