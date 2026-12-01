import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Proxy /api -> Spring Boot (8080): khong can CORS va cookie Session hoat dong nhu cung origin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // sockjs-client tham chieu `global` (Node); map sang globalThis tren browser
  define: {
    global: 'globalThis',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
      // SockJS/STOMP realtime notifications (giu cookie Session)
      '/ws': { target: 'http://localhost:8080', changeOrigin: true, ws: true },
    },
  },
})
