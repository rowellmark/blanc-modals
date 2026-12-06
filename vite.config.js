import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  root: process.cwd(),
  build: {
    outDir: 'assets/dist',
    emptyOutDir: false,
    manifest: true,
    rollupOptions: {
      input: {
        'admin/editor-sidebar': path.resolve(__dirname, 'assets/src/admin/js/editor-sidebar.js'),
        'frontend/modal': path.resolve(__dirname, 'assets/src/frontend/js/modal.js'),
        'frontend/blanc-modal': path.resolve(__dirname, 'assets/src/frontend/scss/modal.scss'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name][extname]',
      },
    }
  },
  css: {
    preprocessorOptions: {
      scss: {}
    }
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
