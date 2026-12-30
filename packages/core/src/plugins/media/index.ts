import type { Editor, Range } from '@tiptap/core';

import { isMediaSrc, parseVideoUrl, type MediaKind } from '../../content';
import { definePlugin } from '../../kernel/define';
import type {
  Adapters,
  Block,
  MediaItem,
  MediaSourceName as Source,
  Tool,
  ToolContext,
  ToolOption,
} from '../../kernel/types';

import { insertBlocks, MEDIA_NODE } from './files';
import { mediaFiles } from './extension';
import { audioFile, mediaImage, mediaVideo, videoEmbed } from './nodes';
import { MediaResize } from './resize';

const SOURCES: readonly Source[] = ['device', 'library', 'url'];
const KINDS: readonly MediaKind[] = ['image', 'video', 'audio'];

/** The ways to add media here, in the order they are offered. */
export const mediaSources = ({ media }: Adapters): readonly Source[] =>
  (media?.sources ?? SOURCES).filter((source) => source !== 'library' || media?.pick);

/** What `insertMedia` puts in the text. */
export interface NewMedia extends MediaItem {
  /** Shown under the picture or the player. */
  caption?: string;
}

/**
 * Puts files your storage already holds at the cursor, one after the other: what a media library of
 * your own calls when the author chose. A video may also be a page of YouTube or another provider.
 * Returns whether anything was put in; an address the content rules don't allow is left out.
 */
export function insertMedia(
  editor: Editor,
  kind: MediaKind,
  items: NewMedia | readonly NewMedia[],
): boolean {
  const { content } = editor.storage.lipikitMedia;
  if (!content) return false;
  const { schema, selection } = editor.state;
  const nodes = [items].flat().flatMap(({ src, id = '', alt = '', caption = '' }: NewMedia) => {
    const page = kind === 'video' ? parseVideoUrl(content, src) : null;
    if (page?.ok && page.kind === 'embed')
      return schema.nodes.videoEmbed!.create({ src: page.src, title: alt || 'Video', caption });
    if (!isMediaSrc(content, src)) {
      console.warn(`Lipikit: "${src}" was not added: the content rules don't allow its address.`);
      return [];
    }
    return schema.nodes[MEDIA_NODE[kind]]!.create(
      kind === 'audio'
        ? { src, title: alt || 'Audio', caption }
        : { mediaId: id, src, alt, caption },
    );
  });
  if (!nodes.length) return false;
  insertBlocks(editor.view, nodes, selection.to, true);
  return true;
}

/** One way to add a picture, a video or a sound. Call it from a press or a key. */
export function addMedia(context: ToolContext, kind: MediaKind, source: Source, range?: Range) {
  const { editor, adapters, ui } = context;
  // Removes the typed "/…", if there is one, before anything opens.
  const chain = editor.chain().focus();
  (range ? chain.deleteRange(range) : chain).run();
  if (source === 'device') editor.storage.lipikitMedia.pickFiles(kind);
  else if (source === 'url') ui.openDialog('mediaUrl', { kind });
  else
    void adapters.media
      ?.pick?.(kind)
      .then((item) => {
        if (!item || editor.isDestroyed) return;
        if (!insertMedia(editor, kind, item)) ui.notify(context.t('file.address'), 'error');
        editor.commands.focus();
      })
      .catch((error: unknown) => {
        ui.notify(error instanceof Error ? error.message : context.t('file.failed'), 'error');
      });
}

const capital = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
const idOf = (kind: MediaKind, source: Source) =>
  source === 'device' ? kind : `${kind}${capital(source)}`;
const iconOf = (kind: MediaKind, source: Source) =>
  source === 'device' ? kind : `${kind}-${source}`;

const KEYWORDS: Record<MediaKind, Record<Source, string>> = {
  image: {
    device: 'image media upload picture photo file device',
    library: 'image choose gallery uploaded library',
    url: 'image picture photo link web address https',
  },
  video: {
    device: 'video media upload film file device',
    library: 'video choose gallery uploaded library',
    url: 'video youtube vimeo mp4 embed link web address https',
  },
  audio: {
    device: 'audio media upload sound music podcast mp3 file device',
    library: 'audio choose gallery uploaded library',
    url: 'audio sound music podcast mp3 link web address https',
  },
};

const blocks: Block[] = KINDS.flatMap((kind) =>
  SOURCES.map((source) => ({
    id: idOf(kind, source),
    label: `media.${kind}.${source}`,
    keywords: KEYWORDS[kind][source],
    icon: iconOf(kind, source),
    isAvailable: ({ adapters }: ToolContext) => mediaSources(adapters).includes(source),
    run: (context: ToolContext, range?: Range) => {
      addMedia(context, kind, source, range);
    },
  })),
);

/** Image, Video or Audio: a press does the nearest way to add one, ▾ has every way. */
const mediaTool = (kind: MediaKind): Tool => {
  const first = ({ adapters }: ToolContext) => mediaSources(adapters)[0];
  return {
    id: kind,
    label: `media.${kind}`,
    barLabel: (context) => context.t(`media.${kind}.${first(context) ?? 'device'}`),
    icon: kind,
    group: 'insert',
    section: 'insert',
    optionsLabel: `media.${kind}.more`,
    run: (context) => {
      const source = first(context);
      if (source) addMedia(context, kind, source);
    },
    options: (context): ToolOption[] =>
      mediaSources(context.adapters).map((source) => ({
        id: `${kind}-${source}`,
        label: context.t(`media.source.${source}`),
        icon: `source-${source}`,
        run: () => {
          addMedia(context, kind, source);
        },
      })),
  };
};

export const mediaPlugin = definePlugin({
  name: 'media',
  extensions: (context) => [
    mediaImage(context.content),
    mediaVideo(context.content),
    videoEmbed(context.content),
    audioFile(context.content),
    MediaResize.configure({ title: context.t('media.resize') }),
    mediaFiles(context),
  ],
  blocks,
  tools: KINDS.map(mediaTool),
});

export * from './element';
export { MEDIA_NODE } from './files';
export {
  canEditImage,
  cropToRatio,
  drawTurned,
  editedFile,
  editedSize,
  fitCrop,
  FULL_CROP,
  loadForEdit,
  MIN_CROP,
  NO_EDIT,
  turnedSize,
  type CropBox,
  type EditableImage,
  type ImageEdit,
} from './image-edit';
export { insertUrlMedia, mediaTarget, replaceMedia, type UrlMediaValues } from './replace';
export { draggedSize } from './resize';
export type { MediaStorage } from './extension';
export type { UploadPendingResult } from './uploads';
