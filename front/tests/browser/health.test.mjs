import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'

test('saúde pública distingue o processo das dependências e não repassa dados privados', async t => {
  const calls = []
  let status = 503
  const api = createServer((request, response) => {
    calls.push([request.url, request.headers.cookie, request.headers.authorization])
    if (status === 'timeout') return
    if (status === 302) response.setHeader('location', '/private')
    response.writeHead(status).end('detalhes privados')
  })
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  t.after(() => { api.closeAllConnections(); api.close() })

  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    stdio: 'inherit', env: { ...process.env, HOST: '127.0.0.1', PORT: '3012',
      UAITATU_API_URL: 'http://127.0.0.1:' + api.address().port },
  })
  t.after(() => { server.kill() })
  const base = 'http://127.0.0.1:3012'
  for (let n = 0; n < 100; n++) {
    if (await fetch(base + '/health/live').then(r => r.ok, () => false)) break
    await delay(100)
  }
  async function check(path, expected) {
    const result = await fetch(base + path, { redirect: 'error', signal: AbortSignal.timeout(6000),
      headers: { cookie: 'identity=teste', authorization: 'Bearer teste' } })
    assert.equal(result.status, expected)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    assert.equal(result.headers.has('set-cookie'), false)
    assert.equal(await result.text(), expected === 200 ? 'ok' : '')
  }

  await check('/health/live', 200)
  assert.deepEqual(calls, [])
  await check('/health/ready?query=privada', 503)
  await check('/health', 503)
  status = 302
  await check('/health/ready', 503)
  status = 'timeout'
  await check('/health/ready', 503)
  await check('/health/live', 200)
  status = 200
  await check('/health/ready', 200)
  await check('/health', 200)
  assert.deepEqual(calls, ['/health/ready', '/health', '/health/ready', '/health/ready', '/health/ready', '/health']
    .map(path => [path, undefined, undefined]))
})
