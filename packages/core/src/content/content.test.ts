import { describe, expect, it } from 'vitest';

import {
  audioWidth,
  checkFile,
  colorOf,
  contrast,
  defaultContent as content,
  deviceFont,
  fontOf,
  fontSizeOf,
  indentOf,
  isEmbedSrc,
  isSafeHref,
  listStyleOf,
  mediaKindOf,
  mediaSizeAttrs,
  parseAudioUrl,
  parseImageUrl,
  parseVideoUrl,
  resolveContent,
  textOn,
  toHref,
  validateDocument,
} from './index';

describe('links', () => {
  it('allows web, mail, phone, site and anchor addresses', () => {
    for (const href of [
      'https://a.com',
      'mailto:a@b.co',
      'tel:+8801',
      '/contact',
      '#top',
      '../a',
      'a.html',
      '?q=1',
    ])
      expect(isSafeHref(content, href), href).toBe(true);
  });

  it('refuses anything that can run or leave quietly', () => {
    for (const href of [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      ' javascript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      '//evil.example',
      'http:evil',
      '/\\evil.com',
      '\\\\evil.com',
      ' javascript:alert(1)',
      '',
      'ftp://a.com',
    ])
      expect(isSafeHref(content, href), href).toBe(false);
  });

  it('completes what was clearly meant', () => {
    expect(toHref(content, 'example.com')).toBe('https://example.com');
    expect(toHref(content, 'name@example.com')).toBe('mailto:name@example.com');
    expect(toHref(content, 'not an address')).toBe('');
    expect(toHref(content, 'word')).toBe('');
    expect(toHref(content, '../about')).toBe('../about');
  });

  it('follows the protocols given by the consumer', () => {
    const own = resolveContent({ link: { protocols: ['https'] } });
    expect(isSafeHref(own, 'http://a.com')).toBe(false);
    expect(isSafeHref(own, 'https://a.com')).toBe(true);
  });
});

describe('web addresses of media', () => {
  it('turns provider pages into embed addresses', () => {
    expect(parseVideoUrl(content, 'youtu.be/dQw4w9WgXcQ')).toEqual({
      ok: true,
      kind: 'embed',
      src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    });
    expect(parseVideoUrl(content, 'https://vimeo.com/12345/abcdef')).toEqual({
      ok: true,
      kind: 'embed',
      src: 'https://player.vimeo.com/video/12345?h=abcdef',
    });
  });

  it.each([
    ['https://youtu.be/dQw4w9WgXcQ?t=90', '?start=90'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1h2m3s', '?start=3723'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ?start=5&autoplay=1', '?start=5'],
    ['https://youtu.be/dQw4w9WgXcQ?t=soon', ''],
    ['https://youtu.be/dQw4w9WgXcQ?t=', ''],
  ])('starts %s where it was shared from', (address, start) => {
    expect(parseVideoUrl(content, address)).toEqual({
      ok: true,
      kind: 'embed',
      src: `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ${start}`,
    });
  });

  it('says why an address is refused', () => {
    expect(parseVideoUrl(content, 'https://youtube.com/')).toEqual({
      ok: false,
      error: 'url.noVideo',
    });
    expect(parseVideoUrl(content, 'https://a.com/page')).toEqual({ ok: false, error: 'url.video' });
    expect(parseImageUrl('http://a.com/x.png')).toEqual({ ok: false, error: 'url.https' });
    expect(parseImageUrl('  ')).toEqual({ ok: false, error: 'url.empty' });
    expect(parseAudioUrl('https://a.com/x.png')).toEqual({ ok: false, error: 'url.audio' });
  });

  it('accepts iframes only from a provider host', () => {
    expect(isEmbedSrc(content, 'https://player.vimeo.com/video/1')).toBe(true);
    expect(isEmbedSrc(content, 'https://player.vimeo.com.evil.example/video/1')).toBe(false);
    expect(isEmbedSrc(content, 'http://player.vimeo.com/video/1')).toBe(false);
  });
});

describe('colours', () => {
  it('keeps swatches and custom colours, and nothing else', () => {
    expect(colorOf(content, 'ink', 'var(--lipikit-ink-red)')).toBe('var(--lipikit-ink-red)');
    expect(colorOf(content, 'ink', 'var(--lipikit-mark-red)')).toBeNull();
    expect(colorOf(content, 'ink', '#A1b2C3')).toBe('#A1b2C3');
    expect(colorOf(content, 'mark', 'rgb(16, 16, 16)')).toBe('#101010');
    expect(colorOf(content, 'ink', 'url(x)')).toBeNull();
  });

  it('refuses custom colours when they are turned off', () => {
    const own = resolveContent({ customColors: false });
    expect(colorOf(own, 'ink', '#101010')).toBeNull();
  });

  it('measures contrast', () => {
    expect(contrast('#000', '#fff')).toBeCloseTo(21);
    expect(textOn('#ffee00')).toBe('#000000');
  });
});

