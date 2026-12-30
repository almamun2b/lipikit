import type { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Selection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

import {
  acceptFor,
  checkFile,
  mediaKindOf,
  type ContentConfig,
  type MediaKind,
} from '../../content';
import type { Translate } from '../../i18n/translate';

import { fromDataUri, newId, type WaitingFiles } from './waiting-files';

export const MEDIA_NODE = {
  image: 'mediaImage',
  video: 'mediaVideo',
  audio: 'audioFile',
} as const;

const KINDS: readonly MediaKind[] = ['image', 'video', 'audio'];

export interface FileContext {
  content: ContentConfig;
  t: Translate;
  files: WaitingFiles;
  notify: (message: string) => void;
  /** Whether pictures of other pages are fetched and stored; without it they stay where they are. */
  stores: boolean;
}

/** Where blocks dropped or pasted at `pos` go: after the block that holds it, or in an empty line. */
function placeFor(view: EditorView, pos: number): [from: number, to: number] {
  const $pos = view.state.doc.resolve(pos);
  if (!$pos.depth) return [pos, pos];
  const { type, content } = $pos.parent;
  const empty = $pos.depth === 1 && type.name === 'paragraph' && !content.size;
  return [empty ? $pos.before(1) : $pos.after(1), $pos.after(1)];
}

/**
 * Puts blocks after the one that holds `pos`, or in place of an empty line. With `follow` the
 * cursor goes on after them.
 */
export function insertBlocks(
  view: EditorView,
  nodes: readonly Node[],
  pos: number,
  follow = false,
) {
  const { schema } = view.state;
  const [from, to] = placeFor(view, pos);
  const tr = view.state.tr.replaceWith(from, to, nodes);
  if (follow || from !== to) {
    const end = nodes.reduce((sum, node) => sum + node.nodeSize, from);
    // At the end of the text there has to be a line to go on writing.
    const line = schema.nodes.paragraph;
    if (end === tr.doc.content.size && line) tr.insert(end, line.create());
    tr.setSelection(Selection.near(tr.doc.resolve(end)));
  }
  view.dispatch(tr.scrollIntoView());
}

/** Puts one block per file into the document. The files are sent later. */
export function insertFiles(
  view: EditorView,
  list: File[],
  pos: number,
  context: FileContext,
  kinds: readonly MediaKind[] = KINDS,
  follow = false,
) {
  const { content, t, files, notify } = context;
  const { schema } = view.state;
  const nodes = list.flatMap((file) => {
    const problem = checkFile(content, file, kinds);
    if (problem) {
      notify(`${file.name}: ${t(problem)}`);
      return [];
    }
    const kind = mediaKindOf(content, file);
    const type = schema.nodes[MEDIA_NODE[kind]];
    if (!type) return [];
    const id = newId();
    const words = file.name.replace(/\.[^.]+$/, '');
    // A picture and a video have an alt text, a sound has a title.
    return [type.create({ pending: id, src: files.add(id, file), alt: words, title: words })];
  });
  if (!nodes.length) return false;
  insertBlocks(view, nodes, pos, follow);
  return true;
}

/**
 * Sends `file` in place of the one of the picture at `pos`, as one step to undo. The caption, side
 * and shown width stay; the height follows the new shape. Returns what is wrong, or null.
 */
export function replaceWithFile(
  view: EditorView,
  pos: number,
  file: File,
  size: { width: number; height: number },
  { content, t, files }: FileContext,
) {
  const problem = checkFile(content, file, ['image']);
  if (problem) return t(problem);
  const node = view.state.doc.nodeAt(pos);
  if (node?.type.name !== MEDIA_NODE.image) return t('image.editGone');
  const id = newId();
  const width = typeof node.attrs.width === 'number' ? node.attrs.width : null;
  view.dispatch(
    view.state.tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      pending: id,
      src: files.add(id, file),
      name: file.name,
      mediaId: '',
      source: '',
      progress: '',
      failed: '',
      width,
      height: width ? Math.max(1, Math.round((width * size.height) / size.width)) : null,
    }),
  );
  return null;
}

