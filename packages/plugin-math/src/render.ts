import katex, { type KatexOptions } from 'katex';

/**
 * A formula comes with the text, so from anyone: without a limit, `\\rule` can cover the whole page.
 */
export const SAFE: KatexOptions = { throwOnError: false, maxSize: 20 };

const FORMULA = /<(span|div)\b([^>]*\sdata-type="(inline|block)-math"[^>]*)><\/\1>/g;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name]!);

/**
 * Draws the formulas of stored HTML, on a server or in a browser. Run it on sanitized HTML, and
 * give the page `katex/dist/katex.min.css`.
 */
export function renderMath(html: string, options: KatexOptions = {}) {
  return html.replace(FORMULA, (whole, tag: string, attributes: string, kind: string) => {
    const latex = /\sdata-latex="([^"]*)"/.exec(attributes)?.[1];
    if (latex === undefined) return whole;
    const drawn = katex.renderToString(decode(latex), {
      ...SAFE,
      ...options,
      displayMode: kind === 'block',
    });
    return `<${tag}${attributes}>${drawn}</${tag}>`;
  });
}
