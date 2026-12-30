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

/** `90`, `90s` or `1h2m3s`, in seconds. */
const youtubeStart = (url: URL): number => {
  const time = url.searchParams.get('start') ?? url.searchParams.get('t') ?? '';
  const found = /^(?:(\d{1,2})h)?(?:(\d{1,3})m)?(?:(\d{1,5})s?)?$/.exec(time);
  const [hours, minutes, seconds] = (found ?? []).slice(1).map((part) => Number(part ?? 0));
  return (hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0);
};

export const youtube: EmbedProvider = {
  name: 'YouTube',
  hosts: ['www.youtube-nocookie.com'],
  parse: (url) => {
    if (!YOUTUBE_HOSTS.has(url.hostname)) return undefined;
    const id = youtubeId(url);
    if (!id || !YOUTUBE_ID.test(id)) return null;
    const start = youtubeStart(url);
    return `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ''}`;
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

// The players below are yours to add: `embeds: [youtube, vimeo, loom]`, on the page and the server.

const parts = (url: URL) => url.pathname.split('/').filter(Boolean);
const host = (url: URL) => url.hostname.replace(/^www\./, '');

export const dailymotion: EmbedProvider = {
  name: 'Dailymotion',
  hosts: ['geo.dailymotion.com'],
  parse: (url) => {
    const site = host(url);
    if (!['dailymotion.com', 'geo.dailymotion.com', 'dai.ly'].includes(site)) return undefined;
    const [first, second] = parts(url);
    const id =
      site === 'dai.ly'
        ? first
        : site === 'geo.dailymotion.com'
          ? url.searchParams.get('video')
          : first === 'video'
            ? second
            : null;
    return id && /^[a-z\d]+$/i.test(id)
      ? `https://geo.dailymotion.com/player.html?video=${id}`
      : null;
  },
};

export const loom: EmbedProvider = {
  name: 'Loom',
  hosts: ['www.loom.com'],
  parse: (url) => {
    if (host(url) !== 'loom.com') return undefined;
    const [kind, id] = parts(url);
    return (kind === 'share' || kind === 'embed') && id && /^[\da-f]{32}$/i.test(id)
      ? `https://www.loom.com/embed/${id}`
      : null;
  },
};

const SPOTIFY = ['track', 'album', 'playlist', 'episode', 'show'];

export const spotify: EmbedProvider = {
  name: 'Spotify',
  hosts: ['open.spotify.com'],
  parse: (url) => {
    if (url.hostname !== 'open.spotify.com') return undefined;
    // A link may carry the language, or be a player's address already.
    const path = parts(url).filter((part) => part !== 'embed' && !part.startsWith('intl-'));
    const [kind, id] = path;
    return kind && SPOTIFY.includes(kind) && id && /^[a-z\d]{22}$/i.test(id)
      ? `https://open.spotify.com/embed/${kind}/${id}`
      : null;
  },
};

const soundcloudPlayer = (track: string) =>
  `https://w.soundcloud.com/player/?url=${encodeURIComponent(track)}`;

export const soundcloud: EmbedProvider = {
  name: 'SoundCloud',
  hosts: ['w.soundcloud.com'],
  parse: (url) => {
    if (url.hostname === 'w.soundcloud.com') {
      const track = url.searchParams.get('url');
      return track && /^https:\/\/(?:api\.)?soundcloud\.com\//.test(track)
        ? soundcloudPlayer(track)
        : null;
    }
    if (host(url) !== 'soundcloud.com') return undefined;
    const path = parts(url);
    return path.length >= 2 ? soundcloudPlayer(`https://soundcloud.com/${path.join('/')}`) : null;
  },
};

export const codepen: EmbedProvider = {
  name: 'CodePen',
  hosts: ['codepen.io'],
  parse: (url) => {
    if (url.hostname !== 'codepen.io') return undefined;
    const [user, kind, pen] = parts(url);
    return user && pen && /^(?:pen|embed|full|details)$/.test(kind ?? '') && /^[\w-]+$/.test(pen)
      ? `https://codepen.io/${encodeURIComponent(user)}/embed/${pen}?default-tab=result`
      : null;
  },
};
