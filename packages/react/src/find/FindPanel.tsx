import { closeFind, find, foundIn, replaceMatches, stepMatch, type FindQuery } from '@lipikit/core';
import { useEffect, useRef, useState } from 'react';

import { useLipikit } from '../editor/context';
import { useEditorVersion } from '../editor/use-editor-version';
import { Button } from '../ui/button';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';

/** The search line under the toolbar. The matches are coloured in the text as you type. */
export function LipikitFindPanel() {
  const { finding } = useLipikit();
  return finding ? <Panel /> : null;
}

function Panel() {
  const { editor, t, part, cx, toggleFind } = useLipikit();
  useEditorVersion(editor);
  const ref = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<FindQuery>(() => {
    const { doc, selection } = editor.state;
    const { $from, $to, from, to } = selection;
    return {
      text: $from.sameParent($to) ? doc.textBetween(from, to) : '',
      matchCase: false,
      wholeWord: false,
    };
  });
  const [replacement, setReplacement] = useState('');
  const [done, setDone] = useState('');
  const found = foundIn(editor.state);
  const total = found.matches.length;

  useEffect(() => {
    find(editor, query);
  }, [editor, query]);
  useEffect(() => {
    // Without a selection, so its menu doesn't lie over this panel.
    editor.commands.setTextSelection(editor.state.selection.from);
    ref.current?.focus();
    ref.current?.select();
  }, [editor]);

  const change = (next: Partial<FindQuery>) => {
    setDone('');
    setQuery((now) => ({ ...now, ...next }));
  };
  const close = () => {
    closeFind(editor);
    toggleFind();
  };
  const replace = (all: boolean) => {
    const count = replaceMatches(editor, replacement, all);
    setDone(all ? t('find.replaced', { count }) : '');
    // The buttons go off when nothing is left, and would drop the focus.
    if (all) ref.current?.focus();
  };
  const status =
    done ||
    (!query.text
      ? ''
      : total
        ? t('find.status', { current: found.current + 1, total })
        : t('find.none'));

  return (
    <div
      role="search"
      aria-label={t('find.region')}
      {...part('find-panel')}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        // The panel may lie inside a form, which Enter would send.
        if (!isEnter(event) || !(event.target instanceof HTMLInputElement)) return;
        event.preventDefault();
        if (event.target === ref.current) stepMatch(editor, event.shiftKey ? -1 : 1);
        else replace(false);
      }}
    >
      <div className={cx('lipikit-find-row')}>
        <Field
          ref={ref}
          label={t('find.find')}
          hideLabel
          placeholder={t('find.find')}
          spellCheck={false}
          value={query.text}
          onChange={(event) => {
            change({ text: event.target.value });
          }}
        />
        <span role="status" className={cx('lipikit-find-status')}>
          {status}
        </span>
        <Button
          icon="chevron-up"
          label={t('find.previous')}
          disabled={!total}
          onClick={() => {
            stepMatch(editor, -1);
          }}
        />
        <Button
          icon="chevron-down"
          label={t('find.next')}
          disabled={!total}
          onClick={() => {
            stepMatch(editor, 1);
          }}
        />
        <Button
          icon="case-sensitive"
          label={t('find.matchCase')}
          active={query.matchCase}
          onClick={() => {
            change({ matchCase: !query.matchCase });
          }}
        />
        <Button
          icon="whole-word"
          label={t('find.wholeWord')}
          active={query.wholeWord}
          onClick={() => {
            change({ wholeWord: !query.wholeWord });
          }}
        />
      </div>
      <div className={cx('lipikit-find-row')}>
        {editor.isEditable ? (
          <>
            <Field
              label={t('find.replaceWith')}
              hideLabel
              placeholder={t('find.replaceWith')}
              value={replacement}
              onChange={(event) => {
                setReplacement(event.target.value);
              }}
            />
            <Button
              variant="outline"
              disabled={!total}
              onClick={() => {
                replace(false);
              }}
            >
              {t('find.replace')}
            </Button>
            <Button
              variant="outline"
              disabled={!total}
              onClick={() => {
                replace(true);
              }}
            >
              {t('find.all')}
            </Button>
          </>
        ) : (
          <span className={cx('lipikit-spacer')} />
        )}
        <Button icon="close" label={t('find.close')} onClick={close} />
      </div>
    </div>
  );
}
