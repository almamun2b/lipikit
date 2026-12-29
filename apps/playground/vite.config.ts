import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The packages' TypeScript sources, so changes show at once.
  resolve: { conditions: ['@lipikit/source', ...defaultClientConditions] },
  // Loaded only when first used; prepared at the start so the page is not reloaded then.
  optimizeDeps: { include: ['@lipikit/plugin-docx > docx', '@lipikit/plugin-docx > mammoth'] },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 1500 },
});
