import sanitizeHtml from 'sanitize-html';

const ENTITIES: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
  '&amp;': '&',
};

export const decodeEntities = (html: string) =>
  html.replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (entity) => ENTITIES[entity] ?? entity);

/** Plain text of sanitized HTML, for search and reading time. */
export function htmlToText(html: string): string {
  const spaced = html.replace(
    /<\/(?:p|h[1-6]|li|blockquote|pre|ul|ol|div|tr|th|td|figcaption|summary)>|<br\s*\/?>|<hr\s*\/?>/gi,
    ' $&',
  );
  const text = sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} });
  return decodeEntities(text).replace(/\s+/g, ' ').trim();
}

/** Whole minutes, never below 1; counted as the editor counts them. */
export function readingMinutes(text: string, wordsPerMinute = 220): number {
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}
