import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const corePrefix = path.join(repoRoot, 'core') + path.sep;
const distCore = path.join(repoRoot, 'dist', 'core') + path.sep;

function useDistCore() {
  return {
    name: 'use-dist-core',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved && resolved.id.startsWith(corePrefix)) {
        const rel = resolved.id.slice(corePrefix.length).replace(/\.ts$/, '.js');
        return distCore + rel;
      }
      return null;
    }
  };
}

export default defineConfig({
  base: '/bayda-maghreb/',
  define: {
    __LOCAL_SOURCES__: 'false'
  },
  plugins: [
    useDistCore(),
    svelte(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'Bayda Lab — مختبر البرمجة باللهجات المغاربية',
        short_name: 'Bayda Lab',
        description: 'بيئة تعليمية لكتابة الخوارزميات باللهجات المغاربية والأمازيغية وتحويلها إلى 7 لغات برمجة (JavaScript وPython وC وC++ وJava وPHP والخوارزميات).',
        theme_color: '#1d4ed8',
        background_color: '#f8fafc',
        display: 'standalone',
        dir: 'rtl',
        lang: 'ar',
        start_url: './',
        scope: './',
        icons: [
          { src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        mode: 'development',
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/^\/bayda-maghreb\/mobile($|\/)/, /^\/bayda-maghreb\/apps\/web-lab\//],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'bayda-packs-cache',
              expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ],
  worker: {
    format: 'es',
    plugins: () => [useDistCore()]
  },
  server: {
    fs: {
      allow: ['../..']
    }
  }
});
