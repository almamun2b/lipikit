import { applyLink, linkAtCursor, placesIn, removeLink, toHref } from '@lipikit/core';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';
import { afterClose } from '../ui/popover';

export function LinkDialog({ onClose }: { onClose: () => void }) {
  const { editor, kit, t, cx } = useLipikit();
  const address = useRef<HTMLInputElement>(null);
  const [start] = useState(() => linkAtCursor(editor));
  const [places] = useState(() => placesIn(editor, [start.from, start.to]));
  useEffect(() => places.follow(), [places]);
  const [values, setValues] = useState(start);
  const [error, setError] = useState<string>();
  const isNew = !start.href;
  const set = (name: 'href' | 'text' | 'title') => (event: { target: { value: string } }) => {
    setValues((now) => ({ ...now, [name]: event.target.value }));
    setError(undefined);
  };
  const finish = (work: () => void) => {
    onClose();
    afterClose(work);
  };
  const safe = toHref(kit.content, values.href.trim());
  const submit = () => {
    if (!safe) {
      setError(t(values.href.trim() ? 'link.invalid' : 'link.required'));
      address.current?.focus();
      return;
    }
    finish(() => {
      const [from = start.from, to = start.to] = places.now();
      applyLink(editor, { ...values, href: safe }, { ...start, from, to });
    });
  };
  // Not a <form>: one may be around the editor, and Enter must not send it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEnter(event) || !(event.target instanceof HTMLInputElement)) return;
    if (event.target.type === 'radio') return;
    event.preventDefault();
    submit();
  };

  return (
    <Dialog title={t(isNew ? 'link.add' : 'link.change')} size="sm" onClose={onClose}>
      <div className={cx('lipikit-form')} onKeyDown={onKeyDown} role="presentation">
        <Field
          ref={address}
          label={t('link.address')}
          hint={t('link.addressHint')}
          error={error}
          data-autofocus=""
          inputMode="url"
          spellCheck={false}
          placeholder="https://example.com"
          value={values.href}
          onChange={set('href')}
        />
        {start.fixedText ? null : (
          <Field
            label={t('link.text')}
            placeholder={t('link.textPlaceholder')}
            value={values.text}
            onChange={set('text')}
          />
        )}
        <Field
          label={t('link.title')}
          hint={t('link.titleHint')}
          value={values.title}
          onChange={set('title')}
        />
        <fieldset className={cx('lipikit-choices')}>
          <legend className={cx('lipikit-label')}>{t('link.openIn')}</legend>
          {[false, true].map((newWindow) => (
            <label key={String(newWindow)} className={cx('lipikit-choice')}>
              <input
                type="radio"
                name="lipikit-link-window"
                checked={values.newWindow === newWindow}
                onChange={() => {
                  setValues((now) => ({ ...now, newWindow }));
                }}
              />
              {t(newWindow ? 'link.new' : 'link.same')}
            </label>
          ))}
        </fieldset>
        <div className={cx('lipikit-actions')}>
          {isNew ? null : (
            <>
              <Button
                variant="danger"
                onClick={() => {
                  finish(() => {
                    removeLink(editor);
                  });
                }}
              >
                {t('link.remove')}
              </Button>
              {safe ? (
                <a
                  className={cx('lipikit-link')}
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('link.open')}
                </a>
              ) : null}
            </>
          )}
          <span className={cx('lipikit-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button variant="primary" onClick={submit}>
            {t(isNew ? 'link.insert' : 'dialog.save')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
