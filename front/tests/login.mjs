// Run inside the development front container. Never follow the external authorization redirect.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

const origin = process.argv[2] || 'http://localhost:3001'
const request = (path, options = {}) => fetch('http://127.0.0.1:3001' + path, {
  ...options, redirect: 'manual', signal: AbortSignal.timeout(60000),
})

async function waitForFront() {
  for (let tries = 0; ; tries++) {
    try { return await request('/') }
    catch (error) {
      if (tries >= 30 || error.cause?.code !== 'ECONNREFUSED') throw error
      await delay(1000)
    }
  }
}

const page = await waitForFront()
assert.equal(page.status, 200)
assert.match(page.headers.get('cache-control') || '', /no-store/)
const html = await page.text()
assert.ok(html.includes('Entrar com GitHub') && html.includes('Experimentar o UaiTatu'))

const start = await request('/auth/github/start', { method: 'POST', headers: { origin } })
assert.equal(start.status, 303)
assert.equal(start.headers.get('referrer-policy'), 'no-referrer')
const link = new URL(start.headers.get('location'), origin)
assert.equal(link.origin + link.pathname, 'https://github.com/login/oauth/authorize')
assert.equal(link.searchParams.get('redirect_uri'), origin + '/auth/github/callback')
assert.equal(link.searchParams.get('code_challenge_method'), 'S256')
assert.ok(link.searchParams.get('state'))
assert.ok(!link.searchParams.has('client_secret'))
const correlation = start.headers.get('set-cookie')
assert.ok(correlation?.startsWith('uaitatu.oauth.'))
const denied = await request('/auth/github/callback?error=access_denied&state=' + encodeURIComponent(link.searchParams.get('state')), {
  headers: { cookie: correlation.split(';')[0] },
})
assert.equal(denied.status, 303)
assert.equal(denied.headers.get('location'), '/?login=erro')
assert.ok(denied.headers.get('set-cookie')?.includes('expires=Thu, 01 Jan 1970'))
assert.ok((await (await request('/?login=erro')).text()).includes('Não foi possível concluir o login'))
const foreign = await request('/auth/github/start', { method: 'POST', headers: { origin: 'https://invalido.example' } })
assert.equal(foreign.headers.get('location'), '/?login=erro')
console.log('Entrada, redirecionamento, recusa e origem verificados.')
