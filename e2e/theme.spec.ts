import { expect, type Page } from '@playwright/test';

import { bar, expectNoSeriousA11yIssues, panel, test, text } from './helpers';

const root = (page: Page) => page.locator('[data-part="root"]').first();

/** The colour a part really has, as `#rrggbbaa`, whatever notation the browser reports it in. */
const paint = (page: Page, selector: string, property = 'background-color') =>
  page
    .locator(selector)
    .first()
    .evaluate((element, name) => {
      const context = document.createElement('canvas').getContext('2d')!;
      context.fillStyle = getComputedStyle(element).getPropertyValue(name);
      context.fillRect(0, 0, 1, 1);
      return `#${[...context.getImageData(0, 0, 1, 1).data]
        .map((part) => part.toString(16).padStart(2, '0'))
        .join('')}`;
    }, property);

const open = async (page: Page, { query = '', css = '' } = {}) => {
  await page.goto(`/${query}`);
  await expect(text(page)).toBeVisible();
  if (css) await page.addStyleTag({ content: css });
};
const colors = (value: object, more = '') =>
  `?colors=${encodeURIComponent(JSON.stringify(value))}${more}`;

const SITE = `
  :root { --lipikit-background: #fffbeb; --lipikit-foreground: #1c1917;
    --lipikit-primary: #0f766e; --lipikit-border: #fcd34d; }
  [data-theme='dark'] { --lipikit-background: #0c1a2b; --lipikit-foreground: #e2e8f0;
    --lipikit-primary: #facc15; --lipikit-border: #1e3a5f; }`;

test('nothing set, the usual colours stay', async ({ page }) => {
  await open(page);
  expect(await paint(page, '[data-part="root"]')).toBe('#ffffffff');
  expect(await paint(page, '[data-part="toolbar"]')).toBe('#f6f5f9ff');
  expect(await paint(page, '[data-part="toolbar"]', 'border-bottom-color')).toBe('#e3e1eaff');
  await open(page, { query: '?theme=dark' });
  expect(await paint(page, '[data-part="root"]')).toBe('#13111bff');
  expect(await paint(page, '[data-part="toolbar"]')).toBe('#181522ff');
});

