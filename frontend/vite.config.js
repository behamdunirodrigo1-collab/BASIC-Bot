import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O proxy mantém frontend e API na mesma origem durante o desenvolvimento.
// Assim o cookie de sessão (HttpOnly) funciona sem CORS e sem expor tokens ao React.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: false,
      },
      '/auth': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
