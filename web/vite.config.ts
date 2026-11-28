import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '^/api(?:[/?]|$)':
        process.env.FIT_LOG_API_ORIGIN ?? 'http://127.0.0.1:3000',
    },
  },
});
