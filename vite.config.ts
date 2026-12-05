import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// GitHub Pages serves the project at the custom domain root
// (https://neurosound.singularislabs.com.br/). Local dev and preview also use /.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [svelte()],
  server: {
    port: 5173,
    // Localhost by default; use VITE_DEV_HOST=0.0.0.0 for LAN testing.
    host: process.env.VITE_DEV_HOST || 'localhost'
  },
  build: {
    target: 'es2022'
  }
});
