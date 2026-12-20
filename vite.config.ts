import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// base './' damit die App auch unter github.io/<repo>/ funktioniert
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'icon-192.png'],
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,webp,png,svg}'],
        globIgnores: ['meine-woerter.json', 'woerterbuch.json'],
        runtimeCaching: [
          {
            // Wörterbuch nach dem ersten Laden offline verfügbar
            urlPattern: /woerterbuch\.json$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'woerterbuch' },
          },
          {
            // Strichfolgen (KanjiVG) für offline zwischenspeichern
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/gh\/KanjiVG\//,
            handler: 'CacheFirst',
            options: { cacheName: 'kanjivg', expiration: { maxEntries: 3000 } },
          },
        ],
      },
      manifest: {
        name: 'Japanisch lernen',
        short_name: 'Japanisch',
        description: 'Vokabeln, Kanji und Gespräche auf Japanisch',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#fbf5ee',
        theme_color: '#d6455d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: { host: true },
})
