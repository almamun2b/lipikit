import { formatHtml } from '@kolom-editor/core';
import { useState } from 'react';

import { useKolom } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { afterClose } from '../ui/popover';

/** The text as HTML, to read, copy or change. */
export function SourceDialog({ onClose }: { onClose: () => void }) {
  const { editor, t, cx } = useKolom();
  const [start] = useState(() => formatHtml(editor.getHTML()));
  const [html, setHtml] = useState(start);
  return (
    <Dialog
      title={t('tool.source')}
      description={t('source.description')}
      size="lg"
      onClose={onClose}
    >
      <div className={cx('kolom-form')}>
        <textarea
          className={cx('kolom-source')}
          aria-label="HTML"
          data-autofocus=""
          spellCheck={false}
          value={html}
          onChange={(event) => {
            setHtml(event.target.value);
          }}
        />
        <div className={cx('kolom-actions')}>
          <span className={cx('kolom-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button
            variant="primary"
            disabled={html === start}
            onClick={() => {
              onClose();
              afterClose(() => {
                editor.chain().setContent(html, { emitUpdate: true }).focus('start').run();
              });
            }}
          >
            {t('dialog.apply')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
