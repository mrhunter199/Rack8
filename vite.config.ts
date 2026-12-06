import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

/**
 * Resolves optional local AI Studio preview fallback when VITE_FIREBASE_*
 * environment variables are not explicitly provided (e.g. local preview before
 * configuring .env.local). firebase-applet-config.json is gitignored and never
 * committed to GitHub.
 */
function loadLocalFirebaseDefines(mode: string): Record<string, string> {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const hasExplicitEnv = Boolean(
    env.VITE_FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY
  );
  if (hasExplicitEnv) {
    return {};
  }

  const localConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (!fs.existsSync(localConfigPath)) {
    return {};
  }

  try {
    const raw = fs.readFileSync(localConfigPath, 'utf-8');
    const cfg = JSON.parse(raw) as Record<string, unknown>;
    const str = (key: string) => (typeof cfg[key] === 'string' ? cfg[key] : '');
    return {
      'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(str('apiKey')),
      'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(str('authDomain')),
      'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(str('projectId')),
      'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(str('storageBucket')),
      'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(str('messagingSenderId')),
      'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify(str('appId')),
      'import.meta.env.VITE_FIREBASE_DATABASE_ID': JSON.stringify(str('firestoreDatabaseId') || '(default)'),
      'import.meta.env.VITE_FIREBASE_MEASUREMENT_ID': JSON.stringify(str('measurementId')),
    };
  } catch {
    return {};
  }
}

export default defineConfig(({mode}) => {
  return {
    base: './',
    define: loadLocalFirebaseDefines(mode),
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'Rack8 — 8-Ball Pool Tracker',
          short_name: 'Rack8',
          description:
            'Minimalist mobile-first 8-ball pool tracker with Elo rankings, color winrates, and offline Firestore sync.',
          theme_color: '#0D1311',
          background_color: '#0D1311',
          display: 'standalone',
          start_url: './',
          scope: './',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: 'index.html',
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so unbundled assets still resolve in
      // production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
