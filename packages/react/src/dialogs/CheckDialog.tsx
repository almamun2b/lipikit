import { checkA11y } from '@kolom-editor/core';
import type { Editor } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { useState } from 'react';

import { useKolom } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { afterClose } from '../ui/popover';

/** Selects the block or puts the cursor in the words, and scrolls to it. */
function goTo(editor: Editor, pos: number) {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  const selection =
    node && !node.isText && node.isAtom
      ? NodeSelection.create(state.doc, pos)
      : TextSelection.near(state.doc.resolve(node?.isText ? pos : pos + 1));
  view.dispatch(state.tr.setSelection(selection));
  view.focus();
  const { node: at } = view.domAtPos(selection.from);
  (at instanceof Element ? at : at.parentElement)?.scrollIntoView({ block: 'center' });
}

/** What would keep someone from reading the text, each with the way to it. */
export function CheckDialog({ onClose }: { onClose: () => void }) {
  const { editor, t, cx, backgrounds } = useKolom();
  const [issues] = useState(() => checkA11y(editor.state.doc, { backgrounds }));
  return (
    <Dialog
      title={t('tool.check')}
      description={issues.length ? t('check.summary', { count: issues.length }) : t('check.covers')}
      size="md"
      onClose={onClose}
    >
      {issues.length ? (
        <ul className={cx('kolom-issues')}>
          {issues.map((issue) => {
            const params = issue.params?.themes
              ? {
                  themes: String(issue.params.themes)
                    .split(', ')
                    .map((theme) => t(`theme.${theme}`))
                    .join(', '),
                }
              : issue.params;
            const title = t(`a11y.${issue.rule}.title`);
            return (
              <li key={`${issue.pos}-${issue.rule}`} className={cx('kolom-issue')}>
                <div className={cx('kolom-issue-text')}>
                  <p className={cx('kolom-issue-title')}>{title}</p>
                  {issue.about ? <p className={cx('kolom-hint')}>“{issue.about}”</p> : null}
                  <p className={cx('kolom-hint')}>{t(`a11y.${issue.rule}.help`, params)}</p>
                </div>
                <Button
                  variant="outline"
                  aria-label={t('check.goToNamed', { title })}
                  onClick={() => {
                    onClose();
                    afterClose(() => {
                      goTo(editor, issue.pos);
                    });
                  }}
                >
                  {t('check.goTo')}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={cx('kolom-success')}>{t('check.nothing')}</p>
      )}
    </Dialog>
  );
}
