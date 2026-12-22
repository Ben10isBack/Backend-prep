import { defineConfig } from 'vite'
export default defineConfig({
  resolve: { preserveSymlinks: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 2800 },
  server: { fs: { strict: true, allow: ['apps/web', 'packages/contracts', 'node_modules'] } },
  optimizeDeps: { exclude: ['monaco-editor'] },
})
