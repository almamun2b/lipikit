import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

import {
  bar,
  begin,
  caret,
  expectNoSeriousA11yIssues,
  press,
  stored,
  storedNot,
  test,
  text,
} from './helpers';

// What stands around the text: the link card, focus mode, an editor in place, contrast, leaving.

const LINKED = '<p>See <a href="https://example.com/page">this page</a> now.</p>';

test('a link shows where it goes, and is copied, changed and removed', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
  await begin(page, LINKED);
  await expect(page.locator('.lipikit-bubble-link')).toBeHidden();
  await caret(page, 'Home');
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
  const card = page.locator('.lipikit-bubble-link');
  await expect(card.getByRole('link', { name: 'Open: https://example.com/page' })).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'link card');
  if (browserName === 'chromium') {
    await card.getByRole('button', { name: 'Copy the address' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'was copied' })).toBeVisible();
  }
  await card.getByRole('button', { name: 'Change the link' }).click();
  await expect(page.getByRole('textbox', { name: 'Address' })).toHaveValue(
    'https://example.com/page',
  );
  await page.keyboard.press('Escape');
  await card.getByRole('button', { name: 'Remove' }).click();
  await storedNot(page, '<a ');
  await expect(card).toBeHidden();
});

test('Ctrl+click opens a link; a plain click only puts the cursor there', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'there is no Ctrl key');
  await page.addInitScript(() => {
    window.open = (address) => {
      document.title = `opened ${String(address)}`;
      return null;
    };
  });
  await begin(page, LINKED);
  const link = text(page).locator('a');
  await link.click();
  expect(await page.title()).not.toContain('opened');
  await link.click({ modifiers: ['Control'] });
  await expect(page).toHaveTitle('opened https://example.com/page');
});

test('Alt+F10 goes to the toolbar and Escape comes back', async ({ page }) => {
  await begin(page, '<p>words</p>');
  await caret(page, 'End');
  await page.keyboard.press('Alt+F10');
  await expect(bar(page).locator(':focus')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(bar(page).locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(text(page)).toBeFocused();
  await page.keyboard.type('!');
  await stored(page, 'words!');
});

test('the focus mode shows only the text', async ({ page }) => {
  await begin(page, '<p>words</p>');
  await press(page, 'Focus mode');
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator('[data-part="status-bar"]')).toHaveCount(0);
  await expect(text(page)).toBeFocused();
  await expectNoSeriousA11yIssues(page, 'focus mode');
  const leave = await page.getByRole('button', { name: 'Leave focus mode' }).boundingBox();
  expect(leave!.y).toBeLessThan(40);
  await page.getByRole('button', { name: 'Leave focus mode' }).click();
  await expect(bar(page)).toBeVisible();

  await press(page, 'Focus mode');
  await expect(bar(page)).toHaveCount(0);
  await expect(text(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bar(page)).toBeVisible();
  await expect(page.locator('[data-fullscreen]')).toHaveCount(0);
});

test('an editor in place has its bar only while it is used', async ({ page }) => {
  await page.goto('/?inline');
  await expect(text(page)).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  await text(page).locator('p').first().click();
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toBeInViewport({ ratio: 0.9 });
  await expectNoSeriousA11yIssues(page, 'inline');
  await page.keyboard.press('ControlOrMeta+a');
  await bar(page).getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(bar(page)).toBeVisible();
  await stored(page, '<strong>Every tool');
  await page.evaluate(() => {
    (document.activeElement as HTMLElement).blur();
  });
  await expect(bar(page)).toHaveCount(0);
});

for (const query of ['?contrast', '?contrast&theme=dark'])
  test(`high contrast reaches 7:1 (${query})`, async ({ page }) => {
    await page.goto(`/${query}`);
    await expect(text(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .include('[data-part="root"]')
      .withRules(['color-contrast-enhanced'])
      .analyze();
    expect(violations.flatMap(({ nodes }) => nodes.map((node) => node.html))).toEqual([]);
  });

test('the contrast setting of the system is followed', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'it does not know the setting');
  const border = () =>
    page
      .locator('[data-part="root"]')
      .evaluate((root) => getComputedStyle(root).getPropertyValue('--lipikit-color-text'));
  await page.goto('/');
  const usual = await border();
  await page.emulateMedia({ contrast: 'more' });
  expect(await border()).not.toBe(usual);
});

test('leaving with changes asks first, and not without', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones do not ask');
  await page.goto('/?warn');
  await expect(text(page)).toBeVisible();
  let asked = 0;
  page.on('dialog', (dialog) => {
    asked += 1;
    void dialog.accept();
  });
  await text(page).click();
  await page.goto('/?warn');
  expect(asked).toBe(0);
  await text(page).click();
  await page.keyboard.type('new');
  await page.goto('/');
  expect(asked).toBe(1);
});

test('the colours of a theme reach the text', async ({ page }) => {
  await page.goto('/');
  const accent = await page.locator('[data-part="root"]').evaluate((root) => {
    (root as HTMLElement).style.setProperty('--lipikit-color-accent-text', 'rgb(1, 2, 3)');
    return getComputedStyle(root.querySelector('.lipikit-content a')!).color;
  });
  expect(accent).toBe('rgb(1, 2, 3)');
});
