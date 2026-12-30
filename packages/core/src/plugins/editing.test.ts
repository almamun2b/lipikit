import { afterEach, describe, expect, it } from 'vitest';

import {
  applyCase,
  applyLink,
  changeCase,
  checkA11y,
  clearFormat,
  createKit,
  createLipikitEditor,
  currentList,
  dropForeignStyles,
  findMatches,
  find,
  formatHtml,
  insertUrlMedia,
  linkAtCursor,
  loadSymbols,
  codeOf,
  mediaTarget,
  moveBlock,
  moveIndent,
  replaceMatches,
  searchSymbols,
  setAlign,
  setDirection,
  setLineHeight,
  setListStyle,
  type Editor,
  defaultContent,
} from '../index';

const kit = createKit();
let editors: Editor[] = [];
const make = (content = '') => {
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  editors.push(editor);
  return editor;
};
afterEach(() => {
  editors.forEach((editor) => {
    editor.destroy();
  });
  editors = [];
});

const STORED = [
  '<h1>Title</h1>',
  '<p class="lede">Intro</p>',
  '<h2 style="text-align: center;">Heading</h2>',
  '<p style="line-height: 1.5;" data-indent="2">Spaced and moved in</p>',
  '<p dir="rtl">مرحبا</p>',
  '<p><strong>b</strong><em>i</em><u>u</u><s>s</s><code>c</code><sub>sub</sub><sup>sup</sup></p>',
  '<p><span style="color: var(--lipikit-ink-red);">ink</span> <mark style="background-color: var(--lipikit-mark-blue);">mark</mark></p>',
  `<p><span style="font-size: 18px; font-family: 'Arial', sans-serif;">type</span></p>`,
  '<ul style="list-style-type: square;"><li><p>one</p></li></ul>',
  '<ol style="list-style-type: bengali;" start="3"><li><p>three</p></li></ol>',
  '<ul data-type="taskList"><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked="checked"><span></span></label><div><p>done</p></div></li></ul>',
  '<blockquote><p>Quoted</p></blockquote>',
  '<div data-icon="info" class="callout"><div><p>Note</p></div></div>',
  '<pre><code class="language-javascript">const a = 1;</code></pre>',
  '<hr>',
  '<p><a href="https://a.com" title="t" target="_blank">link</a></p>',
];

describe('the stored HTML', () => {
  it.each(STORED)('survives a round trip: %s', (html) => {
    const once = make(html).getHTML();
    expect(make(once).getHTML()).toBe(once);
    const parsed = document.createElement('div');
    parsed.innerHTML = once;
    const wanted = document.createElement('div');
    wanted.innerHTML = html;
    expect(parsed.textContent).toContain(wanted.textContent);
    const tag = wanted.firstElementChild;
    expect(parsed.querySelector(tag?.localName ?? 'p')).not.toBeNull();
    for (const element of wanted.querySelectorAll('[style]')) {
      const style = element.getAttribute('style') ?? '';
      const property = style.split(':')[0] ?? '';
      expect(once).toContain(property);
    }
  });

  it('keeps media blocks, their size, side and caption', () => {
    const editor = make(
      '<figure data-kind="mediaImage" data-align="left"><img src="https://a.com/x.png" alt="A cat" width="300" height="200"><figcaption>Cat</figcaption></figure>' +
        '<figure data-kind="videoEmbed"><iframe src="https://player.vimeo.com/video/1" title="Clip"></iframe></figure>' +
        '<figure data-kind="audioFile"><audio src="https://a.com/a.mp3" aria-label="Song" style="width: 320px"></audio></figure>',
    );
    const html = editor.getHTML();
    expect(html).toContain('data-align="left"');
    expect(html).toContain('width="300"');
    expect(html).toContain('<figcaption>Cat</figcaption>');
    expect(html).toContain('title="Clip"');
    expect(html).toContain('aria-label="Song"');
    expect(html).toContain('width: 320px');
  });

  it('drops players of other sites, unsafe links and foreign styles', () => {
    const editor = make(
      '<figure data-kind="videoEmbed"><iframe src="https://evil.example/x"></iframe></figure>' +
        '<p><a href="javascript:alert(1)">x</a></p>' +
        '<p><span style="color: url(x); font-family: Comic">y</span></p>',
    );
    const html = editor.getHTML();
    expect(html).not.toContain('evil');
    expect(html).not.toContain('javascript');
    expect(html).not.toContain('style=');
  });

  it('leaves the colours of other pages behind on paste, and keeps its own', () => {
    expect(dropForeignStyles('<p style="color: red; text-align: center">a</p>')).toBe(
      '<p style="text-align: center;">a</p>',
    );
    const own = '<p data-pm-slice="1 1 []" style="color: red">a</p>';
    expect(dropForeignStyles(own)).toBe(own);
  });
});

