// Use only inside the isolated front container. Fixed internal endpoints, no credentials.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

assert.equal(process.env.NODE_ENV, 'production')
assert.notEqual(process.getuid(), 0)
const front = 'http://127.0.0.1:3001'
const api = 'http://back:8080/api'
const get = url => fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) })
const session = await get(api + '/session')
assert.equal((await session.json()).individual, false)
const home = await get(front)
assert.equal(home.status, 200)
assert.match(home.headers.get('cache-control') ?? '', /no-store/)
assert.match(home.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
assert.equal(home.headers.get('referrer-policy'), 'no-referrer')
assert.equal(home.headers.get('x-content-type-options'), 'nosniff')
assert.ok((await home.text()).includes('UaiTatu'))
const guide = await get(front + '/formato.md')
assert.equal(guide.status, 200)
const digest = createHash('sha256').update(await guide.bytes()).digest('hex')
assert.ok(digest === process.argv[2], 'Guia publicado difere do arquivo local')
assert.equal((await get(api + '/github/installations')).status, 404)
assert.equal((await fetch(api + '/github/events', { method: 'POST' })).status, 404)

async function read() {
  const response = await get(api + '/workspace')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const { state } = await response.json()
  assert.ok(state.boards.length > 0)
  assert.ok(/^[a-f0-9]{40}$/.test(state.revision))
  return state.revision
}
const initial = await read()
const start = performance.now()
const requests = await Promise.all(Array.from({ length: 8 }, async () => {
  const durations = []
  for (let i = 0; i < 5; i++) {
    const t = performance.now()
    assert.ok((await read()) === initial, 'Revisão alterada durante a leitura')
    durations.push(performance.now() - t)
  }
  return durations
}))
const ms = requests.flat().sort((a, b) => a - b)
console.log(JSON.stringify({ leituras: ms.length, concorrencia: 8, p95_ms: Math.ceil(ms[Math.ceil(ms.length * .95) - 1]),
  max_ms: Math.ceil(ms.at(-1)), total_ms: Math.ceil(performance.now() - start) }))
