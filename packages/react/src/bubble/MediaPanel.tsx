import { canEditImage, isBusy, selectedMedia, mediaSources } from '@lipikit/core';
import { NodeSelection } from '@tiptap/pm/state';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Check, Field } from '../ui/field';

import { MediaSizeFields } from './MediaSizeFields';
import { MediaSource } from './MediaSource';

type Attr = 'alt' | 'title' | 'caption' | 'failed';

export function MediaPanel() {
  const { editor, kit, t, cx, openDialog } = useLipikit();
  const node = selectedMedia(editor);
  if (!node) return null;
  const pos = editor.state.selection.from;
  const type = node.type.name;
  const audio = type === 'audioFile';
  const attr = (name: string) => String(node.attrs[name] ?? '');
  const set = (name: Attr, value: string) => {
    editor.commands.command(({ tr }) => {
      tr.setNodeAttribute(pos, name, value);
      tr.setSelection(NodeSelection.create(tr.doc, pos));
      return true;
    });
  };
  const words = (name: Attr, label: string, placeholder: string) => (
    <Field
      label={label}
      placeholder={placeholder}
      value={attr(name)}
      onChange={(event) => {
        set(name, event.target.value);
      }}
    />
  );
  const decorative = node.attrs.decorative === true;
  const setDecorative = (next: boolean) => {
    editor.commands.command(({ tr }) => {
      tr.setNodeAttribute(pos, 'decorative', next);
      if (next) tr.setNodeAttribute(pos, 'alt', '');
      tr.setSelection(NodeSelection.create(tr.doc, pos));
      return true;
    });
  };
  return (
    <div className={cx('lipikit-media-panel')}>
      {attr('failed') ? (
        <div className={cx('lipikit-row', 'lipikit-row-between')}>
          <span className={cx('lipikit-error')}>{attr('failed')}</span>
          <Button
            variant="outline"
            onClick={() => {
              set('failed', '');
            }}
          >
            {t('media.retry')}
          </Button>
        </div>
      ) : null}
      {isBusy(node.attrs) ? null : (
        <MediaSource key={`${pos} ${attr('src')}`} pos={pos} type={type} src={attr('src')} />
      )}
      {type === 'mediaImage' &&
      mediaSources(kit.adapters).includes('device') &&
      !isBusy(node.attrs) &&
      !attr('failed') &&
      canEditImage(attr('src')) ? (
        <Button
          variant="outline"
          icon="crop"
          onClick={() => {
            openDialog('imageEdit', { pos });
          }}
        >
          {t('image.edit')}
        </Button>
      ) : null}
      {type === 'mediaImage' ? (
        <Field
          label={t('media.alt')}
          beside={
            <Check checked={decorative} onChange={setDecorative}>
              {t('media.decorative')}
            </Check>
          }
          disabled={decorative}
          placeholder={decorative ? '' : t('media.altPlaceholder')}
          value={attr('alt')}
          onChange={(event) => {
            set('alt', event.target.value);
          }}
        />
      ) : null}
      {type === 'videoEmbed' || audio
        ? words(
            'title',
            t(audio ? 'media.audioTitle' : 'media.videoTitle'),
            t(audio ? 'media.audioTitlePlaceholder' : 'media.videoTitlePlaceholder'),
          )
        : null}
      {words('caption', t('media.caption'), t('media.captionPlaceholder'))}
      {attr('failed') ? null : (
        <MediaSizeFields
          key={pos}
          pos={pos}
          audio={audio}
          width={(node.attrs.width ?? null) as number | null}
          height={(node.attrs.height ?? null) as number | null}
        />
      )}
    </div>
  );
}
