import Link from '@docusaurus/Link';
import { LipikitEditor } from '@lipikit/react';
import Layout from '@theme/Layout';

import '@lipikit/themes/styles.css';

import { SAMPLE } from '../components/sample';

const CARDS = [
  ['Yours to shape', 'Toolbar by name, your own tools, icons, texts, colours and content rules.'],
  ['React or not', 'A React component, and a <lipikit-editor> element for every other stack.'],
  ['Safe to publish', 'A server sanitizer that follows the same rules as the editor.'],
];

export default function Home() {
  return (
    <Layout description="A fully customisable rich text editor for React and any website.">
      <main className="container">
        <header className="hero-lipikit">
          <h1>Lipikit (লিপিকিট)</h1>
          <p>A fully customisable rich text editor for React and any website, built on TipTap.</p>
          <div className="hero-actions">
            <Link className="button button--primary button--lg" to="/docs/getting-started">
              Get started
            </Link>
            <Link className="button button--secondary button--lg" to="/playground">
              Playground
            </Link>
          </div>
        </header>
        <LipikitEditor preset="blog" label="Try the editor" defaultValue={SAMPLE} />
        <div className="hero-cards">
          {CARDS.map(([title, text]) => (
            <div className="card padding--md" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </main>
    </Layout>
  );
}
