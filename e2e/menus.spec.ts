import { expect } from '@playwright/test';

import { begin, expectNoSeriousA11yIssues, stored, test, text } from './helpers';

test('the menubar is walked with the keys', async ({ page }) => {
  await begin(page, '<p>abc</p>', '?preset=document');
  const bar = page.getByRole('menubar');
  await bar.getByRole('menuitem', { name: 'Edit' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(bar.getByRole('menuitem', { name: 'View' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menu', { name: 'View' })).toBeVisible();
  // To the side: the next menu opens.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('menu', { name: 'Insert' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('a tool is run from a menu', async ({ page }) => {
  await begin(page, '<p>abc</p>', '?preset=document');
  await text(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.getByRole('menubar').getByRole('menuitem', { name: 'Format' }).click();
  await page.getByRole('menu', { name: 'Format' }).getByRole('menuitem', { name: /^Bold/ }).click();
  await stored(page, '<p><strong>abc</strong></p>');
});

test('the menubar and an open menu have no serious accessibility issue', async ({ page }) => {
  await begin(page, '<p>abc</p>', '?preset=document');
  await page.getByRole('menubar').getByRole('menuitem', { name: 'Table' }).click();
  await expect(page.getByRole('menu', { name: 'Table' })).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'menubar');
});

const TABLE =
  '<table><tbody><tr><td><p>c</p></td><td><p>d</p></td></tr></tbody></table><p>after</p>';

test('right-click in a table offers the table tools', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'a phone keeps its own menu; the table menu is over the table');
  await begin(page, TABLE);
  await text(page).getByRole('cell', { name: 'c' }).click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Actions here' });
  await expect(menu).toBeVisible();
  // Nothing that can't be used here.
  await expect(menu.getByRole('menuitem', { name: 'Split cell' })).toHaveCount(0);
  await expectNoSeriousA11yIssues(page, 'context menu');
  await menu.getByRole('menuitem', { name: 'Add row below' }).click();
  await expect(text(page).locator('tr')).toHaveCount(2);
  await expect(text(page)).toBeFocused();

  // Outside a table and a link the browser's own menu stays.
  await text(page).getByText('after').click({ button: 'right' });
  await expect(menu).toHaveCount(0);
});

test('the menu key opens it at the cursor, and Escape goes back', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'a phone has no menu key');
  await begin(page, TABLE);
  await text(page).getByRole('cell', { name: 'd' }).click();
  await page.keyboard.press('Shift+F10');
  await expect(page.getByRole('menu', { name: 'Actions here' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(text(page)).toBeFocused();
});
