import { FontFamily } from '@tiptap/extension-text-style';

import { fontOf, type ContentConfig } from '../../content';

export const fontFamily = (content: ContentConfig) =>
  FontFamily.extend({
    addGlobalAttributes() {
      return [
        {
          types: this.options.types,
          attributes: {
            fontFamily: {
              default: null,
              parseHTML: (element) =>
                fontOf(
                  content,
                  /font-family:\s*([^;]+)/i.exec(element.getAttribute('style') ?? '')?.[1]?.trim(),
                )?.stack ?? null,
              renderHTML: ({ fontFamily: stack }) =>
                stack ? { style: `font-family: ${String(stack)}` } : {},
            },
          },
        },
      ];
    },
  });
