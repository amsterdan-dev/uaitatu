import { createFileRoute } from '@tanstack/solid-router'

// Transport only. The API generates and validates state, PKCE and the exact return URI.
async function github(request: Request, action: string) {
  const start = action === 'start' && request.method === 'POST'
  const callback = action === 'callback' && request.method === 'GET'
  if (!start && !callback) return new Response(null, { status: 404 })
  const headers = new Headers({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' })
  const fail = () => {
    headers.set('location', '/?login=erro')
    return new Response(null, { status: 303, headers })
  }
  try {
    const url = new URL('/auth/github/' + action, process.env.UAITATU_API_URL || 'http://127.0.0.1:5080')
    const forwarded = new Headers()
    if (start) forwarded.set('origin', request.headers.get('origin') ?? '')
    if (callback) {
      url.search = new URL(request.url).search
      const cookies = (request.headers.get('cookie') ?? '').split(';').map(c => c.trim())
        .filter(c => c.startsWith('uaitatu.oauth.'))
      forwarded.set('cookie', cookies.join('; '))
    }
    const result = await fetch(url, {
      method: request.method, headers: forwarded, redirect: 'manual', signal: AbortSignal.timeout(35_000),
    })
    const location = result.headers.get('location')
    if (result.status !== 302 || !location) return fail()
    if (start ? !location.startsWith('https://github.com/login/oauth/authorize?')
      : location !== '/' && location !== '/?login=erro') return fail()
    headers.set('location', location)
    for (const cookie of result.headers.getSetCookie()) {
      if (cookie.startsWith('uaitatu.oauth.') || cookie.startsWith('uaitatu.identity=')) headers.append('set-cookie', cookie)
    }
    return new Response(null, { status: 303, headers })
  } catch {
    return fail()
  }
}

export const Route = createFileRoute('/auth/github/$action')({
  server: {
    handlers: {
      GET: ({ request, params }) => github(request, params.action),
      POST: ({ request, params }) => github(request, params.action),
    },
  },
})
