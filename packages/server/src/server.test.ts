// @vitest-environment node
import { defaultContent, deviceFont, themeSwatches, uniqueId } from '@lipikit/core/content';
import { describe, expect, it } from 'vitest';

import {
  createSanitizer,
  highlightCode,
  htmlToText,
  publishable,
  readingMinutes,
  resizeMedia,
  sanitize,
  withHeadingIds,
  wrapTables,
} from './index';

const YT = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';

describe('sanitize', () => {
  it('keeps mentions and nothing else of a span', () => {
    const mention =
      '<span class="mention" data-type="mention" data-id="u1" data-label="Ada" data-char="@">@Ada</span>';
    expect(sanitize(`<p>${mention}</p>`)).toBe(`<p>${mention}</p>`);
    expect(sanitize('<p><span data-type="widget" data-x="1" onclick="a()">x</span></p>')).toBe(
      '<p><span>x</span></p>',
    );
  });

  it('removes scripts, handlers, strange players and styles', () => {
    const out = sanitize(
      '<p onclick="x()">hi</p><script>alert(1)</script><iframe src="https://evil.test"></iframe><img src="https://a.test/x.png" onerror="alert(1)" style="x:y">',
    );
    expect(out).not.toMatch(/script|iframe|onclick|onerror|style/i);
    expect(out).toContain('<p>hi</p>');
    expect(out).toContain('<img src="https://a.test/x.png" />');
  });

  it('drops javascript:, data: and plain http media', () => {
    const out = sanitize(
      '<a href="javascript:alert(1)">x</a><a href="data:text/html;base64,AAAA">y</a><img src="data:image/png;base64,AAAA"><img src="http://insecure.test/a.png"><a href="//evil.test">z</a><a href="/\\evil.test">w</a>',
    );
    expect(out).not.toMatch(/javascript:|data:|http:\/\/insecure|[/\\]evil/);
  });

  it('opens a link in a new window only when the author chose that', () => {
    const here = sanitize('<a href="https://example.com">x</a>');
    expect(here).not.toContain('target');
    expect(here).toContain('rel="noopener noreferrer"');
    const away = sanitize(
      '<a href="https://example.com" target="_blank" title=" Docs " rel="opener">x</a>',
    );
    expect(away).toContain('target="_blank"');
    expect(away).toContain('title="Docs"');
    expect(away).toContain('rel="noopener noreferrer"');
    expect(sanitize('<a href="/contact" target="evil" title=" ">x</a>')).toBe(
      '<a href="/contact" rel="noopener">x</a>',
    );
    expect(sanitize('<a href="tel:+8801">x</a>')).toContain('href="tel:+8801"');
  });

  it('keeps a code block focusable and a checklist box read-only and named', () => {
    expect(
      sanitize('<pre tabindex="-1" onfocus="x()"><code class="language-ts">a</code></pre>'),
    ).toBe('<pre tabindex="0"><code class="language-ts">a</code></pre>');
    const out = sanitize(
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked onclick="x()" name="a" /></label><div><p>Done</p></div></li></ul><input type="text" value="x" />',
    );
    expect(out).toContain('<input type="checkbox" disabled checked aria-label="Done" />');
    expect(out).not.toMatch(/onclick|name=|value=|type="text"/);
  });

  it('keeps a configured player and fixes how it is sandboxed', () => {
    for (const src of [
      YT,
      `${YT}?start=90`,
      'https://player.vimeo.com/video/76979871?h=abcdef1234',
    ]) {
      const out = sanitize(
        `<figure data-kind="videoEmbed"><iframe src="${src}" allow="camera; microphone" sandbox="allow-top-navigation" onload="x()"></iframe></figure>`,
      );
      expect(out).toContain(`src="${src}"`);
      expect(out).toContain('title="Video"');
      expect(out).toContain(
        'sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"',
      );
      expect(out).not.toMatch(/camera|top-navigation|onload/);
    }
  });

  it.each([
    'https://evil.test/embed/x',
    'https://www.youtube-nocookie.com.evil.test/embed/x',
    'http://www.youtube-nocookie.com/embed/x',
    '//www.youtube-nocookie.com/embed/x',
    '/embed/x',
    'javascript:alert(1)',
  ])('removes a player from %s', (src) => {
    expect(sanitize(`<iframe src="${src}"></iframe>`)).not.toContain('iframe');
  });

  it('keeps audio and video only from a safe address, with controls', () => {
    const out = sanitize(
      '<audio src="https://a.test/ep.mp3" autoplay onerror="x()"></audio><audio src="http://a.test/ep.mp3"></audio><video src="/media/a.mp4" autoplay></video><video src="javascript:x()"></video>',
    );
    expect(out).toContain(
      '<audio src="https://a.test/ep.mp3" controls preload="metadata" aria-label="Audio">',
    );
    expect(out).toContain('<video src="/media/a.mp4" controls preload="metadata">');
    expect(out).not.toMatch(/autoplay|onerror|http:|javascript/);
  });

  it.each([
    'width="400"',
    'width="5" height="5"',
    'width="40%" height="300"',
    'style="position:fixed;width:400px"',
  ])('drops a size it cannot trust: %s', (size) => {
    expect(sanitize(`<img src="https://x.test/a.png" alt="a" ${size}>`)).not.toMatch(
      /width=|style=/,
    );
  });

  it.each([
    '<p style="line-height:1.5">a</p>',
    '<p style="text-align:justify;line-height:2">a</p>',
    '<h2 data-indent="3">a</h2>',
    '<p dir="rtl">a</p>',
    '<ol style="list-style-type:lower-greek" start="4"><li>a</li></ol>',
    '<ul style="list-style-type:square"><li>a</li></ul>',
    '<p><span style="color:var(--lipikit-ink-red)">a</span></p>',
    '<p><span style="color:#12ab9f">a</span></p>',
    '<p><mark style="background-color:var(--lipikit-mark-yellow)">a</mark></p>',
    '<p><mark style="background-color:#ffff00;color:#000000">a</mark></p>',
  ])('keeps %s', (html) => {
    expect(sanitize(html)).toBe(html);
  });

  it.each([
    '<p style="line-height:99">a</p>',
    '<p style="color:#123456">a</p>',
    '<p data-indent="7" dir="auto">a</p>',
    '<ol style="list-style-type:url(x)" type="a"><li>a</li></ol>',
    '<ul style="list-style-type:decimal"><li>a</li></ul>',
    '<p><span style="color:var(--background)">a</span></p>',
    '<p><span style="color:rgba(1,2,3,0.1);position:fixed">a</span></p>',
    '<p><span style="font-family:url(https://evil.test/x)">a</span></p>',
    '<p><mark style="background-color:red;color:#123456">a</mark></p>',
    '<blockquote style="position:fixed">a</blockquote>',
  ])('drops what the content rules do not allow: %s', (html) => {
    expect(sanitize(html)).not.toMatch(/style|data-indent="|dir="|type=/);
  });

  it('keeps every font the editor can write', () => {
    const fonts = [
      ...defaultContent.fonts,
      deviceFont(defaultContent, 'Noto Sans Bengali'),
    ].flatMap((font) => (font ? [font] : []));
    for (const { stack } of fonts) {
      const out = sanitize(`<p><span style="font-family: ${stack}">a</span></p>`);
      expect(out.replaceAll('&#39;', "'")).toContain(`font-family:${stack}`);
    }
  });

  it('follows content rules of your own', () => {
    const own = createSanitizer({
      content: { textColors: themeSwatches('ink', '--'), customColors: false, headingLevels: [2] },
    });
    expect(own('<p><span style="color:var(--ink-red)">a</span></p>')).toContain('var(--ink-red)');
    expect(own('<p><span style="color:#123456">a</span></p>')).not.toContain('style');
    expect(own('<h1>a</h1><h2>b</h2>')).toBe('a<h2>b</h2>');
  });

  it('lets your plugins add their own markup', () => {
    const own = createSanitizer({
      extend: (options) => ({ ...options, allowedTags: [...(options.allowedTags || []), 'kbd'] }),
    });
    expect(own('<kbd>K</kbd>')).toBe('<kbd>K</kbd>');
    expect(sanitize('<kbd>K</kbd>')).toBe('K');
  });

  it('is stable: sanitizing twice changes nothing', () => {
    const once = sanitize(
      `<p>a <a href="https://example.com">b</a></p><img src="https://a.test/x.png" alt="&quot;x&quot;"><figure data-kind="videoEmbed"><iframe src="${YT}" title="Demo"></iframe><figcaption>c</figcaption></figure><p><span style="font-family: 'Arial', sans-serif">f</span></p><figure data-kind="audioFile"><audio src="https://a.test/ep.mp3" style="width: 320px"></audio></figure>`,
    );
    expect(sanitize(once)).toBe(once);
  });
});

