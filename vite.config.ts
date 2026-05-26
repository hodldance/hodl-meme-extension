import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

const target = process.env.BUILD_TARGET;

export default defineConfig({
  plugins: !target ? [react()] : [],
  build: target ? {
    lib: {
      entry: resolve(__dirname,
        target === 'content'     ? 'src/content/content.ts'         :
        target === 'injected'    ? 'src/content/injected.ts'        :
        target === 'background'  ? 'src/background/background.ts'   :
        'src/content/content.ts'
      ),
      name: 'HodlExt',
      fileName: () => `${target}.js`,
      formats: ['iife'],
    },
    outDir: 'dist',
    emptyOutDir: false,
    assetsInlineLimit: 1_000_000,
    rollupOptions: {
      output: { assetFileNames: 'assets/[name][extname]' }
    }
  } : {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html') },
      output: {
        entryFileNames: '[name].js',
        assetFileNames: 'assets/[name][extname]',
      }
    }
  }
});
