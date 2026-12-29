/** What was done to a picture. Turns come first, then the flip, then the crop. */
export interface ImageEdit {
  /** Quarter turns clockwise, 0 to 3. */
  turns: number;
  /** Mirrored left to right. */
  flip: boolean;
  /** The part that is kept, as fractions of the turned picture. */
  crop: CropBox;
}

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FULL_CROP: CropBox = { x: 0, y: 0, width: 1, height: 1 };
export const NO_EDIT: ImageEdit = { turns: 0, flip: false, crop: FULL_CROP };

/** A crop is at least this part of a side. */
export const MIN_CROP = 0.05;

const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The box, kept inside the picture. */
export function fitCrop({ x, y, width, height }: CropBox): CropBox {
  const w = between(width, MIN_CROP, 1);
  const h = between(height, MIN_CROP, 1);
  return { x: between(x, 0, 1 - w), y: between(y, 0, 1 - h), width: w, height: h };
}

/**
 * The largest box of this shape (width / height, in pixels) in the middle of a picture.
 */
export function cropToRatio(ratio: number, width: number, height: number): CropBox {
  const own = width / height;
  const w = ratio < own ? ratio / own : 1;
  const h = ratio < own ? 1 : own / ratio;
  return { x: (1 - w) / 2, y: (1 - h) / 2, width: w, height: h };
}

/** The size of the picture after its turns. */
export const turnedSize = (width: number, height: number, turns: number) =>
  turns % 2 ? { width: height, height: width } : { width, height };

/** The pixels of the finished picture. */
export function editedSize(width: number, height: number, { turns, crop }: ImageEdit) {
  const turned = turnedSize(width, height, turns);
  return {
    width: Math.max(1, Math.round(turned.width * crop.width)),
    height: Math.max(1, Math.round(turned.height * crop.height)),
  };
}

/** Draws the turned and flipped picture into the canvas, which takes its size times `scale`. */
export function drawTurned(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource & { width: number; height: number },
  { turns, flip }: Pick<ImageEdit, 'turns' | 'flip'>,
  scale = 1,
) {
  const size = turnedSize(image.width, image.height, turns);
  canvas.width = Math.max(1, Math.round(size.width * scale));
  canvas.height = Math.max(1, Math.round(size.height * scale));
  const draw = canvas.getContext('2d');
  if (!draw) return;
  draw.translate(canvas.width / 2, canvas.height / 2);
  draw.scale(flip ? -scale : scale, scale);
  draw.rotate((turns * Math.PI) / 2);
  draw.drawImage(image, -image.width / 2, -image.height / 2);
}

/** A still can't stand for a moving picture, and a drawing would stop being one. */
const NOT_EDITABLE = /^image\/(?:gif|svg)/;

export const canEditImage = (src: string) =>
  !/\.(?:gif|svg)(?:[?#]|$)/i.test(src) && !/^data:image\/(?:gif|svg)/i.test(src);

export interface EditableImage {
  image: HTMLImageElement;
  type: 'image/jpeg' | 'image/png' | 'image/webp';
  release: () => void;
}

/**
 * The picture at `src`, ready to be drawn and saved. `null` when its host does not let this page
 * read it (no CORS header), or when it is not a still picture.
 */
export async function loadForEdit(src: string): Promise<EditableImage | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith('image/') || NOT_EDITABLE.test(blob.type)) return null;
    const url = URL.createObjectURL(blob);
    const release = () => {
      URL.revokeObjectURL(url);
    };
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      release();
      return null;
    }
    const type = blob.type === 'image/jpeg' || blob.type === 'image/webp' ? blob.type : 'image/png';
    return { image, type, release };
  } catch {
    return null;
  }
}

const ENDING = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

/** The finished picture as a new file, or `null` when the browser can't draw one that big. */
export async function editedFile(
  { image, type }: EditableImage,
  edit: ImageEdit,
  name: string,
): Promise<File | null> {
  const turned = document.createElement('canvas');
  drawTurned(turned, image, edit);
  const canvas = document.createElement('canvas');
  const size = editedSize(image.width, image.height, edit);
  canvas.width = size.width;
  canvas.height = size.height;
  canvas
    .getContext('2d')
    ?.drawImage(
      turned,
      edit.crop.x * turned.width,
      edit.crop.y * turned.height,
      size.width,
      size.height,
      0,
      0,
      size.width,
      size.height,
    );
  const blob = await new Promise<Blob | null>((done) => {
    canvas.toBlob(done, type, 0.92);
  });
  if (!blob) return null;
  const base = name.replace(/\.[^.]*$/, '') || 'picture';
  return new File([blob], `${base}.${ENDING[type]}`, { type: blob.type });
}
