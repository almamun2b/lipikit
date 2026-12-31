import { vimeo, youtube } from './embeds';
import type { ColorSwatch, ContentConfig, DeepPartial, FileType } from './types';

export const COLOR_NAMES = [
  'gray',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
] as const;

/** The swatches of one use as CSS variables: `ink` colours text, `mark` the space behind it. */
export const themeSwatches = (use: 'ink' | 'mark', prefix = '--lipikit-'): ColorSwatch[] =>
  COLOR_NAMES.map((name) => ({ name: `color.${name}`, value: `var(${prefix}${use}-${name})` }));

const OFFICE_FONTS = [
  ['Arial', 'sans-serif'],
  ['Verdana', 'sans-serif'],
  ['Tahoma', 'sans-serif'],
  ['Trebuchet MS', 'sans-serif'],
  ['Times New Roman', 'serif'],
  ['Georgia', 'serif'],
  ['Courier New', 'monospace'],
] as const;

const MB = 1_000_000;

const FILE_TYPES: Record<string, FileType> = {
  jpg: { kind: 'image', mime: 'image/jpeg' },
  jpeg: { kind: 'image', mime: 'image/jpeg' },
  png: { kind: 'image', mime: 'image/png' },
  webp: { kind: 'image', mime: 'image/webp' },
  avif: { kind: 'image', mime: 'image/avif' },
  gif: { kind: 'image', mime: 'image/gif' },
  mp4: { kind: 'video', mime: 'video/mp4' },
  webm: { kind: 'video', mime: 'video/webm' },
  mp3: { kind: 'audio', mime: 'audio/mpeg' },
  m4a: { kind: 'audio', mime: 'audio/mp4' },
  wav: { kind: 'audio', mime: 'audio/wav' },
  ogg: { kind: 'audio', mime: 'audio/ogg' },
};

export const defaultContent: ContentConfig = {
  headingLevels: [1, 2, 3, 4],
  fonts: [
    { name: 'Sans serif', stack: 'ui-sans-serif, system-ui, sans-serif' },
    { name: 'Serif', stack: 'ui-serif, Georgia, serif' },
    { name: 'Monospace', stack: 'ui-monospace, monospace' },
    ...OFFICE_FONTS.map(([name, generic]) => ({ name, stack: `'${name}', ${generic}` })),
  ],
  deviceFonts: true,
  fontFallbacks: {
    sans: 'ui-sans-serif, system-ui, sans-serif',
    serif: 'ui-serif, Georgia, serif',
    mono: 'ui-monospace, monospace',
  },
  fontSize: {
    min: 8,
    max: 96,
    presets: [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72, 96],
  },
  textColors: themeSwatches('ink'),
  highlightColors: themeSwatches('mark'),
  customColors: true,
  lineHeights: ['1', '1.15', '1.3', '1.5', '1.75', '2', '2.5'],
  maxIndent: 6,
  tableColumnResize: true,
  bulletStyles: [
    { value: 'disc', label: 'list.disc', sample: '●' },
    { value: 'circle', label: 'list.circle', sample: '○' },
    { value: 'square', label: 'list.square', sample: '■' },
  ],
  numberStyles: [
    { value: 'decimal', label: 'list.decimal', sample: '1, 2, 3' },
    { value: 'lower-alpha', label: 'list.lowerAlpha', sample: 'a, b, c' },
    { value: 'upper-alpha', label: 'list.upperAlpha', sample: 'A, B, C' },
    { value: 'lower-roman', label: 'list.lowerRoman', sample: 'i, ii, iii' },
    { value: 'upper-roman', label: 'list.upperRoman', sample: 'I, II, III' },
    { value: 'lower-greek', label: 'list.lowerGreek', sample: 'α, β, γ' },
    { value: 'bengali', label: 'list.bengali', sample: '১, ২, ৩' },
  ],
  codeLanguages: [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'json', label: 'JSON' },
    { value: 'bash', label: 'Shell' },
    { value: 'xml', label: 'HTML' },
    { value: 'css', label: 'CSS' },
    { value: 'sql', label: 'SQL' },
    { value: 'graphql', label: 'GraphQL' },
    { value: 'php', label: 'PHP' },
    { value: 'python', label: 'Python' },
    { value: 'yaml', label: 'YAML' },
    { value: 'toml', label: 'TOML' },
  ],
  embeds: [youtube, vimeo],
  link: { protocols: ['http', 'https', 'mailto', 'tel'] },
  media: {
    protocols: ['https'],
    fileTypes: FILE_TYPES,
    maxSize: { image: 10 * MB, video: 100 * MB, audio: 25 * MB },
  },
  limits: { documentBytes: 2_000_000, characters: null },
  wordsPerMinute: 220,
};

/** Objects are merged key by key; lists, functions and `fileTypes` replace the default whole. */
function merge<T>(base: T, over: unknown): T {
  if (over === undefined) return base;
  const plain = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
  if (!plain(base) || !plain(over)) return over as T;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over))
    out[key] = key === 'fileTypes' && value ? value : merge(out[key], value);
  return out as T;
}

export function resolveContent(overrides?: DeepPartial<ContentConfig>): ContentConfig {
  return merge(defaultContent, overrides);
}

export { merge as mergeDeep };
