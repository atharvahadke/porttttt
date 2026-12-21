import wasm from 'vite-plugin-wasm'
import { readFileSync } from 'node:fs'
import { marked } from 'marked'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readerHtml, esc } from './src/content/sections'
import { profile } from './src/content/profile'
import { interfaceHTML } from './src/ui/shell'

const preview = process.env.CODEX_PREVIEW_HOST
export default defineConfig({
  base: './',
  optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  plugins: [
    wasm(),
    {
      name: 'pre-render-portfolio',
      transformIndexHtml: {
        order: 'pre',
        handler: html =>
          html
            .replace('<!--GAME-->', () => interfaceHTML())
            .replace('<!--READER-->', () => readerHtml())
            .replace('<!--CREDITS-->', () =>
              marked.parse(readFileSync('ASSETS.md', 'utf8').replaceAll('(./public/', '(./'), { async: false })
            )
            .replaceAll('__TITLE__', () => esc(profile.title + ' — ' + profile.name))
            .replaceAll('__NAME__', () => esc(profile.name))
      }
    }
  ],
  preview: { allowedHosts: preview ? [preview] : [] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        portfolio: resolve('portfolio.html'),
        credits: resolve('credits.html')
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('node_modules/@dimforge/')) return 'physics'
        }
      }
    }
  }
})
