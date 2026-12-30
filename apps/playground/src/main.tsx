import { ai } from '@lipikit/plugin-ai';
import { collaboration, sharedCommentStore } from '@lipikit/plugin-collaboration';
import { tabsProvider } from '@lipikit/plugin-collaboration/tabs';
import { comments } from '@lipikit/plugin-comments';
import { word } from '@lipikit/plugin-docx';
import { markdown } from '@lipikit/plugin-markdown';
import { math } from '@lipikit/plugin-math';
import { pages } from '@lipikit/plugin-pages';
import { trackChanges } from '@lipikit/plugin-track-changes';
import { LipikitEditor } from '@lipikit/react';
import '@lipikit/themes/styles.css';
import 'katex/dist/katex.min.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Y from 'yjs';

import './page.css';
import './visual-fonts.css';
import { sample } from './sample';

// The address bar chooses the setup, so a test can ask for any of them.
const query = new URLSearchParams(location.search);
const preset = (query.get('preset') ?? 'full') as
  'minimal' | 'basic' | 'blog' | 'document' | 'full';
const locale = query.get('locale') ?? 'en';
const theme = (query.get('theme') ?? 'light') as 'light' | 'dark';
const dir = query.get('dir') === 'rtl' ? 'rtl' : 'ltr';
document.documentElement.dir = dir;
document.documentElement.dataset.theme = theme;
// Screenshots are compared in one bundled font, so they don't depend on the machine's.
if (query.has('visual')) document.documentElement.dataset.visual = '';

/** Stands in for a server: keeps the file in the browser and reports progress. */
const upload = (file: File, { onProgress }: { onProgress: (percent: number) => void }) =>
  new Promise<{ src: string; alt: string }>((resolve) => {
    onProgress(50);
    setTimeout(() => {
      resolve({ src: URL.createObjectURL(file), alt: file.name });
    }, 300);
  });

const PEOPLE = [
  { id: 'u1', label: 'Ada Lovelace', detail: 'ada@example.com' },
  { id: 'u2', label: 'Alan Turing', detail: 'alan@example.com' },
  { id: 'u3', label: 'রবীন্দ্রনাথ ঠাকুর' },
];
const draftKey = query.get('autosave');
/** Stands in for your server and its model, which writes word by word. `?ai=slow` takes its time. */
async function* complete({ text, signal }: { text: string; signal: AbortSignal }) {
  for (const word of `Better: ${text}`.split(/(?<= )/)) {
    yield word;
    await new Promise((done) => setTimeout(done, query.get('ai') === 'slow' ? 1500 : 30));
    if (signal.aborted) return;
  }
}

// `?collab=room` shares the text between the tabs open on that room.
const room = query.get('collab');
const shared = room ? new Y.Doc() : null;
const user = { name: query.get('user') ?? 'Guest' };
const together =
  room && shared
    ? [
        collaboration({
          document: shared,
          provider: tabsProvider(shared, room),
          user,
          initialContent: '<p>Written together</p>',
        }),
        comments({ store: sharedCommentStore(shared), user }),
      ]
    : [];
const plugins = query.has('plugins')
  ? [
      math(),
      markdown(),
      pages({ footer: '{page} / {pages}' }),
      word(),
      ai({ complete }),
      trackChanges({ user }),
      ...(shared ? together : [comments({ user })]),
    ]
  : together;
const limit = Number(query.get('limit')) || null;

function App() {
  const [html, setHtml] = useState(sample);
  return (
    <main>
      <LipikitEditor
        label="Body"
        preset={preset}
        plugins={plugins}
        locale={locale}
        theme={{ mode: theme }}
        value={html}
        onChange={setHtml}
        dir={dir}
        adapters={{
          media: { upload },
          // A real site sanitizes here, on its server.
          preview: async (source) => source,
          mentions: {
            search: async (typed) =>
              PEOPLE.filter(({ label }) => label.toLowerCase().includes(typed.toLowerCase())),
          },
        }}
        {...(draftKey ? { autosave: { key: draftKey, delay: 200 } } : {})}
        {...(limit ? { content: { limits: { characters: limit } } } : {})}
        {...(query.has('toolbar') ? { toolbar: query.get('toolbar')! } : {})}
      />
      <details>
        <summary>HTML</summary>
        <pre data-testid="output">{html}</pre>
      </details>
    </main>
  );
}

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
