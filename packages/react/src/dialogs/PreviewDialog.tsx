import { storedHTML } from '@lipikit/core';
import { useEffect, useState } from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

type Result = { ok: true; html: string } | { ok: false; error: string };

/**
 * The text as your site shows it, through the `preview` adapter. The adapter's answer is
 * inserted as HTML, so it must be sanitized HTML, as your pages show it.
 */
export function PreviewDialog({ onClose }: { onClose: () => void }) {
  const { editor, kit, t, cx } = useLipikit();
  const [size, setSize] = useState<'desktop' | 'phone'>('desktop');
  const [result, setResult] = useState<Result | null>(null);
  const [tries, setTries] = useState(0);
  const render = kit.adapters.preview;
  useEffect(() => {
    if (!render) return;
    let gone = false;
    render(storedHTML(kit.content, editor)).then(
      (html) => {
        if (!gone) setResult({ ok: true, html });
      },
      (error: unknown) => {
        const message = error instanceof Error && error.message ? error.message : '';
        if (!gone) setResult({ ok: false, error: message || t('preview.failed') });
      },
    );
    return () => {
      gone = true;
    };
  }, [editor, kit, render, tries, t]);

  return (
    <Dialog
      title={t('tool.preview')}
      description={t('preview.description')}
      size="xl"
      onClose={onClose}
    >
      <div className={cx('lipikit-form')}>
        <fieldset className={cx('lipikit-choices')}>
          <legend className="lipikit-sr-only">{t('preview.screen')}</legend>
          {(['desktop', 'phone'] as const).map((value) => (
            <label key={value} className={cx('lipikit-choice')}>
              <input
                type="radio"
                name="lipikit-preview-screen"
                checked={size === value}
                onChange={() => {
                  setSize(value);
                }}
              />
              {t(`preview.${value}`)}
            </label>
          ))}
        </fieldset>
        <div
          // It scrolls, so the keyboard must be able to focus it.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label={t('preview.region')}
          aria-busy={!result}
          className={cx('lipikit-preview', `lipikit-preview-${size}`)}
        >
          {result === null ? (
            <p role="status" className={cx('lipikit-hint', 'lipikit-center')}>
              {t('preview.loading')}
            </p>
          ) : result.ok ? (
            <div
              className={cx('lipikit-content')}
              dangerouslySetInnerHTML={{ __html: result.html }}
            />
          ) : (
            <div className={cx('lipikit-form', 'lipikit-center')}>
              <p role="alert" className={cx('lipikit-error')}>
                {result.error}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setResult(null);
                  setTries(tries + 1);
                }}
              >
                {t('preview.retry')}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
