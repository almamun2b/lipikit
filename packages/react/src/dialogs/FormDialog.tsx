import type { FormRequest } from '@lipikit/core';
import { useId, useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field } from '../ui/field';
import { afterClose } from '../ui/popover';

/** The window a tool or plugin asks for with `ui.openDialog('form', request)`. */
export function FormDialog({ request, onClose }: { request: FormRequest; onClose: () => void }) {
  const { t, cx } = useLipikit();
  const id = useId();
  const [values, setValues] = useState(() =>
    Object.fromEntries(request.fields.map(({ name, value }) => [name, value ?? ''])),
  );
  const [error, setError] = useState<string>();

  const submit = () => {
    const wrong = request.validate?.(values);
    if (wrong) {
      setError(t(wrong));
      return;
    }
    onClose();
    afterClose(() => request.onSubmit(values));
  };
  // Enter sends a single line; in a longer field it starts a line, and Ctrl or ⌘ sends.
  const onKeyDown = (event: KeyboardEvent) => {
    const { target } = event;
    const sends =
      target instanceof HTMLInputElement ||
      (target instanceof HTMLTextAreaElement && (event.ctrlKey || event.metaKey));
    if (event.key !== 'Enter' || !sends) return;
    event.preventDefault();
    submit();
  };
  const change = (name: string, value: string) => {
    setValues((now) => ({ ...now, [name]: value }));
    setError(undefined);
  };

  return (
    <Dialog title={t(request.title)} onClose={onClose}>
      <div className={cx('lipikit-form')} onKeyDown={onKeyDown} role="presentation">
        {request.fields.map(({ name, label, multiline, hint }, index) =>
          multiline ? (
            <div className={cx('lipikit-field')} key={name}>
              <label className={cx('lipikit-label')} htmlFor={`${id}-${name}`}>
                {t(label)}
              </label>
              <textarea
                id={`${id}-${name}`}
                className={cx('lipikit-source')}
                rows={8}
                spellCheck={false}
                dir="auto"
                {...(index === 0 ? { 'data-autofocus': '' } : {})}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint ? `${id}-${name}-hint` : undefined}
                value={values[name]}
                onChange={(event) => change(name, event.target.value)}
              />
              {hint ? (
                <p id={`${id}-${name}-hint`} className={cx('lipikit-hint')}>
                  {t(hint)}
                </p>
              ) : null}
            </div>
          ) : (
            <Field
              key={name}
              label={t(label)}
              {...(hint ? { hint: t(hint) } : {})}
              {...(index === 0 ? { 'data-autofocus': '' } : {})}
              value={values[name]}
              onChange={(event) => change(name, event.target.value)}
            />
          ),
        )}
        {error ? (
          <p role="alert" className={cx('lipikit-error')}>
            {error}
          </p>
        ) : null}
        <div className={cx('lipikit-actions')}>
          <span className={cx('lipikit-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button variant="primary" onClick={submit}>
            {t(request.submitLabel)}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
