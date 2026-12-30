import { randomUUID } from 'node:crypto';

import { files } from '../files';

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};
const MAX_SIZE = 5 * 1024 * 1024;

const refuse = (error: string, status: number) => Response.json({ error }, { status });

/** The editor checks files too, but a browser can send anything. Check who is asking here as well. */
export async function POST(request: Request) {
  const type = request.headers.get('content-type') ?? '';
  const extension = EXTENSIONS[type];
  if (!extension) return refuse('Only PNG, JPEG and WebP pictures can be added.', 415);
  if (Number(request.headers.get('content-length')) > MAX_SIZE)
    return refuse('The picture is larger than 5 MB.', 413);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_SIZE) return refuse('The picture is larger than 5 MB.', 413);
  // A name of your own, never the one that was sent.
  const name = `${randomUUID()}.${extension}`;
  files.set(name, { type, bytes });
  return Response.json({ src: `/uploads/${name}` });
}
