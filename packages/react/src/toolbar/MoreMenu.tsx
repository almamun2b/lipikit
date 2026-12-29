import { SECTIONS, type ToolState } from '@lipikit/core';
import { useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { MenuHeading } from '../ui/menu';

import type { PanelRenderer } from './BarTool';
import { ToolMenu } from './ToolMenu';

/**
 * The `+` at the end of the bar. It holds the tools with no button of their own, and any tool
 * the bar had no room for: a tool is here only while it is not in the bar, so nothing appears twice.
 */
export function MoreMenu({
  tools,
  panels,
}: {
  tools: readonly ToolState[];
  panels: Readonly<Record<string, PanelRenderer>>;
}) {
  const { t } = useLipikit();
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  return (
    <ToolMenu
      label={t('menu.more')}
      placement="bottom-end"
      className="lipikit-menu-more"
      panels={panels}
      anchor={button}
      trigger={<Button ref={setButton} icon="more" label={t('menu.more')} />}
    >
      {(row) =>
        SECTIONS.map((section) => {
          const list = tools.filter((tool) => tool.section === section);
          if (!list.length) return null;
          return (
            <div key={section} role="group" aria-label={t(`section.${section}`)}>
              <MenuHeading>{t(`section.${section}`)}</MenuHeading>
              {list.map(row)}
            </div>
          );
        })
      }
    </ToolMenu>
  );
}
