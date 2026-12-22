import { defineConfig } from 'vite';
// relative paths: the build runs from any subfolder or inside an iframe
// docs/ is the folder GitHub Pages serves: build, commit and push main to publish
export default defineConfig({ base: './', build: { outDir: 'docs', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 } });
