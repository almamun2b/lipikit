import { expect, type Page } from '@playwright/test';

import { bar, begin, caret, press, row, stored, storedIs, test, text } from './helpers';

const line = async (page: Page, content = '<p>Hello world</p>') => {
  await begin(page, content);
  await caret(page, 'ControlOrMeta+a');
};
const inLine = async (page: Page) => {
  await begin(page, '<p>Hello world</p>');
  await caret(page, 'End');
};

test('inline code, subscript and superscript mark the selection', async ({ page }) => {
  await line(page);
  await press(page, 'Inline code');
  await stored(page, '<code>Hello world</code>');
  await press(page, 'Inline code');
  await press(page, 'Subscript');
  await stored(page, '<sub>Hello world</sub>');
  await press(page, 'Superscript');
  await storedIs(page, '<p><sup>Hello world</sup></p>');
});

test('typed dashes, dots and quotes become their typographic forms', async ({ page }) => {
  await begin(page, '<p></p>');
  await page.keyboard.type('a -- b... "c" (c) ', { delay: 10 });
  await stored(page, 'a — b… “c” ©');
});

test('a line turns into an intro, a heading of each size, and back', async ({ page }) => {
  await inLine(page);
  for (const [name, html] of [
    ['Intro', '<p class="lede">Hello world</p>'],
    ['Title', '<h1>Hello world</h1>'],
    ['Heading', '<h2>Hello world</h2>'],
    ['Subheading', '<h3>Hello world</h3>'],
    ['Small heading', '<h4>Hello world</h4>'],
    ['Text', '<p>Hello world</p>'],
  ] as const) {
    await bar(page)
      .getByRole('button', { name: /, Block type$/ })
      .click();
    await row(page, new RegExp(`^${name}( |$)`)).click();
    await stored(page, new RegExp(`^${html}(<p></p>)?$`));
  }
});

test('quote, callout, code block and divider are added', async ({ page }) => {
  await inLine(page);
  for (const [name, wrapped] of [
    ['Quote', '<blockquote><p>Hello world</p></blockquote>'],
    ['Callout', /^<div[^>]*class="callout"[^>]*><div><p>Hello world<\/p><\/div><\/div>/],
  ] as const) {
    await inLine(page);
    await press(page, name);
    await stored(page, wrapped);
    await press(page, name);
    await stored(page, /^<p>Hello world<\/p>(<p><\/p>)?$/);
  }
  await press(page, 'Code block');
  await stored(page, /<pre><code[^>]*>Hello world<\/code><\/pre>/);
  const language = page.getByRole('combobox', { name: 'Code language' });
  await language.selectOption('typescript');
  await stored(page, 'class="language-typescript"');
  await begin(page, '<p>Above</p>');
  await caret(page, 'End');
  await press(page, 'Divider');
  await stored(page, '<p>Above</p><hr>');
});

test('the / menu adds a block where it is typed', async ({ page }) => {
  await begin(page, '<p></p>');
  await page.keyboard.type('/head');
  const menu = page.locator('[data-part="suggestion-menu"]');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await page.keyboard.type('Made by slash');
  await stored(page, /<h[1-6]>Made by slash<\/h[1-6]>/);
  await page.keyboard.press('Enter');
  await page.keyboard.type('/quo');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await stored(page, '<p>/quo</p>');
});

test('selected words get a menu of their own', async ({ page }) => {
  await line(page);
  const menu = page.locator('[data-part="bubble-menu"].lipikit-bubble-text');
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Bold' }).click();
  await stored(page, '<strong>Hello world</strong>');
  await caret(page, 'End');
  await expect(menu).toBeHidden();
});

test('a block is dragged by its grip to another place', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'dragging is for the mouse; the move tools serve the rest');
  await begin(page, '<p>First</p><p>Second</p><p>Third</p>');
  const paragraph = (name: string) => text(page).locator('p', { hasText: name });
  await paragraph('Third').hover();
  const grip = page.locator('[data-part="drag-handle"]');
  await expect(grip).toBeVisible();
  const from = (await grip.boundingBox())!;
  const to = (await paragraph('First').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 10, to.y + 2, { steps: 10 });
  await page.mouse.up();
  await storedIs(page, '<p>Third</p><p>First</p><p>Second</p>');
});

test('without the grip a block is still moved with its tools', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'a phone shows no grip');
  await begin(page, '<p>First</p><p>Second</p>', '?drag=false');
  await text(page).locator('p', { hasText: 'First' }).hover();
  await text(page).locator('p', { hasText: 'Second' }).click();
  await expect(page.locator('[data-part="drag-handle"]')).toHaveCount(0);
  await press(page, 'Move block up');
  await storedIs(page, '<p>Second</p><p>First</p>');
});

test('the grip is where the line begins, also from right to left', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'the grip is for the mouse');
  for (const [query, side] of [
    ['', 'left'],
    ['?dir=rtl', 'right'],
  ] as const) {
    await begin(page, '<p>First</p>', query);
    await text(page).locator('p').first().hover();
    const grip = (await page.locator('[data-part="drag-handle"]').boundingBox())!;
    const line = (await text(page).boundingBox())!;
    const middle = grip.x + grip.width / 2 - line.x;
    expect(side === 'left' ? middle : line.width - middle, side).toBeLessThan(24);
  }
});

test('spell check can be turned off, and stays off', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await expect(text(page)).toHaveAttribute('spellcheck', 'true');
  await press(page, 'Spell check');
  await expect(text(page)).toHaveAttribute('spellcheck', 'false');
  await page.reload();
  await expect(text(page)).toHaveAttribute('spellcheck', 'false');
});

test('undo and redo walk through the changes, and words are counted', async ({ page }) => {
  await begin(page, '<p></p>');
  await page.keyboard.type('one two three');
  await expect(page.locator('[data-part="status-bar"]')).toContainText('3 words · 1 min read');
  await press(page, 'Undo');
  await expect(text(page)).not.toContainText('three');
  await press(page, 'Redo');
  await expect(text(page)).toContainText('one two three');
});

const TABLE =
  '<table><tbody><tr><th><p>A</p></th><th><p>B</p></th></tr><tr><td><p>c</p></td><td><p>d</p></td></tr></tbody></table><p>after</p>';

test('a cell gets a colour and a place, and the table a look', async ({ page }) => {
  await begin(page, TABLE);
  await text(page).getByText('c', { exact: true }).click();
  const menu = page.locator('[data-part="bubble-menu"].lipikit-bubble-table');
  const choose = async (tool: string, option: string) => {
    await menu.getByRole('button', { name: tool }).click();
    await row(page, option).click();
  };
  await choose('Cell colour', 'Green');
  await stored(page, /<td[^>]*background-color: var\(--lipikit-mark-green\)[^>]*><p>c<\/p>/);
  await choose('Cell alignment', 'Middle');
  await stored(page, 'data-valign="middle"');
  await choose('Table style', 'No borders');
  await stored(page, /<table[^>]*data-style="borderless"/);
  await expect(text(page).locator('table')).toHaveAttribute('data-style', 'borderless');
  await choose('Column width', 'Medium');
  await stored(page, /colwidth="200"/);
});

test('a column is widened by dragging its edge', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'on a phone the column width choices are used');
  await begin(page, TABLE);
  const cell = text(page).getByRole('cell', { name: 'c', exact: true });
  const box = (await cell.boundingBox())!;
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2);
  await expect(page.locator('.column-resize-handle').first()).toBeAttached();
  await page.mouse.down();
  await page.mouse.move(box.x + 150, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await stored(page, /colwidth="1[45]\d"/);
});
