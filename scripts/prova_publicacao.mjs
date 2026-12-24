import { createHmac } from 'node:crypto'
import { get } from 'node:https'

const railway = process.argv.includes('--railway')
const origin = railway ? 'https://uaitatu.example.invalid' : 'https://localhost'
const front = railway ? 'http://127.0.0.1:3491' : 'http://127.0.0.1:3001'
const api = railway ? 'http://api.railway.internal:8391' : 'http://back:8080'
const hook = '/api/github/events'
function check(ok, label) {
  if (!ok) throw new Error('Falha: ' + label)
}
async function request(url, expected, options = {}) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(9000), ...options })
  check(response.status === expected, new URL(url).pathname + ' HTTP ' + response.status)
  return response
}
// Exercise the public and private contracts independently, including while a dependency is down.
const dbDown = process.argv.includes('--db-down')
const apiDown = process.argv.includes('--api-down')
for (const url of apiDown ? [front] : [api, front]) {
  const legacy = !railway && url === api
  const ready = dbDown || apiDown ? 503 : 200
  const compatible = apiDown || (dbDown && railway) ? 503 : 200
  for (const [path, expected] of [['/health/live', 200], ['/health/ready', ready], ['/health', compatible]]) {
    const response = await request(url + path, expected)
    const body = expected === 503 ? '' : legacy && path === '/health' ? 'Healthy' : 'ok'
    check(await response.text() === body, 'corpo de saude ' + path)
    check(response.headers.get('cache-control')?.includes('no-store'), 'cache de saude ' + path)
    check(!response.headers.has('set-cookie'), 'cookie de saude ' + path)
  }
}
if (apiDown || dbDown || process.argv.includes('--health-only')) process.exit(0)

const home = await request(front + '/', 200)
check((await home.text()).includes('Entrar com GitHub'), 'entrada')
check(home.headers.get('referrer-policy') === 'no-referrer' &&
  home.headers.get('x-content-type-options') === 'nosniff', 'cabecalhos')
await request(front + '/api/session', 404)
const start = origin => request(front + '/auth/github/start', 303, { method: 'POST', headers: { origin } })
const response = await start(origin)
const location = new URL(response.headers.get('location'), origin)
check(location.origin === 'https://github.com' &&
  location.searchParams.get('redirect_uri') === origin + '/auth/github/callback', 'OAuth')
check(/; secure/i.test(response.headers.get('set-cookie')), 'cookie')
check((await start('https://outro.invalid')).headers.get('location') === '/?login=erro', 'origem')
const invalid = await request(front + '/auth/github/callback?code=CODIGO_FICTICIO&state=invalid', 303)
check(invalid.headers.get('location') === '/?login=erro', 'callback invalido')
const bytes = JSON.stringify({ teste: 'ação' })
const signature = 'sha256=' + createHmac('sha256', 'SEGREDO_FICTICIO').update(bytes).digest('hex')
const headers = { 'x-hub-signature-256': signature, 'content-type': 'application/json' }
await request(front + hook, 202, { method: 'POST', headers, body: bytes })
await request(front + hook, 401, { method: 'POST', headers, body: bytes + ' ' })
await request(front + hook, 401, { method: 'POST', body: bytes })
await request(front + hook, 413, { method: 'POST', headers, body: 'x'.repeat(262145) })
await request(front + hook + '?q=1', 404, { method: 'POST', headers, body: bytes })
if (!railway) {
  const ca = Buffer.from('CERT_FICTICIO', 'base64')
  await new Promise((resolve, reject) => {
    get({ hostname: 'https', servername: 'localhost', headers: { Host: 'localhost' }, ca,
      signal: AbortSignal.timeout(8000) }, res => {
      check(res.statusCode === 200, 'Caddy HTTP ' + res.statusCode)
      check(res.headers['referrer-policy'] === 'no-referrer', 'Caddy header')
      res.resume().on('end', resolve)
    }).on('error', reject)
  })
}
