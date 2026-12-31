import { readdirSync, readFileSync } from 'node:fs';

import { expect, type Page } from '@playwright/test';

import { expectNoSeriousA11yIssues, row, test } from './helpers';

const SITE = 'http://localhost:5176/lipikit';
const DEMOS = 'apps/docs/demos';

const pages = readdirSync(DEMOS, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.includes('/') && file.endsWith('.mdx'))
  .map((file) => file.replace('.mdx', ''));

/** What the page takes from `examples/`, first the code that "Copy code" gives. */
const codeOf = (page: string) => {
  const source = readFileSync(`${DEMOS}/${page}.mdx`, 'utf8');
  const [demo = ''] = /<Demo[^]*?<\/Demo>/.exec(source) ?? [];
  const file = /file=(\S+)/.exec(demo)![1]!;
  return readFileSync(`examples/${file}`, 'utf8').trimEnd();
};

const copied = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { copied?: string }).copied);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          (globalThis as unknown as { copied: string }).copied = text;
          return Promise.resolve();
        },
      },
    });
  });
});

for (const name of pages)
  test(`the demo ${name} works, and its code can be copied`, async ({ page }) => {
    await page.goto(`${SITE}/demos/${name}`);
    const demo = page.locator('.demo').first();
    const live = await demo.getByRole('tab', { name: 'Preview' }).count();
    if (live) {
      const compose = demo.getByRole('button', { name: 'Compose' });
      if (await compose.count()) await compose.click();
      const field = demo.locator('.ProseMirror').first();
      await expect(field).toBeVisible();
      // On a phone the open window is over the tabs.
      if (await compose.count()) await demo.getByRole('button', { name: 'Minimise' }).click();
      await demo.getByRole('tab', { name: 'HTML' }).click();
      await expect(demo.getByRole('tabpanel', { name: 'HTML' })).toContainText('<p');
    }
    await demo.getByRole('tab', { name: 'Code' }).click();
    await expect(demo.getByRole('tabpanel', { name: 'Code' })).toContainText(/ipikit/);
    await demo.getByRole('button', { name: 'Copy code', exact: true }).click();
    await expect(demo.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await copied(page)).toBe(codeOf(name));
    if (live) await demo.getByRole('tab', { name: 'Preview' }).click();
    await expectNoSeriousA11yIssues(page, name);
    // Nothing makes the page itself scroll sideways.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
  });

test('the list of demos leads to all of them', async ({ page }) => {
  await page.goto(`${SITE}/demos`);
  const links = page.locator('.demo-list a');
  await expect(links).toHaveCount(pages.length);
  await links.filter({ hasText: 'Toolbar colour' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('toolbar colour');
});

test('the header leads from the docs to the features, the demos and the rest', async ({
  page,
  isMobile,
}) => {
  test.skip(Boolean(isMobile), 'the links are inside the menu of a phone');
  await page.goto(`${SITE}/demos`);
  await expect(page.locator('.navbar__items').first().locator('.navbar__link')).toHaveText([
    'Docs',
    'Features',
    'Demos',
    'Playground',
    'API',
    'Storybook',
  ]);
  const outside = page.locator('.navbar__items--right');
  await expect(outside.getByRole('link', { name: 'npm' })).toHaveAttribute(
    'href',
    'https://www.npmjs.com/package/lipikit',
  );
  await expect(outside.getByRole('link', { name: 'GitHub' })).toBeVisible();
});

test('the mail window opens, shrinks, keeps its draft and is sent', async ({ page }) => {
  await page.goto(`${SITE}/demos/designs/mail-compose`);
  const compose = page.getByRole('button', { name: 'Compose' });
  await compose.click();
  const mail = page.getByRole('dialog', { name: 'New message' });
  await expect(mail.getByRole('textbox', { name: 'To' })).toBeFocused();
  const view = page.viewportSize()!;
  const box = (await mail.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(view.height);
  expect(box.x + box.width).toBeGreaterThan(view.width - 48);

  const field = mail.getByRole('textbox', { name: 'Message' });
  await field.fill('Hello there');
  await field.getByText('Hello there').hover();
  await expect(page.locator('[data-part="drag-handle"]')).toHaveCount(0);
  await mail.getByRole('button', { name: 'Minimise' }).click();
  await expect(field).toBeHidden();
  await mail.getByRole('button', { name: 'Show the message' }).click();
  await mail.getByRole('button', { name: 'Close, and keep the draft' }).click();
  await expect(mail).toHaveCount(0);
  await expect(compose).toBeFocused();
  await compose.click();
  await expect(field).toHaveText('Hello there');

  await mail.getByRole('textbox', { name: 'To' }).fill('ada@example.com');
  await mail.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Sent to ada@example.com.')).toBeVisible();
});

test('a reply is written, dropped and added', async ({ page }) => {
  await page.goto(`${SITE}/demos/designs/reply-box`);
  const field = page.getByRole('textbox', { name: 'Your reply' });
  const demo = page.locator('.demo-stage');
  const reply = demo.getByRole('button', { name: 'Reply', exact: true });
  await expect(reply).toBeDisabled();
  await field.fill('Not this');
  await demo.getByRole('button', { name: 'Cancel' }).click();
  await expect(field).toHaveText('');
  await field.fill('Yes, please');
  await reply.click();
  await expect(demo.locator('article')).toHaveCount(2);
  await expect(demo.locator('article').last()).toHaveText('Yes, please');
  await expect(field).toHaveText('');
});

test('the drag handle is turned on and off, and the text stays', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'dragging is for the mouse');
  await page.goto(`${SITE}/demos/designs/drag-handle`);
  const line = page.locator('.demo-stage').getByText('Charger');
  const grip = page.locator('[data-part="drag-handle"]');
  await line.hover();
  await expect(grip).toBeVisible();
  await page.getByRole('checkbox', { name: 'Drag handle' }).uncheck();
  await line.click();
  await expect(grip).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Drag handle' }).check();
  await line.hover();
  await expect(grip).toBeVisible();
});

test('the groups of the demos are under Demos in the sidebar', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'the sidebar is inside the menu of a phone');
  await page.goto(`${SITE}/demos/start/presets`);
  const demos = page.locator('.theme-doc-sidebar-menu > li');
  await expect(demos).toHaveCount(1);
  await expect(demos.getByRole('button', { name: 'Theme' })).toBeVisible();
  await expect(demos.locator(':scope > div a')).toHaveText('Demos');
});

