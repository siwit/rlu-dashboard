import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/rlu-dashboard/',
  envDir: 'src/environments',
  server: {
    port: 5173,
    proxy: {
      '/rlu-dashboard/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
