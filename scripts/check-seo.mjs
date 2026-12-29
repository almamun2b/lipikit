// Checks what search engines read on every page of the built site. Run after `pnpm docs:build`.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../apps/docs/build/', import.meta.url));
// Not pages of their own: the error page, the search box's page and the Storybook app.
const SKIP = /^(?:404\.html|search\.html|storybook\/)/;

const attribute = (tag, name) => {
  const found = new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`).exec(tag);
  return found ? (found[1] ?? found[2] ?? found[3]) : undefined;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];

const files = (await readdir(root, { recursive: true }))
  .map((file) => relative(root, join(root, file)).replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.html') && !SKIP.test(file));

const problems = [];
const seen = { title: new Map(), description: new Map() };
const unique = (kind, value, file) => {
  if (!value) return problems.push(`${file}: no ${kind}`);
  const other = seen[kind].get(value);
  if (other) problems.push(`${file}: same ${kind} as ${other}`);
  seen[kind].set(value, file);
};

for (const file of files) {
  // Code samples may mention tags, and are not part of the page's own markup.
  const html = (await readFile(join(root, file), 'utf8')).replace(/<pre\b[\s\S]*?<\/pre>/g, '');
  const metas = tags(html, 'meta');
  const meta = (key, value) =>
    attribute(metas.find((tag) => attribute(tag, key) === value) ?? '', 'content');
  // The API reference is generated: its pages need no descriptions of their own.
  const generated = file.startsWith('docs/api/');

  const title = /<title[^>]*>([^<]*)<\/title>/.exec(html)?.[1];
  if (generated) {
    if (!title) problems.push(`${file}: no title`);
  } else {
    unique('title', title, file);
    unique('description', meta('name', 'description'), file);
  }
  if (!tags(html, 'link').some((tag) => attribute(tag, 'rel') === 'canonical'))
    problems.push(`${file}: no canonical address`);
  if (!meta('property', 'og:image')) problems.push(`${file}: no sharing picture`);
  const headings = tags(html, 'h1').length;
  if (headings !== 1) problems.push(`${file}: ${headings} h1 headings`);
}

const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('/docs/getting-started')) problems.push('sitemap.xml: pages are missing');

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`SEO: ${files.length} pages checked.`);
