import type { Editor, Extensions, Range } from '@tiptap/core';

import type { ContentConfig, MediaKind } from '../content';
import type { MessageCatalog, Translate } from '../i18n/translate';

/** The headings of the `+` menu, in order. */
export const SECTIONS = ['insert', 'text', 'paragraph', 'tools'] as const;
export type Section = (typeof SECTIONS)[number];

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

export type UiFlag = 'find' | 'focus' | 'fullscreen' | 'spellcheck';

/** What core asks of whatever draws the editor. */
export interface UiBridge {
  openDialog: (name: string, data?: unknown) => void;
  toggle: (flag: UiFlag) => void;
  isOn: (flag: UiFlag) => boolean;
  notify: (message: string, kind: 'error' | 'info') => void;
}

/** One remark in a thread. */
export interface CommentEntry {
  id: string;
  author: string;
  text: string;
  /** ISO 8601. */
  createdAt: string;
}

/** A conversation about a piece of the text, which carries the thread's id. */
export interface CommentThread {
  id: string;
  /** The words that were commented on. */
  quote: string;
  resolved: boolean;
  comments: CommentEntry[];
}

/** Where the threads are kept: your API, or a shared document. */
export interface CommentStore {
  list: () => CommentThread[] | Promise<CommentThread[]>;
  create: (thread: CommentThread) => void | Promise<void>;
  reply: (threadId: string, comment: CommentEntry) => void | Promise<void>;
  setResolved: (threadId: string, resolved: boolean) => void | Promise<void>;
  remove: (threadId: string) => void | Promise<void>;
  /** Calls back when others change the threads; returns how to stop. */
  subscribe?: (onChange: () => void) => () => void;
}

export interface FormField {
  name: string;
  /** A message key, or the text itself. */
  label: string;
  multiline?: boolean;
  /** A long field of code, such as a formula: in a code font, with its lines as they are. */
  code?: boolean;
  value?: string;
  /** A line under the field; a message key, or the text itself. */
  hint?: string;
  /** The value is HTML: it is shown as the editor would show it, and not typed. */
  html?: boolean;
}

/** A small window of fields, asked for with `ui.openDialog('form', request)`. */
export interface FormRequest {
  title: string;
  submitLabel: string;
  fields: readonly FormField[];
  /** What is wrong with the values, as a message key or text; nothing when they are fine. */
  validate?: (values: Readonly<Record<string, string>>) => string | null;
  /**
   * Brings the values while the window is open, such as the answer of a model as it is written.
   * The author can stop it, keep what has come and ask again. `signal` is aborted then, and when
   * the window closes. A rejected promise shows its error.
   */
  fill?: (
    set: (values: Readonly<Record<string, string>>) => void,
    signal: AbortSignal,
  ) => Promise<void>;
  /** What is said while `fill` works; a message key, or the text itself. */
  fillLabel?: string;
  /** Called once the window has closed and the text has the focus again. */
  onSubmit: (values: Readonly<Record<string, string>>) => void;
  /** Called when the window closes without being sent. */
  onCancel?: () => void;
}

/** What a tool remembers between presses, per editor. */
export interface ToolMemory {
  get: <T>(key: string, fallback: T) => T;
  set: (key: string, value: unknown) => void;
}

export interface ToolContext {
  editor: Editor;
  content: ContentConfig;
  t: Translate;
  /** The locale of the editor, such as `en` or `bn`. */
  locale: string;
  adapters: Adapters;
  ui: UiBridge;
  memory: ToolMemory;
  blocks: readonly Block[];
}

/** One choice behind a tool's ▾, ready to draw. */
export interface ToolOption {
  id: string;
  label: string;
  icon?: string;
  /** Drawn before the name: "i, ii, iii". */
  sample?: string;
  /** A swatch of this colour is drawn before the label. */
  color?: string;
  /** Draws the label in this font. */
  fontFamily?: string;
  group?: string;
  active?: boolean;
  disabled?: boolean;
  shortcut?: string;
  run: () => void;
}

/**
 * An option of your own in the ▾ list of a tool that exists already, such as "From our media" under
 * the image button.
 */
export interface OwnToolOption {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** The name of an icon: one of the editor's, or one you give in `icons`. */
  icon?: string;
  /** Where it stands in the list. Default `end`. */
  at?: 'start' | 'end';
  /** Also lists it in the `/` menu; `keywords` are extra words that find it there. */
  slash?: boolean;
  keywords?: string;
  isDisabled?: (context: ToolContext) => boolean;
  run: (context: ToolContext) => void;
}

type FromContext<T> = T | ((context: ToolContext) => T);

/**
 * One tool of the editor: a button, a toggle, a dropdown or a panel. It is plain data and
 * functions, so any UI can draw it. Add your own with `defineTool`.
 */
