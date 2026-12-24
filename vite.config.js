import { defineConfig } from 'vite'
// Relative paths and steady file names, so the build works from any folder on any static host.
export default defineConfig({
  base: './',
  build: { target: ['es2020', 'safari15'], chunkSizeWarningLimit: 2000, assetsInlineLimit: 0, modulePreload: false, rollupOptions: { output: { entryFileNames: 'assets/game.js', assetFileNames: 'assets/[name][extname]' } } },
})
