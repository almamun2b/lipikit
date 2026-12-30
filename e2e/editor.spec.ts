import { expect, type Locator, type Page } from '@playwright/test';

import {
  bar,
  begin,
  caret,
  expectNoSeriousA11yIssues,
  panel,
  press,
  scroller,
  settled,
  stored,
  storedIs,
  storedNot,
  test,
  text,
} from './helpers';

// Every tool of the editor: what it does to the HTML, from the toolbar or the + menu (whichever
// the width leaves it in) and by keyboard.

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1000;
const all = (page: Page) => caret(page, 'ControlOrMeta+a');

test('bold, italic, underline and strikethrough sit together', async ({ page }) => {
  await begin(page, '<p>Hello world</p>');
  await all(page);
  for (const [name, tag] of [
    ['Bold', 'strong'],
    ['Italic', 'em'],
    ['Underline', 'u'],
    ['Strikethrough', 's'],
  ] as const) {
    await press(page, name);
    await stored(page, `<${tag}>`);
  }
});

test('text is aligned four ways, from one button and by keyboard', async ({ page }) => {
  await begin(page, '<p>Hello world</p>');
  for (const [name, side] of [
    ['Align center', 'center'],
    ['Align right', 'right'],
    ['Justify', 'justify'],
    ['Align left', 'left'],
  ] as const) {
    await press(page, 'Align', { list: 'Alignment', name });
    await stored(page, `text-align: ${side}`);
  }
  await page.keyboard.press('ControlOrMeta+Shift+j');
  await stored(page, 'text-align: justify');
});

test('the align button aligns at once, and its arrow lists every side', async ({ page }) => {
  test.skip(!wide(page), 'it is in the + menu');
  await begin(page, '<p>Hello world</p>');
  const button = bar(page).getByRole('button', { name: /^(Align|Justify).*Press/ });
  // Its icon is the side ticked in the list.
  const shows = async (side: string) => {
    await expect(button).toHaveAccessibleName(new RegExp(`^${side}\\.`));
    const drawing = (tool: Locator) => tool.locator('svg').first().innerHTML();
    const icon = await drawing(button);
    await bar(page).getByRole('button', { name: 'Alignment' }).click();
    const ticked = page.getByRole('menuitem').and(page.locator('[aria-current=true]'));
    await expect(ticked).toHaveText(new RegExp(`^${side}`));
    expect(await drawing(ticked)).toBe(icon);
    await page.keyboard.press('Escape');
  };
  await shows('Align left');
  await button.click();
  await stored(page, 'text-align: center');
  await shows('Align center');
  await button.click();
  await storedNot(page, 'text-align: center');
  await shows('Align left');
  // A press goes to the side that was chosen last.
  await press(page, 'Align', { list: 'Alignment', name: 'Justify' });
  await shows('Justify');
  await button.click();
  await storedNot(page, 'justify');
  await button.click();
  await stored(page, 'text-align: justify');
});

test('lists take their bullets and numbers, each level its own', async ({ page }) => {
  await begin(page, '<p>One</p>');
  await press(page, 'Numbered list', { list: 'Number styles', name: 'Small Roman numerals' });
  await stored(page, /<ol style="list-style-type: lower-roman;?">/);
  await caret(page, 'End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Two');
  await page.keyboard.press('Tab');
  await stored(page, /<ol[^>]*><li><p>One<\/p><ol/);
  // Only the inner list changes.
  await press(page, 'Numbered list', { list: 'Number styles', name: 'Bengali numbers' });
  await stored(page, /lower-roman[^>]*><li><p>One<\/p><ol[^>]*bengali/);
  await page.keyboard.press('Shift+Tab');
  await stored(page, /One<\/p><\/li><li><p>Two/);

  await begin(page, '<p>One</p>');
  await press(page, 'Bulleted list', { list: 'Bullet styles', name: 'Square' });
  await stored(page, /<ul style="list-style-type: square;?">/);
  await press(page, 'Checklist');
  await stored(page, 'data-type="taskList"');
});

