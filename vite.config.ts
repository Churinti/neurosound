import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// GitHub Pages serves the project from /neurosound/. Local dev and preview
// stay at /, and CI builds for Pages by setting BASE_PATH=/neurosound/.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [svelte()],
  server: {
    port: 5173,
    host: true
  },
  build: {
    target: 'es2022'
  }
});
