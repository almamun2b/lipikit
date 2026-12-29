// jsdom has no layout; ProseMirror asks for it when it scrolls the selection into view.
if (typeof Range !== 'undefined') {
  const rect = () => new DOMRect(0, 0, 0, 0);
  Range.prototype.getBoundingClientRect ??= rect;
  Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;
}
if (typeof document !== 'undefined') {
  document.elementFromPoint ??= () => null;
}
