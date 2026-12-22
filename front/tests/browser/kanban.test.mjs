import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { test as nodeTest, before, after, beforeEach, afterEach } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { fixture } from './fixture.mjs'

// Node isolates each entry point in a process. Without a group, run the full list serially.
const group = new URL(import.meta.url).searchParams.get('grupo')
assert.ok(group === null || group === '0' || group === '1')
let index = 0
function test(name, fn) {
  const assigned = index++ % 2
  if (group === null || assigned === Number(group)) nodeTest(name, fn)
}

const port = 3001 + Number(group)
const url = 'http://127.0.0.1:' + port + '/'
const title = 'Conferir entrega de exemplo'
const description = 'Texto fictício com **Markdown**.'
let browser, context, page, front, api
const button = name => page.getByRole('button', { name, exact: true })
const column = name => page.getByRole('region', { name, exact: true })

before(async () => { browser = await chromium.launch() })
after(async () => {
  if (front && front.exitCode === null && front.signalCode === null) {
    const closed = once(front, 'exit')
    front.kill()
    await closed
  }
  await browser?.close()
})

beforeEach(async () => {
  api = await fixture(4101 + Number(group))
  assert.deepEqual(api.requests, [])
  front ??= spawn(process.execPath, ['.output/server/index.mjs'], {
    stdio: 'inherit', env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), UAITATU_API_URL: api.url },
  })
  for (let n = 0; ; n++) {
    try {
      const res = await fetch(url)
      assert.equal(res.status, 200)
      assert.ok(!(await res.text()).includes('equipe/dados'))
      break
    } catch (e) {
      if (e.cause?.code !== 'ECONNREFUSED' || n >= 100) throw e
      await delay(100)
    }
  }
  context = await browser.newContext({ viewport: { width: 1360, height: 900 } })
  assert.deepEqual(await context.storageState(), { cookies: [], origins: [] })
  context.setDefaultTimeout(8000)
  page = await context.newPage()
  page.on('pageerror', e => api.errors.push(e.message))
})

afterEach(async () => {
  try {
    await context?.close()
  } finally {
    await api?.close()
  }
  assert.deepEqual(api.errors, [])
})

async function ready(target = page) {
  await target.getByRole('button', { name: 'Experimentar o UaiTatu', exact: true, disabled: false }).waitFor()
}

async function visit(target = page, address = url) {
  await target.goto(address, { waitUntil: 'domcontentloaded' })
  await ready(target)
}

async function reload(target = page) {
  await target.reload({ waitUntil: 'domcontentloaded' })
  await ready(target)
}

async function open(repo = 'dados', heading = 'Entregas') {
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/' + repo).click()
  await button('Abrir Kanban').click()
  await page.getByRole('heading', { name: heading }).waitFor()
  assert.equal(page.url(), url)
}

async function create(offset = 0) {
  await button('Adicionar tarefa em A fazer').click()
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await page.getByRole('textbox', { name: 'Descrição' }).fill(description)
  await button('Criar tarefa').click()
  await column('A fazer').getByText(title).waitFor()
  assert.equal(api.requests.length, offset + 1)
  const command = api.requests[offset]
  assert.equal(command.type, 'card.create')
  assert.equal(command.description, description)
  assert.match(command.requestId, /^[a-f0-9-]{36}$/)
}

async function move(narrow = false, task = title) {
  await column('A fazer').getByText(task).click()
  await page.getByRole('region', { name: 'Visualização da descrição' }).getByText('Markdown').waitFor()
  if (narrow) await page.getByRole('group', { name: 'Seções da tarefa' }).getByText('Detalhes').click()
  await button('Mover tarefa').click()
  await page.getByRole('button', { name: /Coluna de destino/ }).click()
  await page.getByRole('option', { name: 'Concluído' }).click()
  await button('Confirmar movimento').click()
}

test('organização cria o primeiro quadro e mantém FIN-1 ao mover e reabrir', async () => {
  const repo = api.recovery = { status: 'active', initialized: 'FIN', actions: [] }
  await open('recuperado', 'Seus quadros começam aqui')
  await button('Novo quadro').click()
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Entregas')
  await button('Criar quadro').click()
  await create(1)
  const ref = name => column(name).getByText('FIN-1', { exact: true })
  await ref('A fazer').waitFor()
  await move()
  await ref('Concluído').waitFor()
  await open('recuperado')
  assert.equal(await ref('A fazer').count(), 0)
  assert.equal(await ref('Concluído').count(), 1)
  assert.equal(await column('Concluído').getByText(title).count(), 1)
  assert.deepEqual(api.requests.map(c => c.type), ['board.create', 'card.create', 'card.move'])
  assert.equal(api.requests[2].card, api.requests[1].requestId)
  assert.equal(repo.writes, 3)
  assert.deepEqual(repo.actions, [])
})

test('cria, move e relê o mesmo cartão no workspace ativo', async () => {
  await open()
  await create()
  await move()
  await column('Concluído').getByText(title).waitFor()
  assert.equal(api.requests.length, 2)
  assert.equal(api.requests[1].card, api.requests[0].requestId)
  assert.equal(api.requests[1].type, 'card.move')
  await open()
  assert.equal(await column('A fazer').getByText(title).count(), 0)
  assert.equal(await column('Concluído').getByText(title).count(), 1)
  await column('Concluído').getByText(title).click()
  await page.getByRole('region', { name: 'Visualização da descrição' }).getByText('Markdown').waitFor()
})

test('atualizar do Git acompanha as revisões do PR sem duplicar nem mover o cartão pelo front', async () => {
  const repo = api.recovery = { status: 'active', actions: [] }
  await open('recuperado')
  await create()
  const { boards, commits } = repo.state
  const { columns } = boards[0]
  const card = columns[0].cards.pop()
  repo.state.prefix = 'FIN'
  card.reference = 'FIN-4'
  const stages = [
    ['em-revisao', 'Em revisão'],
    ['em-andamento', 'Em andamento'],
    ['aguardando-merge', 'Aguardando merge'],
  ]
  for (const [id, name] of stages) columns.push({ id, name, color: 'blue', cards: [] })
  // Only the HTTP fixture receives a new Git snapshot. The browser has read operations left.
  for (const [id, name] of [...stages, stages[1]]) {
    for (const col of columns) col.cards = col.id === id ? [card] : []
    commits.unshift({ ...commits[0], hash: (100 + commits.length).toString(16).padStart(40, '0'),
      subject: 'Aplicar automações do quadro' })
    await button('Atualizar do Git').click()
    await column(name).getByText('FIN-4', { exact: true }).waitFor()
    assert.equal(await column(name).getByText(title).count(), 1)
    assert.equal(await page.getByText('FIN-4', { exact: true }).count(), 1)
    if (id === 'em-revisao') {
      // A revoked review produced no commit. Read the same revision again.
      await open('recuperado')
      await column(name).getByText('FIN-4', { exact: true }).waitFor()
      assert.equal(await column('Em andamento').getByText(title).count(), 0)
      assert.equal(await page.getByText('FIN-4', { exact: true }).count(), 1)
      assert.deepEqual(api.requests.map(command => command.type), ['card.create'])
    }
  }
  assert.deepEqual(api.requests.map(command => command.type), ['card.create'])
  assert.equal(repo.writes, 1)
})

test('em tela baixa o aviso da gravação anterior não cobre o botão de criar', async () => {
  await page.setViewportSize({ width: 1366, height: 550 })
  await open()
  await create()
  await button('Adicionar tarefa em A fazer').click()
  await page.getByRole('textbox', { name: 'Título' }).fill('Segunda tarefa')
  assert.ok(await page.locator('.toast').isVisible())
  const exposed = await button('Criar tarefa').evaluate(el => {
    const { x, y, width, height } = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })
  assert.ok(exposed)
  await button('Criar tarefa').click()
  await column('A fazer').getByText('Segunda tarefa').waitFor()
  assert.equal(api.requests.length, 2)
})

test('reversão no código mantém duas encerradas até reabrir só a escolhida', async () => {
  const repo = api.recovery = { status: 'active', actions: [] }
  await open('recuperado')
  await create()
  const { boards, commits } = repo.state
  const board = boards[0]
  repo.state.prefix = 'FIN'
  const first = { ...board.columns[0].cards.pop(), reference: 'FIN-8' }
  const second = { ...first, id: '00000000-0000-4000-8000-000000000009', reference: 'FIN-9', title: 'Manter encerrada' }
  api.originals = new Map([first, second].map(card => [card.id, card]))
  board.columns.push({ id: 'em-andamento', name: 'Em andamento', color: 'blue', cards: [] })
  board.flow = { rules: {}, collaborators: {}, dependencies: {}, notices: {},
    closed: [second, first].map(card => ({ ...card, column: 'a-fazer', reason: 'completed',
      at: '2026-12-19', revision: commits[0].hash })) }
  commits.unshift({ ...commits[0], hash: 'c'.repeat(40), subject: 'Aplicar automações do quadro' })
  await button('Atualizar do Git').click()
  await button('Encerradas (2)').waitFor()
  // The code was reverted. The workspace still serves the same revision.
  await open('recuperado')
  await button('Encerradas (2)').click()
  const group = ref => page.getByRole('group', { name: new RegExp('^' + ref + ' ·') })
  await group('FIN-9').waitFor()
  assert.equal(api.requests.length, 1)
  await group('FIN-8').getByLabel('Reabrir em').selectOption('em-andamento')
  assert.equal(await group('FIN-9').getByLabel('Reabrir em').inputValue(), 'a-fazer')
  await button('Reabrir FIN-8').click()
  await column('Em andamento').getByText('FIN-8', { exact: true }).waitFor()
  await open('recuperado')
  assert.equal(await page.getByText('FIN-8', { exact: true }).count(), 1)
  assert.equal(await column('Em andamento').getByText(title).count(), 1)
  assert.equal(await page.getByText('FIN-9', { exact: true }).count(), 0)
  await button('Encerradas (1)').click()
  await button('Reabrir FIN-9').waitFor()
  assert.equal(await button('Reabrir FIN-8').count(), 0)
  assert.deepEqual(api.requests.map(c => c.type), ['card.create', 'card.reopen'])
  assert.equal(api.requests[1].card, first.id)
  assert.equal(api.requests[1].destination, 'em-andamento')
})

