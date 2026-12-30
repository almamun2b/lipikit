import { describe, expect, it } from 'vitest';

import { createKit, defaultContent, insertUrlMedia, mediaTarget } from '../../index';
import { make } from '../../test-editor';

describe('media from a web address', () => {
  it('takes an address of the same site as it is, and http when the rules say so', () => {
    const local = make('<p>x</p>');
    for (const [kind, url] of [
      ['image', '/uploads/a.png'],
      ['video', '/uploads/a.mp4'],
      ['audio', '/uploads/a.mp3'],
    ] as const)
      expect(
        insertUrlMedia(defaultContent, local, kind, { url, text: 'a', caption: '' }),
      ).toBeNull();
    expect(local.getHTML()).toMatch(
      /src="\/uploads\/a.png".*src="\/uploads\/a.mp4".*src="\/uploads\/a.mp3"/,
    );
    const { content } = createKit({ content: { media: { protocols: ['http', 'https'] } } });
    const url = 'http://a.test/x.png';
    expect(insertUrlMedia(content, local, 'image', { url, text: 'a', caption: '' })).toBeNull();
    expect(insertUrlMedia(defaultContent, local, 'image', { url, text: 'a', caption: '' })).toBe(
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
