import { getStyleProperty } from '@tiptap/core';
import { Highlight } from '@tiptap/extension-highlight';
import { Color } from '@tiptap/extension-text-style';

import { colorOf, isCustomColor, textOn, type ContentConfig } from '../../content';

/** The colour of text: only one the content rules allow, never one of a pasted page. */
export const textColor = (content: ContentConfig) =>
  Color.extend({
    addGlobalAttributes() {
      return [
        {
          types: this.options.types,
          attributes: {
            color: {
              default: null,
              parseHTML: (element) => colorOf(content, 'ink', getStyleProperty(element, 'color')),
              renderHTML: ({ color }) => (color ? { style: `color: ${String(color)}` } : {}),
            },
          },
        },
      ];
    },
  });

/** The style of a highlight; without a colour it is the site's own. */
export const markStyle = (color: string) =>
  `background-color: ${color}${isCustomColor(color) ? `; color: ${textOn(color)}` : ''}`;

export const textHighlight = (content: ContentConfig) =>
  Highlight.extend({
    addAttributes() {
      return {
        color: {
          default: null,
          parseHTML: (element) =>
            colorOf(content, 'mark', getStyleProperty(element, 'background-color')),
          renderHTML: ({ color }) => (color ? { style: markStyle(String(color)) } : {}),
        },
      };
    },
  }).configure({ multicolor: true });
