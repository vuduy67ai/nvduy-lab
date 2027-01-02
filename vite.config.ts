import { publicMetadata } from './scripts/public-metadata'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react(), publicMetadata()],
  test: { include: ['tests/**/*.test.ts'] },
  build: { target: 'es2022' },
})
