import { ai } from '@lipikit/plugin-ai';
import { collaboration, sharedCommentStore } from '@lipikit/plugin-collaboration';
import { tabsProvider } from '@lipikit/plugin-collaboration/tabs';
import { comments } from '@lipikit/plugin-comments';
import { word } from '@lipikit/plugin-docx';
import { markdown } from '@lipikit/plugin-markdown';
import { math } from '@lipikit/plugin-math';
import { pages } from '@lipikit/plugin-pages';
import { trackChanges } from '@lipikit/plugin-track-changes';
import {
  definePlugin,
  LipikitEditor,
  type LipikitEditorProps,
  type LipikitHandle,
  type MediaAdapter,
  type OwnToolOption,
} from '@lipikit/react';
import '@lipikit/themes/styles.css';
import 'katex/dist/katex.min.css';
import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Y from 'yjs';

import './page.css';
import './visual-fonts.css';
import { MediaLibrary, type StoredFile } from '@lipikit/example-shared/media-library';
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

const upload: MediaAdapter['upload'] = async (file, { onProgress, signal }) => {
  onProgress(50);
  // Long enough to see that something is on its way.
  await new Promise((done) => setTimeout(done, 300));
  const response = await fetch(`/uploads?name=${encodeURIComponent(file.name)}`, {
    method: 'POST',
    headers: { 'content-type': file.type },
    body: file,
    signal,
  });
  if (!response.ok) throw new Error(response.statusText);
  const { id, src } = (await response.json()) as { id: string; src: string };
  return { id, src };
};

const PEOPLE = [
  { id: 'u1', label: 'Ada Lovelace', detail: 'ada@example.com' },
  { id: 'u2', label: 'Alan Turing', detail: 'alan@example.com' },
  { id: 'u3', label: 'রবীন্দ্রনাথ ঠাকুর' },
];
const draftKey = query.get('autosave');
async function* complete({ text, signal }: { text: string; signal: AbortSignal }) {
  for (const word of `Better: ${text}`.split(/(?<= )/)) {
    yield word;
    await new Promise((done) => setTimeout(done, query.get('ai') === 'slow' ? 1500 : 30));
    if (signal.aborted) return;
  }
}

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
const FILES: StoredFile[] = [
  { id: 'm1', kind: 'image', name: 'Wide picture', src: '/pictures/wide.svg' },
  { id: 'm2', kind: 'image', name: 'Tall picture', src: '/pictures/tall.svg' },
  { id: 'm3', kind: 'video', name: 'Clip', src: '/pictures/clip.mp4' },
  { id: 'm4', kind: 'audio', name: 'Song', src: '/pictures/song.mp3' },
];
const fromLibrary = (kind: StoredFile['kind']): OwnToolOption[] => [
  {
    id: 'library',
    label: 'From our media',
    icon: 'library',
    keywords: 'media library',
    slash: true,
    run: ({ ui }) => ui.openDialog('mediaLibrary', kind),
  },
];
const own: LipikitEditorProps = query.has('own')
  ? {
      toolOptions: {
        image: fromLibrary('image'),
        video: fromLibrary('video'),
        audio: fromLibrary('audio'),
      },
      dialogs: {
        mediaLibrary: ({ data, onClose }) => (
          <MediaLibrary files={FILES} kind={data as StoredFile['kind']} onClose={onClose} />
        ),
      },
      toolbar: 'undo redo | bold italic color | link image video audio | mediaLibrary',
    }
  : {};
if (query.has('own'))
  plugins.push(
    definePlugin({
      name: 'mediaLibrary',
      tools: [
        {
          id: 'mediaLibrary',
          label: 'Media library',
          icon: 'library',
          section: 'insert',
          run: ({ ui }) => ui.openDialog('mediaLibrary', 'image'),
        },
      ],
    }),
  );
const uploads = query.get('upload');
const limit = Number(query.get('limit')) || null;

function App() {
  const [html, setHtml] = useState(sample);
  const [saved, setSaved] = useState('');
  const ref = useRef<LipikitHandle>(null);
  return (
    <main>
      <LipikitEditor
        ref={ref}
        label="Body"
        preset={preset}
        plugins={plugins}
        locale={locale}
        theme={{
          mode: theme,
          ...(query.has('contrast') ? { contrast: 'more' } : {}),
          ...(query.has('radius') ? { radius: query.get('radius')! } : {}),
          ...(query.has('colors') ? { colors: JSON.parse(query.get('colors')!) as object } : {}),
        }}
        inline={query.has('inline')}
        warnOnLeave={query.has('warn')}
        value={html}
        onChange={setHtml}
        dir={dir}
        adapters={{
          ...(uploads === 'none'
            ? {}
            : { media: { upload, uploadOn: uploads === 'save' ? 'save' : 'insert' } }),
          // A real site sanitizes here, on its server.
          preview: async (source) => source,
          mentions: {
            search: async (typed) =>
              PEOPLE.filter(({ label }) => label.toLowerCase().includes(typed.toLowerCase())),
          },
        }}
        {...(draftKey ? { autosave: { key: draftKey, delay: 200 } } : {})}
        {...(limit ? { content: { limits: { characters: limit } } } : {})}
        {...(query.get('statusbar') === 'false' ? { statusBar: false } : {})}
        dragHandle={query.get('drag') !== 'false'}
        {...own}
        {...(query.has('toolbar') ? { toolbar: query.get('toolbar')! } : {})}
      />
      {uploads ? (
        <p>
          <button
            type="button"
            onClick={() =>
              void ref.current!.uploadPending().then((result) => {
                setSaved(result.ok ? result.html : `Not saved: ${result.error}`);
              })
            }
          >
            Save
          </button>
          <output data-testid="saved">{saved}</output>
        </p>
      ) : null}
      {query.has('form') ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(String(new FormData(event.currentTarget).get('post')));
          }}
        >
          <LipikitEditor
            label="Post"
            name="post"
            preset="blog"
            adapters={uploads === 'none' ? {} : { media: { upload, uploadOn: 'save' } }}
          />
          <button>Publish</button>
          <output data-testid="sent">{saved}</output>
        </form>
      ) : null}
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
