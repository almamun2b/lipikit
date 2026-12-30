import { ANCHOR_NAME, selectedNode, setAnchor, setFootnote } from '@lipikit/core';
import { useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';
import { afterClose } from '../ui/popover';

/** The words of a footnote, or the name of an anchor: the selected one, or a new one. */
export function NoteDialog({
  kind,
  onClose,
}: {
  kind: 'footnote' | 'anchor';
  onClose: () => void;
}) {
  const { editor, t, cx } = useLipikit();
  const attr = kind === 'footnote' ? 'note' : 'name';
  const [old] = useState(() => selectedNode(editor, kind));
  const [value, setValue] = useState(() => String(old?.attrs[attr] ?? ''));
  const [error, setError] = useState<string>();
  const title = t(`${kind}.${old ? 'change' : 'add'}`);

  const submit = () => {
    const text = value.trim();
    if (!text || (kind === 'anchor' && !ANCHOR_NAME.test(text))) {
      setError(t(kind === 'anchor' ? 'anchor.invalid' : 'link.required'));
      return;
    }
    onClose();
    afterClose(() => {
      if (kind === 'footnote') setFootnote(editor, text);
      else setAnchor(editor, text);
    });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEnter(event) || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    submit();
  };

  return (
    <Dialog title={title} size="sm" onClose={onClose}>
      <div className={cx('lipikit-form')} onKeyDown={onKeyDown} role="presentation">
        <Field
          label={t(kind === 'footnote' ? 'footnote.text' : 'anchor.name')}
          {...(kind === 'anchor' ? { hint: t('anchor.hint') } : {})}
          error={error}
          data-autofocus=""
          spellCheck={kind === 'footnote'}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(undefined);
          }}
        />
        <div className={cx('lipikit-actions')}>
          <span className={cx('lipikit-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button variant="primary" onClick={submit}>
            {title}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