describe('fonts and sizes', () => {
  it('reads listed and device fonts, and no injected CSS', () => {
    expect(fontOf(content, "'Arial', sans-serif")?.name).toBe('Arial');
    expect(fontOf(content, '"Arial",sans-serif')?.name).toBe('Arial');
    expect(fontOf(content, 'Arial, sans-serif')?.stack).toBe("'Arial', sans-serif");
    const device = deviceFont(content, 'Noto Serif Bengali');
    expect(fontOf(content, device?.stack)?.name).toBe('Noto Serif Bengali');
    expect(fontOf(content, "'a'; color: red")).toBeNull();
    expect(fontOf(content, "'Arial', url(x)")).toBeNull();
    expect(deviceFont(content, "x'); }")).toBeNull();
  });

  it('keeps sizes inside the range', () => {
    expect(fontSizeOf(content, '18px')).toBe(18);
    expect(fontSizeOf(content, '200px')).toBeNull();
    expect(fontSizeOf(content, '2em')).toBeNull();
  });

  it('keeps indents and list styles known', () => {
    expect(indentOf(content, '6')).toBe(6);
    expect(indentOf(content, '7')).toBeNull();
    expect(listStyleOf(content, 'orderedList', 'a')).toBe('lower-alpha');
    expect(listStyleOf(content, 'orderedList', 'lower-latin')).toBe('lower-alpha');
    expect(listStyleOf(content, 'bulletList', 'decimal')).toBeNull();
  });
});

describe('media', () => {
  it('writes a size only when both sides are valid', () => {
    expect(mediaSizeAttrs(300, 200)).toEqual({
      width: '300',
      height: '200',
      style: 'width: 300px; aspect-ratio: 300 / 200',
    });
    expect(mediaSizeAttrs(300, null)).toEqual({});
    expect(audioWidth('width: 320px')).toBe(320);
    expect(audioWidth('width: 100px')).toBeNull();
  });

  it('takes only the file types a site lists, in place of the default list', () => {
    const own = resolveContent({
      media: { fileTypes: { png: { kind: 'image', mime: 'image/png' } }, maxSize: { image: 5 } },
    });
    const file = (name: string, type: string) => ({ name, type, size: 1 });
    expect(checkFile(own, file('a.png', 'image/png'), ['image'])).toBeNull();
    expect(checkFile(own, file('a.gif', 'image/gif'), ['image'])).toBe('file.type');
    expect(own.media.maxSize.video).toBe(content.media.maxSize.video);
    expect(resolveContent({ media: {} }).media.fileTypes).toEqual(content.media.fileTypes);
  });

  it('knows the kind and refuses files that are not accepted', () => {
    expect(mediaKindOf(content, { name: 'a.MP4', type: '' })).toBe('video');
    expect(
      checkFile(content, { name: 'a.png', type: 'image/png', size: 10 }, ['image']),
    ).toBeNull();
    expect(checkFile(content, { name: 'a.svg', type: 'image/svg+xml', size: 10 }, ['image'])).toBe(
      'file.type',
    );
    expect(checkFile(content, { name: 'a.png', type: 'image/png', size: 0 }, ['image'])).toBe(
      'file.empty',
    );
    expect(
      checkFile(content, { name: 'a.png', type: 'image/png', size: 11_000_000 }, ['image']),
    ).toBe('file.size');
  });
});

describe('stored documents', () => {
  const doc = (marks: unknown[]) => ({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hi', marks }] }],
  });

  it('passes a good document', () => {
    expect(validateDocument(content, doc([{ type: 'bold' }]))).toEqual([]);
  });

  it('names what is wrong', () => {
    expect(
      validateDocument(content, doc([{ type: 'link', attrs: { href: 'javascript:1' } }])),
    ).toHaveLength(1);
    expect(validateDocument(content, { type: 'doc', content: [{ type: 'script' }] })).toHaveLength(
      1,
    );
    expect(validateDocument(content, 'text')).toEqual(['doc: not a document']);
  });

  it('accepts the nodes of your own plugins when told', () => {
    const own = { type: 'doc', content: [{ type: 'poll' }] };
    expect(validateDocument(content, own, { nodes: ['poll'] })).toEqual([]);
  });
  it('answers, and never throws, whatever a browser sends', () => {
    let deep: unknown = { type: 'paragraph' };
    for (let i = 0; i < 50_000; i += 1) deep = { type: 'blockquote', content: [deep] };
    expect(validateDocument(content, { type: 'doc', content: [deep] })).not.toEqual([]);
    const odd = { toString: 1 };
    expect(validateDocument(content, doc([{ type: 'link', attrs: { href: odd } }]))).toHaveLength(
      1,
    );
    expect(
      validateDocument(content, {
        type: 'doc',
        content: [{ type: 'mediaImage', attrs: { src: odd } }],
      }),
    ).toHaveLength(1);
    for (const attrs of [{ color: odd }, { fontSize: odd }, { fontFamily: odd }])
      expect(validateDocument(content, doc([{ type: 'textStyle', attrs }]))).toHaveLength(1);
  });
});
