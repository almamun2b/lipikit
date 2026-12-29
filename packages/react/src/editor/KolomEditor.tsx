import { KolomBubbleMenus } from '../bubble/BubbleMenus';
import { KolomDialogs, type DialogRenderer } from '../dialogs/Dialogs';
import { KolomFindPanel } from '../find/FindPanel';
import { KolomContextMenu } from '../toolbar/ContextMenu';
import { KolomMenubar } from '../toolbar/Menubar';
import { KolomToolbar, type ToolbarProps } from '../toolbar/Toolbar';

import { KolomContent } from './KolomContent';
import { KolomDraftBanner } from './KolomDraftBanner';
import { KolomRoot } from './KolomRoot';
import { KolomStatusBar, type StatusItems } from './KolomStatusBar';
import type { KolomRootProps } from './types';

export interface KolomEditorProps extends KolomRootProps, ToolbarProps {
  /** Your own windows, opened with `ui.openDialog(name, data)`. */
  dialogs?: Readonly<Record<string, DialogRenderer>>;
  /** `false` hides the menus over selected text, tables, code and media. */
  bubbleMenus?: boolean;
  /** Your own items of the status line, by the name the `statusBar` option uses. */
  statusItems?: StatusItems;
}

/** The whole editor: toolbar, text, menus, windows and status line. */
export function KolomEditor({
  panels,
  controls,
  dialogs,
  bubbleMenus = true,
  statusItems,
  children,
  ...props
}: KolomEditorProps) {
  const editable = props.editable ?? true;
  return (
    <KolomRoot {...props}>
      {editable ? <KolomMenubar {...(panels ? { panels } : {})} /> : null}
      {editable ? (
        <KolomToolbar {...(panels ? { panels } : {})} {...(controls ? { controls } : {})} />
      ) : null}
      {editable ? <KolomDraftBanner /> : null}
      <KolomFindPanel />
      <KolomContent />
      {editable && bubbleMenus ? <KolomBubbleMenus /> : null}
      <KolomStatusBar {...(statusItems ? { items: statusItems } : {})} />
      {editable ? <KolomContextMenu {...(panels ? { panels } : {})} /> : null}
      <KolomDialogs {...(dialogs ? { dialogs } : {})} />
      {children}
    </KolomRoot>
  );
}
