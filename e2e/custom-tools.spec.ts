import { expect, type Page } from '@playwright/test';

import { expectNoSeriousA11yIssues, panel, press, test } from './helpers';

const open = (page: Page, recipe: string) => page.goto(`http://localhost:5175/#${recipe}`);
const body = (page: Page) => page.getByRole('textbox', { name: 'Body' });
const html = (page: Page) => page.getByTestId('html');
const button = (page: Page, name: string) =>
  page.getByRole('toolbar').getByRole('button', { name, exact: true });

test('a button puts in the date, also by its keys', async ({ page }) => {
  await open(page, '01-button');
  await body(page).click();
  await page.keyboard.press('End');
  await button(page, 'Insert today’s date').click();
  await expect(html(page)).toContainText(String(new Date().getFullYear()));
  await page.keyboard.press('Enter');
  await page.keyboard.press('ControlOrMeta+Shift+d');
  await expect(html(page)).toHaveText(/(\d{4}).*<\/p><p>.*\1/);
});

test('a mark is on or off, and says why it can’t be used', async ({ page }) => {
  await open(page, '02-toggle-mark');
  await body(page).getByText('Enter', { exact: true }).dblclick();
  const key = button(page, 'Keyboard key');
  await expect(key).toHaveAttribute('aria-pressed', 'false');
  await key.click();
  await expect(html(page)).toContainText('<kbd>Enter</kbd>');
  await expect(key).toHaveAttribute('aria-pressed', 'true');
  await key.click();
  await expect(html(page)).not.toContainText('<kbd>');
  await body(page).getByText('press').click();
  await expect(page.getByTitle(/Not inside code/)).toBeVisible();
});

test('a list of its own, and a row under the link button', async ({ page }) => {
  await open(page, '03-dropdown');
  await body(page).click();
  await button(page, 'Ready answers').click();
  await page.getByRole('menuitem', { name: 'Solved' }).click();
  await expect(html(page)).toContainText('This is solved now.');
  await expect(body(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('/help');
  await page.getByRole('option', { name: 'Link to our help page' }).click();
  await expect(html(page)).toContainText('<a href="/help">our help page</a>');
  await expect(html(page)).not.toContainText('/help</p>');
});

test('a form checks its fields before it writes', async ({ page }) => {
  await open(page, '04-form');
  await body(page).click();
  await button(page, 'Coupon').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Code').fill('no');
  await dialog.getByRole('button', { name: 'Insert' }).click();
  await expect(dialog.getByText('The code needs 3 to 12 capitals or numbers.')).toBeVisible();
  await dialog.getByLabel('Code').fill('EID25');
  await dialog.getByRole('button', { name: 'Insert' }).click();
  await expect(html(page)).toHaveText('<p>Use <strong>EID25</strong> for 10% off.</p>');
});

test('a window, a panel and a control of its own', async ({ page }) => {
  await open(page, '05-dialog-and-panel');
  await body(page).click();
  await expect(page.getByLabel('Word goal')).toHaveAttribute('value', '0');
  await press(page, 'Contact person');
  await page.getByRole('dialog').getByLabel('Name').fill('Rahima');
  await page.getByRole('dialog').getByRole('button', { name: 'Insert' }).click();
  await expect(html(page)).toContainText('Rahima, Editor');
  await expect(page.getByLabel('Word goal')).toHaveAttribute('value', '2');
  const stickers = await panel(page, 'Sticker', 'All stickers');
  await stickers.getByRole('button', { name: '🚀' }).click();
  await expect(html(page)).toContainText('🚀');
  await expectNoSeriousA11yIssues(page, 'your own parts');
});

test('a product card is put in from the / menu, changed, and speaks Bengali', async ({ page }) => {
  await open(page, '06-product-card');
  await body(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('/product');
  await page.getByRole('option', { name: 'Product card' }).click();
  const dialog = page.getByRole('dialog', { name: 'Product card' });
  await dialog.getByLabel('Name').fill('Cup');
  await dialog.getByLabel('Price').fill('৳ 350');
  await dialog.getByLabel('Address of its page').fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('This address can’t be used.')).toBeVisible();
  await dialog.getByLabel('Address of its page').fill('/shop/cup');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(html(page)).toContainText(
    '<div class="product-card"><a href="/shop/cup">Cup</a><span class="product-card-price">৳ 350</span></div>',
  );
  await expect(html(page)).not.toContainText('/product<');
  await body(page).locator('.product-card-price').click();
  await button(page, 'Product card').click();
  await expect(dialog.getByLabel('Name')).toHaveValue('Cup');
  await dialog.getByLabel('Name').fill('Big cup');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(html(page)).toContainText('>Big cup</a>');
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'বাংলা' }).click();
  await expect(button(page, 'পণ্যের কার্ড')).toBeVisible();
  await expect(page.locator('.product-card')).toContainText('Big cup');
});

test('the status line counts the letters left', async ({ page }) => {
  await open(page, '07-status-item');
  await expect(page.getByText('125 left')).toBeVisible();
  await page.getByRole('textbox', { name: 'Summary' }).click();
  await page.keyboard.type('ab');
  await expect(page.getByText('123 left')).toBeVisible();
});

test('a built-in tool, its keys and its words are replaced', async ({ page }) => {
  await open(page, '08-override');
  await expect(button(page, 'Strong')).toBeVisible();
  await body(page).getByText('About us').dblclick();
  await button(page, 'Link to a page of ours').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Page').fill('https://other.test');
  await dialog.getByRole('button', { name: 'Link' }).click();
  await expect(dialog.getByText('Start with /')).toBeVisible();
  await dialog.getByLabel('Page').fill('/about');
  await dialog.getByRole('button', { name: 'Link' }).click();
  await expect(html(page)).toContainText('<a href="/about">');
  await page.keyboard.press('ControlOrMeta+i');
  await page.keyboard.press('ControlOrMeta+Shift+b');
  await expect(html(page)).toContainText('<strong>');
  await expect(html(page)).not.toContainText('<em>');
});

test('files, a media library and people come from the server', async ({ page }) => {
  await open(page, '09-adapters');
  await body(page).click();
  await page.keyboard.press('End');
  await page.keyboard.type(' @kam');
  await page.getByRole('option', { name: /Kamal Hossain/ }).click();
  await expect(html(page)).toContainText('data-id="u2"');
  await page.keyboard.type('/media');
  await page.getByRole('option', { name: 'From our media' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wide picture' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Insert' }).click();
  await expect(html(page)).toContainText('src="/wide.svg"');
});
