import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  base: './', // relative asset paths: works at the site root and under github.io/<repo>/
  envDir: '..', // read the single .env at the project root (only VITE_* vars reach the browser)
  server: { port: 5173 },
});
