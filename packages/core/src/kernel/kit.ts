import { Editor, type EditorOptions, type Extensions } from '@tiptap/core';

import { resolveContent, type ContentConfig, type DeepPartial } from '../content';
import { builtinMessages } from '../i18n';
import { createTranslator, type MessageCatalog, type Translate } from '../i18n/translate';
import { basePlugin } from '../plugins/base';
import { behaviourPlugin, dragHandlePlugin } from '../plugins/behaviour';
import { blocksPlugin } from '../plugins/blocks';
import { dateTimePlugin } from '../plugins/date-time';
import { detailsPlugin } from '../plugins/details';
import { documentPlugin } from '../plugins/document';
import { emojiSuggestPlugin } from '../plugins/emoji';
import { helpPlugin } from '../plugins/help';
import { invisiblePlugin } from '../plugins/invisible';
import { linkPlugin } from '../plugins/link';
import { listsPlugin } from '../plugins/lists';
import { mediaPlugin } from '../plugins/media';
import { mentionPlugin } from '../plugins/mention';
import { outlinePlugin } from '../plugins/outline';
import { slashPlugin } from '../plugins/slash';
import { tablePlugin } from '../plugins/table';
import { textPlugin } from '../plugins/text';
import {
  DEFAULT_CONTEXT_MENU,
  DEFAULT_MENUS,
  presets,
  type MenuSpec,
  type Preset,
  type PresetName,
  type ContextMenuSpec,
} from '../presets';

import { LipikitCore } from './context';
import { resolveTool } from './resolve';
import { matchesShortcut, toKeymap, type KeyPress } from './shortcuts';
import { parseToolbar, toolIds, type ToolbarInput, type ToolbarLayout } from './toolbar';
import type {
  Adapters,
  Block,
  LipikitPlugin,
  OwnToolOption,
  PluginContext,
  StatusEntry,
  Tool,
  ToolContext,
  ToolState,
  UiExtensions,
} from './types';
import { shortcutOverrides } from './shortcut-extension';

/** The plugins that make up the editor, in the order they are set up. */
export const builtinPlugins: readonly LipikitPlugin[] = [
  basePlugin,
  textPlugin,
  blocksPlugin,
  listsPlugin,
  tablePlugin,
  detailsPlugin,
  outlinePlugin,
  linkPlugin,
  mediaPlugin,
  documentPlugin,
  dateTimePlugin,
  invisiblePlugin,
  helpPlugin,
  behaviourPlugin,
  dragHandlePlugin,
  slashPlugin,
  emojiSuggestPlugin,
  mentionPlugin,
];

export interface LipikitOptions {
  /** Which tools are shown, and where. Every preset reads and writes the same documents. */
  preset?: PresetName;
  /** Your plugins. One with the name of a built-in one replaces it. */
  plugins?: readonly LipikitPlugin[];
  /** Names of built-in plugins to leave out. What they write is then not kept. */
  exclude?: readonly string[];
  /** Extra TipTap extensions. */
  extensions?: Extensions;
  /** Rules about the document; give the server sanitizer the same. */
  content?: DeepPartial<ContentConfig>;
  /** `"bold italic | link"`, several rows as an array, or `false`. */
  toolbar?: ToolbarInput;
  /** Tools listed in the `+` menu besides those that didn't fit; `false` removes the menu. */
  moreMenu?: string | false;
  /** New keys per tool id; `false` takes a tool's keys away. */
  shortcuts?: Readonly<Record<string, string | false>>;
  /** `en`, `bn`, or one you give messages for. */
  locale?: string;
  /** Your texts, over the built-in ones. */
  messages?: MessageCatalog;
  /** Options of your own in the ▾ list of a tool, by its name: `{ image: [{ id, label, run }] }`. */
  toolOptions?: Readonly<Record<string, readonly OwnToolOption[]>>;
  adapters?: Adapters;
  placeholder?: string;
  /**
   * The line under the text: `path`, `words`, `characters`, `readingTime` and `autosave`, or
   * your own names; `|` pushes what follows to the right. `false` hides it.
   */
  statusBar?: string | boolean;
  /** `true` for the usual menus (Edit, View, Insert…), or your own. */
  menubar?: boolean | readonly MenuSpec[];
  /** `true` for the usual right-click menu in tables and links, or your own. */
  contextMenu?: boolean | readonly ContextMenuSpec[];
  /**
   * `false` takes away the grip beside a block, with which it is dragged up or down. The tools that
   * move a block, and their keys, stay.
   */
  dragHandle?: boolean;
}

