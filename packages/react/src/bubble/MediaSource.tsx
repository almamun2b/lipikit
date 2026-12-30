import { replaceMedia, type MediaItem, type MediaKind } from '@lipikit/core';
import { useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';

export const KIND_OF: Readonly<Record<string, MediaKind>> = {
  mediaImage: 'image',
  mediaVideo: 'video',
  videoEmbed: 'video',
  audioFile: 'audio',
};

/** Where the selected picture or player comes from: type another address, or choose another file. */
export function MediaSource({ pos, type, src }: { pos: number; type: string; src: string }) {
  const { editor, kit, t, cx } = useLipikit();
  const kind = KIND_OF[type] ?? 'video';
  const pick = kit.adapters.media?.pick;
  // One pasted a moment ago shows its `blob:` address, which ends with the page.
  const saved = /^(?:https?:|blob:|\/)/i.test(src) ? src : '';
  const [text, setText] = useState(saved);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const replace = async (address: string, file?: MediaItem) => {
    setLoading(true);
    const problem = await replaceMedia(kit.content, editor, pos, address, file);
    setError(problem ? t(problem) : undefined);
    setLoading(false);
  };
  const change = async () => {
    if (loading || text.trim() === saved) return;
    if (!text.trim()) {
      // Emptied and left: the file stays, so its address comes back.
      setText(saved);
      setError(undefined);
      return;
    }
    await replace(text);
  };
  const choose = async () => {
    const file = await pick?.(kind);
    if (file) await replace(file.src, file);
  };
  const name = t('media.link', { name: t(`media.${kind}`) });

  return (
    <div className={cx('lipikit-row', 'lipikit-row-top')}>
      <Field
        label={name}
        hideLabel
        placeholder={name}
        inputMode="url"
        spellCheck={false}
        value={text}
        error={error}
        aria-busy={loading}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
        onBlur={() => void change()}
        onKeyDown={(event) => {
          if (!isEnter(event)) return;
          event.preventDefault();
          void change();
        }}
      />
      {pick ? (
        <Button
          variant="outline"
          icon="source-library"
          disabled={loading}
          onClick={() => void choose()}
        >
          {t('media.library')}
        </Button>
      ) : null}
    </div>
  );
}
