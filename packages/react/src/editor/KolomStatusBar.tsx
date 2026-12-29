import { isPainting } from '@kolom-editor/core';

import { useKolom } from './context';
import { useEditorVersion } from './use-editor-version';

/** Words, reading time, and what the format painter is waiting for. */
export function KolomStatusBar() {
  const { editor, kit, t, part, cx } = useKolom();
  useEditorVersion(editor);
  const words = editor.storage.characterCount.words() as number;
  return (
    <div {...part('status-bar')}>
      <span role="status" className={cx('kolom-status-hint')}>
        {isPainting(editor) ? t('status.painting') : ''}
      </span>
      {/* Its own direction: in a right-to-left page "11 words" must not read "words 11". */}
      <span dir="auto" className={cx('kolom-status-count')}>
        {t('status.words', { count: words })}
        {words > 0
          ? ` · ${t('status.readingTime', { count: Math.max(1, Math.ceil(words / kit.content.wordsPerMinute)) })}`
          : ''}
      </span>
    </div>
  );
}