describe('helpers', () => {
  it('keeps slanted and struck words written the old way, and the id of a stored file', () => {
    expect(sanitize('<p><i>a</i> <strike>b</strike></p>')).toBe('<p><em>a</em> <s>b</s></p>');
    const figure = (id: string) =>
      sanitize(
        `<figure data-kind="mediaImage" data-mediaid="${id}"><img src="/a.png" alt=""></figure>`,
      );
    expect(figure('file-42')).toContain('data-mediaid="file-42"');
    expect(figure('')).not.toContain('data-mediaid');
    expect(figure('x'.repeat(300))).not.toContain('data-mediaid');
  });

  it('keeps that a picture only decorates, and no other value of it', () => {
    const figure = (value: string) =>
      sanitize(
        `<figure data-kind="mediaImage" data-decorative="${value}"><img src="/a.png" alt=""></figure>`,
      );
    expect(figure('true')).toContain('data-decorative="true"');
    expect(figure('x')).not.toContain('data-decorative');
  });

  it('gives plain text and a reading time', () => {
    expect(htmlToText('<p>Tom &amp; Jerry</p><p>say  <b>hi</b></p>')).toBe('Tom & Jerry say hi');
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes(Array(660).fill('word').join(' '))).toBe(3);
    // As the editor counts: a page begun is a page to read.
    expect(readingMinutes(Array(230).fill('word').join(' '))).toBe(2);
    expect(htmlToText('<details><summary>More</summary><p>text</p></details>')).toBe('More text');
  });

  it('finds a picture whose address holds an ampersand', () => {
    const html = sanitize('<p>x</p><img src="/a.png?w=1&amp;h=2" width="600" height="400">');
    expect(resizeMedia(html, '/a.png?w=1&h=2', { width: 800, height: 800 })).toContain(
      'height="600"',
    );
  });

  it('follows the new shape of a replaced picture and keeps its width', () => {
    const picture = (src: string, width: number, height: number) =>
      `<img src="${src}" alt="A" width="${width}" height="${height}" style="width: ${width}px; aspect-ratio: ${width} / ${height}" />`;
    const html = `${picture('/a.png', 600, 400)}${picture('/b.png', 600, 400)}`;
    expect(resizeMedia(html, '/a.png', { width: 800, height: 800 })).toBe(
      `${picture('/a.png', 600, 600)}${picture('/b.png', 600, 400)}`,
    );
  });

  it('colours code and keeps every character of it', () => {
    const html = sanitize(
      '<pre><code class="language-typescript">if (a &lt; b &amp;&amp; c) x = \'&amp;lt;\';</code></pre>',
    );
    const out = highlightCode(html);
    expect(out).toContain('<span class="hljs-keyword">if</span>');
    expect(out.replace(/<\/?span[^>]*>/g, '')).toBe(html);
    const unknown = sanitize('<pre><code class="language-cobol">a</code></pre>');
    expect(highlightCode(unknown)).toBe(unknown);
  });

  it('gives headings ids, also Bengali ones, never twice', () => {
    const { html, headings } = withHeadingIds(
      '<h2>বাংলা শিরোনাম</h2><h2>A &amp; B</h2><h2>A b</h2><h3>no</h3>',
      { reserved: ['a-b'] },
    );
    expect(headings.map((heading) => heading.id)).toEqual(['বাংলা-শিরোনাম', 'a-b-2', 'a-b-3']);
    expect(headings[1]?.text).toBe('A & B');
    expect(html).toContain('<h3>no</h3>');
    expect(withHeadingIds('<h3>x</h3>', { levels: [2, 3] }).html).toBe('<h3 id="x">x</h3>');
  });

  it('boxes every table and nothing written as text', () => {
    const html = sanitize(
      '<p>a &lt;table&gt;</p><img src="https://a.test/x.png" alt="<table>"><table><tbody><tr><td>1</td></tr></tbody></table>',
    );
    const out = wrapTables(html, 'A "table"');
    expect(out.match(/class="lipikit-table-scroll"/g)).toHaveLength(1);
    expect(out).toContain('aria-label="A &quot;table&quot;" tabindex="0"><table><tbody>');
    expect(out).toContain('</table></div>');
  });
});

