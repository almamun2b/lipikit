import { formatHtml } from '@lipikit/core';
import { useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { afterClose } from '../ui/popover';

/** The text as HTML, to read, copy or change. */
export function SourceDialog({ onClose }: { onClose: () => void }) {
  const { editor, t, cx } = useLipikit();
  const [start] = useState(() => formatHtml(editor.getHTML()));
  const [html, setHtml] = useState(start);
  return (
    <Dialog
      title={t('tool.source')}
      description={t('source.description')}
      size="lg"
      dirty={html !== start}
      onClose={onClose}
    >
      <div className={cx('lipikit-form')}>
        <textarea
          className={cx('lipikit-source')}
          aria-label="HTML"
          data-autofocus=""
          spellCheck={false}
          value={html}
          onChange={(event) => {
            setHtml(event.target.value);
          }}
        />
        <div className={cx('lipikit-actions')}>
          <span className={cx('lipikit-spacer')} />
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