test('the toolbar and its menu stay below the header of the site', async ({ page }) => {
  await page.goto(`${SITE}/demos/start/presets`);
  const header = (await page.locator('nav.navbar').boundingBox())!;
  const toolbar = page.locator('.demo [data-part="toolbar"]').first();
  const more = toolbar.getByRole('button', { name: 'Insert and more tools' });
  const menu = page.locator('.lipikit-menu-more');
  // Low on the screen, so that the menu has to open upwards.
  await more.evaluate((element) => {
    scrollBy({ top: element.getBoundingClientRect().top - innerHeight + 120, behavior: 'instant' });
  });
  await more.click();
  await expect(menu).toBeVisible();
  const box = (await menu.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(header.height);
  // No taller than its own limit, `min(24rem, 48dvh)`, however much room there is.
  const limit = Math.min(384, page.viewportSize()!.height * 0.48);
  expect(box.height).toBeLessThanOrEqual(Math.ceil(limit));
  await page.keyboard.press('Escape');

  // Scrolled past the top of the editor, the toolbar stops under the header.
  await toolbar.evaluate((element) => {
    scrollBy({ top: element.getBoundingClientRect().top + 40, behavior: 'instant' });
  });
  await expect
    .poll(async () => (await toolbar.boundingBox())!.y)
    .toBeGreaterThanOrEqual(header.height - 1);

  // Over the whole window there is no header to stop under.
  const inBar = toolbar.getByRole('button', { name: 'Full screen' });
  if (await inBar.count()) await inBar.click();
  else {
    await more.click();
    await row(menu, 'Full screen').click();
  }
  await expect.poll(async () => (await toolbar.boundingBox())!.y).toBeLessThan(header.height / 2);
});

for (const name of ['theme/site-colours', 'theme/every-part', 'designs/reply-box'])
  test(`the demo ${name} is shown in dark, whatever the page is`, async ({ page }) => {
    await page.goto(`${SITE}/demos/${name}`);
    const root = page.locator('.demo .lipikit-root').last();
    const background = () => root.evaluate((element) => getComputedStyle(element).backgroundColor);
    await expect(root).toBeVisible();
    const light = await background();
    await page.getByRole('button', { name: 'Show it in dark' }).click();
    await expect.poll(background).not.toBe(light);
    await page.getByRole('button', { name: 'Show it in light' }).click();
    await expect.poll(background).toBe(light);
  });

test('a menu leaves the coloured corners of the editor as they are', async ({ page }) => {
  await page.goto(`${SITE}/demos/theme/every-part`);
  const status = page.locator('.demo [data-part="status-bar"]');
  const corner = () =>
    status.evaluate((element) => parseFloat(getComputedStyle(element).borderBottomLeftRadius));
  const before = await corner();
  expect(before).toBeGreaterThan(0);
  await page.locator('.demo [data-part="toolbar"] [aria-haspopup]').first().click();
  await expect(page.locator('.demo [data-floating-ui-portal] [aria-label]').first()).toBeVisible();
  expect(await corner()).toBe(before);
});

test('the playground changes every colour, and writes the code for it', async ({ page }) => {
  await page.goto(`${SITE}/playground`);
  const toolbar = page.locator('[data-part="toolbar"]').first();
  await expect(toolbar).toBeVisible();
  const before = await toolbar.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.getByLabel('Toolbar, light').fill('#1e3a8a');
  await page.getByLabel('Toolbar, dark').fill('#172554');
  await page.getByLabel('Button corners').fill('999px');
  const code = page.locator('main');
  await expect(code).toContainText("toolbar: { light: '#1e3a8a', dark: '#172554' }");
  await expect(code).toContainText('--lipikit-toolbar-bg: #1e3a8a;');
  await expect(code).toContainText("'button-radius': '999px'");
  const now = () => toolbar.evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect.poll(now).not.toBe(before);
  await expectNoSeriousA11yIssues(page, 'playground');
  await page.getByRole('button', { name: 'Default', exact: true }).click();
  await expect.poll(now).toBe(before);
  await expect(code).not.toContainText('--lipikit-');
});
