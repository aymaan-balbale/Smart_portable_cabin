import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // GitHub Pages project site: https://aymaan-balbale.github.io/Smart_portable_cabin/
  // All built assets are prefixed with this path so they don't 404.
  base: '/Smart_portable_cabin/',

  server: {
    host: true,   // bind to 0.0.0.0 so tunnel/LAN connections work
    port: 3000,
    allowedHosts: [
      '.loca.lt',
      '.ngrok-free.app',
      '.ngrok.io',
    ],
    // Dev-only proxy: forwards /api requests to local Flask.
    // This proxy only runs during `npm run dev` — it does NOT exist in the
    // production build (which is a static bundle served by GitHub Pages).
    // In production, api.js reads VITE_API_URL from .env.production and
    // makes direct HTTPS requests to the ngrok endpoint instead.
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
