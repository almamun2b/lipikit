import {
  cropToRatio,
  drawTurned,
  editedFile,
  editedSize,
  fitCrop,
  FULL_CROP,
  loadForEdit,
  MIN_CROP,
  NO_EDIT,
  turnedSize,
  type CropBox,
  type EditableImage,
  type ImageEdit,
} from '@lipikit/core';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { useLipikit } from '../editor/context';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

/** The longest side of the picture shown in the window, in CSS pixels. */
const PREVIEW = 640;
const STEP = 0.01;

const SHAPES = {
  free: null,
  original: 0,
  '1:1': 1,
  '4:3': 4 / 3,
  '16:9': 16 / 9,
} as const;
type Shape = keyof typeof SHAPES;

/** The name of a file in its address, also when that has a `%` that means nothing. */
function nameOf(src: string) {
  const name = src.split(/[?#]/)[0]!.split('/').pop() ?? '';
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

type Corner = 'nw' | 'ne' | 'sw' | 'se';
const CORNERS: readonly Corner[] = ['nw', 'ne', 'sw', 'se'];

interface Drag {
  what: 'move' | 'draw' | Corner;
  /** Where it began, as fractions of the picture. */
  x: number;
  y: number;
  crop: CropBox;
}

/** The box after the pointer moved, `ratio` being width / height in fractions (or free). */
function dragged(
  { what, x, y, crop }: Drag,
  at: { x: number; y: number },
  ratio: number | null,
): CropBox {
  const dx = at.x - x;
  const dy = at.y - y;
  if (what === 'move') return fitCrop({ ...crop, x: crop.x + dx, y: crop.y + dy });
  // The corner that stays where it is.
  const fixed =
    what === 'draw'
      ? { x, y }
      : {
          x: what.endsWith('w') ? crop.x + crop.width : crop.x,
          y: what.startsWith('n') ? crop.y + crop.height : crop.y,
        };
  const left = at.x < fixed.x;
  const up = at.y < fixed.y;
  const roomX = left ? fixed.x : 1 - fixed.x;
  const roomY = up ? fixed.y : 1 - fixed.y;
  let width = Math.min(roomX, Math.max(MIN_CROP, Math.abs(at.x - fixed.x)));
  let height = Math.min(roomY, Math.max(MIN_CROP, Math.abs(at.y - fixed.y)));
  if (ratio) {
    height = width / ratio;
    if (height > roomY) {
      height = roomY;
      width = height * ratio;
    }
  }
  return fitCrop({
    x: left ? fixed.x - width : fixed.x,
    y: up ? fixed.y - height : fixed.y,
    width,
    height,
  });
}

/** Turn, flip and crop the picture at `pos`; the result is uploaded as a new file. */
export function ImageEditDialog({ pos, onClose }: { pos: number; onClose: () => void }) {
  const { editor, t, cx, notify } = useLipikit();
  const [source, setSource] = useState<EditableImage | null | 'loading'>('loading');
  const [edit, setEdit] = useState<ImageEdit>(NO_EDIT);
  const [shape, setShape] = useState<Shape>('free');
  const [saving, setSaving] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [src] = useState(() => String(editor.state.doc.nodeAt(pos)?.attrs.src ?? ''));

  useEffect(() => {
    let gone = false;
    let release: (() => void) | undefined;
    void loadForEdit(src).then((loaded) => {
      if (gone) return loaded?.release();
      release = loaded?.release;
      setSource(loaded);
    });
    return () => {
      gone = true;
      release?.();
    };
  }, [src]);

  const image = source !== 'loading' ? source?.image : undefined;
  useEffect(() => {
    if (!canvas.current || !image) return;
    const size = turnedSize(image.width, image.height, edit.turns);
    const scale = Math.min(1, PREVIEW / Math.max(size.width, size.height));
    drawTurned(canvas.current, image, edit, scale);
  }, [image, edit.turns, edit.flip]); // eslint-disable-line react-hooks/exhaustive-deps

  const turned = image ? turnedSize(image.width, image.height, edit.turns) : null;
  /** Width / height of the wanted shape, in pixels, of the picture as turned. */
  const pixelRatio = (name: Shape, turns: number) => {
    const value = SHAPES[name];
    if (value === null || !image) return null;
    const size = turnedSize(image.width, image.height, turns);
    return value || size.width / size.height;
  };
  const fractionRatio = () => {
    const ratio = pixelRatio(shape, edit.turns);
    return ratio && turned ? (ratio * turned.height) / turned.width : null;
  };
  const cropFor = (name: Shape, turns: number) => {
    const ratio = pixelRatio(name, turns);
    if (!ratio || !image) return FULL_CROP;
    const size = turnedSize(image.width, image.height, turns);
    return cropToRatio(ratio, size.width, size.height);
  };
  const turn = (by: number) => {
    const turns = (edit.turns + by + 4) % 4;
    setEdit({ ...edit, turns, crop: cropFor(shape, turns) });
  };
  const setCrop = (crop: CropBox) => {
    setEdit((now) => ({ ...now, crop }));
  };

  const at = (event: ReactPointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  };
  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    const part = (event.target as HTMLElement).dataset.crop as Drag['what'] | undefined;
    drag.current = { what: part ?? 'draw', ...at(event), crop: edit.crop };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    if (drag.current) setCrop(dragged(drag.current, at(event), fractionRatio()));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    const [dx, dy] = [step[0]! * STEP, step[1]! * STEP];
    const { crop } = edit;
    if (!event.shiftKey) return setCrop(fitCrop({ ...crop, x: crop.x + dx, y: crop.y + dy }));
    const ratio = fractionRatio();
    const width = Math.min(1 - crop.x, crop.width + (ratio && dy ? dy * ratio : dx));
    const height = ratio ? width / ratio : Math.min(1 - crop.y, crop.height + dy);
    if (ratio && height > 1 - crop.y) return;
    setCrop(fitCrop({ ...crop, width, height }));
  };

  const apply = async () => {
    if (!source || source === 'loading') return;
    setSaving(true);
    const name = nameOf(src);
    const size = editedSize(source.image.width, source.image.height, edit);
    const file = await editedFile(source, edit, src.startsWith('blob:') ? '' : name);
    const problem = file
      ? editor.storage.lipikitMedia.replaceFile(pos, file, size)
      : t('image.editFailed');
    if (problem) {
      notify(problem, 'error');
      setSaving(false);
      return;
    }
    onClose();
  };

  const unchanged =
    edit.turns === 0 && !edit.flip && edit.crop.width === 1 && edit.crop.height === 1;
  const size = image ? editedSize(image.width, image.height, edit) : null;
  const percent = (value: number) => `${value * 100}%`;

  return (
    <Dialog title={t('image.editTitle')} size="lg" dirty={!unchanged} onClose={onClose}>
      {source === null ? (
        <p className={cx('lipikit-error')} role="alert">
          {t('image.editBlocked')}
        </p>
      ) : (
        <div className={cx('lipikit-form')}>
          <div className={cx('lipikit-row', 'lipikit-crop-tools')}>
            <Button
              icon="rotate-left"
              label={t('image.rotateLeft')}
              onClick={() => turn(-1)}
              disabled={!image}
            />
            <Button
              icon="rotate-right"
              label={t('image.rotateRight')}
              onClick={() => turn(1)}
              disabled={!image}
            />
            <Button
              icon="flip"
              label={t('image.flip')}
              active={edit.flip}
              onClick={() => {
                // Mirrored as it is seen now, whichever way it has been turned.
                const { crop } = edit;
                setEdit({
                  turns: (4 - edit.turns) % 4,
                  flip: !edit.flip,
                  crop: { ...crop, x: 1 - crop.x - crop.width },
                });
              }}
              disabled={!image}
            />
            <select
              className={cx('lipikit-native-select')}
              aria-label={t('image.shape')}
              value={shape}
              disabled={!image}
              onChange={(event) => {
                const next = event.target.value as Shape;
                setShape(next);
                setCrop(cropFor(next, edit.turns));
              }}
            >
              {Object.keys(SHAPES).map((key) => (
                <option key={key} value={key}>
                  {key === 'free' || key === 'original' ? t(`image.shape.${key}`) : key}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              disabled={unchanged}
              onClick={() => {
                setEdit(NO_EDIT);
                setShape('free');
              }}
            >
              {t('image.reset')}
            </Button>
          </div>
          <div className={cx('lipikit-crop')}>
            <div
              ref={stage}
              className={cx('lipikit-crop-stage')}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              role="presentation"
            >
              <canvas ref={canvas} className={cx('lipikit-crop-picture')} />
              {image ? (
                // A box to move and size, by pointer or by the arrow keys.
                <div
                  className={cx('lipikit-crop-box')}
                  data-crop="move"
                  role="application"
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                  tabIndex={0}
                  aria-label={t('image.cropArea')}
                  aria-describedby="lipikit-crop-help"
                  onKeyDown={onKeyDown}
                  style={{
                    left: percent(edit.crop.x),
                    top: percent(edit.crop.y),
                    width: percent(edit.crop.width),
                    height: percent(edit.crop.height),
                  }}
                >
                  {CORNERS.map((corner) => (
                    <span
                      key={corner}
                      aria-hidden="true"
                      data-crop={corner}
                      className={cx('lipikit-crop-handle', `lipikit-crop-${corner}`)}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <p id="lipikit-crop-help" className={cx('lipikit-hint')}>
            {t('image.cropHelp')}
          </p>
          <p className={cx('lipikit-hint')} aria-live="polite">
            {size ? t('image.size', size) : null}
          </p>
        </div>
      )}
      <div className={cx('lipikit-actions')}>
        <span className={cx('lipikit-spacer')} />
        <Button variant="outline" onClick={onClose}>
          {t('dialog.cancel')}
        </Button>
        <Button variant="primary" disabled={unchanged || saving} onClick={() => void apply()}>
          {t('dialog.apply')}
        </Button>
      </div>
    </Dialog>
  );
}
