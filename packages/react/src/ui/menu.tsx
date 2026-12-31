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
import { keysLabel } from '@lipikit/core';
import {
  cloneElement,
  createContext,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';

import { horizontalKeys } from './direction';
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
  /** Give both to open and close it yourself, as a menubar does. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A point of the window to open at, in place of beside the trigger. */
  at?: { x: number; y: number } | null;
  /** Left or right pressed inside the menu: -1 or 1, mirrored in right-to-left text. */
  onSideArrow?: (step: -1 | 1) => void;
  /** The element the menu is placed against, when that is not the trigger. */
  anchor?: Element | null;
}

/** A list of actions behind a button, with the keys of the WAI-ARIA menu pattern. */
export function Menu({
  trigger,
  children,
  label,
  placement = 'bottom-start',
  className,
  open: controlled,
  onOpenChange,
  onSideArrow,
  at,
  anchor,
}: MenuProps) {
  const { part, rootElement } = useLipikit();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = useCallback(
    (next: boolean) => {
      setOwn(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const { refs, floatingStyles, context } = usePlacement(open, setOpen, placement);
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
  useLayoutEffect(() => {
    if (!open) return;
    if (at)
      refs.setPositionReference({
        getBoundingClientRect: () => new DOMRect(at.x, at.y, 0, 0),
      });
    else if (anchor) refs.setPositionReference(anchor);
  }, [open, at, anchor, refs]);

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
    const { back, onward } = horizontalKeys(event.target as Element);
    if (onSideArrow && (event.key === back || event.key === onward)) {
      event.preventDefault();
      event.stopPropagation();
      onSideArrow(event.key === onward ? 1 : -1);
      return;
    }
    if (onSideArrow && event.key === 'Tab') {
      event.preventDefault();
      setOpen(false);
      return;
    }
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
      {/* A menubar may hold only menu names, so no tab stops are added beside this one. */}
      {open ? (
        <FloatingPortal root={rootElement} preserveTabOrder={!onSideArrow}>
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
  /** A swatch of this colour. */
  color?: string | undefined;
  shortcut?: string | undefined;
  /** On or off. Leave it out for a row that only does something. */
  active?: boolean | undefined;
  /** One of several, of which one is on. */
  choice?: boolean;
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
  color,
  shortcut,
  active,
  choice = false,
  disabled,
  title,
  expanded,
  inset,
  onSelect,
}: MenuItemProps) {
  const { part, cx } = useLipikit();
  const { close } = useContext(MenuContext);
  const unfolds = expanded !== undefined;
  return (
    <button
      type="button"
      {...(active === undefined || unfolds
        ? { role: 'menuitem' }
        : { role: choice ? 'menuitemradio' : 'menuitemcheckbox', 'aria-checked': active })}
      tabIndex={-1}
      {...part('menu-item', inset && 'lipikit-menu-item-inset')}
      disabled={disabled}
      title={title}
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
      {color ? (
        <span
          aria-hidden="true"
          className={cx('lipikit-menu-swatch')}
          style={{ background: color }}
        />
      ) : null}
      {sample ? (
        <span
          aria-hidden="true"
          className={cx('lipikit-menu-sample', wideSample && 'lipikit-menu-sample-wide')}
        >
          {sample}
        </span>
      ) : null}
      <span className={cx('lipikit-menu-text')}>{children}</span>
      {shortcut ? (
        <kbd aria-hidden="true" className={cx('lipikit-kbd')}>
          {keysLabel(shortcut)}
        </kbd>
      ) : null}
      {active && !unfolds ? <Icon name="check-mark" className="lipikit-menu-check" /> : null}
      {unfolds ? <Icon name="chevron-down" className="lipikit-menu-chevron" /> : null}
    </button>
  );
}

export function MenuSeparator() {
  const { cx } = useLipikit();
  return <div role="separator" className={cx('lipikit-menu-separator')} />;
}

export function MenuHeading({ children }: { children: ReactNode }) {
  const { cx } = useLipikit();
  return (
    <div role="presentation" className={cx('lipikit-menu-heading')}>
      {children}
    </div>
  );
}

/** Rows that belong together, such as the choices of one tool. */
export function MenuGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      {children}
    </div>
  );
}
