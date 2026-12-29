import { LipikitBubbleMenus } from '../bubble/BubbleMenus';
import { LipikitDialogs, type DialogRenderer } from '../dialogs/Dialogs';
import { LipikitFindPanel } from '../find/FindPanel';
import { LipikitContextMenu } from '../toolbar/ContextMenu';
import { LipikitMenubar } from '../toolbar/Menubar';
import { LipikitToolbar, type ToolbarProps } from '../toolbar/Toolbar';

import { LipikitContent } from './LipikitContent';
import { LipikitDraftBanner } from './LipikitDraftBanner';
import { LipikitRoot } from './LipikitRoot';
import { LipikitStatusBar, type StatusItems } from './LipikitStatusBar';
import type { LipikitRootProps } from './types';

export interface LipikitEditorProps extends LipikitRootProps, ToolbarProps {
  /** Your own windows, opened with `ui.openDialog(name, data)`. */
  dialogs?: Readonly<Record<string, DialogRenderer>>;
  /** `false` hides the menus over selected text, tables, code and media. */
  bubbleMenus?: boolean;
  /** Your own items of the status line, by the name the `statusBar` option uses. */
  statusItems?: StatusItems;
}

/** The whole editor: toolbar, text, menus, windows and status line. */
export function LipikitEditor({
  panels,
  controls,
  dialogs,
  bubbleMenus = true,
  statusItems,
  children,
  ...props
}: LipikitEditorProps) {
  const editable = props.editable ?? true;
  return (
    <LipikitRoot {...props}>
      {editable ? <LipikitMenubar {...(panels ? { panels } : {})} /> : null}
      {editable ? (
        <LipikitToolbar {...(panels ? { panels } : {})} {...(controls ? { controls } : {})} />
      ) : null}
      {editable ? <LipikitDraftBanner /> : null}
      <LipikitFindPanel />
      <LipikitContent />
      {editable && bubbleMenus ? <LipikitBubbleMenus /> : null}
      <LipikitStatusBar {...(statusItems ? { items: statusItems } : {})} />
      {editable ? <LipikitContextMenu {...(panels ? { panels } : {})} /> : null}
      <LipikitDialogs {...(dialogs ? { dialogs } : {})} />
      {children}
    </LipikitRoot>
  );
}
