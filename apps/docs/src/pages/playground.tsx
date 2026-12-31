import { ai } from '@lipikit/plugin-ai';
import { comments } from '@lipikit/plugin-comments';
import { word } from '@lipikit/plugin-docx';
import { trackChanges } from '@lipikit/plugin-track-changes';
import { markdown } from '@lipikit/plugin-markdown';
import { math } from '@lipikit/plugin-math';
import { pages } from '@lipikit/plugin-pages';
import { LipikitEditor } from 'lipikit';
import useBaseUrl from '@docusaurus/useBaseUrl';
import CodeBlock from '@theme/CodeBlock';
import Layout from '@theme/Layout';
import { useState } from 'react';

import 'lipikit/styles.css';
import 'katex/dist/katex.min.css';

import { MediaLibrary } from '@lipikit/example-shared/media-library';
import { SAMPLE } from '../components/sample';
import { cssCode, DEFAULT_LOOK, reactCode, themeOf, ThemePanel } from '../components/ThemePanel';

const PRESETS = ['full', 'document', 'blog', 'basic', 'minimal'] as const;
const demoAnswer = ({ text }: { text: string }) =>
  Promise.resolve(`[Demo: your model's answer goes here] ${text}`);
const MODES = ['inherit', 'light', 'dark', 'auto'] as const;
const ADDED = [
  math(),
  markdown(),
  pages({ footer: '{page} / {pages}' }),
  word(),
  comments({ user: { name: 'You' } }),
  ai({ complete: demoAnswer }),
  trackChanges({ user: { name: 'You' } }),
];

export default function Playground() {
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>('full');
  const [locale, setLocale] = useState('en');
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [toolbar, setToolbar] = useState('');
  const [mode, setMode] = useState<(typeof MODES)[number]>('inherit');
  const [menubar, setMenubar] = useState(false);
  const [library, setLibrary] = useState(false);
  const [editable, setEditable] = useState(true);
  const [added, setAdded] = useState(true);
  const [html, setHtml] = useState(SAMPLE);

  const theme = { mode, ...themeOf(look) };
  const files = [
    { id: '1', kind: 'image' as const, name: 'Logo', src: useBaseUrl('/img/logo.svg') },
    { id: '2', kind: 'image' as const, name: 'Card', src: useBaseUrl('/img/social-card.png') },
  ];
  const code = [
    '<LipikitEditor',
    `  preset="${preset}"`,
    ...(toolbar ? [`  toolbar="${toolbar}"`] : []),
    ...(locale === 'en' ? [] : [`  locale="${locale}"`]),
    ...(menubar ? ['  menubar'] : []),
    ...reactCode(theme),
    ...(editable ? [] : ['  editable={false}']),
    ...(added
      ? [
          '  plugins={[math(), markdown(), pages(), word(), comments({ user }), ai({ complete }), trackChanges({ user })]}',
        ]
      : []),
    ...(library
      ? [
          "  toolOptions={{ image: [{ id: 'library', label: 'From our media', icon: 'library',",
          "    run: ({ ui }) => ui.openDialog('mediaLibrary') }] }}",
          '  dialogs={{ mediaLibrary: ({ onClose }) => <MediaLibrary onClose={onClose} /> }}',
        ]
      : []),
    '/>',
  ].join('\n');

  const css = cssCode(look);

  return (
    <Layout
      title="Rich text editor playground"
      description="Try the Lipikit rich text editor online: switch presets, language and colours, and see the HTML and code."
    >
      <main className="container margin-vert--lg">
        <h1>Playground</h1>
        <div className="playground-controls">
          <label>
            Preset
            <select
              value={preset}
              onChange={(event) => setPreset(event.target.value as typeof preset)}
            >
              {PRESETS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Language
            <select value={locale} onChange={(event) => setLocale(event.target.value)}>
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
            </select>
          </label>
          <label>
            Your toolbar
            <input
              type="text"
              placeholder="bold italic | link"
              value={toolbar}
              onChange={(event) => setToolbar(event.target.value)}
            />
          </label>
          <label>
            Mode
            <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
              {MODES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Menubar
            <input
              type="checkbox"
              checked={menubar}
              onChange={(event) => setMenubar(event.target.checked)}
            />
          </label>
          <label>
            Example of your own media library
            <input
              type="checkbox"
              checked={library}
              onChange={(event) => setLibrary(event.target.checked)}
            />
          </label>
          <label>
            Plugin packages
            <input
              type="checkbox"
              checked={added}
              onChange={(event) => setAdded(event.target.checked)}
            />
          </label>
          <label>
            Editable
            <input
              type="checkbox"
              checked={editable}
              onChange={(event) => setEditable(event.target.checked)}
            />
          </label>
        </div>
        <ThemePanel look={look} onChange={setLook} />
        <LipikitEditor
          preset={preset}
          plugins={added ? ADDED : []}
          {...(toolbar ? { toolbar } : {})}
          {...(library
            ? {
                toolOptions: {
                  image: [
                    {
                      id: 'library',
                      label: 'From our media',
                      icon: 'library',
                      slash: true,
                      run: ({ ui }) => ui.openDialog('mediaLibrary'),
                    },
                  ],
                },
                dialogs: {
                  mediaLibrary: ({ onClose }) => (
                    <MediaLibrary files={files} kind="image" onClose={onClose} />
                  ),
                },
              }
            : {})}
          locale={locale}
          {...(menubar ? { menubar } : {})}
          theme={theme}
          editable={editable}
          label="Playground editor"
          defaultValue={html}
          onChange={setHtml}
        />
        <h2 className="margin-top--lg">The code</h2>
        <CodeBlock language="tsx">{code}</CodeBlock>
        {css ? (
          <>
            <h2>The same look in CSS, for every editor of your site</h2>
            <CodeBlock language="css">{css}</CodeBlock>
          </>
        ) : null}
        <h2>The HTML you would save</h2>
        <CodeBlock className="playground-output" language="html">
          {html || ' '}
        </CodeBlock>
      </main>
    </Layout>
  );
}
