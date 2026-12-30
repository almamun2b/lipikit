export function horizontalKeys(element: Element | null) {
  const rtl = element ? getComputedStyle(element).direction === 'rtl' : false;
  return rtl
    ? ({ onward: 'ArrowLeft', back: 'ArrowRight' } as const)
    : ({ onward: 'ArrowRight', back: 'ArrowLeft' } as const);
}
