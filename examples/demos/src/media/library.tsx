import { Button, Dialog, insertMedia, LipikitEditor, useLipikit } from 'lipikit';

const SITE = 'https://almamun2b.github.io/lipikit/img';

/** Yours come from your server. */
const PICTURES = [
  { id: 'card', name: 'Card', src: `${SITE}/social-card.png` },
  { id: 'logo', name: 'Logo', src: `${SITE}/logo.svg` },
];

function Library({ onClose }: { onClose: () => void }) {
  const { editor } = useLipikit();
  return (
    <Dialog title="Our pictures" onClose={onClose}>
      {PICTURES.map(({ id, name, src }) => (
        <Button
          key={id}
          variant="outline"
          onClick={() => {
            onClose();
            insertMedia(editor, 'image', { id, src, alt: name });
          }}
        >
          {name}
        </Button>
      ))}
    </Dialog>
  );
}

export function LibraryEditor() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="bold italic | image"
      toolOptions={{
        image: [
          {
            id: 'library',
            label: 'From our pictures',
            icon: 'library',
            at: 'start',
            slash: true,
            run: ({ ui }) => ui.openDialog('library'),
          },
        ],
      }}
      dialogs={{ library: ({ onClose }) => <Library onClose={onClose} /> }}
      defaultValue="<p>Open the list beside the image button.</p>"
    />
  );
}
