import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Nest gateway. The browser never talks to it directly: Vite forwards the
// calls, so everything is same-origin and no CORS setup is needed in dev.
const GATEWAY_URL = process.env.GATEWAY_URL ?? 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/chat': GATEWAY_URL,
      '/plots': GATEWAY_URL,
    },
  },
})
