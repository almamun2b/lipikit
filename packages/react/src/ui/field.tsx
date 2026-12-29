import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

import { useLipikit } from '../editor/context';

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** The label is for screen readers only. */
  hideLabel?: boolean;
  hint?: string | undefined;
  error?: string | undefined;
  /** Short text before the value, such as "W". */
  before?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** A labelled text field with its hint and error joined to it for screen readers. */
export function Field({ label, hideLabel, hint, error, before, className, ...props }: FieldProps) {
  const { cx } = useLipikit();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={cx('lipikit-field', className)}>
      <label htmlFor={id} className={hideLabel ? 'lipikit-sr-only' : cx('lipikit-label')}>
        {label}
      </label>
      <span className={cx('lipikit-input-box')}>
        {before ? (
          <span aria-hidden="true" className={cx('lipikit-input-before')}>
            {before}
          </span>
        ) : null}
        <input
          id={id}
          type="text"
          autoComplete="off"
          className={cx('lipikit-input')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...props}
        />
      </span>
      {hint ? (
        <p id={`${id}-hint`} className={cx('lipikit-hint')}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className={cx('lipikit-error')}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
