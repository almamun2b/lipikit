import { asEditorHtml, type FormField, type FormRequest } from '@lipikit/core';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';
import { afterClose } from '../ui/popover';

/** The window a tool or plugin asks for with `ui.openDialog('form', request)`. */
export function FormDialog({ request, onClose }: { request: FormRequest; onClose: () => void }) {
  const { t, cx } = useLipikit();
  const [start] = useState(() =>
    Object.fromEntries(request.fields.map(({ name, value }) => [name, value ?? ''])),
  );
  const [values, setValues] = useState(start);
  const [error, setError] = useState<string>();
  const [filling, setFilling] = useState(Boolean(request.fill));
  const work = useRef<AbortController | null>(null);
  const over = useRef(false);
  const sent = useRef(false);

  const fill = useCallback(() => {
    if (!request.fill) return;
    work.current?.abort();
    const abort = new AbortController();
    work.current = abort;
    setFilling(true);
    setError(undefined);
    request
      .fill((next) => {
        if (!abort.signal.aborted) setValues((now) => ({ ...now, ...next }));
      }, abort.signal)
      .catch((reason: unknown) => {
        if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : '');
      })
      .finally(() => {
        if (work.current === abort) setFilling(false);
      });
  }, [request]);

  useEffect(() => {
    over.current = false;
    // A moment later, so a window React draws twice while developing asks once.
    const begin = setTimeout(fill);
    return () => {
      clearTimeout(begin);
      over.current = true;
      setTimeout(() => {
        if (!over.current) return;
        work.current?.abort();
        if (!sent.current) request.onCancel?.();
      });
    };
  }, [fill, request]);

  const submit = () => {
    if (filling) return;
    const wrong = request.validate?.(values);
    if (wrong) {
      setError(t(wrong));
      return;
    }
    sent.current = true;
    onClose();
    afterClose(() => request.onSubmit(values));
  };
  // Enter sends a single line; in a longer field it starts a line, and Ctrl or ⌘ sends.
  const onKeyDown = (event: KeyboardEvent) => {
    const { target } = event;
    const sends =
      target instanceof HTMLInputElement ||
      (target instanceof HTMLTextAreaElement && (event.ctrlKey || event.metaKey));
    if (!isEnter(event) || !sends) return;
    event.preventDefault();
    submit();
  };

  return (
    <Dialog
      title={t(request.title)}
      dirty={filling || request.fields.some(({ name }) => values[name] !== start[name])}
      onClose={onClose}
    >
      <div className={cx('lipikit-form')} onKeyDown={onKeyDown} role="presentation">
        {request.fields.map((field, index) => (
          <Input
            key={field.name}
            field={field}
            first={index === 0}
            value={values[field.name] ?? ''}
            invalid={Boolean(error)}
            readOnly={filling}
            onChange={(value) => {
              setValues((now) => ({ ...now, [field.name]: value }));
              setError(undefined);
            }}
          />
        ))}
        {request.fill ? (
          <p role="status" className={cx('lipikit-hint')}>
            {filling && request.fillLabel ? t(request.fillLabel) : ''}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className={cx('lipikit-error')}>
            {error}
          </p>
        ) : null}
        <div className={cx('lipikit-actions')}>
          {request.fill ? (
            <Button
              variant="outline"
              onClick={() => {
                if (!filling) return fill();
                work.current?.abort();
                setFilling(false);
              }}
            >
              {t(filling ? 'dialog.stop' : 'dialog.again')}
            </Button>
          ) : null}
          <span className={cx('lipikit-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button variant="primary" disabled={filling} onClick={submit}>
            {t(request.submitLabel)}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function Input({
  field: { label, hint, multiline, code, html },
  first,
  value,
  invalid,
  readOnly,
  onChange,
}: {
  field: FormField;
  first: boolean;
  value: string;
  invalid: boolean;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  const { editor, t, cx } = useLipikit();
  const id = useId();
  const box = useRef<HTMLElement>(null);
  const focus = first ? { 'data-autofocus': '' } : {};
  // What is being written stays in sight.
  useEffect(() => {
    if (readOnly && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [readOnly, value]);

  if (!multiline && !html)
    return (
      <Field
        label={t(label)}
        {...(hint ? { hint: t(hint) } : {})}
        {...focus}
        readOnly={readOnly}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    );
  return (
    <div className={cx('lipikit-field')}>
      {html ? (
        <>
          <p id={id} className={cx('lipikit-label')}>
            {t(label)}
          </p>
          <div
            ref={box as RefObject<HTMLDivElement>}
            role="region"
            aria-labelledby={id}
            // The answer may be longer than the window, so the keyboard must reach it to scroll.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className={cx('lipikit-form-html', 'lipikit-content')}
            dir="auto"
            {...focus}
            // Written again by the editor's own rules, which know no scripts or handlers.
            dangerouslySetInnerHTML={{ __html: asEditorHtml(editor, value) }}
          />
        </>
      ) : (
        <>
          <label className={cx('lipikit-label')} htmlFor={id}>
            {t(label)}
          </label>
          <textarea
            ref={box as RefObject<HTMLTextAreaElement>}
            id={id}
            className={cx(code ? 'lipikit-source' : 'lipikit-textarea')}
            rows={6}
            spellCheck={!code}
            dir="auto"
            readOnly={readOnly}
            {...focus}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={hint ? `${id}-hint` : undefined}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        </>
      )}
      {hint ? (
        <p id={`${id}-hint`} className={cx('lipikit-hint')}>
          {t(hint)}
        </p>
      ) : null}
    </div>
  );
}
