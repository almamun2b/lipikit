import { Moon, Sun } from 'lucide-react';
import type { ColorToken, Theme, ThemeToken } from 'lipikit';

export type Pair = { light: string; dark: string };
export interface Look {
  colors: Partial<Record<ColorToken, Pair>>;
  sizes: Partial<Record<ThemeToken, string>>;
}

export const DEFAULT_LOOK: Look = { colors: {}, sizes: {} };

const both = (light: string, dark: string): Pair => ({ light, dark });

/** Somewhere to start from. */
const LOOKS: Readonly<Record<string, Look>> = {
  Default: DEFAULT_LOOK,
  Paper: {
    colors: {
      background: both('#fffdf7', '#1c1917'),
      foreground: both('#1c1917', '#f5f5f4'),
      primary: both('#0f766e', '#5eead4'),
      border: both('#e7e5e4', '#44403c'),
    },
    sizes: {},
  },
  'Blue toolbar': {
    colors: {
      primary: both('#1d4ed8', '#93c5fd'),
      'toolbar-bg': both('#1e3a8a', '#172554'),
      'button-active-bg': both('#facc15', '#facc15'),
      'button-active-text': both('#000000', '#000000'),
    },
    sizes: { 'button-radius': '999px' },
  },
  Slate: {
    colors: {
      background: both('#f8fafc', '#0f172a'),
      foreground: both('#0f172a', '#f1f5f9'),
      primary: both('#0f172a', '#f1f5f9'),
      border: both('#cbd5e1', '#334155'),
      'content-bg': both('#ffffff', '#020617'),
    },
    sizes: {},
  },
};

const COLORS: Readonly<Record<string, Partial<Record<ColorToken, string>>>> = {
  'Base colours': {
    background: 'Background',
    foreground: 'Text',
    primary: 'Accent',
    'primary-foreground': 'Text on the accent',
    border: 'Borders',
  },
  'Toolbar and menubar': {
    'toolbar-bg': 'Toolbar',
    'toolbar-text': 'Toolbar icons',
    'toolbar-border': 'Toolbar lines',
    'menubar-bg': 'Menubar',
    'menubar-text': 'Menubar text',
  },
  Buttons: {
    'button-hover-bg': 'Under the mouse',
    'button-hover-text': 'Its icon',
    'button-active-bg': 'Switched on',
    'button-active-text': 'Its icon, on',
  },
  'Text, frame and status line': {
    'content-bg': 'Behind the text',
    'input-bg': 'Fields',
    'root-border': 'Frame',
    'status-bg': 'Status line',
    'status-text': 'Status text',
  },
  'Menus and windows': {
    'popover-bg': 'Menus',
    'popover-border': 'Menu borders',
    'dialog-bg': 'Windows',
  },
};

const SIZES: Partial<Record<ThemeToken, readonly [label: string, example: string]>> = {
  'root-radius': ['Corners', '12px'],
  'button-radius': ['Button corners', '999px'],
  'button-size': ['Button size', '2.25rem'],
  'toolbar-padding': ['Toolbar room', '0.5rem'],
  'content-padding': ['Room around the text', '2rem'],
  'content-size': ['Letter size', '1.125rem'],
  'editor-min-height': ['Smallest height', '20rem'],
};

const BASE = {
  background: 'background',
  foreground: 'foreground',
  primary: 'primary',
  'primary-foreground': 'primaryForeground',
  border: 'border',
  'toolbar-bg': 'toolbar',
} as const;

const entries = <Key extends string, Value>(object: Partial<Record<Key, Value>>) =>
  Object.entries(object) as [Key, Value][];

export function themeOf({ colors, sizes }: Look): Theme {
  const own = entries(colors);
  const isBase = (name: string): name is keyof typeof BASE => name in BASE;
  return {
    colors: Object.fromEntries(
      own.flatMap(([name, value]) => (isBase(name) ? [[BASE[name], value]] : [])),
    ),
    tokens: {
      ...Object.fromEntries(own.filter(([name]) => !isBase(name))),
      ...sizes,
    },
  };
}

const quoted = (name: string) => (/^\w+$/.test(name) ? name : `'${name}'`);

