import { Button, Dialog, Field, insertMedia, useLipikit, type MediaKind } from '@lipikit/react';
import { useState } from 'react';

import './media-library.css';

export interface StoredFile {
  id: string;
  kind: MediaKind;
  name: string;
  src: string;
}

/**
 * A media library of your own: this one lists what it is given, yours asks your server. It is
 * drawn with the editor's window, field and buttons, but any markup will do.
 */
export function MediaLibrary({
  files,
  kind,
  onClose,
}: {
  files: readonly StoredFile[];
  kind: MediaKind;
  onClose: () => void;
}) {
  const { editor } = useLipikit();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const shown = files.filter(
    (file) => file.kind === kind && file.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const insert = () => {
    onClose();
    insertMedia(
      editor,
      kind,
      files
        .filter(({ id }) => chosen.includes(id))
        .map(({ id, src, name }) => ({ id, src, alt: name })),
    );
  };

  return (
    <Dialog title="Media library" size="lg" onClose={onClose}>
      <Field
        label="Search your media"
        data-autofocus=""
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ul className="media-library" aria-label="Files">
        {shown.map(({ id, name, src }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={chosen.includes(id)}
              onClick={() =>
                setChosen((now) =>
                  now.includes(id) ? now.filter((other) => other !== id) : [...now, id],
                )
              }
            >
              {kind === 'image' ? <img src={src} alt="" /> : null}
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length ? null : <p>Nothing here has that name.</p>}
      <Button variant="primary" disabled={!chosen.length} onClick={insert}>
        {chosen.length > 1 ? `Insert ${chosen.length} files` : 'Insert'}
      </Button>
    </Dialog>
  );
}
