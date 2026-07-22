import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // Forward /api/* → http://localhost:8000/api/*
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Forward /ledger/* → http://localhost:8000/ledger/*
      '/ledger': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Forward /audit/* → http://localhost:8000/audit/*
      '/audit': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Forward /health → http://localhost:8000/health
      '/health': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Forward /ws/* → http://localhost:8000/ws/*
      '/ws': {
        target: 'ws://localhost:8000',
        changeOrigin: true,
        ws: true,
      },
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react']
        }
      }
    }
  }
})