/** The `theme` prop as code, without what is not set. */
export function reactCode(theme: Theme): string[] {
  const value = (of: unknown): string => {
    if (typeof of === 'string') return `'${of}'`;
    const { light, dark } = of as Pair;
    return light === dark ? `'${light}'` : `{ light: '${light}', dark: '${dark}' }`;
  };
  const group = (name: string, values: object = {}) => {
    const lines = Object.entries(values).map(([key, of]) => `      ${quoted(key)}: ${value(of)},`);
    return lines.length ? [`    ${name}: {`, ...lines, '    },'] : [];
  };
  const lines = [
    ...(theme.mode && theme.mode !== 'inherit' ? [`    mode: '${theme.mode}',`] : []),
    ...group('colors', theme.colors),
    ...group('tokens', theme.tokens),
  ];
  return lines.length ? ['  theme={{', ...lines, '  }}'] : [];
}

/** The same look as CSS, for every editor of a site. */
export function cssCode({ colors, sizes }: Look): string {
  const rule = (selector: string, lines: string[]) =>
    lines.length ? `${selector} {\n${lines.join('\n')}\n}` : '';
  const line = (name: string, value: string) => `  --lipikit-${name}: ${value};`;
  const own = entries(colors);
  return [
    rule(':root', [
      ...own.map(([name, { light }]) => line(name, light)),
      ...entries(sizes).map(([name, value]) => line(name, value)),
    ]),
    rule(
      '.dark',
      own.flatMap(([name, { light, dark }]) => (light === dark ? [] : [line(name, dark)])),
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Every colour of the editor, for a light and for a dark page, and its sizes. */
export function ThemePanel({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const setColor = (name: ColorToken, side: keyof Pair, color: string) => {
    const old = look.colors[name] ?? both(color, color);
    onChange({ ...look, colors: { ...look.colors, [name]: { ...old, [side]: color } } });
  };
  const without = <Values extends object>(values: Values, name: keyof Values) => {
    const { [name]: _, ...rest } = values;
    return rest;
  };
  return (
    <details className="theme-panel" open>
      <summary>Theme</summary>
      <p>
        Nothing set means the usual look. The first colour you pick is used in light and dark; then
        change either.
      </p>
      <div className="theme-looks" role="group" aria-label="Start from">
        {Object.entries(LOOKS).map(([name, of]) => (
          <button
            key={name}
            type="button"
            className="button button--secondary button--sm"
            onClick={() => onChange(of)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="theme-groups">
        {Object.entries(COLORS).map(([group, names]) => (
          <fieldset key={group}>
            <legend>{group}</legend>
            <div className="theme-row theme-head" aria-hidden="true">
              <span />
              <Sun size={16} />
              <Moon size={16} />
            </div>
            {entries(names).map(([name, label]) => (
              <div key={name} className="theme-row" data-set={name in look.colors}>
                <span title={`--lipikit-${name}`}>{label}</span>
                {(['light', 'dark'] as const).map((side) => (
                  <input
                    key={side}
                    type="color"
                    aria-label={`${label}, ${side}`}
                    title={side}
                    value={look.colors[name]?.[side] ?? (side === 'light' ? '#ffffff' : '#000000')}
                    onChange={(event) => setColor(name, side, event.target.value)}
                  />
                ))}
                <button
                  type="button"
                  aria-label={`${label}: usual colour`}
                  disabled={!(name in look.colors)}
                  onClick={() => onChange({ ...look, colors: without(look.colors, name) })}
                >
                  ×
                </button>
              </div>
            ))}
          </fieldset>
        ))}
        <fieldset>
          <legend>Shape and size</legend>
          {entries(SIZES).map(([name, [label, example]]) => (
            <label key={name} className="theme-row">
              <span title={`--lipikit-${name}`}>{label}</span>
              <input
                type="text"
                placeholder={example}
                value={look.sizes[name] ?? ''}
                onChange={({ target: { value } }) =>
                  onChange({
                    ...look,
                    sizes: value ? { ...look.sizes, [name]: value } : without(look.sizes, name),
                  })
                }
              />
            </label>
          ))}
        </fieldset>
      </div>
    </details>
  );
}
