import { mergeAttributes, Node } from '@tiptap/core';

import {
  audioWidth,
  audioWidthAttrs,
  isEmbedSrc,
  isMediaSrc,
  mediaAlign,
  mediaPixels,
  mediaSizeAttrs,
  toEmbedSrc,
  type ContentConfig,
} from '../../content';

import { newId } from './waiting-files';

/**
 * `data-<name>` on the element, else what `inner` reads from the element's own markup. Sanitized
 * HTML has lost every `data-*`, so the picture, the video and the caption must be read back from
 * the `<img>`, `<video>`, `<iframe>` and `<figcaption>` themselves.
 */
const plain = (name: string, inner?: (element: HTMLElement) => string | null | undefined) => ({
  default: '',
  parseHTML: (element: HTMLElement) =>
    element.getAttribute(`data-${name}`) ?? inner?.(element) ?? '',
  renderHTML: (attributes: Record<string, unknown>) => {
    const value = attributes[name === 'mediaid' ? 'mediaId' : name];
    return { [`data-${name}`]: typeof value === 'string' ? value : '' };
  },
});

const mediaOf = (element: HTMLElement) =>
  element.matches('img, video, iframe')
    ? element
    : element.querySelector<HTMLElement>('img, video, iframe');

const find = (element: HTMLElement, tag: string) =>
  element.matches(tag) ? element : element.querySelector<HTMLElement>(tag);

const srcOf = (media: Element | null) =>
  media?.getAttribute('src') ?? media?.querySelector('source')?.getAttribute('src') ?? '';

function onlyMedia(figure: HTMLElement) {
  if (figure.dataset.kind) return null;
  const [media, ...more] = figure.querySelectorAll<HTMLElement>('img, video, iframe, audio');
  if (!media || more.length || figure.querySelector('table, pre, blockquote, ul, ol')) return null;
  const caption = figure.querySelector('figcaption');
  const words = figure.textContent.replace(caption?.textContent ?? '', '').trim();
  return words && !media.contains(figure) && media.textContent.trim() !== words ? null : media;
}

const foreign = (tag: string, allowed: (src: string) => boolean) => [
  {
    tag: 'figure',
    getAttrs: (figure: HTMLElement) => {
      const media = onlyMedia(figure);
      return media?.matches(tag) && allowed(srcOf(media)) ? null : (false as const);
    },
  },
  {
    tag,
    getAttrs: (media: HTMLElement) => (allowed(srcOf(media)) ? null : (false as const)),
  },
];

const side = (name: 'width' | 'height') => ({
  default: null,
  rendered: false,
  parseHTML: (element: HTMLElement) => mediaPixels(mediaOf(element)?.getAttribute(name)),
});

const align = {
  default: null,
  parseHTML: (element: HTMLElement) => mediaAlign(element.dataset.align),
  renderHTML: (attributes: Record<string, unknown>) => {
    const value = mediaAlign(attributes.align);
    return value ? { 'data-align': value } : {};
  },
};

/** Says nothing a reader would miss: an empty `alt` is then meant, not forgotten. */
const decorative = {
  default: false,
  parseHTML: (element: HTMLElement) => element.dataset.decorative === 'true',
  renderHTML: (attributes: Record<string, unknown>) =>
    attributes.decorative === true ? { 'data-decorative': 'true' } : {},
};

const captionOf = (element: HTMLElement) => element.querySelector('figcaption')?.textContent;

const transient = (name: string) => ({
  default: '',
  rendered: false,
  // Nothing when it is missing, so what the parse rule gives stands.
  parseHTML: (element: HTMLElement) => element.getAttribute(`data-${name}`),
});

const waiting = {
  pending: transient('pending'),
  source: transient('source'),
  name: transient('name'),
  progress: transient('progress'),
  failed: transient('failed'),
};

const stateOf = (attrs: Record<string, unknown>) =>
  Object.fromEntries(
    ['pending', 'source', 'progress', 'failed'].flatMap((name) =>
      attrs[name] ? [[`data-${name}`, attrs[name]]] : [],
    ),
  );

