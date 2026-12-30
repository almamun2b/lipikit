import { isSafeHref, linkAtCursor, removeLink } from '@lipikit/core';

import { useLipikit } from '../editor/context';
import { openLink } from '../editor/open-link';
import { Button } from '../ui/button';

/** Where the link at the cursor goes, and what can be done with it. */
export function LinkCard() {
  const { editor, kit, t, cx, openDialog, notify } = useLipikit();
  const { href } = linkAtCursor(editor);
  if (!href) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(href, document.baseURI).href);
      notify(t('link.copied'), 'info');
    } catch {
      notify(t('link.notCopied'), 'error');
    }
  };
  return (
    <>
      {isSafeHref(kit.content, href) ? (
        <a
          className={cx('lipikit-link', 'lipikit-link-address')}
          href={href}
          title={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t('link.open')}: ${href}`}
          onClick={(event) => {
            event.preventDefault();
            openLink(editor, href);
          }}
        >
          {href.replace(/^https?:\/\/(?:www\.)?/, '')}
        </a>
      ) : (
        <span className={cx('lipikit-link-address')}>{href}</span>
      )}
      <Button icon="copy" label={t('link.copy')} onClick={() => void copy()} />
      <Button
        icon="edit"
        label={t('link.change')}
        shortcut={kit.shortcutOf('link')}
        onClick={() => {
          openDialog('link');
        }}
      />
      <Button
        icon="unlock"
        label={t('link.remove')}
        onClick={() => {
          removeLink(editor);
        }}
      />
    </>
  );
}
