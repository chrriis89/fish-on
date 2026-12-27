import { defineConfig } from 'vite'
// Relative paths, so the build works from any folder on any static host. File names carry a hash of their content, so an update never mixes with cached files.
export default defineConfig({
  base: './',
  build: { target: ['es2020', 'safari15'], chunkSizeWarningLimit: 2000, assetsInlineLimit: 0, modulePreload: false, rollupOptions: { output: { entryFileNames: 'assets/game-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' } } },
})
