import { files } from '../../files';

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = files.get((await params).name);
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.bytes, {
    headers: { 'content-type': file.type, 'x-content-type-options': 'nosniff' },
  });
}