test('reler um merge recuperado preserva o aviso único, a reabertura e a dispensa', async () => {
  const repo = api.recovery = { status: 'active', actions: [] }
  await open('recuperado')
  await create()
  const { boards, commits } = repo.state
  repo.state.prefix = 'FIN'
  const board = boards[0]
  const cards = board.columns[0].cards
  const first = api.closed = { ...cards.pop(), reference: 'FIN-1' }
  const second = { ...first, id: '00000000-0000-4000-8000-000000000002', title: 'Movida e devolvida', reference: 'FIN-2' }
  cards.push(second)
  const notice = 'Confira a tarefa antes de encerrar. O histórico após o merge mudou ou está incompleto.'
  board.flow = { rules: {}, collaborators: {}, dependencies: {}, notices: { 'FIN-2': notice },
    closed: [{ ...first, column: 'a-fazer', reason: 'completed', at: '2026-12-19', revision: commits[0].hash }] }
  commits.unshift({ ...commits[0], hash: 'b'.repeat(40), subject: 'Aplicar automações do quadro' })
  await button('Atualizar do Git').click()
  await button('Encerradas (1)').waitFor()
  await open('recuperado')
  const task = ref => column('A fazer').getByText(ref, { exact: true })
  assert.equal(await task('FIN-1').count(), 0)
  assert.equal(await task('FIN-2').count(), 1)
  await button('Encerradas (1)').click()
  await page.getByLabel('Reabrir em').selectOption('a-fazer')
  await button('Reabrir FIN-1').click()
  await task('FIN-1').waitFor()
  await open('recuperado')
  await task('FIN-2').click()
  await page.getByText(notice, { exact: true }).waitFor()
  await button('Ignorar aviso').click()
  await button('Ignorar aviso').waitFor({ state: 'detached' })
  await open('recuperado')
  assert.equal(await task('FIN-1').count(), 1)
  assert.equal(await task('FIN-2').count(), 1)
  await task('FIN-2').click()
  await button('Mover tarefa').waitFor()
  assert.equal(await page.getByText(notice).count(), 0)
  assert.equal(await button('Ignorar aviso').count(), 0)
  assert.deepEqual(api.requests.map(c => c.type), ['card.create', 'card.reopen', 'card.ignore'])
  assert.equal(repo.writes, 3)
})

test('em tela estreita permite cancelar a criação e mover pelos detalhes', async () => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open()
  await button('Adicionar tarefa em A fazer').click()
  await page.getByRole('textbox', { name: 'Título' }).fill('Rascunho descartado')
  await button('Cancelar').press('Enter')
  await button('Criar tarefa').waitFor({ state: 'detached' })
  assert.equal(api.requests.length, 0)
  await create()
  await move(true)
  await column('Concluído').getByText(title).waitFor()
  assert.equal(await column('A fazer').getByText(title).count(), 0)
  assert.equal(api.requests.length, 2)
})

test('proteção da branch bloqueia criação, edição e movimento', async () => {
  await open()
  await create()
  api.protected = true
  await button('Atualizar do Git').click()
  await page.getByText(/Somente leitura · Branch protegida/).waitFor()
  assert.equal(await button('Adicionar tarefa em A fazer').count(), 0)
  assert.equal(await page.locator('[data-reorderable]').count(), 0)
  await column('A fazer').getByText(title).click()
  await button('Mover tarefa').waitFor({ state: 'detached' })
  assert.equal(await page.getByRole('button', { name: 'Editar', exact: true }).isEnabled(), false)
  assert.equal(api.requests.length, 1)
})

for (const [action, delay, wait] of [
  ['read', '123', '123 segundos'], ['write', 'detalhe privado', 'um minuto'], ['backup', '75', '75 segundos'],
]) {
  test(`limite do GitHub orienta a espera sem repetir a operação de ${action}`, async () => {
    if (action === 'backup') await settings()
    else { await open(); await create() }
    api.limit = { action, delay, calls: 0, reads: 0 }
    if (action === 'read') await button('Atualizar do Git').click()
    if (action === 'write') await move()
    if (action === 'backup') await button('Baixar backup').click()
    await page.getByText('Limite de consultas do GitHub atingido. Aguarde pelo menos ' + wait).first().waitFor()
    assert.equal(await page.getByText('detalhe privado').count(), 0)
    assert.equal(await page.getByText(title).count(), 0)
    if (action === 'write') await page.getByText(/Confira o estado no Git/).first().waitFor()
    assert.equal(api.limit.calls, 1)
    assert.equal(api.limit.reads, action === 'read' ? 1 : 0)
    api.limit = null
    await open()
    if (action !== 'backup') await column('A fazer').getByText(title).waitFor()
  })
}

test('recusa ao mover limpa o cartão, sem cair na demonstração', async () => {
  await open()
  await create()
  api.refused = true
  await move()
  await page.getByText(/Acesso não confirmado/).waitFor()
  assert.equal(await page.getByText(title).count(), 0)
  assert.equal(await page.getByText(/Demonstração compartilhada/).count(), 0)
  assert.equal(api.requests.length, 2)
})

test('login preserva a origem do formulário e não envia a página ao GitHub', async () => {
  api.signedIn = false
  // The suite has no network. Observe the redirect without relying on a remote response.
  await page.route('https://github.com/**', route => route.abort())
  await visit(page, url + '?login=erro')
  const [redirect] = await Promise.all([
    page.waitForRequest('https://github.com/login/oauth/authorize?state=ficticio'),
    button('Entrar com GitHub').click({ noWaitAfter: true }),
  ])
  assert.deepEqual(api.oauth, { origin: new URL(url).origin, method: 'POST' })
  assert.equal(redirect.headers().referer, undefined)
})

test('sair em outra janela remove o quadro da janela original', async () => {
  await open()
  await create()
  const other = await context.newPage()
  await visit(other)
  assert.equal(await other.getByText(title).count(), 0)
  await other.getByRole('button', { name: 'Sair do UaiTatu' }).click()
  await button('Entrar com GitHub').waitFor()
  assert.equal(await page.getByText(title).count(), 0)
})

async function guestPage(t) {
  const profile = await browser.newContext()
  t.after(() => profile.close())
  profile.setDefaultTimeout(8000)
  await profile.addCookies([{ name: 'uaitatu.identity', value: 'visitante-ficticio', url, httpOnly: true }])
  const guest = await profile.newPage()
  guest.on('pageerror', e => api.errors.push(e.message))
  return guest
}

test('escrita em dupla preserva o cartão de cada pessoa e recusa a visitante revogada', async t => {
  await open()
  await create()
  api.guest = 'write'
  const guest = await guestPage(t)
  const control = name => guest.getByRole('button', { name, exact: true })
  await visit(guest)
  await control('Consultar instalações').click()
  await control('Verificar permissões de equipe/dados').click()
  await control('Abrir Kanban').click()
  await guest.getByText(title).click()
  await control('Mover tarefa').click()
  await guest.getByRole('button', { name: /Coluna de destino/ }).click()
  await guest.getByRole('option', { name: 'Concluído' }).click()
  await control('Confirmar movimento').click()
  await guest.getByRole('region', { name: 'Concluído' }).getByText(title).waitFor()
  const other = 'Revisar a lista de materiais'
  await control('Adicionar tarefa em A fazer').click()
  await guest.getByRole('textbox', { name: 'Título' }).fill(other)
  await guest.getByRole('textbox', { name: 'Descrição' }).fill(description)
  await control('Criar tarefa').click()
  await guest.getByRole('region', { name: 'A fazer' }).getByText(other).waitFor()
  api.guest = 'removed'
  await control('Atualizar do Git').click()
  await guest.getByText(/Acesso não confirmado/).waitFor()
  for (const value of [title, other]) assert.equal(await guest.getByText(value).count(), 0)
  await button('Atualizar do Git').click()
  await column('A fazer').getByText(other).waitFor()
  await move(false, other)
  await column('Concluído').getByText(other).waitFor()
  await open()
  for (const value of [title, other]) assert.equal(await column('Concluído').getByText(value).count(), 1)
  assert.deepEqual(api.actors, ['bia-teste', 'ana-teste', 'ana-teste', 'bia-teste'])
  assert.deepEqual(api.requests.map(c => c.type), ['card.create', 'card.move', 'card.create', 'card.move'])
  for (const i of [0, 2]) assert.equal(api.requests[i + 1].card, api.requests[i].requestId)
  assert.notEqual(api.requests[0].requestId, api.requests[2].requestId)
})

for (const [role, revoke] of [['read', 'removed'], ['write', 'removed'], ['write', 'expired']]) {
  test(`dois perfis no mesmo quadro, revogação apenas para a visitante (${role} → ${revoke})`, async t => {
    await open()
    await create()
    const guest = await guestPage(t)
    const control = name => guest.getByRole('button', { name, exact: true })
    api.guest = 'removed'
    await visit(guest)
    await guest.getByRole('heading', { name: /ana-teste/ }).waitFor()
    await control('Consultar instalações').click()
    await guest.getByText(/Nenhuma instalação ativa/).waitFor()
    assert.equal(await control('Verificar permissões de equipe/dados').count(), 0)
    api.guest = 'read'
    await control('Atualizar instalações').click()
    await control('Verificar permissões de equipe/dados').click()
    await guest.getByText('Somente leitura pela App com sua conta.').waitFor()
    assert.equal(await guest.getByText('Você administra este repositório.').count(), 0)
    await control('Abrir Kanban').click()
    await guest.getByText(title).waitFor()
    assert.equal(await control('Adicionar tarefa em A fazer').count(), 0)
    assert.equal(await button('Adicionar tarefa em A fazer').count(), 1)

    await control('GitHub · Repositório e acesso').click()
    await guest.getByRole('dialog', { name: 'Repositório e acesso' }).waitFor()
    assert.equal(await control('Baixar backup').count(), 0)
    await control('Fechar janela').click()
    if (role === 'write') {
      api.guest = 'write'
      await control('Atualizar do Git').click()
      await control('Adicionar tarefa em A fazer').waitFor()
    }
    api.guest = revoke
    await control('Atualizar do Git').click()
    if (revoke === 'removed') {
      await guest.getByText(/Acesso não confirmado/).waitFor()
      await control('Tentar de novo').click()
      await guest.getByText(/Acesso não confirmado/).waitFor()
    } else await control('Entrar com GitHub').waitFor()
    for (const text of [title, 'equipe/dados', 'Entregas', 'Demonstração compartilhada']) {
      assert.equal(await guest.getByText(text).count(), 0)
    }
    assert.equal(await control('Histórico do repositório').count(), 0)
    if (revoke === 'removed') {
      await reload(guest)
      await guest.getByRole('heading', { name: /ana-teste/ }).waitFor()
      await control('Consultar instalações').click()
      await guest.getByText(/Nenhuma instalação ativa/).waitFor()
      assert.equal(await control('Verificar permissões de equipe/dados').count(), 0)
    }
    await button('Atualizar do Git').click()
    await page.getByText('Repositório atualizado', { exact: true }).first().waitFor()
    assert.equal(await column('A fazer').getByText(title).count(), 1)
    assert.equal(api.requests.length, 1)
    assert.equal(api.backups, 0)
  })
}