test('indent moves a paragraph in, and back with Backspace', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await press(page, 'Increase indent');
  await stored(page, 'data-indent="1"');
  await expect(text(page)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+]');
  await stored(page, 'data-indent="2"');
  await press(page, 'Decrease indent');
  await stored(page, 'data-indent="1"');
  await caret(page, 'Home');
  await page.keyboard.press('Backspace');
  await storedIs(page, '<p>Hello</p>');
});

test('line height and reading direction go on the paragraph', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await press(page, 'Line height', { list: 'Line height', name: '1.75' });
  await stored(page, 'line-height: 1.75');
  await press(page, 'Line height', { list: 'Line height', name: 'Default' });
  await storedNot(page, 'line-height');
  await press(page, 'Right to left');
  await stored(page, 'dir="rtl"');
  await press(page, 'Left to right');
  await storedNot(page, 'dir=');
});

test('text and highlight take a theme colour or one of your own', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await all(page);
  await (
    await panel(page, 'Text colour', 'Text colours')
  )
    .getByRole('button', { name: 'Blue' })
    .click();
  await stored(page, 'color: var(--lipikit-ink-blue)');

  await (
    await panel(page, 'Highlight', 'Highlight colours')
  )
    .getByRole('button', { name: 'Yellow' })
    .click();
  await stored(page, 'background-color: var(--lipikit-mark-yellow)');

  const own = await panel(page, 'Text colour', 'Text colours');
  await own.getByRole('button', { name: 'More colours' }).click();
  await own.getByRole('slider', { name: 'Saturation and brightness' }).press('ArrowLeft');
  await own.getByRole('combobox', { name: 'Colour format' }).selectOption('rgb');
  await own.getByRole('textbox', { name: 'Colour value' }).fill('#101010');
  await expect(own.getByRole('status')).toContainText('dark theme');
  await own.getByRole('button', { name: 'Use this colour' }).click();
  await stored(page, /color: (#101010|rgb\(16, 16, 16\))/);
  await (
    await panel(page, 'Text colour', 'Text colours')
  )
    .getByRole('button', { name: 'Default colour' })
    .click();
  await expect.poll(() => page.getByTestId('output').textContent()).not.toMatch(/101010|rgb\(/);
});

test('a link gets its words, title and window', async ({ page }) => {
  await begin(page, '<p>Read our guide today</p>');
  await caret(page, 'ControlOrMeta+Home');
  await page.keyboard.press('ControlOrMeta+k');
  const dialog = page.getByRole('dialog', { name: 'Add a link' });
  await dialog.getByLabel('Address').fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Add link' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByLabel('Address').fill('example.com');
  await dialog.getByLabel('Text to display').fill('Here:');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await stored(page, '<a href="https://example.com">Here:</a>Read our');

  // Again on the same link: everything is filled in.
  await caret(page, 'ArrowLeft');
  await press(page, 'Link');
  const change = page.getByRole('dialog', { name: 'Change the link' });
  await expect(change.getByLabel('Address')).toHaveValue('https://example.com');
  await expect(change.getByLabel('Text to display')).toHaveValue('Here:');
  await expect(change.getByRole('radio', { name: 'Current window' })).toBeChecked();
  await change.getByLabel(/^Title/).fill('A guide');
  await change.getByText('New window').click();
  await change.getByRole('button', { name: 'Save' }).click();
  await stored(page, 'target="_blank"');
  await stored(page, 'title="A guide"');
  await press(page, 'Link');
  await change.getByRole('button', { name: 'Remove' }).click();
  await storedIs(page, '<p>Here:Read our guide today</p>');
});

test('a table is drawn on a grid, and its cells are merged', async ({ page }) => {
  await begin(page, '<p></p>');
  const grid = await panel(page, 'Table', 'Table size');
  await expect(grid.getByRole('button', { name: '1 by 1', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(text(page).locator('tr')).toHaveCount(2);
  await expect(text(page).locator('th')).toHaveCount(2);
  await text(page).locator('th').nth(0).click();
  await page.keyboard.type('Head');
  await page.getByRole('button', { name: 'Add row above' }).click();
  await expect(text(page).locator('tr')).toHaveCount(3);
  const cells = text(page).locator('tr').nth(2).locator('td');
  await cells.nth(0).click();
  await cells.nth(1).click({ modifiers: ['Shift'] });
  await page.getByRole('button', { name: 'Merge cells' }).click();
  await stored(page, 'colspan="2"');
});

test('a picture is changed by its link, and keeps its place', async ({ page }) => {
  await begin(
    page,
    '<figure data-kind="mediaImage" data-align="left"><img src="/pictures/wide.svg" alt="Books" width="240" height="150"><figcaption>Note</figcaption></figure><p>End</p>' +
      '<p>Room for the menu on a phone.</p>'.repeat(8),
  );
  const picture = text(page).locator('figure img');
  await picture.click();
  const link = page.getByRole('textbox', { name: 'Image link' });
  await expect(link).toHaveValue('/pictures/wide.svg');
  await link.fill('/no-such-picture.jpg');
  await page.keyboard.press('Enter');
  await expect(page.getByText('There is no picture at this')).toBeVisible();
  await stored(page, 'wide.svg');
  await link.fill('/pictures/tall.svg');
  await page.keyboard.press('Enter');
  await stored(page, 'src="/pictures/tall.svg"');
  await stored(page, 'width="240"');
  await stored(page, 'data-align="left"');
  await stored(page, '<figcaption>Note</figcaption>');
  // As tall as the new picture asks for, not cropped to the old shape.
  const shape = await picture.evaluate((image: HTMLImageElement) => [
    image.naturalWidth / image.naturalHeight,
    image.width / image.height,
  ]);
  expect(shape[0]).toBeCloseTo(shape[1] ?? 0, 1);
  await expect(link).toHaveValue(/tall/);

  // From a field of the menu, one press on the picture selects it again.
  await page.getByRole('textbox', { name: 'Caption' }).fill('New note');
  await picture.click();
  await expect(text(page)).toBeFocused();
  await expect(link).toBeVisible();
  await stored(page, '<figcaption>New note</figcaption>');
});

test('clear formatting keeps the link and the heading', async ({ page }) => {
  await begin(
    page,
    '<h2 style="text-align: center"><strong>Big</strong> <a href="/contact"><em>link</em></a></h2>',
  );
  await all(page);
  await page.keyboard.press('ControlOrMeta+\\');
  await expect
    .poll(async () => (await page.getByTestId('output').textContent())?.replace('<p></p>', ''))
    .toBe('<h2>Big <a href="/contact">link</a></h2>');
});

test('special characters and emoji are searched and put at the cursor', async ({ page }) => {
  await begin(page, '<p>Price: </p>');
  await caret(page, 'End');
  await press(page, 'Special character');
  await page.getByRole('textbox', { name: 'Search characters' }).fill('taka');
  // The list is loaded when the window opens.
  await expect(page.getByRole('status').filter({ hasText: /\d/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await stored(page, '৳');
  await press(page, 'Emoji');
  const dialog = page.getByRole('dialog', { name: 'Emoji' });
  await dialog.getByRole('textbox').fill('rocket');
  await dialog.getByRole('button', { name: 'rocket', exact: true }).click();
  await stored(page, '🚀');
  await press(page, 'Emoji');
  await expect(dialog.getByRole('button', { name: 'Recent', pressed: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'rocket', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(text(page)).toBeFocused();
});

test('the case of letters changes and bold stays', async ({ page }) => {
  await begin(page, '<p>hello <strong>big</strong> world</p>');
  await all(page);
  await press(page, 'Change case', { list: 'Ways to change case', name: 'Title Case' });
  await stored(page, '<p>Hello <strong>Big</strong> World</p>');
  await press(page, 'Change case', { list: 'Ways to change case', name: 'UPPERCASE' });
  await stored(page, '<p>HELLO <strong>BIG</strong> WORLD</p>');
});

test('formatting is copied from one text to the next', async ({ page }) => {
  await begin(page, '<p><strong>Bold</strong></p><p>plain</p>');
  await text(page).locator('strong').click();
  await press(page, 'Copy formatting');
  await expect(page.getByText('Esc cancels')).toBeVisible();
  await text(page)
    .getByText('plain')
    .dblclick({ position: { x: 15, y: 10 } });
  await stored(page, '<p><strong>plain</strong></p>');
  await expect(page.getByText('Esc cancels')).toBeHidden();
});

test('words are found and replaced, all in one step to undo', async ({ page }) => {
  await begin(page, '<p>One cat, two Cats</p><p>concat <em>ca</em>t</p>');
  await page.keyboard.press('ControlOrMeta+f');
  const find = page.getByRole('search', { name: 'Find and replace' });
  await find.getByRole('textbox', { name: 'Find' }).fill('cat');
  await expect(find.getByRole('status')).toHaveText('1 of 4');
  await find.getByRole('button', { name: 'Whole word' }).click();
  await expect(find.getByRole('status')).toHaveText('1 of 2');
  await find.getByRole('textbox', { name: 'Replace with' }).fill('dog');
  await find.getByRole('button', { name: 'All', exact: true }).click();
  await expect(find.getByRole('status')).toHaveText('2 replaced');
  await stored(page, '<p>One dog, two Cats</p><p>concat <em>dog</em></p>');
  await page.keyboard.press('Escape');
  await expect(find).toBeHidden();
  await expect(text(page)).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await stored(page, '<p>One cat, two Cats</p><p>concat <em>ca</em>t</p>');
});

test('the preview shows what the adapter returns, also at phone width', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await press(page, 'Preview');
  const dialog = page.getByRole('dialog', { name: 'Preview' });
  await expect(dialog.getByRole('region')).toContainText('Hello');
  await dialog.getByText('Phone').click();
  await expect
    .poll(async () => (await dialog.getByRole('region').boundingBox())?.width)
    .toBeLessThanOrEqual(375);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('full screen fills the window and keeps every menu on top', async ({ page }) => {
  await begin(page, '<p>Hello</p>');
  await page.keyboard.press('ControlOrMeta+Shift+f');
  const full = page.getByRole('dialog', { name: /full screen/ });
  const size = page.viewportSize();
  await expect
    .poll(() => full.boundingBox())
    .toEqual({ x: 0, y: 0, width: size?.width, height: size?.height });
  await caret(page, 'End');
  await page.keyboard.type(' /call');
  await expect(page.getByRole('option', { name: 'Callout' })).toBeInViewport();
  await page.getByRole('option', { name: 'Callout' }).click();
  await stored(page, 'class="callout"');
  await press(page, 'Emoji');
  await expect(page.getByRole('dialog', { name: 'Emoji' })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(full).toBeVisible();
  await expect(text(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(full).toBeHidden();
  await stored(page, 'Hello');
});

test('the accessibility check finds problems and goes to them', async ({ page }) => {
  await begin(
    page,
    '<h2>Start</h2><h4>Too deep</h4><p><a href="/contact">click here</a></p><p><span style="color: #ffffff">white</span></p><table><tbody><tr><td><p>a</p></td></tr></tbody></table>',
  );
  await press(page, 'Accessibility check');
  const dialog = page.getByRole('dialog', { name: 'Accessibility check' });
  for (const title of [
    'Heading level skipped',
    'Link text says too little',
    'Text colour is hard to read',
    'Table without headers',
  ])
    await expect(dialog.getByText(title)).toBeVisible();
  await dialog.getByRole('button', { name: /Heading level/ }).click();
  await expect(dialog).toBeHidden();
  await expect(text(page)).toBeFocused();
  await page.keyboard.type('Not ');
  await stored(page, '<h4>Not Too deep</h4>');
});

/** Puts HTML on the clipboard of a paste, as another page would. */
const paste = (page: Page, html: string) =>
  text(page).evaluate((element, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/html', value);
    element.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
    );
  }, html);

test('colours of another page are left behind when pasted', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox ignores the data of a made-up paste');
  await begin(page, '<p></p>');
  await paste(
    page,
    '<p style="line-height: 2"><span style="color: #ff0000">Red</span> <mark style="background-color: #00ff00">marked</mark></p>',
  );
  await stored(page, '<p>Red <mark>marked</mark></p>');
});

const PICTURE = '/pictures/wide.svg';
const LINES = '<p>A line of the article.</p>'.repeat(30);
/** Scrolls the text, so that `target` starts this far below its top edge. */
const bring = (target: Locator, below: number) =>
  target.evaluate((element, room) => {
    const box = element.closest('[data-part="scroller"]');
    if (!box) return;
    const { top } = element.getBoundingClientRect();
    box.scrollTop += top - box.getBoundingClientRect().top - room;
  }, below);

/** The menu lies inside what is in view of the text: no bar and no edge cuts it. */
async function inside(page: Page, menu: Locator, what: string) {
  await expect(menu, what).toBeVisible();
  await expect
    .poll(
      async () => {
        const box = await menu.boundingBox();
        const view = await scroller(page).boundingBox();
        const height = page.viewportSize()?.height ?? 0;
        if (!box || !view) return 'no box';
        const out = {
          top: Math.max(view.y, 0) - box.y,
          bottom: box.y + box.height - Math.min(view.y + view.height, height),
          left: view.x - box.x,
          right: box.x + box.width - (view.x + view.width),
        };
        return Object.entries(out)
          .filter(([, by]) => by > 1)
          .map(([side, by]) => `${side} by ${String(Math.round(by))}`)
          .join();
      },
      { message: what },
    )
    .toBe('');
}

const menuOf = (field: Locator) =>
  field.locator('xpath=ancestor::div[@data-part="bubble-menu"][1]');

test('the menu of a big block stays inside the text, wherever it is scrolled', async ({ page }) => {
  test.slow();
  const media = (kind: string, inner: string) => `<figure data-kind="${kind}">${inner}</figure>`;
  for (const [what, block, target, field] of [
    [
      'picture',
      media('mediaImage', `<img src="${PICTURE}" alt="Books" width="600" height="1500">`),
      'figure img',
      page.getByRole('textbox', { name: 'Image link' }),
    ],
    [
      'table',
      `<table><tbody>${'<tr><td><p>One</p></td><td><p>Two</p></td></tr>'.repeat(40)}</tbody></table>`,
      'table',
      page.getByRole('button', { name: 'Merge cells' }),
    ],
    [
      'code',
      `<pre><code class="language-javascript">${'let a = 1;\n'.repeat(60)}</code></pre>`,
      'pre',
      page.getByRole('combobox', { name: 'Code language' }),
    ],
  ] as const) {
    await begin(page, `${LINES}${block}${LINES}`);
    const element = text(page).locator(target).first();
    for (const below of [200, 10, -500]) {
      await scroller(page).evaluate((node) => {
        node.scrollIntoView({ block: 'center' });
      });
      await bring(element, below);
      const at = `${what} at ${String(below)}`;
      // A press on the part of the block that is in view.
      const box = await element.boundingBox();
      const view = await scroller(page).boundingBox();
      if (!box || !view) throw new Error('Nothing to press.');
      const top = Math.max(box.y, view.y);
      const height = page.viewportSize()?.height ?? 0;
      const bottom = Math.min(view.y + view.height, box.y + box.height, height);
      await page.mouse.click(box.x + Math.min(60, box.width / 3), top + (bottom - top) * 0.7);
      await inside(page, menuOf(field.first()), at);
    }
    // It goes away with its block, and comes back with it.
    await bring(element, 2500);
    await expect(field.first()).toBeHidden();
    await bring(element, 10);
    if (what === 'picture') await inside(page, menuOf(field.first()), `${what} again`);
  }
});

test('the menu of a small picture never hides it', async ({ page }) => {
  test.skip(!wide(page), 'no room beside it');
  // Too little text for a menu above or below the picture.
  await begin(
    page,
    `<figure data-kind="mediaImage" data-align="left"><img src="${PICTURE}" alt="Books" width="240" height="150"></figure><p>End</p>`,
  );
  const picture = text(page).locator('figure img');
  await picture.click();
  const menu = menuOf(page.getByRole('textbox', { name: 'Image link' }));
  await inside(page, menu, 'beside a small picture');
  const [box, over] = [await picture.boundingBox(), await menu.boundingBox()];
  expect(over?.x).toBeGreaterThan((box?.x ?? 0) + (box?.width ?? 0));
});

test('a click on a picture leaves the text where it is', async ({ page }) => {
  await begin(
    page,
    `<p>Start</p><figure data-kind="mediaImage"><img src="${PICTURE}" alt="Books" width="300" height="200"></figure>${LINES}${LINES}`,
  );
  await caret(page, 'ControlOrMeta+End');
  // The cursor is at the end, and the focus somewhere else, as after a save.
  await text(page).evaluate((element) => {
    element.blur();
    getSelection()?.removeAllRanges();
  });
  const picture = text(page).locator('figure img');
  await bring(picture, 40);
  await page.waitForTimeout(300);
  const before = await scroller(page).evaluate((element) => element.scrollTop);
  await picture.click({ delay: 100 });
  await expect(page.getByRole('textbox', { name: 'Image link' })).toBeVisible();
  await settled(page);
  expect(await scroller(page).evaluate((element) => element.scrollTop)).toBe(before);
});

test('a list from Word arrives as a list', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox ignores the data of a made-up paste');
  await begin(page, '<p></p>');
  await text(page).locator('p').click();
  const item = (words: string) =>
    `<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·</span>${words}</p>`;
  await paste(page, item('ink') + item('paper'));
  await stored(page, '<ul><li><p>ink</p></li><li><p>paper</p></li></ul>');
});

test('a long article is pasted without a jump to its end', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox ignores the data of a made-up paste');
  await begin(page, '<p></p>');
  const top = () => scroller(page).evaluate((element) => element.scrollTop);
  const pageTop = await page.evaluate(() => scrollY);
  await paste(page, '<p>A pasted line.</p>'.repeat(1500));
  await settled(page);
  expect(await top()).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(pageTop);
  // The cursor is at its end, and typing goes on there.
  await page.keyboard.type(' The end');
  await stored(page, 'A pasted line. The end</p>');
  expect(await top()).toBeGreaterThan(1000);
  // Something short is followed, as always.
  await paste(page, '<p>Short</p>');
  await settled(page);
  await expect(text(page).getByText('Short')).toBeInViewport();
});

for (const theme of ['light', 'dark']) {
  test(`the toolbar, the + menu and every window pass axe (${theme})`, async ({ page }) => {
    test.slow();
    await begin(page, '<p>Hello</p>', `?theme=${theme}`);
    const check = (what: string) => expectNoSeriousA11yIssues(page, what);
    await check('page');
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await check('+ menu');
    await page.keyboard.press('Escape');
    for (const [tool, arrow] of [
      ['Text colour', 'Text colours'],
      ['Table', 'Table size'],
    ] as const) {
      await expect(await panel(page, tool, arrow)).toBeVisible();
      await check(tool);
      await page.keyboard.press('Escape');
    }
    for (const tool of [
      'Link',
      'Special character',
      'Emoji',
      'Source code',
      'Preview',
      'Accessibility check',
    ]) {
      await press(page, tool);
      const dialog = page.getByRole('dialog').filter({ visible: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(/Loading/)).toHaveCount(0);
      await check(tool);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
    await press(page, 'Find and replace');
    await check('find');
  });
}

test('the toolbar is one tab stop, and its arrows follow the writing direction', async ({
  page,
}) => {
  await begin(page, '<p>Hello</p>');
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  for (const direction of ['ltr', 'rtl'] as const) {
    await page.evaluate((dir) => (document.documentElement.dir = dir), direction);
    const [onward, back] =
      direction === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    // Back from the text, as a keyboard user gets there.
    await text(page).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Home');
    const start = await focused();
    await page.keyboard.press(onward);
    expect(await focused()).not.toBe(start);
    await page.keyboard.press(back);
    expect(await focused()).toBe(start);
    // Every control, the size field among them, is walked with arrows and left with one Tab.
    await page.keyboard.press('Tab');
    await expect(text(page)).toBeFocused();
  }
});
