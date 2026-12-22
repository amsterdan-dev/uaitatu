import { createFileRoute } from '@tanstack/solid-router'

export const Route = createFileRoute('/health')({
  server: {
    handlers: {
      GET: async () => {
        const headers = { 'cache-control': 'no-store' }
        try {
          const url = new URL('/health', process.env.UAITATU_API_URL)
          const api = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(3000) })
          await api.body?.cancel()
          if (api.status === 200) return new Response('ok', { headers })
        } catch {
          // Do not disclose internal addresses, credentials or exception details.
        }
        return new Response(null, { status: 503, headers })
      },
    },
  },
})
