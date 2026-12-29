import { useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { horizontalKeys } from '../ui/direction';
import { afterClose } from '../ui/popover';

const COLS = 10;
const ROWS = 8;
const at = (row: number, col: number) => `${row}-${col}`;

/** Point at a square (or use the arrow keys) to choose the size of a new table. */
export function TableGrid({ close }: { close: () => void }) {
  const { editor, t, cx } = useLipikit();
  const [size, setSize] = useState({ rows: 1, cols: 1 });
  const insert = (rows: number, cols: number) => {
    close();
    afterClose(() => {
      editor
        .chain()
        .focus()
        .insertTable({ rows, cols, withHeaderRow: rows > 1 })
        .run();
    });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { onward, back } = horizontalKeys(event.currentTarget);
    const step = {
      [onward]: [0, 1],
      [back]: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const rows = Math.min(ROWS, Math.max(1, size.rows + (step[0] ?? 0)));
    const cols = Math.min(COLS, Math.max(1, size.cols + (step[1] ?? 0)));
    setSize({ rows, cols });
    event.currentTarget.querySelector<HTMLElement>(`[data-cell="${at(rows, cols)}"]`)?.focus();
  };
  return (
    <div className={cx('lipikit-table-picker')}>
      <div
        role="group"
        aria-label={t('table.grid')}
        className={cx('lipikit-table-grid')}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: ROWS * COLS }, (_, i) => {
          const row = Math.floor(i / COLS) + 1;
          const col = (i % COLS) + 1;
          return (
            <button
              key={i}
              type="button"
              className={cx('lipikit-table-cell')}
              tabIndex={row === size.rows && col === size.cols ? 0 : -1}
              data-cell={at(row, col)}
              data-autofocus={i === 0 ? '' : undefined}
              data-active={(row <= size.rows && col <= size.cols) || undefined}
              aria-label={t('table.cell', { rows: row, cols: col })}
              onPointerEnter={() => {
                setSize({ rows: row, cols: col });
              }}
              onClick={() => {
                insert(row, col);
              }}
            />
          );
        })}
      </div>
      <p aria-hidden="true" className={cx('lipikit-hint', 'lipikit-center')}>
        {t('table.summary', size)}
      </p>
    </div>
  );
}
