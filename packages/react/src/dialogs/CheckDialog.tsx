import { checkA11y, placesIn } from '@lipikit/core';
import type { Editor } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { useEffect, useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { afterClose } from '../ui/popover';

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

export function CheckDialog({ onClose }: { onClose: () => void }) {
  const { editor, t, cx, readBackgrounds } = useLipikit();
  const [issues] = useState(() => checkA11y(editor.state.doc, { backgrounds: readBackgrounds() }));
  const [places] = useState(() =>
    placesIn(
      editor,
      issues.map((issue) => issue.pos),
    ),
  );
  useEffect(() => places.follow(), [places]);
  return (
    <Dialog
      title={t('tool.check')}
      description={issues.length ? t('check.summary', { count: issues.length }) : t('check.covers')}
      size="md"
      onClose={onClose}
    >
      {issues.length ? (
        <ul className={cx('lipikit-issues')}>
          {issues.map((issue, index) => {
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
              <li key={`${issue.pos}-${issue.rule}`} className={cx('lipikit-issue')}>
                <div className={cx('lipikit-issue-text')}>
                  <p className={cx('lipikit-issue-title')}>{title}</p>
                  {issue.about ? <p className={cx('lipikit-hint')}>“{issue.about}”</p> : null}
                  <p className={cx('lipikit-hint')}>{t(`a11y.${issue.rule}.help`, params)}</p>
                </div>
                <Button
                  variant="outline"
                  aria-label={t('check.goToNamed', { title })}
                  onClick={() => {
                    onClose();
                    afterClose(() => {
                      goTo(editor, places.now()[index] ?? issue.pos);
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
        <p className={cx('lipikit-success')}>{t('check.nothing')}</p>
      )}
    </Dialog>
  );
}
