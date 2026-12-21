import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base so the app works at both "/" and "/<repo>/" (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react()],
});