describe('text', () => {
  it('changes case and keeps the marks, with words split by bold as one', () => {
    expect(changeCase('lo wORLD', 'title', 'hel')).toBe('lo World');
    expect(changeCase('one. two', 'sentence')).toBe('One. Two');
    const editor = make('<p>hel<strong>lo</strong> world</p>');
    editor.commands.selectAll();
    applyCase(editor, 'title');
    expect(editor.getHTML()).toBe('<p>Hel<strong>lo</strong> World</p>');
  });

  it('clears the look and keeps what things are', () => {
    const editor = make(
      '<h2 style="text-align: center"><a href="https://a.com"><strong>Head</strong></a></h2>',
    );
    editor.commands.selectAll();
    clearFormat(editor);
    expect(editor.getHTML()).toContain('<h2><a');
    expect(editor.getHTML()).not.toContain('<strong>');
    expect(editor.getHTML()).not.toContain('text-align');
  });

  it('puts a link on words and reads it back', () => {
    const editor = make('<p>Read this now</p>');
    editor.commands.setTextSelection({ from: 6, to: 10 });
    const at = linkAtCursor(editor);
    expect(at.text).toBe('this');
    applyLink(editor, { href: 'https://a.com', text: 'that', title: 'T', newWindow: true }, at);
    expect(editor.getHTML()).toBe(
      '<p>Read <a target="_blank" href="https://a.com" title="T">that</a> now</p>',
    );
    editor.commands.setTextSelection(7);
    expect(linkAtCursor(editor)).toMatchObject({
      href: 'https://a.com',
      text: 'that',
      newWindow: true,
    });
  });
});

describe('blocks', () => {
  it('moves a block up and down', () => {
    const editor = make('<p>one</p><p>two</p>');
    editor.commands.setTextSelection(7);
    expect(moveBlock(editor, -1)).toBe(true);
    expect(editor.getHTML()).toBe('<p>two</p><p>one</p>');
    expect(moveBlock(editor, -1)).toBe(false);
  });

  it('indents, spaces, turns and aligns', () => {
    const editor = make('<p>text</p>');
    moveIndent(defaultContent, editor, 1);
    setLineHeight(editor, '2');
    setDirection(editor, 'rtl');
    setAlign(editor, 'justify');
    const html = editor.getHTML();
    expect(html).toContain('data-indent="1"');
    expect(html).toContain('line-height: 2');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('text-align: justify');
    moveIndent(defaultContent, editor, -1);
    expect(editor.getHTML()).not.toContain('data-indent');
  });

  it('styles the list at the cursor, making one first', () => {
    const editor = make('<p>item</p>');
    setListStyle(editor, 'orderedList', 'lower-roman');
    expect(currentList(editor.state)).toEqual({ list: 'orderedList', listStyle: 'lower-roman' });
    expect(editor.getHTML()).toContain('list-style-type: lower-roman');
  });

  it('turns a heading into text before joining it with Backspace', () => {
    const editor = make('<p>a</p><h2>b</h2>');
    editor.commands.setTextSelection(4);
    editor.commands.keyboardShortcut('Backspace');
    expect(editor.getHTML()).toBe('<p>a</p><p>b</p><p></p>');
  });

  it('removes an empty block above and keeps the heading a heading', () => {
    const editor = make('<p>a</p><p></p><h2>b</h2>');
    editor.commands.setTextSelection(6);
    editor.commands.keyboardShortcut('Backspace');
    expect(editor.getHTML()).toBe('<p>a</p><h2>b</h2><p></p>');
  });
});

