import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // No environment variable is required by the browser. Avoid exposing VITE_* or server configuration.
  envPrefix: [],
  server: {
    host: '127.0.0.1', port: 3000, strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: false } },
  },
  build: { outDir: 'build', sourcemap: false, rollupOptions: { input: { main: 'index.html', demo: 'starter-demo.html' } } },
  test: { globals: true, environment: 'jsdom', setupFiles: ['./src/setupTests.js'] },
});
