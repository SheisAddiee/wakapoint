import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

// Landing CSS references these files by absolute URL from public/. Missing files
// previously produced a blank hero with no build or console error.
export const REQUIRED_PUBLIC_ASSETS = [
  'public/images/desktop-hero.jpg',
  'public/images/mobile-hero.jpg',
];

function verifyRequiredAssets() {
  const missing = REQUIRED_PUBLIC_ASSETS.filter(file => !existsSync(resolve(rootDir, file)));
  if (missing.length) {
    throw new Error(
      `WakaPoint is missing required static asset${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. ` +
      'Restore the files under public/images/ (see docs/ASSETS.md) before building or starting the dev server.'
    );
  }
}

export default defineConfig(() => {
  verifyRequiredAssets();
  return {
    plugins: [
      {
        name: 'wakapoint-verify-required-assets',
        buildStart() { verifyRequiredAssets(); },
        configureServer() { verifyRequiredAssets(); },
      },
      react(),
      tailwindcss(),
    ],
    optimizeDeps: { entries: ['index.html'] },
    cacheDir: process.env.WAKAPOINT_VITE_CACHE_DIR || 'node_modules/.vite',
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      strictPort: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
