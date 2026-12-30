import { Extension } from '@tiptap/core';
import { NodeSelection, Plugin } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

const GRIP =
  '<svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor"><circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/><circle cx="3" cy="8" r="1.5"/><circle cx="9" cy="8" r="1.5"/><circle cx="3" cy="13" r="1.5"/><circle cx="9" cy="13" r="1.5"/></svg>';

interface Block {
  pos: number;
  dom: HTMLElement;
}

/** The top-level block level with the pointer. It runs on every move, so it measures one block. */
function blockAt(view: EditorView, { target, clientY }: MouseEvent): Block | null {
  let dom = target instanceof Node ? target : null;
  while (dom && dom.parentNode !== view.dom) dom = dom.parentNode;
  let at: number | undefined;
  if (dom) at = view.posAtDOM(dom, 0);
  else {
    // Beside the text: whatever is on the same line.
    const { left, width } = view.dom.getBoundingClientRect();
    at = view.posAtCoords({ left: left + width / 2, top: clientY })?.pos;
  }
  if (at === undefined) return null;
  const $at = view.state.doc.resolve(at);
  const pos = $at.depth ? $at.before(1) : at;
  const block = view.nodeDOM(pos);
  if (!(block instanceof HTMLElement)) return null;
  const box = block.getBoundingClientRect();
  return clientY >= box.top && clientY <= box.bottom ? { pos, dom: block } : null;
}

/**
 * Hands the block to ProseMirror's own drag and drop, which moves it and draws the drop line.
 * This is for the mouse only; the move tools do the same from the keyboard.
 */
function startDrag(view: EditorView, block: Block, event: DragEvent) {
  if (!event.dataTransfer) return;
  view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, block.pos)));
  const slice = view.state.selection.content();
  const { dom, text } = view.serializeForClipboard(slice);
  event.dataTransfer.clearData();
  event.dataTransfer.setData('text/html', dom.innerHTML);
  event.dataTransfer.setData('text/plain', text);
  event.dataTransfer.effectAllowed = 'copyMove';
  event.dataTransfer.setDragImage(block.dom, 0, 0);
  view.dragging = { slice, move: true };
}

function createHandle(title: string) {
  const handle = document.createElement('div');
  handle.className = 'lipikit-drag-handle';
  handle.dataset.part = 'drag-handle';
  handle.draggable = true;
  handle.hidden = true;
  handle.setAttribute('aria-hidden', 'true');
  handle.title = title;
  handle.innerHTML = GRIP;
  return handle;
}

function handleView(view: EditorView, title: string) {
  const handle = createHandle(title);
  let block: Block | null = null;
  const hide = () => (handle.hidden = true);

  const follow = (event: MouseEvent) => {
    block = view.editable ? blockAt(view, event) : null;
    // A UI may move the editor into place after it is created, so the parent is read here.
    const host = view.dom.parentElement;
    if (!block || !host) return hide();
    if (handle.parentElement !== host) host.append(handle);
    handle.hidden = false;
    handle.style.top = `${block.dom.getBoundingClientRect().top - host.getBoundingClientRect().top}px`;
  };
  // The handle lies over the editor's start padding; moving between the two keeps it.
  const leave = (event: MouseEvent) => {
    const to = event.relatedTarget;
    // The pointer arrives on the grip's icon, which is inside the handle.
    if (!(to instanceof Node && (handle.contains(to) || view.dom.contains(to)))) hide();
  };
  view.dom.addEventListener('mousemove', follow);
  view.dom.addEventListener('mouseleave', leave);
  handle.addEventListener('mouseleave', leave);
  handle.addEventListener('dragstart', (event) => {
    if (block) startDrag(view, block, event);
  });
  handle.addEventListener('dragend', () => {
    view.dragging = null;
    hide();
  });

  return {
    update: (next: EditorView, previous: EditorView['state']) => {
      // The positions are stale after an edit; the next mouse move finds the block again.
      if (!next.state.doc.eq(previous.doc)) hide();
    },
    destroy: () => {
      view.dom.removeEventListener('mousemove', follow);
      view.dom.removeEventListener('mouseleave', leave);
      handle.remove();
    },
  };
}

export const DragHandle = Extension.create<{ title: string }>({
  name: 'dragHandle',
  addOptions: () => ({ title: 'Drag to move this block' }),
  addProseMirrorPlugins() {
    const { title } = this.options;
    return [new Plugin({ view: (view) => handleView(view, title) })];
  },
});