for (const [theme, background, border, primary] of [
  ['light', '#fffbebff', '#fcd34dff', '#0f766eff'],
  ['dark', '#0c1a2bff', '#1e3a5fff', '#facc15ff'],
] as const)
  test(`the colours of the site reach every part (${theme})`, async ({ page }) => {
    await open(page, { query: `?theme=${theme}`, css: SITE });
    expect(await paint(page, '[data-part="root"]')).toBe(background);
    expect(await paint(page, '[data-part="root"]', 'border-top-color')).toBe(border);
    const toolbar = await paint(page, '[data-part="toolbar"]');
    expect(toolbar).not.toBe(background);
    expect(toolbar).not.toBe(theme === 'light' ? '#f6f5f9ff' : '#181522ff');

    await bar(page).getByRole('button', { name: 'Link', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await paint(page, '.lipikit-button-primary')).toBe(primary);
    // White on teal, black on yellow.
    expect(await paint(page, '.lipikit-button-primary', 'color')).toBe(
      theme === 'light' ? '#ffffffff' : '#000000ff',
    );
    await expectNoSeriousA11yIssues(page, `the link window (${theme})`);
    await page.keyboard.press('Escape');
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await expectNoSeriousA11yIssues(page, `the + menu (${theme})`);
  });

test('one editor has its own colours, for light and for dark', async ({ page }) => {
  const own = {
    background: { light: '#f0fdf4', dark: '#052e16' },
    toolbar: { light: '#14532d', dark: '#bbf7d0' },
  };
  await open(page, { query: colors(own) });
  expect(await paint(page, '[data-part="root"]')).toBe('#f0fdf4ff');
  expect(await paint(page, '[data-part="toolbar"]')).toBe('#14532dff');
  expect(await paint(page, '[data-part="toolbar"] .lipikit-button', 'color')).toBe('#ffffffff');
  await expectNoSeriousA11yIssues(page, 'a dark toolbar on a light page');
  await open(page, { query: colors(own, '&theme=dark') });
  expect(await paint(page, '[data-part="root"]')).toBe('#052e16ff');
  expect(await paint(page, '[data-part="toolbar"]')).toBe('#bbf7d0ff');
  expect(await paint(page, '[data-part="toolbar"] .lipikit-button', 'color')).toBe('#000000ff');
  await expectNoSeriousA11yIssues(page, 'a light toolbar on a dark page');
});

test('every part takes a colour of its own', async ({ page }) => {
  await open(page, {
    css: `:root { --lipikit-content-bg: #010203; --lipikit-status-bg: #020304;
      --lipikit-status-text: #f1f2f3; --lipikit-input-bg: #030405; --lipikit-dialog-bg: #040506;
      --lipikit-popover-bg: #050607; --lipikit-popover-border: #060708;
      --lipikit-toolbar-border: #070809; --lipikit-button-active-bg: #08090a;
      --lipikit-content-padding: 40px; }`,
  });
  expect(await paint(page, '[data-part="scroller"]')).toBe('#010203ff');
  expect(await paint(page, '[data-part="status-bar"]')).toBe('#020304ff');
  expect(await paint(page, '[data-part="status-bar"]', 'color')).toBe('#f1f2f3ff');
  expect(await paint(page, '[data-part="toolbar"]', 'border-bottom-color')).toBe('#070809ff');
  await expect(text(page)).toHaveCSS('padding-left', '40px');
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  expect(await paint(page, '[data-part="menu"]')).toBe('#050607ff');
  expect(await paint(page, '[data-part="menu"]', 'border-top-color')).toBe('#060708ff');
  await page.keyboard.press('Escape');
  await bar(page).getByRole('button', { name: 'Link', exact: true }).click();
  expect(await paint(page, '[data-part="dialog"]')).toBe('#040506ff');
  expect(await paint(page, '.lipikit-input-box')).toBe('#030405ff');
});

test('the nearest light or dark around the editor is the one that counts', async ({ page }) => {
  await open(page);
  const wrap = (around: string) =>
    root(page).evaluate((element, attributes) => {
      element.setAttribute('data-theme', 'inherit');
      const parent = document.querySelector('main')!;
      parent.removeAttribute('class');
      parent.removeAttribute('data-bs-theme');
      const [name, value] = attributes.split('=') as [string, string];
      parent.setAttribute(name, value);
    }, around);
  // A page that says nothing is a light one. The bundler rewrites light-dark(), which has no
  // value of its own there.
  await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  await wrap('class=plain');
  expect(await paint(page, '[data-part="root"]')).toBe('#ffffffff');
  await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
  await wrap('class=dark');
  expect(await paint(page, '[data-part="root"]')).toBe('#13111bff');
  await wrap('data-bs-theme=dark');
  expect(await paint(page, '[data-part="root"]')).toBe('#13111bff');
  await page.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
  await wrap('class=light');
  expect(await paint(page, '[data-part="root"]')).toBe('#ffffffff');
});

test('a text colour is checked against the colour that is really behind it', async ({ page }) => {
  const custom = async () => {
    await text(page).locator('p').first().click();
    const colours = await panel(page, 'Text colour', 'Text colours');
    await colours.getByRole('button', { name: 'More colours' }).click();
    await colours.getByRole('textbox', { name: 'Colour value' }).fill('#767676');
    return colours.getByRole('status');
  };
  await open(page);
  await expect(await custom()).toContainText('Readable in both themes');
  await open(page, {
    query: colors({ background: { light: 'oklch(0.75 0.02 90)', dark: 'oklch(0.18 0 0)' } }),
  });
  await expect(await custom()).toContainText('light theme');
});
