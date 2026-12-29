import type { FormRequest, MediaKind } from '@lipikit/core';
import type { ReactNode } from 'react';

import { useLipikit } from '../editor/context';

import { CheckDialog } from './CheckDialog';
import { FormDialog } from './FormDialog';
import { ImageEditDialog } from './ImageEditDialog';
import { LinkDialog } from './LinkDialog';
import { NoteDialog } from './NoteDialog';
import { PreviewDialog } from './PreviewDialog';
import { ShortcutsDialog } from './ShortcutsDialog';
import { SourceDialog } from './SourceDialog';
import { SymbolDialog } from './SymbolDialog';
import { UrlMediaDialog } from './UrlMediaDialog';

/** What `ui.openDialog(name, data)` draws; add your own with the `dialogs` prop. */
export type DialogRenderer = (props: { data: unknown; onClose: () => void }) => ReactNode;

const builtinDialogs: Readonly<Record<string, DialogRenderer>> = {
  form: ({ data, onClose }) => <FormDialog request={data as FormRequest} onClose={onClose} />,
  link: ({ onClose }) => <LinkDialog onClose={onClose} />,
  footnote: ({ onClose }) => <NoteDialog kind="footnote" onClose={onClose} />,
  anchor: ({ onClose }) => <NoteDialog kind="anchor" onClose={onClose} />,
  mediaUrl: ({ data, onClose }) => (
    <UrlMediaDialog kind={(data as { kind: MediaKind }).kind} onClose={onClose} />
  ),
  characters: ({ onClose }) => <SymbolDialog kind="characters" onClose={onClose} />,
  emoji: ({ onClose }) => <SymbolDialog kind="emoji" onClose={onClose} />,
  imageEdit: ({ data, onClose }) => (
    <ImageEditDialog pos={(data as { pos: number }).pos} onClose={onClose} />
  ),
  source: ({ onClose }) => <SourceDialog onClose={onClose} />,
  preview: ({ onClose }) => <PreviewDialog onClose={onClose} />,
  check: ({ onClose }) => <CheckDialog onClose={onClose} />,
  shortcuts: ({ onClose }) => <ShortcutsDialog onClose={onClose} />,
};

export function LipikitDialogs({
  dialogs,
}: {
  dialogs?: Readonly<Record<string, DialogRenderer>>;
}) {
  const { dialog, closeDialog } = useLipikit();
  if (!dialog) return null;
  const render = { ...builtinDialogs, ...dialogs }[dialog.name];
  return render?.({ data: dialog.data, onClose: closeDialog }) ?? null;
}
