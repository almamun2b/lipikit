import {
  FloatingFocusManager,
  FloatingPortal,
  useClick,
  useDismiss,
  useInteractions,
  useListNavigation,
  useMergeRefs,
  useRole,
  type Placement,
} from '@floating-ui/react';
import { keysLabel } from '@kolom-editor/core';
import {
  cloneElement,
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { useKolom } from '../editor/context';
import { Icon } from '../icons';

import { afterClose, usePlacement } from './popover';

interface MenuContextValue {
  close: () => void;
}

const MenuContext = createContext<MenuContextValue>({ close: () => undefined });

const itemsOf = (menu: HTMLElement | null) => [
  ...(menu?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])') ?? []),
];

type TriggerProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

export interface MenuProps {
  trigger: ReactElement<TriggerProps>;
  children: ReactNode;
  label: string;
  placement?: Placement;
  className?: string;
}

/** A list of actions behind a button, with the keys of the WAI-ARIA menu pattern. */
export function Menu({
  trigger,
  children,
  label,
  placement = 'bottom-start',
  className,
}: MenuProps) {
  const { part, rootElement } = useKolom();
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = usePlacement(open, setOpen, placement);
  // The trigger may have a ref of its own.
  const reference = useMergeRefs([refs.setReference, trigger.props.ref]);
  const listRef = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: 'menu' }),
    useListNavigation(context, { listRef, activeIndex, onNavigate: setActiveIndex, loop: true }),
  ]);
  const menu = useRef<HTMLDivElement | null>(null);

  // Rows can appear and go (a row that unfolds), so the list is read again after every draw.
  useEffect(() => {
    listRef.current = itemsOf(menu.current);
  });
  useEffect(() => {
    if (!open) {
      setActiveIndex(null);
      return;
    }
    const frame = requestAnimationFrame(() => {
      itemsOf(menu.current)[0]?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open]);

  const floating = useCallback(
    (element: HTMLDivElement | null) => {
      menu.current = element;
      refs.setFloating(element);
    },
    [refs],
  );

  const onKeyDown = (event: KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = itemsOf(menu.current);
    const index = items.indexOf(event.target as HTMLElement);
    const next = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: items.length - 1,
    }[event.key as 'ArrowDown'];
    event.preventDefault();
    event.stopPropagation();
    items[(next + items.length) % items.length]?.focus();
  };

  return (
    <>
      {cloneElement(trigger, getReferenceProps({ ...trigger.props, ref: reference }))}
      {open ? (
        <FloatingPortal root={rootElement}>
          <FloatingFocusManager context={context} modal={false} initialFocus={-1}>
            <div
              ref={floating}
              {...part('menu', className)}
              style={floatingStyles}
              aria-label={label}
              {...getFloatingProps({ onKeyDownCapture: onKeyDown })}
            >
              <MenuContext.Provider
                value={{
                  close: () => {
                    setOpen(false);
                  },
                }}
              >
                {children}
              </MenuContext.Provider>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      ) : null}
    </>
  );
}

export interface MenuItemProps {
  children: ReactNode;
  icon?: string | undefined;
  /** Drawn before the name: "i, ii, iii". */
  sample?: string | undefined;
  wideSample?: boolean;
  shortcut?: string | undefined;
  active?: boolean | undefined;
  disabled?: boolean | undefined;
  title?: string | undefined;
  /** Set for a row that shows more rows under it. */
  expanded?: boolean;
  inset?: boolean;
  onSelect: () => void;
}

export function MenuItem({
  children,
  icon,
  sample,
  wideSample,
  shortcut,
  active,
  disabled,
  title,
  expanded,
  inset,
  onSelect,
}: MenuItemProps) {
  const { part, cx } = useKolom();
  const { close } = useContext(MenuContext);
  const unfolds = expanded !== undefined;
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      {...part('menu-item', inset && 'kolom-menu-item-inset')}
      disabled={disabled}
      title={title}
      aria-current={active ? 'true' : undefined}
      data-active={active || undefined}
      {...(unfolds ? { 'aria-expanded': expanded } : {})}
      onClick={() => {
        if (unfolds) {
          onSelect();
          return;
        }
        close();
        afterClose(onSelect);
      }}
    >
      {icon ? <Icon name={icon} /> : null}
      {sample ? (
        <span
          aria-hidden="true"
          className={cx('kolom-menu-sample', wideSample && 'kolom-menu-sample-wide')}
        >
          {sample}
        </span>
      ) : null}
      <span className={cx('kolom-menu-text')}>{children}</span>
      {shortcut ? (
        <kbd aria-hidden="true" className={cx('kolom-kbd')}>
          {keysLabel(shortcut)}
        </kbd>
      ) : null}
      {active && !unfolds ? <Icon name="check-mark" className="kolom-menu-check" /> : null}
      {unfolds ? <Icon name="chevron-down" className="kolom-menu-chevron" /> : null}
    </button>
  );
}

export function MenuHeading({ children }: { children: ReactNode }) {
  const { cx } = useKolom();
  return (
    <div role="presentation" className={cx('kolom-menu-heading')}>
      {children}
    </div>
  );
}