export interface Tool {
  /** What a toolbar string names. A tool with the id of a built-in one replaces it. */
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** What its button does, when that is only one of its choices. */
  barLabel?: (context: ToolContext) => string;
  /** The name of an icon; the UI draws it. */
  icon: FromContext<string>;
  /** Tools of one group sit together. */
  group?: string;
  /** Its heading in the `+` menu. */
  section?: Section;
  /** A control of its own instead of a button, such as `blockSelect` or `fontSize`. */
  control?: string;
  /** "Mod+Shift+L"; Mod is Ctrl, or ⌘ on a Mac. */
  shortcut?: string;
  /** A panel behind ▾, such as `ink` or `tableGrid`. */
  panel?: string;
  /** The button does nothing by itself: all of it opens the list. */
  listOnly?: boolean;
  /** Never leaves the bar. */
  pinned?: boolean;
  /** Gets a place in the bar only when the others have theirs. */
  late?: boolean;
  /** Listed in the `+` menu of a preset that has one, without being named. */
  inMenu?: boolean;
  /** Stands at the right end of the bar. */
  end?: boolean;
  /** Also works, and is shown, in an editor whose text can only be read. */
  whileReadOnly?: boolean;
  run?: (context: ToolContext) => void;
  isActive?: (context: ToolContext) => boolean;
  isDisabled?: (context: ToolContext) => boolean;
  /** A message key saying why it is disabled. */
  disabledReason?: string;
  /** `false` when the tool can't exist here (its adapter is missing): it is not shown at all. */
  isAvailable?: (context: ToolContext) => boolean;
  options?: (context: ToolContext) => ToolOption[];
  /** A message key naming the list behind ▾. */
  optionsLabel?: string;
  /** The colour drawn under the icon. */
  color?: (context: ToolContext) => string | undefined;
  /** What a control such as a select shows. */
  value?: (context: ToolContext) => string | number | null;
}

/** A tool as it is right now: everything resolved and translated, ready to draw. */
export interface ToolState {
  id: string;
  label: string;
  barLabel: string;
  icon: string;
  group: string;
  section: Section;
  control: string;
  shortcut?: string;
  panel?: string;
  listOnly: boolean;
  pinned: boolean;
  late: boolean;
  end: boolean;
  whileReadOnly: boolean;
  active: boolean | undefined;
  disabled: boolean;
  reason?: string;
  options?: ToolOption[];
  /** Options of yours for a tool with a panel: they are drawn under it. */
  panelOptions?: ToolOption[];
  optionsLabel?: string;
  color?: string;
  value: string | number | null;
  run: () => void;
}

/** A block the author can insert: an entry of the `/` menu. */
export interface Block {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** Extra words the `/` menu matches. */
  keywords: string;
  icon: string;
  /** Set on the kinds of text line, which the block select lists; `tag` is shown beside it. */
  textStyle?: { tag: string; isActive: (context: ToolContext) => boolean };
  isAvailable?: (context: ToolContext) => boolean;
  run: (context: ToolContext, range?: Range) => void;
}

export interface PluginContext {
  /** Whether a plugin shares the text with others while it is edited. */
  shared: boolean;
  content: ContentConfig;
  t: Translate;
  locale: string;
  adapters: Adapters;
  placeholder: string;
  /** The context of one of the kit's editors, for extensions that act like a tool. */
  context: (editor: Editor) => ToolContext;
  /** How the `/` menu is drawn; given by the UI. */
  ui: UiExtensions;
}

/** What a UI package hands to core when it creates the extensions. */
export interface UiExtensions {
  /** Draws the lists that open while typing: the `/` menu, mentions and `:` emoji. */
  suggestionMenu?: () => SuggestionMenuRenderer;
}

/** One entry of a list that opens while typing, ready to draw. */
export interface SuggestionItem {
  id: string;
  label: string;
  /** The name of an icon. */
  icon?: string;
  /** Drawn in place of an icon, such as the emoji itself. */
  sample?: string;
  /** A second line. */
  detail?: string;
}

export interface SuggestionMenuProps {
  editor: Editor;
  /** What the list is called for a screen reader. */
  name: string;
  items: readonly SuggestionItem[];
  /** Shown when nothing matches; without it the list is not drawn then. */
  emptyText?: string;
  command: (item: SuggestionItem) => void;
  /** Places the element by the cursor; returns how to let go of it. */
  mount: (element: HTMLElement) => () => void;
}

export interface SuggestionMenuRenderer {
  onStart: (props: SuggestionMenuProps) => void;
  onUpdate: (props: SuggestionMenuProps) => void;
  onKeyDown: (event: KeyboardEvent) => boolean;
  onExit: () => void;
}

/** Something a plugin keeps in the line under the text, such as who else is here. */
export interface StatusEntry {
  /** Its name in the `statusBar` option. It stands at the end when it is not named there. */
  name: string;
  /** Draws it in `element` and keeps it up to date. Returns how to stop. */
  mount: (element: HTMLElement, context: ToolContext) => () => void;
}

export interface LipikitPlugin {
  /** A plugin with the name of a built-in one replaces it. */
  name: string;
  /** Differs when the plugin was made with other options that need a new editor. */
  key?: string;
  /**
   * The text is edited by several people at once: the plugin brings its own undo history, the
   * text is not set from outside, and files being added elsewhere are left to who added them.
   */
  shared?: boolean;
  extensions?: (context: PluginContext) => Extensions;
  tools?: readonly Tool[];
  blocks?: readonly Block[];
  status?: readonly StatusEntry[];
  messages?: MessageCatalog;
}
