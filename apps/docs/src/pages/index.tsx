import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { LipikitEditor, type PresetName } from 'lipikit';
import CodeBlock from '@theme/CodeBlock';
import Layout from '@theme/Layout';
import TabItem from '@theme/TabItem';
import Tabs from '@theme/Tabs';
import {
  Accessibility,
  Blocks,
  FileText,
  Globe,
  Image,
  Languages,
  Palette,
  Puzzle,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';

import 'lipikit/styles.css';

import { DESCRIPTION, TITLE } from '../../seo';
import { SAMPLE } from '../components/sample';

const DEMOS: readonly { preset: PresetName; label: string }[] = [
  { preset: 'document', label: 'Document' },
  { preset: 'blog', label: 'Blog' },
  { preset: 'basic', label: 'Basic' },
  { preset: 'minimal', label: 'Comment' },
];

const FEATURES = [
  {
    icon: FileText,
    title: 'A complete writing tool',
    text: 'Headings, lists, tables, footnotes, a table of contents, find and replace, source view and autosave.',
    to: '/docs/features',
  },
  {
    icon: Image,
    title: 'Media that behaves',
    text: 'Upload, paste or drop images, video and audio. Resize, crop, rotate and caption them.',
    to: '/docs/media',
  },
  {
    icon: Blocks,
    title: 'Your toolbar, your menus',
    text: 'Name the tools you want in the toolbar, menubar and right-click menu. Or use a preset.',
    to: '/docs/toolbar',
  },
  {
    icon: Palette,
    title: 'Themable to the last pixel',
    text: 'Design tokens, light and dark, your icons and components, or no styles at all.',
    to: '/docs/theming',
  },
  {
    icon: Puzzle,
    title: 'Extend it with plugins',
    text: 'Add buttons, windows and TipTap extensions with the same API the built-in features use.',
    to: '/docs/plugins',
  },
  {
    icon: Globe,
    title: 'React or any website',
    text: 'A React component, and a web component for Vue, Angular, Svelte, PHP and plain HTML.',
    to: '/docs/frameworks/others',
  },
  {
    icon: ShieldCheck,
    title: 'Safe to publish',
    text: 'A server sanitizer follows the same rules as the editor, so only what you allow is kept.',
    to: '/docs/saving-and-showing',
  },
  {
    icon: Accessibility,
    title: 'Accessible by design',
    text: 'Full keyboard use, screen reader names, checked contrast and an accessibility checker.',
    to: '/docs/accessibility',
  },
  {
    icon: Languages,
    title: 'English and বাংলা',
    text: 'Two languages built in, right-to-left support, and every label is yours to change.',
    to: '/docs/languages',
  },
];

const FAQ = [
  [
    'What is Lipikit?',
    'Lipikit is a free, open-source rich text editor (WYSIWYG editor) for React and any website. It is built on TipTap and ProseMirror.',
  ],
  [
    'Is Lipikit free for commercial use?',
    'Yes. Lipikit is MIT licensed and uses only the MIT-licensed extensions of TipTap.',
  ],
  [
    'Can I use Lipikit without React?',
    'Yes. The lipikit-editor web component works in plain HTML, Vue, Angular, Svelte and server-rendered apps.',
  ],
  [
    'Can I change how the editor looks and what it does?',
    'Yes. Toolbar, menus, colours, icons, texts, content rules and tools can all be changed or replaced, and you can add your own with plugins.',
  ],
  [
    'Is Lipikit on npm?',
    'Not yet. It is in active development; the install commands work from the first release.',
  ],
] as const;

const REACT = `import { LipikitEditor } from 'lipikit';
import 'lipikit/styles.css';

export function Write() {
  return (
    <LipikitEditor
      label="Post body"
      preset="blog"
      onChange={save}
    />
  );
}`;

const CDN = 'https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn';
const HTML = `<link rel="stylesheet"
  href="${CDN}/lipikit-editor.css" />
<script type="module"
  src="${CDN}/lipikit-editor.js"></script>

<lipikit-editor name="body" preset="blog">
</lipikit-editor>`;

const CUSTOM = `<LipikitEditor
  toolbar="undo redo | bold italic | link | stamp"
  theme={{
    colors: {
      primary: '#0f766e',
      toolbar: { light: '#f5f5f4', dark: '#292524' },
    },
  }}
  plugins={[stamp]}
  content={{ fontSize: { presets: [14, 16, 20] } }}
  locale="bn"
/>`;

const SERVER = `import { createSanitizer } from '@lipikit/server';

const sanitize = createSanitizer({ content });
const safe = sanitize(request.body.html);`;

function Demo() {
  const [preset, setPreset] = useState<PresetName>('document');
  return (
    <section className="lp-section lp-demo" aria-labelledby="try">
      <h2 id="try">Try the editor</h2>
      <div className="button-group lp-presets" role="group" aria-label="Preset">
        {DEMOS.map((demo) => (
          <button
            key={demo.preset}
            type="button"
            className={`button button--sm button--${preset === demo.preset ? 'primary' : 'secondary'}`}
            aria-pressed={preset === demo.preset}
            onClick={() => setPreset(demo.preset)}
          >
            {demo.label}
          </button>
        ))}
      </div>
      <LipikitEditor
        key={preset}
        preset={preset}
        label="Try the Lipikit editor"
        defaultValue={SAMPLE}
        fallback={<div className="lp-fallback">Loading the editor…</div>}
      />
    </section>
  );
}

export default function Home() {
  const logo = useBaseUrl('img/logo.svg');
  return (
    <Layout description={DESCRIPTION}>
      <Head>
        <title>{TITLE}</title>
        <meta property="og:title" content={TITLE} />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ.map(([name, text]) => ({
              '@type': 'Question',
              name,
              acceptedAnswer: { '@type': 'Answer', text },
            })),
          })}
        </script>
      </Head>
      <header className="lp-hero">
        <div className="container">
          <img src={logo} alt="" width="72" height="72" />
          <h1>
            Lipikit <span>The rich text editor for React and any website</span>
          </h1>
          <p>
            A free, open-source WYSIWYG editor built on TipTap and ProseMirror. Start with one line,
            then shape every part of it.
          </p>
          <div className="lp-actions">
            <Link className="button button--primary button--lg" to="/docs/getting-started">
              Get started
            </Link>
            <Link className="button button--secondary button--lg" to="/demos">
              See the demos
            </Link>
            <Link className="button button--secondary button--lg" to="/playground">
              Open the playground
            </Link>
          </div>
          <CodeBlock language="bash" className="lp-install">
            npm install lipikit
          </CodeBlock>
          <ul className="lp-badges">
            <li>MIT licensed</li>
            <li>TypeScript</li>
            <li>React 18 and 19</li>
            <li>Web component</li>
          </ul>
        </div>
      </header>

      <main className="container">
        <Demo />

        <section className="lp-section" aria-labelledby="features">
          <h2 id="features">Everything a text editor needs</h2>
          <ul className="lp-features">
            {FEATURES.map(({ icon: Icon, title, text, to }) => (
              <li key={title}>
                <Icon aria-hidden="true" />
                <h3>
                  <Link to={to}>{title}</Link>
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-section lp-split" aria-labelledby="anywhere">
          <div>
            <h2 id="anywhere">One editor, any stack</h2>
            <p>
              Use the React component, or drop the web component into any page. Both write the same
              clean HTML.
            </p>
            <Link to="/docs/getting-started">Read the installation guide →</Link>
          </div>
          <Tabs>
            <TabItem value="react" label="React" default>
              <CodeBlock language="tsx">{REACT}</CodeBlock>
            </TabItem>
            <TabItem value="html" label="HTML">
              <CodeBlock language="html">{HTML}</CodeBlock>
            </TabItem>
          </Tabs>
        </section>

        <section className="lp-section lp-split" aria-labelledby="customise">
          <div>
            <h2 id="customise">Make it yours</h2>
            <p>
              Nothing is fixed. Choose tools by name, set your colours, write your own buttons and
              decide what a document may contain.
            </p>
            <Link to="/docs/configuration">See every option →</Link>
          </div>
          <CodeBlock language="tsx">{CUSTOM}</CodeBlock>
        </section>

        <section className="lp-section lp-split" aria-labelledby="safe">
          <div>
            <h2 id="safe">Safe on the server</h2>
            <p>
              Text from a browser can carry anything. Clean it with the same rules the editor writes
              by.
            </p>
            <Link to="/docs/saving-and-showing">Saving and showing text →</Link>
          </div>
          <CodeBlock language="ts">{SERVER}</CodeBlock>
        </section>

        <section className="lp-section lp-faq" aria-labelledby="faq">
          <h2 id="faq">Frequently asked questions</h2>
          {FAQ.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>

        <section className="lp-section lp-end" aria-labelledby="start">
          <h2 id="start">Start writing with Lipikit</h2>
          <div className="lp-actions">
            <Link className="button button--primary button--lg" to="/docs/getting-started">
              Get started
            </Link>
            <Link
              className="button button--secondary button--lg"
              href="https://github.com/almamun2b/lipikit"
            >
              Star on GitHub
            </Link>
          </div>
        </section>
      </main>
    </Layout>
  );
}
