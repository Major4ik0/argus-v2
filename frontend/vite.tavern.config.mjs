import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: fileURLToPath(new URL('../tavern/public', import.meta.url)),
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/tavern/client.jsx', import.meta.url)),
      name: 'TavernReactBundle',
      formats: ['iife'],
      fileName: () => 'react-client.js',
    },
  },
});
