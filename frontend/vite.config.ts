import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const proxy = {
  '/api': {
    // Docker использует имя сервиса. При запуске через npm API работает на ноутбуке.
    target: process.env.LITECODE_API_TARGET || 'http://127.0.0.1:1111',
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react()],
  server: { port: 5174, strictPort: true, proxy },
  preview: { port: 5174, strictPort: true, proxy },
})
