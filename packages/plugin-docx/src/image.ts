/** The kinds of picture a Word file can hold as they are. */
export interface Picture {
  type: 'png' | 'jpg' | 'gif' | 'bmp';
  data: Uint8Array;
  width: number;
  height: number;
}

/** The format and size written at the start of a picture file; null for another format. */
export function readPicture(data: Uint8Array): Picture | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const picture = (type: Picture['type'], width: number, height: number) =>
    width > 0 && height > 0 ? { type, data, width, height } : null;

  if (data.length > 24 && view.getUint32(0) === 0x89504e47)
    return picture('png', view.getUint32(16), view.getUint32(20));
  if (data.length > 10 && view.getUint32(0) === 0x47494638)
    return picture('gif', view.getUint16(6, true), view.getUint16(8, true));
  if (data.length > 26 && view.getUint16(0) === 0x424d)
    return picture('bmp', view.getInt32(18, true), Math.abs(view.getInt32(22, true)));
  if (data.length > 4 && view.getUint16(0) === 0xffd8) {
    // Walk the segments to the frame header, which holds the size.
    let at = 2;
    while (at + 9 < data.length && data[at] === 0xff) {
      const marker = data[at + 1]!;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return picture('jpg', view.getUint16(at + 7), view.getUint16(at + 5));
      at += 2 + view.getUint16(at + 2);
    }
  }
  return null;
}

/** Other formats, such as WebP, drawn again as PNG where the browser can. */
async function asPng(blob: Blob): Promise<Uint8Array | null> {
  if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') return null;
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
}

export type FetchImage = (src: string) => Promise<Blob>;

const fetchBlob: FetchImage = async (src) => {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${response.status} for ${src}`);
  return response.blob();
};

/** The picture behind an address; null when it can't be fetched or read. */
export async function loadPicture(src: string, fetchImage = fetchBlob): Promise<Picture | null> {
  try {
    const blob = await fetchImage(src);
    const picture = readPicture(new Uint8Array(await blob.arrayBuffer()));
    if (picture) return picture;
    const png = await asPng(blob);
    return png && readPicture(png);
  } catch {
    return null;
  }
}
