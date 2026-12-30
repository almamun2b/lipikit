import { posToDOMRect, type Editor } from '@tiptap/core';

const EDGE = 8;
const LEAST_HEIGHT = 120;

function uncovered(scroller: HTMLElement) {
  const { innerWidth: width, innerHeight } = window;
  const full = scroller.closest('[data-fullscreen="true"]') !== null;
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
  const top = full ? 0 : Number.parseFloat(scrollPaddingTop) || 0;
  const bottom = full ? 0 : Number.parseFloat(scrollPaddingBottom) || 0;
  return { x: 0, y: top, width, height: innerHeight - top - bottom };
}

export function menuPlace(
  scroller: HTMLElement,
  placement: 'top' | 'top-end' | 'bottom' = 'top',
  beside = false,
) {
  const opposite = { top: 'bottom', 'top-end': 'bottom-end', bottom: 'top' } as const;
  const others: ('top' | 'bottom' | 'bottom-end' | 'right' | 'left')[] = beside
    ? ['bottom', 'right', 'left']
    : [opposite[placement]];
  // Worked out each time a menu is placed: the page may have scrolled.
  const view = () => ({ boundary: scroller, rootBoundary: uncovered(scroller) });
  const inside = () => ({ ...view(), padding: EDGE });
  return {
    placement,
    // The library adds its gap last, which would push a menu back out of the window.
    // `withGap` makes the gap part of what the menu keeps clear of.
    offset: false,
    flip: () => ({
      ...inside(),
      // Only whether it fits on that side; `shift` moves it along the side.
      crossAxis: false,
      fallbackPlacements: others,
      fallbackStrategy: 'initialPlacement' as const,
    }),
    shift: () => ({ ...inside(), crossAxis: true }),
    size: () => ({
      ...inside(),
      apply: ({
        availableHeight,
        elements,
      }: {
        availableHeight: number;
        elements: { floating: HTMLElement };
      }) => {
        elements.floating.style.maxHeight = `${Math.max(LEAST_HEIGHT, Math.floor(availableHeight))}px`;
        elements.floating.style.setProperty(
          '--lipikit-menu-room',
          `${scroller.clientWidth - 2 * EDGE}px`,
        );
      },
    }),
    hide: view,
    scrollTarget: scroller,
  };
}

export function withGap(rectOf: () => DOMRect, gap: number, beside = 0) {
  const getBoundingClientRect = () => {
    const { x, y, width, height } = rectOf();
    return new DOMRect(x - beside, y - gap, width + 2 * beside, height + 2 * gap);
  };
  return { getBoundingClientRect };
}

export const atSelection = (editor: Editor, gap: number) =>
  withGap(() => {
    const { from, to } = editor.state.selection;
    return posToDOMRect(editor.view, from, to);
  }, gap);
