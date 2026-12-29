import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

import { useKolom } from '../editor/context';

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
  const { cx } = useKolom();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={cx('kolom-field', className)}>
      <label htmlFor={id} className={hideLabel ? 'kolom-sr-only' : cx('kolom-label')}>
        {label}
      </label>
      <span className={cx('kolom-input-box')}>
        {before ? (
          <span aria-hidden="true" className={cx('kolom-input-before')}>
            {before}
          </span>
        ) : null}
        <input
          id={id}
          type="text"
          autoComplete="off"
          className={cx('kolom-input')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...props}
        />
      </span>
      {hint ? (
        <p id={`${id}-hint`} className={cx('kolom-hint')}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className={cx('kolom-error')}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