async function dragCard() {
  const from = await column('A fazer').getByText(title).boundingBox()
  const to = await column('Concluído').boundingBox()
  await page.mouse.move(from.x + 8, from.y + 8)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + 90, { steps: 20 })
  await page.locator('.card-drop-gap').waitFor()
  await page.mouse.up()
}

test('proteção durante o arraste restaura a origem, mantém o histórico e permite revalidar', async () => {
  await open()
  await create()
  let release
  const gate = new Promise(resolve => { release = resolve })
  api.beforeWrite = async () => { api.protected = true; await gate }
  try {
    await dragCard()
    await column('Concluído').getByText(title).waitFor()
  } finally {
    release()
  }
  await page.getByText(/Somente leitura · Branch protegida/).waitFor()
  await column('A fazer').getByText(title).waitFor()
  assert.equal(await column('Concluído').getByText(title).count(), 0)
  assert.equal(await page.locator('[data-reorderable]').count(), 0)
  await column('A fazer').getByRole('group', { name: 'A fazer' }).press('ArrowRight')
  await button('Histórico do repositório').click()
  await page.getByText('Criar tarefa fictícia').waitFor()
  assert.equal(await page.getByText('Mover tarefa fictícia').count(), 0)
  await button('Voltar ao quadro').click()
  api.protected = false
  api.beforeWrite = undefined
  await button('Atualizar do Git').click()
  await button('Adicionar tarefa em A fazer').waitFor()
  assert.deepEqual(api.requests.map(c => c.type), ['card.create', 'card.move'])
})

test('resposta perdida depois do movimento relê o destino sem reenviar o comando', async () => {
  await open()
  await create()
  api.lostResponse = true
  await move()
  await page.getByText(/Confira a posição e o histórico/).waitFor()
  // The alert can appear before the restored board finishes rendering.
  await column('Concluído').getByText(title).waitFor()
  assert.equal(await column('Concluído').getByText(title).count(), 1)
  assert.equal(await column('A fazer').getByText(title).count(), 0)
  await button('Histórico do repositório').click()
  await page.getByText('Mover tarefa fictícia').waitFor()
  assert.equal(await page.getByText('Mover tarefa fictícia').count(), 1)
  assert.equal(api.requests.length, 2)
})

test('troca da branch durante a gravação não troca o quadro silenciosamente', async () => {
  await open()
  await create()
  api.beforeWrite = (_, state) => {
    api.protected = true
    state.source.branch = 'outra'
  }
  await move()
  await page.getByText(/O destino mudou/).waitFor()
  assert.equal(await page.getByText(title).count(), 0)
  assert.equal(await button('Histórico do repositório').count(), 0)
  assert.equal(api.requests.length, 2)
})

test('reordenar coluna pelo teclado não insiste se a proteção mudar', async () => {
  await open()
  api.protected = true
  await page.getByRole('group', { name: 'Reordenar coluna A fazer' }).press('ArrowRight')
  await page.getByText(/Somente leitura · Branch protegida/).waitFor()
  assert.deepEqual(await page.locator('[data-column-id]').evaluateAll(nodes => nodes.map(n => n.dataset.columnId)),
    ['a-fazer', 'concluido'])
  assert.deepEqual(api.requests.map(c => c.type), ['column.move'])
})

async function settings() {
  await open()
  await button('GitHub · Repositório e acesso').click()
  await page.getByRole('dialog').waitFor()
}

test('administração baixa a revisão mesmo com branch protegida, sem alterar o quadro', async () => {
  api.protected = true
  await settings()
  await page.getByText(/inclusive quadros privados e arquivos removidos/).waitFor()
  assert.equal(api.backups, 0)
  const download = page.waitForEvent('download')
  await button('Baixar backup').click()
  const file = await download
  assert.equal(file.suggestedFilename(), 'uaitatu-' + 'a'.repeat(40) + '.bundle')
  const chunks = []
  for await (const chunk of await file.createReadStream()) chunks.push(chunk)
  assert.deepEqual(Buffer.concat(chunks), api.archive)
  assert.equal(api.backups, 1)
  assert.deepEqual(api.requests, [])
  assert.equal(page.url(), url)
})

test('escrita sem administração não oferece backup', async () => {
  api.guest = 'write'
  await context.addCookies([{ name: 'uaitatu.identity', value: 'visitante-ficticio', url, httpOnly: true }])
  await settings()
  assert.equal(await button('Baixar backup').count(), 0)
  assert.equal(api.backups, 0)
})

for (const [status, message] of [
  [200, 'Não foi possível baixar'], // JSON instead of the expected Git bundle.
  [401, 'Entrar com GitHub'],
  [403, 'Acesso ao backup não confirmado'],
  [404, 'Acesso ao backup não confirmado'],
  [409, 'A revisão mudou'],
  [422, 'O backup excede'],
  [429, 'Limite de operações atingido'],
  [503, 'Não foi possível baixar'],
]) {
  test(`backup recusado (${status}) não baixa nem repete a solicitação`, async () => {
    api.backupStatus = status
    if (status === 401) api.beforeBackup = () => { api.signedIn = false }
    page.on('download', () => api.errors.push('Download indevido'))
    await settings()
    await button('Baixar backup').click()
    await page.getByText(message).first().waitFor()
    if ([401, 403, 404].includes(status)) {
      assert.equal(await page.getByRole('heading', { name: 'Entregas' }).count(), 0)
      assert.equal(await button('Baixar backup').count(), 0)
    }
    assert.equal(await page.getByText('detalhe privado').count(), 0)
    assert.equal(api.backups, 1)
  })
}

test('perder administração durante o backup permite reler o quadro sem baixar o arquivo', async t => {
  await open()
  await create()
  const guest = await guestPage(t)
  const control = name => guest.getByRole('button', { name, exact: true })
  guest.on('download', () => api.errors.push('Arquivo entregue depois da revogação'))
  api.guest = 'admin'
  await visit(guest)
  await control('Consultar instalações').click()
  await control('Verificar permissões de equipe/dados').click()
  await control('Abrir Kanban').click()
  await guest.getByText(title).waitFor()
  await control('GitHub · Repositório e acesso').click()
  let release
  const gate = new Promise(resolve => { release = resolve })
  api.beforeBackup = () => gate
  try {
    await Promise.all([api.waitForBackup(), control('Baixar backup').click()])
    await control('Gerando backup…').waitFor()
    assert.equal(api.backups, 1)
    api.guest = 'read'
  } finally { release() }
  await guest.getByText(/Acesso ao backup não confirmado/).waitFor()
  assert.equal(await guest.getByText(title).count(), 0)
  assert.equal(await guest.getByRole('dialog').count(), 0)
  await control('Tentar de novo').click()
  await guest.getByText(title).waitFor()
  assert.equal(await control('Adicionar tarefa em A fazer').count(), 0)
  await control('GitHub · Repositório e acesso').click()
  await guest.getByRole('dialog').waitFor()
  assert.equal(await control('Baixar backup').count(), 0)
  assert.equal(api.backups, 1)
  await button('GitHub · Repositório e acesso').click()
  await button('Baixar backup').waitFor()
})

test('em tela estreita, sair em outra aba interrompe o backup em andamento', async () => {
  let release
  const gate = new Promise(resolve => { release = resolve })
  api.beforeBackup = () => gate
  page.on('download', () => api.errors.push('Download após saída'))
  await page.setViewportSize({ width: 390, height: 780 })
  await settings()
  const other = await context.newPage()
  await visit(other)
  try {
    await Promise.all([api.waitForBackup(), button('Baixar backup').click()])
    await button('Gerando backup…').waitFor()
    assert.equal(api.backups, 1)
    assert.equal(await button('Gerando backup…').isDisabled(), true)
    await Promise.all([
      page.waitForEvent('requestfailed', req => req.method() === 'POST' && req.failure()?.errorText === 'net::ERR_ABORTED'),
      other.getByRole('button', { name: 'Sair do UaiTatu' }).click(),
      button('Entrar com GitHub').waitFor(),
    ])
  } finally { release() }
  await ready()
  assert.equal(api.backups, 1)
  assert.equal(await page.getByText('Entregas').count(), 0)
})

async function guide() {
  await visit()
  await button('Criar meu workspace').click()
  await button('Criar repositório no GitHub').click()
}

test('guia e saída só ficam disponíveis quando a conta pode responder ao clique', async () => {
  const scripts = Promise.withResolvers()
  await page.route('**/*', async route => {
    if (route.request().resourceType() === 'script') await scripts.promise
    await route.continue()
  })
  const controls = ['Criar meu workspace', 'Consultar instalações', 'Sair do UaiTatu', 'Experimentar o UaiTatu']
  try {
    await page.goto(url, { waitUntil: 'commit' })
    await button('Criar meu workspace').waitFor()
    for (const label of controls) assert.ok(await button(label).isDisabled(), label)
  } finally {
    scripts.resolve()
  }
  await ready()
  for (const label of controls) assert.ok(await button(label).isEnabled(), label)
  await button('Criar meu workspace').click()
  await button('Cancelar guia').click()
  await button('Sair do UaiTatu').click()
  await button('Entrar com GitHub').waitFor()
  assert.equal(api.signedIn, false)
  assert.deepEqual(api.github, [])
})

test('guia abre o GitHub isolado, permite voltar e cancelar sem consultar a API de dados', async () => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await context.route('https://github.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: '<p>GitHub fictício</p>' }))
  await guide()
  await page.getByText('conta pessoal ou organização').waitFor()
  await page.getByText(/GitHub pode abrir com Public/).waitFor()
  await page.getByText('Privado', { exact: true }).waitFor()
  assert.equal(await page.locator('h2:focus').innerText(), 'Criar repositório no GitHub')
  await audit('guia de criação')
  for (const [name, target] of [
    [/Abrir GitHub/, '/new'], [/Apps da conta pessoal/, '/settings/installations'],
    [/Organizações em nova aba/, '/settings/organizations'],
  ]) {
    const newTab = context.waitForEvent('page')
    await page.getByRole('link', { name }).click()
    const github = await newTab
    await github.waitForLoadState()
    assert.equal(github.url(), 'https://github.com' + target)
    assert.ok(await github.evaluate(() => window.opener === null && document.referrer === ''))
    await github.close()
    if (target === '/new') await button('Já criei o repositório').click()
  }
  await audit('autorização da App')
  await button('Voltar').click()
  await button('Voltar').click()
  await audit('escolha do caminho')
  await button('Cancelar guia').click()
  assert.ok(await button('Criar meu workspace').evaluate(el => el === document.activeElement))
  assert.deepEqual(api.github, [])
})

