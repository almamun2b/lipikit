import type { EmbedProvider } from './types';

const YOUTUBE_ID = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);

const youtubeId = (url: URL): string | null => {
  const [first, second] = url.pathname.split('/').filter(Boolean);
  if (url.hostname === 'youtu.be') return first ?? null;
  if (first === 'watch') return url.searchParams.get('v');
  return first && ['embed', 'shorts', 'live', 'v'].includes(first) ? (second ?? null) : null;
};

export const youtube: EmbedProvider = {
  name: 'YouTube',
  hosts: ['www.youtube-nocookie.com'],
  parse: (url) => {
    if (!YOUTUBE_HOSTS.has(url.hostname)) return undefined;
    const id = youtubeId(url);
    return id && YOUTUBE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  },
};

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);
const HEX = /^[\da-f]+$/i;

export const vimeo: EmbedProvider = {
  name: 'Vimeo',
  hosts: ['player.vimeo.com'],
  parse: (url) => {
    if (!VIMEO_HOSTS.has(url.hostname)) return undefined;
    const parts = url.pathname.split('/').filter(Boolean);
    const [id, hash] = url.hostname === 'player.vimeo.com' ? parts.slice(1) : parts;
    if (!id || !/^\d+$/.test(id)) return null;
    const key = hash && HEX.test(hash) ? hash : url.searchParams.get('h');
    return `https://player.vimeo.com/video/${id}${key && HEX.test(key) ? `?h=${key}` : ''}`;
  },
};