function visualNode(name: 'mediaImage' | 'mediaVideo', content: ContentConfig) {
  const video = name === 'mediaVideo';
  return Node.create({
    name,
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => ({
      mediaId: plain('mediaid'),
      src: plain('src', (el) => srcOf(mediaOf(el))),
      alt: plain('alt', (el) => mediaOf(el)?.getAttribute('alt')),
      caption: plain('caption', captionOf),
      width: side('width'),
      height: side('height'),
      align,
      ...(video ? {} : { decorative }),
      ...waiting,
    }),
    parseHTML: () => [
      { tag: `figure[data-kind="${name}"]` },
      ...foreign(video ? 'video' : 'img', (src) => isMediaSrc(content, src)),
      ...(video
        ? []
        : [
            {
              tag: 'img[src^="data:image/"]',
              getAttrs: (img: HTMLElement) => ({
                ...{ pending: newId(), source: img.getAttribute('src'), src: '' },
                alt: img.getAttribute('alt') ?? '',
              }),
            },
          ]),
    ],
    renderHTML: ({ node, HTMLAttributes }) => {
      const { src, alt, caption } = node.attrs as Record<string, string>;
      const size = mediaSizeAttrs(node.attrs.width, node.attrs.height);
      const media = video
        ? ['video', { src, controls: '', preload: 'metadata', ...size }]
        : ['img', { src, alt: alt ?? '', ...size }];
      return [
        'figure',
        mergeAttributes(HTMLAttributes, { 'data-kind': name }, stateOf(node.attrs)),
        media,
        ...(caption ? [['figcaption', caption]] : []),
      ];
    },
  });
}

export const mediaImage = (content: ContentConfig) => visualNode('mediaImage', content);
export const mediaVideo = (content: ContentConfig) => visualNode('mediaVideo', content);

const embedAttr = (name: 'title' | 'caption') => ({
  default: '',
  rendered: false,
  parseHTML: (element: HTMLElement) =>
    (name === 'caption' ? captionOf(element) : find(element, 'iframe')?.getAttribute(name)) ?? '',
});

/**
 * A video played from its own site, saved as an iframe. Only addresses on a configured
 * provider's host are read back, and the server's sanitizer holds the same line.
 */
export const videoEmbed = (content: ContentConfig) =>
  Node.create({
    name: 'videoEmbed',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => ({
      src: {
        default: '',
        rendered: false,
        parseHTML: (element: HTMLElement) => toEmbedSrc(content, srcOf(find(element, 'iframe'))),
      },
      title: embedAttr('title'),
      caption: embedAttr('caption'),
      width: side('width'),
      height: side('height'),
      align,
    }),
    parseHTML: () => [
      {
        tag: 'figure[data-kind="videoEmbed"]',
        getAttrs: (element) =>
          typeof element !== 'string' &&
          isEmbedSrc(content, element.querySelector('iframe')?.getAttribute('src') ?? '')
            ? null
            : false,
      },
      ...foreign('iframe', (src) => Boolean(toEmbedSrc(content, src))),
    ],
    renderHTML: ({ node, HTMLAttributes }) => {
      const { src = '', title, caption } = node.attrs as Record<string, string>;
      return [
        'figure',
        mergeAttributes(HTMLAttributes, { 'data-kind': 'videoEmbed' }),
        [
          'iframe',
          {
            // A document given as JSON was not read by the rules above.
            src: isEmbedSrc(content, src) ? src : 'about:blank',
            title: (title ?? '').trim() || 'Video',
            loading: 'lazy',
            allowfullscreen: '',
            referrerpolicy: 'strict-origin-when-cross-origin',
            ...mediaSizeAttrs(node.attrs.width, node.attrs.height),
          },
        ],
        ...(caption ? [['figcaption', caption]] : []),
      ];
    },
  });

const playable = (content: ContentConfig, src: string) =>
  src.startsWith('blob:') || isMediaSrc(content, src);

const audioAttr = (name: 'src' | 'title' | 'caption') => ({
  default: '',
  rendered: false,
  parseHTML: (element: HTMLElement) => {
    if (name === 'caption') return captionOf(element) ?? '';
    const audio = find(element, 'audio');
    return name === 'src' ? srcOf(audio) : (audio?.getAttribute('aria-label') ?? '');
  },
});

export const audioFile = (content: ContentConfig) =>
  Node.create({
    name: 'audioFile',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes: () => ({
      src: audioAttr('src'),
      title: audioAttr('title'),
      caption: audioAttr('caption'),
      width: {
        default: null,
        rendered: false,
        parseHTML: (element) => audioWidth(find(element, 'audio')?.getAttribute('style')),
      },
      align,
      ...waiting,
    }),
    parseHTML: () => [
      {
        tag: 'figure[data-kind="audioFile"]',
        getAttrs: (element) =>
          typeof element !== 'string' && playable(content, srcOf(element.querySelector('audio')))
            ? null
            : false,
      },
      ...foreign('audio', (src) => isMediaSrc(content, src)),
    ],
    renderHTML: ({ node, HTMLAttributes }) => {
      const { src, title, caption } = node.attrs as Record<string, string>;
      return [
        'figure',
        mergeAttributes(HTMLAttributes, { 'data-kind': 'audioFile' }, stateOf(node.attrs)),
        [
          'audio',
          {
            src,
            controls: '',
            preload: 'metadata',
            'aria-label': (title ?? '').trim() || 'Audio',
            ...audioWidthAttrs(node.attrs.width),
          },
        ],
        ...(caption ? [['figcaption', caption]] : []),
      ];
    },
  });
