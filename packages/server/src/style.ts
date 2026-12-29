import {
  audioWidth,
  audioWidthAttrs,
  colorOf,
  fontOf,
  fontSizeOf,
  isCustomColor,
  lineHeightOf,
  listStyleOf,
  mediaSizeAttrs,
  textOn,
  type ContentConfig,
} from '@kolom-editor/core/content';

export type Attribs = Record<string, string>;

/** The declarations of a `style` attribute, by property. */
function declarations(style: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (style ?? '').split(';')) {
    const colon = part.indexOf(':');
    if (colon > 0) out.set(part.slice(0, colon).trim().toLowerCase(), part.slice(colon + 1).trim());
  }
  return out;
}

const ALIGN = /^(?:left|center|right|justify)$/;
const TEXT_BLOCK = /^(?:p|h[1-6])$/;

/**
 * The `style` a tag may keep, written anew from values the content rules accept. Nothing of the
 * incoming text is copied, so what is not understood can't survive.
 */
export function styleOf(content: ContentConfig, tag: string, attribs: Attribs): string {
  const given = declarations(attribs.style);
  const kept: string[] = [];
  const keep = (property: string, value: string | null | undefined) => {
    if (value) kept.push(`${property}:${value}`);
  };

  if (TEXT_BLOCK.test(tag)) {
    const align = given.get('text-align') ?? '';
    keep('text-align', ALIGN.test(align) ? align : null);
    keep('line-height', lineHeightOf(content, given.get('line-height')));
  } else if (tag === 'ul' || tag === 'ol') {
    const kind = tag === 'ul' ? 'bulletList' : 'orderedList';
    keep('list-style-type', listStyleOf(content, kind, given.get('list-style-type')));
  } else if (tag === 'span') {
    keep('color', colorOf(content, 'ink', given.get('color')));
    const size = fontSizeOf(content, given.get('font-size'));
    keep('font-size', size === null ? null : `${size}px`);
    keep('font-family', fontOf(content, given.get('font-family'))?.stack);
  } else if (tag === 'mark') {
    const background = colorOf(content, 'mark', given.get('background-color'));
    keep('background-color', background);
    // Black or white over a colour of the author's own; the site's colours bring their own.
    if (background && isCustomColor(background)) keep('color', textOn(background));
  } else if (tag === 'img' || tag === 'video' || tag === 'iframe') {
    return mediaSizeAttrs(attribs.width, attribs.height).style ?? '';
  } else if (tag === 'th' || tag === 'td') {
    const background = colorOf(content, 'mark', given.get('background-color'));
    keep('background-color', background);
    if (background && isCustomColor(background)) keep('color', textOn(background));
  } else if (tag === 'col') {
    keep('width', /^\d{1,4}px$/.exec(given.get('width') ?? '')?.[0]);
  } else if (tag === 'audio') {
    return audioWidthAttrs(audioWidth(attribs.style)).style ?? '';
  }
  return kept.join(';');
}
