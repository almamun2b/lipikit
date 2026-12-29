import { ariaKeys, keysLabel } from '@kolom-editor/core';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import { useKolom } from '../editor/context';
import { Icon } from '../icons';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Name of the icon drawn before the children. */
  icon?: string;
  /** The accessible name and the tooltip, for a button without words. */
  label?: string;
  active?: boolean | undefined;
  /** "Mod+B"; shown in the tooltip. */
  shortcut?: string | undefined;
  /** A line of this colour under the icon. */
  color?: string | undefined;
  variant?: 'plain' | 'outline' | 'primary' | 'danger';
  children?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function DefaultButton({
  icon,
  label,
  active,
  shortcut,
  color,
  variant = 'plain',
  className,
  children,
  title,
  ...props
}: ButtonProps) {
  const { part, cx } = useKolom();
  const hint = label && shortcut ? `${label} (${keysLabel(shortcut)})` : label;
  return (
    <button
      type="button"
      {...part('button', variant !== 'plain' && `kolom-button-${variant}`, className)}
      {...(label ? { 'aria-label': label } : {})}
      {...((title ?? hint) ? { title: title ?? hint } : {})}
      {...(shortcut ? { 'aria-keyshortcuts': ariaKeys(shortcut) } : {})}
      {...(active === undefined ? {} : { 'aria-pressed': active, 'data-active': active })}
      {...props}
    >
      {icon ? <Icon name={icon} /> : null}
      {color ? (
        <span
          aria-hidden="true"
          className={cx('kolom-button-color')}
          style={{ background: color }}
        />
      ) : null}
      {children}
    </button>
  );
}

/** The button of the editor, or the one given in `components`. */
export function Button(props: ButtonProps) {
  const { components } = useKolom();
  const Component = components.Button ?? DefaultButton;
  return <Component {...props} />;
}
