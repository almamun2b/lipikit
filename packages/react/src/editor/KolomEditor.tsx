import { KolomBubbleMenus } from '../bubble/BubbleMenus';
import { KolomDialogs, type DialogRenderer } from '../dialogs/Dialogs';
import { KolomFindPanel } from '../find/FindPanel';
import { KolomToolbar, type ToolbarProps } from '../toolbar/Toolbar';

import { KolomContent } from './KolomContent';
import { KolomRoot } from './KolomRoot';
import { KolomStatusBar } from './KolomStatusBar';
import type { KolomRootProps } from './types';

export interface KolomEditorProps extends KolomRootProps, ToolbarProps {
  /** Your own windows, opened with `ui.openDialog(name, data)`. */
  dialogs?: Readonly<Record<string, DialogRenderer>>;
  /** `false` hides the menus over selected text, tables, code and media. */
  bubbleMenus?: boolean;
  /** `false` hides the word count line. */
  statusBar?: boolean;
}

/** The whole editor: toolbar, text, menus, windows and status line. */
export function KolomEditor({
  panels,
  controls,
  dialogs,
  bubbleMenus = true,
  statusBar = true,
  children,
  ...props
}: KolomEditorProps) {
  const editable = props.editable ?? true;
  return (
    <KolomRoot {...props}>
      {editable ? (
        <KolomToolbar {...(panels ? { panels } : {})} {...(controls ? { controls } : {})} />
      ) : null}
      <KolomFindPanel />
      <KolomContent />
      {editable && bubbleMenus ? <KolomBubbleMenus /> : null}
      {statusBar ? <KolomStatusBar /> : null}
      <KolomDialogs {...(dialogs ? { dialogs } : {})} />
      {children}
    </KolomRoot>
  );
}
