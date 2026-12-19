import { createFileRoute } from '@tanstack/solid-router'

// Relay only signed bytes. Never expose a generic API proxy or process a delivery here.
async function receive(request: Request) {
  const reply = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } })
  if (process.env.UAITATU_EVENTS !== '1' || !process.env.UAITATU_API_URL || new URL(request.url).search)
    return reply(404)
  const signature = request.headers.get('x-hub-signature-256') ?? ''
  if (!/^sha256=[0-9a-f]{64}$/i.test(signature)) return reply(401)
  const limit = 256 * 1024
  if (Number(request.headers.get('content-length')) > limit) return reply(413)
  const reader = request.body?.getReader()
  if (!reader) return reply(400)
  try {
    const payload = new Uint8Array(limit)
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (size + value.length > limit) {
        await reader.cancel()
        return reply(413)
      }
      payload.set(value, size)
      size += value.length
    }
    const result = await fetch(new URL('/api/github/events', process.env.UAITATU_API_URL), {
      method: 'POST', body: payload.subarray(0, size), redirect: 'error',
      headers: { 'content-type': 'application/json', 'x-hub-signature-256': signature },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
    })
    await result.body?.cancel()
    return reply([202, 401, 413].includes(result.status) ? result.status : 503)
  } catch {
    return reply(503)
  } finally {
    reader.releaseLock()
  }
}

export const Route = createFileRoute('/api/github/events')({
  server: { handlers: { POST: ({ request }) => receive(request) } },
})
