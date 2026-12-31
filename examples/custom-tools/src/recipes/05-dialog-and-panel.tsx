import {
  Button,
  definePlugin,
  defineTool,
  Dialog,
  Field,
  LipikitEditor,
  useLipikit,
} from 'lipikit';
import { useState } from 'react';

import type { DemoProps } from './demo';

const GOAL = 20;
const STICKERS = ['👍', '🎉', '❤️', '🚀', '👀', '🙏'];

const parts = definePlugin({
  name: 'parts',
  tools: [
    // A window of yours: `dialogs.person` draws it.
    defineTool({
      id: 'person',
      label: 'Contact person',
      icon: 'person',
      section: 'insert',
      run: ({ ui }) => ui.openDialog('person', { role: 'Editor' }),
    }),
    // A panel behind ▾: `panels.stickers` draws it. The button itself puts in the first one.
    defineTool({
      id: 'sticker',
      label: 'Sticker',
      icon: 'sticker',
      section: 'insert',
      panel: 'stickers',
      optionsLabel: 'All stickers',
      run: ({ editor }) => editor.chain().focus().insertContent(STICKERS[0]!).run(),
    }),
    // Something other than a button: `controls.goal` draws it, and `value` is worked out for it.
    defineTool({
      id: 'goal',
      label: 'Word goal',
      icon: 'sticker',
      control: 'goal',
      value: ({ editor }) => editor.getText().split(/\s+/).filter(Boolean).length,
    }),
  ],
});

function PersonDialog({ role, onClose }: { role: string; onClose: () => void }) {
  const { editor } = useLipikit();
  const [name, setName] = useState('');
  const insert = () => {
    onClose();
    editor.commands.insertContent({ type: 'text', text: `${name.trim()}, ${role}` });
  };
  return (
    <Dialog title="Contact person" onClose={onClose}>
      <Field
        label="Name"
        data-autofocus=""
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button variant="primary" disabled={!name.trim()} onClick={insert}>
        Insert
      </Button>
    </Dialog>
  );
}

function StickerPanel({ close }: { close: () => void }) {
  const { editor } = useLipikit();
  return (
    <div className="stickers" role="group" aria-label="All stickers">
      {STICKERS.map((sticker) => (
        <Button
          key={sticker}
          onClick={() => {
            close();
            editor.chain().focus().insertContent({ type: 'text', text: sticker }).run();
          }}
        >
          {sticker}
        </Button>
      ))}
    </div>
  );
}

export function DialogAndPanelExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[parts]}
      toolbar="bold italic | person sticker | goal"
      icons={{
        person: <span aria-hidden="true">👤</span>,
        sticker: <span aria-hidden="true">👍</span>,
      }}
      dialogs={{
        person: ({ data, onClose }) => (
          <PersonDialog role={(data as { role: string }).role} onClose={onClose} />
        ),
      }}
      panels={{ stickers: (close) => <StickerPanel close={close} /> }}
      controls={{
        goal: ({ label, value }) => (
          <label className="goal">
            {label}
            <meter min={0} max={GOAL} value={Number(value)} />
            {value}/{GOAL}
          </label>
        ),
      }}
      defaultValue="<p></p>"
      onChange={onChange}
    />
  );
}
