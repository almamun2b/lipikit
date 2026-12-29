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

export function usePlacement(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  placement: Placement,
): UseFloatingReturn {
  return useFloating({
    open,
    onOpenChange,
    placement,
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply: ({ availableHeight, elements }) => {
          elements.floating.style.maxHeight = `${Math.max(160, Math.floor(availableHeight))}px`;
        },
      }),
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
  // The trigger may have a ref of its own.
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
