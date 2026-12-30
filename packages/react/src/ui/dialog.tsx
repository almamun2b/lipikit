import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { useLipikit } from '../editor/context';

import { Button } from './button';

export interface DialogProps {
  title: string;
  description?: string | undefined;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * What was changed in the window would be lost: Escape and the close button ask first, and a
   * press beside the window does nothing.
   */
  dirty?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A modal window on the browser's own `<dialog>`: it keeps the focus and closes on Escape. */
export function DefaultDialog({
  title,
  description,
  size = 'md',
  dirty = false,
  onClose,
  children,
}: DialogProps) {
  const { part, cx, t } = useLipikit();
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBeside = useRef(false);
  const [asking, setAsking] = useState(false);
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
  useEffect(() => {
    if (asking) ref.current?.querySelector<HTMLElement>('[data-keep]')?.focus();
  }, [asking]);
  const leave = () => {
    if (dirty) setAsking(true);
    else onClose();
  };
  return (
    // The backdrop is a way for the mouse; Escape and the close button do it from the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      {...part('dialog', `lipikit-dialog-${size}`)}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onKeyDown={(event) => {
        // The editor's own keys must not hear it.
        event.stopPropagation();
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          leave();
        }
      }}
      onPointerDown={(event) => {
        pressedBeside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        // Words selected by dragging out of the window end in a click beside it.
        if (event.target === ref.current && pressedBeside.current && !dirty) onClose();
      }}
    >
      <div className={cx('lipikit-dialog-panel')}>
        <div className={cx('lipikit-dialog-header')}>
          <h2 id={`${id}-title`} className={cx('lipikit-dialog-title')}>
            {title}
          </h2>
          <Button icon="close" label={t('dialog.close')} onClick={leave} />
        </div>
        {description ? (
          <p id={`${id}-description`} className={cx('lipikit-hint')}>
            {description}
          </p>
        ) : null}
        {children}
        {asking && dirty ? (
          <div role="alertdialog" aria-labelledby={`${id}-ask`} className={cx('lipikit-ask')}>
            <p id={`${id}-ask`}>{t('dialog.unsaved')}</p>
            <span className={cx('lipikit-spacer')} />
            <Button
              variant="outline"
              data-keep=""
              onClick={() => {
                setAsking(false);
                ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
              }}
            >
              {t('dialog.keep')}
            </Button>
            <Button variant="danger" onClick={onClose}>
              {t('dialog.discard')}
            </Button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

export function Dialog(props: DialogProps) {
  const { components } = useLipikit();
  const Component = components.Dialog ?? DefaultDialog;
  return <Component {...props} />;
}