test('guia consulta de novo após autorizar, aguarda a vaga e inicializa somente o destino escolhido', async () => {
  api.refused = true
  await guide()
  await button('Já criei o repositório').click()
  await button('Consultar instalações').click()
  await page.getByText(/Nenhuma instalação ativa/).waitFor()
  await button('O repositório não aparece?').click()
  api.refused = false
  const repo = api.recovery = { status: 'available', format: 'new', actions: [] }
  await button('Consultar instalações').click()
  const check = button('Verificar permissões de equipe/recuperado')
  await check.waitFor()
  assert.deepEqual(api.github, Array(2).fill('GET /api/github/installations'))
  await check.click()
  await page.getByRole('heading', { name: 'equipe/recuperado · Privado' }).waitFor()
  await button('Solicitar vaga para este repositório').click()
  await page.getByText(/Posição na fila/).waitFor()
  assert.equal(await button('Validar repositório').count(), 0)
  repo.status = 'released'
  await button('Voltar às instalações').click()
  assert.ok(await check.evaluate(el => el === document.activeElement))
  await check.click()
  await button('Validar repositório').click()
  await page.getByText(/apenas o índice quadros\/workspace.json/).waitFor()
  const prefix = page.getByPlaceholder('FIN')
  const confirm = button('Confirmar ativação')
  await prefix.fill('1x')
  assert.ok(await confirm.isDisabled())
  await prefix.fill('abc2')
  assert.equal(await prefix.inputValue(), 'ABC2')
  assert.deepEqual(repo.actions, ['register', 'preview'])
  await confirm.click()
  await button('Abrir Kanban').click()
  await page.getByRole('heading', { name: 'Seus quadros começam aqui' }).waitFor()
  await button('Novo quadro').waitFor()
  assert.equal(repo.initialized, 'ABC2')
  assert.deepEqual(repo.actions, ['register', 'preview', 'confirm'])
  assert.equal(api.requests.length, 0)
})

test('guia distingue homônimos e exige administração para validar na organização', async () => {
  const repo = api.recovery = { status: 'released', format: 'new', actions: [], admin: false, personalTwin: true }
  await guide()
  await button('Já criei o repositório').click()
  await button('Consultar instalações').click()
  await button('Verificar permissões de bia-teste/recuperado').waitFor()
  const check = button('Verificar permissões de equipe/recuperado')
  await check.click()
  await page.getByText(/quem administra o repositório na organização/).waitFor()
  await page.getByText('Vaga liberada').waitFor()
  assert.equal(await button('Validar repositório').count(), 0)
  assert.equal(await button('Confirmar ativação').count(), 0)
  assert.deepEqual(repo.actions, [])
  repo.admin = true
  await button('Voltar às instalações').click()
  await check.click()
  await button('Validar repositório').click()
  await page.getByPlaceholder('FIN').waitFor()
  assert.deepEqual(repo.actions, ['preview'])
  assert.ok(api.github.every(path => !path.includes('/8/')))
})

test('guia reabre o workspace sem quadros após falha nos scripts e recarga, sem outra ativação', async () => {
  api.recovery = { status: 'active', format: 'current', initialized: 'FIN', actions: [] }
  const blockScripts = route => route.request().resourceType() === 'script' ? route.abort() : route.continue()
  await page.route('**/*', blockScripts)
  await page.goto(url, { waitUntil: 'load' })
  assert.ok(await button('Criar meu workspace').isDisabled())
  assert.deepEqual(api.github, [])

  await page.unroute('**/*', blockScripts)
  await reload()
  await button('Criar meu workspace').click()
  await button('Conectar repositório existente').click()
  await button('Verificar permissões de equipe/recuperado').click()
  await page.getByText(/Workspace ativo/).waitFor()
  await button('Abrir Kanban').click()
  await page.getByRole('heading', { name: 'Seus quadros começam aqui' }).waitFor()
  assert.ok(await button('Novo quadro').isEnabled())
  assert.deepEqual(api.recovery.actions, [])
  assert.ok(api.github.every(call => call.startsWith('GET ')))
})

test('guia para existente abre o Kanban ativo sem nova ativação', async () => {
  await visit()
  await button('Criar meu workspace').click()
  await button('Conectar repositório existente').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Abrir Kanban').click()
  await page.getByRole('heading', { name: 'Entregas' }).waitFor()
  assert.ok(api.github.every(call => call.startsWith('GET ')))
})

test('guia descarta sigla e aceite público ao voltar e impede gravar se surgirem arquivos incompatíveis', async () => {
  const repo = api.recovery = { status: 'released', visibility: 'public', format: 'new', actions: [] }
  await guide()
  await button('Já criei o repositório').click()
  await button('Consultar instalações').click()
  for (let i = 0; i < 3; i++) {
    await button('Verificar permissões de equipe/recuperado').click()
    await button('Validar repositório').click()
    if (i === 2) break
    const prefix = page.getByPlaceholder('FIN')
    const consent = page.getByRole('checkbox', { name: /qualquer pessoa/ })
    assert.equal(await prefix.inputValue(), '')
    assert.ok(!await consent.isChecked())
    await prefix.fill('XYZ')
    assert.ok(await button('Confirmar ativação').isDisabled())
    await consent.check()
    assert.ok(await button('Confirmar ativação').isEnabled())
    await button('Voltar às instalações').click()
    repo.incompatible = i === 1
  }
  await page.getByText(/Há outros arquivos/).waitFor()
  assert.equal(await button('Confirmar ativação').count(), 0)
  assert.deepEqual(repo.actions, ['preview', 'preview', 'preview'])
})

test('guia interrompe a escolha quando a sessão mudou de pessoa em outra aba', async () => {
  await guide()
  await context.addCookies([{ name: 'uaitatu.identity', value: 'visitante-ficticio', url, httpOnly: true }])
  await button('Já criei o repositório').click()
  await button('Consultar instalações').click()
  await page.getByRole('heading', { name: 'Olá, @ana-teste' }).waitFor()
  assert.equal(await button('Verificar permissões de equipe/dados').count(), 0)
  assert.deepEqual(api.github, ['GET /api/github/installations'])
})

test('guia exige novo login se a sessão expirar durante a criação', async () => {
  await guide()
  api.signedIn = false
  await button('Já criei o repositório').click()
  await button('Consultar instalações').click()
  await button('Entrar com GitHub').waitFor()
  assert.equal(await button('Criar meu workspace').count(), 0)
  assert.deepEqual(api.github, ['GET /api/github/installations'])
})

for (const format of ['legacy', 'current']) {
  test(`restauração (${format}) exige nova vaga e conserva o histórico ao conectar`, async () => {
    await open()
    await create()
    api.recovery = { status: 'available', format, actions: [] }
    await page.getByRole('link', { name: 'Minha conta' }).click()
    await button('Consultar instalações').click()
    const check = button('Verificar permissões de equipe/recuperado')
    await check.click()
    await button('Solicitar vaga para este repositório').click()
    await page.getByText(/Posição na fila · 1/).waitFor()
    assert.equal(await button('Abrir Kanban').count(), 0)
    await button('Voltar às instalações').click()
    await button('Verificar permissões de equipe/dados').click()
    await button('Abrir Kanban').waitFor()
    await button('Voltar às instalações').click()
    api.recovery.status = 'released'
    await check.click()
    await button('Validar repositório').click()
    await page.getByText(/Workspace existente · 1 quadro/).waitFor()
    assert.equal(await page.getByText(/sem migração automática/).count(), format === 'legacy' ? 1 : 0)
    assert.equal(await page.getByPlaceholder('FIN').count(), 0)
    await button('Confirmar ativação').click()
    await button('Abrir Kanban').click()
    await column('A fazer').getByText(title).waitFor()
    await button('Histórico do repositório').click()
    await page.getByText('equipe/recuperado / main').waitFor()
    await page.getByText('Criar tarefa fictícia').waitFor()
    assert.deepEqual(api.recovery.actions, ['register', 'preview', 'confirm'])
    assert.equal(api.requests.length, 1)
  })
}

test('a prévia da restauração perde a validade se a revisão mudar', async () => {
  api.recovery = { status: 'released', format: 'legacy', actions: [], stale: true }
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/recuperado').click()
  await button('Validar repositório').click()
  await button('Confirmar ativação').click()
  await page.getByText(/A confirmação perdeu a validade/).waitFor()
  assert.equal(await button('Abrir Kanban').count(), 0)
  assert.deepEqual(api.recovery.actions, ['preview', 'confirm'])
  assert.deepEqual(api.requests, [])
})

test('criar na cópia restaurada altera só o destino, mesmo com a mesma revisão inicial', async () => {
  api.recovery = { status: 'active', format: 'legacy', actions: [] }
  await open('recuperado')
  await create()
  await button('Atualizar do Git').click()
  await page.getByText('Repositório atualizado', { exact: true }).first().waitFor()
  assert.equal(await column('A fazer').getByText(title).count(), 1)
  await button('Histórico do repositório').click()
  await page.getByText('equipe/recuperado / main').waitFor()
  await page.getByText('Criar tarefa fictícia').waitFor()

  await open()
  assert.equal(await page.getByText(title).count(), 0)
  await button('Histórico do repositório').click()
  await page.getByText('equipe/dados / main').waitFor()
  await page.getByText('Ainda não há alterações registradas.').waitFor()

  await open('recuperado')
  await column('A fazer').getByText(title).waitFor()
  assert.equal(await page.getByText(title).count(), 1)
  assert.equal(api.requests.length, 1)
  assert.equal(api.recovery.writes, 1)
  assert.deepEqual(api.recovery.actions, [])
})

