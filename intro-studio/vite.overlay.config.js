import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  build: {
    outDir: path.resolve(__dirname, '../assets'),
    emptyOutDir: false,
    lib: {
      entry: path.resolve(__dirname, 'src/overlayEntry.js'),
      name: 'KlassIntroOverlay',
      formats: ['iife'],
      fileName: () => 'intro-overlay.js'
    },
    rollupOptions: {
      output: {
        assetFileNames: 'intro-overlay.[ext]'
      }
    }
  }
});
