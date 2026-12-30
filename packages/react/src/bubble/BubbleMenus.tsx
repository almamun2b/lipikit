import { selectedMedia } from '@lipikit/core';
import type { Editor } from '@tiptap/core';
import { CellSelection } from '@tiptap/pm/tables';
import { BubbleMenu } from '@tiptap/react/menus';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';

import { useLipikit } from '../editor/context';
import { useEditorVersion } from '../editor/use-editor-version';
import { Button } from '../ui/button';

import { CodeLanguage } from './CodeLanguage';
import { LinkCard } from './LinkCard';
import { MediaPanel } from './MediaPanel';
import { atSelection, menuPlace, withGap } from './menu-place';
import { TableButtons } from './TableButtons';

/** The tools shown over selected text. */
const TEXT_TOOLS = [
  ...['bold', 'italic', 'underline', 'strike', 'code', 'highlight', 'link', 'clear'],
  // Only with the comments plugin.
  'comment',
];
const MENUS = ['link-menu', 'text-menu', 'table-menu', 'code-menu', 'media-menu'];

interface Shown {
  editor: Editor;
  from: number;
  to: number;
}

const around = (element: Element | null, gap: number, beside?: number) =>
  element ? withGap(() => element.getBoundingClientRect(), gap, beside) : null;

const inCells = (editor: Editor) => editor.state.selection instanceof CellSelection;

/** The selected picture or player itself: its block is as wide as the text. */
const mediaBox = (editor: Editor) => {
  const figure = editor.view.nodeDOM(editor.state.selection.from);
  return figure instanceof Element ? figure.querySelector('img, video, iframe, audio') : null;
};

/** The table the cursor is in. */
const tableAt = (editor: Editor) => {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest('table') ?? null;
};

/** Over selected text: the common marks. Over a table, code or a picture: its own controls. */
export function LipikitBubbleMenus({
  textTools = TEXT_TOOLS,
  tableTools,
}: {
  /** The tools over selected text, by name. */
  textTools?: readonly string[];
  /** The tools over a table, by name. */
  tableTools?: readonly string[];
}) {
  const { editor, scroller, part, tool, t } = useLipikit();
  useEditorVersion(editor);
  // A text that starts with a picture opens with it selected; its menu waits until the author
  // has been in the text.
  const entered = useRef(false);
  useEffect(() => {
    const enter = () => {
      entered.current = true;
    };
    if (editor.isFocused) enter();
    editor.on('focus', enter);
    return () => {
      editor.off('focus', enter);
    };
  }, [editor]);
  // The menus follow the text's own window; the page can scroll as well.
  useEffect(() => {
    if (!scroller) return;
    let frame = 0;
    const follow = ({ target }: Event) => {
      if (target === scroller || !(target instanceof Node) || !target.contains(scroller)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (editor.isDestroyed) return;
        const { tr } = editor.state;
        for (const key of MENUS) tr.setMeta(key, 'updatePosition');
        editor.view.dispatch(tr);
      });
    };
    const how = { capture: true, passive: true };
    window.addEventListener('scroll', follow, how);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', follow, how);
    };
  }, [editor, scroller]);

  const chosen = textTools.flatMap((id) => {
    const state = tool(id);
    return state && (editor.isEditable || state.whileReadOnly) ? [state] : [];
  });
  /** Whether a text that can't be changed has a tool for its words. */
  const readable = useRef(false);
  readable.current = chosen.length > 0;

  // TipTap sends a transaction whenever one of these changes identity, and every transaction
  // draws this component again: they must stay the same objects.
  const menus = useMemo(() => {
    if (!scroller) return null;
    const shared = {
      editor,
      // Beside the scrolling part, not in it, so its edge can't cut a menu off.
      appendTo: () => scroller.parentElement ?? document.body,
    };
    return {
      text: {
        ...shared,
        pluginKey: 'text-menu',
        getReferencedVirtualElement: () => (editor.isDestroyed ? null : atSelection(editor, 8)),
        options: menuPlace(scroller),
        shouldShow: ({ editor: e, from, to }: Shown) =>
          (e.isEditable || readable.current) &&
          from !== to &&
          !selectedMedia(e) &&
          !inCells(e) &&
          !e.isActive('codeBlock'),
      },
      link: {
        ...shared,
        pluginKey: 'link-menu',
        getReferencedVirtualElement: () => (editor.isDestroyed ? null : atSelection(editor, 8)),
        options: menuPlace(scroller, 'bottom'),
        shouldShow: ({ editor: e, from, to }: Shown) =>
          e.isEditable && entered.current && from === to && e.isActive('link'),
      },
      table: {
        ...shared,
        pluginKey: 'table-menu',
        // On the table's top edge, so it never hides what is in the cells.
        getReferencedVirtualElement: () => (editor.isDestroyed ? null : around(tableAt(editor), 6)),
        options: menuPlace(scroller, 'top-end'),
        shouldShow: ({ editor: e, from, to }: Shown) =>
          e.isEditable && (from === to || inCells(e)) && e.isActive('table'),
      },
      code: {
        ...shared,
        pluginKey: 'code-menu',
        getReferencedVirtualElement: () => (editor.isDestroyed ? null : atSelection(editor, 8)),
        options: menuPlace(scroller),
        shouldShow: ({ editor: e, from, to }: Shown) =>
          e.isEditable && from === to && e.isActive('codeBlock'),
      },
      media: {
        ...shared,
        pluginKey: 'media-menu',
        // Clear of the handles that size it.
        getReferencedVirtualElement: () =>
          editor.isDestroyed ? null : around(mediaBox(editor), 14, 14),
        options: menuPlace(scroller, 'top', true),
        shouldShow: ({ editor: e }: Shown) =>
          e.isEditable && entered.current && Boolean(selectedMedia(e)),
      },
    };
  }, [editor, scroller]);

  if (!menus) return null;
  const menu = (name: string, children: ReactNode) => (
    <div {...part('bubble-menu', name)}>{children}</div>
  );

  return (
    <>
      <BubbleMenu {...menus.text}>
        {menu(
          'lipikit-bubble-text',
          chosen.map((state) => (
            <Button
              key={state.id}
              icon={state.icon}
              label={state.label}
              shortcut={state.shortcut}
              active={state.id === 'clear' ? undefined : state.active}
              disabled={state.disabled}
              onClick={state.run}
            />
          )),
        )}
      </BubbleMenu>
      <BubbleMenu {...menus.link}>
        {menu(
          'lipikit-bubble-link',
          editor.isActive('link') && editor.state.selection.empty ? <LinkCard /> : null,
        )}
      </BubbleMenu>
      <BubbleMenu {...menus.table}>
        {menu(
          'lipikit-bubble-table',
          editor.isActive('table') ? (
            <TableButtons {...(tableTools ? { tools: tableTools } : {})} />
          ) : null,
        )}
      </BubbleMenu>
      <BubbleMenu {...menus.code}>
        {menu('lipikit-bubble-code', editor.isActive('codeBlock') ? <CodeLanguage /> : null)}
      </BubbleMenu>
      <BubbleMenu {...menus.media}>
        <div
          {...part('bubble-menu', 'lipikit-bubble-media')}
          role="group"
          aria-label={t('section.insert')}
        >
          <MediaPanel />
        </div>
      </BubbleMenu>
    </>
  );
}
