import { dateFormat } from '@lipikit/core';

import { Button } from '../ui/button';

import { useLipikit } from './context';

/** Offers the unsaved text of last time. Nothing is replaced until the author says so. */
export function LipikitDraftBanner() {
  const { autosave, kit, t, part, cx } = useLipikit();
  const { draft, restore, discard } = autosave;
  if (!draft) return null;
  const time = dateFormat(kit.locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(draft.at);
  return (
    <div role="status" {...part('draft-banner')}>
      <span>{t('draft.found', { time })}</span>
      <span className={cx('lipikit-spacer')} />
      <Button variant="outline" onClick={discard}>
        {t('draft.discard')}
      </Button>
      <Button variant="primary" onClick={restore}>
        {t('draft.restore')}
      </Button>
    </div>
  );
}