for (const width of [1360, 390]) {
  test(`ativação pública com main protegida abre somente para leitura desde o início (${width}px)`, async () => {
    await page.setViewportSize({ width, height: 844 })
    await open()
    await create()
    api.recovery = { status: 'released', format: 'legacy', actions: [], protected: true, visibility: 'public' }
    await page.getByRole('link', { name: 'Minha conta' }).click()
    await button('Consultar instalações').click()
    await button('Verificar permissões de equipe/recuperado').click()
    await page.getByText(/Leitura e escrita pela App/).waitFor()
    await button('Validar repositório').click()
    await page.getByText(/main · Protegida, somente leitura/).waitFor()
    assert.equal(await button('Confirmar ativação').isEnabled(), false)
    await page.getByRole('checkbox', { name: /Entendo que qualquer pessoa/ }).check()
    await button('Confirmar ativação').click()
    await button('Abrir Kanban').click()
    const status = page.getByText(/Somente leitura · Branch protegida/)
    await status.waitFor()
    assert.equal(await button('Ações do quadro').isEnabled(), false)
    assert.equal(await button('Nova coluna').count(), 0)
    assert.equal(await button('Adicionar tarefa em A fazer').count(), 0)
    assert.equal(await page.locator('[data-reorderable]').count(), 0)
    await column('A fazer').getByRole('group', { name: 'A fazer' }).press('ArrowRight')
    const card = column('A fazer').getByText(title)
    if (width === 1360) {
      await card.dragTo(column('Concluído'))
      assert.equal(await page.locator('.card-drop-gap').count(), 0)
    }
    await card.click()
    await page.getByRole('region', { name: 'Visualização da descrição' }).getByText('Markdown').waitFor()
    assert.equal(await button('Editar').isEnabled(), false)
    if (width === 390) await page.getByRole('group', { name: 'Seções da tarefa' }).getByText('Detalhes').click()
    assert.equal(await button('Mover tarefa').count(), 0)
    assert.equal(await button('Excluir tarefa').count(), 0)
    await button('Fechar janela').click()
    await button('Histórico do repositório').click()
    await page.getByText('equipe/recuperado / main').waitFor()
    await page.getByText('Criar tarefa fictícia').waitFor()
    await button('Voltar ao quadro').click()
    await button('Atualizar do Git').click()
    await page.getByText('Repositório atualizado', { exact: true }).first().waitFor()
    await status.waitFor()
    await card.waitFor()
    assert.equal(await column('Concluído').getByText(title).count(), 0)
    assert.deepEqual(api.recovery.actions, ['preview', 'confirm'])
    assert.equal(api.requests.length, 1)
    await open()
    await button('Adicionar tarefa em A fazer').waitFor()
  })
}

async function audit(screen) {
  if (!await page.evaluate(() => !!window.axe)) {
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  }
  await page.evaluate(() => document.fonts.ready)
  const issues = await page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return results.violations.map(({ id, nodes }) => [id, nodes[0].target, nodes[0].failureSummary])
  })
  assert.deepEqual(issues, [], screen + ' ' + JSON.stringify(issues))
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, screen)
}

