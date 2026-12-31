import { expect, type Locator, type Page } from '@playwright/test';

import { bar, begin, press, test, text } from './helpers';

/** Every part gets a colour of its own, so a corner that isn't round is seen. */
const COLOURS = `
  :root {
    --lipikit-root-radius: 16px; --lipikit-menubar-bg: #fde68a; --lipikit-toolbar-bg: #bbf7d0;
    --lipikit-content-bg: #ffffff; --lipikit-status-bg: #ede9fe; --lipikit-root-border: #7c3aed;
  }`;

/** What lies in a corner of the editor and covers its round border. */
const cornersCovered = (root: Locator) =>
  root.evaluate((element) => {
    const frame = element.getBoundingClientRect();
    const corner = parseFloat(getComputedStyle(element).borderTopLeftRadius);
    const found: string[] = [];
    for (const part of element.querySelectorAll('*')) {
      const box = part.getBoundingClientRect();
      const style = getComputedStyle(part);
      if (!box.width || /^(?:transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor))
        continue;
      for (const [name, x, y, round] of [
        ['top left', box.left - frame.left, box.top - frame.top, style.borderTopLeftRadius],
        ['top right', frame.right - box.right, box.top - frame.top, style.borderTopRightRadius],
        [
          'bottom left',
          box.left - frame.left,
          frame.bottom - box.bottom,
          style.borderBottomLeftRadius,
        ],
        [
          'bottom right',
          frame.right - box.right,
          frame.bottom - box.bottom,
          style.borderBottomRightRadius,
        ],
      ] as const)
        if (Math.abs(x) < 3 && Math.abs(y) < 3 && parseFloat(round) < corner - 3)
          found.push(`${name}: ${part.className}`);
    }
    return found;
  });

const root = (page: Page) => page.locator('[data-part="root"]').first();
const whole = async (page: Page) => expect(await cornersCovered(root(page))).toEqual([]);

test('the corners stay round while something is open over the editor', async ({ page }) => {
  await begin(page, '<p>abc</p>');
  await page.addStyleTag({ content: COLOURS });
  await whole(page);
  for (const name of [/Paragraph/, /^Font:/, 'Choose a font size', 'Insert and more tools']) {
    const button = bar(page).getByRole('button', { name });
    if (!(await button.count())) continue;
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await whole(page);
    await page.keyboard.press('Escape');
  }
  await text(page).click();
  await page.keyboard.press('Enter');
  await page.keyboard.type('/');
  await expect(page.locator('[data-part="suggestion-menu"]')).toBeVisible();
  await whole(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+f');
  await expect(page.locator('[data-part="find-panel"]')).toBeVisible();
  await whole(page);
  await page.keyboard.press('Escape');
  await press(page, 'Link');
  await expect(page.getByRole('dialog', { name: 'Link' })).toBeVisible();
  await whole(page);
});

for (const query of [
  '?preset=document',
  '?statusbar=false',
  '?statusbar=false&toolbar=false',
  '?toolbar=false',
  '?form=1',
  '?plugins=1&statusbar=false',
])
  test(`the corners are round with ${query}`, async ({ page }) => {
    await page.goto(`/${query}`);
    await expect(text(page)).toBeVisible();
    await page.addStyleTag({ content: COLOURS });
    await whole(page);
    if (query.includes('form'))
      expect(await cornersCovered(page.locator('[data-part="root"]').nth(1))).toEqual([]);
    if (query.includes('plugins')) {
      await press(page, 'Comments');
      await expect(page.locator('.lipikit-comments')).toBeVisible();
      await whole(page);
    }
  });

/** Opens one after the other what has a list or a panel, and says how far each is from its button. */
async function placesOfMenus(page: Page, side: 'left' | 'right') {
  const places: { name: string; off: number; edge: number }[] = [];
  const openers = bar(page).locator('[aria-haspopup]:visible:not([disabled])');
  const count = await openers.count();
  for (let i = 0; i < count; i += 1) {
    const opener = openers.nth(i);
    const name = (await opener.getAttribute('aria-label')) ?? '';
    // The + is the last button of the bar, and its menu ends where the bar ends.
    if (name === 'Insert and more tools') continue;
    await opener.click();
    const menu = page.locator(
      '[data-floating-ui-portal] :is([data-part="menu"], [data-part="popover"])',
    );
    await expect(menu).toBeVisible();
    places.push(
      await opener.evaluate(
        (element, how) => {
          const field = element.closest('[data-part="split-button"], .lipikit-size') ?? element;
          const over = document
            .querySelector(
              '[data-floating-ui-portal] :is([data-part="menu"], [data-part="popover"])',
            )!
            .getBoundingClientRect();
          return {
            name: how.name,
            off: Math.round(over[how.side] - field.getBoundingClientRect()[how.side]),
            edge: Math.round(how.side === 'left' ? innerWidth - over.right : over.left),
          };
        },
        { side, name },
      ),
    );
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  }
  return places;
}

const INSERT = 'color highlight align | bulletList orderedList | image video audio table';
for (const [dir, toolbar] of [
  ['ltr', ''],
  ['rtl', ''],
  ['ltr', INSERT],
  ['rtl', INSERT],
] as const)
  test(`every list starts where its button starts (${dir} ${toolbar})`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(`/?dir=${dir}${toolbar ? `&toolbar=${toolbar}` : ''}`);
    await expect(text(page)).toBeVisible();
    const places = await placesOfMenus(page, dir === 'ltr' ? 'left' : 'right');
    expect(places.length).toBeGreaterThan(toolbar && !isMobile ? 5 : 0);
    // Without room it moves back, only until it is 8 px from the edge.
    const wrong = places.filter(({ off, edge }) => Math.abs(off) > 1 && edge !== 8);
    expect(wrong).toEqual([]);
    expect(places.filter(({ edge }) => edge < 8)).toEqual([]);
  });

test('the focus is around the whole field, with its icon', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'on a phone both are in the + menu');
  await begin(page, '<p>abc</p>', '?toolbar=fontFamily fontSize source');
  const ring = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const { boxShadow, outlineStyle, outlineColor } = getComputedStyle(element);
      const outlined = outlineStyle !== 'none' && outlineColor !== 'rgba(0, 0, 0, 0)';
      return boxShadow !== 'none' || outlined;
    });
  await bar(page).getByRole('button', { name: /^Font/ }).first().click();
  await expect(page.getByRole('combobox', { name: 'Search fonts' })).toBeFocused();
  expect(await ring('.lipikit-search')).toBe(true);
  expect(await ring('.lipikit-search-input')).toBe(false);
  await page.keyboard.press('Escape');
  await bar(page).getByRole('textbox', { name: 'Font size in pixels' }).focus();
  expect(await ring('.lipikit-size')).toBe(true);
  expect(await ring('.lipikit-size-input')).toBe(false);
});
