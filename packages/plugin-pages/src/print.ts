import { pageCss, type PageSetup } from './layout';

export interface PrintOptions extends PageSetup {
  /** The name a PDF of the page gets. */
  title?: string;
  /** Changes the HTML before it is printed, such as `renderMath` of the math plugin. */
  render?: (html: string) => string;
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Read from the rules, as some libraries add them without writing them into the element.
const styleOf = (element: Element) => {
  if (!(element instanceof HTMLStyleElement) || !element.sheet) return element.outerHTML;
  const rules = [...element.sheet.cssRules].map((rule) => rule.cssText).join('\n');
  return `<style>${rules.replace(/<\/style/gi, '<\\/style')}</style>`;
};

/** The whole page that is printed: your site's styles around the text. */
export function printPage(html: string, options: PrintOptions = {}, from: Document = document) {
  const styles = [...from.querySelectorAll('link[rel="stylesheet"], style')]
    .map(styleOf)
    .join('\n');
  const body = (options.render?.(html) ?? html)
    // Closed sections would print as their headings only.
    .replace(/<details(?![^>]*\sopen)/g, '<details open');
  return [
    `<!doctype html><html lang="${escape(from.documentElement.lang || 'en')}" data-theme="light">`,
    `<head><meta charset="utf-8"><base href="${escape(from.baseURI)}">`,
    `<title>${escape(options.title ?? from.title)}</title>`,
    styles,
    `<style>${pageCss(options)}</style></head>`,
    `<body><div class="lipikit-content" dir="auto">${body}</div></body></html>`,
  ].join('\n');
}

/**
 * Opens the browser's print window for the text alone, where "Save as PDF" makes a PDF. The HTML
 * is shown in a frame that runs no scripts.
 */
export function printDocument(html: string, options: PrintOptions = {}) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  // Same origin so it can be told to print; no `allow-scripts`, so nothing in the text runs.
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
  frame.style.cssText = 'position:fixed;inset-inline-start:-10000px;width:1px;height:1px;border:0';
  frame.dataset.lipikitPrint = '';
  frame.srcdoc = printPage(html, options);
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  // The last print's frame. It stays until now: a frame that runs no scripts can't tell when the
  // print window closes, and some browsers cancel the print when it is taken away.
  document.querySelector('iframe[data-lipikit-print]')?.remove();
  document.body.append(frame);
  return frame;
}
