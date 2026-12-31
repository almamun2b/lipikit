import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

import { uploads } from '@lipikit/example-shared/uploads';

export default defineConfig({
  plugins: [react(), uploads()],
  resolve: { conditions: ['@lipikit/source', ...defaultClientConditions] },
  // Loaded only when first used; prepared at the start so the page is not reloaded then.
  optimizeDeps: { include: ['@lipikit/plugin-docx > docx', '@lipikit/plugin-docx > mammoth'] },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 1500 },
});
