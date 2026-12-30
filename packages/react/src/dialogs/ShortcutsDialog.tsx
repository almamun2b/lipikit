import { keysLabel } from '@lipikit/core';

import { useLipikit } from '../editor/context';
import { Dialog } from '../ui/dialog';

/** Every key the editor answers to, with what it does. */
export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { kit, t, cx, tool } = useLipikit();
  const rows: [string, string][] = [...kit.tools.keys()].flatMap((id) => {
    const keys = kit.shortcutOf(id);
    const state = keys ? tool(id) : null;
    return state && keys ? [[keysLabel(keys), state.label]] : [];
  });
  rows.push(
    [keysLabel('Shift+Enter'), t('help.lineBreak')],
    [keysLabel('Tab'), t('help.indent')],
    [keysLabel('Shift+Tab'), t('help.outdent')],
    [keysLabel('Alt+F10'), t('help.toolbar')],
    ['/', t('help.blocks')],
    [':', t('help.emoji')],
  );
  const { mentions } = kit.adapters;
  for (const source of mentions ? [mentions].flat() : [])
    rows.push([source.char ?? '@', t('help.mention')]);

  return (
    <Dialog title={t('tool.help')} size="md" onClose={onClose}>
      {/* The list scrolls, so the keyboard must be able to reach it. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className={cx('lipikit-shortcuts')} tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('help.keys')}</th>
              <th scope="col">{t('help.does')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([keys, does]) => (
              <tr key={`${keys} ${does}`}>
                <td>
                  <kbd>{keys}</kbd>
                </td>
                <td>{does}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Dialog>
  );
}
