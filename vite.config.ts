import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Prevent Vite from traversing parent directories outside the repo for PostCSS configs.
  css: {
    postcss: {
      plugins: [],
    },
  },
});
