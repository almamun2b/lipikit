import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useMergeRefs,
  useRole,
  type Placement,
  type UseFloatingReturn,
} from '@floating-ui/react';
import {
  cloneElement,
  useCallback,
  useLayoutEffect,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { useLipikit, type Part } from '../editor/context';

type TriggerProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

export interface PopoverProps {
  /** The button that opens it. */
  trigger: ReactElement<TriggerProps>;
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Accessible name of the panel. */
  label: string;
  role?: 'dialog' | 'menu' | 'listbox';
  placement?: Placement;
  part?: Part;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element the panel is placed against, when that is not the trigger. */
  anchor?: Element | null;
}

/**
 * How close to the edges a panel may come. At the top it also stays clear of the site's own header,
 * whose height is where the sticky toolbar stops (`toolbar-offset`).
 */
export function edges(root: Element | null) {
  const bar = root?.querySelector('[data-part="toolbar"]');
  const header = (bar && parseFloat(getComputedStyle(bar).top)) || 0;
  return { top: header + 8, right: 8, bottom: 8, left: 8 };
}

export function usePlacement(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  placement: Placement,
): UseFloatingReturn {
  const { rootElement } = useLipikit();
  const inside = () => ({ padding: edges(rootElement) });
  return useFloating({
    open,
    onOpenChange,
    placement,
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      // Without room at the side it moves back just enough; it never jumps to the other end.
      flip(() => ({ ...inside(), crossAxis: false })),
      shift(inside),
      size(() => ({
        ...inside(),
        apply: ({ availableHeight, elements }) => {
          const { style } = elements.floating;
          style.maxHeight = '';
          // A panel may have a lower limit of its own in the stylesheet.
          const own = parseFloat(getComputedStyle(elements.floating).maxHeight) || Infinity;
          style.maxHeight = `${Math.min(own, Math.max(160, Math.floor(availableHeight)))}px`;
        },
      })),
    ],
  });
}

/** A panel behind a button: it closes on Escape and on a click outside, and gives focus back. */
export function Popover({
  trigger,
  children,
  label,
  role = 'dialog',
  placement = 'bottom-start',
  part: name = 'popover',
  className,
  open: controlled,
  onOpenChange,
  anchor,
}: PopoverProps) {
  const { part, rootElement } = useLipikit();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const { refs, floatingStyles, context } = usePlacement(open, change, placement);
  const reference = useMergeRefs([refs.setReference, trigger.props.ref]);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role }),
  ]);
  // Stable, so it runs when the panel appears and never again: what is typed there keeps the focus.
  const floating = useCallback(
    (element: HTMLDivElement | null) => {
      refs.setFloating(element);
      element?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    },
    [refs],
  );
  useLayoutEffect(() => {
    if (open && anchor) refs.setPositionReference(anchor);
  }, [open, anchor, refs]);
  return (
    <>
      {cloneElement(trigger, getReferenceProps({ ...trigger.props, ref: reference }))}
      {open ? (
        <FloatingPortal root={rootElement}>
          <FloatingFocusManager context={context} modal={false} initialFocus={-1}>
            <div
              ref={floating}
              {...part(name, className)}
              style={floatingStyles}
              aria-label={label}
              {...getFloatingProps()}
            >
              {typeof children === 'function'
                ? children(() => {
                    change(false);
                  })
                : children}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      ) : null}
    </>
  );
}

/** Runs after a closed panel has handed the focus back to its button, so the editor gets it. */
export const afterClose = (work: () => void) => {
  requestAnimationFrame(work);
};
