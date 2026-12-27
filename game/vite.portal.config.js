import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist-portal',
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      input: 'src/portal3d.js',
      preserveEntrySignatures: 'strict',
      output: {
        entryFileNames: 'portal3d.js',
        format: 'es'
      }
    }
  }
});
