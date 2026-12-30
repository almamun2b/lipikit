import type { Range } from '@tiptap/core';

import type { MediaKind } from '../../content';
import { definePlugin } from '../../kernel/define';
import type { Block, MediaItem, Tool, ToolContext, ToolOption } from '../../kernel/types';

import { MEDIA_NODE } from './files';
import { mediaFiles } from './extension';
import { audioFile, mediaImage, mediaVideo, videoEmbed } from './nodes';
import { MediaResize } from './resize';

const SOURCES = ['device', 'library', 'url'] as const;
type Source = (typeof SOURCES)[number];
const KINDS: readonly MediaKind[] = ['image', 'video', 'audio'];

const available = (source: Source, { adapters }: ToolContext) =>
  source === 'url' || Boolean(adapters.media?.[source === 'device' ? 'upload' : 'pick']);

const blockFor = (kind: MediaKind, { id = '', src, alt = '' }: MediaItem) =>
  kind === 'audio'
    ? { type: MEDIA_NODE.audio, attrs: { src, title: alt || 'Audio', caption: '' } }
    : { type: MEDIA_NODE[kind], attrs: { mediaId: id, src, alt, caption: '' } };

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
        editor.chain().focus().insertContent(blockFor(kind, item)).run();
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
    isAvailable: (context: ToolContext) => available(source, context),
    run: (context: ToolContext, range?: Range) => {
      addMedia(context, kind, source, range);
    },
  })),
);

/** Image, Video or Audio: a press does the nearest way to add one, ▾ has every way. */
const mediaTool = (kind: MediaKind): Tool => {
  const first = (context: ToolContext) =>
    SOURCES.find((source) => available(source, context)) ?? 'url';
  return {
    id: kind,
    label: `media.${kind}`,
    barLabel: (context) => context.t(`media.${kind}.${first(context)}`),
    icon: kind,
    group: 'insert',
    section: 'insert',
    optionsLabel: `media.${kind}.more`,
    run: (context) => {
      addMedia(context, kind, first(context));
    },
    options: (context): ToolOption[] =>
      SOURCES.filter((source) => available(source, context)).map((source) => ({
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
