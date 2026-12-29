import { elementPath, isPainting } from '@kolom-editor/core';
import { Fragment, type ReactNode } from 'react';

import { useKolom } from './context';
import { useEditorVersion } from './use-editor-version';

/** Your own items of the status line, by the name the `statusBar` option uses. */
export type StatusItems = Readonly<Record<string, () => ReactNode>>;

const COUNTS = new Set(['words', 'characters', 'readingTime']);
/** From this share of the limit on, the count warns. */
const NEAR = 0.9;

/** The blocks around the cursor; each selects its block. */
function ElementPath() {
  const { editor, t, cx } = useKolom();
  return (
    <span
      role="group"
      aria-label={t('status.path')}
      data-status="path"
      className={cx('kolom-status-path')}
    >
      {elementPath(editor).map((step, i) => (
        <Fragment key={`${step.pos}-${step.type}`}>
          {i ? <span aria-hidden="true">›</span> : null}
          <button
            type="button"
            className={cx('kolom-status-step')}
            onClick={() => editor.chain().focus().setNodeSelection(step.pos).run()}
          >
            {t(step.label)}
          </button>
        </Fragment>
      ))}
    </span>
  );
}

/** The line under the text: where the cursor is, the counts, and whether it is saved. */
export function KolomStatusBar({ items = {} }: { items?: StatusItems }) {
  const { editor, kit, autosave, t, part, cx } = useKolom();
  useEditorVersion(editor);
  const names = kit.statusBar.split(/\s+/).filter(Boolean);
  if (!names.length) return null;
  const words = editor.storage.characterCount.words() as number;
  const characters = editor.storage.characterCount.characters() as number;
  const limit = kit.content.limits.characters;

  const count = (name: string): ReactNode => {
    if (name === 'words') return t('status.words', { count: words });
    if (name === 'characters') {
      if (limit === null) return t('status.characters', { count: characters });
      const state = characters >= limit ? 'full' : characters >= limit * NEAR ? 'near' : undefined;
      return (
        <span data-state={state}>{t('status.charactersOf', { count: characters, limit })}</span>
      );
    }
    return words > 0
      ? t('status.readingTime', {
          count: Math.max(1, Math.ceil(words / kit.content.wordsPerMinute)),
        })
      : null;
  };

  const drawn: ReactNode[] = [];
  let group: { name: string; node: ReactNode }[] = [];
  const closeGroup = () => {
    const shown = group.filter((entry) => entry.node !== null);
    group = [];
    if (!shown.length) return;
    drawn.push(
      // Its own direction: in a right-to-left page "11 words" must not read "words 11".
      <span key={`counts-${drawn.length}`} dir="auto" className={cx('kolom-status-count')}>
        {shown.map((entry, i) => (
          <Fragment key={entry.name}>
            {i ? ' · ' : null}
            <span data-status={entry.name}>{entry.node}</span>
          </Fragment>
        ))}
      </span>,
    );
  };
  for (const name of names) {
    const own = items[name];
    if (!own && COUNTS.has(name)) {
      group.push({ name, node: count(name) });
      continue;
    }
    closeGroup();
    if (own)
      drawn.push(
        <span key={name} data-status={name}>
          {own()}
        </span>,
      );
    else if (name === '|') drawn.push(<span key="spacer" className={cx('kolom-spacer')} />);
    else if (name === 'path') drawn.push(<ElementPath key="path" />);
    else if (name === 'autosave' && autosave.state && autosave.state !== 'idle')
      drawn.push(
        <span
          key="autosave"
          role={autosave.state === 'failed' ? 'alert' : undefined}
          data-status="autosave"
          data-state={autosave.state}
        >
          {t(autosave.state === 'failed' ? 'status.saveFailed' : `status.${autosave.state}`)}
        </span>,
      );
  }
  closeGroup();

  return (
    <div {...part('status-bar')}>
      <span role="status" className={cx('kolom-status-hint')}>
        {isPainting(editor) ? t('status.painting') : ''}
      </span>
      {names.includes('|') ? null : <span className={cx('kolom-spacer')} />}
      {drawn}
    </div>
  );
}
