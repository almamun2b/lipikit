import { MediaLibrary, type StoredFile } from '@lipikit/example-shared/media-library';
import {
  LipikitEditor,
  type Adapters,
  type MediaItem,
  type MediaKind,
  type MentionItem,
  type OwnToolOption,
} from 'lipikit';

import type { DemoProps } from './demo';

const FILES: StoredFile[] = [
  { id: 'wide', kind: 'image', name: 'Wide picture', src: '/wide.svg' },
  { id: 'tall', kind: 'image', name: 'Tall picture', src: '/tall.svg' },
];

const PEOPLE: MentionItem[] = [
  { id: 'u1', label: 'Rahima Khatun', detail: 'Editor' },
  { id: 'u2', label: 'Kamal Hossain', detail: 'Writer' },
];

/** The doors to the outside world. Keep the object outside the component, so it stays the same. */
const adapters: Adapters = {
  media: {
    // Your route checks the kind and size of the file again: a browser can send anything.
    upload: async (file, { signal }) => {
      const answer = await fetch(`/uploads?name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
        signal,
      });
      if (!answer.ok) throw new Error('The file could not be stored. Try again.');
      return (await answer.json()) as MediaItem;
    },
  },
  mentions: {
    // Yours asks a server, and gives `signal` to `fetch`.
    search: async (query) =>
      PEOPLE.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase())),
  },
};

const fromLibrary: OwnToolOption = {
  id: 'library',
  label: 'From our media',
  at: 'start',
  slash: true,
  run: ({ ui }) => ui.openDialog('library', 'image'),
};

export function AdaptersExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      adapters={adapters}
      toolbar="bold italic | image"
      toolOptions={{ image: [fromLibrary] }}
      dialogs={{
        library: ({ data, onClose }) => (
          <MediaLibrary files={FILES} kind={data as MediaKind} onClose={onClose} />
        ),
      }}
      defaultValue="<p>Type @ to name someone.</p>"
      onChange={onChange}
    />
  );
}
