import { insertUrlMedia, type MediaKind } from '@lipikit/core';
import { useRef, useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Check, Field } from '../ui/field';
import { isEnter } from '../ui/keys';

const PLACEHOLDER: Record<MediaKind, string> = {
  image: 'https://example.com/photo.jpg',
  video: 'https://www.youtube.com/watch?v=…',
  audio: 'https://example.com/episode.mp3',
};

export function UrlMediaDialog({ kind, onClose }: { kind: MediaKind; onClose: () => void }) {
  const { editor, kit, t, cx } = useLipikit();
  const address = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState({ url: '', text: '', caption: '' });
  const [decorative, setDecorative] = useState(false);
  const [error, setError] = useState<string>();
  const image = kind === 'image';
  const ready = values.url.trim() !== '' && (!image || decorative || values.text.trim() !== '');
  const set = (name: keyof typeof values) => (event: { target: { value: string } }) => {
    setValues((now) => ({ ...now, [name]: event.target.value }));
    if (name === 'url') setError(undefined);
  };
  const submit = () => {
    if (!ready) return;
    const problem = insertUrlMedia(kit.content, editor, kind, { ...values, decorative });
    if (problem) {
      setError(t(problem));
      address.current?.focus();
    } else onClose();
  };
  // Not a <form>: one may be around the editor, and Enter must not send it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEnter(event) || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    submit();
  };
  return (
    <Dialog
      title={t(`url.dialog.${kind}`)}
      description={t(`url.description.${kind}`)}
      size="sm"
      onClose={onClose}
    >
      <div className={cx('lipikit-form')} onKeyDown={onKeyDown} role="presentation">
        <Field
          ref={address}
          label={t(`url.address.${kind}`)}
          hint={t(`url.hint.${kind}`)}
          error={error}
          required
          data-autofocus=""
          inputMode="url"
          spellCheck={false}
          placeholder={PLACEHOLDER[kind]}
          value={values.url}
          onChange={set('url')}
        />
        <Field
          label={t(image ? 'media.alt' : 'media.title')}
          beside={
            image ? (
              <Check checked={decorative} onChange={setDecorative}>
                {t('media.decorative')}
              </Check>
            ) : undefined
          }
          hint={t(`url.text.${kind}`)}
          required={image && !decorative}
          disabled={decorative}
          value={decorative ? '' : values.text}
          onChange={set('text')}
        />
        <Field label={t('url.captionOptional')} value={values.caption} onChange={set('caption')} />
        <div className={cx('lipikit-actions')}>
          <span className={cx('lipikit-spacer')} />
          <Button variant="outline" onClick={onClose}>
            {t('dialog.cancel')}
          </Button>
          <Button variant="primary" disabled={!ready} onClick={submit}>
            {t('dialog.insert')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
