import {
  COLOR_FORMATS,
  formatColor,
  hexToHsv,
  hsvToHex,
  parseColor,
  type ColorFormat,
  type Hsv,
} from '@lipikit/core';
import {
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';
import { Button } from '../ui/button';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Saturation left to right, brightness bottom to top. Arrows move by 1%, by 10% with Shift. */
function Area({ color, onChange }: { color: Hsv; onChange: (color: Hsv) => void }) {
  const { t, cx } = useLipikit();
  const at = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onChange({
      ...color,
      s: clamp((event.clientX - box.left) / box.width),
      v: clamp(1 - (event.clientY - box.top) / box.height),
    });
  };
  const s = Math.round(color.s * 100);
  const v = Math.round(color.v * 100);
  const move = (event: KeyboardEvent) => {
    const by = event.shiftKey ? 0.1 : 0.01;
    const step = {
      ArrowRight: [by, 0],
      ArrowLeft: [-by, 0],
      ArrowUp: [0, by],
      ArrowDown: [0, -by],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const [ds = 0, dv = 0] = step;
    onChange({ ...color, s: clamp(color.s + ds), v: clamp(color.v + dv) });
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t('color.area')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={s}
      aria-valuetext={t('color.areaValue', { s, v })}
      className={cx('lipikit-color-area')}
      style={{ '--lipikit-hue': String(Math.round(color.h)) } as CSSProperties}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        at(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) at(event);
      }}
      onKeyDown={move}
    >
      <span
        aria-hidden="true"
        className={cx('lipikit-color-thumb')}
        style={{ left: `${s}%`, bottom: `${v}%` }}
      />
    </div>
  );
}

type EyeDropperApi = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropper = () => (window as unknown as { EyeDropper?: EyeDropperApi }).EyeDropper;
const never = () => () => undefined;

/** Takes a colour from anywhere on the screen, in the browsers that can. */
function EyeDropper({ onPick }: { onPick: (color: string) => void }) {
  const { t } = useLipikit();
  const supported = useSyncExternalStore(
    never,
    () => eyeDropper() !== undefined,
    () => false,
  );
  if (!supported) return null;
  return (
    <Button
      variant="plain"
      aria-label={t('color.eyedropper')}
      title={t('color.eyedropper')}
      onClick={() => {
        const Api = eyeDropper();
        if (!Api) return;
        // Esc rejects: nothing was picked.
        new Api().open().then(
          (result) => {
            const color = parseColor(result.sRGBHex);
            if (color) onPick(color);
          },
          () => undefined,
        );
      }}
    >
      <Icon name="eyedropper" />
    </Button>
  );
}

/** Any colour: by its area and hue, from the screen, or typed as HEX, RGB or HSL. */
export function ColorPicker({
  value,
  onChange,
  onSubmit,
}: {
  /** `#rrggbb` */
  value: string;
  /** Gets null while what is typed isn't a colour yet. */
  onChange: (value: string | null) => void;
  onSubmit: () => void;
}) {
  const { t, cx } = useLipikit();
  // Grey and black have no hue of their own, so it is kept here.
  const [color, setColor] = useState(() => hexToHsv(value));
  const [format, setFormat] = useState<ColorFormat>('hex');
  const [draft, setDraft] = useState<string | null>(null);

  const choose = (next: Hsv) => {
    setColor(next);
    setDraft(null);
    onChange(hsvToHex(next));
  };
  const invalid = draft !== null && !parseColor(draft);

  return (
    <>
      <Area color={color} onChange={choose} />
      <div className={cx('lipikit-row')}>
        <input
          type="range"
          min={0}
          max={359}
          value={Math.round(color.h) % 360}
          aria-label={t('color.hue')}
          className={cx('lipikit-hue')}
          onChange={(event) => {
            choose({ ...color, h: Number(event.target.value) });
          }}
        />
        <EyeDropper
          onPick={(hex) => {
            choose(hexToHsv(hex));
          }}
        />
      </div>
      <div className={cx('lipikit-row')}>
        <select
          className={cx('lipikit-native-select')}
          aria-label={t('color.format')}
          value={format}
          onChange={(event) => {
            setFormat(event.target.value as ColorFormat);
            setDraft(null);
            onChange(hsvToHex(color));
          }}
        >
          {COLOR_FORMATS.map((each) => (
            <option key={each} value={each}>
              {each.toUpperCase()}
            </option>
          ))}
        </select>
        <Field
          label={t('color.value')}
          hideLabel
          spellCheck={false}
          value={draft ?? formatColor(value, format)}
          error={invalid ? formatColor('#d9363e', format) : undefined}
          onChange={(event) => {
            const text = event.target.value;
            const next = parseColor(text);
            setDraft(text);
            if (next) setColor(hexToHsv(next));
            onChange(next);
          }}
          onKeyDown={(event) => {
            if (!isEnter(event)) return;
            event.preventDefault();
            onSubmit();
          }}
        />
      </div>
    </>
  );
}
