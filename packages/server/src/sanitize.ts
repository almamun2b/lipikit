import {
  ANCHOR_NAME,
  dirOf,
  indentOf,
  mediaSizeAttrs,
  resolveContent,
  type ContentConfig,
  type DeepPartial,
} from '@lipikit/core/content';
import sanitizeHtml from 'sanitize-html';

import { styleOf, type Attribs } from './style';

export interface SanitizerOptions {
  /** The content rules of your editor. Give both the same. */
  content?: DeepPartial<ContentConfig>;
  /** Last word on the sanitize-html options, for the markup of your own plugins. */
  extend?: (options: sanitizeHtml.IOptions) => sanitizeHtml.IOptions;
}

const TAGS = [
  ...['p', 'br', 'hr', 'strong', 'b', 'em', 'u', 's', 'mark', 'sub', 'sup', 'code', 'pre'],
  ...['blockquote', 'ul', 'ol', 'li', 'a', 'img', 'span', 'div', 'input', 'label'],
  ...['table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col'],
  ...['figure', 'figcaption', 'iframe', 'video', 'audio'],
  ...['details', 'summary', 'nav', 'section', 'ins', 'del'],
];

/** Tags whose `style` is rebuilt from the content rules. */
const STYLED = /^(?:p|h[1-6]|ul|ol|span|mark|img|video|iframe|audio|th|td|col)$/;
const PLAYERS = ['iframe', 'video', 'audio'];

/** Who made a tracked change, and when. */
const CHANGE = ['data-change', 'data-author', 'data-date'];

const SIZED = ['src', 'controls', 'preload', 'width', 'height', 'style'];
const BLOCK = ['style', 'dir', 'data-indent'];

const trimmed = (value: string | undefined, fallback: string) => value?.trim() || fallback;

/** Ids are kept only in the forms the editor writes, so a page's own are not taken over. */
function idAllowed(tag: string, { id = '', class: classes = '' }: Attribs) {
  // Letters, the marks vowels are written as, numbers, the two joiners and `-`.
  if (/^h[1-6]$/.test(tag)) return /^(?:\p{L}|\p{M}|\p{N}|\u200c|\u200d|-){1,200}$/u.test(id);
  if (tag === 'span') return classes === 'anchor' && ANCHOR_NAME.test(id);
  if (tag === 'li') return /^fn-[a-z\d]{1,32}$/.test(id);
  return tag === 'a' && /^fnref-[a-z\d]{1,32}$/.test(id);
}

/** Rebuilds the attributes that are not taken as they come. */
function rebuild(content: ContentConfig, tag: string, given: Attribs): Attribs {
  const attribs: Attribs = { ...given };
  if (STYLED.test(tag)) {
    const style = styleOf(content, tag, attribs);
    if (style) attribs.style = style;
    else delete attribs.style;
  } else delete attribs.style;
  if ('dir' in attribs && !dirOf(attribs.dir)) delete attribs.dir;
  if ('colwidth' in attribs && !/^\d{1,4}(?:,\d{1,4})*$/.test(attribs.colwidth!))
    delete attribs.colwidth;
  if ('data-valign' in attribs && !/^(?:middle|bottom)$/.test(attribs['data-valign']!))
    delete attribs['data-valign'];
  if (tag === 'table' && !/^(?:plain|borderless)$/.test(attribs['data-style'] ?? ''))
    delete attribs['data-style'];
  if ('id' in attribs && !idAllowed(tag, attribs)) delete attribs.id;
  if ('data-level' in attribs && !/^[1-6]$/.test(attribs['data-level']!))
    delete attribs['data-level'];
  // A refused value would otherwise leave the bare attribute behind.
  if (tag === 'span' && !/^(?:mention|inline-math)$/.test(attribs['data-type'] ?? ''))
    delete attribs['data-type'];
  if ('data-comment' in attribs && !/^[\w-]{1,64}$/.test(attribs['data-comment']!))
    delete attribs['data-comment'];
  if ('data-indent' in attribs && !indentOf(content, attribs['data-indent']))
    delete attribs['data-indent'];

  const size = mediaSizeAttrs(attribs.width, attribs.height);
  const src = attribs.src ?? '';
  switch (tag) {
    case 'img': {
      const { width: _width, height: _height, style: _style, ...rest } = attribs;
      return { ...rest, ...size };
    }
    case 'iframe':
      return {
        src,
        title: trimmed(attribs.title, 'Video'),
        allowfullscreen: '',
        loading: 'lazy',
        referrerpolicy: 'strict-origin-when-cross-origin',
        allow: 'encrypted-media; picture-in-picture; fullscreen',
        sandbox: 'allow-scripts allow-same-origin allow-presentation allow-popups',
        ...size,
      };
    case 'video':
      return { src, controls: '', preload: 'metadata', ...size };
    case 'audio':
      return {
        src,
        controls: '',
        preload: 'metadata',
        'aria-label': trimmed(attribs['aria-label'], 'Audio'),
        ...(attribs.style ? { style: attribs.style } : {}),
      };
    // A code block can scroll sideways, so a keyboard user must be able to focus it.
    case 'pre':
      return { tabindex: '0' };
    // A checklist box is read-only on the site, and the label around it holds no name for it.
    case 'input':
      return {
        type: 'checkbox',
        disabled: '',
        ...('checked' in attribs ? { checked: '' } : {}),
        'aria-label': 'checked' in attribs ? 'Done' : 'Not done',
      };
    // The author chooses whether a link opens in a new window.
    case 'a': {
      const { target, title, rel: _rel, ...rest } = attribs;
      return {
        ...rest,
        ...(title?.trim() ? { title: title.trim() } : {}),
        ...(target === '_blank' ? { target } : {}),
        rel: /^https?:/i.test(attribs.href ?? '') ? 'noopener noreferrer' : 'noopener',
      };
    }
    default:
      return attribs;
  }
}

