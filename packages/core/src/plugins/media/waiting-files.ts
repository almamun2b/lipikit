import type { MediaItem } from '../../kernel/types';

interface WaitingFile {
  file: File;
  /** Its `blob:` address, which works only while the page is open. */
  url: string;
}

let counter = 0;
/** The ids made in this tab: the others belong to someone else who edits the same text. */
const made = new Set<string>();
export const newId = () => {
  const id = `up-${Date.now().toString(36)}-${counter++}${Math.random().toString(36).slice(2, 6)}`;
  made.add(id);
  return id;
};
export const isOwnId = (id: string) => made.has(id);

/** Of the editors on the page: a picture can be copied from one to another. */
const onPage = new Set<WaitingFiles>();

/**
 * Files of an editor that was just closed. Another language or preset makes a new editor, which
 * takes over the text and asks for them a moment later.
 */
const leaving = new Map<string, File>();
const HANDOVER = 10_000; // ms

/**
 * The added files of one editor that are not stored yet. They are only in this browser tab: their
 * addresses stop working when the page is left. Each block knows its file by the id in `pending`.
 */
export class WaitingFiles {
  readonly #files = new Map<string, WaitingFile>();
  readonly #stored = new Map<string, MediaItem>();

  /** Keeps a file and gives the address that shows it. */
  add(id: string, file: File): string {
    const url = URL.createObjectURL(file);
    this.#files.set(id, { file, url });
    return url;
  }

  get(id: string): WaitingFile | undefined {
    const own = this.#files.get(id);
    if (own) return own;
    for (const other of onPage) {
      const copied = other.#files.get(id);
      if (!copied) continue;
      this.add(id, copied.file);
      return this.#files.get(id);
    }
    const left = leaving.get(id);
    if (!left) return undefined;
    this.add(id, left);
    return this.#files.get(id);
  }

  /** What the file became once it was sent, so undo or a failed save never sends it again. */
  stored(id: string): MediaItem | undefined {
    for (const files of [this, ...onPage]) {
      const media = files.#stored.get(id);
      if (media) return media;
    }
    return undefined;
  }

  keep(id: string, media: MediaItem) {
    this.#stored.set(id, media);
    const file = this.#files.get(id);
    if (file) URL.revokeObjectURL(file.url);
    this.#files.delete(id);
  }

  /** The editor is on screen. Coming back to it gives every file a new address. */
  open() {
    onPage.add(this);
    for (const item of this.#files.values()) item.url ||= URL.createObjectURL(item.file);
  }

  /** The editor was left: the addresses stop working. */
  close() {
    onPage.delete(this);
    for (const [id, item] of this.#files) {
      leaving.set(id, item.file);
      setTimeout(() => leaving.delete(id), HANDOVER);
      URL.revokeObjectURL(item.url);
      item.url = '';
    }
  }
}

const EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const named = (name: string, type: string) =>
  `${name.replace(/\.[^.]+$/, '') || 'image'}.${EXTENSION[type] ?? 'png'}`;

/** A `data:` address decoded in place. Throws when it is damaged. */
export function fromDataUri(source: string, name: string): File {
  const match = /^data:([^;,]*)((?:;[^;,]*)*),(.*)$/s.exec(source);
  if (!match) throw new Error('bad data address');
  const [, type = 'image/png', flags = '', body = ''] = match;
  const text = flags.includes(';base64') ? atob(body) : decodeURIComponent(body);
  const bytes = Uint8Array.from(text, (ch) => ch.charCodeAt(0));
  return new File([bytes], named(name, type), { type });
}

/** A picture of another page, when that site lets this one read it. */
export async function fromAddress(source: string, name: string): Promise<File> {
  const answer = await fetch(source);
  const blob = await answer.blob();
  if (!answer.ok || !blob.type.startsWith('image/')) throw new Error('not a picture');
  return new File([blob], named(name, blob.type), { type: blob.type });
}
