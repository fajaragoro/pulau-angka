import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Versi baru memasang dirinya otomatis (cocok dengan versi lama yang sudah dipakai pengguna),
      // tapi halaman hanya dimuat ulang di layar loading: pendaftaran manual di src/boot.ts.
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], skipWaiting: true, clientsClaim: true },
      manifest: {
        name: 'Pulau Angka — Hafal Perkalian 1–10 dalam 30 Hari',
        short_name: 'Pulau Angka',
        description: 'Program 30 hari, 3 menit sehari, agar anak hafal perkalian 1–10.',
        lang: 'id',
        theme_color: '#0F8F8A',
        background_color: '#FFF3DC',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
