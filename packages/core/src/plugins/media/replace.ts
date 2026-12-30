import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';

import {
  parseAudioUrl,
  parseImageUrl,
  parseVideoUrl,
  type ContentConfig,
  type MediaKind,
  type UrlError,
} from '../../content';
import type { MediaItem } from '../../kernel/types';

import { MEDIA_NODE } from './files';

type Target = { type: string; src: string } | { error: UrlError };

/** What the block becomes with this address: a video changes between a file and a player. */
export function mediaTarget(content: ContentConfig, type: string, address: string): Target {
  if (type === 'mediaImage') {
    const image = parseImageUrl(address, content);
    return image.ok ? { type, src: image.src } : image;
  }
  if (type === 'audioFile') {
    const audio = parseAudioUrl(address, content);
    return audio.ok ? { type, src: audio.src } : audio;
  }
  const video = parseVideoUrl(content, address);
  return video.ok
    ? { type: video.kind === 'embed' ? 'videoEmbed' : 'mediaVideo', src: video.src }
    : video;
}

const pictureSize = (src: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      resolve(null);
    };
    image.src = src;
  });

/**
 * Puts another file in the media block at `pos`, as one step to undo. The caption, the side and
 * the width stay; the height follows the new picture, so it is never cropped. Returns the message
 * key of what is wrong, or null once it is in.
 */
export async function replaceMedia(
  content: ContentConfig,
  editor: Editor,
  pos: number,
  address: string,
  file?: MediaItem,
): Promise<UrlError | 'url.noPicture' | null> {
  const old = editor.state.doc.nodeAt(pos);
  if (!old) return null;
  const target = mediaTarget(content, old.type.name, address);
  if ('error' in target) return target.error;
  const picture = target.type === 'mediaImage' ? await pictureSize(target.src) : null;
  if (target.type === 'mediaImage' && !picture) return 'url.noPicture';
  // The text can have changed while the picture was loading.
  if (editor.isDestroyed || editor.state.doc.nodeAt(pos) !== old) return null;

  const { attrs } = old;
  const width = typeof attrs.width === 'number' ? attrs.width : null;
  const words = (file?.alt ?? '') || String(attrs.alt ?? attrs.title ?? '');
  const height =
    width && picture?.width
      ? Math.max(1, Math.round((width * picture.height) / picture.width))
      : null;
  const sameKind = target.type === old.type.name && !picture;
  editor.commands.command(({ tr, state }) => {
    tr.setNodeMarkup(pos, state.schema.nodes[target.type], {
      ...attrs,
      src: target.src,
      mediaId: file?.id ?? '',
      alt: words,
      title: words,
      decorative: attrs.decorative === true && !words,
      ...(sameKind ? {} : { width: height ? width : null, height }),
      ...{ pending: '', source: '', name: '', progress: '', failed: '' },
    });
    tr.setSelection(NodeSelection.create(tr.doc, pos));
    return true;
  });
  return null;
}

export interface UrlMediaValues {
  url: string;
  /** The picture's description (alt text), or the player's title. */
  text: string;
  caption: string;
  /** The picture only decorates, so it needs no description. */
  decorative?: boolean;
}

/** Puts media from a web address at the cursor. Returns what is wrong, or null once it is in. */
export function insertUrlMedia(
  content: ContentConfig,
  editor: Editor,
  kind: MediaKind,
  { url, text, caption, decorative = false }: UrlMediaValues,
): UrlError | null {
  const target = mediaTarget(content, MEDIA_NODE[kind], url);
  if ('error' in target) return target.error;
  const { type, src } = target;
  const words = text.trim();
  const named =
    type === 'audioFile' || type === 'videoEmbed'
      ? { title: words || (type === 'audioFile' ? 'Audio' : 'Video') }
      : {
          mediaId: '',
          alt: kind === 'image' && !decorative ? words : '',
          ...(kind === 'image' ? { decorative } : {}),
        };
  const attrs = { src, caption: caption.trim(), ...named };
  editor.chain().focus().insertContent({ type, attrs }).run();
  return null;
}
