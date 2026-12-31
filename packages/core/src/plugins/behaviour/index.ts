import { definePlugin } from '../../kernel/define';

import { DragHandle } from './drag-handle';
import { FirstClick } from './first-click';
import { CleanPaste, LongPaste } from './paste';

/** How the editor behaves under the mouse and on paste. */
export const behaviourPlugin = definePlugin({
  name: 'behaviour',
  extensions: () => [CleanPaste, FirstClick, LongPaste],
});

/** The grip beside the block under the mouse. */
export const dragHandlePlugin = definePlugin({
  name: 'dragHandle',
  extensions: ({ t }) => [DragHandle.configure({ title: t('block.drag') })],
});

export { cleanOfficeHtml, isOfficeHtml, type OfficeOptions } from './office';
export { dropForeignStyles } from './paste';
