import { describe, expect, it } from 'vitest';

import { make } from '../test-editor';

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
});