/** A menu of the menubar, with the tools that exist. */
export interface MenuLayout {
  id: string;
  label: string;
  groups: readonly (readonly string[])[];
}

/** A part of the right-click menu, with the tools that exist. */
export interface ContextMenuLayout {
  in: string;
  groups: readonly (readonly string[])[];
}

export interface Kit {
  content: ContentConfig;
  t: Translate;
  locale: string;
  adapters: Adapters;
  tools: ReadonlyMap<string, Tool>;
  blocks: readonly Block[];
  toolbar: ToolbarLayout;
  /** The items of the line under the text, such as `path | words readingTime`. */
  statusBar: string;
  /** What plugins keep in that line. */
  statusEntries: readonly StatusEntry[];
  /** Empty when there is no menubar. */
  menubar: readonly MenuLayout[];
  /** Empty when the browser's own menu is always shown. */
  contextMenu: readonly ContextMenuLayout[];
  /** Ids of the tools in the `+` menu; `null` when there is no menu. */
  moreMenu: readonly string[] | null;
  /** The keys of a tool after the overrides. */
  shortcutOf: (id: string) => string | undefined;
  /** Several people edit the text at once, so it is not set from outside. */
  shared: boolean;
  /** A fresh set of TipTap extensions for one editor. */
  createExtensions: (ui?: UiExtensions) => Extensions;
  /** What tools and blocks of an editor made from this kit get. */
  context: (editor: Editor) => ToolContext;
  /** A tool as it is now; null when it is unknown or can't exist here. */
  toolState: (id: string, editor: Editor) => ToolState | null;
  /** The tool behind a key; in a text that may only be read, just the ones that change nothing. */
  toolForKey: (event: KeyPress, editable?: boolean) => Tool | undefined;
}

const READING_KEYS = ['find', 'fullscreen', 'help'];
const UI_KEYS = [...READING_KEYS, 'link', 'clear'];

const byKey = <T>(items: readonly T[], key: (item: T) => string) => [
  ...new Map(items.map((item) => [key(item), item])).values(),
];

