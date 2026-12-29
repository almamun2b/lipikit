import { KolomEditor } from '@kolom-editor/react';
import '@kolom-editor/themes/styles.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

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

function App() {
  const [html, setHtml] = useState(sample);
  return (
    <main>
      <KolomEditor
        label="Body"
        preset={preset}
        locale={locale}
        theme={{ mode: theme }}
        value={html}
        onChange={setHtml}
        dir={dir}
        adapters={{
          media: { upload },
          // A real site sanitizes here, on its server.
          preview: async (source) => source,
        }}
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
