import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// /api goes to tasca.lumen, without the /api prefix. e2e tests point it at a
// separate API (TASCA_API_URL, see tests/e2e/run.sh).
const proxy = {
  '/api': {
    target: process.env.TASCA_API_URL || 'http://localhost/',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // Our imports name components without the .vue extension.
    extensions: ['.mjs', '.js', '.json', '.vue'],
  },
  server: { port: 8080, strictPort: true, proxy },
  preview: { port: 8080, strictPort: true, proxy },
  build: {
    outDir: 'dist',
    // Browsers with ES modules (Vite's default needs Safari 16.4+/Chrome 111+;
    // Vue CLI also built a legacy bundle for older ones).
    target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
    chunkSizeWarningLimit: 4000,
    // Libraries in their own chunk, so browsers keep it cached across our deploys.
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/unit/**/*.spec.js'],
  },
});
