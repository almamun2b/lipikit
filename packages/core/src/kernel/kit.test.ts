import { afterEach, describe, expect, it, vi } from 'vitest';

import { isMac } from './shortcuts';
import {
  createKit,
  createLipikitEditor,
  definePlugin,
  parseToolbar,
  presets,
  type Editor,
  type Kit,
} from '../index';

let editors: Editor[] = [];
const make = (content = '<p>Hello world</p>', kit: Kit = createKit()) => {
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return editor;
};
afterEach(() => {
  editors.forEach((editor) => {
    editor.destroy();
  });
  editors = [];
  vi.restoreAllMocks();
});

describe('toolbar strings', () => {
  it('reads groups and rows', () => {
    expect(parseToolbar('a b | c')).toEqual([[['a', 'b'], ['c']]]);
    expect(parseToolbar(['a', ' | b | '])).toEqual([[['a']], [['b']]]);
    expect(parseToolbar(false)).toEqual([]);
  });

  it('warns about a tool that does not exist and leaves it out', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const kit = createKit({ toolbar: 'bold nothing | italic' });
    expect(kit.toolbar).toEqual([[['bold'], ['italic']]]);
    expect(warn).toHaveBeenCalledWith('Lipikit: there is no tool "nothing".');
    expect(kit.moreMenu).toEqual([]);
  });
});

describe('presets', () => {
  it.each(Object.keys(presets) as (keyof typeof presets)[])(
    '%s names only tools that exist, each once',
    (preset) => {
      const warn = vi.spyOn(console, 'warn');
      const kit = createKit({ preset });
      const written = [presets[preset].toolbar, presets[preset].moreMenu].join(' ');
      const named = written.split(/[\s|,]+/).filter(Boolean);
      expect(named.filter((id) => !kit.tools.has(id))).toEqual([]);
      expect(new Set(named).size).toBe(named.length);
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it('the full preset reaches every tool', () => {
    const kit = createKit({ preset: 'full' });
    const menus = createKit({ preset: 'full', menubar: true }).menubar;
    const reached = new Set([
      ...kit.toolbar.flat(2),
      ...(kit.moreMenu ?? []),
      ...menus.flatMap((menu) => menu.groups.flat()),
    ]);
    expect([...kit.tools.keys()].filter((id) => !reached.has(id))).toEqual([]);
  });
});

describe('tools', () => {
  it('resolve to translated, ready-to-draw states', () => {
    const editor = make('<p><strong>Hello</strong></p>');
    editor.commands.setTextSelection({ from: 1, to: 6 });
    const kit = createKit({ locale: 'bn-BD' });
    const other = make('<p><strong>Hello</strong></p>', kit);
    other.commands.setTextSelection({ from: 1, to: 6 });
    expect(kit.toolState('bold', other)).toMatchObject({
      label: 'মোটা',
      icon: 'bold',
      active: true,
      disabled: false,
      shortcut: 'Mod+B',
    });
  });

  it('runs a tool', () => {
    const kit = createKit();
    const editor = make('<p>Hello</p>', kit);
    editor.commands.selectAll();
    kit.toolState('italic', editor)?.run();
    expect(editor.getHTML()).toBe('<p><em>Hello</em></p>');
  });

  it('hides a tool whose adapter is missing', () => {
    const editor = make();
    expect(createKit().toolState('preview', editor)).toBeNull();
    const kit = createKit({ adapters: { preview: (html) => Promise.resolve(html) } });
    expect(kit.toolState('preview', make('', kit))).not.toBeNull();
    expect(
      createKit()
        .toolState('image', editor)
        ?.options?.map((o) => o.id),
    ).toEqual(['image-device', 'image-url']);
  });

  it('puts options of your own in the list of any tool', () => {
    const run = vi.fn();
    const own = { id: 'mine', label: 'Mine', icon: 'library', run };
    const kit = createKit({
      toolOptions: {
        image: [own, { ...own, id: 'first', at: 'start', slash: true, keywords: 'extra' }],
        link: [own],
        color: [own],
      },
    });
    const editor = make('', kit);
    const ids = (id: string) => kit.toolState(id, editor)?.options?.map((option) => option.id);
    expect(ids('image')).toEqual(['own-first', 'image-device', 'image-url', 'own-mine']);
    expect(ids('link')).toEqual(['link', 'own-mine']);
    expect(kit.toolState('color', editor)?.panelOptions?.map(({ id }) => id)).toEqual(['own-mine']);
    kit.toolState('image', editor)!.options!.at(-1)!.run();
    expect(run).toHaveBeenCalledWith(expect.objectContaining({ editor }));
    expect(kit.blocks.find(({ id }) => id === 'image-first')).toMatchObject({ keywords: 'extra' });
    expect(kit.blocks.some(({ id }) => id === 'image-mine')).toBe(false);
  });

  it('says so when options name a tool that can’t take them', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    createKit({ toolOptions: { nothing: [], fontSize: [] } });
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('offers the ways to add media in your order', () => {
    const pick = () => Promise.resolve(null);
    const kit = createKit({ adapters: { media: { pick, sources: ['library', 'url'] } } });
    const state = kit.toolState('image', make('', kit))!;
    expect(state.options?.map(({ id }) => id)).toEqual(['image-library', 'image-url']);
    expect(state.barLabel).toBe('Image from media library');
  });

  it('takes a plugin of your own, with its messages', () => {
    const run = vi.fn();
    const plugin = definePlugin({
      name: 'stamp',
      messages: { en: { 'tool.stamp': 'Stamp' }, bn: { 'tool.stamp': 'সিল' } },
      tools: [{ id: 'stamp', label: 'tool.stamp', icon: 'stamp', run }],
    });
    const kit = createKit({ plugins: [plugin], toolbar: 'stamp', locale: 'bn' });
    const state = kit.toolState('stamp', make('', kit));
    expect(state?.label).toBe('সিল');
    state?.run();
    expect(run).toHaveBeenCalledOnce();
    expect(kit.toolbar).toEqual([[['stamp']]]);
  });

  it('lets you change the words and the keys', () => {
    const kit = createKit({
      messages: { en: { 'tool.bold': 'Strong' } },
      shortcuts: { bold: 'Mod+J', italic: false },
    });
    const editor = make('', kit);
    expect(kit.toolState('bold', editor)).toMatchObject({ label: 'Strong', shortcut: 'Mod+J' });
    expect(kit.toolState('italic', editor)?.shortcut).toBeUndefined();
  });

  it('gives every shortcut to one tool only', () => {
    const keys = [...createKit().tools.values()].flatMap((tool) => tool.shortcut ?? []);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('can leave a built-in plugin out', () => {
    const kit = createKit({ exclude: ['table'] });
    expect(kit.tools.has('table')).toBe(false);
    expect(kit.toolbar.flat(2)).not.toContain('table');
    const editor = make('<table><tr><td>a</td></tr></table>', kit);
    expect(editor.getHTML()).toBe('<p>a</p>');
  });

  it('leaves out the grip that drags a block, and nothing else', () => {
    const names = (kit: Kit) => kit.createExtensions().map(({ name }) => name);
    const all = names(createKit());
    expect(all).toContain('dragHandle');
    expect(names(createKit({ dragHandle: false }))).toEqual(
      all.filter((name) => name !== 'dragHandle'),
    );
  });
});

describe('keys', () => {
  it('reads "Mod" from the platform, whatever the browser calls itself', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh)');
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Linux x86_64');
    expect(isMac()).toBe(false);
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    expect(isMac()).toBe(true);
    vi.restoreAllMocks();
  });
});
