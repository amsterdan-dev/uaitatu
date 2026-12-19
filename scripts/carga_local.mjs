// Exclusivo do projeto descartável criado por capacidade.py. Sem URL configurável.
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'

const [mode, expected, threads] = process.argv.slice(2)
const clients = Number(threads)
assert.equal(process.env.NODE_ENV, 'production')
assert.notEqual(process.getuid(), 0)
assert.ok(['ampliar', 'ler'].includes(mode) && [1, 4, 8, 16].includes(clients))
const url = 'http://back:8080/api/'
const request = (path, opts) => fetch(url + path, { redirect: 'error', signal: AbortSignal.timeout(15000), ...opts })
assert.equal((await (await request('session')).json()).individual, false)
const cards = state => state.boards.flatMap(b => b.columns.flatMap(c => c.cards))

async function read() {
  const res = await request('workspace')
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const bytes = await res.bytes()
  const { state } = JSON.parse(new TextDecoder().decode(bytes))
  assert.ok(state.source.type === 'local' && state.boards.length === 3 && state.revision === expected)
  return { state, bytes: bytes.length }
}

const initial = (await read()).state
const count = cards(initial).length
const start = performance.now()
if (mode === 'ampliar') {
  assert.equal(count, 10)
  let revision = expected
  const ids = new Set(cards(initial).map(c => c.id))
  const marker = 'marcador-ficticio-' + randomUUID()
  for (let i = 0; i < 90; i++) {
    const board = initial.boards[i % 3]
    const command = { type: 'card.create', board: board.id, column: board.columns[0].id,
      title: 'Treino ' + i, description: marker + ' ' + 'x'.repeat(1024), requestId: randomUUID(),
      priority: 'none', due: '', assignee: '', tag: '' }
    const res = await request('workspace/commands', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ revision, command }) })
    assert.equal(res.status, 200)
    const { state } = await res.json()
    ids.add(command.requestId)
    const current = cards(state)
    assert.ok(state.revision !== revision && current.length === ids.size && current.every(c => ids.has(c.id)))
    assert.equal(new Set(current.map(c => c.id)).size, ids.size)
    assert.equal(new Set(current.map(c => c.reference)).size, ids.size)
    revision = state.revision
  }
  // O controlador procura esta sentinela nos logs sem exibir o conteúdo deles.
  console.log(JSON.stringify({ escritas: 90, total_ms: Math.ceil(performance.now() - start), marker }))
} else {
  assert.ok([10, 100].includes(count))
  const samples = await Promise.all(Array.from({ length: clients }, async () => {
    const result = []
    for (let n = 0; n < 10; n++) {
      const t = performance.now()
      const item = await read()
      assert.deepEqual(item.state, initial)
      result.push({ ms: performance.now() - t, bytes: item.bytes })
    }
    return result
  }))
  const total = performance.now() - start
  const rows = samples.flat()
  const ms = rows.map(s => s.ms).sort((a, b) => a - b)
  const percentile = p => Math.ceil(ms[Math.ceil(ms.length * p) - 1])
  const digest = createHash('sha256').update(JSON.stringify(initial)).digest('hex')
  console.log(JSON.stringify({ digest, cartoes: count, clientes: clients, leituras: rows.length,
    p50_ms: percentile(.50), p95_ms: percentile(.95), max_ms: percentile(1), total_ms: Math.ceil(total),
    bytes: rows.reduce((sum, s) => sum + s.bytes, 0), leituras_s: +(1000 * rows.length / total).toFixed(2) }))
}