describe('tables', () => {
  it('keeps widths, cell colours and looks, and nothing else', () => {
    const clean = sanitize(
      '<table data-style="plain" data-x="1"><colgroup><col style="width: 120px; color: red"></colgroup><tbody><tr><td colwidth="120" data-valign="middle" style="background-color: var(--lipikit-mark-green); position: fixed"><p>a</p></td><td colwidth="x" data-valign="up" style="background-color: url(x)"><p>b</p></td></tr></tbody></table>',
    );
    expect(clean).toContain('data-style="plain"');
    expect(clean).toContain('<col style="width:120px"');
    expect(clean).toContain('colwidth="120"');
    expect(clean).toContain('data-valign="middle"');
    expect(clean).toContain('background-color:var(--lipikit-mark-green)');
    expect(clean).not.toMatch(/position|url\(|data-x|colwidth="x"|data-valign="up"|color: ?red/);
  });
});

describe('long documents', () => {
  const HTML =
    '<nav class="toc" aria-label="Contents"><ol><li data-level="2"><a href="#one">One</a></li></ol></nav>' +
    '<h2 id="one">One</h2><p><span class="anchor" id="here"></span>x<sup class="footnote" data-id="a1" data-note="n"><a href="#fn-a1" id="fnref-a1">1</a></sup></p>' +
    '<details open=""><summary>S</summary><div data-type="detailsContent"><p>y</p></div></details>' +
    '<section class="footnotes" aria-label="Footnotes"><ol><li id="fn-a1"><p>n <a class="footnote-back" href="#fnref-a1" aria-label="Back">↩</a></p></li></ol></section>';

  it('keeps contents, anchors, sections and footnotes', () => {
    const clean = sanitize(HTML);
    for (const part of [
      '<nav class="toc" aria-label="Contents">',
      'data-level="2"',
      '<h2 id="one">',
      '<span class="anchor" id="here"></span>',
      'data-note="n"',
      'id="fnref-a1"',
      '<details open>',
      '<div data-type="detailsContent">',
      '<li id="fn-a1">',
      'class="footnote-back"',
    ])
      expect(clean).toContain(part);
  });

  it('takes no ids but the editor’s own forms', () => {
    const clean = sanitize(
      '<p><span id="x">a</span><a href="/x" id="login">b</a></p><ul><li id="cart">c</li></ul><h2 id="a b">d</h2><span class="anchor" id="1&quot;">e</span>',
    );
    expect(clean).not.toContain('id=');
  });

  it('uses the ids the editor wrote when it lists headings', () => {
    const { html, headings } = withHeadingIds('<h2>One</h2><h2 id="one">Other</h2>');
    expect(headings.map((heading) => heading.id)).toEqual(['one-2', 'one']);
    expect(html).toBe('<h2 id="one-2">One</h2><h2 id="one">Other</h2>');
  });
});

describe('odd input', () => {
  const quickly = (run: () => void) => {
    const start = performance.now();
    run();
    expect(performance.now() - start).toBeLessThan(1000);
  };

  it('is not slowed down by the spaces of a font name', () => {
    const html = `<p><span style="font-family: a${' '.repeat(100_000)}b">x</span></p>`;
    quickly(() => sanitize(html));
  });

  it('is not slowed down by headings with the same words, or without an end', () => {
    quickly(() => {
      const { headings } = withHeadingIds('<h2>a</h2>'.repeat(20_000));
      expect(headings.at(-1)?.id).toBe('a-20000');
    });
    quickly(() => withHeadingIds('<h2 '.repeat(20_000)));
    quickly(() => withHeadingIds('<h2>a'.repeat(50_000)));
  });

  it('numbers equal headings as the editor does, around ids that are taken', () => {
    const words = ['a', 'a', 'a-2', 'a', '', 'section', '', 'b', 'a'];
    const taken = new Set(['a-3']);
    const expected = words.map((word) => uniqueId(word, taken));
    const html = words.map((word) => `<h2>${word || '!'}</h2>`).join('');
    const { headings } = withHeadingIds(html, { reserved: ['a-3'] });
    expect(headings.map(({ id }) => id)).toEqual(expected);
  });

  it('reads the headings after one without an end', () => {
    expect(withHeadingIds('<h3>open<h2>a</h2>').headings.map(({ id }) => id)).toEqual(['a']);
  });
});

describe('publishable', () => {
  const by = 'data-change="c1" data-author="Ana" data-date="2026-01-01"';

  it('takes out removed words, names and comments, and keeps everything else', () => {
    const html = sanitize(
      `<p>Our <del ${by}>secret <strong>old</strong> </del><ins ${by}>new <em>plan</em></ins> ` +
        `<span class="comment" data-comment="c-9">stays</span> ` +
        `<span class="format-change" ${by} data-before="[]"><strong>bold</strong></span>.</p>`,
    );
    expect(html).toContain('Ana');
    expect(publishable(html)).toBe('<p>Our new <em>plan</em> stays <strong>bold</strong>.</p>');
  });

  it('leaves a text without them exactly as it is', () => {
    const html = sanitize(
      '<p>a <del>b</del> &lt;del data-change="x"&gt; <span style="color:#ff0000">c</span></p><ul><li><p>d</p></li></ul>',
    );
    expect(publishable(html)).toBe(html);
  });

  it('copes with changes inside each other', () => {
    expect(
      publishable(
        `<p><ins ${by}>a<del ${by}>b<span class="mention" data-type="mention">@c</span></del>d</ins></p>`,
      ),
    ).toBe('<p>ad</p>');
  });
});
