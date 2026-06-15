import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // honor a harness-assigned port (PORT env) so multiple sessions can run
  // dev servers side by side; default Vite behavior otherwise
  server: process.env.PORT ? { port: Number(process.env.PORT), strictPort: false } : undefined,
  build: {
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'index.html'),
        site: resolve(__dirname, 'site/index.html'),
      },
      output: {
        // the template library is by far the largest module group — keep it
        // out of the main chunk so editor code loads/caches independently
        manualChunks(id: string) {
          if (id.includes('templates' + '/categories/') || id.includes('templates\\categories\\')) return 'template-library';
          return undefined;
        },
      },
    },
  },
  test: {
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
  },
})
