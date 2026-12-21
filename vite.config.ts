import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // Le build tient dans un seul index.html : il s'ouvre par double-clic, sans serveur.
  plugins: [
    react(),
    viteSingleFile({
      overrideConfig: {
        base: process.env.GITHUB_PAGES === 'true' ? '/app_anglais/' : './',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