function optionsFor(content: ContentConfig): sanitizeHtml.IOptions {
  const headings = content.headingLevels.map((level) => `h${level}`);
  return {
    allowedTags: [...headings, ...TAGS],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel', 'id', 'class', 'aria-label'],
      img: ['src', 'alt', 'width', 'height', 'style', 'loading', 'decoding'],
      // The editor finds its media blocks again by these.
      figure: [
        {
          name: 'data-kind',
          values: ['mediaImage', 'mediaVideo', 'videoEmbed', 'audioFile'],
        },
        { name: 'data-align', values: ['left', 'right'] },
      ],
      iframe: [
        ...SIZED,
        'title',
        'allowfullscreen',
        'loading',
        'referrerpolicy',
        'allow',
        'sandbox',
      ],
      video: SIZED,
      audio: ['src', 'controls', 'preload', 'aria-label', 'style'],
      pre: ['tabindex'],
      code: ['class'],
      // A mention carries who was mentioned; your site may link it.
      span: [
        'id',
        'class',
        'style',
        { name: 'data-type', values: ['mention', 'inline-math'] },
        // A formula as its source, drawn by `renderMath` of the math plugin.
        'data-latex',
        'data-id',
        'data-label',
        'data-char',
        // Where a comment thread of the comments plugin hangs.
        'data-comment',
        // A change of formatting waiting to be accepted.
        ...CHANGE,
        'data-before',
      ],
      ins: CHANGE,
      del: CHANGE,
      mark: ['style'],
      p: ['class', ...BLOCK],
      ...Object.fromEntries(headings.map((tag) => [tag, [...BLOCK, 'id']])),
      // Collapsible sections, the table of contents and the footnotes.
      details: ['open'],
      nav: ['class', 'aria-label'],
      section: ['class', 'aria-label'],
      sup: ['class', 'data-id', 'data-note'],
      blockquote: ['dir'],
      div: [
        'class',
        'data-icon',
        'data-latex',
        { name: 'data-type', values: ['detailsContent', 'block-math'] },
      ],
      ul: ['data-type', 'style', 'dir'],
      ol: ['start', 'style', 'dir'],
      li: ['data-type', 'data-checked', 'data-level', 'id'],
      input: ['type', 'disabled', 'checked', 'aria-label'],
      // Column widths, cell colours and the look of the table.
      table: [{ name: 'data-style', values: ['plain', 'borderless'] }],
      col: ['style'],
      th: ['colspan', 'rowspan', 'colwidth', 'style', 'data-valign'],
      td: ['colspan', 'rowspan', 'colwidth', 'style', 'data-valign'],
    },
    allowedClasses: {
      code: [/^language-[\w-]+$/],
      span: [/^hljs-[\w-]+$/, 'mention', 'anchor', 'comment', 'format-change'],
      a: ['footnote-back'],
      nav: ['toc'],
      section: ['footnotes'],
      sup: ['footnote'],
      p: ['lede'],
      div: ['callout', 'page-break'],
    },
    // `style` is written by `rebuild` and nowhere else.
    parseStyleAttributes: false,
    allowedSchemes: [...content.link.protocols],
    allowedSchemesByTag: {
      img: [...content.media.protocols],
      iframe: ['https'],
      video: [...content.media.protocols],
      audio: [...content.media.protocols],
    },
    // Players come only from the configured providers.
    allowedIframeHostnames: content.embeds.flatMap((provider) => [...provider.hosts]),
    allowIframeRelativeUrls: false,
    allowProtocolRelative: false,
    // A player or video whose address was refused is left with no `src`: remove the shell.
    exclusiveFilter: (frame) => PLAYERS.includes(frame.tag) && !frame.attribs.src,
    transformTags: {
      '*': (tagName, attribs) => ({ tagName, attribs: rebuild(content, tagName, attribs) }),
    },
  };
}

/**
 * Makes the function that cleans HTML before it is stored or shown. Nothing a browser sends is
 * trusted: what the editor can't have written is removed.
 */
export function createSanitizer({ content, extend }: SanitizerOptions = {}) {
  const base = optionsFor(resolveContent(content));
  const options = extend ? extend(base) : base;
  return (html: string): string => sanitizeHtml(html, options).trim();
}

/** `createSanitizer()` with the default content rules. */
export const sanitize = createSanitizer();
