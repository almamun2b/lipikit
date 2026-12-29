import { useEffect, useId, useRef, type ReactNode } from 'react';

import { useKolom } from '../editor/context';

import { Button } from './button';

export interface DialogProps {
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClose: () => void;
  children: ReactNode;
}

/** A modal window on the browser's own `<dialog>`: it keeps the focus and closes on Escape. */
export function DefaultDialog({ title, description, size = 'md', onClose, children }: DialogProps) {
  const { part, cx, t } = useKolom();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Some environments (old browsers, test DOMs) have no modal dialogs.
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
    };
  }, []);
  return (
    // The backdrop is a way for the mouse; Escape and the close button do it from the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      {...part('dialog', `kolom-dialog-${size}`)}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        // The editor's own keys must not hear it.
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className={cx('kolom-dialog-panel')}>
        <div className={cx('kolom-dialog-header')}>
          <h2 id={`${id}-title`} className={cx('kolom-dialog-title')}>
            {title}
          </h2>
          <Button icon="close" label={t('dialog.close')} onClick={onClose} />
        </div>
        {description ? (
          <p id={`${id}-description`} className={cx('kolom-hint')}>
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </dialog>
  );
}

export function Dialog(props: DialogProps) {
  const { components } = useKolom();
  const Component = components.Dialog ?? DefaultDialog;
  return <Component {...props} />;
}
