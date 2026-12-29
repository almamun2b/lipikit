import {
  AUDIO_MIN,
  lockProportions,
  mediaElement,
  mediaPixels,
  resizeMedia,
  sideFor,
} from '@lipikit/core';
import { useEffect, useRef, useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Field } from '../ui/field';

type Side = 'width' | 'height';
type Size = Record<Side, number>;

/** The size on screen: what a block without a size of its own has. */
function useShownSize(pos: number, saved: string) {
  const { editor } = useLipikit();
  const [shown, setShown] = useState<Size | null>(null);
  useEffect(() => {
    const element = mediaElement(editor.view, pos);
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (width && height) setShown({ width, height });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
    // A saved size redraws the block, which makes a new element.
  }, [editor, pos, saved]);
  return shown;
}

/** Width and height, locked together or free. An audio player has a width only. */
export function MediaSizeFields({
  pos,
  width,
  height,
  audio,
}: {
  pos: number;
  width: number | null;
  height: number | null;
  audio: boolean;
}) {
  const { editor, t, cx } = useLipikit();
  const shown = useShownSize(pos, `${width}x${height}`);
  // Kept with the editor, because dragging a side follows it too.
  const locked = editor.storage.mediaResize.locked;
  // Every newly selected block starts with its proportions kept.
  useEffect(() => {
    lockProportions(editor, true);
  }, [editor]);
  const [draft, setDraft] = useState<{ side: Side; text: string } | null>(null);
  // Kept from when a field is entered: rounding while typing must not bend it.
  const ratio = useRef(1);
  const saved =
    width !== null && (audio || height !== null)
      ? { width, height: height ?? shown?.height ?? 0 }
      : null;
  const size = saved ?? shown;

  const save = (next: Size | null) => {
    editor.commands.command(({ state, tr }) => {
      resizeMedia(state, tr, pos, next);
      return true;
    });
  };
  const type = (side: Side, text: string) => {
    setDraft({ side, text });
    const value = mediaPixels(text);
    if (value === null || !size || (audio && value < AUDIO_MIN)) return;
    const other = side === 'width' ? 'height' : 'width';
    save({
      ...size,
      [side]: value,
      ...(locked && !audio ? { [other]: sideFor(side, value, ratio.current) } : {}),
    });
  };
  // Half-typed text stays; once a grip is dragged, the new size takes its place.
  const shownText = (side: Side) => {
    const typed = draft?.side === side ? draft.text : null;
    const value = mediaPixels(typed);
    return typed !== null && (value === null || value === size?.[side])
      ? typed
      : String(size?.[side] ?? '');
  };
  const field = (side: Side) => (
    <Field
      label={t(`media.${side}`)}
      hideLabel
      before={side === 'width' ? 'W' : 'H'}
      inputMode="numeric"
      disabled={!size}
      value={shownText(side)}
      onFocus={() => {
        if (size) ratio.current = size.width / size.height;
      }}
      onChange={(event) => {
        type(side, event.target.value);
      }}
      onBlur={() => {
        setDraft(null);
      }}
    />
  );

  return (
    <div className={cx('lipikit-row')}>
      {field('width')}
      {audio ? null : (
        <>
          <Button
            icon={locked ? 'lock' : 'unlock'}
            label={t('media.lock')}
            active={locked}
            title={t(locked ? 'media.locked' : 'media.unlocked')}
            onClick={() => {
              lockProportions(editor, !locked);
            }}
          />
          {field('height')}
        </>
      )}
      <Button
        icon="reset"
        label={t(audio ? 'media.fullWidth' : 'media.originalSize')}
        disabled={width === null}
        onClick={() => {
          save(null);
        }}
      />
    </div>
  );
}
