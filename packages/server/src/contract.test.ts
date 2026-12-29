/*
 * The stored HTML contract: what the editor writes passes the sanitizer, and what the sanitizer
 * gives back opens in the editor as the same document.
 */
import { createKit, createLipikitEditor } from '@lipikit/core';
import { describe, expect, it } from 'vitest';

import { sanitize } from './index';

const kit = createKit();
const written = (html: string) => {
  const editor = createLipikitEditor({
    kit,
    content: html,
    element: document.createElement('div'),
  });
  const out = { html: editor.getHTML(), doc: editor.getJSON() };
  editor.destroy();
  return out;
};

const DOCUMENT = [
  '<h1>Title</h1><p class="lede">Intro</p><h2 style="text-align: center">Heading</h2><h3>Sub</h3><h4>Small</h4>',
  '<p style="line-height: 1.5" data-indent="2">Spaced</p><p dir="rtl">مرحبا</p>',
  '<p><strong>b</strong><em>i</em><u>u</u><s>s</s><code>c</code><sub>2</sub><sup>3</sup><br>after</p>',
  '<p><span style="color: var(--lipikit-ink-red)">ink</span><span style="color: #12ab9f">own</span>',
  '<mark style="background-color: var(--lipikit-mark-blue)">mark</mark><mark style="background-color: #222222; color: #ffffff">dark</mark><mark>plain</mark></p>',
  `<p><span style="font-size: 18px; font-family: 'Trebuchet MS', sans-serif">type</span></p>`,
  '<ul style="list-style-type: square"><li><p>one</p></li></ul>',
  '<ol style="list-style-type: bengali" start="3"><li><p>three</p></li></ol>',
  '<ul data-type="taskList"><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked><span></span></label><div><p>done</p></div></li></ul>',
  '<blockquote dir="rtl"><p>Quoted</p></blockquote>',
  '<div data-icon="info" class="callout"><div><p>Note</p></div></div>',
  '<pre><code class="language-javascript">const a = 1 &lt; 2;</code></pre><hr>',
  '<p><a href="https://a.com" title="t" target="_blank">away</a> <a href="#x">here</a> <a href="mailto:a@b.co">mail</a></p>',
  '<table><tbody><tr><th colspan="2"><p>Head</p></th></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>',
  '<figure data-kind="mediaImage" data-align="left"><img src="https://a.com/x.png" alt="A cat" width="300" height="200"><figcaption>Cat</figcaption></figure>',
  '<figure data-kind="mediaVideo"><video src="/media/a.mp4"></video></figure>',
  '<figure data-kind="videoEmbed" data-align="right"><iframe src="https://player.vimeo.com/video/1" title="Clip" width="640" height="360"></iframe><figcaption>V</figcaption></figure>',
  '<figure data-kind="audioFile"><audio src="https://a.com/a.mp3" aria-label="Song" style="width: 320px"></audio></figure>',
].join('');

describe('what the editor writes', () => {
  it('is the same document after the server has cleaned it', () => {
    const first = written(DOCUMENT);
    const stored = sanitize(first.html);
    expect(written(stored).doc).toEqual(first.doc);
    // And cleaning what was stored changes nothing.
    expect(sanitize(stored)).toBe(stored);
    expect(sanitize(written(stored).html)).toBe(stored);
  });
});
