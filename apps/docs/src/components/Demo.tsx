import { useColorMode } from '@docusaurus/theme-common';
import CodeBlock from '@theme/CodeBlock';
import { Check, Copy, Moon, Sun } from 'lucide-react';
import {
  Children,
  isValidElement,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import 'lipikit/styles.css';

interface CodeFile {
  title: string;
  language: string;
  code: string;
}

/** The code blocks written inside `<Demo>`. */
function filesIn(children: ReactNode): CodeFile[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    const { children: inner } = child.props;
    if (!isValidElement<{ children?: string; className?: string; metastring?: string }>(inner))
      return [];
    const { children: code = '', className = '', metastring = '' } = inner.props;
    return [
      {
        code: code.trimEnd(),
        language: /language-(\S+)/.exec(className)?.[1] ?? 'tsx',
        title: /title="([^"]+)"/.exec(metastring)?.[1] ?? '',
      },
    ];
  });
}

/** The text of the editors shown in `stage`, as they would be saved. */
const htmlIn = (stage: HTMLElement | null) =>
  [...(stage?.querySelectorAll('.ProseMirror') ?? [])]
    .map((element) => (element as Element & { editor?: { getHTML: () => string } }).editor)
    .map((editor) => editor?.getHTML() ?? '')
    .join('\n');

const TABS = { preview: 'Preview', code: 'Code', html: 'HTML' } as const;
type Tab = keyof typeof TABS;

/** A working editor with the code that makes it. The code blocks go inside. */
export function Demo({
  of: Example,
  title,
  install = 'lipikit',
  children,
}: {
  of?: ComponentType;
  title: string;
  /** What `npm install` needs, or nothing for a page without a build step. */
  install?: string | false;
  children: ReactNode;
}) {
  const files = filesIn(children);
  const { colorMode } = useColorMode();
  const [mode, setMode] = useState<'light' | 'dark'>();
  const [tab, setTab] = useState<Tab>(Example ? 'preview' : 'code');
  const [html, setHtml] = useState('');
  const [copied, setCopied] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const id = useId();
  const shown = mode ?? colorMode;
  const tabs = (Object.keys(TABS) as Tab[]).filter((name) => Example ?? name === 'code');

  const choose = (name: Tab) => {
    if (name === 'html') setHtml(htmlIn(stage.current));
    setTab(name);
  };
  const walk = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]!;
    choose(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  const copy = async () => {
    await navigator.clipboard.writeText(files[0]?.code ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const panel = (name: Tab) => ({
    role: 'tabpanel',
    'aria-labelledby': `${id}-${name}`,
    hidden: tab !== name,
  });

  return (
    <section className="demo" aria-label={title}>
      <div className="demo-bar">
        <div role="tablist" aria-label={title} className="demo-tabs">
          {tabs.map((name) => (
            <button
              key={name}
              id={`${id}-${name}`}
              type="button"
              role="tab"
              aria-selected={tab === name}
              tabIndex={tab === name ? 0 : -1}
              onClick={() => choose(name)}
              onKeyDown={walk}
            >
              {TABS[name]}
            </button>
          ))}
        </div>
        {Example ? (
          <button
            type="button"
            className="demo-action"
            aria-label={shown === 'dark' ? 'Show it in light' : 'Show it in dark'}
            onClick={() => setMode(shown === 'dark' ? 'light' : 'dark')}
          >
            {shown === 'dark' ? (
              <Sun size={16} aria-hidden="true" />
            ) : (
              <Moon size={16} aria-hidden="true" />
            )}
          </button>
        ) : null}
        <button type="button" className="demo-action" onClick={() => void copy()}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      </div>
      {Example ? (
        <div {...panel('preview')}>
          <div ref={stage} className={`demo-stage ${shown}`}>
            <Example />
          </div>
        </div>
      ) : null}
      <div {...panel('code')} className="demo-code">
        {install ? (
          <>
            <CodeBlock language="bash">{`npm install ${install}`}</CodeBlock>
            <p>
              Once in your app: <code>{"import 'lipikit/styles.css';"}</code>
            </p>
          </>
        ) : null}
        {files.map(({ title: name, language, code }) => (
          <CodeBlock key={name} language={language} title={name}>
            {code}
          </CodeBlock>
        ))}
      </div>
      {Example ? (
        <div {...panel('html')} className="demo-code">
          <CodeBlock language="html">{html || ' '}</CodeBlock>
        </div>
      ) : null}
    </section>
  );
}
