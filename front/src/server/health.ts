// Only the calling server's own process is required for liveness.
export function live() {
  return new Response('ok', { headers: { 'cache-control': 'no-store' } })
}

// Preserve the old upstream path for deployments that still use /health.
export async function checkApi(path: '/health' | '/health/ready', request: Request) {
  try {
    const url = new URL(path, process.env.UAITATU_API_URL)
    const api = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(3000)]),
    })
    await api.body?.cancel()
    if (api.status === 200) return live()
  } catch {
    // Keep private addresses, provider responses and diagnostics off the public endpoint.
  }
  return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } })
}
