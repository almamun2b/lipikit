import type { Translate } from '@lipikit/core';
import type { CSSProperties } from 'react';

import type { LipikitRootProps } from './types';

const RADII: Readonly<Record<string, string>> = {
  none: '0px',
  sm: 'var(--lipikit-radius-sm)',
  md: 'var(--lipikit-radius-md)',
  lg: 'var(--lipikit-radius-lg)',
};

/** The tokens of the theme, and the words that the stylesheet writes on blocks. */
export function rootStyle(theme: NonNullable<LipikitRootProps['theme']>, t: Translate) {
  const tokens = Object.fromEntries(
    Object.entries(theme.tokens ?? {}).map(([token, tokenValue]) => [
      `--lipikit-${token}`,
      tokenValue,
    ]),
  );
  const { radius } = theme;
  if (radius !== undefined) tokens['--lipikit-root-radius'] = RADII[radius] ?? radius;
  const [before = '', after = ''] = t('media.uploading', { percent: '|' }).split('|');
  const labels = {
    '--lipikit-label-not-stored': JSON.stringify(t('media.notStored')),
    '--lipikit-label-adding': JSON.stringify(t('media.adding')),
    '--lipikit-label-uploading-before': JSON.stringify(before),
    '--lipikit-label-uploading-after': JSON.stringify(after),
    '--lipikit-label-failed': JSON.stringify(t('media.couldNotAdd', { reason: '' })),
  };

  return { ...labels, ...tokens } as CSSProperties;
}