export function createKit(options: LipikitOptions = {}): Kit {
  const preset: Preset = presets[options.preset ?? 'full'];
  const content = resolveContent(options.content);
  const adapters = options.adapters ?? {};
  const locale = options.locale ?? 'en';
  const overrides = options.shortcuts ?? {};

  const excluded = new Set(options.exclude);
  if (options.dragHandle === false) excluded.add('dragHandle');
  const plugins = byKey(
    [...builtinPlugins, ...(options.plugins ?? [])],
    (plugin) => plugin.name,
  ).filter((plugin) => !excluded.has(plugin.name));
  const shared = plugins.some((plugin) => plugin.shared);

  const t = createTranslator(locale, [
    builtinMessages,
    ...plugins.flatMap((plugin) => (plugin.messages ? [plugin.messages] : [])),
    ...(options.messages ? [options.messages] : []),
  ]);

  const tools = new Map(
    plugins.flatMap((plugin) => plugin.tools ?? []).map((tool) => [tool.id, tool]),
  );
  const usualTools = new Set(builtinPlugins.flatMap((plugin) => plugin.tools ?? []));
  const added = new Set([...tools.values()].filter((tool) => !usualTools.has(tool)));
  const toolOptions = options.toolOptions ?? {};
  for (const id of Object.keys(toolOptions)) {
    const tool = tools.get(id);
    if (!tool) console.warn(`Lipikit: there is no tool "${id}" to add options to.`);
    else if (tool.control)
      console.warn(`Lipikit: "${id}" is a field, not a list, and can't take options.`);
  }
  const ownBlocks = Object.entries(toolOptions).flatMap(([toolId, own]) =>
    own
      .filter(({ slash }) => slash)
      .map(({ id, label, icon, keywords = '', run }): Block => ({
        id: `${toolId}-${id}`,
        label,
        keywords,
        icon: icon ?? toolId,
        run: (tool, range) => {
          if (range) tool.editor.chain().focus().deleteRange(range).run();
          run(tool);
        },
      })),
  );
  const blocks = byKey(
    [...plugins.flatMap((plugin) => plugin.blocks ?? []), ...ownBlocks],
    (block) => block.id,
  );

  const known = (id: string) => {
    if (tools.has(id)) return true;
    console.warn(`Lipikit: there is no tool "${id}".`);
    return false;
  };
  const requested = options.toolbar ?? preset.toolbar;
  const toolbar = parseToolbar(requested)
    .map((row) =>
      row
        // A preset may name tools of a plugin that was left out; only your own names are checked.
        .map((group) => group.filter(options.toolbar === undefined ? (id) => tools.has(id) : known))
        .filter((group) => group.length),
    )
    .filter((row) => row.length);

  const placed = new Set(toolIds(toolbar));
  const usual = options.toolbar === undefined ? preset.moreMenu : '';
  const named = new Set(usual.split(/\s+/));
  const joining = usual
    ? [...tools.values()].filter(({ id, inMenu }) => inMenu && !named.has(id))
    : [];
  const listed = options.moreMenu ?? (usual && [usual, ...joining.map(({ id }) => id)].join(' '));
  const moreMenu =
    listed === false
      ? null
      : listed
          .split(/\s+/)
          .filter((id) => id && !placed.has(id) && (options.moreMenu ? known(id) : tools.has(id)));

  const shortcutOf = (id: string) => {
    const own = overrides[id];
    return own === false ? undefined : (own ?? tools.get(id)?.shortcut);
  };

  const statusEntries = plugins.flatMap((plugin) => plugin.status ?? []);
  const statusBar = (() => {
    if (options.statusBar === false) return '';
    let line = preset.statusBar;
    if (typeof options.statusBar === 'string') line = options.statusBar;
    else if (content.limits.characters !== null) line += ' characters';
    const named = new Set(line.split(/\s+/));
    return [line, ...statusEntries.map(({ name }) => name).filter((name) => !named.has(name))]
      .join(' ')
      .trim();
  })();

  const groupsOf = (items: string, usual: boolean) =>
    items
      .split('|')
      .map((group) =>
        group.split(/\s+/).filter((name) => name && (usual ? tools.has(name) : known(name))),
      )
      .filter((group) => group.length);
  const wanted = options.menubar ?? preset.menubar ?? false;
  const menubar = (wanted === true ? DEFAULT_MENUS : wanted || []).flatMap(
    ({ id, label, items }) => {
      const groups = groupsOf(items, wanted === true);
      return groups.length ? [{ id, label, groups }] : [];
    },
  );
  const right = options.contextMenu ?? preset.contextMenu ?? false;
  const contextMenu = (right === true ? DEFAULT_CONTEXT_MENU : right || []).flatMap((spec) => {
    const groups = groupsOf(spec.items, right === true);
    return groups.length ? [{ in: spec.in, groups }] : [];
  });

  const context = (editor: Editor): ToolContext => ({
    editor,
    content,
    t,
    locale,
    adapters,
    blocks,
    get ui() {
      return editor.storage.lipikit.bridge;
    },
    get memory() {
      return editor.storage.lipikit.memory;
    },
  });

  const createExtensions = (ui: UiExtensions = {}): Extensions => {
    const pluginContext: PluginContext = {
      shared,
      content,
      t,
      locale,
      adapters,
      context,
      ui,
      placeholder: options.placeholder ?? t('editor.placeholder'),
    };
    return byKey(
      [
        LipikitCore,
        ...plugins.flatMap((plugin) => plugin.extensions?.(pluginContext) ?? []),
        ...(options.extensions ?? []),
        shortcutOverrides({ overrides, tools, added, context }),
      ],
      (extension) => extension.name,
    );
  };

  return {
    content,
    t,
    shared,
    locale,
    adapters,
    tools,
    blocks,
    toolbar,
    moreMenu,
    statusBar,
    statusEntries,
    menubar,
    contextMenu,
    shortcutOf,
    createExtensions,
    context,
    toolState: (id, editor) => {
      const tool = tools.get(id);
      return tool ? resolveTool(tool, context(editor), overrides[id], toolOptions[id]) : null;
    },
    toolForKey: (event, editable = true) =>
      [...tools.values()].find((tool) => {
        const keys = shortcutOf(tool.id);
        const known = editable ? UI_KEYS : READING_KEYS;
        return known.includes(tool.id) && keys ? matchesShortcut(event, keys) : false;
      }),
  };
}

export interface CreateEditorOptions extends Partial<Omit<EditorOptions, 'extensions'>> {
  kit?: Kit;
}

/** A headless editor, for tests, scripts and UIs of your own. */
export function createLipikitEditor({ kit = createKit(), ...options }: CreateEditorOptions = {}) {
  // Content given to a shared text would be added to it again by everyone who opens it.
  if (kit.shared) delete options.content;
  // `behaviour.css` has these styles. TipTap's own copy would win over it, black cursor and all.
  return new Editor({ injectCSS: false, ...options, extensions: kit.createExtensions() });
}

export { toKeymap };
