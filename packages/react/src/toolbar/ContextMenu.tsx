import type { ContextMenuLayout, ToolState } from '@lipikit/core';
import type { Editor } from '@tiptap/core';
import { Fragment, useEffect, useState } from 'react';

import { useLipikit } from '../editor/context';
import { useEditorVersion } from '../editor/use-editor-version';
import { MenuSeparator } from '../ui/menu';
import { afterClose } from '../ui/popover';

import { builtinPanels, type PanelRenderer } from './BarTool';
import { ToolMenu } from './ToolMenu';

const holds = (editor: Editor, where: string) =>
  where === '*' || (where === 'selection' ? !editor.state.selection.empty : editor.isActive(where));

/** The groups for where the cursor is, without the tools that can't be used there. */
function groupsAt(
  editor: Editor,
  menus: readonly ContextMenuLayout[],
  tool: (id: string) => ToolState | null,
) {
  return menus
    .filter((menu) => holds(editor, menu.in))
    .flatMap((menu) => menu.groups)
    .map((group) =>
      group.flatMap((id) => {
        const state = tool(id);
        if (!state || (state.control !== 'button' && !state.options)) return [];
        const usable = state.options
          ? state.options.some((option) => !option.disabled)
          : !state.disabled;
        return usable ? [state] : [];
      }),
    )
    .filter((group) => group.length);
}

/**
 * The editor's own right-click menu, from the `contextMenu` option. Where it has nothing to
 * offer, with Shift held, and on a touch screen, the browser's menu is shown as usual.
 */
export function LipikitContextMenu({
  panels,
}: {
  panels?: Readonly<Record<string, PanelRenderer>>;
}) {
  const { editor, kit, t, tool, rootElement } = useLipikit();
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEditorVersion(editor);

  useEffect(() => {
    if (!kit.contextMenu.length) return;
    const { view } = editor;
    const open = (event: MouseEvent) => {
      if (event.shiftKey || (event as PointerEvent).pointerType === 'touch') return;
      // The menu key and Shift+F10 open it at the cursor.
      const byKey = event.button !== 2;
      if (!byKey) {
        const clicked = view.posAtCoords({ left: event.clientX, top: event.clientY });
        const { from, to } = view.state.selection;
        if (clicked && (clicked.pos < from || clicked.pos > to))
          editor.commands.setTextSelection(clicked.pos);
      }
      if (!groupsAt(editor, kit.contextMenu, tool).length) return;
      event.preventDefault();
      if (byKey) openAtCursor();
      else setAt({ x: event.clientX, y: event.clientY });
    };
    const openAtCursor = () => {
      const cursor = view.coordsAtPos(view.state.selection.head);
      setAt({ x: cursor.left, y: cursor.bottom });
    };
    // Not every browser turns the menu keys into a `contextmenu` event, so they are read here.
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
      if (!groupsAt(editor, kit.contextMenu, tool).length) return;
      event.preventDefault();
      openAtCursor();
    };
    view.dom.addEventListener('contextmenu', open);
    view.dom.addEventListener('keydown', onKey);
    return () => {
      view.dom.removeEventListener('contextmenu', open);
      view.dom.removeEventListener('keydown', onKey);
    };
  }, [editor, kit, tool]);

  if (!at) return null;
  const close = () => {
    setAt(null);
    // Back to the text, unless the person has gone somewhere else.
    afterClose(() => {
      const focused = document.activeElement;
      if (!focused || focused === document.body || focused === rootElement) editor.view.focus();
    });
  };
  return (
    <ToolMenu
      label={t('menu.context')}
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
      at={at}
      panels={{ ...builtinPanels, ...panels }}
      anchor={editor.view.dom}
      trigger={<span hidden />}
    >
      {(row) =>
        groupsAt(editor, kit.contextMenu, tool).map((group, i) => (
          <Fragment key={group[0]!.id}>
            {i ? <MenuSeparator /> : null}
            {group.map(row)}
          </Fragment>
        ))
      }
    </ToolMenu>
  );
}
