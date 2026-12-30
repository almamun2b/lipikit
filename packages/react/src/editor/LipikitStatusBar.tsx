import { elementPath, isPainting, textCounts, type StatusEntry } from '@lipikit/core';
import { Fragment, useEffect, useRef, type ReactNode } from 'react';

import { useLipikit } from './context';
import { useEditorVersion } from './use-editor-version';

/** Your own items of the status line, by the name the `statusBar` option uses. */
export type StatusItems = Readonly<Record<string, () => ReactNode>>;

const COUNTS = new Set(['words', 'characters', 'readingTime']);
const NEAR = 0.9;

function ElementPath() {
  const { editor, t, cx } = useLipikit();
  return (
    <span
      role="group"
      aria-label={t('status.path')}
      data-status="path"
      className={cx('lipikit-status-path')}
    >
      {elementPath(editor).map((step, i) => (
        <Fragment key={`${step.pos}-${step.type}`}>
          {i ? <span aria-hidden="true">›</span> : null}
          <button
            type="button"
            className={cx('lipikit-status-step')}
            onClick={() => editor.chain().focus().setNodeSelection(step.pos).run()}
          >
            {t(step.label) === step.label ? step.type : t(step.label)}
          </button>
        </Fragment>
      ))}
    </span>
  );
}

function PluginEntry({ entry }: { entry: StatusEntry }) {
  const { editor, kit, cx } = useLipikit();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(
    () => (ref.current ? entry.mount(ref.current, kit.context(editor)) : undefined),
    [entry, editor, kit],
  );
  return <span ref={ref} data-status={entry.name} className={cx('lipikit-status-entry')} />;
}

/** The line under the text: where the cursor is, the counts, and whether it is saved. */
export function LipikitStatusBar({ items = {} }: { items?: StatusItems }) {
  const { editor, kit, autosave, t, part, cx, focusMode } = useLipikit();
  useEditorVersion(editor);
  const names = kit.statusBar.split(/\s+/).filter(Boolean);
  if (!names.length || focusMode) return null;
  const entries = new Map(kit.statusEntries.map((entry) => [entry.name, entry]));
  const { words, characters } = textCounts(editor);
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
      <span key={`counts-${drawn.length}`} dir="auto" className={cx('lipikit-status-count')}>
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
    else if (entries.has(name)) drawn.push(<PluginEntry key={name} entry={entries.get(name)!} />);
    else if (name === '|') drawn.push(<span key="spacer" className={cx('lipikit-spacer')} />);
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
          {autosave.state === 'failed' ? (
            <button
              type="button"
              className={cx('lipikit-status-step', 'lipikit-status-retry')}
              onClick={autosave.retry}
            >
              {t('status.retry')}
            </button>
          ) : null}
        </span>,
      );
  }
  closeGroup();

  return (
    <div {...part('status-bar')}>
      <span role="status" className={cx('lipikit-status-hint')}>
        {isPainting(editor) ? t('status.painting') : ''}
      </span>
      {names.includes('|') ? null : <span className={cx('lipikit-spacer')} />}
      {drawn}
    </div>
  );
}
