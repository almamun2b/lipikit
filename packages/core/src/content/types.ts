export interface TextFont {
  name: string;
  /** What is stored: the font, then what a reader without it sees. */
  stack: string;
}

export interface ColorSwatch {
  /** Message key or plain text shown to the author. */
  name: string;
  /** What is stored: usually a CSS variable, so published text follows the theme. */
  value: string;
}

export interface ListStyle {
  /** The CSS `list-style-type`. */
  value: string;
  label: string;
  sample: string;
}

export interface EmbedProvider {
  name: string;
  /** The hosts a player of this provider is loaded from. The sanitizer reads the same list. */
  hosts: readonly string[];
  /**
   * The embed address for a page address, `null` when this provider recognises the site but
   * there is no video in the link, `undefined` when the address is not this provider's.
   */
  parse: (url: URL) => string | null | undefined;
}

export type MediaKind = 'image' | 'video' | 'audio';

export interface FileType {
  kind: MediaKind;
  mime: string;
}

export interface ContentConfig {
  /** Heading levels the editor offers. */
  headingLevels: readonly (1 | 2 | 3 | 4 | 5 | 6)[];
  /** Fonts offered to the author, besides the ones on the device. */
  fonts: readonly TextFont[];
  /** Whether fonts installed on the author's device may be used. */
  deviceFonts: boolean;
  /** What follows a device font in its stored stack. */
  fontFallbacks: { sans: string; serif: string; mono: string };
  fontSize: { min: number; max: number; presets: readonly number[] };
  textColors: readonly ColorSwatch[];
  highlightColors: readonly ColorSwatch[];
  /** Whether the author may pick any colour besides the swatches. */
  customColors: boolean;
  lineHeights: readonly string[];
  maxIndent: number;
  /** Whether the edges of table columns can be dragged; the widths are stored. */
  tableColumnResize: boolean;
  bulletStyles: readonly ListStyle[];
  numberStyles: readonly ListStyle[];
  codeLanguages: readonly { value: string; label: string }[];
  embeds: readonly EmbedProvider[];
  link: {
    /** URL schemes a link may use, without the colon. */
    protocols: readonly string[];
  };
  media: {
    /**
     * URL schemes a picture, video or sound may be loaded with. Add `http` when your texts hold
     * old addresses; a page on https may refuse to show them.
     */
    protocols: readonly string[];
    /** Accepted files, by extension. Yours are used in place of the default list. */
    fileTypes: Readonly<Record<string, FileType>>;
    /** Largest file of each kind, in bytes. */
    maxSize: Readonly<Record<MediaKind, number>>;
  };
  limits: {
    /** Largest stored document, as JSON, in bytes. */
    documentBytes: number;
    /** Largest number of characters the author may write; `null` for no limit. */
    characters: number | null;
  };
  wordsPerMinute: number;
}

type Primitive = string | number | boolean | null | undefined;
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Primitive | readonly unknown[] | ((...args: never[]) => unknown)
    ? T[K]
    : DeepPartial<T[K]>;
};