for (const [theme, width] of [['light', 1360], ['dark', 390]]) {
  test(`tema ${theme}, acessibilidade, foco e visualizações em ${width}px`, async () => {
    await page.setViewportSize({ width, height: 844 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    api.signedIn = false
    await visit()
    const root = page.locator('html')
    assert.equal(await root.getAttribute('data-kb-theme'), theme)
    await page.getByRole('img', { name: 'UaiTatu' }).waitFor()
    await audit('entrada')
    api.signedIn = true
    await reload()
    await button('Consultar instalações').click()
    await button('Verificar permissões de equipe/dados').click()
    await button('Abrir Kanban').waitFor()
    await audit('conta')
    await button('Abrir Kanban').click()
    await button('Adicionar tarefa em A fazer').click()
    await page.getByRole('textbox', { name: 'Título' }).fill(title)
    await audit('criação')
    await button('Criar tarefa').click()
    const card = column('A fazer').getByText(title)
    await card.waitFor()
    await audit('quadro')
    await card.click()
    await button('Visualizar').waitFor()
    await button('Visualizar').focus()
    await page.keyboard.press('Escape')
    await page.locator('.dialog').waitFor({ state: 'detached' })
    await page.locator('.task-card:focus').waitFor()
    for (const name of ['Lista', 'Prazos']) {
      await button(name).click()
      await page.getByRole('table').waitFor()
      await audit(name)
    }
    await button('Histórico do repositório').click()
    await page.getByText('Criar tarefa fictícia').waitFor()
    await audit('histórico')
    await button('Voltar ao quadro').click()
    await card.hover()
    await delay(650)
    assert.equal(await page.locator('.card-slot .tatu').count(), 0)
    await button(theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro').click()
    await reload()
    assert.equal(await root.getAttribute('data-kb-theme'), theme === 'dark' ? 'light' : 'dark')
    assert.equal(api.requests.length, 1)
  })
}

async function advanceMascot(selector, limit = 60) {
  const match = page.locator(selector)
  for (let i = 0; i < limit; i++) {
    await page.clock.runFor(120)
    if (await match.count()) return
  }
  assert.fail('O mascote não chegou a ' + selector + '. Pose atual: ' + await page.locator('.tatu').getAttribute('data-pose'))
}

async function checkRestingCorner(task, actor) {
  const edge = await task.boundingBox()
  const atRest = await actor.boundingBox()
  const left = await actor.getAttribute('data-side') === 'left'
  const inset = left ? atRest.x - edge.x : edge.x + edge.width - atRest.x - atRest.width
  assert.ok(inset >= 0 && inset <= 3, `Distância ao canto: ${inset}px`)
  assert.ok(Math.abs(atRest.y + atRest.height - edge.y) < 4)
  return atRest
}

for (const [draw, side, source, destination] of [
  [.4999, 'left', 'Concluído', 'A fazer'],
  [.5, 'right', 'A fazer', 'Concluído'],
]) {
  test(`mascote entra pelo canto ${side === 'left' ? 'esquerdo' : 'direito'}, alterna as colunas e volta à serra`, async () => {
    await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open()
    await create()
    await move()
    await column('Concluído').getByText(title).waitFor()
    await create(2)
    const first = column(source).locator('.task-card')
    const actor = page.locator('.tatu')
    await first.focus()
    await first.hover()
    await page.clock.pauseAt(new Date('2026-12-19T13:00:00Z'))
    await page.evaluate(() => { Math.random = () => .5 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await advanceMascot('.serra > .tatu[data-pose=walk]')
    await advanceMascot('.serra > .tatu[data-pose=rest]')
    await page.clock.runFor(1000)
    assert.equal(await page.locator('.card-slot .tatu').count(), 0)
    await page.evaluate(value => {
      const draws = [value < .5 ? .75 : .25, value]
      Math.random = () => draws.shift() ?? .5
    }, draw)
    await advanceMascot('.serra > .tatu[data-pose=curl]')
    await advanceMascot('.serra > .tatu[data-pose=roll]')
    assert.equal(await actor.locator('.tatu-ball').evaluate(el => getComputedStyle(el).opacity), '1')
    await advanceMascot('.serra > .tatu[data-pose=away]')
    await advanceMascot('.card-slot > .tatu[data-pose=unroll]')
    await advanceMascot('.card-slot > .tatu[data-pose=walk]')
    assert.equal(await actor.getAttribute('data-side'), side)
    const edge = await first.boundingBox()
    const start = (await actor.boundingBox()).x
    await page.clock.runFor(1800)
    const middle = await actor.boundingBox()
    assert.equal(await actor.getAttribute('data-pose'), 'walk')
    assert.ok(middle.x > edge.x + edge.width * .2 && middle.x < edge.x + edge.width * .8)
    await advanceMascot('.card-slot > .tatu[data-pose=rest]')
    assert.equal(await actor.count(), 1)
    assert.equal(await column(source).locator('.tatu').count(), 1)
    assert.equal(await actor.getAttribute('data-side'), side === 'left' ? 'right' : 'left')
    assert.equal(await actor.getAttribute('aria-hidden'), 'true')
    assert.equal(await actor.evaluate(el => getComputedStyle(el).pointerEvents), 'none')
    const atRest = await checkRestingCorner(first, actor)
    const sign = side === 'left' ? -1 : 1
    assert.ok((start - atRest.x) * sign >= edge.width - atRest.width - 6)
    await page.clock.runFor(2000)
    assert.deepEqual(await actor.boundingBox(), atRest)
    for (const [target, heading] of [[destination, sign], [source, -sign]]) {
      const before = await actor.boundingBox()
      await advanceMascot('.card-slot > .tatu[data-pose=roll]')
      await page.clock.runFor(370)
      assert.ok(((await actor.boundingBox()).x - before.x) * heading > 15)
      assert.ok(await actor.locator('.tatu-ball').evaluate((el, dir) => parseFloat(el.style.rotate) * dir > 0, heading))
      // The ball must still be visible as it reaches the far edge.
      let crossed = false
      for (let tick = 0; tick < 30 && !crossed; tick++) {
        await page.clock.runFor(20)
        crossed = await actor.evaluate((el, { before, heading }) => {
          const slot = el.parentElement.getBoundingClientRect()
          const ball = el.getBoundingClientRect()
          const dx = ball.x + ball.width / 2 - before.x - before.width / 2
          return Number(el.style.opacity) > .85 && dx * heading >= slot.width - before.width - 5
        }, { before, heading })
      }
      assert.ok(crossed, 'A bola sumiu antes da borda')
      await advanceMascot('.card-slot > .tatu[data-pose=walk]')
      assert.equal(await column(target).locator('.tatu').count(), 1)
      assert.equal(await actor.getAttribute('data-side'), heading > 0 ? 'left' : 'right')
      const task = column(target).locator('.task-card')
      const arrival = await actor.boundingBox()
      const box = await task.boundingBox()
      assert.ok((arrival.x - before.x) * heading > 0)
      const inset = heading > 0 ? arrival.x - box.x : box.x + box.width - arrival.x - arrival.width
      assert.ok(inset >= 0 && inset < 4)
      await advanceMascot('.card-slot > .tatu[data-pose=rest]')
      assert.equal(await actor.getAttribute('data-side'), heading > 0 ? 'right' : 'left')
      await checkRestingCorner(task, actor)
    }
    await advanceMascot('.serra > .tatu[data-pose=unroll]', 70)
    assert.ok(await first.evaluate(el => el === document.activeElement))
    await advanceMascot('.card-slot > .tatu[data-pose=walk]', 85)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // The browser delivers matchMedia's change event outside the simulated clock.
    await page.locator('.serra > .tatu[data-pose=rest]').waitFor({ state: 'attached' })
    await page.clock.runFor(9000)
    assert.equal(await page.locator('.serra > .tatu[data-pose=rest]').count(), 1)
    assert.equal(api.requests.length, 3)
  })
}

test('mascote ignora hover e foco, respeita o editor e para ao sair do Kanban', async () => {
  await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') })
  await open()
  await create()
  const task = column('A fazer').locator('.task-card')
  await task.focus()
  await task.hover()
  await delay(700)
  assert.equal(await page.locator('.card-slot .tatu, .burrow').count(), 0)
  await task.click()
  await page.getByRole('dialog').waitFor()
  await page.clock.runFor(14000)
  assert.equal(await page.locator('.card-slot .tatu').count(), 0)
  await page.keyboard.press('Escape')
  await button('Lista').click()
  await page.clock.runFor(12000)
  assert.equal(await page.locator('.serra > .tatu[data-pose=rest]').count(), 1)
  assert.equal(api.requests.length, 1)
})

test('mascote no celular visita só o cartão visível e não desloca o quadro', async () => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.install({ time: new Date('2026-12-19T12:00:00Z') })
  await open()
  await create()
  await move(true)
  await column('Concluído').getByText(title).waitFor()
  await create(2)
  const board = page.getByRole('region', { name: 'Quadro Kanban' })
  const left = await board.evaluate(el => el.scrollLeft)
  await advanceMascot('.card-slot > .tatu[data-pose=rest]', 95)
  assert.equal(await column('A fazer').locator('.tatu[data-pose=rest]').count(), 1)
  await checkRestingCorner(column('A fazer').locator('.task-card'), page.locator('.tatu'))
  assert.equal(await board.evaluate(el => el.scrollLeft), left)
  await button('Colunas · Ir para coluna').click()
  await page.getByRole('menuitem', { name: 'Concluído', exact: true }).click()
  await column('Concluído').locator('[data-column-header]:focus').waitFor()
  const right = await board.evaluate(el => el.scrollLeft)
  assert.ok(right > left)
  await advanceMascot('.card-slot > .tatu[data-pose=rest]', 95)
  assert.equal(await column('Concluído').locator('.tatu[data-pose=rest]').count(), 1)
  await checkRestingCorner(column('Concluído').locator('.task-card'), page.locator('.tatu'))
  assert.equal(await board.evaluate(el => el.scrollLeft), right)
  await column('Concluído').getByText(title).click()
  await page.getByRole('dialog').waitFor()
  assert.equal(await page.locator('.card-slot .tatu').count(), 0)
  assert.equal(api.requests.length, 3)
})

test('preferência de movimento persiste e permite usar o quadro com cores forçadas', async () => {
  await page.setViewportSize({ width: 320, height: 736 })
  await settings()
  const motion = page.getByRole('checkbox', { name: 'Reduzir movimento neste navegador' })
  await motion.check()
  await audit('repositório e acesso')
  await button('Fechar janela').click()
  await open()
  assert.equal(await page.locator('html').getAttribute('data-quiet'), '')
  await page.emulateMedia({ forcedColors: 'active' })
  await create()
  await column('A fazer').getByText(title).hover()
  await delay(700)
  assert.equal(await page.locator('.card-slot .tatu').count(), 0)
  await button('GitHub · Repositório e acesso').click()
  assert.equal(await motion.isChecked(), true)
  await motion.uncheck()
  await button('Fechar janela').click()
  assert.equal(await page.locator('html').getAttribute('data-quiet'), null)
  assert.equal(api.requests.length, 1)
})

test('vínculo por duas administrações, confirmação e revogação em tela estreita', async t => {
  const key = '2250bec8-03f9-4eaa-b83b-ecaea60dad19'
  let state
  const calls = []
  api.links = input => {
    const code = input.login === 'ana-teste'
    assert.equal(input.side, code ? 'project' : 'workspace')
    assert.equal(input.repository, code ? 'equipe/backend' : 'equipe/dados')
    calls.push(input.action)
    if (input.action === 'list') return { state: 'list', repositoryId: code ? '81' : '42',
      items: state ? [{ state, key, receipt: 'encerrar' }] : [] }
    if (input.action === 'review') {
      if (code) assert.equal(input.key, key)
      else assert.equal(input.peer, 'equipe/backend')
      return { state: 'review', status: state ?? 'new', configured: code, key: state ? key : null,
        peer: null, visibility: 'private', receipt: 'revisao', actions: [input.side] }
    }
    assert.equal(input.receipt, input.action === 'revoke' ? 'encerrar' : 'revisao')
    state = input.action === 'workspace' ? 'pending' : input.action === 'project' ? 'active' : 'revoked'
    return { state, key }
  }
  await page.setViewportSize({ width: 360, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Gerenciar vínculos').click()
  await button('Consultar vínculos').click()
  await page.getByRole('textbox', { name: 'Projeto de código', exact: true }).fill('equipe/backend')
  await button('Revisar projeto').click()
  await page.getByText(/em um commit/).waitFor()
  await audit('revisão do vínculo')
  assert.equal(await button('Aprovar pelos dois lados').count(), 0)
  await button('Aprovar pelo workspace').click()
  await page.getByText('Aprovação pendente').waitFor()
  const guest = await guestPage(t)
  const control = name => guest.getByRole('button', { name, exact: true })
  await visit(guest)
  await control('Projetos vinculados').click()
  await guest.getByRole('radio', { name: 'Projeto de código' }).check()
  await guest.getByLabel('Repositório administrado').fill('equipe/backend')
  await control('Consultar vínculos').click()
  await guest.getByText(key).waitFor()
  await control('Revisar vínculo').click()
  await guest.getByText('Nome restrito à outra equipe').waitFor()
  await control('Aprovar pelo projeto').click()
  await guest.getByText('Vínculo ativo', { exact: true }).waitFor()
  assert.equal(await guest.getByText('equipe/dados').count(), 0)
  await button('Voltar aos vínculos').click()
  await button('Revogar vínculo').click()
  await button('Cancelar').click()
  assert.equal(state, 'active')
  await button('Revogar vínculo').click()
  await button('Confirmar revogação').click()
  await page.getByText('Vínculo revogado').waitFor()
  assert.deepEqual(calls, ['list', 'review', 'workspace', 'list', 'review', 'project', 'list', 'revoke'])
})

test('vínculos opcionais e desconexão voluntária exigem ações explícitas', async () => {
  api.links = () => ({ state: 'disabled' })
  await visit()
  await button('Projetos vinculados').click()
  await page.getByLabel('Repositório administrado').fill('equipe/dados')
  await button('Consultar vínculos').click()
  await page.getByText(/precisa das duas GitHub Apps/).waitFor()
  await button('Voltar à conta').click()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Desconectar workspace').click()
  await button('Cancelar desconexão').click()
  assert.equal(api.disconnected, undefined)
  await button('Desconectar workspace').click()
  await button('Confirmar desconexão').click()
  await button('Reconectar workspace').waitFor()
  assert.equal(await button('Abrir Kanban').count(), 0)
  await button('Reconectar workspace').click()
  await button('Abrir Kanban').waitFor()
  assert.equal(api.disconnected, false)
})

test('vínculo de um único administrador reutiliza a configuração após recusa e reconexão', async () => {
  const key = 'ba51d955-1357-46e0-8313-05e97f75e69b'
  const actions = []
  let state = 'pending'
  api.links = input => {
    assert.equal(input.login, 'bia-teste')
    assert.equal(input.repository, 'equipe/dados')
    assert.equal(input.side, 'workspace')
    actions.push(input.action)
    if (input.action === 'list') return { state: 'list', repositoryId: '42', items: [{ key, state, receipt: 'linha' }] }
    if (input.action === 'configuration') return { state: 'configuration', projects: ['81'] }
    assert.equal(input.key, key)
    if (input.action === 'review') return { state: 'review', status: state, configured: true, key,
      visibility: 'private', peer: 'equipe/backend', receipt: 'par', actions: ['workspace', 'both'] }
    if (input.action === 'reject') {
      assert.equal(input.receipt, 'linha')
      state = 'rejected'
    } else {
      assert.equal(input.action, 'both')
      assert.equal(input.receipt, 'par')
      state = 'active'
    }
    return { state, key }
  }
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  const manage = async () => {
    await button('Gerenciar vínculos').click()
    await button('Consultar vínculos').click()
    await page.getByText(key).waitFor()
  }
  const approve = async () => {
    await button('Revisar vínculo').click()
    await page.getByText('equipe/backend', { exact: true }).waitFor()
    assert.equal(await page.getByText(/em um commit/).count(), 0)
    await button('Aprovar pelos dois lados').click()
    await page.getByText('Vínculo ativo', { exact: true }).waitFor()
  }
  await manage()
  await button('Recusar pedido').click()
  await button('Confirmar recusa').click()
  await page.getByText('Pedido recusado', { exact: true }).waitFor()
  await button('Voltar aos vínculos').click()
  await approve()
  await button('Voltar à conta').click()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Desconectar workspace').click()
  await button('Confirmar desconexão').click()
  await button('Reconectar workspace').waitFor()
  assert.equal(api.disconnected, true)
  state = 'disconnected'
  await button('Reconectar workspace').click()
  await manage()
  await page.getByText(/Aprovações invalidadas/).waitFor()
  await button('Consultar configuração no Git').click()
  await page.getByText(/IDs de projetos no Git · 81/).waitFor()
  await button('Voltar aos vínculos').click()
  await approve()
  assert.deepEqual(actions, ['list', 'reject', 'list', 'review', 'both', 'list', 'configuration', 'list', 'review', 'both'])
})

test('guia público funciona sem sessão e sem acesso à API privada', async () => {
  api.signedIn = false
  await visit()
  const link = page.getByRole('link', { name: 'Guia dos dados e recuperação' })
  const response = await fetch(new URL(await link.getAttribute('href'), url))
  assert.equal(response.status, 200)
  assert.match(await response.text(), /fluxo.json/)
  assert.equal(api.github.length, 0)
})

test('fluxo com proteção, encerramento e reabertura em outra coluna', async () => {
  api.recovery = { status: 'active', initialized: 'FIN', actions: [] }
  await open('recuperado', 'Seus quadros começam aqui')
  await button('Novo quadro').click()
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Entregas')
  await button('Criar quadro').click()
  await create(1)
  await button('Ações do quadro').click()
  await page.getByRole('menuitem', { name: 'Automações e proteções' }).click()
  await page.getByLabel('Impedir encerramento automático').first().check()
  await page.getByLabel('Destino para Branch criada').selectOption('a-fazer')
  await audit('regras do quadro')
  await button('Salvar regras').click()
  await column('A fazer').getByText(title).click()
  assert.deepEqual(api.requests.at(-1).automation.destinations, { branch: 'a-fazer' })
  assert.deepEqual(api.requests.at(-1).automation.protectClose, ['a-fazer'])
  await page.getByText('Encerrar tarefa', { exact: true }).click()
  await button('Confirmar encerramento').click()
  await button('Encerradas (1)').click()
  await page.getByLabel('Reabrir em').selectOption('concluido')
  await audit('encerradas')
  await button('Reabrir FIN-1').click()
  await column('Concluído').getByText('FIN-1', { exact: true }).waitFor()
  assert.equal(api.requests.at(-1).card, api.requests[1].requestId)
})

test('rascunho opcional verifica acesso antes de mostrar, recupera sem commit e limpa após salvar', async () => {
  await open()
  await create()
  const task = column('A fazer').getByText(title)
  await task.click()
  const pref = page.getByLabel('Guardar rascunhos neste navegador')
  assert.equal(await pref.isChecked(), false)
  await button('Editar').click()
  const input = page.getByRole('textbox', { name: 'Descrição' })
  const text = 'Texto local fictício'
  await input.fill(text)
  const local = () => page.evaluate(() => JSON.stringify(localStorage))
  assert.ok(!(await local()).includes(text))
  await pref.check()
  assert.ok((await local()).includes(text))
  await open()
  await task.click()
  api.refused = true
  await button('Conferir rascunho').click()
  await page.getByText(/Confira a conexão e o acesso/).waitFor()
  assert.ok(!(await page.locator('body').textContent()).includes(text))
  api.refused = false
  await button('Conferir rascunho').click()
  await button('Recuperar sem salvar').click()
  assert.equal(await input.inputValue(), text)
  assert.equal(api.requests.length, 1)
  await button('Salvar tarefa').click()
  await page.getByRole('region', { name: 'Visualização da descrição' }).getByText(text).waitFor()
  assert.equal(api.requests.length, 2)
  assert.ok(!(await local()).includes(text))
})

test('fluxo de numeração exige prévia e permite adiar antes de aprovar', async () => {
  await settings()
  await page.getByText('Adicionar numeração ao workspace').click()
  await page.getByLabel('Sigla do workspace').fill('FIN')
  await button('Gerar prévia').click()
  await page.getByText('Adicionar quadros/workspace.json').waitFor()
  await button('Adiar').click()
  assert.equal(api.migrated, undefined)
  await button('Gerar prévia').click()
  await button('Aprovar numeração').click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(api.migrated, true)
  await button('GitHub · Repositório e acesso').click()
  await page.getByText('Numeração do workspace · FIN').waitFor()
})

test('fluxo de destinos do vínculo exige revisão e lista explícita', async () => {
  const key = '51c50464-b21b-42b2-9854-8d3726e03336'
  const actions = []
  api.links = input => {
    actions.push(input.action)
    if (input.action === 'list') return { state: 'list', repositoryId: '42', items: [{ key, state: 'active', receipt: 'linha' }] }
    if (input.action === 'review') return { state: 'review', status: 'active', configured: true, key,
      visibility: 'private', peer: 'equipe/backend', receipt: 'par', actions: [], targets: [] }
    assert.equal(input.receipt, 'par')
    assert.deepEqual(input.targets, ['main', 'release/v1'])
    return { state: 'active', key }
  }
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Gerenciar vínculos').click()
  await button('Consultar vínculos').click()
  await button('Revisar vínculo').click()
  await page.getByLabel('Branches que permitem encerrar tarefas').fill('main\nrelease/v1')
  await button('Salvar destinos').click()
  await page.getByText('Vínculo ativo', { exact: true }).waitFor()
  assert.deepEqual(actions, ['list', 'review', 'targets'])
})

test('diagnóstico de eventos em tela estreita atualiza e desaparece após perda de acesso', async () => {
  const states = ['disabled', 'starting', 'limited', 'paused', 'delayed', 'gap', 'ok']
  api.links = input => {
    assert.equal(input.action, 'list')
    const state = states.shift()
    if (!state) return null
    return { state: 'list', repositoryId: '42', items: [],
      processing: { state, checkedAt: ['disabled', 'starting'].includes(state) ? null : '2026-12-18T12:00:00Z' } }
  }
  await page.setViewportSize({ width: 360, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Gerenciar vínculos').click()
  await button('Consultar vínculos').click()
  const panel = page.getByRole('region', { name: 'Processamento de eventos' })
  for (const message of [/desativado/, /primeira consulta/, /Limite de consultas/, /pausado/, /atrasada/, /incompleto/, /concluída/]) {
    await panel.getByText(message).waitFor()
    if (message.test('incompleto')) {
      await audit('diagnóstico de lacuna')
      assert.equal(await panel.locator('time').getAttribute('datetime'), '2026-12-18T12:00:00Z')
    }
    await button('Atualizar diagnóstico').press('Enter')
  }
  await panel.waitFor({ state: 'detached' })
  await page.getByRole('alert').waitFor()
})

test('fila antes do repositório permite aguardar, consultar e iniciar o guia sem instalar a App', async () => {
  const calls = []
  api.waitlist = input => {
    calls.push(input.action)
    if (calls.length === 1) return { state: 'available' }
    if (calls.length === 2) return { state: 'waiting', position: 2 }
    return { state: 'released' }
  }
  await visit()
  await button('Consultar fila do beta').click()
  await button('Entrar na fila do beta').press('Enter')
  await page.getByText(/Posição na fila · 2/).waitFor()
  await audit('reserva pessoal')
  await button('Consultar fila do beta').click()
  await page.getByText(/Vaga liberada/).waitFor()
  await button('Criar meu workspace').click()
  assert.equal(await page.getByText(/Vaga liberada/).count(), 0)
  assert.deepEqual(calls, ['status', 'join', 'status'])
  assert.deepEqual(api.github, Array(3).fill('POST /api/github/waitlist'))
})

test('dados opcionais do PR começam desmarcados e exigem confirmação no workspace', async () => {
  const key = '51c50464-b21b-42b2-9854-8d3726e03336'
  const actions = []
  api.links = input => {
    actions.push(input.action)
    if (input.action === 'list') return { state: 'list', repositoryId: '42', items: [{ key, state: 'active', receipt: 'linha' }] }
    if (input.action === 'review') return { state: 'review', status: 'active', configured: true, key,
      visibility: 'private', peer: 'equipe/backend', receipt: 'par', actions: [], targets: [], details: { title: false, link: false } }
    assert.equal(input.receipt, 'par')
    assert.deepEqual(input.details, { title: false, link: true })
    return { state: 'active', key }
  }
  await visit()
  await button('Consultar instalações').click()
  await button('Verificar permissões de equipe/dados').click()
  await button('Gerenciar vínculos').click()
  await button('Consultar vínculos').click()
  await button('Revisar vínculo').click()
  await page.getByText(/Quem lê o PR/).waitFor()
  assert.equal(await page.getByLabel('Incluir título da tarefa').isChecked(), false)
  const link = page.getByLabel('Incluir link do cartão')
  assert.equal(await link.isChecked(), false)
  await link.check()
  await audit('informações opcionais por projeto')
  await button('Salvar informações do PR').click()
  await page.getByText('Vínculo ativo', { exact: true }).waitFor()
  assert.deepEqual(actions, ['list', 'review', 'details'])
})

test('link do PR abre pela referência somente após validar a conta e o acesso', async () => {
  await open()
  api.beforeWrite = (_, state) => { state.prefix = 'FIN' }
  await create()
  const link = url + '#tarefa/7/42/FIN-1'
  await page.goto('about:blank')
  await page.goto(link)
  await page.getByRole('region', { name: 'Visualização da descrição' }).getByText('Markdown').waitFor()
  assert.equal(page.url(), url)
  api.refused = true
  await page.goto('about:blank')
  await page.goto(link)
  await page.getByText(/Acesso não confirmado/).waitFor()
  assert.equal(await page.getByText(title).count(), 0)
  assert.equal(api.requests.length, 1)
})

test('Nova coluna no cabeçalho abre pelo teclado e leva o foco à coluna criada', async () => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await open()
  const primary = button('Nova coluna')
  assert.equal(await primary.count(), 1)
  assert.ok(await primary.evaluate(el => el.matches('.board-top .board-actions .primary')))
  assert.equal(await page.locator('.board-end').count(), 0)
  assert.equal(await button('Nova tarefa').count(), 0)
  await primary.press('Enter')
  const name = page.getByRole('textbox', { name: 'Nome', exact: true })
  await name.waitFor()
  assert.ok(await name.evaluate(el => el === document.activeElement))
  await audit('nova coluna')
  await page.keyboard.press('Escape')
  await page.locator('.new-column:focus').waitFor()
  assert.equal(api.requests.length, 0)

  await page.setViewportSize({ width: 320, height: 600 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await primary.click()
  await name.fill('Validação')
  await audit('nova coluna estreita')
  await button('Criar coluna').click()
  const added = column('Validação')
  const heading = added.locator('[data-column-header]:focus')
  await heading.waitFor()
  assert.deepEqual(api.requests, [{ type: 'column.create', board: 'tarefas', name: 'Validação', color: 'blue' }])
  const box = await heading.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 320)
  await button('Adicionar tarefa em Validação').click()
  await page.getByRole('textbox', { name: 'Título' }).fill(title)
  await button('Criar tarefa').click()
  await added.getByText(title).waitFor()
  assert.equal(api.requests[1].column, 'etapa-3')
  assert.equal(api.requests.length, 2)
  await button('Colunas · Ir para coluna').click()
  await page.getByRole('menuitem', { name: 'A fazer', exact: true }).click()
  await column('A fazer').locator('[data-column-header]:focus').waitFor()
  await button('Lista').click()
  await page.getByRole('table').waitFor()
  assert.equal(await primary.count(), 0)
  await button('Ações do quadro').click()
  await page.getByRole('menuitem', { name: 'Nova coluna' }).click()
  await name.waitFor()
  await button('Cancelar').click()
  assert.equal(api.requests.length, 2)
})

test('Kanban sem barra horizontal mostra seis colunas na tela ampla e mantém acesso às demais', async () => {
  const repo = api.recovery = { status: 'active', actions: [] }
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1920, height: 950 })
  await open('recuperado')
  const board = page.getByRole('region', { name: 'Quadro Kanban' })
  const jump = button('Colunas · Ir para coluna')
  const columns = repo.state.boards[0].columns
  const add = n => columns.push({ id: 'etapa-' + n, name: 'Etapa ' + n, color: 'blue', cards: [] })
  for (let n = 3; n <= 6; n++) add(n)
  await button('Atualizar do Git').click()
  await column('Etapa 6').waitFor()
  for (const width of [1920, 2400]) {
    await page.setViewportSize({ width, height: 950 })
    assert.ok(await board.evaluate(el => el.scrollWidth === el.clientWidth))
    assert.ok(await jump.isHidden())
  }

  add(7)
  await button('Atualizar do Git').click()
  await column('Etapa 7').waitFor()
  await jump.waitFor()
  for (const width of [2400, 1360, 390]) {
    await page.setViewportSize({ width, height: 850 })
    assert.ok(await board.evaluate(el => el.scrollWidth > el.clientWidth &&
      getComputedStyle(el).scrollbarWidth === 'none' && getComputedStyle(el).overflowX === 'auto' &&
      document.documentElement.scrollWidth <= innerWidth))
    assert.ok(await jump.isVisible())
  }
  await page.setViewportSize({ width: 1360, height: 850 })
  await board.press('ArrowRight')
  await page.waitForFunction(() => document.querySelector('.kanban').scrollLeft > 0)
  await jump.click()
  await page.getByRole('menuitem', { name: 'Etapa 7' }).click()
  await column('Etapa 7').locator('[data-column-header]:focus').waitFor()
  const last = await column('Etapa 7').boundingBox()
  assert.ok(last.x >= 0 && last.x + last.width <= 1360)
  assert.equal(api.requests.length, 0)
})

test('ações de coluna com tarefas encerradas cabem no celular e respeitam o limite', async () => {
  const repo = api.recovery = { status: 'active', actions: [] }
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await open('recuperado')
  await create()
  const board = repo.state.boards[0]
  const card = board.columns[0].cards.pop()
  board.flow = { rules: {}, collaborators: {}, dependencies: {}, notices: {},
    closed: [{ ...card, column: 'a-fazer', reason: 'completed', reference: 'FIN-1',
      at: '2026-12-19', revision: repo.state.commits[0].hash }] }
  await button('Atualizar do Git').click()
  await button('Encerradas (1)').waitFor()

  for (const width of [320, 360, 390, 391, 414, 415, 460, 461, 680, 681, 820, 821, 1000, 1001, 1220, 1221, 1366]) {
    await page.setViewportSize({ width, height: 600 })
    const fits = await page.locator('.board-actions').evaluate(row =>
      document.documentElement.scrollWidth <= innerWidth &&
      row.scrollWidth <= row.clientWidth &&
      [...row.querySelectorAll('button')].every(button => {
        const rect = button.getBoundingClientRect()
        return rect.left >= 0 && rect.right <= innerWidth && button.scrollWidth <= button.clientWidth + 1
      }))
    assert.ok(fits, 'Ações cortadas em ' + width + 'px')
  }
  board.columns.push(...Array.from({ length: 28 }, (_, i) => ({
    id: 'teste-' + i, name: 'Teste ' + i, color: 'green', cards: [],
  })))
  await page.setViewportSize({ width: 320, height: 568 })
  await button('Atualizar do Git').click()
  const limit = 'Limite de 30 colunas'
  await button(limit).waitFor()
  assert.ok(await button(limit).isDisabled())
  await audit('limite com encerradas')
  await button('Ações do quadro').click()
  assert.ok(await page.getByRole('menuitem', { name: limit }).isDisabled())
  assert.equal(api.requests.length, 1)
})

async function boardAction(name) {
  await button('Ações do quadro').click()
  await page.getByRole('menuitem', { name, exact: true }).click()
  await page.getByRole('dialog', { name, exact: true }).waitFor()
}

test('recursos do quadro simplificam a tarefa, os filtros e a lista', async () => {
  await open()
  await boardAction('Configurar quadro')
  await audit('configurações')
  const option = name => page.getByRole('checkbox', { name, exact: true })
  for (const name of ['Descrição', 'Responsável', 'Prioridade', 'Prazo', 'Etiqueta', 'Fluxo avançado de tarefas'])
    await option(name).uncheck()
  await option('Tarefas').uncheck()
  assert.ok(await button('Salvar configurações').isDisabled())
  await option('Tarefas').check()
  await button('Salvar configurações').click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(await button('Filtros').count(), 0)
  assert.equal(await page.getByText('Prazos', { exact: true }).count(), 0)
  await page.setViewportSize({ width: 390, height: 780 })
  await button('Adicionar tarefa em A fazer').click()
  assert.equal(await page.locator('.task-editor-writing').count(), 0)
  assert.equal(await page.locator('.task-editor-details dt').count(), 1)
  await page.getByRole('textbox', { name: 'Título' }).fill('Estudar')
  await button('Criar tarefa').click()
  await column('A fazer').getByText('Estudar').waitFor()
  assert.equal(api.requests[1].priority, 'none')
  await page.getByText('Lista', { exact: true }).click()
  assert.equal(await page.locator('.task-table th').count(), 2)
})

test('recursos do quadro mantêm o contraste durante a entrada do editor de tabela', async () => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await open()
  await boardAction('Configurar quadro')
  await page.getByLabel('Tabelas', { exact: true }).check()
  await button('Salvar configurações').click()
  await button('Adicionar tabela em A fazer').waitFor()
  // Capture the browser's actual keyframes before the short entrance can finish.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const dialog = document.querySelector('.table-dialog')
      if (!dialog) return
      const animations = dialog.getAnimations()
      if (!animations.length) return
      observer.disconnect()
      window.entryFrames = animations.flatMap(animation => animation.effect.getKeyframes())
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await button('Adicionar tabela em A fazer').click()
  await page.waitForFunction(() => window.entryFrames?.length)
  const frames = await page.evaluate(() => window.entryFrames)
  assert.ok(frames.some(frame => frame.transform), 'O diálogo mantém o movimento de entrada')
  assert.ok(frames.every(frame => Number(frame.opacity ?? 1) === 1), 'O diálogo deve permanecer opaco')
  await audit('tabela em tela estreita no tema claro')
  await page.keyboard.press('Escape')
  await button('Usar tema escuro').click()
  await button('Adicionar tabela em A fazer').click()
  await page.locator('.table-dialog').waitFor()
  assert.equal(await page.locator('html').getAttribute('data-kb-theme'), 'dark')
  await audit('tabela em tela estreita no tema escuro')
})

test('recursos do quadro permitem tabelas, valores em reais, busca e movimentação', async () => {
  await open()
  await boardAction('Configurar quadro')
  await page.getByLabel('Tabelas', { exact: true }).check()
  await page.getByLabel('Tarefas', { exact: true }).uncheck()
  await button('Salvar configurações').click()
  await button('Adicionar tabela em A fazer').click()
  assert.equal(await page.locator('.add-card').filter({ hasText: 'Adicionar tarefa' }).count(), 0)
  await page.getByLabel('Título da tabela').fill('Compras')
  await button('Adicionar linha').click()
  await button('Remover linha 2').click()
  await button('Adicionar campo').click()
  await button('Remover campo 2').click()
  await button('Adicionar campo').click()
  await page.getByLabel('Nome do campo 2').fill('Preço')
  await page.getByLabel('Tipo do campo 2').selectOption('money')
  await button('Adicionar campo').click()
  await page.getByLabel('Nome do campo 3').fill('Pago')
  await page.getByLabel('Tipo do campo 3').selectOption('check')
  await audit('nova tabela')
  await page.getByLabel('Item, linha 1').fill('Pão')
  await page.getByLabel('Preço, linha 1').fill('10,10')
  await page.getByLabel('Pago, linha 1').check()
  await button('Adicionar linha').click()
  await page.getByLabel('Item, linha 2').fill('Suco')
  await page.getByLabel('Preço, linha 2').fill('2,222')
  await button('Criar tabela').click()
  await page.getByText(/Confira Preço na linha 2/).waitFor()
  await page.getByLabel('Preço, linha 2').fill('2,20')
  await button('Criar tabela').click()
  await column('A fazer').getByText('Compras').waitFor()
  assert.deepEqual(api.requests[1].table.rows, [['Pão', '10.10', 'true'], ['Suco', '2.20', '']])
  assert.match(await page.locator('.column-total').innerText(), /12,30/)
  await page.getByLabel('Buscar cartões').fill('suco')
  await column('A fazer').getByText('Compras').click()
  await page.setViewportSize({ width: 360, height: 760 })
  const dialog = page.getByRole('dialog')
  const overflow = await dialog.evaluate(el => el.scrollWidth - el.clientWidth)
  assert.ok(overflow <= 1, 'Excesso horizontal no diálogo em px ' + overflow)
  await audit('tabela em tela estreita')
  assert.ok(await page.getByLabel('Pago, linha 1').isChecked())
  await page.getByLabel('Preço, linha 1').fill('12')
  await dialog.getByRole('combobox', { name: 'Coluna', exact: true }).selectOption('concluido')
  await button('Salvar tabela').click()
  await column('Concluído').getByText('Compras').waitFor()
  assert.match(await page.locator('.column-total').innerText(), /14,20/)
})

test('recursos do quadro admitem os dois cartões e cópia com ou sem conteúdo', async () => {
  await open()
  await create()
  await boardAction('Configurar quadro')
  await page.getByLabel('Tabelas', { exact: true }).check()
  await button('Salvar configurações').click()
  await button('Adicionar tabela em A fazer').click()
  await page.getByLabel('Título da tabela').fill('Materiais')
  await button('Criar tabela').click()
  await column('A fazer').getByText('Materiais').waitFor()
  for (const [name, include] of [['Cópia cheia', true], ['Cópia vazia', false]]) {
    await boardAction('Copiar quadro')
    if (include) await audit('copiar quadro')
    await page.getByLabel('Nome da cópia').fill(name)
    const toggle = page.getByLabel('Incluir cartões ativos')
    assert.equal(await toggle.isChecked(), false)
    if (include) await toggle.check()
    await button('Copiar quadro').click()
    await page.getByRole('heading', { name, exact: true }).waitFor()
    assert.equal(await column('A fazer').locator('.task-card').count(), include ? 2 : 0)
    assert.equal(await column('A fazer').locator('.add-card').count(), 2)
    assert.equal(api.requests.at(-1).includeCards, include)
  }
})
