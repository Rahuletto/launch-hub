import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwind()],
  logLevel: 'warn',
  build: {
    outDir: '../../dist/client',
    emptyOutDir: false,
    sourcemap: true,
    rollupOptions: {
      input: {
        splash: 'splash.html',
        home: 'home.html',
        explore: 'explore.html',
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name][extname]',
        sourcemapFileNames: '[name].js.map',
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['react-icons'],
        },
      },
    },
  },
});
