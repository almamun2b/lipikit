import { uploads } from '@lipikit/example-shared/uploads';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), uploads()],
  server: { port: 5175, strictPort: true },
  preview: { port: 5175, strictPort: true },
});
