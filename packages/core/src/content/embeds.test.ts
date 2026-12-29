import { describe, expect, it } from 'vitest';

import { defaultContent } from './defaults';
import { codepen, dailymotion, loom, soundcloud, spotify } from './embeds';
import { isEmbedSrc, parseVideoUrl } from './url';

const content = { ...defaultContent, embeds: [dailymotion, loom, spotify, soundcloud, codepen] };
const player = (address: string) => {
  const found = parseVideoUrl(content, address);
  return found.ok && found.kind === 'embed' ? found.src : null;
};

describe('more players', () => {
  it.each([
    [
      'https://www.dailymotion.com/video/x8abc12',
      'https://geo.dailymotion.com/player.html?video=x8abc12',
    ],
    ['https://dai.ly/x8abc12', 'https://geo.dailymotion.com/player.html?video=x8abc12'],
    [
      'https://www.loom.com/share/0123456789abcdef0123456789abcdef?sid=1',
      'https://www.loom.com/embed/0123456789abcdef0123456789abcdef',
    ],
    [
      'https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=1',
      'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
    ],
    [
      'https://soundcloud.com/artist/song',
      'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Fsong',
    ],
    ['https://codepen.io/ada/pen/abcDEF', 'https://codepen.io/ada/embed/abcDEF?default-tab=result'],
  ])('%s', (address, src) => {
    expect(player(address)).toBe(src);
    // What it gives is read again when stored text is opened.
    expect(isEmbedSrc(content, src)).toBe(true);
    expect(player(src)).toBe(src);
  });

  it('refuses a link with no player in it', () => {
    for (const address of [
      'https://www.dailymotion.com/about',
      'https://www.loom.com/share/short',
      'https://open.spotify.com/user/ada',
      'https://soundcloud.com/artist',
      'https://w.soundcloud.com/player/?url=https://evil.test/',
      'https://codepen.io/ada',
    ])
      expect(player(address)).toBeNull();
  });

  it('accepts none of them unless it is asked for', () => {
    expect(isEmbedSrc(defaultContent, 'https://www.loom.com/embed/x')).toBe(false);
  });
});
