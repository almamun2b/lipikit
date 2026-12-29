/** Where the arrow keys go, which in right-to-left writing is the other way round. */
export function horizontalKeys(element: Element | null) {
  const rtl = element ? getComputedStyle(element).direction === 'rtl' : false;
  return rtl
    ? ({ onward: 'ArrowLeft', back: 'ArrowRight' } as const)
    : ({ onward: 'ArrowRight', back: 'ArrowLeft' } as const);
}
