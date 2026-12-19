import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/solid-start/plugin/vite'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'

export default defineConfig({
  server: { host: '127.0.0.1' },
  plugins: [tailwindcss(), tanstackStart(), nitro({
    routeRules: {
      '/**': {
        headers: {
          'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        },
      },
    },
  }), solid({ ssr: true })],
})
