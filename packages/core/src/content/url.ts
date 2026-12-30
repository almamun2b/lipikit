import type { ContentConfig, MediaKind } from './types';

const MAX_URL = 2000;

/** Browsers drop tabs and line breaks inside a scheme, so no control character is let through. */
const hasControl = (value: string) =>
  [...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);

/**
 * An address on this site: `/a`, `../a`, `a.html`, `?a`, `#a`. Browsers read `\` as `/`, so
 * `/\evil.com` is another site, and they drop the spaces before a scheme.
 */
const isOwnAddress = (value: string) => /^(?![\s\\]|\/[/\\])[^:/?#]*(?:[/?#]|$)/.test(value);

function isAllowed(protocols: readonly string[], value: string) {
  if (!value || value.length > MAX_URL || hasControl(value)) return false;
  if (isOwnAddress(value)) return true;
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(value)?.[1]?.toLowerCase();
  if (!scheme || !protocols.includes(scheme)) return false;
  return scheme === 'http' || scheme === 'https' ? /^https?:\/\//i.test(value) : true;
}

/** Whether a link may point there: an allowed scheme, a page of this site or an anchor. */
export const isSafeHref = (content: ContentConfig, value: string): boolean =>
  isAllowed(content.link.protocols, value);

/** Whether a picture, a video or a sound may be loaded from there. */
export const isMediaSrc = (content: ContentConfig, value: string): boolean =>
  !value.startsWith('#') && isAllowed(content.media.protocols, value);

/**
 * "example.com" is meant as a web address and "name@example.com" as mail; the rest stays as
 * typed. An address that is not allowed gives an empty string.
 */
export function toHref(content: ContentConfig, value: string): string {
  const text = value.trim();
  // A bare word is not taken for a page beside this one: it is more often a mistake.
  if (isSafeHref(content, text) && /^(?:[/#?]|\.\.?\/|[a-z][a-z\d+.-]*:)/i.test(text)) return text;
  const guess = /^[^\s/:@]+@[^\s/:@]+\.[^\s/:@]+$/.test(text)
    ? `mailto:${text}`
    : /^[^\s/:]+\.[^\s:]+$/.test(text)
      ? `https://${text}`
      : '';
  return guess && isSafeHref(content, guess) ? guess : '';
}

/** Why an address was refused; the value is a message key. */
export type UrlError =
  | 'url.empty'
  | 'url.tooLong'
  | 'url.invalid'
  | 'url.https'
  | 'url.noVideo'
  | 'url.video'
  | 'url.audio';

export type UrlResult<T> = ({ ok: true } & T) | { ok: false; error: UrlError };

/** A file on this site, such as `/uploads/a.png`: kept as it is written. */
const isOwnFile = (text: string) =>
  /^\.{0,2}\//.test(text) && !/\s/.test(text) && isOwnAddress(text);

function parseAddress(input: string, content?: ContentConfig): UrlResult<{ url: URL }> {
  const text = input.trim();
  if (!text) return { ok: false, error: 'url.empty' };
  if (text.length > MAX_URL) return { ok: false, error: 'url.tooLong' };
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return { ok: false, error: 'url.invalid' };
  }
  const protocols = content?.media.protocols ?? ['https'];
  return /^https?:$/.test(url.protocol) && protocols.includes(url.protocol.slice(0, -1))
    ? { ok: true, url }
    : { ok: false, error: 'url.https' };
}

/** With the content rules, also an address of this site and any scheme they allow. */
export function parseImageUrl(input: string, content?: ContentConfig): UrlResult<{ src: string }> {
  const own = input.trim();
  if (content && isOwnFile(own)) return { ok: true, src: own };
  const parsed = parseAddress(input, content);
  return parsed.ok ? { ok: true, src: parsed.url.href } : parsed;
}

const VIDEO_FILE = /\.(?:mp4|webm|ogv)$/i;
const AUDIO_FILE = /\.(?:mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i;

/** A provider's page becomes an embed address; a direct video file plays in a video tag. */
export function parseVideoUrl(
  content: ContentConfig,
  input: string,
): UrlResult<{ kind: 'embed' | 'file'; src: string }> {
  const own = input.trim();
  if (isOwnFile(own)) return { ok: true, kind: 'file', src: own };
  const parsed = parseAddress(input, content);
  if (!parsed.ok) return parsed;
  for (const provider of content.embeds) {
    const src = provider.parse(parsed.url);
    if (src === null) return { ok: false, error: 'url.noVideo' };
    if (src !== undefined) return { ok: true, kind: 'embed', src };
  }
  return VIDEO_FILE.test(parsed.url.pathname)
    ? { ok: true, kind: 'file', src: parsed.url.href }
    : { ok: false, error: 'url.video' };
}

/** Only a direct link to an audio file: it plays in the browser's own player. */
export function parseAudioUrl(input: string, content?: ContentConfig): UrlResult<{ src: string }> {
  const own = input.trim();
  if (content && isOwnFile(own)) return { ok: true, src: own };
  const parsed = parseAddress(input, content);
  if (!parsed.ok) return parsed;
  return AUDIO_FILE.test(parsed.url.pathname)
    ? { ok: true, src: parsed.url.href }
    : { ok: false, error: 'url.audio' };
}

/** An iframe address the content rules accept: https on a provider's host. */
export function isEmbedSrc(content: ContentConfig, src: string): boolean {
  try {
    const url = new URL(src);
    return (
      url.protocol === 'https:' &&
      content.embeds.some((provider) => provider.hosts.includes(url.hostname))
    );
  } catch {
    return false;
  }
}

/**
 * The player address of an iframe found in HTML: as it is, or as the provider writes it. Empty for
 * a frame of any other site.
 */
export function toEmbedSrc(content: ContentConfig, src: string): string {
  const address = src.startsWith('//') ? `https:${src}` : src;
  if (isEmbedSrc(content, address)) return address;
  const found = parseVideoUrl(content, address);
  return found.ok && found.kind === 'embed' ? found.src : '';
}

const extensionOf = (name: string) => /\.([a-z\d]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';

/** By its name; by its type when the name says nothing. */
export function mediaKindOf(
  content: ContentConfig,
  { name, type }: { name: string; type: string },
): MediaKind {
  const known = content.media.fileTypes[extensionOf(name)]?.kind;
  if (known) return known;
  if (type.startsWith('video/')) return 'video';
  return type.startsWith('audio/') ? 'audio' : 'image';
}

/** An `accept` list for the file dialog. */
export const acceptFor = (content: ContentConfig, kinds: readonly MediaKind[]) =>
  Object.entries(content.media.fileTypes)
    .filter(([, type]) => kinds.includes(type.kind))
    .map(([extension]) => `.${extension}`)
    .join(',');

export type FileProblem = 'file.type' | 'file.size' | 'file.empty';

/** Why a file can't be added; null when it can. */
export function checkFile(
  content: ContentConfig,
  file: { name: string; type: string; size: number },
  kinds: readonly MediaKind[],
): FileProblem | null {
  const byName = content.media.fileTypes[extensionOf(file.name)];
  const byType = Object.values(content.media.fileTypes).find((type) => type.mime === file.type);
  const known = byName ?? byType;
  if (!known || !kinds.includes(known.kind)) return 'file.type';
  if (file.size === 0) return 'file.empty';
  return file.size > content.media.maxSize[known.kind] ? 'file.size' : null;
}
