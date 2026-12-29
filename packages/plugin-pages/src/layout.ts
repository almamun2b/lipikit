/** A paper size in millimetres. */
export interface PageSize {
  width: number;
  height: number;
}

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const PAGE_SIZES = {
  A4: { width: 210, height: 297 },
  A5: { width: 148, height: 210 },
  Letter: { width: 215.9, height: 279.4 },
  Legal: { width: 215.9, height: 355.6 },
} satisfies Record<string, PageSize>;

export interface PageSetup {
  /** `A4` (default), `A5`, `Letter`, `Legal`, or your own in millimetres. */
  size?: keyof typeof PAGE_SIZES | PageSize;
  orientation?: 'portrait' | 'landscape';
  /** Millimetres; one number for all sides. */
  margin?: number | Partial<Margins>;
  /** Printed above and below each page. `{page}` and `{pages}` are the page numbers. */
  header?: string;
  footer?: string;
}

export interface Page extends PageSize {
  margin: Margins;
}

const MARGIN = 20;

export function resolvePage({
  size = 'A4',
  orientation = 'portrait',
  margin = MARGIN,
}: PageSetup = {}): Page {
  const { width, height } = typeof size === 'string' ? PAGE_SIZES[size] : size;
  const sides =
    typeof margin === 'number'
      ? { top: margin, right: margin, bottom: margin, left: margin }
      : { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN, ...margin };
  return orientation === 'landscape'
    ? { width: height, height: width, margin: sides }
    : { width, height, margin: sides };
}

// The text of a CSS string, with the page numbers as counters.
const cssContent = (text: string) =>
  text
    .split(/(\{pages?\})/)
    .filter(Boolean)
    .map((part) => {
      if (part === '{page}') return 'counter(page)';
      if (part === '{pages}') return 'counter(pages)';
      // Escaped by code point, so nothing can end the string or the style element.
      return `"${part.replace(/["\\<>\n\r]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)}"`;
    })
    .join(' ');

/**
 * The CSS that gives printed pages their size, margins, header and footer. Use it too when your
 * server makes PDFs from the HTML with a headless browser.
 */
export function pageCss(setup: PageSetup = {}) {
  const { width, height, margin } = resolvePage(setup);
  const boxes = [
    setup.header ? `@top-center { content: ${cssContent(setup.header)}; }` : '',
    setup.footer ? `@bottom-center { content: ${cssContent(setup.footer)}; }` : '',
  ].join('');
  return [
    `@page { size: ${width}mm ${height}mm; margin: ${margin.top}mm ${margin.right}mm ${margin.bottom}mm ${margin.left}mm; ${boxes} }`,
    '@media print {',
    '  body { margin: 0; }',
    '  .lipikit-content .page-break { break-after: page; visibility: hidden; height: 0; margin: 0; }',
    '  .lipikit-content :where(h1, h2, h3, h4) { break-after: avoid; }',
    '  .lipikit-content :where(figure, img, pre, tr, .callout) { break-inside: avoid; }',
    '}',
  ].join('\n');
}

export interface Block {
  top: number;
  bottom: number;
  /** A page break: what follows it starts a page. */
  breaks?: boolean;
}

/**
 * Where pages end, about: a new page starts before the block that would not fit, after a page
 * break, and every page height within a block taller than a page.
 */
export function pageStarts(blocks: readonly Block[], height: number): number[] {
  const starts: number[] = [];
  let start = blocks[0]?.top ?? 0;
  const next = (at: number) => {
    starts.push(at);
    start = at;
  };
  blocks.forEach((block, i) => {
    if (block.breaks) {
      const after = blocks[i + 1];
      if (after) next(after.top);
      return;
    }
    if (block.bottom - start <= height) return;
    if (block.top > start) next(block.top);
    while (block.bottom - start > height) next(start + height);
  });
  return starts;
}
