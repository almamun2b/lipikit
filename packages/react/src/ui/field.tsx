import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

import { useLipikit } from '../editor/context';

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** The label is for screen readers only. */
  hideLabel?: boolean;
  hint?: string | undefined;
  error?: string | undefined;
  /** Stands at the other end of the label's line. */
  beside?: ReactNode;
  /** Short text before the value, such as "W". */
  before?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** A labelled text field with its hint and error joined to it for screen readers. */
export function Field({
  label,
  hideLabel,
  hint,
  error,
  before,
  beside,
  className,
  ...props
}: FieldProps) {
  const { cx } = useLipikit();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={cx('lipikit-field', className)}>
      <div className={beside ? cx('lipikit-row', 'lipikit-row-between') : undefined}>
        <label htmlFor={id} className={hideLabel ? 'lipikit-sr-only' : cx('lipikit-label')}>
          {label}
        </label>
        {beside}
      </div>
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

/** A box to tick with its words beside it. */
export function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  const { cx } = useLipikit();
  return (
    <label className={cx('lipikit-choice')}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      {children}
    </label>
  );
}