describe('find and replace', () => {
  it('finds across marks, whole words in any script', () => {
    const editor = make('<p>ca<strong>t</strong> category লিপি লিপিতে</p>');
    const query = { text: 'cat', matchCase: false, wholeWord: false };
    expect(findMatches(editor.state.doc, query)).toHaveLength(2);
    expect(findMatches(editor.state.doc, { ...query, wholeWord: true })).toHaveLength(1);
    expect(
      findMatches(editor.state.doc, { text: 'লিপি', matchCase: false, wholeWord: true }),
    ).toHaveLength(1);
  });

  it('replaces all as one step to undo', () => {
    const editor = make('<p>a a a</p>');
    find(editor, { text: 'a', matchCase: false, wholeWord: false });
    expect(replaceMatches(editor, 'bb', true)).toBe(3);
    expect(editor.getText()).toBe('bb bb bb');
    editor.commands.undo();
    expect(editor.getText()).toBe('a a a');
  });
});

describe('media from a web address', () => {
  it('takes an address of the same site as it is, and http when the rules say so', () => {
    const local = make('<p>x</p>');
    for (const [kind, url] of [
      ['image', '/uploads/a.png'],
      ['video', '/uploads/a.mp4'],
      ['audio', '/uploads/a.mp3'],
    ] as const)
      expect(insertUrlMedia(kit.content, local, kind, { url, text: 'a', caption: '' })).toBeNull();
    expect(local.getHTML()).toMatch(
      /src="\/uploads\/a.png".*src="\/uploads\/a.mp4".*src="\/uploads\/a.mp3"/,
    );
    const { content } = createKit({ content: { media: { protocols: ['http', 'https'] } } });
    const url = 'http://a.test/x.png';
    expect(insertUrlMedia(content, local, 'image', { url, text: 'a', caption: '' })).toBeNull();
    expect(insertUrlMedia(kit.content, local, 'image', { url, text: 'a', caption: '' })).toBe(
      'url.https',
    );
  });

  it('inserts and says what is wrong', () => {
    const editor = make('<p></p>');
    expect(
      insertUrlMedia(defaultContent, editor, 'video', {
        url: 'https://youtu.be/dQw4w9WgXcQ',
        text: '',
        caption: 'c',
      }),
    ).toBeNull();
    expect(editor.getHTML()).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(
      insertUrlMedia(defaultContent, editor, 'image', { url: 'http://x', text: '', caption: '' }),
    ).toBe('url.https');
  });

  it('changes a video between a file and a player of its site', () => {
    expect(mediaTarget(defaultContent, 'mediaVideo', 'https://vimeo.com/5')).toEqual({
      type: 'videoEmbed',
      src: 'https://player.vimeo.com/video/5',
    });
    expect(mediaTarget(defaultContent, 'videoEmbed', '/clips/a.mp4')).toEqual({
      type: 'mediaVideo',
      src: '/clips/a.mp4',
    });
  });
});

describe('the accessibility check', () => {
  const backgrounds = { dark: '#000000', light: '#ffffff' };
  const rules = (html: string) =>
    checkA11y(make(html).state.doc, { backgrounds }).map((issue) => issue.rule);

  it('finds nothing in a good text', () => {
    expect(rules('<h2>A</h2><h3>B</h3><p><a href="/contact">Contact us</a></p>')).toEqual([]);
  });

  it('names each problem', () => {
    expect(
      rules(
        '<h1>Again</h1><h4>Skipped</h4><h2></h2><p><a href="/a">here</a></p>' +
          '<figure data-kind="mediaImage"><img src="https://a.com/x.png" alt=""></figure>' +
          '<table><tr><td><p>x</p></td></tr></table>' +
          '<p><span style="color: #111111">dark</span></p>',
      ),
    ).toEqual([
      'secondTitle',
      'headingSkipped',
      'emptyHeading',
      'vagueLink',
      'alt',
      'tableHeaders',
      'contrast',
    ]);
  });
});

describe('helpers', () => {
  it('lays out source code without changing paragraphs', () => {
    expect(formatHtml('<ul><li><p>a <strong>b</strong></p></li></ul>')).toBe(
      '<ul>\n  <li>\n    <p>a <strong>b</strong></p>\n  </li>\n</ul>',
    );
  });

  it('finds symbols by their words', async () => {
    const groups = await loadSymbols.characters();
    expect(searchSymbols(groups, 'euro').map((item) => item.char)).toContain('€');
    expect(codeOf('€')).toBe('U+20AC');
    expect((await loadSymbols.emoji()).length).toBeGreaterThan(5);
  });
});
