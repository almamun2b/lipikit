import { themes, type PrismTheme } from 'prism-react-renderer';

const style = (color: string, ...types: string[]) => ({ types, style: { color } });

/** The ready-made light theme is too pale to read: every colour here has a contrast of 4.5:1. */
export const lightCode: PrismTheme = {
  plain: { color: '#1f2328', backgroundColor: '#f6f8fa' },
  styles: [
    style('#59636e', 'comment', 'prolog', 'doctype', 'cdata'),
    style('#0a3069', 'string', 'attr-value', 'char', 'inserted'),
    style('#0550ae', 'number', 'boolean', 'constant', 'property', 'attr-name', 'builtin', 'symbol'),
    style('#cf222e', 'keyword', 'atrule', 'operator', 'important', 'deleted'),
    style('#6639ba', 'function', 'class-name', 'maybe-class-name'),
    style('#116329', 'tag', 'selector'),
    style('#953800', 'variable', 'regex'),
  ],
};

export const darkCode: PrismTheme = {
  ...themes.dracula,
  styles: [...themes.dracula.styles, style('#a9b4dd', 'comment')],
};
