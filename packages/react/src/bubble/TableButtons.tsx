import { TABLE_TOOL_IDS } from '@lipikit/core';

import { useLipikit } from '../editor/context';
import { BarTool, builtinControls, builtinPanels } from '../toolbar/BarTool';

/** Shown only while the cursor is in a table. */
export function TableButtons({ tools = TABLE_TOOL_IDS }: { tools?: readonly string[] }) {
  const { tool } = useLipikit();
  return tools.map((id) => {
    const state = tool(id);
    return state ? (
      <BarTool key={id} tool={state} panels={builtinPanels} controls={builtinControls} />
    ) : null;
  });
}
