import type { MediaKind } from '../../content';

/** A picture, video or sound your storage holds. */
export interface MediaItem {
  src: string;
  /** Your own id of the file; kept on the block as `data-mediaid`. */
  id?: string;
  alt?: string;
}

export interface UploadOptions {
  kind: MediaKind;
  /** 0 to 100. */
  onProgress: (percent: number) => void;
  signal: AbortSignal;
}

/** A way to add media: a file of the device, your library, or a web address. */
export type MediaSourceName = 'device' | 'library' | 'url';

export interface MediaAdapter {
  /**
   * Stores one file. Throw an `Error` with a message the author can read. Without it, files of the
   * device are shown but can't be saved: their blocks say so and `uploadPending()` fails.
   */
  upload?: (file: File, options: UploadOptions) => Promise<MediaItem>;
  /** Opens your media library; resolve `null` when the author closes it. */
  pick?: (kind: MediaKind) => Promise<MediaItem | null>;
  /**
   * `insert` (default) sends a file as soon as it is added. `save` keeps it in the browser until
   * you call `uploadPending()`, so an abandoned draft leaves nothing behind.
   */
  uploadOn?: 'insert' | 'save';
  /**
   * The ways offered to add media, the first one behind the button itself. Default
   * `['device', 'library', 'url']`; `library` is there only with `pick`.
   */
  sources?: readonly MediaSourceName[];
}

/** Someone or something the author can mention. */
export interface MentionItem {
  /** Your own id; kept in the document as `data-id`. */
  id: string;
  /** What is written after the trigger character. */
  label: string;
  /** A second line in the list, such as a role or an address. */
  detail?: string;
}

export interface MentionSource {
  /** The character that opens the list. Default `@`. */
  char?: string;
  /** Who matches what was typed. `signal` is aborted when the author types on. */
  search: (query: string, options: { signal: AbortSignal }) => Promise<readonly MentionItem[]>;
}

/** The ports to the outside world. A tool whose port is missing is not shown. */
export interface Adapters {
  media?: MediaAdapter;
  /** Turns on mentions; several sources can have their own characters, such as `@` and `#`. */
  mentions?: MentionSource | readonly MentionSource[];
  /** Turns the editor's HTML into what your site shows, usually by sanitizing it on the server. */
  preview?: (html: string) => Promise<string>;
  /** Where per-user preferences are kept. Defaults to `localStorage`. */
  storage?: { get: (key: string) => string | null; set: (key: string, value: string) => void };
}