/**
 * Opens the device's own file window and puts what is chosen at the cursor. Call it from a press
 * or a key: browsers open the window only then.
 */
export function pickFiles(editor: Editor, kind: MediaKind, context: FileContext) {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.accept = acceptFor(context.content, [kind]);
  input.hidden = true;
  input.addEventListener('change', () => {
    input.remove();
    if (editor.isDestroyed) return;
    const { view } = editor;
    insertFiles(view, [...(input.files ?? [])], view.state.selection.to, context, [kind], true);
    view.focus();
  });
  input.addEventListener('cancel', () => {
    input.remove();
    if (!editor.isDestroyed) editor.view.focus();
  });
  // Outside any form around the editor, so it is never sent with it.
  document.body.append(input);
  input.click();
}

const wanted = (files: FileList | null | undefined) =>
  [...(files ?? [])].filter((f) => /^(image|video|audio)\//.test(f.type));

/**
 * Pictures copied on their own (a screenshot, "Copy image") become blocks. When the clipboard
 * also carries text, the text wins and its pictures come in through `cleanPastedHtml`.
 */
export function handlePaste(view: EditorView, event: ClipboardEvent, context: FileContext) {
  const list = wanted(event.clipboardData?.files);
  if (!list.length || event.clipboardData?.getData('text/plain').trim()) return false;
  event.preventDefault();
  return insertFiles(view, list, view.state.selection.to, context);
}

/** Files from the desktop become blocks where they land. */
export function handleDrop(
  view: EditorView,
  event: DragEvent,
  moved: boolean,
  context: FileContext,
) {
  const list = [...(event.dataTransfer?.files ?? [])];
  if (moved || !list.length) return false;
  // Also for a file that can't be added: left alone, the browser would open it in place of the page.
  event.preventDefault();
  const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
  return insertFiles(view, list, at ?? view.state.selection.from, context) || true;
}

const TRACKING = 3; // px: an image this small is a tracking pixel, not content

/**
 * Pasted web pages and documents carry their pictures as <img>. Each one becomes a block: one
 * written into the text (`data:`) is a file right away, any other remembers where it is
 * (`source`) and is then fetched. Scripts, styles and metadata are dropped.
 */
export function cleanPastedHtml(html: string, { files, t, stores }: FileContext) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc
    .querySelectorAll('script, style, meta, link, noscript, iframe, object, embed')
    .forEach((el) => {
      el.remove();
    });
  for (const img of doc.querySelectorAll('img')) {
    if (img.closest('figure[data-kind]')) continue; // our own block, copied inside the editor
    const src = img.currentSrc !== '' ? img.currentSrc : (img.getAttribute('src') ?? '');
    const small = [img.width, img.height].some((n) => n > 0 && n <= TRACKING);
    if (!src || small) {
      img.remove();
      continue;
    }
    if (!stores && !src.startsWith('data:')) continue;
    const figure = doc.createElement('figure');
    figure.dataset.kind = 'mediaImage';
    const id = newId();
    const alt = img.getAttribute('alt') ?? '';
    const name = img.dataset.name ?? '';
    figure.dataset.pending = id;
    figure.dataset.alt = alt;
    figure.dataset.name = name;
    if (src.startsWith('data:')) {
      try {
        figure.dataset.src = files.add(id, fromDataUri(src, name || alt));
      } catch {
        figure.dataset.failed = t('file.unreadable');
      }
    } else {
      figure.dataset.source = src;
      figure.dataset.src = src;
    }
    const caption = img.closest('figure')?.querySelector('figcaption')?.textContent.trim();
    if (caption) figure.dataset.caption = caption;
    const link = img.parentElement;
    const target = link?.tagName === 'A' && link.children.length === 1 ? link : img;
    target.replaceWith(figure);
  }
  return doc.body.innerHTML;
}
