import { fontSizeOf } from './block-style';
import { colorOf } from './color';
import type { RichDoc, RichMark, RichNode } from './document';
import { fontOf } from './font';
import type { ContentConfig } from './types';

/** What the editor keeps on a media block while its file is on the way. */
const TRANSIENT = ['pending', 'source', 'name', 'progress', 'failed'];
const MEDIA = ['mediaImage', 'mediaVideo', 'audioFile'];

/** Only a plain px size and a font and colour the rules allow survive on a `textStyle`. */
const keepMark = (content: ContentConfig, mark: RichMark): RichMark[] => {
  if (mark.type !== 'textStyle') return [mark];
  const size = fontSizeOf(content, mark.attrs?.fontSize);
  const font = fontOf(content, mark.attrs?.fontFamily);
  const color = colorOf(content, 'ink', mark.attrs?.color);
  const attrs = {
    ...(size ? { fontSize: `${size}px` } : {}),
    ...(font ? { fontFamily: font.stack } : {}),
    ...(color ? { color } : {}),
  };
  return size || font || color ? [{ type: 'textStyle', attrs }] : [];
};

/**
 * What gets saved: files still on their way in are left out, and the bookkeeping the editor
 * keeps on media blocks is removed, so stored documents hold only what the site shows.
 */
export function cleanDoc(content: ContentConfig, doc: RichDoc): RichDoc {
  const walk = (nodes: RichNode[]): RichNode[] =>
    nodes.flatMap((node): RichNode[] => {
      const media = MEDIA.includes(node.type);
      if (media && (node.attrs?.pending || node.attrs?.failed)) return [];
      return [
        {
          ...node,
          ...(media && node.attrs
            ? {
                attrs: Object.fromEntries(
                  Object.entries(node.attrs).filter(([key]) => !TRANSIENT.includes(key)),
                ),
              }
            : {}),
          ...(node.content ? { content: walk(node.content) } : {}),
          ...(node.marks ? { marks: node.marks.flatMap((mark) => keepMark(content, mark)) } : {}),
        },
      ];
    });
  return { ...doc, content: walk(doc.content ?? []) };
}
