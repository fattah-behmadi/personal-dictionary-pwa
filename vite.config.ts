import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  resolve: {alias: {events: 'events/'}},
  build: {rollupOptions: {output: {manualChunks: {database: ['pouchdb-browser'],react: ['react','react-dom'],validation: ['zod','minisearch']}}}},
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icon-192.png', 'icon-512.png', '.nojekyll'],
    manifest: {
      name: 'Personal English Lexicon', short_name: 'Lexicon', description: 'Your personal English library, available offline.',
      theme_color: '#881337', background_color: '#F9F7F5', display: 'standalone', start_url: './', scope: './',
      icons: [{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}],
    },
    workbox: {globPatterns: ['**/*.{js,css,html,png,woff2,ico}'], navigateFallback: 'index.html', runtimeCaching: [], cleanupOutdatedCaches: true},
  })],
});
