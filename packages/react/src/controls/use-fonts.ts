import { deviceFont, type ContentConfig, type TextFont } from '@kolom-editor/core';
import { useState } from 'react';

/** Fonts that come with Windows, macOS, Linux and phones. Only those found on this device are offered. */
const COMMON = [
  ...['Arial', 'Arial Black', 'Avenir', 'Avenir Next', 'Bahnschrift', 'Baskerville'],
  ...['Book Antiqua', 'Calibri', 'Cambria', 'Candara', 'Cantarell', 'Century Gothic'],
  ...['Comic Sans MS', 'Consolas', 'Constantia', 'Corbel', 'Courier New', 'DejaVu Sans'],
  ...['DejaVu Sans Mono', 'DejaVu Serif', 'Didot', 'Fira Code', 'Fira Sans'],
  ...['Franklin Gothic', 'Futura', 'Garamond', 'Geneva', 'Georgia', 'Gill Sans'],
  ...['Helvetica', 'Helvetica Neue', 'Hoefler Text', 'Impact', 'Lato', 'Liberation Mono'],
  ...['Liberation Sans', 'Liberation Serif', 'Lucida Console', 'Lucida Grande', 'Menlo'],
  ...['Monaco', 'Montserrat', 'Nirmala UI', 'Noto Sans', 'Noto Sans Bengali'],
  ...['Noto Serif', 'Noto Serif Bengali', 'Open Sans', 'Optima', 'Palatino'],
  ...['Palatino Linotype', 'Poppins', 'Roboto', 'Segoe Print', 'Segoe Script'],
  ...['Segoe UI', 'SolaimanLipi', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Ubuntu'],
  ...['Ubuntu Mono', 'Verdana', 'Vrinda'],
];

/** Text drawn in an installed font is wider or narrower than in the plain fonts behind it. */
function isInstalled(name: string, pen: CanvasRenderingContext2D) {
  const width = (font: string) => {
    pen.font = `72px ${font}`;
    return pen.measureText('mmmmmmmmmmlliWÅক খ').width;
  };
  return ['monospace', 'serif'].some((plain) => width(`'${name}', ${plain}`) !== width(plain));
}

const toFonts = (content: ContentConfig, names: readonly string[]) => {
  const listed = new Set(content.fonts.map((font) => font.name));
  return names.flatMap((name) => {
    const font = listed.has(name) ? null : deviceFont(content, name);
    return font ? [font] : [];
  });
};

let installed: string[] | null = null;
/** The common fonts this device has; looked up once, when a list is first opened. */
export function commonFonts(content: ContentConfig): TextFont[] {
  if (!installed) {
    const pen = document.createElement('canvas').getContext('2d');
    installed = pen ? COMMON.filter((name) => isInstalled(name, pen)) : [];
  }
  return toFonts(content, installed);
}

declare global {
  interface Window {
    /** Local Font Access: Chrome and Edge on a computer, after the person allows it. */
    queryLocalFonts?: () => Promise<{ family: string }[]>;
  }
}

export type AllFonts = 'ask' | 'loading' | 'shown' | 'denied' | 'unsupported';
let everything: string[] | null = null;

/** The fonts of this device. Every one is listed once the browser is allowed to say. */
export function useDeviceFonts(content: ContentConfig) {
  const [fonts, setFonts] = useState<TextFont[]>(() =>
    !content.deviceFonts ? [] : everything ? toFonts(content, everything) : commonFonts(content),
  );
  const [all, setAll] = useState<AllFonts>(() =>
    everything ? 'shown' : window.queryLocalFonts ? 'ask' : 'unsupported',
  );

  const showAll = async () => {
    if (!window.queryLocalFonts) {
      setAll('unsupported');
      return;
    }
    setAll('loading');
    try {
      const found = await window.queryLocalFonts();
      // An empty list is how Chrome answers when the person says no.
      if (!found.length) {
        setAll('denied');
        return;
      }
      everything = [...new Set(found.map((font) => font.family))];
      setFonts(toFonts(content, everything));
      setAll('shown');
    } catch {
      setAll('denied');
    }
  };

  return { fonts, all, showAll };
}
