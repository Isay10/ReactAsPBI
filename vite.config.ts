import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // El servidor SSE de demo (npm run mock-server) queda en el mismo origen: /api/stream
    proxy: { '/api': 'http://localhost:8787' },
  },
})
