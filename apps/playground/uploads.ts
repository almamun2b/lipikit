import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

import type { Connect, Plugin } from 'vite';

/** Keeps sent files in memory and gives them an address, as a site's own upload route would. */
export function uploads(): Plugin {
  const files = new Map<string, { type: string; bytes: Buffer }>();
  const route: Connect.NextHandleFunction = (request, response, next) => {
    if (request.method === 'POST') {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        const name = new URL(request.url ?? '/', 'http://localhost').searchParams.get('name') ?? '';
        const id = `${randomUUID()}${extname(name)}`;
        const type = request.headers['content-type'] ?? 'application/octet-stream';
        files.set(`/${id}`, { type, bytes: Buffer.concat(chunks) });
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify({ id, src: `/uploads/${id}` }));
      });
      return;
    }
    const file = files.get(request.url ?? '');
    if (!file) {
      next();
      return;
    }
    response.setHeader('content-type', file.type);
    response.end(file.bytes);
  };
  return {
    name: 'playground-uploads',
    configureServer: ({ middlewares }) => void middlewares.use('/uploads', route),
    configurePreviewServer: ({ middlewares }) => void middlewares.use('/uploads', route),
  };
}
